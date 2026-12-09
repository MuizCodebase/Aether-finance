const Bill = require("../models/Bill");

// The next date a bill is due, counting from today. A due day of 31 in a short
// month clamps to that month's last day rather than spilling into the next one.
function nextDueDate(dueDay) {
  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const clamped = new Date(today.getFullYear(), today.getMonth(), Math.min(dueDay, lastDay));

  if (clamped >= new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
    return clamped;
  }

  const nextMonthLastDay = new Date(today.getFullYear(), today.getMonth() + 2, 0).getDate();
  return new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    Math.min(dueDay, nextMonthLastDay)
  );
}

function daysUntil(date) {
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((startOfDate - startOfToday) / 86400000);
}

// GET /api/bills
exports.listBills = async (req, res) => {
  const bills = await Bill.find({ user: req.userId }).sort({ dueDay: 1 }).lean();

  res.json(
    bills.map((bill) => {
      const due = nextDueDate(bill.dueDay);
      return {
        _id: bill._id,
        name: bill.name,
        amount: bill.amount,
        category: bill.category,
        dueDay: bill.dueDay,
        active: bill.active,
        nextDue: due,
        daysUntil: daysUntil(due),
      };
    })
  );
};

// POST /api/bills
exports.createBill = async (req, res) => {
  const { name, amount, category, dueDay } = req.body;

  if (!name || amount === undefined || !dueDay) {
    return res.status(400).json({ message: "Name, amount and due day are required" });
  }

  const bill = await Bill.create({
    user: req.userId,
    name,
    amount,
    category: category || "Bills",
    dueDay,
  });

  res.status(201).json(bill);
};

// PUT /api/bills/:id
exports.updateBill = async (req, res) => {
  const bill = await Bill.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    req.body,
    { new: true, runValidators: true }
  );

  if (!bill) {
    return res.status(404).json({ message: "Bill not found" });
  }

  res.json(bill);
};

// DELETE /api/bills/:id
exports.deleteBill = async (req, res) => {
  const bill = await Bill.findOneAndDelete({ _id: req.params.id, user: req.userId });

  if (!bill) {
    return res.status(404).json({ message: "Bill not found" });
  }

  res.json({ message: "Bill deleted" });
};

exports.nextDueDate = nextDueDate;