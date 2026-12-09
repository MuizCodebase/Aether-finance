const Transaction = require("../models/Transaction");

// GET /api/transactions  (optionally filter with ?month=YYYY-MM)
exports.listTransactions = async (req, res) => {
  const filter = { user: req.userId };

  // Filtering by month is a common need, so we support it directly in the query.
  if (req.query.month) {
    const [year, month] = req.query.month.split("-").map(Number);
    filter.date = {
      $gte: new Date(year, month - 1, 1),
      $lt: new Date(year, month, 1),
    };
  }

  const transactions = await Transaction.find(filter).sort({ date: -1 }).lean();
  res.json(transactions);
};

// POST /api/transactions
exports.createTransaction = async (req, res) => {
  const { type, amount, category, description, date } = req.body;

  if (!type || !amount || !category) {
    return res.status(400).json({ message: "Type, amount and category are required" });
  }

  const transaction = await Transaction.create({
    user: req.userId,
    type,
    amount,
    category,
    description,
    date: date || Date.now(),
  });

  res.status(201).json(transaction);
};

// PUT /api/transactions/:id
exports.updateTransaction = async (req, res) => {
  // findOneAndUpdate with the user id keeps one user from editing another's data.
  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    req.body,
    { new: true, runValidators: true }
  );

  if (!transaction) {
    return res.status(404).json({ message: "Transaction not found" });
  }

  res.json(transaction);
};

// DELETE /api/transactions/:id
exports.deleteTransaction = async (req, res) => {
  const transaction = await Transaction.findOneAndDelete({
    _id: req.params.id,
    user: req.userId,
  });

  if (!transaction) {
    return res.status(404).json({ message: "Transaction not found" });
  }

  res.json({ message: "Transaction deleted" });
};
