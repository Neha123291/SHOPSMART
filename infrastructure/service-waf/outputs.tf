output "waf_web_acl_id" {
  description = "WAF Web ACL ID"
  value       = aws_wafv2_web_acl.main.id
}

output "waf_web_acl_arn" {
  description = "WAF Web ACL ARN (for CloudFront association)"
  value       = aws_wafv2_web_acl.main.arn
}

output "waf_web_acl_name" {
  description = "WAF Web ACL Name"
  value       = aws_wafv2_web_acl.main.name
}

output "cloudfront_distribution_id" {
  description = "CloudFront Distribution ID that WAF should be associated with"
  value       = var.cloudfront_distribution_id
}
