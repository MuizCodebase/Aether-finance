const mongoose = require("mongoose");

// A recurring monthly charge: rent, a phone bill, a subscription. Storing the
// day of the month (not a fixed date) lets the same record describe every month,
// and lets the dashboard work out what is due next without a cron job.
const billSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, default: "Bills", trim: true },
    dueDay: { type: Number, required: true, min: 1, max: 31 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bill", billSchema);