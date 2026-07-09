import { createServer, type Server } from "node:http";
import { isShortCode } from "../../domain/base62.js";
import { getPathname, isHealthCheck, sendError, sendNoContent } from "../../http/http.js";
import type { DynamoLinkRepository } from "../../storage/dynamodb.js";

export interface RedirectServiceServerOptions {
  repository: Pick<DynamoLinkRepository, "getByCode">;
}

export function createRedirectServiceServer(options: RedirectServiceServerOptions): Server {
  return createServer(async (req, res) => {
    req.setTimeout(5_000);
    res.setTimeout(10_000);

    try {
      if (isHealthCheck(req)) {
        sendNoContent(res);
        return;
      }

      if (req.method !== "GET") {
        sendError(res, 404, "Not found");
        return;
      }

      const pathname = getPathname(req);
      const code = pathname.startsWith("/") ? pathname.slice(1) : pathname;

      if (!isShortCode(code)) {
        sendError(res, 404, "Not found");
        return;
      }

      const link = await options.repository.getByCode(code);
      if (!link) {
        sendError(res, 404, "Not found");
        return;
      }

      res.writeHead(301, {
        Location: link.originalUrl,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Length": "0"
      });
      res.end();
    } catch {
      sendError(res, 500, "Internal server error");
    }
  });
}
