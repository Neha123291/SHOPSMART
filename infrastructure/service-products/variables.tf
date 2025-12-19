variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "lambda_role_arn" {
  description = "IAM role ARN for Lambda execution"
  type        = string
}

variable "products_table_name" {
  description = "DynamoDB Products table name"
  type        = string
}

variable "jwt_secret_parameter_name" {
  description = "SSM Parameter name for JWT secret"
  type        = string
  default     = "/shopsmart/jwt-secret"
}

variable "product_images_bucket_name" {
  description = "S3 bucket name for product images"
  type        = string
  default     = "shopsmart-product-images-443370696629-dev"
}

variable "waf_web_acl_arn" {
  description = "ARN of the WAF Web ACL to associate with the API Gateway stage"
  type        = string
  default     = ""
}

