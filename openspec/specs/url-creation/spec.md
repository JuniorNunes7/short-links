## Purpose

Define public URL creation behavior for the short-links system.

## Requirements

### Requirement: Create Short Link
The system SHALL expose a public endpoint that accepts an original URL and returns a 7-character Base62 short code and short URL.

#### Scenario: Valid URL creates a short link
- **WHEN** a client submits a valid HTTP or HTTPS URL to `POST /links`
- **THEN** the system returns a successful response containing the generated 7-character Base62 code and the full short URL

#### Scenario: Invalid URL is rejected
- **WHEN** a client submits a URL that is missing, malformed, or uses an unsupported scheme
- **THEN** the system returns a client error and does not create a link record

### Requirement: Code Format
The system SHALL generate short codes with exactly 7 Base62 characters.

#### Scenario: Generated code has fixed length
- **WHEN** a new URL is accepted for creation
- **THEN** the returned code contains exactly 7 characters from `0-9`, `A-Z`, and `a-z`

### Requirement: Idempotent URL Creation
The system SHALL return the existing short code when the exact same accepted URL string has already been created.

#### Scenario: Duplicate exact URL returns existing code
- **WHEN** a client submits a URL that exactly matches a previously accepted URL string
- **THEN** the system returns the previously generated short code instead of creating a new code

#### Scenario: Concurrent duplicate URL creation is idempotent
- **WHEN** multiple clients concurrently submit the same accepted URL string
- **THEN** exactly one short code is created and all successful responses return that same code

### Requirement: No Custom Codes
The system SHALL NOT allow clients to choose or reserve custom short codes.

#### Scenario: Client provides a custom code
- **WHEN** a client submits a creation request containing a requested custom code
- **THEN** the system ignores or rejects the custom code and does not create a client-selected code

### Requirement: Public Creation Rate Limiting
The system SHALL apply rate limiting to the public URL creation endpoint.

#### Scenario: Creation rate limit exceeded
- **WHEN** a client exceeds the configured creation rate limit
- **THEN** the system rejects additional creation requests with a rate-limit response
