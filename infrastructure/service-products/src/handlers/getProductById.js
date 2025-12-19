const { getProductById } = require("../lib/products");
const { getImageUrl } = require("../lib/s3");
const res = require("../lib/responses");

/**
 * GET /products/{id}
 * Public endpoint - no authentication required
 * Returns product with pre-signed image URL
 */
exports.handler = async (event) => {
  try {
    const productId = event.pathParameters?.id;

    if (!productId) {
      return res.badRequest("Product ID is required");
    }

    const product = await getProductById(productId);

    if (!product) {
      return res.notFound("Product not found");
    }

    // Generate pre-signed URL if imageKey exists
    if (product.imageKey) {
      try {
        product.imageUrl = await getImageUrl(product.imageKey);
      } catch (error) {
        console.error(`Failed to generate image URL for product ${productId}:`, error);
        product.imageUrl = null;
      }
    } else if (product.imageUrl && !product.imageUrl.startsWith("http")) {
      // Legacy: if imageUrl exists but is not a full URL, treat as imageKey
      try {
        product.imageUrl = await getImageUrl(product.imageUrl);
      } catch (error) {
        console.error(`Failed to generate image URL for product ${productId}:`, error);
        product.imageUrl = null;
      }
    }

    return res.ok({ product });
  } catch (err) {
    console.error("Get product by ID error:", err);
    return res.serverError(err);
  }
};

