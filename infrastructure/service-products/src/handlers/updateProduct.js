const { getProductById, updateProduct } = require("../lib/products");
const { withAuth } = require("../lib/auth");
const { copyImage, deleteImage, generateProductKey, getFileExtension, getS3Uri } = require("../lib/s3");
const res = require("../lib/responses");

/**
 * PUT /products/{id}
 * Admin-only endpoint
 * Handles image replacement: deletes old image if new one is provided
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const productId = event.pathParameters?.id;

      if (!productId) {
        return res.badRequest("Product ID is required");
      }

      // Check if product exists
      const existingProduct = await getProductById(productId);
      if (!existingProduct) {
        return res.notFound("Product not found");
      }

      const body = JSON.parse(event.body || "{}");
      const { name, description, price, category, imageKey, imageUrl, stock } = body;

      // Track old image for cleanup
      const oldImageKey = existingProduct.imageKey;

      // Build updates object (only include provided fields)
      const updates = {};
      if (name !== undefined) updates.name = name;
      if (description !== undefined) updates.description = description;
      if (price !== undefined) {
        if (price < 0) {
          return res.badRequest("price must be non-negative");
        }
        updates.price = parseFloat(price);
      }
      if (category !== undefined) updates.category = category;
      if (stock !== undefined) {
        // Parse stock value - ensure it's a valid integer
        const parsedStock = parseInt(String(stock).trim(), 10);
        if (!isNaN(parsedStock) && parsedStock >= 0) {
          updates.stock = parsedStock;
        } else {
          return res.badRequest("stock must be a valid non-negative integer");
        }
      }

      // Handle imageKey update
      if (imageKey !== undefined) {
        let finalImageKey = null;

        if (imageKey) {
          if (imageKey.startsWith("staging/")) {
            // Move from staging to products folder
            const fileExtension = getFileExtension(imageKey);
            const finalKey = generateProductKey(productId, fileExtension);
            
            try {
              await copyImage(imageKey, finalKey);
              // Delete staging file after successful copy
              await deleteImage(imageKey);
              finalImageKey = finalKey;
            } catch (error) {
              console.error(`Failed to move image from staging:`, error);
              finalImageKey = imageKey;
            }
          } else {
            finalImageKey = imageKey;
          }
        }

        updates.imageKey = finalImageKey;
        // Generate and store S3 URI in imageUrl field
        updates.imageUrl = finalImageKey ? getS3Uri(finalImageKey) : "";
        
        // Delete old image if it exists and is different
        if (oldImageKey && oldImageKey !== finalImageKey) {
          await deleteImage(oldImageKey);
        }
      } else if (imageUrl !== undefined) {
        // Legacy: handle imageUrl
        if (imageUrl && !imageUrl.startsWith("http") && !imageUrl.startsWith("s3://")) {
          // Treat as imageKey
          updates.imageKey = imageUrl;
          updates.imageUrl = getS3Uri(imageUrl);
          if (oldImageKey && oldImageKey !== imageUrl) {
            await deleteImage(oldImageKey);
          }
        } else {
          updates.imageUrl = imageUrl;
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.badRequest("No fields to update");
      }

      const updatedProduct = await updateProduct(productId, updates);

      return res.ok({
        message: "Product updated successfully",
        product: updatedProduct,
      });
    } catch (err) {
      console.error("Update product error:", err);
      return res.serverError(err);
    }
  },
  { requiredRole: "admin" }
);

