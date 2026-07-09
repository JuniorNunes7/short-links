## Context

The current DynamoDB table uses a single `pk` key and stores two records for each short link: `CODE#<code>` for redirects and `URL#<sha256(originalUrl)>` for duplicate URL detection. Both records currently share the same `ShortLink` payload shape, so the URL-hash lookup item stores fields that are either already encoded in its key or not required for the lookup.

This change keeps the two-access-pattern table design, but makes each record shape match its access pattern.

## Goals / Non-Goals

**Goals:**

- Keep duplicate URL creation idempotent.
- Keep redirect lookup fast by `CODE#<code>`.
- Minimize persisted attributes on DynamoDB lookup records.
- Make internal TypeScript types reflect separate code and URL lookup record shapes.
- Update tests and documentation to make the storage contract explicit.

**Non-Goals:**

- Changing public HTTP request or response payloads.
- Changing the DynamoDB table primary key schema.
- Adding a GSI or replacing the two-record access model.
- Migrating existing deployed production data.

## Decisions

### Keep two DynamoDB records per link

The system will continue writing both `CODE#<code>` and `URL#<hash>` items transactionally. A single item would require either dropping idempotent duplicate creation or introducing another lookup mechanism such as a GSI, which would complicate uniqueness and consistency.

Alternative considered: store only a `CODE#<code>` item and query by URL through a secondary index. This reduces item count but gives up the simple conditional uniqueness check on the URL hash item.

### Make `CODE#<code>` the canonical link record

The `CODE#<code>` item will store the redirect data:

```json
{
  "pk": "CODE#0000001",
  "entityType": "CODE",
  "originalUrl": "https://example.com",
  "createdAt": "2026-07-09T00:00:00.000Z"
}
```

The short code is recoverable from the requested code and from the key, so it does not need to be stored as a separate attribute for redirect reads. The URL hash is not required by redirect reads and should not be stored on this item.

### Make `URL#<hash>` a minimal deduplication lookup

The `URL#<sha256(originalUrl)>` item will store only the code needed to return an existing short link:

```json
{
  "pk": "URL#<sha256>",
  "entityType": "URL",
  "code": "0000001"
}
```

The URL hash is already encoded in the `pk`, so storing `urlHash` duplicates the key. The original URL is not needed to return an existing mapping if SHA-256 collisions are accepted as practically infeasible for this system.

Alternative considered: keep `originalUrl` on the URL lookup item to verify exact matches after hash lookup. This is more defensive, but it turns the lookup item into a partial duplicate of the canonical record and keeps the storage overhead the change is intended to remove.

### Return URL lookup mappings instead of full links

Repository reads by URL hash should return a small mapping type containing the code. The create service can use that code to build the existing short URL response without loading the `CODE#` item, preserving the current duplicate creation behavior with one lookup.

## Risks / Trade-offs

- SHA-256 collision verification is removed -> Accept the practical collision risk for a URL shortener and keep hash generation centralized in the domain helper.
- Existing deployed records may contain extra attributes -> Reads should ignore unused attributes so older records continue to work during a rolling deployment.
- Type changes touch multiple tests and service boundaries -> Update repository interfaces and tests together to keep the contract clear.

## Migration Plan

This project does not currently define a production data migration. The implementation should write minimized records for new links and continue reading the attributes it needs from old records. Existing records with extra attributes can remain valid because DynamoDB reads ignore fields the application no longer maps.

Rollback is straightforward for code because reintroducing the old payload shape only adds attributes back to newly written items. No table schema migration is required.

## Open Questions

None.
