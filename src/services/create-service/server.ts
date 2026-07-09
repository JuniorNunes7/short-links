import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { HttpError, isHealthCheck, readJsonBody, sendError, sendJson, sendNoContent } from "../../http/http.js";
import { UrlValidationError } from "../../domain/url.js";
import { CustomCodeNotAllowedError, CreateLinkService, UrlHashCollisionError } from "./create-link.js";

export interface CreateServiceServerOptions {
  service: CreateLinkService;
  maxRequestBytes: number;
}

export function createCreateServiceServer(options: CreateServiceServerOptions): Server {
  return createServer(async (req, res) => {
    req.setTimeout(5_000);
    res.setTimeout(10_000);

    try {
      if (isHealthCheck(req)) {
        sendNoContent(res);
        return;
      }

      if (req.method !== "POST" || req.url?.split("?")[0] !== "/links") {
        sendError(res, 404, "Not found");
        return;
      }

      await handleCreate(req, res, options);
    } catch (error) {
      handleError(res, error);
    }
  });
}

async function handleCreate(req: IncomingMessage, res: ServerResponse, options: CreateServiceServerOptions): Promise<void> {
  const body = await readJsonBody(req, options.maxRequestBytes);

  if (!isObject(body)) {
    throw new HttpError(400, "Request body must be a JSON object");
  }

  const result = await options.service.create({
    originalUrl: body.originalUrl,
    code: body.code,
    customCode: body.customCode,
    alias: body.alias
  });

  sendJson(res, result.existing ? 200 : 201, result);
}

function handleError(res: ServerResponse, error: unknown): void {
  if (error instanceof HttpError) {
    sendError(res, error.statusCode, error.message);
    return;
  }

  if (error instanceof UrlValidationError || error instanceof CustomCodeNotAllowedError) {
    sendError(res, 400, error.message);
    return;
  }

  if (error instanceof UrlHashCollisionError) {
    sendError(res, 409, "URL hash collision detected");
    return;
  }

  sendError(res, 500, "Internal server error");
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
