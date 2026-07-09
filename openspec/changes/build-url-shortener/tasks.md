## 1. Project Foundation

- [ ] 1.1 Create the TypeScript Node.js project structure without a web framework
- [ ] 1.2 Configure shared TypeScript build, lint, test, and formatting scripts
- [ ] 1.3 Add shared HTTP utilities for JSON responses, errors, request body parsing, and health checks
- [ ] 1.4 Add environment configuration loading and validation for both services

## 2. Core Domain Logic

- [ ] 2.1 Implement Base62 encoding with fixed 7-character output and capacity validation
- [ ] 2.2 Implement URL input validation for accepted HTTP and HTTPS URLs
- [ ] 2.3 Implement SHA-256 hashing for exact accepted URL strings
- [ ] 2.4 Add unit tests for Base62 encoding, URL validation, and URL hashing

## 3. DynamoDB Storage

- [ ] 3.1 Implement DynamoDB client configuration for AWS and LocalStack endpoints
- [ ] 3.2 Implement code lookup reads for `CODE#<code>` items
- [ ] 3.3 Implement URL-hash lookup reads for `URL#<sha256>` items
- [ ] 3.4 Implement transactional creation of code lookup and URL-hash lookup items
- [ ] 3.5 Implement duplicate-concurrency handling when URL-hash transaction conditions fail
- [ ] 3.6 Implement range allocation using an atomic DynamoDB counter update
- [ ] 3.7 Add integration tests for storage behavior against LocalStack-backed DynamoDB

## 4. Create Service

- [ ] 4.1 Implement `POST /links` using Node's built-in HTTP primitives
- [ ] 4.2 Return existing code when an exact duplicate URL already exists
- [ ] 4.3 Generate new codes from locally allocated ranges when no duplicate exists
- [ ] 4.4 Return structured client errors for invalid payloads and invalid URLs
- [ ] 4.5 Add service-level request size limits and defensive timeouts
- [ ] 4.6 Add tests covering successful creation, duplicate creation, invalid input, and concurrent duplicate behavior

## 5. Redirect Service

- [ ] 5.1 Implement `GET /:code` using Node's built-in HTTP primitives
- [ ] 5.2 Validate short-code format before storage lookup
- [ ] 5.3 Return HTTP 301 with `Location` and cache-compatible headers for known codes
- [ ] 5.4 Return not found or client error responses for unknown or invalid codes
- [ ] 5.5 Add tests covering known redirects, unknown codes, invalid codes, and cache headers

## 6. Local Development

- [ ] 6.1 Add Dockerfiles for `create-service` and `redirect-service`
- [ ] 6.2 Add Docker Compose configuration for local services and LocalStack
- [ ] 6.3 Add local DynamoDB table initialization for link and counter storage
- [ ] 6.4 Add documented commands to run local create and redirect flows

## 7. AWS Infrastructure

- [ ] 7.1 Create Terraform structure under `IaC/`
- [ ] 7.2 Define DynamoDB resources for link lookup, URL-hash lookup, and range allocation
- [ ] 7.3 Define ECS Fargate services for create and redirect workloads
- [ ] 7.4 Define ALB routing for create and redirect services
- [ ] 7.5 Define CloudFront distribution for redirect caching
- [ ] 7.6 Define rate-limiting controls for public creation traffic
- [ ] 7.7 Define IAM roles and least-privilege policies for service access to DynamoDB
- [ ] 7.8 Add Terraform variables, outputs, and environment documentation

## 8. Verification

- [ ] 8.1 Run unit tests for shared domain logic
- [ ] 8.2 Run integration tests against LocalStack-backed DynamoDB
- [ ] 8.3 Run local end-to-end create and redirect checks through Docker Compose
- [ ] 8.4 Validate Terraform formatting and configuration
- [ ] 8.5 Document any AWS-managed behavior that cannot be fully validated in LocalStack
