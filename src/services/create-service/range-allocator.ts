import { encodeBase62Fixed, MAX_SHORT_CODE_ID } from "../../domain/base62.js";
import type { DynamoLinkRepository } from "../../storage/dynamodb.js";

export class RangeAllocator {
  private nextId: bigint | null = null;
  private endId: bigint | null = null;

  constructor(
    private readonly repository: Pick<DynamoLinkRepository, "allocateRange">,
    private readonly blockSize: number
  ) {}

  async nextCode(): Promise<string> {
    if (this.nextId === null || this.endId === null || this.nextId > this.endId) {
      const allocated = await this.repository.allocateRange(this.blockSize);
      this.nextId = allocated.start;
      this.endId = allocated.end;
    }

    if (this.nextId > MAX_SHORT_CODE_ID) {
      throw new Error("Short code space exhausted");
    }

    const id = this.nextId;
    this.nextId += 1n;
    return encodeBase62Fixed(id);
  }
}
