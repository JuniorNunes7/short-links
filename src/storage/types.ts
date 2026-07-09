export interface ShortLink {
  code: string;
  originalUrl: string;
  urlHash: string;
  createdAt: string;
}

export interface CodeLookupItem extends ShortLink {
  pk: string;
  entityType: "CODE";
}

export interface UrlLookupItem extends ShortLink {
  pk: string;
  entityType: "URL";
}

export interface AllocatedRange {
  start: bigint;
  end: bigint;
}
