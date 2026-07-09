## Purpose

Define DynamoDB storage behavior for short-code lookup, URL deduplication, transactional creation, and range allocation.

## Requirements

### Requirement: Code Lookup Storage
The system SHALL store a code lookup record that maps each short code to its original URL.

#### Scenario: Code lookup item is created
- **WHEN** a new short link is successfully created
- **THEN** storage contains a lookup item keyed by the generated code with the original URL

### Requirement: URL Hash Deduplication Storage
The system SHALL store a URL-hash lookup record for each accepted original URL.

#### Scenario: URL hash lookup item is created
- **WHEN** a new short link is successfully created
- **THEN** storage contains a lookup item keyed by the SHA-256 hash of the exact accepted URL string with the generated code and original URL

#### Scenario: URL hash lookup verifies original URL
- **WHEN** the creation flow finds an existing URL-hash lookup item
- **THEN** the system compares the stored original URL with the submitted accepted URL string before returning the existing code

### Requirement: Transactional Link Creation
The system SHALL create code lookup and URL-hash lookup records atomically for new URLs.

#### Scenario: New link records are committed together
- **WHEN** a new URL is accepted and no existing URL-hash mapping exists
- **THEN** both the code lookup item and URL-hash lookup item are written successfully or neither item is written

#### Scenario: Duplicate concurrent creation resolves to existing mapping
- **WHEN** a transactional write fails because the URL-hash lookup item already exists
- **THEN** the system reads the existing URL-hash lookup item and returns its code

### Requirement: Range Allocated Codes
The system SHALL allocate numeric ID ranges from an atomic counter and convert consumed IDs to 7-character Base62 codes.

#### Scenario: Service allocates a new range
- **WHEN** a creation service instance has no remaining local IDs
- **THEN** it atomically reserves a configured numeric range from storage before creating additional new codes

#### Scenario: Service consumes local range
- **WHEN** a creation service instance has available local IDs
- **THEN** it generates the next code without calling the central counter for that request

#### Scenario: Unused IDs may be skipped
- **WHEN** a creation service instance terminates before consuming its full allocated range
- **THEN** the system allows the unused IDs to remain unassigned
