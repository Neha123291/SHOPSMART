const { getFeedbackByOrderId } = require("../lib/feedback");
const { getOrderById } = require("../lib/orders");
const { verifyAuth } = require("../lib/auth");
const res = require("../lib/responses");

/**
 * GET /feedback/order/{orderId}
 * Customer: only if owns the order
 * Admin: allowed
 */
exports.handler = async (event) => {
  try {
    // Verify authentication
    const { userId, role } = await verifyAuth(event);

    const orderId = event.pathParameters?.orderId;

    if (!orderId) {
      return res.badRequest("Order ID is required");
    }

    // Verify order exists
    const order = await getOrderById(orderId);
    if (!order) {
      return res.notFound("Order not found");
    }

    // Admin can access any order's feedback, customer can only access their own
    if (role === "admin") {
      const feedback = await getFeedbackByOrderId(orderId);
      return res.ok({ feedback });
    } else if (role === "customer") {
      if (order.userId !== userId) {
        return res.forbidden("You can only access feedback for your own orders");
      }
      const feedback = await getFeedbackByOrderId(orderId);
      return res.ok({ feedback });
    } else {
      return res.forbidden("Invalid role");
    }
  } catch (error) {
    console.error("Get feedback by order ID error:", error);

    if (error.message.includes("Missing or invalid") || 
        error.message.includes("expired") || 
        error.message.includes("Invalid token")) {
      return res.unauthorized("Authentication required");
    }

    return res.serverError(error);
  }
};

