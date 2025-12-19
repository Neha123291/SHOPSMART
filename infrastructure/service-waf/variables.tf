variable "aws_region" {
  description = "AWS region for WAF resources"
  type        = string
  default     = "us-east-1"
}

variable "env" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "waf_name" {
  description = "Name for the WAF Web ACL"
  type        = string
  default     = "shopsmart-waf"
}

variable "cloudfront_distribution_id" {
  description = "CloudFront Distribution ID to associate WAF with"
  type        = string
}

// Rate limiting configuration to prevent abuse
variable "login_rate_limit" {
  description = "Rate limit for login/register endpoints (requests per 5 minutes per IP)"
  type        = number
  default     = 100
}

variable "general_rate_limit" {
  description = "Rate limit for general API endpoints (requests per 5 minutes per IP)"
  type        = number
  default     = 2000
}



