## 1. Storage Types

- [x] 1.1 Split storage types so code lookup records, URL lookup records, and service-facing link results no longer share one payload shape
- [x] 1.2 Define the URL-hash lookup result as a minimal mapping containing the generated code

## 2. DynamoDB Repository

- [x] 2.1 Update `createLink` to write `CODE#<code>` items with only redirect-required attributes
- [x] 2.2 Update `createLink` to write `URL#<sha256>` items with only the generated code
- [x] 2.3 Update `getByCode` and `getByUrlHash` mapping logic to return the new service-facing shapes while tolerating older records with extra attributes

## 3. Create Service

- [x] 3.1 Update duplicate URL handling to use the URL lookup code mapping instead of a full short-link record
- [x] 3.2 Remove URL-hash collision verification that depended on `originalUrl` being stored in the URL lookup item
- [x] 3.3 Preserve existing public create responses for new and duplicate URLs

## 4. Tests and Documentation

- [x] 4.1 Update unit tests for the changed repository contract and duplicate URL flow
- [x] 4.2 Update DynamoDB integration test expectations for minimized item shapes
- [x] 4.3 Update README storage documentation to describe `CODE#` as the canonical redirect record and `URL#` as a minimal deduplication lookup
- [x] 4.4 Run the relevant test suite and fix any regressions
