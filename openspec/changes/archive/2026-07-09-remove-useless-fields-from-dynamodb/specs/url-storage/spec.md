## MODIFIED Requirements

### Requirement: URL Hash Deduplication Storage
The system SHALL store a URL-hash lookup record for each accepted original URL.

#### Scenario: URL hash lookup item is created
- **WHEN** a new short link is successfully created
- **THEN** storage contains a lookup item keyed by the SHA-256 hash of the exact accepted URL string with the generated code

#### Scenario: URL hash lookup returns existing code
- **WHEN** the creation flow finds an existing URL-hash lookup item
- **THEN** the system returns the generated code stored in the lookup item
