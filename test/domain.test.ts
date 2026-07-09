import assert from "node:assert/strict";
import test from "node:test";
import { encodeBase62Fixed, isShortCode, MAX_SHORT_CODE_ID } from "../src/domain/base62.js";
import { hashOriginalUrl } from "../src/domain/hash.js";
import { UrlValidationError, validateOriginalUrl } from "../src/domain/url.js";

test("encodes Base62 ids with fixed 7 character output", () => {
  assert.equal(encodeBase62Fixed(0), "0000000");
  assert.equal(encodeBase62Fixed(1), "0000001");
  assert.equal(encodeBase62Fixed(61), "000000z");
  assert.equal(encodeBase62Fixed(62), "0000010");
  assert.equal(encodeBase62Fixed(MAX_SHORT_CODE_ID), "zzzzzzz");
});

test("rejects ids outside the 7 character Base62 capacity", () => {
  assert.throws(() => encodeBase62Fixed(-1), RangeError);
  assert.throws(() => encodeBase62Fixed(MAX_SHORT_CODE_ID + 1n), RangeError);
});

test("validates short code format", () => {
  assert.equal(isShortCode("0000001"), true);
  assert.equal(isShortCode("abcXYZ9"), true);
  assert.equal(isShortCode("abcXYZ"), false);
  assert.equal(isShortCode("abcXYZ90"), false);
  assert.equal(isShortCode("abc-XYZ"), false);
});

test("validates accepted original URLs", () => {
  assert.equal(validateOriginalUrl(" https://example.com/a?b=1 ", { maxLength: 2048 }), "https://example.com/a?b=1");
  assert.equal(validateOriginalUrl("http://example.com", { maxLength: 2048 }), "http://example.com");
});

test("rejects invalid original URLs", () => {
  assert.throws(() => validateOriginalUrl("", { maxLength: 2048 }), UrlValidationError);
  assert.throws(() => validateOriginalUrl("ftp://example.com", { maxLength: 2048 }), UrlValidationError);
  assert.throws(() => validateOriginalUrl("not-a-url", { maxLength: 2048 }), UrlValidationError);
  assert.throws(() => validateOriginalUrl("https://example.com/too-long", { maxLength: 10 }), UrlValidationError);
});

test("hashes exact URL strings with SHA-256", () => {
  const url = "https://example.com/path?x=1";
  assert.equal(hashOriginalUrl(url), hashOriginalUrl(url));
  assert.notEqual(hashOriginalUrl(url), hashOriginalUrl(`${url}/`));
  assert.match(hashOriginalUrl(url), /^[0-9a-f]{64}$/);
});
