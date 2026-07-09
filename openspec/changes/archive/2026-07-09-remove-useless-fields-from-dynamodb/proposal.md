## Why

The DynamoDB URL-hash lookup item currently stores the same link payload shape as the code lookup item, which makes it look like a second canonical copy of the short link. This adds unnecessary storage overhead and weakens the clarity of the access model.

## What Changes

- Treat `CODE#<code>` items as the canonical redirect records that store the original URL and creation metadata.
- Treat `URL#<sha256(originalUrl)>` items as minimal deduplication lookup records that store only the short code needed to return an existing mapping.
- Remove redundant persisted fields from lookup records where the value is already encoded in the partition key or not needed by that access pattern.
- Remove URL-hash collision verification based on the stored original URL from the URL lookup path.
- Update tests and documentation to reflect the minimized DynamoDB item shapes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `url-storage`: URL-hash lookup records no longer store the original URL; they store the generated code needed for idempotent duplicate creation.

## Impact

- Affects DynamoDB item shapes in `src/storage`.
- Affects create-service duplicate URL handling because URL-hash lookups return a code mapping instead of a full short-link record.
- Affects tests that assert repository item shapes or duplicate URL handling.
- Affects README and OpenSpec storage documentation.
- No public HTTP API changes are expected.
