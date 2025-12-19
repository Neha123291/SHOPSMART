const { getOrderById } = require("../lib/orders");
const { verifyAuth } = require("../lib/auth");
const res = require("../lib/responses");

/**
 * GET /orders/{id}
 * Customer: only if order.userId == token.userId
 * Admin: allowed for any order
 */
exports.handler = async (event) => {
  try {
    // Verify authentication
    const { userId, role } = await verifyAuth(event);

    const orderId = event.pathParameters?.id;

    if (!orderId) {
      return res.badRequest("Order ID is required");
    }

    const order = await getOrderById(orderId);

    if (!order) {
      return res.notFound("Order not found");
    }

    // Admin can access any order, customer can only access their own
    if (role === "admin") {
      return res.ok({ order });
    } else if (role === "customer") {
      if (order.userId !== userId) {
        return res.forbidden("You can only access your own orders");
      }
      return res.ok({ order });
    } else {
      return res.forbidden("Invalid role");
    }
  } catch (error) {
    console.error("Get order by ID error:", error);

    if (error.message.includes("Missing or invalid") || 
        error.message.includes("expired") || 
        error.message.includes("Invalid token")) {
      return res.unauthorized("Authentication required");
    }

    return res.serverError(error);
  }
};

