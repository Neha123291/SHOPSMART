output "shopsmart_tables" {
  description = "DynamoDB tables created for ShopSmart"
  value = {
    users    = aws_dynamodb_table.users.name
    products = aws_dynamodb_table.products.name
    orders   = aws_dynamodb_table.orders.name
    feedback = aws_dynamodb_table.feedback.name
  }
}

output "shopsmart_table_arns" {
  description = "DynamoDB table ARNs for IAM policies"
  value = {
    users    = aws_dynamodb_table.users.arn
    products = aws_dynamodb_table.products.arn
    orders   = aws_dynamodb_table.orders.arn
    feedback = aws_dynamodb_table.feedback.arn
  }
}

output "kms_key_id" {
  description = "KMS key ID for ShopSmart app secrets"
  value       = aws_kms_key.shopsmart_app.key_id
}

output "kms_key_arn" {
  description = "KMS key ARN for ShopSmart app secrets"
  value       = aws_kms_key.shopsmart_app.arn
}

output "kms_key_alias" {
  description = "KMS key alias for ShopSmart app secrets"
  value       = aws_kms_alias.shopsmart_app_alias.name
}


// IAM Role ARN Output (needed by all Lambdas)

output "lambda_role_arn" {
  description = "IAM role ARN for all Lambda functions"
  value       = aws_iam_role.lambda_role.arn
}


// DynamoDB Users Table Name Output (for Auth)

output "users_table_name" {
  description = "Name of the DynamoDB Users table"
  value       = aws_dynamodb_table.users.name
}

output "jwt_secret_parameter_name" {
  description = "SSM Parameter name for JWT secret"
  value       = aws_ssm_parameter.jwt_secret.name
}