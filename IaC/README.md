# Infrastructure

This directory defines the AWS infrastructure for the short-links system:

- DynamoDB table using a single `pk` partition key for `CODE#...`, `URL#...`, and `COUNTER#...` items
- ECS Fargate cluster, task definitions, and separate services for creation and redirect
- Application Load Balancer routing `/links` to create-service and all other paths to redirect-service
- CloudFront distribution for cacheable redirect traffic
- AWS WAF regional rate limiting for `POST /links`
- IAM roles with DynamoDB access scoped to the link table

Example:

```bash
terraform -chdir=IaC init
terraform -chdir=IaC plan \
  -var 'vpc_id=vpc-...' \
  -var 'public_subnet_ids=["subnet-...","subnet-..."]' \
  -var 'private_subnet_ids=["subnet-...","subnet-..."]' \
  -var 'create_service_image=123456789012.dkr.ecr.us-east-1.amazonaws.com/short-links-create:latest' \
  -var 'redirect_service_image=123456789012.dkr.ecr.us-east-1.amazonaws.com/short-links-redirect:latest' \
  -var 'public_base_url=https://short.example.com'
```

CloudFront is configured with the default certificate for the generated CloudFront domain. Production custom domains require ACM certificates and aliases, which are intentionally left as environment-specific inputs for a later hardening pass.
