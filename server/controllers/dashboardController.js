const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const Holding = require("../models/Holding");
const Budget = require("../models/Budget");
const Bill = require("../models/Bill");
const { fetchPrices } = require("../utils/cryptoPrices");
const { spendingByCategory } = require("./budgetController");
const { nextDueDate } = require("./billController");

// GET /api/dashboard — one call that powers the whole home screen.
exports.getDashboard = async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.userId);

  // This month's flow and the six-month trend need the same boundaries.
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  // Every read below is independent, so they go out together. Atlas round trips
  // are the slow part of a request; a sequential chain of them was what made the
  // home screen take several seconds. Prices are chained to the holdings read so
  // the external call overlaps the database work too.
  const [totals, monthTotals, holdingData, recentTransactions, trendRows, budgets, bills] =
    await Promise.all([
      Transaction.aggregate([
        { $match: { user: userId } },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Transaction.aggregate([
        { $match: { user: userId, date: { $gte: startOfMonth } } },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Holding.find({ user: userId }).lean().then(async (holdings) => ({
        holdings,
        prices: await fetchPrices(holdings.map((holding) => holding.coinId)),
      })),
      Transaction.find({ user: userId }).sort({ date: -1 }).limit(5).lean(),
      Transaction.aggregate([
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
      ]),
      budgetsForMonth(req.userId),
      upcomingBills(req.userId),
    ]);

  const { holdings, prices } = holdingData;

  const income = totals.find((row) => row._id === "income")?.total || 0;
  const expenses = totals.find((row) => row._id === "expense")?.total || 0;

  // Cash balance is simply everything we earned minus everything we spent.
  const cashBalance = income - expenses;

  const monthlyIncome = monthTotals.find((row) => row._id === "income")?.total || 0;
  const monthlyExpenses = monthTotals.find((row) => row._id === "expense")?.total || 0;

  // Crypto value uses live prices so net worth reflects the real market, not the buy price.
  const cryptoValue = holdings.reduce((total, holding) => {
    const currentPrice = prices[holding.coinId]?.usd || 0;
    return total + currentPrice * holding.amount;
  }, 0);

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
    // Budget progress and the next few bills answer "am I okay right now?",
    // which totals alone cannot. Both reuse the same logic as their own pages.
    budgets,
    upcomingBills: bills,
    holdings: holdings.map((holding) => ({
      symbol: holding.symbol,
      name: holding.name,
      amount: holding.amount,
      currentPrice: prices[holding.coinId]?.usd || 0,
      currentValue: (prices[holding.coinId]?.usd || 0) * holding.amount,
    })),
  });
};

// The three most urgent active bills, so the overview can show what is coming
// without duplicating the full bills endpoint.
async function upcomingBills(userId) {
  const bills = await Bill.find({ user: userId, active: true }).lean();
  return bills
    .map((bill) => {
      const due = nextDueDate(bill.dueDay);
      return {
        _id: bill._id,
        name: bill.name,
        amount: bill.amount,
        nextDue: due,
        daysUntil: Math.round(
          (new Date(due.getFullYear(), due.getMonth(), due.getDate()) -
            new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) /
            86400000
        ),
      };
    })
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 3);
}

// Kept local to the dashboard on purpose: the budgets page owns its own response
// shape, and this only needs the compact version for the overview.
async function budgetsForMonth(userId) {
  const [budgets, spent] = await Promise.all([
    Budget.find({ user: userId }).sort({ category: 1 }).lean(),
    spendingByCategory(userId, new Date().toISOString().slice(0, 7)),
  ]);
  if (!budgets.length) return [];

  return budgets.map((budget) => {
    const used = spent[budget.category] || 0;
    return {
      _id: budget._id,
      category: budget.category,
      limit: budget.limit,
      spent: used,
      percent: budget.limit > 0 ? Math.min((used / budget.limit) * 100, 100) : 0,
      over: used > budget.limit,
    };
  });
}
