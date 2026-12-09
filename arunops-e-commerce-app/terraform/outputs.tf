output "aws_region" { value = var.aws_region }
output "cluster_name" { value = module.eks.cluster_name }
output "api_ecr_repository_urls" { value = { for k, v in aws_ecr_repository.microservices : k => v.repository_url } }
output "frontend_ecr_repository_url" { value = aws_ecr_repository.frontend.repository_url }
output "rds_address" { value = aws_db_instance.this.address }
output "db_username" { value = var.db_username }
output "orders_queue_url" { value = aws_sqs_queue.orders.url }
output "otel_collector_role_arn" { value = aws_iam_role.otel.arn }
