const { dynamo } = require("./db");

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;

/**
 * Get product by ID
 */
async function getProductById(productId) {
  const params = {
    TableName: PRODUCTS_TABLE,
    Key: {
      productId,
    },
  };
  const result = await dynamo.get(params);
  return result.Item || null;
}

/**
 * Atomically decrement product stock (for order placement)
 * Returns the updated product or throws error if insufficient stock
 */
async function decrementStock(productId, quantity) {
  const params = {
    TableName: PRODUCTS_TABLE,
    Key: {
      productId,
    },
    UpdateExpression: "SET stock = stock - :qty, updatedAt = :updatedAt",
    ConditionExpression: "stock >= :qty AND attribute_exists(productId)",
    ExpressionAttributeValues: {
      ":qty": quantity,
      ":updatedAt": new Date().toISOString(),
    },
    ReturnValues: "ALL_NEW",
  };

  try {
    const result = await dynamo.update(params);
    return result.Attributes;
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      throw new Error(`Insufficient stock for product ${productId}`);
    }
    throw error;
  }
}

module.exports = {
  getProductById,
  decrementStock,
};

