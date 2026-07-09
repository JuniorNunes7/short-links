export interface NewShortLink {
  code: string;
  originalUrl: string;
  urlHash: string;
  createdAt: string;
}

export interface CodeLookupResult {
  code: string;
  originalUrl: string;
  createdAt: string;
}

export interface UrlLookupResult {
  code: string;
}

export interface CodeLookupItem {
  pk: string;
  entityType: "CODE";
  originalUrl: string;
  createdAt: string;
}

export interface UrlLookupItem {
  pk: string;
  entityType: "URL";
  code: string;
}

export interface AllocatedRange {
  start: bigint;
  end: bigint;
}
