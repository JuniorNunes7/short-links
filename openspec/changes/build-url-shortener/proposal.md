## Why

We need a scalable public URL shortener that can handle high read and write volume while keeping redirects fast, cacheable, and operationally simple. The project is starting from an empty implementation, so this change establishes the core product behavior, service boundaries, storage model, and AWS infrastructure baseline.

## What Changes

- Add a public URL creation API that accepts an original URL and returns a 7-character Base62 short code.
- Add idempotent URL creation: submitting the exact same URL again returns the existing short code.
- Add a public redirect API that resolves a short code and returns a permanent HTTP 301 redirect.
- Generate short codes using range allocation backed by an atomic DynamoDB counter.
- Store immutable link records in DynamoDB with separate code lookup and URL-hash deduplication items.
- Split runtime responsibilities into `create-service` and `redirect-service`.
- Add AWS infrastructure under `IaC/` for ECS Fargate, ALB, CloudFront, DynamoDB, and rate limiting.
- Add local development support using Docker Compose and LocalStack for AWS-compatible services where practical.

## Capabilities

### New Capabilities

- `url-creation`: Public API behavior for creating short links, validating URLs, deduplicating exact URLs, and generating 7-character Base62 codes.
- `url-redirect`: Public API behavior for resolving short codes and returning cacheable permanent redirects.
- `url-storage`: DynamoDB data model and consistency behavior for code lookup, URL-hash lookup, and range allocation.
- `deployment-infrastructure`: AWS and local infrastructure required to run, scale, and test the services.

### Modified Capabilities

- None.

## Impact

- Adds TypeScript service code without a web framework.
- Adds two public HTTP service surfaces: `POST /links` and `GET /:code`.
- Adds DynamoDB as the primary data store.
- Adds AWS infrastructure definitions under `IaC/`.
- Adds Docker and LocalStack local development support.
- Introduces AWS operational dependencies: ECS Fargate, ALB, CloudFront, DynamoDB, and rate limiting via AWS edge/load-balancing components.
