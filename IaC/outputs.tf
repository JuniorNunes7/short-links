output "dynamodb_table_name" {
  description = "DynamoDB table name used by the services."
  value       = aws_dynamodb_table.links.name
}

output "alb_dns_name" {
  description = "Public ALB DNS name."
  value       = aws_lb.main.dns_name
}

output "cloudfront_domain_name" {
  description = "CloudFront distribution domain for redirects."
  value       = aws_cloudfront_distribution.redirect.domain_name
}

output "ecs_cluster_name" {
  description = "ECS cluster name."
  value       = aws_ecs_cluster.main.name
}
