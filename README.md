# Short Links

Scalable URL shortener built with TypeScript, Node.js built-in HTTP APIs, DynamoDB, ECS Fargate, ALB, and CloudFront.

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

Run services locally:

```bash
npm run dev:create
npm run dev:redirect
```

Or run both services through Docker Compose:

```bash
docker compose up --build
```

Create a link:

```bash
curl -s http://localhost:3000/links \
  -H 'content-type: application/json' \
  -d '{"originalUrl":"https://example.com"}'
```

Follow a redirect:

```bash
curl -i http://localhost:3001/0000001
```

## Tests

```bash
npm test
```

LocalStack integration tests are opt-in:

```bash
RUN_INTEGRATION=1 npm run test:integration
```

## Infrastructure

Terraform lives in `IaC/`.

```bash
terraform -chdir=IaC init
terraform -chdir=IaC plan
```

LocalStack is used for DynamoDB-oriented local testing. ECS Fargate, ALB, CloudFront, and WAF behavior should be validated with Terraform and an AWS environment.
