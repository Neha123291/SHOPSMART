#!/bin/bash

# ============================================================================
# ShopSmart Infrastructure Deployment Script
# ============================================================================
# This script can:
#   1. Deploy all infrastructure (deploy)
#   2. Destroy all infrastructure (destroy)
#   3. Destroy and redeploy everything (redeploy)
#
# Usage:
#   ./deploy.sh deploy    - Deploy all services
#   ./deploy.sh destroy   - Destroy all services
#   ./deploy.sh redeploy - Destroy then redeploy all services
# ============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$SCRIPT_DIR/infrastructure"
BACKUP_DIR="$SCRIPT_DIR/.terraform-backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Service directories in deployment order (dependencies first)
DEPLOY_ORDER=(
    "shared-base"
    "service-auth"
    "service-product-images"
    "service-products"
    "service-orders"
    "service-feedback"
    "service-frontend"
    "service-inventory"
)

# Reverse order for destroy
DESTROY_ORDER=(
    "service-inventory"
    "service-frontend"
    "service-feedback"
    "service-orders"
    "service-products"
    "service-product-images"
    "service-auth"
    "shared-base"
)

# ============================================================================
# Helper Functions
# ============================================================================

print_header() {
    echo ""
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
}

print_step() {
    echo -e "${GREEN}▶${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

# Backup Terraform state files
backup_states() {
    print_step "Backing up Terraform state files..."
    mkdir -p "$BACKUP_DIR/$TIMESTAMP"
    
    for service in "${DEPLOY_ORDER[@]}"; do
        service_dir="$INFRA_DIR/$service"
        if [ -f "$service_dir/terraform.tfstate" ]; then
            cp "$service_dir/terraform.tfstate" "$BACKUP_DIR/$TIMESTAMP/${service}.tfstate" 2>/dev/null || true
        fi
    done
    
    print_success "State files backed up to $BACKUP_DIR/$TIMESTAMP/"
}

# Initialize Terraform in a service directory
init_service() {
    local service=$1
    local service_dir="$INFRA_DIR/$service"
    
    if [ ! -d "$service_dir" ]; then
        print_error "Service directory not found: $service_dir"
        return 1
    fi
    
    print_step "Initializing $service..."
    cd "$service_dir"
    terraform init -upgrade > /dev/null 2>&1 || {
        print_error "Failed to initialize $service"
        return 1
    }
}

# Deploy a single service
deploy_service() {
    local service=$1
    local service_dir="$INFRA_DIR/$service"
    
    print_step "Deploying $service..."
    cd "$service_dir"
    
    # Initialize if needed
    if [ ! -d "$service_dir/.terraform" ]; then
        init_service "$service"
    fi
    
    # Apply Terraform
    terraform apply -auto-approve || {
        print_error "Failed to deploy $service"
        return 1
    }
    
    print_success "$service deployed successfully"
}

# Destroy a single service
destroy_service() {
    local service=$1
    local service_dir="$INFRA_DIR/$service"
    
    if [ ! -d "$service_dir" ]; then
        print_warning "Service directory not found: $service_dir (skipping)"
        return 0
    fi
    
    print_step "Destroying $service..."
    cd "$service_dir"
    
    # Initialize if needed
    if [ ! -d "$service_dir/.terraform" ]; then
        init_service "$service"
    fi
    
    # Special handling for frontend S3 bucket (needs to be emptied first)
    if [ "$service" == "service-frontend" ]; then
        print_step "Emptying frontend S3 bucket before destroy..."
        BUCKET_NAME=$(terraform output -raw frontend_bucket_name 2>/dev/null || echo "")
        if [ ! -z "$BUCKET_NAME" ]; then
            aws s3 rm "s3://$BUCKET_NAME" --recursive 2>/dev/null || true
        fi
    fi
    
    # Destroy Terraform
    terraform destroy -auto-approve || {
        print_warning "Failed to destroy $service (may not exist)"
        return 0
    }
    
    print_success "$service destroyed successfully"
}

# ============================================================================
# Main Functions
# ============================================================================

deploy_all() {
    print_header "DEPLOYING ALL INFRASTRUCTURE"
    
    local failed_services=()
    
    for service in "${DEPLOY_ORDER[@]}"; do
        if ! deploy_service "$service"; then
            failed_services+=("$service")
            print_error "Deployment failed at $service. Stopping."
            break
        fi
        echo ""
    done
    
    if [ ${#failed_services[@]} -eq 0 ]; then
        print_header "DEPLOYMENT COMPLETE"
        print_success "All services deployed successfully!"
        echo ""
        print_step "API Endpoints:"
        echo "  • Auth: $(cd $INFRA_DIR/service-auth && terraform output -raw api_endpoint 2>/dev/null || echo 'N/A')"
        echo "  • Products: $(cd $INFRA_DIR/service-products && terraform output -raw api_endpoint 2>/dev/null || echo 'N/A')"
        echo "  • Orders: $(cd $INFRA_DIR/service-orders && terraform output -raw api_endpoint 2>/dev/null || echo 'N/A')"
        echo "  • Feedback: $(cd $INFRA_DIR/service-feedback && terraform output -raw api_endpoint 2>/dev/null || echo 'N/A')"
        echo "  • Frontend: $(cd $INFRA_DIR/service-frontend && terraform output -raw cloudfront_domain_name 2>/dev/null || echo 'N/A')"
        echo ""
    else
        print_header "DEPLOYMENT FAILED"
        print_error "Failed services: ${failed_services[*]}"
        exit 1
    fi
}

destroy_all() {
    print_header "DESTROYING ALL INFRASTRUCTURE"
    print_warning "This will destroy ALL AWS resources. This action cannot be undone!"
    echo ""
    read -p "Are you sure you want to continue? (yes/no): " confirm
    
    if [ "$confirm" != "yes" ]; then
        print_step "Destroy cancelled by user."
        exit 0
    fi
    
    backup_states
    
    local failed_services=()
    
    for service in "${DESTROY_ORDER[@]}"; do
        if ! destroy_service "$service"; then
            failed_services+=("$service")
            # Continue destroying other services even if one fails
        fi
        echo ""
    done
    
    print_header "DESTROY COMPLETE"
    if [ ${#failed_services[@]} -eq 0 ]; then
        print_success "All services destroyed successfully!"
    else
        print_warning "Some services failed to destroy: ${failed_services[*]}"
    fi
    echo ""
}

redeploy_all() {
    print_header "FULL REDEPLOY: DESTROY + DEPLOY"
    print_warning "This will destroy ALL existing infrastructure and redeploy everything!"
    echo ""
    read -p "Are you sure you want to continue? (yes/no): " confirm
    
    if [ "$confirm" != "yes" ]; then
        print_step "Redeploy cancelled by user."
        exit 0
    fi
    
    # Destroy phase
    destroy_all
    
    echo ""
    echo ""
    print_step "Waiting 5 seconds before redeployment..."
    sleep 5
    
    # Deploy phase
    deploy_all
}

# ============================================================================
# Script Entry Point
# ============================================================================

main() {
    case "${1:-}" in
        deploy)
            deploy_all
            ;;
        destroy)
            destroy_all
            ;;
        redeploy)
            redeploy_all
            ;;
        *)
            echo "Usage: $0 {deploy|destroy|redeploy}"
            echo ""
            echo "Commands:"
            echo "  deploy   - Deploy all infrastructure services"
            echo "  destroy  - Destroy all infrastructure services"
            echo "  redeploy - Destroy then redeploy all services"
            exit 1
            ;;
    esac
}

main "$@"



