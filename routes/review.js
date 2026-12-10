const express = require("express");

// Creating a router for review-related routes.
// mergeParams: true allows this router to access parameters from its parent router.
// Parent route: /listings/:id/reviews
// Therefore, we can access the listing ID using req.params.id.
const router = express.Router({ mergeParams: true });

// Importing wrapAsync to handle errors from async controllers.
const wrapAsync = require("../utils/wrapAsync.js");

// Importing middleware functions.
const {
  validateReview,
  isLoggedIn,
  isReviewAuthor,
} = require("../middleware.js");

// Importing review controller functions.
// Controllers contain the actual database operations and logic.
const reviewController = require("../controllers/reviews.js");

// ============================================================
// 1. POST ROUTE - CREATE REVIEW
// ============================================================

// Full URL: POST /listings/:id/reviews
// Middleware execution order:
// 1. isLoggedIn      -> Checks whether the user is logged in.
// 2. validateReview  -> Validates review form data using Joi.
// 3. wrapAsync       -> Handles asynchronous errors.
// 4. createReview    -> Creates and saves the review.

router.post(
  "/",
  isLoggedIn,
  validateReview,
  wrapAsync(reviewController.createReview),
);

// ============================================================
// 2. DELETE ROUTE - DELETE REVIEW
// ============================================================

// Full URL: DELETE /listings/:id/reviews/:reviewId
// Middleware execution order:
// 1. isLoggedIn     -> Checks whether the user is logged in.
// 2. isReviewAuthor -> Checks whether the user wrote the review.
// 3. wrapAsync      -> Handles asynchronous errors.
// 4. destroyReview  -> Deletes the review.

router.delete(
  "/:reviewId",
  isLoggedIn,
  isReviewAuthor,
  wrapAsync(reviewController.destroyReview),
);


module.exports = router;
