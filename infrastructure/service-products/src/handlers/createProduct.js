const { v4: uuidv4 } = require("uuid");
const { createProduct } = require("../lib/products");
const { withAuth } = require("../lib/auth");
const { copyImage, deleteImage, generateProductKey, getFileExtension, getS3Uri } = require("../lib/s3");
const res = require("../lib/responses");

/**
 * POST /products
 * Admin-only endpoint
 * Supports both imageKey (new) and imageUrl (legacy)
 * If imageKey starts with staging/, moves it to products/ folder
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const body = JSON.parse(event.body || "{}");
      const { name, description, price, category, imageKey, imageUrl, stock } = body;

      // Validation
      if (!name || !description || price === undefined || !category) {
        return res.badRequest("name, description, price, and category are required");
      }

      if (price < 0) {
        return res.badRequest("price must be non-negative");
      }

      const now = new Date().toISOString();
      const productId = uuidv4();
      let finalImageKey = null;

      // Handle imageKey: if it's in staging/, move it to products/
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
            // Continue with staging key if move fails
            finalImageKey = imageKey;
          }
        } else {
          // Already in products/ or other location
          finalImageKey = imageKey;
        }
      } else if (imageUrl && !imageUrl.startsWith("http")) {
        // Legacy: treat imageUrl as imageKey if it doesn't start with http
        finalImageKey = imageUrl;
      }

      // Generate S3 URI for imageUrl field
      const s3ImageUrl = finalImageKey ? getS3Uri(finalImageKey) : null;
      
      // Parse stock value - ensure it's a valid integer
      let stockValue = 0;
      if (stock !== undefined && stock !== null && stock !== '') {
        const parsedStock = parseInt(String(stock).trim(), 10);
        if (!isNaN(parsedStock) && parsedStock >= 0) {
          stockValue = parsedStock;
        }
      }

      const product = {
        productId,
        name,
        description,
        price: parseFloat(price),
        category,
        imageKey: finalImageKey,
        imageUrl: s3ImageUrl || (imageUrl && imageUrl.startsWith("http") ? imageUrl : ""), // Store S3 URI or legacy URL
        stock: stockValue,
        createdAt: now,
        updatedAt: now,
      };

      await createProduct(product);

      return res.created({
        message: "Product created successfully",
        product,
      });
    } catch (err) {
      console.error("Create product error:", err);
      if (err.message && err.message.includes("ConditionExpression")) {
        return res.conflict("Product already exists");
      }
      return res.serverError(err);
    }
  },
  { requiredRole: "admin" }
);

