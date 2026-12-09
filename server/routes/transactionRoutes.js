const express = require("express");
const transactionController = require("../controllers/transactionController");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

// Every transaction route requires a logged-in user.
router.use(requireAuth);

router.get("/", asyncHandler(transactionController.listTransactions));
router.post("/", asyncHandler(transactionController.createTransaction));
router.put("/:id", asyncHandler(transactionController.updateTransaction));
router.delete("/:id", asyncHandler(transactionController.deleteTransaction));

module.exports = router;
