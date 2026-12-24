terraform {
  required_version = ">= 1.5"

  backend "gcs" {
    bucket = "pinyin-pal-nonprod-tfstate"
    prefix = "terraform/state"
  }

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.0, < 8.0"
    }
    neon = {
      source  = "kislerdm/neon"
      version = "~> 0.13"
    }
    upstash = {
      source  = "upstash/upstash"
      version = "~> 2.0"
    }
  }
}

provider "google" {
  project = "pinyin-pal-nonprod"
  # The budgets API bills its calls to a project, not to the signed-in user.
  billing_project       = "pinyin-pal-nonprod"
  user_project_override = true
}

provider "neon" {}

provider "upstash" {}

variable "billing_account" {
  type = string
}

variable "monthly_budget" {
  description = "Alert amount in VND, the billing account's currency"
  type        = number
  default     = 50000
}

variable "neon_org_id" {
  type    = string
  default = "org-empty-wildflower-68701288"
}

module "environment" {
  source = "../../modules/environment"

  environment          = "nonprod"
  project_id           = "pinyin-pal-nonprod"
  billing_account      = var.billing_account
  monthly_budget       = var.monthly_budget
  neon_org_id          = var.neon_org_id
  neon_history_seconds = 21600
}

output "bucket_name" {
  value = module.environment.bucket_name
}

output "service_account_emails" {
  value = module.environment.service_account_emails
}

output "database_url" {
  value     = module.environment.database_url
  sensitive = true
}

output "database_url_pooled" {
  value     = module.environment.database_url_pooled
  sensitive = true
}

output "redis_url" {
  value     = module.environment.redis_url
  sensitive = true
}

# Created outside Terraform (the Upstash connector). This adopts it instead of creating a second one.
import {
  to = module.environment.upstash_redis_database.cache
  id = "f8e8114f-5bbe-45c0-a8d1-601a8b8538ae"
}
