export const COUNTER_KEY = "COUNTER#short-link-code";

export function codeKey(code: string): string {
  return `CODE#${code}`;
}

export function urlHashKey(urlHash: string): string {
  return `URL#${urlHash}`;
}
