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

// Create Order Lambda Function
resource "aws_lambda_function" "create_order_lambda" {
  function_name = "shopsmart-create-order-lambda"
  handler       = "src/handlers/createOrder.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/orders.zip"
  source_code_hash = filebase64sha256("${path.module}/orders.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      ORDERS_TABLE              = var.orders_table_name
      PRODUCTS_TABLE            = var.products_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
    }
  }
}

// Get Orders Lambda Function
resource "aws_lambda_function" "get_orders_lambda" {
  function_name = "shopsmart-get-orders-lambda"
  handler       = "src/handlers/getOrders.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/orders.zip"
  source_code_hash = filebase64sha256("${path.module}/orders.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      ORDERS_TABLE              = var.orders_table_name
      PRODUCTS_TABLE            = var.products_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
    }
  }
}

// Get Order By ID Lambda Function
resource "aws_lambda_function" "get_order_by_id_lambda" {
  function_name = "shopsmart-get-order-by-id-lambda"
  handler       = "src/handlers/getOrderById.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/orders.zip"
  source_code_hash = filebase64sha256("${path.module}/orders.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      ORDERS_TABLE              = var.orders_table_name
      PRODUCTS_TABLE            = var.products_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
    }
  }
}

// Update Order Status Lambda Function
resource "aws_lambda_function" "update_order_status_lambda" {
  function_name = "shopsmart-update-order-status-lambda"
  handler       = "src/handlers/updateOrderStatus.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/orders.zip"
  source_code_hash = filebase64sha256("${path.module}/orders.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      ORDERS_TABLE              = var.orders_table_name
      PRODUCTS_TABLE            = var.products_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
    }
  }
}

// API Gateway HTTP API
resource "aws_apigatewayv2_api" "orders_api" {
  name          = "shopsmart-orders-api"
  protocol_type = "HTTP"
  
  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
  allow_headers = ["Content-Type", "Authorization", "X-Origin-Verify"]
    max_age       = 300
  }
}

// Create Order Integration
resource "aws_apigatewayv2_integration" "create_order_integration" {
  api_id                = aws_apigatewayv2_api.orders_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.create_order_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Get Orders Integration
resource "aws_apigatewayv2_integration" "get_orders_integration" {
  api_id                = aws_apigatewayv2_api.orders_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.get_orders_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Get Order By ID Integration
resource "aws_apigatewayv2_integration" "get_order_by_id_integration" {
  api_id                = aws_apigatewayv2_api.orders_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.get_order_by_id_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Update Order Status Integration
resource "aws_apigatewayv2_integration" "update_order_status_integration" {
  api_id                = aws_apigatewayv2_api.orders_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.update_order_status_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Create Order Route
resource "aws_apigatewayv2_route" "create_order_route" {
  api_id    = aws_apigatewayv2_api.orders_api.id
  route_key = "POST /orders"
  target    = "integrations/${aws_apigatewayv2_integration.create_order_integration.id}"
}

// Get Orders Route
resource "aws_apigatewayv2_route" "get_orders_route" {
  api_id    = aws_apigatewayv2_api.orders_api.id
  route_key = "GET /orders"
  target    = "integrations/${aws_apigatewayv2_integration.get_orders_integration.id}"
}

// Get Order By ID Route
resource "aws_apigatewayv2_route" "get_order_by_id_route" {
  api_id    = aws_apigatewayv2_api.orders_api.id
  route_key = "GET /orders/{id}"
  target    = "integrations/${aws_apigatewayv2_integration.get_order_by_id_integration.id}"
}

// Update Order Status Route
resource "aws_apigatewayv2_route" "update_order_status_route" {
  api_id    = aws_apigatewayv2_api.orders_api.id
  route_key = "PUT /orders/{id}/status"
  target    = "integrations/${aws_apigatewayv2_integration.update_order_status_integration.id}"
}

// CloudWatch Log Group for API Gateway Access Logs
resource "aws_cloudwatch_log_group" "orders_api_logs" {
  name              = "/aws/apigateway/shopsmart-orders-api"
  retention_in_days = 7
}

// API Gateway Stage
resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.orders_api.id
  name        = "$default"
  auto_deploy = true

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.orders_api_logs.arn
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
resource "aws_lambda_permission" "apigw_invoke_create_order" {
  statement_id  = "AllowAPIGatewayInvokeCreateOrder"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.create_order_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.orders_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_get_orders" {
  statement_id  = "AllowAPIGatewayInvokeGetOrders"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_orders_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.orders_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_get_order_by_id" {
  statement_id  = "AllowAPIGatewayInvokeGetOrderById"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_order_by_id_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.orders_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_update_order_status" {
  statement_id  = "AllowAPIGatewayInvokeUpdateOrderStatus"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.update_order_status_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.orders_api.execution_arn}/*/*"
}

// Outputs
output "api_endpoint" {
  value = aws_apigatewayv2_api.orders_api.api_endpoint
}

output "create_order_url" {
  value = "${aws_apigatewayv2_api.orders_api.api_endpoint}/orders"
}

output "get_orders_url" {
  value = "${aws_apigatewayv2_api.orders_api.api_endpoint}/orders"
}

output "get_order_by_id_url" {
  value = "${aws_apigatewayv2_api.orders_api.api_endpoint}/orders/{id}"
}

output "update_order_status_url" {
  value = "${aws_apigatewayv2_api.orders_api.api_endpoint}/orders/{id}/status"
}

