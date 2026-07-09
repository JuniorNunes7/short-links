import { hashOriginalUrl } from "../../domain/hash.js";
import { validateOriginalUrl, type UrlValidationOptions } from "../../domain/url.js";
import { DuplicateUrlError, type DynamoLinkRepository } from "../../storage/dynamodb.js";
import type { ShortLink } from "../../storage/types.js";
import type { RangeAllocator } from "./range-allocator.js";

export interface CreateLinkInput {
  originalUrl: unknown;
  code?: unknown;
  customCode?: unknown;
  alias?: unknown;
}

export interface CreateLinkResult {
  code: string;
  shortUrl: string;
  originalUrl: string;
  existing: boolean;
}

export class CustomCodeNotAllowedError extends Error {
  constructor() {
    super("Custom short codes are not supported");
    this.name = "CustomCodeNotAllowedError";
  }
}

export class UrlHashCollisionError extends Error {
  constructor() {
    super("URL hash collision detected");
    this.name = "UrlHashCollisionError";
  }
}

export class CreateLinkService {
  constructor(
    private readonly repository: Pick<DynamoLinkRepository, "getByUrlHash" | "createLink">,
    private readonly allocator: Pick<RangeAllocator, "nextCode">,
    private readonly options: UrlValidationOptions & { publicBaseUrl: string }
  ) {}

  async create(input: CreateLinkInput): Promise<CreateLinkResult> {
    if (input.code !== undefined || input.customCode !== undefined || input.alias !== undefined) {
      throw new CustomCodeNotAllowedError();
    }

    const originalUrl = validateOriginalUrl(input.originalUrl, this.options);
    const urlHash = hashOriginalUrl(originalUrl);
    const existing = await this.repository.getByUrlHash(urlHash);

    if (existing) {
      return this.returnExistingIfExactMatch(existing, originalUrl);
    }

    const code = await this.allocator.nextCode();
    const link: ShortLink = {
      code,
      originalUrl,
      urlHash,
      createdAt: new Date().toISOString()
    };

    try {
      await this.repository.createLink(link);
    } catch (error) {
      if (error instanceof DuplicateUrlError) {
        const concurrentExisting = await this.repository.getByUrlHash(urlHash);
        if (concurrentExisting) {
          return this.returnExistingIfExactMatch(concurrentExisting, originalUrl);
        }
      }

      throw error;
    }

    return {
      code,
      shortUrl: this.toShortUrl(code),
      originalUrl,
      existing: false
    };
  }

  private returnExistingIfExactMatch(link: ShortLink, originalUrl: string): CreateLinkResult {
    if (link.originalUrl !== originalUrl) {
      throw new UrlHashCollisionError();
    }

    return {
      code: link.code,
      shortUrl: this.toShortUrl(link.code),
      originalUrl: link.originalUrl,
      existing: true
    };
  }

  private toShortUrl(code: string): string {
    return `${this.options.publicBaseUrl}/${code}`;
  }
}
