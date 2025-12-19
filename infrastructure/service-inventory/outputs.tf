output "sns_topic_arn" {
  description = "ARN of the SNS topic for low stock alerts"
  value       = aws_sns_topic.low_stock_alerts.arn
}

output "sns_topic_name" {
  description = "Name of the SNS topic for low stock alerts"
  value       = aws_sns_topic.low_stock_alerts.name
}

output "lambda_function_name" {
  description = "Name of the inventory check Lambda function"
  value       = aws_lambda_function.inventory_check.function_name
}

output "lambda_function_arn" {
  description = "ARN of the inventory check Lambda function"
  value       = aws_lambda_function.inventory_check.arn
}

output "eventbridge_rule_name" {
  description = "Name of the EventBridge rule"
  value       = aws_cloudwatch_event_rule.inventory_check_schedule.name
}




