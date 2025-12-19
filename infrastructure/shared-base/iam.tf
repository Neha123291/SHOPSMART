
// IAM Role for All ShopSmart Lambda Functions

resource "aws_iam_role" "lambda_role" {
  name = "shopsmart-lambda-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
        Action = "sts:AssumeRole"
      }
    ]
  })

  tags = {
    Service = "ShopSmart"
    Role    = "LambdaExecution"
  }
}


// IAM Policy attached to the Lambda Execution Role
// Gives access to DynamoDB, Comprehend, CloudWatch,
// SSM SecureString, and KMS decrypt operations.

resource "aws_iam_policy" "lambda_policy" {
  name = "shopsmart-lambda-policy"

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [

      // Allow Lambda functions to read and write to all DynamoDB tables and their indexes
      {
        Effect = "Allow",
        Action = [
          "dynamodb:PutItem",
          "dynamodb:GetItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:Query",
          "dynamodb:Scan"
        ],
        Resource = [
          aws_dynamodb_table.users.arn,
          aws_dynamodb_table.products.arn,
          aws_dynamodb_table.orders.arn,
          aws_dynamodb_table.feedback.arn,
          "${aws_dynamodb_table.users.arn}/index/*",
          "${aws_dynamodb_table.products.arn}/index/*",
          "${aws_dynamodb_table.orders.arn}/index/*",
          "${aws_dynamodb_table.feedback.arn}/index/*"
        ]
      },

      // Allow Lambda functions to use Amazon Comprehend for sentiment analysis
      {
        Effect = "Allow",
        Action = [
          "comprehend:DetectSentiment"
        ],
        Resource = "*"
      },

      // Allow Lambda functions to write logs to CloudWatch
      {
        Effect = "Allow",
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ],
        Resource = "arn:aws:logs:*:*:*"
      },

      // Allow Lambda functions to read the encrypted JWT secret from Parameter Store
      {
        Effect = "Allow",
        Action = [
          "ssm:GetParameter",
          "ssm:GetParameters"
        ],
        Resource = aws_ssm_parameter.jwt_secret.arn
      },

      // Allow Lambda functions to decrypt the JWT secret using KMS
      {
        Effect = "Allow",
        Action = [
          "kms:Decrypt",
          "kms:DescribeKey"
        ],
        Resource = aws_kms_key.shopsmart_app.arn
      },

      // Allow Lambda functions to upload, read, and delete product images in S3
      {
        Effect = "Allow",
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject",
          "s3:CopyObject"
        ],
        Resource = "arn:aws:s3:::shopsmart-product-images-*/*"
      },

      // Allow Lambda functions to send low stock alerts via SNS
      {
        Effect = "Allow",
        Action = [
          "sns:Publish"
        ],
        Resource = "arn:aws:sns:*:*:shopsmart-low-stock-topic"
      }
    ]
  })

  tags = {
    Service = "ShopSmart"
    Policy  = "LambdaPermissions"
  }
}


// Attach the Policy to Lambda Execution Role

resource "aws_iam_role_policy_attachment" "lambda_policy_attach" {
  role       = aws_iam_role.lambda_role.name
  policy_arn = aws_iam_policy.lambda_policy.arn
}