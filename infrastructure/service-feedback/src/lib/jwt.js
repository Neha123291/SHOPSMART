const jwt = require("jsonwebtoken");
const { SSMClient, GetParameterCommand } = require("@aws-sdk/client-ssm");

const ssmClient = new SSMClient({ region: process.env.AWS_REGION || "us-east-1" });

// Cache for JWT secret to avoid repeated SSM calls
let jwtSecretCache = null;

/**
 * Get JWT secret from SSM Parameter Store
 * Uses caching to avoid repeated API calls
 */
async function getJWTSecret() {
  if (jwtSecretCache) {
    return jwtSecretCache;
  }

  const parameterName = process.env.JWT_SECRET_PARAMETER_NAME || "/shopsmart/jwt-secret";

  try {
    const command = new GetParameterCommand({
      Name: parameterName,
      WithDecryption: true, // Required for SecureString parameters
    });

    const response = await ssmClient.send(command);
    jwtSecretCache = response.Parameter.Value;
    return jwtSecretCache;
  } catch (error) {
    console.error("Error fetching JWT secret from SSM:", error);
    throw new Error("Failed to retrieve JWT secret");
  }
}

/**
 * Generate a JWT token for a user
 * @param {string} userId - User ID
 * @param {string} role - User role (admin or customer)
 * @returns {Promise<string>} JWT token
 */
async function generateToken(userId, role) {
  const secret = await getJWTSecret();

  const payload = {
    userId,
    role,
    iat: Math.floor(Date.now() / 1000), // Issued at time
  };

  // Token expires in 24 hours
  const expiresIn = "24h";

  return jwt.sign(payload, secret, {
    expiresIn,
    algorithm: "HS256",
  });
}

/**
 * Verify and decode a JWT token
 * @param {string} token - JWT token to verify
 * @returns {Promise<{userId: string, role: string}>} Decoded token payload
 */
async function verifyToken(token) {
  const secret = await getJWTSecret();

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });
    return {
      userId: decoded.userId,
      role: decoded.role,
    };
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new Error("Token has expired");
    } else if (error.name === "JsonWebTokenError") {
      throw new Error("Invalid token");
    }
    throw error;
  }
}

module.exports = {
  generateToken,
  verifyToken,
};

