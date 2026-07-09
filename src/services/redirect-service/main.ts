import { loadServiceConfig } from "../../config.js";
import { DynamoLinkRepository } from "../../storage/dynamodb.js";
import { createRedirectServiceServer } from "./server.js";

const config = loadServiceConfig("redirect");
const repository = new DynamoLinkRepository({
  region: config.awsRegion,
  tableName: config.dynamoTableName,
  endpoint: config.dynamoEndpoint
});

const server = createRedirectServiceServer({ repository });

server.listen(config.port, () => {
  console.log(`redirect-service listening on :${config.port}`);
});
