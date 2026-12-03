const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const Holding = require("../models/Holding");
const { fetchPrices } = require("../utils/cryptoPrices");

// GET /api/dashboard — one call that powers the whole home screen.
exports.getDashboard = async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.userId);

  // Sum income and expenses separately so we can build the summary cards.
  const totals = await Transaction.aggregate([
    { $match: { user: userId } },
    { $group: { _id: "$type", total: { $sum: "$amount" } } },
  ]);

  const income = totals.find((row) => row._id === "income")?.total || 0;
  const expenses = totals.find((row) => row._id === "expense")?.total || 0;

  // Cash balance is simply everything we earned minus everything we spent.
  const cashBalance = income - expenses;

  // This month's flow: income and expenses since the 1st of the current month.
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const monthTotals = await Transaction.aggregate([
    { $match: { user: userId, date: { $gte: startOfMonth } } },
    { $group: { _id: "$type", total: { $sum: "$amount" } } },
  ]);

  const monthlyIncome = monthTotals.find((row) => row._id === "income")?.total || 0;
  const monthlyExpenses = monthTotals.find((row) => row._id === "expense")?.total || 0;

  // Crypto value uses live prices so net worth reflects the real market, not the buy price.
  const holdings = await Holding.find({ user: userId });
  const prices = await fetchPrices(holdings.map((holding) => holding.coinId));
  const cryptoValue = holdings.reduce((total, holding) => {
    const currentPrice = prices[holding.coinId]?.usd || 0;
    return total + currentPrice * holding.amount;
  }, 0);

  const recentTransactions = await Transaction.find({ user: userId })
    .sort({ date: -1 })
    .limit(5);

  // Six-month trend for the cash flow chart. Grouping by year+month keeps it simple.
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const trendRows = await Transaction.aggregate([
    { $match: { user: userId, date: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: {
          year: { $year: "$date" },
          month: { $month: "$date" },
          type: "$type",
        },
        total: { $sum: "$amount" },
      },
    },
  ]);

  // Build a row for each of the last 6 months, filling gaps with zeros.
  const monthlyTrend = [];
  for (let offset = 5; offset >= 0; offset--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - offset);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    const incomeRow = trendRows.find(
      (row) => row._id.year === year && row._id.month === month && row._id.type === "income"
    );
    const expenseRow = trendRows.find(
      (row) => row._id.year === year && row._id.month === month && row._id.type === "expense"
    );

    monthlyTrend.push({
      month: date.toLocaleString("en-US", { month: "short" }),
      income: incomeRow?.total || 0,
      expenses: expenseRow?.total || 0,
    });
  }

  res.json({
    cashBalance,
    cryptoValue,
    netWorth: cashBalance + cryptoValue,
    monthlyIncome,
    monthlyExpenses,
    monthlyCashFlow: monthlyIncome - monthlyExpenses,
    recentTransactions,
    monthlyTrend,
    holdings: holdings.map((holding) => ({
      symbol: holding.symbol,
      name: holding.name,
      amount: holding.amount,
      currentPrice: prices[holding.coinId]?.usd || 0,
      currentValue: (prices[holding.coinId]?.usd || 0) * holding.amount,
    })),
  });
};
