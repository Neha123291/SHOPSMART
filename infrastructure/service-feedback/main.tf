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

// Submit Feedback Lambda Function
resource "aws_lambda_function" "submit_feedback_lambda" {
  function_name = "shopsmart-submit-feedback-lambda"
  handler       = "src/handlers/submitFeedback.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/feedback.zip"
  source_code_hash = filebase64sha256("${path.module}/feedback.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      FEEDBACK_TABLE              = var.feedback_table_name
      ORDERS_TABLE                = var.orders_table_name
      JWT_SECRET_PARAMETER_NAME   = var.jwt_secret_parameter_name
    }
  }
}

// Get Feedback By Order ID Lambda Function
resource "aws_lambda_function" "get_feedback_by_order_id_lambda" {
  function_name = "shopsmart-get-feedback-by-order-id-lambda"
  handler       = "src/handlers/getFeedbackByOrderId.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/feedback.zip"
  source_code_hash = filebase64sha256("${path.module}/feedback.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      FEEDBACK_TABLE              = var.feedback_table_name
      ORDERS_TABLE                = var.orders_table_name
      JWT_SECRET_PARAMETER_NAME   = var.jwt_secret_parameter_name
    }
  }
}

// Get All Feedback Lambda Function
resource "aws_lambda_function" "get_all_feedback_lambda" {
  function_name = "shopsmart-get-all-feedback-lambda"
  handler       = "src/handlers/getAllFeedback.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/feedback.zip"
  source_code_hash = filebase64sha256("${path.module}/feedback.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      FEEDBACK_TABLE              = var.feedback_table_name
      JWT_SECRET_PARAMETER_NAME   = var.jwt_secret_parameter_name
    }
  }
}

// API Gateway HTTP API
resource "aws_apigatewayv2_api" "feedback_api" {
  name          = "shopsmart-feedback-api"
  protocol_type = "HTTP"
  
  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
  allow_headers = ["Content-Type", "Authorization", "X-Origin-Verify"]
    max_age       = 300
  }
}

// Submit Feedback Integration
resource "aws_apigatewayv2_integration" "submit_feedback_integration" {
  api_id                = aws_apigatewayv2_api.feedback_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.submit_feedback_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Get Feedback By Order ID Integration
resource "aws_apigatewayv2_integration" "get_feedback_by_order_id_integration" {
  api_id                = aws_apigatewayv2_api.feedback_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.get_feedback_by_order_id_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Get All Feedback Integration
resource "aws_apigatewayv2_integration" "get_all_feedback_integration" {
  api_id                = aws_apigatewayv2_api.feedback_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.get_all_feedback_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Submit Feedback Route
resource "aws_apigatewayv2_route" "submit_feedback_route" {
  api_id    = aws_apigatewayv2_api.feedback_api.id
  route_key = "POST /feedback"
  target    = "integrations/${aws_apigatewayv2_integration.submit_feedback_integration.id}"
}

// Get Feedback By Order ID Route
resource "aws_apigatewayv2_route" "get_feedback_by_order_id_route" {
  api_id    = aws_apigatewayv2_api.feedback_api.id
  route_key = "GET /feedback/order/{orderId}"
  target    = "integrations/${aws_apigatewayv2_integration.get_feedback_by_order_id_integration.id}"
}

// Get All Feedback Route
resource "aws_apigatewayv2_route" "get_all_feedback_route" {
  api_id    = aws_apigatewayv2_api.feedback_api.id
  route_key = "GET /feedback"
  target    = "integrations/${aws_apigatewayv2_integration.get_all_feedback_integration.id}"
}

// CloudWatch Log Group for API Gateway Access Logs
resource "aws_cloudwatch_log_group" "feedback_api_logs" {
  name              = "/aws/apigateway/shopsmart-feedback-api"
  retention_in_days = 7
}

// API Gateway Stage
resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.feedback_api.id
  name        = "$default"
  auto_deploy = true

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.feedback_api_logs.arn
    format = jsonencode({
      requestId           = "$context.requestId"
      routeKey            = "$context.routeKey"
      httpMethod          = "$context.httpMethod"
      status              = "$context.status"
      integrationStatus   = "$context.integrationStatus"
      integrationError    = "$context.integrationErrorMessage"
      errorMessage        = "$context.error.message"
      responseLength      = "$context.responseLength"
    })
  }
}

// Lambda Permissions
resource "aws_lambda_permission" "apigw_invoke_submit_feedback" {
  statement_id  = "AllowAPIGatewayInvokeSubmitFeedback"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.submit_feedback_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.feedback_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_get_feedback_by_order_id" {
  statement_id  = "AllowAPIGatewayInvokeGetFeedbackByOrderId"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_feedback_by_order_id_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.feedback_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_get_all_feedback" {
  statement_id  = "AllowAPIGatewayInvokeGetAllFeedback"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_all_feedback_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.feedback_api.execution_arn}/*/*"
}

// Outputs
output "api_endpoint" {
  value = aws_apigatewayv2_api.feedback_api.api_endpoint
}

output "submit_feedback_url" {
  value = "${aws_apigatewayv2_api.feedback_api.api_endpoint}/feedback"
}

output "get_feedback_by_order_id_url" {
  value = "${aws_apigatewayv2_api.feedback_api.api_endpoint}/feedback/order/{orderId}"
}

output "get_all_feedback_url" {
  value = "${aws_apigatewayv2_api.feedback_api.api_endpoint}/feedback"
}

