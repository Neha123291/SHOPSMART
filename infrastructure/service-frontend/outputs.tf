output "frontend_bucket_name" {
  description = "S3 bucket name for the ShopSmart frontend"
  value       = aws_s3_bucket.frontend_bucket.bucket
}

output "cloudfront_domain_name" {
  description = "CloudFront domain for accessing the frontend"
  value       = aws_cloudfront_distribution.frontend_distribution.domain_name
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID"
  value       = aws_cloudfront_distribution.frontend_distribution.id
}

output "cloudfront_distribution_arn" {
  description = "CloudFront distribution ARN"
  value       = aws_cloudfront_distribution.frontend_distribution.arn
}

output "s3_bucket_arn" {
  description = "S3 bucket ARN"
  value       = aws_s3_bucket.frontend_bucket.arn
}

