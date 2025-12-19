const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { 
  DynamoDBDocumentClient, 
  ScanCommand,
  UpdateCommand
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
const docClient = DynamoDBDocumentClient.from(client);

// Create a wrapper to match the old aws-sdk v2 API
const dynamo = {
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
  }
};

module.exports = {
  dynamo,
};

