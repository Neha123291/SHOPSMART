variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "lambda_role_arn" {
  description = "IAM role ARN for Lambda execution"
  type        = string
}

variable "feedback_table_name" {
  description = "DynamoDB Feedback table name"
  type        = string
}

variable "orders_table_name" {
  description = "DynamoDB Orders table name (needed to verify order ownership and status)"
  type        = string
}

variable "jwt_secret_parameter_name" {
  description = "SSM Parameter name for JWT secret"
  type        = string
  default     = "/shopsmart/jwt-secret"
}

variable "waf_web_acl_arn" {
  description = "ARN of the WAF Web ACL to associate with the API Gateway stage"
  type        = string
  default     = ""
}



