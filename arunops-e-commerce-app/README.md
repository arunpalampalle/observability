# arunops.online — 21-microservice E-commerce platform

This is a cloud-native learning scaffold for an E-commerce & Order Management platform branded **arunops.online**.

## Included in this release

- 21 independently buildable Node.js microservice projects (API Gateway + 20 domain services)
- A small frontend landing/dashboard page
- A Dockerfile and package manifest per service
- Kubernetes Deployment and ClusterIP Service per microservice
- ALB Ingress with host `arunops.online`
- Prometheus `/metrics` endpoint in every service and ServiceMonitor objects
- OpenTelemetry SDK in every service and an AWS X-Ray Collector configuration
- Terraform starter for VPC, EKS managed node group, RDS MySQL, ECR repositories, SQS and IAM for the OTel Collector

## Important scope note

This release is the **microservices foundation**, not a completed commerce product. Each domain service has its own health endpoint, metrics, service-specific API route and independent deployment. Domain routes currently return an explicit scaffold response; business persistence, inter-service workflows, authentication enforcement, queue consumers, payment provider integration and data ownership schemas are the next implementation phases. Payment is a simulator only. Do not expose this scaffold as a production store.

## Architecture

<img width="1672" height="942" alt="image" src="https://github.com/user-attachments/assets/fc07a728-b299-4bb2-9711-2f59e23a74e7" />

`Browser -> Route 53 / ACM / ALB -> API Gateway on EKS -> domain microservices on EKS -> RDS / SQS`

Prometheus scrapes service metrics. Grafana displays metrics. OpenTelemetry traces are sent to the Collector and exported to AWS X-Ray. EKS control-plane logs are sent to CloudWatch. Install the AWS CloudWatch Observability add-on separately for pod/container logs and Container Insights.

## Microservices

| # | Service | Kubernetes service | Route |
|---:|---|---|---|
| 1 | API Gateway | `api-gateway` | `/api` |
| 2 | Identity Service | `identity-service` | `/api/identity` |
| 3 | Customer Service | `customer-service` | `/api/customers` |
| 4 | Seller Service | `seller-service` | `/api/sellers` |
| 5 | Product Catalog | `product-catalog-service` | `/api/products` |
| 6 | Category Service | `category-service` | `/api/categories` |
| 7 | Search Service | `search-service` | `/api/search` |
| 8 | Inventory Service | `inventory-service` | `/api/inventory` |
| 9 | Pricing Service | `pricing-service` | `/api/pricing` |
| 10 | Cart Service | `cart-service` | `/api/cart` |
| 11 | Wishlist Service | `wishlist-service` | `/api/wishlist` |
| 12 | Order Service | `order-service` | `/api/orders` |
| 13 | Payment Service | `payment-service` | `/api/payments` |
| 14 | Shipping Service | `shipping-service` | `/api/shipping` |
| 15 | Delivery Service | `delivery-service` | `/api/delivery` |
| 16 | Notification Service | `notification-service` | `/api/notifications` |
| 17 | Review Service | `review-service` | `/api/reviews` |
| 18 | Promotion Service | `promotion-service` | `/api/promotions` |
| 19 | Coupon Service | `coupon-service` | `/api/coupons` |
| 20 | Invoice Service | `invoice-service` | `/api/invoices` |
| 21 | Returns Service | `returns-service` | `/api/returns` |

## Prerequisites

AWS CLI v2, Terraform >= 1.6, Docker, kubectl, Helm 3, and an AWS identity authorized to create VPC, EKS, IAM, EC2, ECR, RDS, SQS and CloudWatch resources.

## 1. Build all images

From the project root:

```bash
for d in services/*; do
  name=$(basename "$d")
  docker build -t "arunops-$name:1.0.0" "$d"
done
docker build -t arunops-frontend:1.0.0 frontend
```

