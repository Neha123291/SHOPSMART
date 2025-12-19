const { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand, CopyObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const s3Client = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });
const BUCKET_NAME = process.env.PRODUCT_IMAGES_BUCKET || "shopsmart-product-images-443370696629-dev";
const AWS_REGION = process.env.AWS_REGION || "us-east-1";

/**
 * Generate S3 URI for an image key
 * @param {string} imageKey - S3 object key
 * @returns {string} S3 URI (s3://bucket/key format)
 */
function getS3Uri(imageKey) {
  if (!imageKey) {
    return null;
  }
  return `s3://${BUCKET_NAME}/${imageKey}`;
}

/**
 * Generate S3 HTTPS URL for an image key
 * @param {string} imageKey - S3 object key
 * @returns {string} S3 HTTPS URL
 */
function getS3HttpsUrl(imageKey) {
  if (!imageKey) {
    return null;
  }
  return `https://${BUCKET_NAME}.s3.${AWS_REGION}.amazonaws.com/${imageKey}`;
}

/**
 * Generate pre-signed PUT URL for uploading an image
 * @param {string} imageKey - S3 object key (e.g., "staging/uuid.jpg")
 * @param {string} contentType - MIME type (e.g., "image/jpeg")
 * @param {number} expiresIn - URL expiration in seconds (default: 300 = 5 minutes)
 * @returns {Promise<string>} Pre-signed PUT URL
 */
async function getUploadUrl(imageKey, contentType, expiresIn = 300) {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: imageKey,
    ContentType: contentType,
  });

  const url = await getSignedUrl(s3Client, command, { expiresIn });
  return url;
}

/**
 * Generate pre-signed GET URL for viewing an image
 * @param {string} imageKey - S3 object key
 * @param {number} expiresIn - URL expiration in seconds (default: 900 = 15 minutes)
 * @returns {Promise<string>} Pre-signed GET URL
 */
async function getImageUrl(imageKey, expiresIn = 900) {
  if (!imageKey) {
    return null;
  }

  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: imageKey,
  });

  const url = await getSignedUrl(s3Client, command, { expiresIn });
  return url;
}

/**
 * Copy an object from staging to products folder
 * @param {string} sourceKey - Source key (e.g., "staging/uuid.jpg")
 * @param {string} destinationKey - Destination key (e.g., "products/productId.jpg")
 * @returns {Promise<void>}
 */
async function copyImage(sourceKey, destinationKey) {
  const command = new CopyObjectCommand({
    Bucket: BUCKET_NAME,
    CopySource: `${BUCKET_NAME}/${sourceKey}`,
    Key: destinationKey,
  });

  await s3Client.send(command);
}

/**
 * Delete an image from S3
 * @param {string} imageKey - S3 object key to delete
 * @returns {Promise<void>}
 */
async function deleteImage(imageKey) {
  if (!imageKey) {
    return;
  }

  try {
    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: imageKey,
    });

    await s3Client.send(command);
  } catch (error) {
    // Log but don't fail if image deletion fails
    console.error(`Failed to delete image ${imageKey}:`, error);
  }
}

/**
 * Generate a unique image key in staging folder
 * @param {string} fileExtension - File extension (e.g., "jpg", "png")
 * @returns {string} Image key (e.g., "staging/1234567890-abc123.jpg")
 */
function generateStagingKey(fileExtension) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return `staging/${timestamp}-${random}.${fileExtension}`;
}

/**
 * Generate final product image key
 * @param {string} productId - Product ID
 * @param {string} fileExtension - File extension
 * @returns {string} Image key (e.g., "products/productId.jpg")
 */
function generateProductKey(productId, fileExtension) {
  return `products/${productId}.${fileExtension}`;
}

/**
 * Extract file extension from imageKey or filename
 * @param {string} imageKey - Image key or filename
 * @returns {string} File extension (without dot)
 */
function getFileExtension(imageKey) {
  const parts = imageKey.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "jpg";
}

module.exports = {
  getUploadUrl,
  getImageUrl,
  copyImage,
  deleteImage,
  generateStagingKey,
  generateProductKey,
  getFileExtension,
  getS3Uri,
  getS3HttpsUrl,
};

