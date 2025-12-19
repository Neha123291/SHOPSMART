const { dynamo } = require("./db");

const ORDERS_TABLE = process.env.ORDERS_TABLE;

/**
 * Get order by ID (needed to verify ownership and status)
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

module.exports = {
  getOrderById,
};

