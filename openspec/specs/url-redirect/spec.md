## Purpose

Define public short-code resolution and redirect behavior for the short-links system.

## Requirements

### Requirement: Resolve Short Code
The system SHALL expose a public endpoint that resolves a known 7-character Base62 code to its original URL.

#### Scenario: Known code redirects
- **WHEN** a client requests `GET /:code` with a known short code
- **THEN** the system returns an HTTP 301 response with the `Location` header set to the original URL

#### Scenario: Unknown code returns not found
- **WHEN** a client requests `GET /:code` with a syntactically valid but unknown short code
- **THEN** the system returns a not found response

### Requirement: Redirect Code Validation
The system SHALL validate short-code format before attempting lookup.

#### Scenario: Invalid code format is rejected
- **WHEN** a client requests a code that is not exactly 7 Base62 characters
- **THEN** the system returns a client error or not found response without performing a storage lookup

### Requirement: Cacheable Permanent Redirects
The system SHALL make successful redirects compatible with edge caching.

#### Scenario: Successful redirect includes cacheable response
- **WHEN** a known short code is resolved
- **THEN** the response is an HTTP 301 permanent redirect and includes headers compatible with caching by CloudFront

### Requirement: Immutable Redirect Target
The system SHALL treat the original URL for a short code as immutable.

#### Scenario: Existing code target remains stable
- **WHEN** a short code has been created for an original URL
- **THEN** all future successful redirects for that code resolve to the same original URL
