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


// Get AWS Account ID (for bucket name)

data "aws_caller_identity" "current" {}


// S3 Bucket for React Frontend

resource "aws_s3_bucket" "frontend_bucket" {
  // Bucket must be globally unique
  bucket = "${var.project_name}-frontend-${data.aws_caller_identity.current.account_id}-${var.environment}"

  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "frontend"
  }
}

// Block all public access (we'll use CloudFront OAC)
resource "aws_s3_bucket_public_access_block" "frontend_public_block" {
  bucket = aws_s3_bucket.frontend_bucket.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

// Enable basic bucket ownership controls
resource "aws_s3_bucket_ownership_controls" "frontend_ownership" {
  bucket = aws_s3_bucket.frontend_bucket.id

  rule {
    object_ownership = "BucketOwnerPreferred"
  }
}


// CloudFront Origin Access Control (OAC)
// This lets CloudFront read from a PRIVATE S3 bucket securely.

resource "aws_cloudfront_origin_access_control" "oac" {
  name                              = "${var.project_name}-frontend-oac"
  description                       = "OAC for ${var.project_name} frontend"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}


// CloudFront Origin Request Policy (for API Gateway security)

resource "aws_cloudfront_origin_request_policy" "api_origin_policy" {
  count = var.auth_api_endpoint != "" ? 1 : 0
  
  name    = "${var.project_name}-api-origin-policy"
  comment = "Origin request policy for API Gateway security"

  headers_config {
    // Authorization header cannot be whitelisted in this policy, but it will pass through when requests are not cached
    header_behavior = "none"
  }

  query_strings_config {
    query_string_behavior = "all"
  }

  cookies_config {
    cookie_behavior = "all"
  }
}


// CloudFront Cache Policy

resource "aws_cloudfront_cache_policy" "api_no_cache_policy" {
  count = var.auth_api_endpoint != "" ? 1 : 0
  
  name        = "${var.project_name}-api-no-cache-policy"
  comment     = "No-cache policy for API Gateway endpoints"
  default_ttl = 0
  max_ttl     = 0
  min_ttl     = 0

  parameters_in_cache_key_and_forwarded_to_origin {
    enable_accept_encoding_brotli = false
    enable_accept_encoding_gzip   = false

    cookies_config {
      cookie_behavior = "none"
    }

    headers_config {
      header_behavior = "none"
    }

    query_strings_config {
      query_string_behavior = "none"
    }
  }
}


// CloudFront Distribution

resource "aws_cloudfront_distribution" "frontend_distribution" {
  enabled             = true
  comment             = "${var.project_name} frontend and API distribution"
  default_root_object = "index.html"

  // S3 origin serves the React frontend application
  origin {
    domain_name              = aws_s3_bucket.frontend_bucket.bucket_regional_domain_name
    origin_id                = "s3-frontend-origin"
    origin_access_control_id = aws_cloudfront_origin_access_control.oac.id
  }

  // API Gateway Origins 
  dynamic "origin" {
    for_each = var.auth_api_endpoint != "" ? [1] : []
    content {
      domain_name = replace(var.auth_api_endpoint, "https://", "")
      origin_id   = "api-auth-origin"

      custom_origin_config {
        http_port              = 443
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
      }

      custom_header {
        name  = "X-Origin-Verify"
        value = var.cloudfront_origin_secret != "" ? var.cloudfront_origin_secret : "shopsmart-cloudfront-verify-${data.aws_caller_identity.current.account_id}"
      }
    }
  }

  dynamic "origin" {
    for_each = var.products_api_endpoint != "" ? [1] : []
    content {
      domain_name = replace(var.products_api_endpoint, "https://", "")
      origin_id   = "api-products-origin"

      custom_origin_config {
        http_port              = 443
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
      }

      custom_header {
        name  = "X-Origin-Verify"
        value = var.cloudfront_origin_secret != "" ? var.cloudfront_origin_secret : "shopsmart-cloudfront-verify-${data.aws_caller_identity.current.account_id}"
      }
    }
  }

  dynamic "origin" {
    for_each = var.orders_api_endpoint != "" ? [1] : []
    content {
      domain_name = replace(var.orders_api_endpoint, "https://", "")
      origin_id   = "api-orders-origin"

      custom_origin_config {
        http_port              = 443
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
      }

      custom_header {
        name  = "X-Origin-Verify"
        value = var.cloudfront_origin_secret != "" ? var.cloudfront_origin_secret : "shopsmart-cloudfront-verify-${data.aws_caller_identity.current.account_id}"
      }
    }
  }

  dynamic "origin" {
    for_each = var.feedback_api_endpoint != "" ? [1] : []
    content {
      domain_name = replace(var.feedback_api_endpoint, "https://", "")
      origin_id   = "api-feedback-origin"

      custom_origin_config {
        http_port              = 443
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
      }

      custom_header {
        name  = "X-Origin-Verify"
        value = var.cloudfront_origin_secret != "" ? var.cloudfront_origin_secret : "shopsmart-cloudfront-verify-${data.aws_caller_identity.current.account_id}"
      }
    }
  }

  // Default Cache Behavior (S3 Frontend)
  default_cache_behavior {
    target_origin_id       = "s3-frontend-origin"
    viewer_protocol_policy = "redirect-to-https" // Always redirect HTTP to HTTPS for security

    allowed_methods = ["GET", "HEAD", "OPTIONS"]
    cached_methods  = ["GET", "HEAD"]

    compress = true

    forwarded_values {
      query_string = false

      cookies {
        forward = "none"
      }
    }
  }

  // Cache Behavior for Auth API
  dynamic "ordered_cache_behavior" {
    for_each = var.auth_api_endpoint != "" ? [1] : []
    content {
      
      path_pattern           = "/auth*"
      target_origin_id       = "api-auth-origin"
      viewer_protocol_policy = "redirect-to-https"

      allowed_methods = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods  = ["GET", "HEAD"]

      cache_policy_id            = aws_cloudfront_cache_policy.api_no_cache_policy[0].id
      //  policy forwards all headers and cookies except the Host header to the API Gateway
      origin_request_policy_id   = "216adef6-5c7f-47e4-b989-5492eafa07d3"
      response_headers_policy_id  = null

      compress = true
    }
  }

  // Cache Behavior for Products API
  dynamic "ordered_cache_behavior" {
    for_each = var.products_api_endpoint != "" ? [1] : []
    content {
     
      path_pattern           = "/products*"
      target_origin_id       = "api-products-origin"
      viewer_protocol_policy = "redirect-to-https"

      allowed_methods = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods  = ["GET", "HEAD"]

      cache_policy_id            = aws_cloudfront_cache_policy.api_no_cache_policy[0].id
      origin_request_policy_id   = "216adef6-5c7f-47e4-b989-5492eafa07d3"
      response_headers_policy_id  = null

      compress = true
    }
  }

  // Cache Behavior for Orders API
  dynamic "ordered_cache_behavior" {
    for_each = var.orders_api_endpoint != "" ? [1] : []
    content {
      
      path_pattern           = "/orders*"
      target_origin_id       = "api-orders-origin"
      viewer_protocol_policy = "redirect-to-https"

      allowed_methods = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods  = ["GET", "HEAD"]

      cache_policy_id            = aws_cloudfront_cache_policy.api_no_cache_policy[0].id
      origin_request_policy_id   = "216adef6-5c7f-47e4-b989-5492eafa07d3"
      response_headers_policy_id  = null

      compress = true
    }
  }

  // Cache Behavior for Feedback API
  dynamic "ordered_cache_behavior" {
    for_each = var.feedback_api_endpoint != "" ? [1] : []
    content {
      
      path_pattern           = "/feedback*"
      target_origin_id       = "api-feedback-origin"
      viewer_protocol_policy = "redirect-to-https"

      allowed_methods = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods  = ["GET", "HEAD"]

      cache_policy_id            = aws_cloudfront_cache_policy.api_no_cache_policy[0].id
      origin_request_policy_id   = "216adef6-5c7f-47e4-b989-5492eafa07d3"
      response_headers_policy_id  = null

      compress = true
    }
  }

  price_class = "PriceClass_100" 

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
    // When you have a custom domain, you can use an ACM certificate here instead
  }

  // Associate WAF Web ACL 
  web_acl_id = var.waf_web_acl_arn != "" ? var.waf_web_acl_arn : null

  tags = {
    Project     = var.project_name
    Environment = var.environment
    Service     = "frontend"
  }
}


// S3 Bucket Policy: Allow CloudFront OAC Read Access

data "aws_iam_policy_document" "frontend_bucket_policy" {
  statement {
    sid = "AllowCloudFrontOACRead"

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    actions = [
      "s3:GetObject"
    ]

    resources = [
      "${aws_s3_bucket.frontend_bucket.arn}/*"
    ]

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values = [
        aws_cloudfront_distribution.frontend_distribution.arn
      ]
    }
  }
}

resource "aws_s3_bucket_policy" "frontend_policy" {
  bucket = aws_s3_bucket.frontend_bucket.id
  policy = data.aws_iam_policy_document.frontend_bucket_policy.json

  depends_on = [aws_cloudfront_distribution.frontend_distribution]
}

