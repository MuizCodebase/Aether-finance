const mongoose = require("mongoose");

// A savings goal with a target and however much has been set aside so far.
// `saved` is a plain running total rather than a ledger of contributions: this
// is a progress bar, not a bank account, and the simpler shape is easier to read.
const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    target: { type: Number, required: true, min: 1 },
    saved: { type: Number, default: 0, min: 0 },
    targetDate: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Goal", goalSchema);