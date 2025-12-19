const { dynamo } = require("./db");

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;

/**
 * Get all products (scan entire table)
 * For production, consider pagination
 */
async function getAllProducts() {
  const params = {
    TableName: PRODUCTS_TABLE,
  };
  const result = await dynamo.scan(params);
  return result.Items || [];
}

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
 * Create a new product
 */
async function createProduct(product) {
  const params = {
    TableName: PRODUCTS_TABLE,
    Item: product,
    ConditionExpression: "attribute_not_exists(productId)",
  };
  await dynamo.put(params);
  return product;
}

/**
 * Update an existing product
 */
async function updateProduct(productId, updates) {
  // Build update expression dynamically
  const updateExpressions = [];
  const expressionAttributeNames = {};
  const expressionAttributeValues = {};

  Object.keys(updates).forEach((key, index) => {
    if (key !== "productId") {
      const attrName = `#attr${index}`;
      const attrValue = `:val${index}`;
      updateExpressions.push(`${attrName} = ${attrValue}`);
      expressionAttributeNames[attrName] = key;
      expressionAttributeValues[attrValue] = updates[key];
    }
  });

  if (updateExpressions.length === 0) {
    throw new Error("No fields to update");
  }

  const params = {
    TableName: PRODUCTS_TABLE,
    Key: {
      productId,
    },
    UpdateExpression: `SET ${updateExpressions.join(", ")}, updatedAt = :updatedAt`,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: {
      ...expressionAttributeValues,
      ":updatedAt": new Date().toISOString(),
    },
    ReturnValues: "ALL_NEW",
  };

  const result = await dynamo.update(params);
  return result.Attributes;
}

/**
 * Delete a product
 */
async function deleteProduct(productId) {
  const params = {
    TableName: PRODUCTS_TABLE,
    Key: {
      productId,
    },
  };
  await dynamo.delete(params);
  return {};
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
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  decrementStock,
};

