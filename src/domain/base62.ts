const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE = BigInt(ALPHABET.length);

export const SHORT_CODE_LENGTH = 7;
export const MAX_SHORT_CODE_ID = BASE ** BigInt(SHORT_CODE_LENGTH) - 1n;

export function encodeBase62Fixed(input: number | bigint): string {
  const value = typeof input === "bigint" ? input : BigInt(input);

  if (value < 0n) {
    throw new RangeError("Short code id must be non-negative");
  }

  if (value > MAX_SHORT_CODE_ID) {
    throw new RangeError(`Short code id exceeds ${SHORT_CODE_LENGTH} character Base62 capacity`);
  }

  let remaining = value;
  let encoded = "";

  do {
    const index = Number(remaining % BASE);
    encoded = ALPHABET[index] + encoded;
    remaining = remaining / BASE;
  } while (remaining > 0n);

  return encoded.padStart(SHORT_CODE_LENGTH, "0");
}

export function isShortCode(value: string): boolean {
  return /^[0-9A-Za-z]{7}$/.test(value);
}
