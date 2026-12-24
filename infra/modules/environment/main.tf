locals {
  name = "pinyin-pal-${var.environment}"
  apis = toset([
    "apikeys.googleapis.com",
    "billingbudgets.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "generativelanguage.googleapis.com",
    "iam.googleapis.com",
    "storage.googleapis.com",
    "texttospeech.googleapis.com",
  ])
  service_accounts = {
    tts     = { id = "tts-service", description = "Cloud Text-to-Speech only" }
    gemini  = { id = "gemini-service", description = "Gemini API only" }
    storage = { id = "storage-service", description = "Objects in the data bucket only" }
  }
}

resource "google_project_service" "api" {
  for_each           = local.apis
  project            = var.project_id
  service            = each.value
  disable_on_destroy = false
}

# Keys are created by hand, so that none is stored in the state.
resource "google_service_account" "app" {
  for_each     = local.service_accounts
  project      = var.project_id
  account_id   = each.value.id
  display_name = each.value.id
  description  = each.value.description
  depends_on   = [google_project_service.api]
}

# Text-to-Speech needs no role. This role matches the current Gemini account.
resource "google_project_iam_member" "gemini" {
  project = var.project_id
  role    = "roles/aiplatform.user"
  member  = "serviceAccount:${google_service_account.app["gemini"].email}"
}

resource "google_storage_bucket" "data" {
  project       = var.project_id
  name          = "${local.name}-data"
  location      = var.region
  storage_class = "STANDARD"

  uniform_bucket_level_access = true
  public_access_prevention    = "inherited"

  cors {
    origin          = ["*"]
    method          = ["GET", "HEAD"]
    response_header = ["Content-Type", "Content-Disposition", "Content-Length", "Content-Range"]
    max_age_seconds = 3600
  }

  depends_on = [google_project_service.api]
}

resource "google_storage_bucket_iam_member" "public_read" {
  bucket = google_storage_bucket.data.name
  role   = "roles/storage.objectViewer"
  member = "allUsers"
}

resource "google_storage_bucket_iam_member" "app_objects" {
  bucket = google_storage_bucket.data.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.app["storage"].email}"
}

data "google_project" "this" {
  project_id = var.project_id
  # A new project cannot be read until the Resource Manager API is on.
  depends_on = [google_project_service.api]
}

# An alert only. The Gemini spend cap is set by hand (see infra/README.md).
resource "google_billing_budget" "monthly" {
  billing_account = var.billing_account
  display_name    = "${local.name} monthly"

  budget_filter {
    projects = ["projects/${data.google_project.this.number}"]
  }

  amount {
    specified_amount {
      units = tostring(var.monthly_budget)
    }
  }

  dynamic "threshold_rules" {
    for_each = [0.5, 0.8, 1.0]
    content {
      threshold_percent = threshold_rules.value
    }
  }

  depends_on = [google_project_service.api]
}

resource "neon_project" "db" {
  name                      = local.name
  org_id                    = var.neon_org_id
  region_id                 = "aws-ap-southeast-1"
  pg_version                = 17
  history_retention_seconds = var.neon_history_seconds

  # Neon's smallest size, fixed: the cheapest setting.
  default_endpoint_settings {
    autoscaling_limit_min_cu = 0.25
    autoscaling_limit_max_cu = 0.25
  }
}

resource "upstash_redis_database" "cache" {
  database_name  = local.name
  region         = "global"
  primary_region = "ap-southeast-1"
  tls            = true
  eviction       = true
}
