const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { 
  DynamoDBDocumentClient, 
  QueryCommand, 
  PutCommand, 
  GetCommand,
  ScanCommand,
  UpdateCommand,
  DeleteCommand
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
const docClient = DynamoDBDocumentClient.from(client);

// Create a wrapper to match the old aws-sdk v2 API
const dynamo = {
  query: async (params) => {
    const command = new QueryCommand(params);
    const response = await docClient.send(command);
    return {
      Items: response.Items || []
    };
  },
  put: async (params) => {
    const command = new PutCommand(params);
    await docClient.send(command);
    return {};
  },
  get: async (params) => {
    const command = new GetCommand(params);
    const response = await docClient.send(command);
    return {
      Item: response.Item || null
    };
  },
  scan: async (params) => {
    const command = new ScanCommand(params);
    const response = await docClient.send(command);
    return {
      Items: response.Items || []
    };
  },
  update: async (params) => {
    const command = new UpdateCommand(params);
    const response = await docClient.send(command);
    return {
      Attributes: response.Attributes || null
    };
  },
  delete: async (params) => {
    const command = new DeleteCommand(params);
    await docClient.send(command);
    return {};
  }
};

module.exports = {
  dynamo,
};