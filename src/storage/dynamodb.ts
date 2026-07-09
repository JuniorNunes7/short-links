import { DynamoDBClient, TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  TransactWriteCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";
import { COUNTER_KEY, codeKey, urlHashKey } from "./keys.js";
import type { AllocatedRange, CodeLookupItem, ShortLink, UrlLookupItem } from "./types.js";

export interface DynamoLinkRepositoryOptions {
  region: string;
  tableName: string;
  endpoint?: string;
}

export class DuplicateUrlError extends Error {
  constructor() {
    super("URL mapping already exists");
    this.name = "DuplicateUrlError";
  }
}

export class DuplicateCodeError extends Error {
  constructor() {
    super("Code mapping already exists");
    this.name = "DuplicateCodeError";
  }
}

export class DynamoLinkRepository {
  private readonly tableName: string;
  private readonly client: DynamoDBDocumentClient;

  constructor(options: DynamoLinkRepositoryOptions) {
    this.tableName = options.tableName;

    const dynamoClient = new DynamoDBClient({
      region: options.region,
      endpoint: options.endpoint,
      credentials: options.endpoint
        ? {
            accessKeyId: "test",
            secretAccessKey: "test"
          }
        : undefined
    });

    this.client = DynamoDBDocumentClient.from(dynamoClient, {
      marshallOptions: {
        removeUndefinedValues: true
      }
    });
  }

  async getByCode(code: string): Promise<ShortLink | null> {
    const result = await this.client.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { pk: codeKey(code) },
        ConsistentRead: false
      })
    );

    if (!result.Item || result.Item.entityType !== "CODE") {
      return null;
    }

    return toShortLink(result.Item as CodeLookupItem);
  }

  async getByUrlHash(urlHash: string): Promise<ShortLink | null> {
    const result = await this.client.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { pk: urlHashKey(urlHash) },
        ConsistentRead: true
      })
    );

    if (!result.Item || result.Item.entityType !== "URL") {
      return null;
    }

    return toShortLink(result.Item as UrlLookupItem);
  }

  async createLink(link: ShortLink): Promise<void> {
    try {
      await this.client.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  pk: codeKey(link.code),
                  entityType: "CODE",
                  ...link
                } satisfies CodeLookupItem,
                ConditionExpression: "attribute_not_exists(pk)"
              }
            },
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  pk: urlHashKey(link.urlHash),
                  entityType: "URL",
                  ...link
                } satisfies UrlLookupItem,
                ConditionExpression: "attribute_not_exists(pk)"
              }
            }
          ]
        })
      );
    } catch (error) {
      if (isTransactionCanceled(error)) {
        const reasons = error.CancellationReasons ?? [];
        if (reasons[1]?.Code === "ConditionalCheckFailed") {
          throw new DuplicateUrlError();
        }
        if (reasons[0]?.Code === "ConditionalCheckFailed") {
          throw new DuplicateCodeError();
        }
      }

      throw error;
    }
  }

  async allocateRange(blockSize: number): Promise<AllocatedRange> {
    const result = await this.client.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { pk: COUNTER_KEY },
        UpdateExpression: "SET #value = if_not_exists(#value, :zero) + :blockSize",
        ExpressionAttributeNames: {
          "#value": "value"
        },
        ExpressionAttributeValues: {
          ":zero": 0,
          ":blockSize": blockSize
        },
        ReturnValues: "UPDATED_NEW"
      })
    );

    const end = BigInt(Number(result.Attributes?.value));
    return {
      start: end - BigInt(blockSize) + 1n,
      end
    };
  }
}

function toShortLink(item: CodeLookupItem | UrlLookupItem): ShortLink {
  return {
    code: item.code,
    originalUrl: item.originalUrl,
    urlHash: item.urlHash,
    createdAt: item.createdAt
  };
}

function isTransactionCanceled(error: unknown): error is TransactionCanceledException {
  return error instanceof TransactionCanceledException || (error as { name?: string }).name === "TransactionCanceledException";
}
