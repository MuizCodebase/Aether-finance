const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

// All environment values live here so the rest of the app never touches process.env directly.
module.exports = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/aether-finance",
  dnsServers: (process.env.DNS_SERVERS || "")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: "7d",

  // Email verification. With no BREVO_API_KEY the server logs the link instead
  // of sending it, so local development needs no mail account.
  brevoApiKey: process.env.BREVO_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "Aether Finance <hello@aetherfinance.app>",
  // Where the verification link points. Must be the public site in production.
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  verifyTokenTtlMs: 24 * 60 * 60 * 1000, // links stay valid for 24 hours
  resetTokenTtlMs: 60 * 60 * 1000, // a reset link lives for one hour
};