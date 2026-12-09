const jwt = require("jsonwebtoken");
const env = require("../config/env");

// Protect routes by checking the "Authorization: Bearer <token>" header.
// If the token is valid, we attach the user id to the request so controllers can use it.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Not logged in" });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.userId = payload.userId;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

module.exports = requireAuth;
