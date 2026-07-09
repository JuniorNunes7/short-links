import { createHash } from "node:crypto";

export function hashOriginalUrl(originalUrl: string): string {
  return createHash("sha256").update(originalUrl, "utf8").digest("hex");
}
