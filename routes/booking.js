
const express = require("express");

// Create a separate router for booking-related routes.
const router = express.Router();

// Import wrapAsync to forward asynchronous errors
// to the centralized error-handling middleware.
const wrapAsync = require("../utils/wrapAsync.js");

// Import authentication middleware.
const { isLoggedIn } = require("../middleware.js");

// Import booking controller.
const bookingController = require("../controllers/bookings.js");

// GET /bookings
// Displays all bookings belonging to the logged-in user.

router.get(
  "/",
  isLoggedIn,
  wrapAsync(bookingController.myBookings)
);

// ============================================================
// CREATE BOOKING ROUTE
// ============================================================

// POST /bookings/:listingId
//
// This route:
// 1. Checks whether the user is logged in.
// 2. Calls the createBooking controller.
// 3. Saves the booking in MongoDB.

router.post(
  "/:listingId",
  isLoggedIn,
  wrapAsync(bookingController.createBooking)
);

// ============================================================
// CANCEL BOOKING ROUTE
// ============================================================

// DELETE /bookings/:bookingId
//
// 1. Checks whether the user is logged in.
// 2. Calls the cancelBooking controller.
// 3. Updates the booking status to Cancelled.

router.delete(
  "/:bookingId",
  isLoggedIn,
  wrapAsync(bookingController.cancelBooking)
);
// Host confirms a reservation.
router.post(
  "/:bookingId/confirm",
  isLoggedIn,
  wrapAsync(bookingController.confirmBooking)
);

// Host rejects a reservation.
router.post(
  "/:bookingId/reject",
  isLoggedIn,
  wrapAsync(bookingController.rejectBooking)
);
// Export the router so app.js can use it.
module.exports = router;
