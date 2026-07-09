import assert from "node:assert/strict";
import { request } from "node:http";
import test from "node:test";
import { hashOriginalUrl } from "../src/domain/hash.js";
import { CreateLinkService } from "../src/services/create-service/create-link.js";
import { createCreateServiceServer } from "../src/services/create-service/server.js";
import { DuplicateUrlError } from "../src/storage/dynamodb.js";
import type { ShortLink } from "../src/storage/types.js";

class MemoryRepository {
  byHash = new Map<string, ShortLink>();
  byCode = new Map<string, ShortLink>();
  failNextCreateAsDuplicate = false;

  async getByUrlHash(urlHash: string): Promise<ShortLink | null> {
    return this.byHash.get(urlHash) ?? null;
  }

  async createLink(link: ShortLink): Promise<void> {
    if (this.failNextCreateAsDuplicate) {
      this.failNextCreateAsDuplicate = false;
      throw new DuplicateUrlError();
    }

    if (this.byHash.has(link.urlHash)) {
      throw new DuplicateUrlError();
    }

    this.byHash.set(link.urlHash, link);
    this.byCode.set(link.code, link);
  }
}

class MemoryAllocator {
  next = 1;

  async nextCode(): Promise<string> {
    return `000000${this.next++}`;
  }
}

test("create service returns an existing code for exact duplicate URLs", async () => {
  const repository = new MemoryRepository();
  const allocator = new MemoryAllocator();
  const service = new CreateLinkService(repository, allocator, {
    publicBaseUrl: "http://short.test",
    maxLength: 2048
  });

  const first = await service.create({ originalUrl: "https://example.com" });
  const second = await service.create({ originalUrl: "https://example.com" });

  assert.equal(first.code, "0000001");
  assert.equal(second.code, first.code);
  assert.equal(second.existing, true);
});

test("create service handles concurrent duplicate transaction failure", async () => {
  const repository = new MemoryRepository();
  const allocator = new MemoryAllocator();
  const service = new CreateLinkService(repository, allocator, {
    publicBaseUrl: "http://short.test",
    maxLength: 2048
  });
  const originalUrl = "https://example.com";
  const urlHash = hashOriginalUrl(originalUrl);

  repository.byHash.set(urlHash, {
    code: "0000009",
    originalUrl,
    urlHash,
    createdAt: new Date().toISOString()
  });

  const result = await service.create({ originalUrl });

  assert.equal(result.code, "0000009");
  assert.equal(result.existing, true);
});

test("create HTTP handler creates links and rejects invalid input", async () => {
  const repository = new MemoryRepository();
  const allocator = new MemoryAllocator();
  const service = new CreateLinkService(repository, allocator, {
    publicBaseUrl: "http://short.test",
    maxLength: 2048
  });
  const server = createCreateServiceServer({ service, maxRequestBytes: 4096 });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address === "object");

  try {
    const created = await postJson(address.port, "/links", { originalUrl: "https://example.com" });
    assert.equal(created.statusCode, 201);
    assert.equal(created.body.code, "0000001");
    assert.equal(created.body.shortUrl, "http://short.test/0000001");

    const duplicate = await postJson(address.port, "/links", { originalUrl: "https://example.com" });
    assert.equal(duplicate.statusCode, 200);
    assert.equal(duplicate.body.code, "0000001");

    const invalid = await postJson(address.port, "/links", { originalUrl: "ftp://example.com" });
    assert.equal(invalid.statusCode, 400);

    const custom = await postJson(address.port, "/links", { originalUrl: "https://example.org", code: "custom1" });
    assert.equal(custom.statusCode, 400);
  } finally {
    server.close();
  }
});

async function postJson(port: number, path: string, body: unknown): Promise<{ statusCode: number; body: any }> {
  const payload = JSON.stringify(body);

  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: "127.0.0.1",
        port,
        path,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload)
        }
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => {
          const raw = Buffer.concat(chunks).toString("utf8");
          resolve({
            statusCode: res.statusCode ?? 0,
            body: raw ? JSON.parse(raw) : null
          });
        });
      }
    );

    req.on("error", reject);
    req.end(payload);
  });
}
