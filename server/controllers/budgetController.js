const mongoose = require("mongoose");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");

// Spending per category for one month, shaped as { Groceries: 420, ... }.
// Only expenses count: income has no ceiling to compare against.
async function spendingByCategory(userId, month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(year, monthNumber - 1, 1);
  const end = new Date(year, monthNumber, 1);

  const rows = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        type: "expense",
        date: { $gte: start, $lt: end },
      },
    },
    { $group: { _id: "$category", total: { $sum: "$amount" } } },
  ]);

  return rows.reduce((result, row) => {
    result[row._id] = row.total;
    return result;
  }, {});
}

// GET /api/budgets?month=YYYY-MM
// Returns each budget with what has actually been spent against it this month.
exports.listBudgets = async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);

  const [budgets, spent] = await Promise.all([
    Budget.find({ user: req.userId }).sort({ category: 1 }).lean(),
    spendingByCategory(req.userId, month),
  ]);

  res.json(
    budgets.map((budget) => {
      const used = spent[budget.category] || 0;
      return {
        _id: budget._id,
        category: budget.category,
        limit: budget.limit,
        spent: used,
        remaining: budget.limit - used,
        // Clamped at 100 so a wildly over-budget bar still renders sensibly,
        // while `over` tells the UI to use the loss colour.
        percent: budget.limit > 0 ? Math.min((used / budget.limit) * 100, 100) : 0,
        over: used > budget.limit,
      };
    })
  );
};

// POST /api/budgets
exports.createBudget = async (req, res) => {
  const { category, limit } = req.body;

  if (!category || limit === undefined) {
    return res.status(400).json({ message: "Category and limit are required" });
  }

  const existing = await Budget.findOne({ user: req.userId, category });
  if (existing) {
    return res
      .status(409)
      .json({ message: `A budget for ${category} already exists` });
  }

  const budget = await Budget.create({ user: req.userId, category, limit });
  res.status(201).json(budget);
};

// PUT /api/budgets/:id
exports.updateBudget = async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { limit: req.body.limit },
    { new: true, runValidators: true }
  );

  if (!budget) {
    return res.status(404).json({ message: "Budget not found" });
  }

  res.json(budget);
};

// DELETE /api/budgets/:id
exports.deleteBudget = async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    user: req.userId,
  });

  if (!budget) {
    return res.status(404).json({ message: "Budget not found" });
  }

  res.json({ message: "Budget deleted" });
};

// Reused by the dashboard so the overview and the budgets endpoint always agree.
exports.spendingByCategory = spendingByCategory;