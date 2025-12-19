const { verifyToken } = require("./jwt");
const res = require("./responses");

/**
 * Extract JWT token from API Gateway event
 * Looks for token in Authorization header: "Bearer <token>"
 * @param {Object} event - API Gateway event
 * @returns {string|null} JWT token or null if not found
 */
function extractToken(event) {
  const authHeader = event.headers?.authorization || event.headers?.Authorization;
  
  if (!authHeader) {
    return null;
  }

  // Handle "Bearer <token>" format
  const parts = authHeader.split(" ");
  if (parts.length === 2 && parts[0].toLowerCase() === "bearer") {
    return parts[1];
  }

  return null;
}

/**
 * Verify authentication from API Gateway event
 * Extracts and validates JWT token
 * @param {Object} event - API Gateway event
 * @returns {Promise<{userId: string, role: string}>} Authenticated user info
 * @throws {Error} If token is missing or invalid
 */
async function verifyAuth(event) {
  const token = extractToken(event);

  if (!token) {
    throw new Error("Missing or invalid authorization token");
  }

  try {
    const decoded = await verifyToken(token);
    return decoded;
  } catch (error) {
    if (error.message === "Token has expired") {
      throw new Error("Token has expired");
    } else if (error.message === "Invalid token") {
      throw new Error("Invalid token");
    }
    throw error;
  }
}

/**
 * Require a specific role for access
 * @param {string} requiredRole - Required role (e.g., "admin")
 * @param {string} userRole - User's role from token
 * @throws {Error} If user doesn't have required role
 */
function requireRole(requiredRole, userRole) {
  if (userRole !== requiredRole) {
    throw new Error(`Access denied. Required role: ${requiredRole}`);
  }
}

/**
 * Require resource ownership
 * Ensures user can only access their own resources
 * @param {string} userId - User ID from token
 * @param {string} resourceUserId - User ID of the resource owner
 * @throws {Error} If user doesn't own the resource
 */
function requireOwnership(userId, resourceUserId) {
  if (userId !== resourceUserId) {
    throw new Error("Access denied. You can only access your own resources");
  }
}

/**
 * Middleware wrapper for authenticated endpoints
 * Verifies token and optionally checks role/ownership
 * @param {Function} handler - Lambda handler function
 * @param {Object} options - Middleware options
 * @param {string} options.requiredRole - Required role (optional)
 * @param {Function} options.checkOwnership - Function to check ownership (optional)
 * @returns {Function} Wrapped handler
 */
function withAuth(handler, options = {}) {
  return async (event) => {
    try {
      // Verify authentication
      const { userId, role } = await verifyAuth(event);

      // Check role if required
      if (options.requiredRole) {
        requireRole(options.requiredRole, role);
      }

      // Check ownership if provided
      if (options.checkOwnership) {
        const resourceUserId = await options.checkOwnership(event);
        requireOwnership(userId, resourceUserId);
      }

      // Add authenticated user to event context
      event.authUser = { userId, role };

      // Call the original handler
      return await handler(event);
    } catch (error) {
      console.error("Auth error:", error);

      if (error.message.includes("Missing or invalid")) {
        return res.unauthorized("Authentication required");
      } else if (error.message.includes("expired")) {
        return res.unauthorized("Token has expired. Please login again");
      } else if (error.message.includes("Invalid token")) {
        return res.unauthorized("Invalid token");
      } else if (error.message.includes("Access denied")) {
        return res.forbidden(error.message);
      }

      return res.serverError(error);
    }
  };
}

module.exports = {
  extractToken,
  verifyAuth,
  requireRole,
  requireOwnership,
  withAuth,
};

