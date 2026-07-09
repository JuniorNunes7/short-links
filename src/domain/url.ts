export class UrlValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UrlValidationError";
  }
}

export interface UrlValidationOptions {
  maxLength: number;
}

export function validateOriginalUrl(input: unknown, options: UrlValidationOptions): string {
  if (typeof input !== "string") {
    throw new UrlValidationError("originalUrl must be a string");
  }

  const value = input.trim();

  if (value.length === 0) {
    throw new UrlValidationError("originalUrl is required");
  }

  if (value.length > options.maxLength) {
    throw new UrlValidationError(`originalUrl must be at most ${options.maxLength} characters`);
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new UrlValidationError("originalUrl must be a valid URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new UrlValidationError("originalUrl must use http or https");
  }

  if (!parsed.hostname) {
    throw new UrlValidationError("originalUrl must include a host");
  }

  return value;
}