## 2. Provision AWS

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
```

Edit `terraform.tfvars`: set a long random database password and restrict `admin_cidr_blocks` to your public IP `/32`. Never commit `terraform.tfvars`.

```bash
terraform init
terraform fmt -recursive
terraform validate
terraform plan
terraform apply
```
# arunops.online – E-Commerce & Order Management Platform

A cloud-native E-Commerce and Order Management platform designed to demonstrate **AWS DevOps, Kubernetes, Infrastructure as Code (Terraform), CI/CD, and Observability** practices.

The platform is designed using a microservices architecture and deployed on Amazon EKS.

---

## 1. Project Architecture

The project uses the following AWS services and technologies:

- **Cloud Provider:** AWS
- **Container Orchestration:** Amazon EKS
- **Infrastructure as Code:** Terraform
- **Containerization:** Docker
- **Container Registry:** Amazon ECR
- **Database:** Amazon RDS (MySQL)
- **Messaging:** Amazon SQS
- **Monitoring:** Prometheus & Grafana
- **Distributed Tracing:** OpenTelemetry & AWS X-Ray
- **Logging:** Amazon CloudWatch
- **Ingress:** AWS Load Balancer Controller
- **Frontend:** React / NGINX

---

# 2. AWS Infrastructure Provisioned Using Terraform

<img width="2550" height="1112" alt="image" src="https://github.com/user-attachments/assets/df1c41bb-a0d5-4fe8-8974-2926081c32dd" />


Terraform provisions the AWS infrastructure required to deploy and operate the application.

## A. Networking – Amazon VPC

| Resource | Quantity / Configuration | Purpose |
|---|---|---|
| VPC | 1 | Network – `10.50.0.0/16` |
| Availability Zones | 3 | Multi-AZ infrastructure |
| Public Subnets | 3 | Public-facing infrastructure |
| Private Subnets | 3 | EKS workers and database |
| Internet Gateway | 1 | Internet connectivity |
| NAT Gateway | 1 | Outbound internet access from private subnets |
| Elastic IP | 1 | NAT Gateway public IP |
| Route Tables | Multiple | Public/private traffic routing |
| Route Table Associations | Multiple | Associate subnets with route tables |

**Note:** One NAT Gateway is configured to reduce infrastructure costs in the learning environment. This is not a highly available NAT Gateway architecture.

## B. Kubernetes – Amazon EKS

| Resource | Configuration | Purpose |
|---|---|---|
| EKS Cluster | 1 | Kubernetes control plane |
| Managed Node Group | 1 | Worker node management |
| EC2 Worker Nodes | Desired: 3 | Run Kubernetes Pods |
| Instance Type | `t3.large` | Worker node compute |
| Minimum Nodes | 2 | Minimum node capacity |
| Maximum Nodes | 6 | Maximum node capacity |
| IAM Cluster Role | 1 | EKS cluster permissions |
| IAM Node Role | 1 | Worker node permissions |
| Security Groups | EKS-related | Cluster and node network security |
| OIDC Provider | 1 | IAM Roles for Service Accounts (IRSA) |

**Kubernetes Version:** `1.33`

## C. Amazon ECR – Container Registry

Terraform creates **22 ECR repositories**: one for each of the 21 microservices and one for the frontend.

| No. | ECR Repository |
|---|---|
| 1 | api-gateway |
| 2 | identity-service |
| 3 | customer-service |
| 4 | seller-service |
| 5 | product-catalog-service |
| 6 | category-service |
| 7 | search-service |
| 8 | inventory-service |
| 9 | pricing-service |
| 10 | cart-service |
| 11 | wishlist-service |
| 12 | order-service |
| 13 | payment-service |
| 14 | shipping-service |
| 15 | delivery-service |
| 16 | notification-service |
| 17 | review-service |
| 18 | promotion-service |
| 19 | coupon-service |
| 20 | invoice-service |
| 21 | returns-service |
| 22 | frontend |

**Purpose:**
- Build Docker images for each microservice.
- Push container images to Amazon

This provisions billable infrastructure. The example uses a single NAT Gateway to reduce cost, one RDS instance (not Multi-AZ), and two EKS worker nodes. It is a lab topology, not production HA.

## 3. Push images to ECR

From the `terraform` directory, get outputs, then return to the project root:

```bash
REGION=$(terraform output -raw aws_region)
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com"
```

The ECR repositories are named `arunops-dev-<service>` and `arunops-dev-frontend`. Push the image for each repository:

```bash
for d in ../services/*; do
  name=$(basename "$d")
  docker tag "arunops-$name:1.0.0" "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/arunops-dev-$name:1.0.0"
  docker push "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/arunops-dev-$name:1.0.0"
done
docker tag arunops-frontend:1.0.0 "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/arunops-dev-frontend:1.0.0"
docker push "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/arunops-dev-frontend:1.0.0"
```

## 4. Connect kubectl and deploy

```bash
aws eks update-kubeconfig --region "$REGION" --name arunops-dev
cd ..
```

Replace `ACCOUNT_ID` and `REGION` in `k8s/20-microservices.yaml`. Replace the OTel role ARN and AWS region placeholders in `k8s/10-otel.yaml` with Terraform outputs/your region.

```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/10-otel.yaml
kubectl apply -f k8s/20-microservices.yaml
```

Create the database Secret for services when we implement their RDS persistence. This initial scaffold does not yet connect the domain services to RDS.

Install the AWS Load Balancer Controller with its required IAM permissions/Pod Identity or IRSA, following the current AWS EKS guide. Then:

```bash
kubectl apply -f k8s/30-ingress.yaml
kubectl get ingress -n arunops
```

The Ingress expects a certificate ARN annotation to enable HTTPS. Add your ACM certificate ARN before public use and configure Route 53 `arunops.online` to point to the ALB. DNS ownership and the domain itself are not included.

## 5. Prometheus and Grafana

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack -n monitoring --create-namespace
kubectl apply -f k8s/40-servicemonitors.yaml
kubectl -n monitoring port-forward svc/monitoring-grafana 3000:80
```

Grafana admin password:

```bash
kubectl get secret -n monitoring monitoring-grafana -o jsonpath='{.data.admin-password}' | base64 -d; echo
```

Useful metrics: `http_requests_total`, `http_request_duration_seconds`, `process_resident_memory_bytes`, and service-specific counters can be added as business logic is implemented.

## 6. OpenTelemetry and CloudWatch

Every service uses the OpenTelemetry Node SDK and exports OTLP HTTP traces to the in-cluster Collector. The Collector exports traces to AWS X-Ray using the Terraform-created IAM role. Verify Collector logs and X-Ray trace delivery.

Terraform enables EKS control-plane log types. For container stdout/stderr logs and Container Insights, install the Amazon CloudWatch Observability EKS add-on and configure the version-appropriate Pod Identity/IRSA permissions using current AWS documentation.

## 7. Validate

```bash
kubectl get deployments,services,pods -n arunops
kubectl get ingress -n arunops
kubectl logs -n arunops deployment/api-gateway
```

After ALB, ACM and DNS are configured, visit `https://arunops.online`.

## 8. Clean up

Back up any data first. Delete Kubernetes resources and destroy Terraform resources:

```bash
kubectl delete namespace arunops
cd terraform
terraform destroy
```

Destroy removes the lab RDS instance (no final snapshot in this lab configuration), EKS, NAT Gateway, load balancer-related infrastructure and other provisioned resources. Check for leftover ECR images, CloudWatch log groups, load balancers and public IPs to avoid continued charges.
