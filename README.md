# Short Links

A scalable URL shortener built with TypeScript, Node.js, DynamoDB, Docker, LocalStack, and Terraform-managed AWS infrastructure.

![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?style=for-the-badge&logo=node.js&logoColor=white)
![DynamoDB](https://img.shields.io/badge/DynamoDB-AWS-4053D6?style=for-the-badge&logo=amazondynamodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-IaC-844FBA?style=for-the-badge&logo=terraform&logoColor=white)
![LocalStack](https://img.shields.io/badge/LocalStack-Cloud%20Emulation-7B42BC?style=for-the-badge)
![AWS](https://img.shields.io/badge/AWS-ECS%20Fargate%20%7C%20ALB%20%7C%20CloudFront-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)

This project treats URL shortening as a compact systems-design exercise. The implementation covers the core product behavior, but the main focus is the engineering around it: predictable identifiers, idempotent writes, read-heavy redirects, CDN-friendly caching, local cloud simulation, and production-oriented infrastructure boundaries.

## What This Project Covers

- **TypeScript backend design**: the codebase uses static typing to make service boundaries, storage contracts, validation rules, and domain behavior explicit.
- **Separated service responsibilities**: one service creates links (`POST /links`) while another resolves redirects (`GET /:code`), allowing write and read paths to scale independently.
- **DynamoDB access modeling**: a single table supports both code lookups and URL-hash lookups with predictable partition keys.
- **Transactional writes and idempotency**: link creation writes both lookup records atomically and returns the existing short link when the same URL is submitted again.
- **Efficient code allocation**: numeric IDs are reserved in DynamoDB ranges and encoded as fixed-length Base62 strings, reducing pressure on a global counter.
- **Cache-oriented redirects**: the redirect service returns permanent redirects with long-lived cache headers, making it suitable for CloudFront/CDN caching.
- **Infrastructure as code**: Terraform defines DynamoDB, ECS Fargate, ALB, CloudFront, WAF, IAM, security groups, and CloudWatch logs.
- **Automated tests**: domain rules, service behavior, redirect behavior, and optional LocalStack integration paths are covered.

## Architecture

```text
Client
  |
  | POST /links
  v
Create Service :3000
  |
  | TransactWrite + GetItem + UpdateItem
  v
DynamoDB
  ^
  | GetItem by code
  |
Redirect Service :3001
  ^
  | GET /0000001
  |
Client / CloudFront / ALB
```

The Terraform configuration models the production topology as:

```text
CloudFront
  |
ALB + AWS WAF
  |------------------------|
  v                        v
ECS Fargate create         ECS Fargate redirect
  |                        |
  |------------------------|
              v
          DynamoDB
```

## Technical Decisions

### TypeScript as the backend language

TypeScript is a strong fit for this project because most of the interesting complexity lives at service boundaries:

- HTTP input starts as unknown data and must be validated before entering the domain layer.
- DynamoDB records have different shapes depending on the access pattern.
- Service constructors depend on narrow repository interfaces rather than concrete infrastructure.
- BigInt-based ID generation needs clear boundaries before values become URL-safe strings.

Using TypeScript keeps these contracts visible in the code. It also makes refactoring safer as the project grows from simple local services into separately deployed containers with shared domain and storage modules.

### Two services instead of one combined process

Link creation and link redirection have different operational profiles:

- creation is write-oriented, validates input, handles idempotency, and coordinates transactional persistence;
- redirection is read-heavy, latency-sensitive, and designed to be aggressively cached.

Splitting them keeps each path simple and allows independent deployment, scaling, logging, and resource allocation. This mirrors how a small product feature can be shaped into production-friendly components without adding unnecessary business complexity.

### Native Node.js HTTP APIs

The services use `node:http` directly. For this scope, the HTTP surface is intentionally small: health checks, one JSON creation endpoint, and one redirect route.

That keeps the runtime path easy to reason about:

- request and response timeouts are configured explicitly;
- request body size is bounded;
- invalid JSON and invalid URLs are handled intentionally;
- response status codes and headers are visible at the call site;
- the service has very few runtime dependencies.

The result is a focused backend where infrastructure and data consistency decisions are the center of the design.

### DynamoDB access model

The table uses a single primary key, `pk`, and stores two purpose-specific records per short link:

- `CODE#<code>` is the canonical redirect record and stores the original URL plus creation metadata;
- `URL#<sha256(originalUrl)>` is a minimal deduplication lookup and stores the generated short code.

During creation, both records are written with `TransactWriteCommand` and `ConditionExpression`. This prevents partial writes, duplicate URL mappings, and short-code collisions under concurrent requests.

### URL hashing for idempotency

Before a link is created, the validated URL is hashed with SHA-256. The create service performs a consistent read by URL hash. If the mapping already exists, the service returns the stored short code with `existing: true`.

This matters because clients can safely retry requests after timeouts or network failures without producing multiple short links for the same destination.

### Range allocation for short codes

Updating a global counter for every new link would make code generation a scalability bottleneck. Instead, each service instance reserves a block of numeric IDs from DynamoDB:

```text
Update counter by CODE_RANGE_BLOCK_SIZE
Reserve: start..end
Generate locally: 0000001, 0000002, ...
```

Each numeric ID is then encoded as a fixed-length Base62 code:

```text
0  -> 0000000
1  -> 0000001
61 -> 000000z
62 -> 0000010
```

With 7 Base62 characters, the code space is `62^7` combinations.

### Redirects designed for caching

Short links are treated as immutable. The redirect service responds with a permanent redirect and long-lived cache headers:

```http
HTTP/1.1 301 Moved Permanently
Location: https://example.com
Cache-Control: public, max-age=31536000, immutable
```

That design lets CloudFront absorb repeat traffic at the edge, reducing backend load and improving latency for the read path.

### WAF protection on the write path

The Terraform stack includes an AWS WAF rate-limit rule scoped to `POST /links`. The write path is the part of the system most exposed to abuse, while redirects are expected to be frequent and cacheable. Rate limiting creation separately protects the system without constraining normal redirect traffic.

## Stack

- **Runtime**: Node.js 22+
- **Language**: TypeScript 7
- **HTTP**: `node:http`
- **Database**: DynamoDB
- **SDK**: AWS SDK v3
- **Tests**: `node:test` + `node:assert`
- **Local environment**: Docker Compose + LocalStack
- **Infrastructure**: Terraform
- **Deployment target**: ECS Fargate, ALB, CloudFront, WAF, and CloudWatch Logs

## Endpoints

### Create a link

```http
POST /links
Content-Type: application/json
```

Payload:

```json
{
  "originalUrl": "https://example.com"
}
```

Creation response:

```json
{
  "code": "0000001",
  "shortUrl": "http://localhost:3001/0000001",
  "originalUrl": "https://example.com",
  "existing": false
}
```

Response for an existing URL:

```json
{
  "code": "0000001",
  "shortUrl": "http://localhost:3001/0000001",
  "originalUrl": "https://example.com",
  "existing": true
}
```

### Follow a redirect

```http
GET /0000001
```

Response:

```http
HTTP/1.1 301 Moved Permanently
Location: https://example.com
Cache-Control: public, max-age=31536000, immutable
```

### Health check

```http
GET /health
```

Response:

```http
HTTP/1.1 204 No Content
```

## Local Development

Install dependencies:

```bash
npm install
```

Start LocalStack:

```bash
docker compose up -d localstack
```

Create the local DynamoDB table:

```bash
npm run local:init
```

Run the services locally:

```bash
npm run dev:create
npm run dev:redirect
```

Or run everything through Docker Compose:

```bash
docker compose up --build
```

Create a link:

```bash
curl -s http://localhost:3000/links \
  -H 'content-type: application/json' \
  -d '{"originalUrl":"https://example.com"}'
```

Follow the redirect:

```bash
curl -i http://localhost:3001/0000001
```

## Tests

Run the main test suite:

```bash
npm test
```

Run only unit tests:

```bash
npm run test:unit
```

LocalStack integration tests are opt-in:

```bash
RUN_INTEGRATION=1 npm run test:integration
```

## Infrastructure

Terraform lives in `IaC/` and defines:

- DynamoDB table with `PAY_PER_REQUEST` billing and point-in-time recovery;
- ECS Fargate cluster;
- separate task definitions for create and redirect services;
- public ALB with a path rule for `/links`;
- CloudFront distribution for redirect caching;
- AWS WAF rate limiting for link creation;
- IAM roles scoped to the DynamoDB operations the services need;
- CloudWatch Log Groups with retention configured.

Useful commands:

```bash
terraform -chdir=IaC init
terraform -chdir=IaC fmt -recursive
terraform -chdir=IaC validate
terraform -chdir=IaC plan
```

## Code Structure

```text
src/
  domain/                 Pure rules: Base62, hashing, and URL validation
  http/                   Shared HTTP helpers
  services/
    create-service/       Link creation API and idempotency behavior
    redirect-service/     Redirect API
  storage/                DynamoDB repository and persistence types
test/                     Domain, service, and integration tests
IaC/                      Terraform infrastructure
scripts/                  Local environment helpers
```

## Future Improvements

Natural next steps for this project include:

- API keys or another authentication mechanism for link creation;
- custom metrics and distributed tracing;
- CloudWatch alarms for latency and error rates;
- custom domain support with ACM certificates;
- TTL or expiration policies for temporary links;
- CI/CD pipeline for tests, Docker image builds, and deployment;
- CloudFront cache hit/miss observability.
