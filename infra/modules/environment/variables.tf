variable "environment" {
  type = string
  validation {
    condition     = contains(["nonprod", "prod"], var.environment)
    error_message = "environment must be nonprod or prod."
  }
}

variable "project_id" {
  type = string
}

variable "region" {
  type    = string
  default = "ASIA-SOUTHEAST1"
}

variable "billing_account" {
  type = string
}

variable "monthly_budget" {
  description = "Monthly budget for the project, in the billing account's currency"
  type        = number
}

variable "neon_org_id" {
  type = string
}

variable "neon_history_seconds" {
  description = "How far back the database can be restored"
  type        = number
}
