const Holding = require("../models/Holding");
const { fetchPrices, fetchCoinList } = require("../utils/cryptoPrices");

// GET /api/holdings  — returns holdings enriched with live value and profit/loss.
exports.listHoldings = async (req, res) => {
  const holdings = await Holding.find({ user: req.userId }).sort({ createdAt: -1 }).lean();
  const prices = await fetchPrices(holdings.map((holding) => holding.coinId));

  const enrichedHoldings = holdings.map((holding) => {
    const priceData = prices[holding.coinId];
    const currentPrice = priceData?.usd ?? 0;
    const currentValue = currentPrice * holding.amount;
    const costBasis = holding.buyPrice ? holding.buyPrice * holding.amount : null;
    const profitLoss = costBasis !== null ? currentValue - costBasis : null;

    return {
      _id: holding._id,
      coinId: holding.coinId,
      symbol: holding.symbol,
      name: holding.name,
      amount: holding.amount,
      buyPrice: holding.buyPrice,
      currentPrice,
      currentValue,
      change24h: priceData?.usd_24h_change ?? 0,
      profitLoss,
      profitLossPercent: costBasis ? (profitLoss / costBasis) * 100 : null,
    };
  });

  res.json(enrichedHoldings);
};

// POST /api/holdings
exports.createHolding = async (req, res) => {
  const { coinId, symbol, name, amount, buyPrice } = req.body;

  if (!coinId || !symbol || !name || !amount) {
    return res.status(400).json({ message: "Coin, symbol, name and amount are required" });
  }

  const holding = await Holding.create({
    user: req.userId,
    coinId,
    symbol,
    name,
    amount,
    buyPrice: buyPrice || null,
  });

  res.status(201).json(holding);
};

// PUT /api/holdings/:id
exports.updateHolding = async (req, res) => {
  const holding = await Holding.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    req.body,
    { new: true, runValidators: true }
  );

  if (!holding) {
    return res.status(404).json({ message: "Holding not found" });
  }

  res.json(holding);
};

// DELETE /api/holdings/:id
exports.deleteHolding = async (req, res) => {
  const holding = await Holding.findOneAndDelete({
    _id: req.params.id,
    user: req.userId,
  });

  if (!holding) {
    return res.status(404).json({ message: "Holding not found" });
  }

  res.json({ message: "Holding deleted" });
};

// GET /api/holdings/coins — a small list for the "add holding" dropdown.
exports.listCoins = async (req, res) => {
  const coins = await fetchCoinList();
  res.json(coins);
};
