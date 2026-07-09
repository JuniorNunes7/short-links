import assert from "node:assert/strict";
import { get } from "node:http";
import test from "node:test";
import { createRedirectServiceServer } from "../src/services/redirect-service/server.js";
import type { ShortLink } from "../src/storage/types.js";

test("redirect service returns 301 with cache headers for known codes", async () => {
  const link: ShortLink = {
    code: "0000001",
    originalUrl: "https://example.com",
    urlHash: "hash",
    createdAt: new Date().toISOString()
  };
  const server = createRedirectServiceServer({
    repository: {
      async getByCode(code) {
        return code === link.code ? link : null;
      }
    }
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address === "object");

  try {
    const response = await getRaw(address.port, "/0000001");
    assert.equal(response.statusCode, 301);
    assert.equal(response.headers.location, "https://example.com");
    assert.match(String(response.headers["cache-control"]), /public/);

    const missing = await getRaw(address.port, "/0000002");
    assert.equal(missing.statusCode, 404);

    const invalid = await getRaw(address.port, "/bad");
    assert.equal(invalid.statusCode, 404);
  } finally {
    server.close();
  }
});

async function getRaw(port: number, path: string): Promise<{ statusCode: number; headers: Record<string, string | string[] | undefined> }> {
  return new Promise((resolve, reject) => {
    get({ host: "127.0.0.1", port, path }, (res) => {
      res.resume();
      res.on("end", () => {
        resolve({
          statusCode: res.statusCode ?? 0,
          headers: res.headers
        });
      });
    }).on("error", reject);
  });
}
