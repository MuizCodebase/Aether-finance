const Goal = require("../models/Goal");

// GET /api/goals
exports.listGoals = async (req, res) => {
  const goals = await Goal.find({ user: req.userId }).sort({ createdAt: 1 }).lean();

  res.json(
    goals.map((goal) => ({
      _id: goal._id,
      name: goal.name,
      target: goal.target,
      saved: goal.saved,
      targetDate: goal.targetDate,
      remaining: Math.max(goal.target - goal.saved, 0),
      percent: goal.target > 0 ? Math.min((goal.saved / goal.target) * 100, 100) : 0,
      complete: goal.saved >= goal.target,
    }))
  );
};

// POST /api/goals
exports.createGoal = async (req, res) => {
  const { name, target, saved, targetDate } = req.body;

  if (!name || !target) {
    return res.status(400).json({ message: "Name and target are required" });
  }

  const goal = await Goal.create({
    user: req.userId,
    name,
    target,
    saved: saved || 0,
    targetDate: targetDate || null,
  });

  res.status(201).json(goal);
};

// PUT /api/goals/:id  — used for renaming, retargeting, or adding to `saved`.
exports.updateGoal = async (req, res) => {
  const { name, target, saved, targetDate } = req.body;

  // Only copy the fields that were actually sent, so a partial update (say,
  // just adding to `saved`) does not wipe the others.
  const changes = {};
  if (name !== undefined) changes.name = name;
  if (target !== undefined) changes.target = target;
  if (saved !== undefined) changes.saved = saved;
  if (targetDate !== undefined) changes.targetDate = targetDate;

  const goal = await Goal.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    changes,
    { new: true, runValidators: true }
  );

  if (!goal) {
    return res.status(404).json({ message: "Goal not found" });
  }

  res.json(goal);
};

// DELETE /api/goals/:id
exports.deleteGoal = async (req, res) => {
  const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.userId });

  if (!goal) {
    return res.status(404).json({ message: "Goal not found" });
  }

  res.json({ message: "Goal deleted" });
};