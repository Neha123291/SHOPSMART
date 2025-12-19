terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}


// SNS Topic for Low Stock Alerts

resource "aws_sns_topic" "low_stock_alerts" {
  name = "shopsmart-low-stock-topic"
  
  tags = {
    Service = "ShopSmart"
    Purpose = "InventoryMonitoring"
  }
}


// SNS Email Subscription

resource "aws_sns_topic_subscription" "low_stock_email" {
  topic_arn = aws_sns_topic.low_stock_alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}


// Inventory Check Lambda Function

resource "aws_lambda_function" "inventory_check" {
  function_name = "shopsmart-inventory-check-lambda"
  handler       = "src/handlers/checkInventory.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/inventory.zip"
  source_code_hash = filebase64sha256("${path.module}/inventory.zip")

  role = var.lambda_role_arn

  timeout = 60  // Set timeout to 60 seconds to allow time for scanning all products

  environment {
    variables = {
      PRODUCTS_TABLE      = var.products_table_name
      SNS_TOPIC_ARN      = aws_sns_topic.low_stock_alerts.arn
      LOW_STOCK_THRESHOLD = var.low_stock_threshold
    }
  }

  tags = {
    Service = "ShopSmart"
    Purpose = "InventoryMonitoring"
  }
}


// EventBridge Rule (Scheduler)

resource "aws_cloudwatch_event_rule" "inventory_check_schedule" {
  name                = "shopsmart-inventory-check-schedule"
  description         = "Triggers inventory check for low stock alerts"
  schedule_expression = var.check_schedule

  tags = {
    Service = "ShopSmart"
    Purpose = "InventoryMonitoring"
  }
}


// EventBridge Target (Lambda)

resource "aws_cloudwatch_event_target" "inventory_check_target" {
  rule      = aws_cloudwatch_event_rule.inventory_check_schedule.name
  target_id = "InventoryCheckLambdaTarget"
  arn       = aws_lambda_function.inventory_check.arn
}


// Lambda Permission for EventBridge

resource "aws_lambda_permission" "allow_eventbridge" {
  statement_id  = "AllowExecutionFromEventBridge"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.inventory_check.function_name
  principal      = "events.amazonaws.com"
  source_arn     = aws_cloudwatch_event_rule.inventory_check_schedule.arn
}


// CloudWatch Log Group

resource "aws_cloudwatch_log_group" "inventory_check_logs" {
  name              = "/aws/lambda/shopsmart-inventory-check-lambda"
  retention_in_days = 7

  tags = {
    Service = "ShopSmart"
    Purpose = "InventoryMonitoring"
  }
}



