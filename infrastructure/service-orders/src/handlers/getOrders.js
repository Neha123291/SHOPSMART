const { getOrdersByUserId, getAllOrders } = require("../lib/orders");
const { withAuth, verifyAuth } = require("../lib/auth");
const res = require("../lib/responses");

/**
 * GET /orders
 * Customer: only their orders
 * Admin: all orders
 */
exports.handler = async (event) => {
  try {
    // Verify authentication (but allow both customer and admin)
    const { userId, role } = await verifyAuth(event);

    let orders;

    if (role === "admin") {
      // Admin can see all orders
      orders = await getAllOrders();
    } else if (role === "customer") {
      // Customer can only see their own orders
      orders = await getOrdersByUserId(userId);
    } else {
      return res.forbidden("Invalid role");
    }

    return res.ok({
      orders,
      count: orders.length,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    if (error.message.includes("Missing or invalid") || 
        error.message.includes("expired") || 
        error.message.includes("Invalid token")) {
      return res.unauthorized("Authentication required");
    }

    return res.serverError(error);
  }
};





