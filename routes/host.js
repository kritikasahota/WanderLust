
const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");

// Import host dashboard controller.
const hostController = require("../controllers/host.js");

// GET /host/dashboard
// Display the host dashboard.
router.get(
  "/dashboard",
  isLoggedIn,
  wrapAsync(hostController.dashboard)
);

module.exports = router;
