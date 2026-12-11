const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // already hashed before saving

    emailVerified: { type: Boolean, default: false },

    // We store only a hash of the verification token. If the database ever
    // leaked, the stored values could not be turned back into working links.
    verificationToken: { type: String, default: null },
    verificationTokenExpires: { type: Date, default: null },

    // Same idea for a password reset: only the hash is stored, and it expires.
    resetToken: { type: String, default: null },
    resetTokenExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
