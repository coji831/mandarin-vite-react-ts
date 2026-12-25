terraform {
  required_version = ">= 1.5"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.0, < 8.0"
    }
  }
}

variable "billing_account" {
  description = "Billing account ID the new projects are linked to"
  type        = string
}

variable "region" {
  type    = string
  default = "ASIA-SOUTHEAST1"
}

locals {
  environments = toset(["nonprod", "prod"])
}

# Project IDs are global across Google Cloud. If one is taken, change it here and in envs/.
resource "google_project" "env" {
  for_each        = local.environments
  project_id      = "pinyin-pal-${each.key}"
  name            = "pinyin-pal-${each.key}"
  billing_account = var.billing_account
}

resource "google_project_service" "storage" {
  for_each           = local.environments
  project            = google_project.env[each.key].project_id
  service            = "storage.googleapis.com"
  disable_on_destroy = false
}

resource "google_storage_bucket" "state" {
  for_each                    = local.environments
  project                     = google_project.env[each.key].project_id
  name                        = "pinyin-pal-${each.key}-tfstate"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"

  versioning {
    enabled = true
  }

  depends_on = [google_project_service.storage]
}

# The environments call Google on behalf of their own project, which needs this on first.
resource "google_project_service" "serviceusage" {
  for_each           = local.environments
  project            = google_project.env[each.key].project_id
  service            = "serviceusage.googleapis.com"
  disable_on_destroy = false
}
