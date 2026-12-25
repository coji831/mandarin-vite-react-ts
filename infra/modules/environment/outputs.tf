output "bucket_name" {
  value = google_storage_bucket.data.name
}

output "service_account_emails" {
  value = { for key, account in google_service_account.app : key => account.email }
}

output "database_url" {
  description = "Direct connection, for migrations"
  value       = neon_project.db.connection_uri
  sensitive   = true
}

output "database_url_pooled" {
  value     = neon_project.db.connection_uri_pooler
  sensitive = true
}
