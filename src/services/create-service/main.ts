import { loadServiceConfig } from "../../config.js";
import { DynamoLinkRepository } from "../../storage/dynamodb.js";
import { CreateLinkService } from "./create-link.js";
import { RangeAllocator } from "./range-allocator.js";
import { createCreateServiceServer } from "./server.js";

const config = loadServiceConfig("create");
const repository = new DynamoLinkRepository({
  region: config.awsRegion,
  tableName: config.dynamoTableName,
  endpoint: config.dynamoEndpoint
});

const allocator = new RangeAllocator(repository, config.codeRangeBlockSize);
const service = new CreateLinkService(repository, allocator, {
  publicBaseUrl: config.publicBaseUrl,
  maxLength: config.maxUrlLength
});

const server = createCreateServiceServer({
  service,
  maxRequestBytes: config.maxRequestBytes
});

server.listen(config.port, () => {
  console.log(`create-service listening on :${config.port}`);
});
