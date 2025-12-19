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

// Lambda function to retrieve all products from the database
resource "aws_lambda_function" "get_products_lambda" {
  function_name = "shopsmart-get-products-lambda"
  handler       = "src/handlers/getProducts.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/products.zip"
  source_code_hash = filebase64sha256("${path.module}/products.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      PRODUCTS_TABLE = var.products_table_name
    }
  }
}

// Lambda function to retrieve a single product by its ID
resource "aws_lambda_function" "get_product_by_id_lambda" {
  function_name = "shopsmart-get-product-by-id-lambda"
  handler       = "src/handlers/getProductById.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/products.zip"
  source_code_hash = filebase64sha256("${path.module}/products.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      PRODUCTS_TABLE              = var.products_table_name
      PRODUCT_IMAGES_BUCKET      = var.product_images_bucket_name
    }
  }
}

// Lambda function to create a new product in the database
resource "aws_lambda_function" "create_product_lambda" {
  function_name = "shopsmart-create-product-lambda"
  handler       = "src/handlers/createProduct.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/products.zip"
  source_code_hash = filebase64sha256("${path.module}/products.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      PRODUCTS_TABLE              = var.products_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
      PRODUCT_IMAGES_BUCKET      = var.product_images_bucket_name
    }
  }
}

// Lambda function to update an existing product in the database
resource "aws_lambda_function" "update_product_lambda" {
  function_name = "shopsmart-update-product-lambda"
  handler       = "src/handlers/updateProduct.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/products.zip"
  source_code_hash = filebase64sha256("${path.module}/products.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      PRODUCTS_TABLE              = var.products_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
      PRODUCT_IMAGES_BUCKET      = var.product_images_bucket_name
    }
  }
}

// Lambda function to delete a product from the database
resource "aws_lambda_function" "delete_product_lambda" {
  function_name = "shopsmart-delete-product-lambda"
  handler       = "src/handlers/deleteProduct.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/products.zip"
  source_code_hash = filebase64sha256("${path.module}/products.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      PRODUCTS_TABLE              = var.products_table_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
      PRODUCT_IMAGES_BUCKET      = var.product_images_bucket_name
    }
  }
}

// Lambda function to generate a presigned URL for uploading product images to S3
resource "aws_lambda_function" "get_upload_url_lambda" {
  function_name = "shopsmart-get-upload-url-lambda"
  handler       = "src/handlers/getUploadUrl.handler"
  runtime       = "nodejs18.x"

  filename         = "${path.module}/products.zip"
  source_code_hash = filebase64sha256("${path.module}/products.zip")

  role = var.lambda_role_arn

  environment {
    variables = {
      PRODUCT_IMAGES_BUCKET      = var.product_images_bucket_name
      JWT_SECRET_PARAMETER_NAME = var.jwt_secret_parameter_name
    }
  }
}

// Create the HTTP API Gateway for the products service
resource "aws_apigatewayv2_api" "products_api" {
  name          = "shopsmart-products-api"
  protocol_type = "HTTP"
  
  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
  allow_headers = ["Content-Type", "Authorization", "X-Origin-Verify"]
    max_age       = 300
  }
}

