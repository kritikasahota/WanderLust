const express = require("express");

// Create a separate Express router for booking-related routes.
// This helps organize booking functionality separately instead of defining every route inside app.js.
const router = express.Router();

// Import wrapAsync to handle errors from asynchronous controllers.
// It forwards rejected promises to Express error-handling middleware.
const wrapAsync = require("../utils/wrapAsync.js");

// Import authentication middleware.
// isLoggedIn checks whether the user is authenticated.
// Only logged-in users can access these booking routes.
const { isLoggedIn } = require("../middleware.js");

// Import booking controller.
// Controllers contain the actual logic for booking operations.
const bookingController = require("../controllers/bookings.js");

// ============================================================
// 1. VIEW MY BOOKINGS ROUTE
// ============================================================

// GET /bookings
// Purpose:
// Displays all bookings belonging to the logged-in user.
// Flow:
// 1. User sends a GET request to /bookings.
// 2. isLoggedIn checks whether the user is authenticated.
// 3. wrapAsync handles asynchronous errors.
// 4. myBookings controller fetches the user's bookings.
// 5. The controller renders the My Bookings page.

router.get(
  "/",
  isLoggedIn,
  wrapAsync(bookingController.myBookings)
);

// ============================================================
// 2. CREATE BOOKING ROUTE
// ============================================================

// POST /bookings/:listingId
// :listingId is a dynamic route parameter.
// It contains the ID of the property being booked.
// Purpose: Allows a logged-in user to book a property.
// Flow:
// 1. User submits the booking form.
// 2. isLoggedIn checks authentication.
// 3. wrapAsync handles asynchronous errors.
// 4. createBooking controller validates booking details, calculates the total price and saves the booking in MongoDB.

router.post(
  "/:listingId",
  isLoggedIn,
  wrapAsync(bookingController.createBooking)
);

// ============================================================
// 3. CANCEL BOOKING ROUTE
// ============================================================

// DELETE /bookings/:bookingId
// :bookingId represents the ID of the booking to cancel.
// Purpose: Allows a user to cancel their booking.
// Flow:
// 1. User sends a DELETE request.
// 2. isLoggedIn checks authentication.
// 3. wrapAsync handles asynchronous errors.
// 4. cancelBooking controller finds the booking, checks its ownership and updates its status to Cancelled.

// Note:
// The booking document is not physically deleted. Its status is changed to "Cancelled".

router.delete(
  "/:bookingId",
  isLoggedIn,
  wrapAsync(bookingController.cancelBooking)
);

// ============================================================
// 4. CONFIRM BOOKING ROUTE (HOST)
// ============================================================

// POST /bookings/:bookingId/confirm
// Purpose:
// Allows the property owner (host) to confirm a booking request.
// Flow:
// 1. Host submits a confirmation request.
// 2. isLoggedIn checks authentication.
// 3. wrapAsync handles asynchronous errors.
// 4. confirmBooking controller checks whether the logged-in user owns the property and whether the booking can be confirmed.
// 5. Booking status is updated to "Confirmed".

router.post(
  "/:bookingId/confirm",
  isLoggedIn,
  wrapAsync(bookingController.confirmBooking)
);

// ============================================================
// 5. REJECT BOOKING ROUTE (HOST)
// ============================================================

// POST /bookings/:bookingId/reject
// Purpose: Allows the property owner (host) to reject a booking request.
// Flow:
// 1. Host submits a rejection request.
// 2. isLoggedIn checks authentication.
// 3. wrapAsync handles asynchronous errors.
// 4. rejectBooking controller checks ownership and booking status before updating it to "Rejected".

router.post(
  "/:bookingId/reject",
  isLoggedIn,
  wrapAsync(bookingController.rejectBooking)
);

// ============================================================
// 6. EXPORT ROUTER
// ============================================================

module.exports = router;
