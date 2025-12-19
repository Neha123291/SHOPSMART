const { dynamo } = require("./db");

const FEEDBACK_TABLE = process.env.FEEDBACK_TABLE;

/**
 * Get all feedback (admin only - scan entire table)
 */
async function getAllFeedback() {
  const params = {
    TableName: FEEDBACK_TABLE,
  };
  const result = await dynamo.scan(params);
  return result.Items || [];
}

/**
 * Get feedback by order ID (using GSI)
 */
async function getFeedbackByOrderId(orderId) {
  const params = {
    TableName: FEEDBACK_TABLE,
    IndexName: "OrderFeedbackIndex",
    KeyConditionExpression: "orderId = :orderId",
    ExpressionAttributeValues: {
      ":orderId": orderId,
    },
  };
  const result = await dynamo.query(params);
  return result.Items || [];
}

/**
 * Get feedback by ID
 */
async function getFeedbackById(feedbackId) {
  const params = {
    TableName: FEEDBACK_TABLE,
    Key: {
      feedbackId,
    },
  };
  const result = await dynamo.get(params);
  return result.Item || null;
}

/**
 * Get feedback by userId (for customers to see their own feedback)
 * Uses scan with filter (less efficient but works without GSI)
 * Handles both userId and customerId field names for compatibility
 */
async function getFeedbackByUserId(userId) {
  // Scan all items and filter manually (more reliable than DynamoDB FilterExpression with OR)
  const allParams = {
    TableName: FEEDBACK_TABLE,
  };
  const allResult = await dynamo.scan(allParams);
  
  // Manual filter - more reliable than DynamoDB FilterExpression
  const allItems = allResult.Items || [];
  const userIdStr = String(userId).trim();
  
  const filtered = allItems.filter(item => {
    const itemUserId = item.userId || item.customerId;
    const itemUserIdStr = itemUserId ? String(itemUserId).trim() : '';
    return itemUserIdStr === userIdStr;
  });
  
  return filtered;
}

/**
 * Create a new feedback
 */
async function createFeedback(feedback) {
  const params = {
    TableName: FEEDBACK_TABLE,
    Item: feedback,
    ConditionExpression: "attribute_not_exists(feedbackId)",
  };
  await dynamo.put(params);
  return feedback;
}

module.exports = {
  getAllFeedback,
  getFeedbackByOrderId,
  getFeedbackById,
  getFeedbackByUserId,
  createFeedback,
};

