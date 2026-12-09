const express = require("express");
const budgetController = require("../controllers/budgetController");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/", asyncHandler(budgetController.listBudgets));
router.post("/", asyncHandler(budgetController.createBudget));
router.put("/:id", asyncHandler(budgetController.updateBudget));
router.delete("/:id", asyncHandler(budgetController.deleteBudget));

module.exports = router;