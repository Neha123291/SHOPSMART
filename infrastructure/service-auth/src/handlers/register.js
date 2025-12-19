const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");
const { findUserByEmail, createUser } = require("../lib/users");
const res = require("../lib/responses");
const { generateToken } = require("../lib/jwt");

exports.handler = async (event) => {
  try {
    const body = JSON.parse(event.body || "{}");
    const { name, email, password, role = "customer" } = body;

    if (!name || !email || !password) {
      return res.badRequest("name, email, and password are required");
    }

    // check if email already exists
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.conflict("Email already registered");
    }

    const now = new Date().toISOString();

    // Hash password before storing
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const user = {
      userId: uuidv4(),
      name,
      email,
      passwordHash, // Store hashed password, never plaintext
      role,
      createdAt: now,
      updatedAt: now,
    };

    await createUser(user);

    // Generate JWT token
    const token = await generateToken(user.userId, user.role);

    return res.created({
      message: "User registered successfully",
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (err) {
    console.error("Register error:", err);
    return res.serverError(err);
  }
};
