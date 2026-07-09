## Context

The repository currently has no application implementation. This change introduces a public URL shortener designed for high traffic: up to 1,000,000 reads per minute and 100,000 writes per minute. The implementation will use TypeScript on Node.js without a web framework, AWS infrastructure, and local AWS-compatible development support where practical.

The system has two public surfaces:

- `POST /links` creates or returns a short link for an original URL.
- `GET /:code` resolves a short code and returns a permanent redirect.

URLs are immutable, do not expire, and custom short codes are not supported. The same exact URL string must map to the same short code.

## Goals / Non-Goals

**Goals:**

- Keep redirect latency low and make redirects cacheable.
- Support high write volume without collision-prone random code generation.
- Make URL creation idempotent for exact duplicate URLs.
- Use AWS managed services suitable for horizontal scaling.
- Keep local development practical with Docker Compose and LocalStack.
- Keep the TypeScript runtime small by using Node's built-in HTTP primitives instead of a web framework.

**Non-Goals:**

- No click analytics in this change.
- No user accounts, authentication, ownership, or per-user link management.
- No custom short codes.
- No link expiration.
- No semantic URL canonicalization beyond agreed input validation; duplicate detection is based on the exact accepted URL string.

## Decisions

### Split create and redirect services

The runtime will have separate `create-service` and `redirect-service` deployments. The redirect path is read-heavy, latency-sensitive, and cacheable. The creation path is write-heavy, rate-limited, and performs validation, deduplication, range allocation, and transactional writes.

Alternative considered: one service with two routes. A single service is simpler initially, but separate services allow independent scaling, deployment, and security controls from the start.

### Use DynamoDB as the primary store

DynamoDB fits the primary access patterns: direct lookup by short code and direct lookup by URL hash. It avoids managing relational replicas or sharding for the target traffic.

Alternative considered: PostgreSQL. PostgreSQL is viable at lower scale, but this workload is mostly key-value and would require more read scaling and operational tuning.

### Use range allocation for code generation

Short codes will be generated from monotonically increasing numeric IDs converted to 7-character Base62 strings. A DynamoDB counter item will allocate ranges by atomically incrementing the counter by a configured block size. Each `create-service` task consumes IDs from its local range and requests a new range when exhausted.

This avoids random-code collision checks and avoids a central counter call on every request. Gaps are acceptable when a task terminates before consuming its full range.

Alternatives considered:

- Random Base62 with conditional writes: simple but collision/retry behavior gets less attractive at high write volume.
- Redis `INCR`: simple and fast, but introduces an additional critical stateful dependency for code generation.
- Snowflake-style IDs: decentralized, but fitting timestamp, worker ID, and sequence into the 7-character Base62 space adds unnecessary complexity.

### Use SHA-256 URL hash for deduplication

The creation service will hash the exact accepted URL string and use the hash as the URL lookup key. The original URL is still stored in the item and compared after lookup. This keeps keys fixed-size, avoids oversized DynamoDB partition keys, and reduces URL leakage through keys, logs, metrics, and tooling.

Alternative considered: use `originalUrl` directly as a key. This is simpler but has worse key-size predictability and operational privacy characteristics.

### Store code and URL lookup items transactionally

The link table will store separate items for code lookup and URL-hash lookup:

- `CODE#<code>` resolves redirects.
- `URL#<sha256>` supports duplicate creation lookup.

New link creation writes both records with a transaction and `attribute_not_exists` conditions. If concurrent requests create the same URL, only one transaction succeeds; losing requests read the URL-hash item and return the existing code.

### Use permanent redirects and edge caching

The redirect service returns HTTP 301. Because URLs are immutable and never expire, CloudFront can cache successful redirects. This reduces load on ECS and DynamoDB for popular links.

### Use AWS ECS Fargate with ALB and CloudFront

The services will run as containers on ECS Fargate behind an ALB. CloudFront fronts the redirect path for caching. AWS WAF or equivalent edge/load-balancer controls should rate-limit public creation traffic.

### Use LocalStack for local AWS-compatible tests where practical

LocalStack will support local DynamoDB behavior for development and integration tests. ECS Fargate, ALB, CloudFront, and WAF behavior will be represented in Terraform and validated with infrastructure checks or real AWS environments, because local emulation is not a perfect substitute for those managed services.

## Risks / Trade-offs

- Counter range gaps can occur when a task exits before consuming a range -> Accept gaps because short codes do not need to be contiguous.
- Public creation can be abused -> Add rate limiting, payload limits, strict URL validation, and operational metrics from the first implementation.
- Exact URL deduplication may treat semantically equivalent URLs as different -> Document this behavior and avoid complex canonicalization in the initial system.
- CloudFront may cache redirects longer than desired if behavior changes later -> URLs are immutable for this change; any future mutability feature must revisit cache policy.
- DynamoDB transaction failures can occur under duplicate concurrent creation -> Treat conditional failures as expected and return the existing URL mapping.
- LocalStack cannot fully validate ECS/ALB/CloudFront/WAF behavior -> Use LocalStack for app-storage integration and Terraform/AWS validation for managed infrastructure behavior.

## Migration Plan

This is a new system with no existing data migration.

1. Add local application and LocalStack setup.
2. Add DynamoDB table definitions and local initialization.
3. Add `create-service` and `redirect-service`.
4. Add Terraform infrastructure under `IaC/`.
5. Deploy infrastructure to AWS.
6. Deploy services to ECS Fargate.
7. Enable CloudFront and rate limiting.

Rollback is service-level and infrastructure-level: revert application task definitions to the prior version during service deployment issues, or destroy/revert the new infrastructure stack before production traffic is pointed at it.

## Open Questions

- What public domain will be used for generated short URLs?
- What initial rate limit should be enforced for `POST /links`?
- What maximum accepted URL length should be enforced?
- Should private network, localhost, or non-public host URLs be rejected at creation time?
