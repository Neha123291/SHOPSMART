variable "aws_region" {
  description = "AWS region for frontend hosting"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name prefix"
  type        = string
  default     = "shopsmart"
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "dev"
}

// API Gateway endpoints that CloudFront will use as origins
variable "auth_api_endpoint" {
  description = "Auth API Gateway endpoint URL"
  type        = string
  default     = ""
}

variable "products_api_endpoint" {
  description = "Products API Gateway endpoint URL"
  type        = string
  default     = ""
}

variable "orders_api_endpoint" {
  description = "Orders API Gateway endpoint URL"
  type        = string
  default     = ""
}

variable "feedback_api_endpoint" {
  description = "Feedback API Gateway endpoint URL"
  type        = string
  default     = ""
}

variable "cloudfront_origin_secret" {
  description = "Secret header value to secure API Gateway from direct access"
  type        = string
  sensitive   = true
  default     = ""
}

variable "waf_web_acl_arn" {
  description = "WAF Web ACL ARN (CLOUDFRONT scope) to associate with CloudFront"
  type        = string
  default     = ""
}

