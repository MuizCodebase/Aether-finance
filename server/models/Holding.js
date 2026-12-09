const mongoose = require("mongoose");

// A crypto holding. We store the CoinGecko id (like "bitcoin") so prices are easy to fetch.
const holdingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    coinId: { type: String, required: true }, // e.g. "bitcoin"
    symbol: { type: String, required: true, uppercase: true }, // e.g. "BTC"
    name: { type: String, required: true }, // e.g. "Bitcoin"
    amount: { type: Number, required: true, min: 0 },
    buyPrice: { type: Number, default: null }, // optional: price paid per coin (USD)
  },
  { timestamps: true }
);

module.exports = mongoose.model("Holding", holdingSchema);
