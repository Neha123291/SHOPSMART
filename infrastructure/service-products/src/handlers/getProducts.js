const { getAllProducts } = require("../lib/products");
const { getImageUrl } = require("../lib/s3");
const res = require("../lib/responses");

/**
 * GET /products
 * Public endpoint - no authentication required
 * Returns products with pre-signed image URLs
 */
exports.handler = async (event) => {
  try {
    const products = await getAllProducts();
    
    // Generate pre-signed URLs for all products with imageKey
    const productsWithUrls = await Promise.all(
      products.map(async (product) => {
        if (product.imageKey) {
          try {
            product.imageUrl = await getImageUrl(product.imageKey);
          } catch (error) {
            console.error(`Failed to generate image URL for product ${product.productId}:`, error);
            product.imageUrl = null;
          }
        } else if (product.imageUrl && !product.imageUrl.startsWith("http")) {
          // Legacy: if imageUrl exists but is not a full URL, treat as imageKey
          try {
            product.imageUrl = await getImageUrl(product.imageUrl);
          } catch (error) {
            console.error(`Failed to generate image URL for product ${product.productId}:`, error);
            product.imageUrl = null;
          }
        }
        return product;
      })
    );

    return res.ok({
      products: productsWithUrls,
      count: productsWithUrls.length,
    });
  } catch (err) {
    console.error("Get products error:", err);
    return res.serverError(err);
  }
};

