const express = require("express");
const goalController = require("../controllers/goalController");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/", asyncHandler(goalController.listGoals));
router.post("/", asyncHandler(goalController.createGoal));
router.put("/:id", asyncHandler(goalController.updateGoal));
router.delete("/:id", asyncHandler(goalController.deleteGoal));

module.exports = router;