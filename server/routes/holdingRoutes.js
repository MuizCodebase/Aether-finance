const express = require("express");
const holdingController = require("../controllers/holdingController");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(requireAuth);

// The coin list is used before a holding exists, so keep it above "/:id" style routes.
router.get("/coins", asyncHandler(holdingController.listCoins));
router.get("/", asyncHandler(holdingController.listHoldings));
router.post("/", asyncHandler(holdingController.createHolding));
router.put("/:id", asyncHandler(holdingController.updateHolding));
router.delete("/:id", asyncHandler(holdingController.deleteHolding));

module.exports = router;
