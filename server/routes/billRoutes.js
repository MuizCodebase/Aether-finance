const express = require("express");
const billController = require("../controllers/billController");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/", asyncHandler(billController.listBills));
router.post("/", asyncHandler(billController.createBill));
router.put("/:id", asyncHandler(billController.updateBill));
router.delete("/:id", asyncHandler(billController.deleteBill));

module.exports = router;