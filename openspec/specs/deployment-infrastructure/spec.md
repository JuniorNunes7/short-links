## Purpose

Define AWS and local infrastructure behavior required to run, scale, and test the short-links system.

## Requirements

### Requirement: AWS Infrastructure as Code
The system SHALL define AWS infrastructure as code under the `IaC/` directory.

#### Scenario: Infrastructure definitions are present
- **WHEN** the project is prepared for deployment
- **THEN** the `IaC/` directory contains infrastructure definitions for the required AWS resources

### Requirement: ECS Fargate Services
The system SHALL deploy the create and redirect runtimes as separate ECS Fargate services.

#### Scenario: Services are independently deployable
- **WHEN** infrastructure is applied
- **THEN** the create service and redirect service are represented as separate ECS Fargate services

### Requirement: Load Balancing and Edge Caching
The system SHALL route public traffic through AWS load-balancing and caching components.

#### Scenario: Redirect traffic uses edge cache
- **WHEN** clients request short-code redirects through the public endpoint
- **THEN** traffic is routed through CloudFront before reaching the redirect service origin

#### Scenario: Service traffic reaches ECS through load balancer
- **WHEN** public service requests are not served from cache
- **THEN** traffic reaches ECS services through an Application Load Balancer

### Requirement: DynamoDB Infrastructure
The system SHALL provision DynamoDB storage for link lookup and range allocation.

#### Scenario: Storage resources are provisioned
- **WHEN** infrastructure is applied
- **THEN** DynamoDB resources exist for code lookup, URL-hash lookup, and range allocation

### Requirement: Public Creation Abuse Protection
The system SHALL include infrastructure-level controls for limiting abusive public creation traffic.

#### Scenario: Creation traffic is rate limited
- **WHEN** a client exceeds the configured public creation traffic policy
- **THEN** infrastructure rejects or throttles additional creation requests before they overload the create service

### Requirement: Local AWS-Compatible Development
The system SHALL provide local development support for AWS-compatible dependencies where practical.

#### Scenario: Local storage integration runs without AWS account
- **WHEN** a developer starts the local environment
- **THEN** the application can use LocalStack-backed DynamoDB behavior for local creation and redirect flows
