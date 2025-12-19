const { withAuth } = require("../lib/auth");
const res = require("../lib/responses");
const { getUploadUrl, generateStagingKey } = require("../lib/s3");

/**
 * POST /products/image/upload-url
 * Admin-only endpoint - generates pre-signed URL for image upload
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const body = JSON.parse(event.body || "{}");
      const { fileName, contentType } = body;

      if (!fileName) {
        return res.badRequest("fileName is required");
      }

      // Extract file extension from fileName
      const fileExtension = fileName.split(".").pop()?.toLowerCase() || "jpg";
      
      // Generate unique image key in staging folder
      const imageKey = generateStagingKey(fileExtension);

      // Generate pre-signed PUT URL (valid for 5 minutes)
      const uploadUrl = await getUploadUrl(
        imageKey,
        contentType || `image/${fileExtension}`,
        300 // 5 minutes
      );

      return res.ok({
        imageKey,
        uploadUrl,
        expiresIn: 300, // seconds
      });
    } catch (err) {
      console.error("Get upload URL error:", err);
      return res.serverError(err);
    }
  },
  { requiredRole: "admin" }
);

