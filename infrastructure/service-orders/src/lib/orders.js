const { dynamo } = require("./db");

const ORDERS_TABLE = process.env.ORDERS_TABLE;

/**
 * Get all orders for a specific user (using GSI)
 */
async function getOrdersByUserId(userId) {
  const params = {
    TableName: ORDERS_TABLE,
    IndexName: "UserOrdersIndex",
    KeyConditionExpression: "userId = :userId",
    ExpressionAttributeValues: {
      ":userId": userId,
    },
  };
  const result = await dynamo.query(params);
  return result.Items || [];
}

/**
 * Get all orders (admin only - scan entire table)
 */
async function getAllOrders() {
  const params = {
    TableName: ORDERS_TABLE,
  };
  const result = await dynamo.scan(params);
  return result.Items || [];
}

/**
 * Get order by ID
 */
async function getOrderById(orderId) {
  const params = {
    TableName: ORDERS_TABLE,
    Key: {
      orderId,
    },
  };
  const result = await dynamo.get(params);
  return result.Item || null;
}

/**
 * Create a new order
 */
async function createOrder(order) {
  const params = {
    TableName: ORDERS_TABLE,
    Item: order,
    ConditionExpression: "attribute_not_exists(orderId)",
  };
  await dynamo.put(params);
  return order;
}

/**
 * Update order status
 */
async function updateOrderStatus(orderId, status) {
  const params = {
    TableName: ORDERS_TABLE,
    Key: {
      orderId,
    },
    UpdateExpression: "SET #status = :status, updatedAt = :updatedAt",
    ExpressionAttributeNames: {
      "#status": "status",
    },
    ExpressionAttributeValues: {
      ":status": status,
      ":updatedAt": new Date().toISOString(),
    },
    ReturnValues: "ALL_NEW",
  };

  const result = await dynamo.update(params);
  return result.Attributes;
}

module.exports = {
  getOrdersByUserId,
  getAllOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
};

