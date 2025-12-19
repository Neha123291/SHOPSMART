const { dynamo } = require("./db");

const USERS_TABLE = process.env.USERS_TABLE;

// find existing user by email
async function findUserByEmail(email) {
  const params = {
    TableName: USERS_TABLE,
    IndexName: "EmailIndex",
    KeyConditionExpression: "email = :email",
    ExpressionAttributeValues: {
      ":email": email,
    },
  };
  const result = await dynamo.query(params);
  return result.Items?.[0];
}

// create a new user item
async function createUser(user) {
  const params = {
    TableName: USERS_TABLE,
    Item: user,
    ConditionExpression: "attribute_not_exists(userId)",
  };
  await dynamo.put(params);
  return user;
}

module.exports = {
  findUserByEmail,
  createUser,
};