const express = require("express");
const insightController = require("../controllers/insightController");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/", asyncHandler(insightController.getInsights));

module.exports = router;