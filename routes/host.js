const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");

// Import host dashboard controller.
// It contains the logic for fetching host listings, bookings and dashboard statistics.
const hostController = require("../controllers/host.js");

// ============================================================
// 1. HOST DASHBOARD ROUTE
// ============================================================

// GET /host/dashboard
// Purpose: Displays the Property Management dashboard for the logged-in host.
// Flow:
// 1. Host opens the dashboard link.
// 2. Express matches the GET /dashboard route.
// 3. isLoggedIn checks whether the user is authenticated.
// 4. wrapAsync handles asynchronous errors.
// 5. hostController.dashboard fetches the host's properties, bookings and dashboard statistics.
// 6. The controller renders the host dashboard EJS page.

router.get("/dashboard", isLoggedIn, wrapAsync(hostController.dashboard));

// ============================================================
// 2. EXPORT ROUTER
// ============================================================

module.exports = router;
