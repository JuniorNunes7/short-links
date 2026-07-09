import { CreateTableCommand, DescribeTableCommand, DynamoDBClient, ResourceNotFoundException } from "@aws-sdk/client-dynamodb";

const tableName = process.env.DYNAMODB_TABLE_NAME ?? "short-links-local";
const endpoint = process.env.DYNAMODB_ENDPOINT ?? "http://localhost:4566";
const region = process.env.AWS_REGION ?? "us-east-1";

const client = new DynamoDBClient({
  region,
  endpoint,
  credentials: {
    accessKeyId: "test",
    secretAccessKey: "test"
  }
});

async function main(): Promise<void> {
  if (await tableExists()) {
    console.log(`DynamoDB table already exists: ${tableName}`);
    return;
  }

  await client.send(
    new CreateTableCommand({
      TableName: tableName,
      BillingMode: "PAY_PER_REQUEST",
      AttributeDefinitions: [{ AttributeName: "pk", AttributeType: "S" }],
      KeySchema: [{ AttributeName: "pk", KeyType: "HASH" }]
    })
  );

  console.log(`Created DynamoDB table: ${tableName}`);
}

async function tableExists(): Promise<boolean> {
  try {
    await client.send(new DescribeTableCommand({ TableName: tableName }));
    return true;
  } catch (error) {
    if (error instanceof ResourceNotFoundException || (error as { name?: string }).name === "ResourceNotFoundException") {
      return false;
    }
    throw error;
  }
}

await main();
