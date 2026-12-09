const mongoose = require("mongoose");

// A monthly spending ceiling for one category. One per category per user, so the
// dashboard can compare a single number against this month's actual spending.
const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: String, required: true, trim: true },
    limit: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

// A user should never hold two budgets for the same category.
budgetSchema.index({ user: 1, category: 1 }, { unique: true });

module.exports = mongoose.model("Budget", budgetSchema);