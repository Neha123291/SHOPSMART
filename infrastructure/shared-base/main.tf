terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}


// USERS TABLE

resource "aws_dynamodb_table" "users" {
  name         = "ShopSmart-Users"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "userId"

  attribute {
    name = "userId"
    type = "S"
  }

  // Global Secondary Index on email field to quickly find users during login
  attribute {
    name = "email"
    type = "S"
  }

  global_secondary_index {
    name            = "EmailIndex"
    hash_key        = "email"
    projection_type = "ALL"
  }

  tags = {
    Service = "ShopSmart"
    Table   = "Users"
  }
}


// PRODUCTS TABLE

resource "aws_dynamodb_table" "products" {
  name         = "ShopSmart-Products"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "productId"

  attribute {
    name = "productId"
    type = "S"
  }

  // Global Secondary Index to browse products by category, sorted by creation date
  attribute {
    name = "category"
    type = "S"
  }
  attribute {
    name = "createdAt"
    type = "S"
  }

  global_secondary_index {
    name               = "CategoryIndex"
    hash_key           = "category"
    range_key          = "createdAt"
    projection_type    = "ALL"
  }

  tags = {
    Service = "ShopSmart"
    Table   = "Products"
  }
}


// ORDERS TABLE

resource "aws_dynamodb_table" "orders" {
  name         = "ShopSmart-Orders"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "orderId"

  attribute {
    name = "orderId"
    type = "S"
  }

  // Global Secondary Index to get all orders for a user, sorted by creation date
  attribute {
    name = "userId"
    type = "S"
  }
  attribute {
    name = "createdAt"
    type = "S"
  }

  global_secondary_index {
    name               = "UserOrdersIndex"
    hash_key           = "userId"
    range_key          = "createdAt"
    projection_type    = "ALL"
  }

  tags = {
    Service = "ShopSmart"
    Table   = "Orders"
  }
}


// FEEDBACK TABLE

resource "aws_dynamodb_table" "feedback" {
  name         = "ShopSmart-Feedback"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "feedbackId"

  attribute {
    name = "feedbackId"
    type = "S"
  }

  // Global Secondary Index to quickly find feedback for a specific order
  attribute {
    name = "orderId"
    type = "S"
  }

  global_secondary_index {
    name            = "OrderFeedbackIndex"
    hash_key        = "orderId"
    projection_type = "ALL"
  }

  tags = {
    Service = "ShopSmart"
    Table   = "Feedback"
  }
}


// SSM PARAMETER: JWT SECRET

resource "aws_ssm_parameter" "jwt_secret" {
  name        = "/shopsmart/jwt-secret"
  description = "JWT signing secret for ShopSmart authentication"
  type        = "SecureString"
  value       = var.jwt_secret 
  key_id      = aws_kms_key.shopsmart_app.key_id

  tags = {
    Service = "ShopSmart"
    Type    = "Secret"
  }
}