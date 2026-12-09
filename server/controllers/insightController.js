const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");

// Both months are "YYYY-MM"; returns the first instant of each.
function monthRange(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return {
    start: new Date(year, monthNumber - 1, 1),
    end: new Date(year, monthNumber, 1),
  };
}

function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// Totals per category for one month, as a plain array for the client to render.
async function categoryTotals(userId, month) {
  const { start, end } = monthRange(month);

  const rows = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        type: "expense",
        date: { $gte: start, $lt: end },
      },
    },
    { $group: { _id: "$category", total: { $sum: "$amount" } } },
    { $sort: { total: -1 } },
  ]);

  const sum = rows.reduce((total, row) => total + row.total, 0);

  return {
    total: sum,
    categories: rows.map((row) => ({
      category: row._id,
      total: row.total,
      share: sum > 0 ? (row.total / sum) * 100 : 0,
    })),
  };
}

// GET /api/insights?month=YYYY-MM
// This month's breakdown, plus how each category moved against last month, plus
// the change in total spending. The deltas are what make the page useful: a
// number alone says nothing about whether it is normal for this person.
exports.getInsights = async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const previousMonth = shiftMonth(month, -1);

  const [current, previous] = await Promise.all([
    categoryTotals(req.userId, month),
    categoryTotals(req.userId, previousMonth),
  ]);

  const previousByName = previous.categories.reduce((result, item) => {
    result[item.category] = item.total;
    return result;
  }, {});

  const categories = current.categories.map((item) => {
    const before = previousByName[item.category] || 0;
    return {
      ...item,
      previousTotal: before,
      // Null rather than a percentage when there is no baseline: "+∞%" is noise.
      changePercent: before > 0 ? ((item.total - before) / before) * 100 : null,
    };
  });

  res.json({
    month,
    previousMonth,
    total: current.total,
    previousTotal: previous.total,
    totalChangePercent:
      previous.total > 0 ? ((current.total - previous.total) / previous.total) * 100 : null,
    categories,
  });
};

exports.categoryTotals = categoryTotals;
exports.shiftMonth = shiftMonth;