// Connect the get products endpoint to its Lambda function
resource "aws_apigatewayv2_integration" "get_products_integration" {
  api_id                = aws_apigatewayv2_api.products_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.get_products_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Connect the get product by ID endpoint to its Lambda function
resource "aws_apigatewayv2_integration" "get_product_by_id_integration" {
  api_id                = aws_apigatewayv2_api.products_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.get_product_by_id_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Connect the create product endpoint to its Lambda function
resource "aws_apigatewayv2_integration" "create_product_integration" {
  api_id                = aws_apigatewayv2_api.products_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.create_product_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Connect the update product endpoint to its Lambda function
resource "aws_apigatewayv2_integration" "update_product_integration" {
  api_id                = aws_apigatewayv2_api.products_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.update_product_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Connect the delete product endpoint to its Lambda function
resource "aws_apigatewayv2_integration" "delete_product_integration" {
  api_id                = aws_apigatewayv2_api.products_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.delete_product_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Connect the get upload URL endpoint to its Lambda function
resource "aws_apigatewayv2_integration" "get_upload_url_integration" {
  api_id                = aws_apigatewayv2_api.products_api.id
  integration_type      = "AWS_PROXY"
  integration_uri       = aws_lambda_function.get_upload_url_lambda.invoke_arn
  payload_format_version = "2.0"
}

// Define the route for getting all products
resource "aws_apigatewayv2_route" "get_products_route" {
  api_id    = aws_apigatewayv2_api.products_api.id
  route_key = "GET /products"
  target    = "integrations/${aws_apigatewayv2_integration.get_products_integration.id}"
}

// Define the route for getting a product by its ID
resource "aws_apigatewayv2_route" "get_product_by_id_route" {
  api_id    = aws_apigatewayv2_api.products_api.id
  route_key = "GET /products/{id}"
  target    = "integrations/${aws_apigatewayv2_integration.get_product_by_id_integration.id}"
}

// Define the route for creating a new product
resource "aws_apigatewayv2_route" "create_product_route" {
  api_id    = aws_apigatewayv2_api.products_api.id
  route_key = "POST /products"
  target    = "integrations/${aws_apigatewayv2_integration.create_product_integration.id}"
}

// Define the route for updating an existing product
resource "aws_apigatewayv2_route" "update_product_route" {
  api_id    = aws_apigatewayv2_api.products_api.id
  route_key = "PUT /products/{id}"
  target    = "integrations/${aws_apigatewayv2_integration.update_product_integration.id}"
}

// Define the route for deleting a product
resource "aws_apigatewayv2_route" "delete_product_route" {
  api_id    = aws_apigatewayv2_api.products_api.id
  route_key = "DELETE /products/{id}"
  target    = "integrations/${aws_apigatewayv2_integration.delete_product_integration.id}"
}

// Define the route for getting a presigned upload URL
resource "aws_apigatewayv2_route" "get_upload_url_route" {
  api_id    = aws_apigatewayv2_api.products_api.id
  route_key = "POST /products/image/upload-url"
  target    = "integrations/${aws_apigatewayv2_integration.get_upload_url_integration.id}"
}

// Create a CloudWatch log group to store API Gateway access logs
resource "aws_cloudwatch_log_group" "products_api_logs" {
  name              = "/aws/apigateway/shopsmart-products-api"
  retention_in_days = 7
}

// Create the default API Gateway stage with access logging enabled
resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.products_api.id
  name        = "$default"
  auto_deploy = true

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.products_api_logs.arn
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

// Allow API Gateway to invoke the get products Lambda function
resource "aws_lambda_permission" "apigw_invoke_get_products" {
  statement_id  = "AllowAPIGatewayInvokeGetProducts"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_products_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.products_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_get_product_by_id" {
  statement_id  = "AllowAPIGatewayInvokeGetProductById"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_product_by_id_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.products_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_create_product" {
  statement_id  = "AllowAPIGatewayInvokeCreateProduct"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.create_product_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.products_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_update_product" {
  statement_id  = "AllowAPIGatewayInvokeUpdateProduct"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.update_product_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.products_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_delete_product" {
  statement_id  = "AllowAPIGatewayInvokeDeleteProduct"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.delete_product_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.products_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "apigw_invoke_get_upload_url" {
  statement_id  = "AllowAPIGatewayInvokeGetUploadUrl"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_upload_url_lambda.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.products_api.execution_arn}/*/*"
}

// Output the API endpoint URL for use in other services
output "api_endpoint" {
  value = aws_apigatewayv2_api.products_api.api_endpoint
}

output "get_products_url" {
  value = "${aws_apigatewayv2_api.products_api.api_endpoint}/products"
}

output "get_product_by_id_url" {
  value = "${aws_apigatewayv2_api.products_api.api_endpoint}/products/{id}"
}

output "create_product_url" {
  value = "${aws_apigatewayv2_api.products_api.api_endpoint}/products"
}

output "update_product_url" {
  value = "${aws_apigatewayv2_api.products_api.api_endpoint}/products/{id}"
}

output "delete_product_url" {
  value = "${aws_apigatewayv2_api.products_api.api_endpoint}/products/{id}"
}

