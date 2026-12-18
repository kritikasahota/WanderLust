const express = require("express");

// mergeParams: true allows this router to access route parameters from its parent router.
// Parent route: /listings/:id/reviews
// The listing ID can therefore be accessed using req.params.id.
const router = express.Router({ mergeParams: true });

// Import the wrapAsync utility.
// It forwards errors from asynchronous route handlers to Express's centralized error-handling middleware.
const wrapAsync = require("../utils/wrapAsync.js");

// Import required middleware functions.
// validateReview  -> Validates review data using Joi.
// isLoggedIn      -> Checks whether the user is authenticated.
// isReviewAuthor  -> Checks whether the logged-in user is the author of the review.
const {
  validateReview,
  isLoggedIn,
  isReviewAuthor,
} = require("../middleware.js");

// Import review controller functions.
// Controllers contain the actual application logic and database operations for creating and deleting reviews.
const reviewController = require("../controllers/reviews.js");

// ============================================================
// 1. POST ROUTE - CREATE A NEW REVIEW
// ============================================================

// Full URL: POST /listings/:id/reviews
// This route is executed when a user submits a review for a particular property.
// Middleware execution order:
// 1. isLoggedIn
//    Checks whether the user is logged in.
//    If not, the user is redirected to the login page.
//
// 2. validateReview
//    Validates the submitted review data using Joi.
//    Prevents invalid review data from reaching the controller.
//
// 3. wrapAsync
//    Wraps the asynchronous controller function.
//    Forwards any rejected Promise or error to next().
//
// 4. createReview
//    Executes the controller function that creates
//    and saves the review in MongoDB.

router.post(
  "/",
  isLoggedIn,
  validateReview,
  wrapAsync(reviewController.createReview),
);

// ============================================================
// 2. DELETE ROUTE - DELETE AN EXISTING REVIEW
// ============================================================

// Full URL: DELETE /listings/:id/reviews/:reviewId
// This route is executed when a user deletes a review.
// Middleware execution order:
//
// 1. isLoggedIn
//    Ensures that the user is logged in.
//
// 2. isReviewAuthor
//    Checks whether the logged-in user is the author
//    of the review being deleted.
//    Prevents users from deleting other users' reviews.
//
// 3. wrapAsync
//    Handles errors from the asynchronous controller
//    and forwards them to Express error-handling middleware.
//
// 4. destroyReview
//    Executes the controller function that removes
//    the review from the database and its listing reference.

router.delete(
  "/:reviewId",
  isLoggedIn,
  isReviewAuthor,
  wrapAsync(reviewController.destroyReview),
);

module.exports = router;
