import assert from "node:assert/strict";
import test from "node:test";
import { CreateTableCommand, DeleteTableCommand, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoLinkRepository, DuplicateUrlError } from "../src/storage/dynamodb.js";

const runIntegration = process.env.RUN_INTEGRATION === "1";

test("integration: DynamoDB repository stores links and allocates ranges", { skip: !runIntegration }, async () => {
  const tableName = `short-links-test-${Date.now()}`;
  const client = new DynamoDBClient({
    region: "us-east-1",
    endpoint: process.env.DYNAMODB_ENDPOINT ?? "http://localhost:4566",
    credentials: {
      accessKeyId: "test",
      secretAccessKey: "test"
    }
  });

  await client.send(
    new CreateTableCommand({
      TableName: tableName,
      BillingMode: "PAY_PER_REQUEST",
      AttributeDefinitions: [{ AttributeName: "pk", AttributeType: "S" }],
      KeySchema: [{ AttributeName: "pk", KeyType: "HASH" }]
    })
  );

  const repository = new DynamoLinkRepository({
    region: "us-east-1",
    endpoint: process.env.DYNAMODB_ENDPOINT ?? "http://localhost:4566",
    tableName
  });

  try {
    const firstRange = await repository.allocateRange(10);
    assert.equal(firstRange.start, 1n);
    assert.equal(firstRange.end, 10n);

    const link = {
      code: "0000001",
      originalUrl: "https://example.com",
      urlHash: "hash",
      createdAt: new Date().toISOString()
    };

    await repository.createLink(link);
    assert.deepEqual(await repository.getByCode("0000001"), {
      code: "0000001",
      originalUrl: "https://example.com",
      createdAt: link.createdAt
    });
    assert.deepEqual(await repository.getByUrlHash("hash"), {
      code: "0000001"
    });
    await assert.rejects(() => repository.createLink({ ...link, code: "0000002" }), DuplicateUrlError);
  } finally {
    await client.send(new DeleteTableCommand({ TableName: tableName }));
  }
});
