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

// Login Lambda Function
resource "aws_lambda_function" "login_lambda" {
  function_name = "shopsmart-login-lambda"
  handler       = "src/handlers/login.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/auth.zip"
  source_code_hash = filebase64sha256("${path.module}/auth.zip")

  role = var.lambda_role_arn

  timeout = 30  // Set timeout to 30 seconds to handle SSM parameter retrieval on cold starts

  environment {
    variables = {
      USERS_TABLE              = var.users_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
    }
  }
}

// Register Lambda Function
resource "aws_lambda_function" "register_lambda" {
  function_name = "shopsmart-register-lambda"
  handler       = "src/handlers/register.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/auth.zip"
  source_code_hash = filebase64sha256("${path.module}/auth.zip")

  role = var.lambda_role_arn

  timeout = 30  // Set timeout to 30 seconds to handle SSM parameter retrieval on cold starts

  environment {
    variables = {
      USERS_TABLE              = var.users_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
    }
  }
}

// API Gateway HTTP API
resource "aws_apigatewayv2_api" "auth_api" {
  name          = "shopsmart-auth-api"
  protocol_type = "HTTP"
  
  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
  allow_headers = ["Content-Type", "Authorization", "X-Origin-Verify"]
    max_age       = 300
  }
}

// Login Integration
resource "aws_apigatewayv2_integration" "login_integration" {
  api_id                = aws_apigatewayv2_api.auth_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.login_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Register Integration
resource "aws_apigatewayv2_integration" "register_integration" {
  api_id                = aws_apigatewayv2_api.auth_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.register_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Login Route
resource "aws_apigatewayv2_route" "login_route" {
  api_id    = aws_apigatewayv2_api.auth_api.id
  route_key = "POST /auth/login"
  target    = "integrations/${aws_apigatewayv2_integration.login_integration.id}"
}

// Register Route
resource "aws_apigatewayv2_route" "register_route" {
  api_id    = aws_apigatewayv2_api.auth_api.id
  route_key = "POST /auth/register"
  target    = "integrations/${aws_apigatewayv2_integration.register_integration.id}"
}

// CloudWatch Log Group for API Gateway Access Logs
resource "aws_cloudwatch_log_group" "auth_api_logs" {
  name              = "/aws/apigateway/shopsmart-auth-api"
  retention_in_days = 7
}

// API Gateway Stage 
resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.auth_api.id
  name        = "$default"
  auto_deploy = true

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.auth_api_logs.arn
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

// Lambda Permission for Login
resource "aws_lambda_permission" "apigw_invoke_login" {
  statement_id  = "AllowAPIGatewayInvokeLogin"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.login_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.auth_api.execution_arn}/*/*"
}

// Lambda Permission for Register
resource "aws_lambda_permission" "apigw_invoke_register" {
  statement_id  = "AllowAPIGatewayInvokeRegister"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.register_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.auth_api.execution_arn}/*/*"
}

// Outputs
output "login_api_url" {
  value = "${aws_apigatewayv2_api.auth_api.api_endpoint}/auth/login"
}

output "register_api_url" {
  value = "${aws_apigatewayv2_api.auth_api.api_endpoint}/auth/register"
}

output "api_endpoint" {
  value = aws_apigatewayv2_api.auth_api.api_endpoint
}
