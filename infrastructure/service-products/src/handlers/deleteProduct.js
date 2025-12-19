const { getProductById, deleteProduct } = require("../lib/products");
const { withAuth } = require("../lib/auth");
const { deleteImage } = require("../lib/s3");
const res = require("../lib/responses");

/**
 * DELETE /products/{id}
 * Admin-only endpoint
 * Also deletes associated image from S3
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const productId = event.pathParameters?.id;

      if (!productId) {
        return res.badRequest("Product ID is required");
      }

      // Check if product exists and get imageKey before deletion
      const existingProduct = await getProductById(productId);
      if (!existingProduct) {
        return res.notFound("Product not found");
      }

      // Delete product from DynamoDB
      await deleteProduct(productId);

      // Delete associated image from S3 (best-effort, don't fail if this fails)
      if (existingProduct.imageKey) {
        await deleteImage(existingProduct.imageKey);
      }

      return res.ok({
        message: "Product deleted successfully",
      });
    } catch (err) {
      console.error("Delete product error:", err);
      return res.serverError(err);
    }
  },
  { requiredRole: "admin" }
);

