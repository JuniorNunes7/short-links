export interface ServiceConfig {
  awsRegion: string;
  dynamoTableName: string;
  dynamoEndpoint?: string;
  publicBaseUrl: string;
  port: number;
  codeRangeBlockSize: number;
  maxRequestBytes: number;
  maxUrlLength: number;
}

export function loadServiceConfig(service: "create" | "redirect", env: NodeJS.ProcessEnv = process.env): ServiceConfig {
  const defaultPort = service === "create" ? 3000 : 3001;
  const portName = service === "create" ? "CREATE_SERVICE_PORT" : "REDIRECT_SERVICE_PORT";

  return {
    awsRegion: getString(env, "AWS_REGION", "us-east-1"),
    dynamoTableName: getString(env, "DYNAMODB_TABLE_NAME", "short-links-local"),
    dynamoEndpoint: getOptionalString(env, "DYNAMODB_ENDPOINT"),
    publicBaseUrl: stripTrailingSlash(getString(env, "PUBLIC_BASE_URL", "http://localhost:8080")),
    port: getNumber(env, portName, defaultPort),
    codeRangeBlockSize: getNumber(env, "CODE_RANGE_BLOCK_SIZE", 10_000),
    maxRequestBytes: getNumber(env, "MAX_REQUEST_BYTES", 4096),
    maxUrlLength: getNumber(env, "MAX_URL_LENGTH", 2048)
  };
}

function getString(env: NodeJS.ProcessEnv, name: string, defaultValue: string): string {
  const value = env[name];
  return value && value.trim().length > 0 ? value : defaultValue;
}

function getOptionalString(env: NodeJS.ProcessEnv, name: string): string | undefined {
  const value = env[name];
  return value && value.trim().length > 0 ? value : undefined;
}

function getNumber(env: NodeJS.ProcessEnv, name: string, defaultValue: number): number {
  const raw = env[name];
  if (!raw) {
    return defaultValue;
  }

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number`);
  }

  return value;
}

function stripTrailingSlash(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}
