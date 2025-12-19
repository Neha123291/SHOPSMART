variable "aws_region" {
  description = "AWS region to deploy ShopSmart shared resources"
  type        = string
  default     = "us-east-1"
}

variable "jwt_secret" {
  description = "JWT signing secret for authentication"
  type        = string
  sensitive   = true
}