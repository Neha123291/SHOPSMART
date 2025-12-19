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

variable "alert_email" {
  description = "Email address to receive low stock alerts"
  type        = string
}

variable "low_stock_threshold" {
  description = "Stock threshold for low stock alerts"
  type        = number
  default     = 20
}

variable "check_schedule" {
  description = "EventBridge schedule expression (e.g., rate(5 minutes) or cron(0 * * * ? *))"
  type        = string
  default     = "rate(5 minutes)"
}

