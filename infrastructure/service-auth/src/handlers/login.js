const bcrypt = require("bcryptjs");
const { findUserByEmail } = require("../lib/users");
const res = require("../lib/responses");
const { generateToken } = require("../lib/jwt");

exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body || "{}");
    const { email, password } = body;

    if (!email || !password) {
      return res.badRequest("email and password are required");
    }

    const user = await findUserByEmail(email);

    if (!user) {
      return res.unauthorized();
    }

    // Compare password with stored hash
    // Support both old plaintext (migration) and new hashed passwords
    let isValid = false;
    if (user.passwordHash) {
      // New format: compare with bcrypt hash
      isValid = await bcrypt.compare(password, user.passwordHash);
    } else if (user.password) {
      // Old format: plaintext comparison (for migration period only)
      isValid = user.password === password;
    }

    if (!isValid) {
      return res.unauthorized();
    }

    // Generate JWT token
    const token = await generateToken(user.userId, user.role);

    return res.ok({
      message: "Login successful",
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.serverError(err);
  }
};
