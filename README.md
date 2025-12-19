# ShopSmart - Serverless E-Commerce Platform

A fully serverless e-commerce application built on AWS, demonstrating modern cloud architecture principles with microservices, security, scalability, and cost optimization.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Technologies Used](#technologies-used)
- [Key Features](#key-features)
- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Deployment](#deployment)
- [Non-Functional Requirements](#non-functional-requirements)
- [Security](#security)
- [Cost Optimization](#cost-optimization)
- [API Documentation](#api-documentation)
- [License](#license)

## 🎯 Overview

ShopSmart is a cloud-native e-commerce platform that leverages AWS serverless services to provide a scalable, secure, and cost-effective solution for online retail. The application supports two user roles (Customer and Admin) with distinct functionalities and implements role-based access control (RBAC) throughout the system.

## 🏗️ Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                           Users (Global)                         │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
              ┌────────────────┐
              │   AWS WAF      │ (Web Application Firewall)
              └────────┬───────┘
                       │
                       ▼
              ┌────────────────┐
              │  CloudFront    │ (CDN - Global Edge Locations)
              └────────┬───────┘
                       │
        ┌──────────────┴──────────────┐
        │                             │
        ▼                             ▼
  ┌──────────┐              ┌────────────────┐
  │ S3 Bucket│              │  API Gateway   │
  │(Frontend)│              │  (HTTP API v2) │
  └──────────┘              └────────┬───────┘
                                     │
                     ┌───────────────┼───────────────┬──────────┐
                     │               │               │          │
                     ▼               ▼               ▼          ▼
              ┌──────────┐    ┌──────────┐   ┌──────────┐ ┌──────────┐
              │  Auth    │    │ Products │   │  Orders  │ │ Feedback │
              │ Lambda   │    │  Lambda  │   │  Lambda  │ │  Lambda  │
              └────┬─────┘    └────┬─────┘   └────┬─────┘ └────┬─────┘
                   │               │              │            │
                   └───────────────┴──────────────┴────────────┘
                                   │
                                   ▼
                         ┌──────────────────┐
                         │   DynamoDB       │
                         │ (Users, Products,│
                         │ Orders, Feedback)│
                         └──────────────────┘
                                   
┌──────────────────────────────────────────────────────────────────┐
│                     Additional Services                           │
│  • EventBridge: Scheduled inventory checks                       │
│  • SNS: Low stock notifications                                  │
│  • Comprehend: Sentiment analysis for feedback                   │
│  • S3: Product images storage                                    │
│  • SSM Parameter Store: JWT secret management                    │
│  • KMS: Encryption key management                                │
│  • CloudWatch: Monitoring and logging                            │
└──────────────────────────────────────────────────────────────────┘
```

### Microservices Architecture

The application consists of the following microservices:

1. **Auth Service**: User registration, login, JWT token management
2. **Products Service**: Product catalog management (CRUD operations)
3. **Orders Service**: Order processing and management
4. **Feedback Service**: Customer feedback with AI-powered sentiment analysis
5. **Inventory Service**: Automated low-stock monitoring and alerting
6. **Frontend Service**: React-based single-page application (SPA)

## 🛠️ Technologies Used

### AWS Services

- **Compute**: AWS Lambda (Node.js 18.x runtime)
- **API Management**: Amazon API Gateway (HTTP API v2)
- **Database**: Amazon DynamoDB (NoSQL, On-Demand capacity)
- **Storage**: Amazon S3 (Frontend hosting, product images)
- **CDN**: Amazon CloudFront (Global content delivery)
- **Security**: AWS WAF, IAM, KMS
- **Event Processing**: Amazon EventBridge
- **Notifications**: Amazon SNS
- **AI/ML**: Amazon Comprehend (Sentiment analysis)
- **Secrets Management**: AWS Systems Manager Parameter Store
- **Monitoring**: Amazon CloudWatch
- **Infrastructure as Code**: Terraform

### Frontend Technologies

- React 18
- React Router v6
- Vite (Build tool)
- Modern JavaScript (ES6+)

### Backend Technologies

- Node.js 18.x
- AWS SDK v3
- JWT for authentication
- bcrypt for password hashing

## ✨ Key Features

### Customer Features

- User registration and authentication
- Browse product catalog
- View product details with images
- Place orders
- View order history
- Submit feedback with automatic sentiment analysis
- Responsive UI design

### Admin Features

- Secure admin dashboard
- Product management (Create, Read, Update, Delete)
- View all orders with status management
- Update order status (Pending, Processing, Shipped, Delivered, Cancelled)
- View customer feedback with sentiment analysis
- Automatic low-stock alerts via email
- Product inventory management

### System Features

- **Role-Based Access Control (RBAC)**: Customer and Admin roles with distinct permissions
- **JWT Authentication**: Secure token-based authentication
- **Automated Inventory Monitoring**: Hourly checks with SNS notifications
- **AI-Powered Sentiment Analysis**: Automatic feedback sentiment detection
- **Global CDN**: CloudFront for fast content delivery worldwide
- **Web Application Firewall**: AWS WAF protection against common attacks
- **Secure Image Management**: Presigned URLs for product images
- **Real-time Data**: DynamoDB with single-digit millisecond latency

## 📦 Prerequisites

Before deploying ShopSmart, ensure you have:

- AWS Account with appropriate permissions
- AWS CLI configured with credentials
- Terraform >= 1.0
- Node.js >= 18.x
- npm or yarn package manager
- Git

## 📁 Project Structure

```
ShopSmart/
├── infrastructure/
│   ├── shared-base/              # DynamoDB tables, KMS, SSM
│   ├── service-auth/             # Authentication Lambda & API Gateway
│   ├── service-products/         # Products Lambda & API Gateway
│   ├── service-orders/           # Orders Lambda & API Gateway
│   ├── service-feedback/         # Feedback Lambda & API Gateway
│   ├── service-inventory/        # Inventory check Lambda & EventBridge
│   ├── service-frontend/         # CloudFront & S3 frontend hosting
│   ├── service-waf/              # AWS WAF configuration
│   └── service-product-images/   # S3 bucket for product images
└── shopsmart-frontend/           # React frontend application
    ├── src/
    │   ├── components/          # Reusable UI components
    │   ├── pages/               # Page components
    │   │   ├── admin/          # Admin dashboard pages
    │   │   └── customer/       # Customer pages
    │   ├── services/            # API integration
    │   └── context/             # React Context (Auth)
    └── public/                  # Static assets
```

## 🚀 Deployment

### Step 1: Deploy Shared Infrastructure

```bash
cd infrastructure/shared-base
terraform init
terraform plan
terraform apply
```

This creates:
- DynamoDB tables (Users, Products, Orders, Feedback)
- KMS encryption key
- SSM Parameter Store for JWT secret

### Step 2: Deploy Backend Services

Deploy each service in the following order:

```bash
# 1. Authentication Service
cd infrastructure/service-auth
npm install
zip -r auth.zip node_modules/ src/ package.json
terraform init
terraform apply

# 2. Products Service
cd infrastructure/service-products
npm install
zip -r products.zip node_modules/ src/ package.json
terraform init
terraform apply

# 3. Orders Service
cd infrastructure/service-orders
npm install
zip -r orders.zip node_modules/ src/ package.json
terraform init
terraform apply

# 4. Feedback Service
cd infrastructure/service-feedback
npm install
zip -r feedback.zip node_modules/ src/ package.json
terraform init
terraform apply

# 5. Inventory Service
cd infrastructure/service-inventory
npm install
zip -r inventory.zip node_modules/ src/ package.json
terraform init
terraform apply

# 6. Product Images S3 Bucket
cd infrastructure/service-product-images
terraform init
terraform apply
```

### Step 3: Deploy WAF

```bash
cd infrastructure/service-waf
terraform init
terraform apply
```

Note: Copy the WAF Web ACL ARN from the output.

### Step 4: Deploy Frontend Infrastructure

```bash
cd infrastructure/service-frontend
# Update terraform.tfvars with API Gateway endpoints and WAF ARN
terraform init
terraform apply
```

Note: Copy the CloudFront distribution URL from the output.

### Step 5: Build and Deploy Frontend

```bash
cd shopsmart-frontend
npm install

# Update .env with CloudFront URL
echo "VITE_CLOUDFRONT_URL=https://YOUR_CLOUDFRONT_DOMAIN.cloudfront.net" > .env

# Build and deploy
npm run build
aws s3 sync dist/ s3://shopsmart-frontend-ACCOUNT_ID-dev --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"
```

### Step 6: Initialize Sample Data

After deployment, you can:
1. Register an admin user (first user with email containing "admin")
2. Add products through the admin dashboard
3. Upload product images

## 📊 Non-Functional Requirements

### Availability
- **Requirement**: 24/7 availability with minimal downtime
- **Implementation**: Multi-AZ deployment, Lambda auto-scaling, DynamoDB 99.99% SLA
- **Result**: High application uptime with automatic failover

### Reliability
- **Requirement**: Operate correctly under failures and traffic spikes
- **Implementation**: DynamoDB replication, Lambda retries, EventBridge reliability
- **Result**: Fault-tolerant system with automatic recovery

### Performance Efficiency
- **Requirement**: Low latency and automatic scaling
- **Implementation**: CloudFront caching, Lambda auto-scaling, DynamoDB single-digit ms latency
- **Result**: Fast response times at any traffic level

### Disaster Recovery
- **Requirement**: Graceful recovery from failures
- **Implementation**: DynamoDB Point-in-Time Recovery, S3 versioning, CloudWatch alarms
- **Result**: Minimal downtime and data loss risk

### Cost Optimization
- **Requirement**: Cost-effective for variable workloads
- **Implementation**: Pay-per-use Lambda, DynamoDB On-Demand, CloudFront caching
- **Result**: Zero idle costs, pay only for actual usage

### Security
- **Requirement**: Secure data and API access
- **Implementation**: JWT authentication, IAM roles, KMS encryption, WAF, HTTPS
- **Result**: Multi-layered security architecture

### Scalability
- **Requirement**: Handle traffic spikes seamlessly
- **Implementation**: Lambda infinite scale, API Gateway auto-scaling, DynamoDB On-Demand
- **Result**: Elastic scalability without configuration

## 🔒 Security

### Authentication & Authorization
- **JWT-based authentication**: Secure token-based user verification
- **Role-Based Access Control (RBAC)**: Customer and Admin roles with distinct permissions
- **Password security**: bcrypt hashing with salt

### Infrastructure Security
- **AWS WAF**: Protection against SQL injection, XSS, and common attacks
- **Rate limiting**: Login endpoint and general API rate limits
- **Origin verification**: Custom header (`X-Origin-Verify`) to restrict API Gateway access to CloudFront only
- **HTTPS everywhere**: TLS encryption for all traffic via CloudFront
- **IAM least privilege**: Lambda functions have minimal required permissions
- **KMS encryption**: Secure encryption for JWT secrets in Parameter Store

### Data Security
- **DynamoDB encryption at rest**: All tables encrypted
- **S3 encryption**: Server-side encryption for all objects
- **Presigned URLs**: Temporary, secure access to product images
- **CORS configuration**: Controlled cross-origin access

## 💰 Cost Optimization

### Serverless Architecture Benefits
- **No idle costs**: Lambda and DynamoDB On-Demand only charge for actual usage
- **Auto-scaling**: Automatic resource adjustment based on demand
- **CloudFront caching**: Reduced backend requests and data transfer costs
- **S3 lifecycle policies**: Automatic cleanup of staging images after 60 days
- **Efficient resource allocation**: Lambda memory tuned to 256-512 MB

### Estimated Monthly Costs (Low-Moderate Usage)
- **Lambda**: ~$5-10 (1M requests)
- **DynamoDB**: ~$2-5 (On-Demand, moderate reads/writes)
- **API Gateway**: ~$3-5 (1M requests)
- **CloudFront**: ~$1-3 (varies by traffic)
- **S3**: ~$1-2 (storage + requests)
- **Other services**: ~$2-3 (EventBridge, SNS, Comprehend)

**Total**: ~$15-30/month for low to moderate workloads

## 📚 API Documentation

### Base URL
All API requests go through CloudFront:
```
https://YOUR_CLOUDFRONT_DOMAIN.cloudfront.net
```

### Authentication Endpoints

#### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "string",
  "password": "string"
}

Response:
{
  "token": "jwt_token",
  "user": {
    "userId": "string",
    "email": "string",
    "role": "CUSTOMER|ADMIN"
  }
}
```

### Products Endpoints

#### Get All Products
```http
GET /products
```

#### Get Product by ID
```http
GET /products/{productId}
```

#### Create Product (Admin only)
```http
POST /products
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "string",
  "description": "string",
  "price": number,
  "stock": number,
  "category": "string",
  "imageUrl": "string"
}
```

#### Update Product (Admin only)
```http
PUT /products/{productId}
Authorization: Bearer {token}
Content-Type: application/json
```

#### Delete Product (Admin only)
```http
DELETE /products/{productId}
Authorization: Bearer {token}
```

### Orders Endpoints

#### Get All Orders (Admin) / User Orders (Customer)
```http
GET /orders
Authorization: Bearer {token}
```

#### Create Order
```http
POST /orders
Authorization: Bearer {token}
Content-Type: application/json

{
  "items": [
    {
      "productId": "string",
      "quantity": number,
      "price": number
    }
  ]
}
```

#### Update Order Status (Admin only)
```http
PUT /orders/{orderId}/status
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "PENDING|PROCESSING|SHIPPED|DELIVERED|CANCELLED"
}
```

### Feedback Endpoints

#### Submit Feedback
```http
POST /feedback
Authorization: Bearer {token}
Content-Type: application/json

{
  "orderId": "string",
  "message": "string",
  "rating": number (1-5)
}
```

#### Get All Feedback (Admin) / User Feedback (Customer)
```http
GET /feedback
Authorization: Bearer {token}
```

## 🔧 Configuration

### Environment Variables

#### Frontend (.env)
```
VITE_CLOUDFRONT_URL=https://YOUR_CLOUDFRONT_DOMAIN.cloudfront.net
```

#### Lambda Environment Variables (Managed by Terraform)
- `JWT_SECRET_PARAMETER_NAME`: SSM Parameter Store path for JWT secret
- `DYNAMODB_TABLE_*`: DynamoDB table names
- `PRODUCTS_BUCKET_NAME`: S3 bucket for product images
- `SNS_TOPIC_ARN`: SNS topic for notifications
- `LOW_STOCK_THRESHOLD`: Inventory threshold for alerts

### Terraform Variables

Update `terraform.tfvars` in each service directory with appropriate values for:
- AWS region
- Project name
- API Gateway endpoints
- WAF Web ACL ARN
- Email addresses for notifications

## 📈 Monitoring & Logging

All services integrate with CloudWatch:
- **Lambda logs**: Automatic logging of all function executions
- **API Gateway logs**: Request/response logging
- **DynamoDB metrics**: Read/write capacity, throttles
- **CloudFront metrics**: Cache hit ratio, requests
- **WAF metrics**: Blocked/allowed requests

## 🤝 Contributing

This is an academic project for the Advanced Cloud Computing course at Dalhousie University. 

## 📄 License

This project is created for educational purposes.

## 👤 Author

**Neha Karmakar**
- Dalhousie University
- Master of Computer Science
- Advanced Cloud Computing (Winter 2025)

---

**Built with ❤️ using AWS Serverless Technologies**

