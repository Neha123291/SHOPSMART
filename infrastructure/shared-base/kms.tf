resource "aws_kms_key" "shopsmart_app" {
  description             = "KMS key for ShopSmart application secrets (JWT, etc.)"
  enable_key_rotation     = true

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "Enable IAM User Permissions"
        Effect = "Allow"
        Principal = {
          AWS = "arn:aws:iam::${data.aws_caller_identity.current.account_id}:root"
        }
        Action   = "kms:*"
        Resource = "*"
      },
      {
        Sid    = "Allow Lambda to use the key"
        Effect = "Allow"
        Principal = {
          AWS = aws_iam_role.lambda_role.arn
        }
        Action = [
          "kms:Decrypt",
          "kms:DescribeKey"
        ]
        Resource = "*"
      }
    ]
  })

  tags = {
    Service = "ShopSmart"
    Type    = "AppSecrets"
  }
}

// Data source to get current AWS account ID
data "aws_caller_identity" "current" {}

resource "aws_kms_alias" "shopsmart_app_alias" {
  name          = "alias/shopsmart-app-kms-key"
  target_key_id = aws_kms_key.shopsmart_app.key_id
}