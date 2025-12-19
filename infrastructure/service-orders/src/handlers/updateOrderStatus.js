const { getOrderById, updateOrderStatus } = require("../lib/orders");
const { withAuth } = require("../lib/auth");
const res = require("../lib/responses");

/**
 * PUT /orders/{id}/status
 * Admin-only endpoint
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const orderId = event.pathParameters?.id;

      if (!orderId) {
        return res.badRequest("Order ID is required");
      }

      // Check if order exists
      const existingOrder = await getOrderById(orderId);
      if (!existingOrder) {
        return res.notFound("Order not found");
      }

      const body = JSON.parse(event.body || "{}");
      const { status } = body;

      if (!status) {
        return res.badRequest("status is required");
      }

      // Validate status values - must match frontend status options
      const validStatuses = ["Placed", "Packed", "Shipped", "Delivered"];
      if (!validStatuses.includes(status)) {
        return res.badRequest(`status must be one of: ${validStatuses.join(", ")}`);
      }

      const updatedOrder = await updateOrderStatus(orderId, status);

      return res.ok({
        message: "Order status updated successfully",
        order: updatedOrder,
      });
    } catch (err) {
      console.error("Update order status error:", err);
      return res.serverError(err);
    }
  },
  { requiredRole: "admin" }
);

