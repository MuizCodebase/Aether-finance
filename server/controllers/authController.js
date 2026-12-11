const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const { sendVerificationEmail, sendPasswordResetEmail } = require("../utils/email");

// Create a signed token that proves who the user is on later requests.
function makeToken(userId) {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

// The user shape the client receives. Keeping this in one place means every
// endpoint reports verification status identically.
function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
  };
}

// Emailed links carry a random token; the database stores only its hash. One
// helper serves both verification and password reset.
function createToken() {
  const raw = crypto.randomBytes(32).toString("hex");
  const hashed = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hashed };
}

function verificationLink(rawToken) {
  return `${env.clientUrl}/verify-email?token=${rawToken}`;
}

// Starts (or restarts) verification for a user and sends the email.
async function issueVerification(user) {
  const { raw, hashed } = createToken();
  user.verificationToken = hashed;
  user.verificationTokenExpires = new Date(Date.now() + env.verifyTokenTtlMs);
  await user.save();

  return sendVerificationEmail(user.email, verificationLink(raw));
}

// The same token pattern for password resets: a random value emailed as a link,
// with only its hash stored. Shorter life, since it can change a password.
function resetLink(rawToken) {
  return `${env.clientUrl}/reset-password?token=${rawToken}`;
}

async function issuePasswordReset(user) {
  const { raw, hashed } = createToken();
  user.resetToken = hashed;
  user.resetTokenExpires = new Date(Date.now() + env.resetTokenTtlMs);
  await user.save();

  return sendPasswordResetEmail(user.email, resetLink(raw));
}

// POST /api/auth/register
exports.register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }

  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });

  if (existingUser && existingUser.emailVerified) {
    return res.status(409).json({ message: "That email is already registered" });
  }

  // Never store the raw password — only the bcrypt hash.
  const passwordHash = await bcrypt.hash(password, 10);

  let user = existingUser;
  if (user) {
    // An unverified account is treated as a retry, not a duplicate: update it in
    // place so someone who mistyped their password is not permanently stuck.
    user.name = name;
    user.password = passwordHash;
    await user.save();
  } else {
    user = await User.create({ name, email, password: passwordHash });
  }

  const delivery = await issueVerification(user);

  res.status(201).json({
    // No token on purpose: the account is not usable until the email is confirmed.
    email: user.email,
    emailDelivered: delivery.delivered,
    message: "Check your email to verify your account",
  });
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const passwordMatches = await bcrypt.compare(password, user.password);
  if (!passwordMatches) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  // Signing in is allowed before verification so the app can show a banner and a
  // resend button. The client keeps unverified users out of the data screens.
  res.json({
    token: makeToken(user._id),
    user: publicUser(user),
  });
};

// GET /api/auth/me
exports.getCurrentUser = async (req, res) => {
  const user = await User.findById(req.userId).select("name email emailVerified");
  res.json({ user: user ? publicUser(user) : null });
};

// POST /api/auth/verify-email  { token }
exports.verifyEmail = async (req, res) => {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ message: "Verification token is required" });
  }

  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({ verificationToken: hashed });

  // Expired and invalid tokens get separate messages: one is worth retrying.
  if (!user || !user.verificationTokenExpires || user.verificationTokenExpires < new Date()) {
    return res
      .status(400)
      .json({ message: "This verification link is invalid or has expired" });
  }

  user.emailVerified = true;
  user.verificationToken = null;
  user.verificationTokenExpires = null;
  await user.save();

  res.json({ message: "Email verified", user: publicUser(user) });
};

// POST /api/auth/resend-verification  { email }
exports.resendVerification = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  // Always answer the same way. Reporting "no such account" would let anyone
  // probe which email addresses are registered.
  if (!user || user.emailVerified) {
    return res.json({ message: "If that account needs verification, we sent a new link" });
  }

  await issueVerification(user);
  res.json({ message: "If that account needs verification, we sent a new link" });
};

// POST /api/auth/forgot-password  { email }
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  // Same answer whether or not the account exists, so this cannot be used to
  // discover which addresses are registered.
  const generic = { message: "If that email is registered, we sent a reset link" };
  if (!user) {
    return res.json(generic);
  }

  await issuePasswordReset(user);
  res.json(generic);
};

// POST /api/auth/reset-password  { token, password }
exports.resetPassword = async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({ message: "Token and new password are required" });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }

  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({ resetToken: hashed });

  // One message for a missing, used or expired token: they are all "ask again".
  if (!user || !user.resetTokenExpires || user.resetTokenExpires < new Date()) {
    return res
      .status(400)
      .json({ message: "This reset link is invalid or has expired" });
  }

  user.password = await bcrypt.hash(password, 10);
  // Burn the token so the same link cannot be replayed.
  user.resetToken = null;
  user.resetTokenExpires = null;
  await user.save();

  res.json({ message: "Password updated" });
};
