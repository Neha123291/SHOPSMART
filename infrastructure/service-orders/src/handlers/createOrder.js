const { v4: uuidv4 } = require("uuid");
const { createOrder } = require("../lib/orders");
const { withAuth } = require("../lib/auth");
const { decrementStock, getProductById } = require("../lib/products");
const res = require("../lib/responses");

/**
 * POST /orders
 * Customer-only endpoint
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const { userId, role } = event.authUser;

      // Only customers can create orders
      if (role !== "customer") {
        return res.forbidden("Only customers can create orders");
      }

      const body = JSON.parse(event.body || "{}");
      const { items, shippingAddress, paymentMethod } = body;

      // Validation
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.badRequest("items array is required and must not be empty");
      }

      if (!shippingAddress) {
        return res.badRequest("shippingAddress is required");
      }

      // Validate items and check stock availability
      let total = 0;
      const stockUpdates = [];

      for (const item of items) {
        if (!item.productId || !item.quantity || !item.price) {
          return res.badRequest("Each item must have productId, quantity, and price");
        }

        // Validate quantity
        const quantity = parseInt(item.quantity, 10);
        if (isNaN(quantity) || quantity <= 0) {
          return res.badRequest(`Invalid quantity for product ${item.productId}`);
        }

        // Check product exists and has sufficient stock
        const product = await getProductById(item.productId);
        if (!product) {
          return res.badRequest(`Product ${item.productId} not found`);
        }

        const currentStock = product.stock || 0;
        if (currentStock < quantity) {
          return res.badRequest(
            `Insufficient stock for ${product.name}. Available: ${currentStock}, Requested: ${quantity}`
          );
        }

        total += item.price * quantity;
        stockUpdates.push({ productId: item.productId, quantity });
      }

      // Reduce stock for all items atomically
      // If any fails, the order won't be created
      for (const update of stockUpdates) {
        try {
          await decrementStock(update.productId, update.quantity);
        } catch (error) {
          // If stock reduction fails, return error
          return res.badRequest(error.message || "Failed to update product stock");
        }
      }

      const now = new Date().toISOString();

      const order = {
        orderId: uuidv4(),
        userId,
        items,
        total: parseFloat(total.toFixed(2)),
        shippingAddress,
        paymentMethod: paymentMethod || "credit_card",
        status: "Placed",
        createdAt: now,
        updatedAt: now,
      };

      await createOrder(order);

      return res.created({
        message: "Order created successfully",
        order,
      });
    } catch (err) {
      console.error("Create order error:", err);
      if (err.message && err.message.includes("ConditionExpression")) {
        return res.conflict("Order already exists");
      }
      return res.serverError(err);
    }
  },
  { requiredRole: "customer" }
);

