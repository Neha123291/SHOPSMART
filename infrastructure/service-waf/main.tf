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

// Data source to get CloudFront distribution
data "aws_cloudfront_distribution" "frontend_distribution" {
  id = var.cloudfront_distribution_id
}

//  a WAF Web ACL with CLOUDFRONT scope to protect  CloudFront distribution
resource "aws_wafv2_web_acl" "main" {
  name        = var.waf_name
  description = "WAF for ShopSmart CloudFront - protects frontend and API Gateway endpoints"
  scope       = "CLOUDFRONT"  

  default_action {
    allow {}
  }

  // AWS managed rule that protects against common web attacks
  rule {
    name     = "AWSManagedRulesCommonRuleSet"
    priority = 1

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesCommonRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "CommonRuleSetMetric"
      sampled_requests_enabled   = true
    }
  }

  // AWS managed rule that protects against SQL injection attacks
  rule {
    name     = "AWSManagedRulesSQLiRuleSet"
    priority = 2

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesSQLiRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "SQLiRuleSetMetric"
      sampled_requests_enabled   = true
    }
  }

  // AWS managed rule that blocks known malicious input patterns
  rule {
    name     = "AWSManagedRulesKnownBadInputsRuleSet"
    priority = 3

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesKnownBadInputsRuleSet"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "KnownBadInputsRuleSetMetric"
      sampled_requests_enabled   = true
    }
  }

  // Rate limiting rule to prevent brute force attacks on login and registration endpoints
  rule {
    name     = "RateLimitLoginEndpoints"
    priority = 10

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit              = var.login_rate_limit
        aggregate_key_type = "IP"

        scope_down_statement {
          or_statement {
            statement {
              byte_match_statement {
                positional_constraint = "CONTAINS"
                search_string         = "/auth/login"
                field_to_match {
                  uri_path {}
                }
                text_transformation {
                  priority = 0
                  type     = "LOWERCASE"
                }
              }
            }
            statement {
              byte_match_statement {
                positional_constraint = "CONTAINS"
                search_string         = "/auth/register"
                field_to_match {
                  uri_path {}
                }
                text_transformation {
                  priority = 0
                  type     = "LOWERCASE"
                }
              }
            }
          }
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "RateLimitLoginMetric"
      sampled_requests_enabled   = true
    }
  }

  // Rate limiting rule to protect all API endpoints from abuse
  rule {
    name     = "RateLimitGeneralAPI"
    priority = 11

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit              = var.general_rate_limit
        aggregate_key_type = "IP"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "RateLimitGeneralMetric"
      sampled_requests_enabled   = true
    }
  }

  // Enable CloudWatch metrics and request sampling for monitoring
  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = "${var.waf_name}-Metric"
    sampled_requests_enabled   = true
  }

  tags = {
    Name        = var.waf_name
    Environment = var.env
    Service     = "waf"
    ManagedBy   = "terraform"
  }
}


