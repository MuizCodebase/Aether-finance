const express = require("express");
const authController = require("../controllers/authController");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.post("/register", asyncHandler(authController.register));
router.post("/login", asyncHandler(authController.login));
router.get("/me", requireAuth, asyncHandler(authController.getCurrentUser));

// Email verification. Both are public: the user has no session yet when they
// click the link, and a resend link is how someone recovers a lost email.
router.post("/verify-email", asyncHandler(authController.verifyEmail));
router.post("/resend-verification", asyncHandler(authController.resendVerification));

// Password reset. Public too: someone who forgot their password is signed out
// by definition, so neither can require a token.
router.post("/forgot-password", asyncHandler(authController.forgotPassword));
router.post("/reset-password", asyncHandler(authController.resetPassword));

module.exports = router;
