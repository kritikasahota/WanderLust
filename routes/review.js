// ============================================================
// 1. IMPORTING REQUIRED PACKAGES, MODELS AND MIDDLEWARE
// ============================================================

// Express is used to create routes and handle HTTP requests.
const express = require("express");

// Creating an Express router.
// mergeParams: true allows this router to access parameters
// from its parent router, such as the listing ID (:id).
// Without mergeParams, req.params.id would not be available here.
const router = express.Router({ mergeParams: true });

// Custom utility to handle errors in asynchronous routes.
// It catches errors from async functions and forwards them to the centralized error-handling middleware.
const wrapAsync = require("../utils/wrapAsync.js");

// Importing Review model.
// Used to create, find and delete review documents in MongoDB.
const Review = require("../models/review.js");

// Importing Listing model.
// Used to find a listing and manage its associated reviews.
const Listing = require("../models/listing.js");

// Importing required middleware from middleware.js.
// validateReview: Validates review data using Joi.
// isLoggedIn: Checks whether the user is authenticated.
// isReviewAuthor: Checks whether the logged-in user wrote the review.
const { validateReview, isLoggedIn, isReviewAuthor } = require("../middleware.js");


// ============================================================
// 1. CREATE REVIEW ROUTE
// ============================================================

// POST ROUTE: Adds a new review to a particular listing.
// FLOW:
// 1. User opens a listing's show page.
// 2. User fills out the review form.
// 3. Form sends a POST request to /listings/:id/reviews.
// 4. isLoggedIn checks whether the user is logged in.
// 5. validateReview checks submitted review data using Joi.
// 6. wrapAsync handles asynchronous errors.
// 7. Listing.findById() finds the parent listing.
// 8. A new Review document is created.
// 9. The logged-in user's ID is assigned as the review author.
// 10. The new review reference is pushed into listing.reviews.
// 11. The Review document is saved in MongoDB.
// 12. The updated Listing document is saved.
// 13. A success flash message is created.
// 14. User is redirected to the listing's show page.

router.post(
  "/",

  // First middleware: Checks whether the user is logged in.
  isLoggedIn,

  // Second middleware: Validates submitted review data using Joi.
  // If validation fails, an error is forwarded to error handling.
  validateReview,

  // wrapAsync catches errors from the asynchronous route handler.
  wrapAsync(async (req, res) => {

    // Finding the parent listing using its ID from the URL.
    // req.params.id contains the listing ID because
    // mergeParams: true is enabled in this router.
    // Example:
    // URL: /listings/12345/reviews
    // req.params.id = 12345
    let listing = await Listing.findById(req.params.id);

    // Creating a new Review document using the submitted form data.
    // req.body.review contains the rating and comment.
    // Example:
    // req.body = {
    //   review: {
    //     rating: 5,
    //     comment: "Amazing place!"
    //   }
    // }
    let newReview = new Review(req.body.review);

    // Assigning the logged-in user's MongoDB ID as the review author.
    // req.user is provided by Passport after successful authentication.
    newReview.author = req.user._id;

    // Adding the new review's reference to the reviews array of the parent listing.
    // The Listing schema contains a reviews field that stores Review ObjectIds.
    // At this point, we are adding the reference to the array.
    // We still need to save the Review document separately.
    listing.reviews.push(newReview);

    // Saving the actual review document in the Reviews collection.
    // This creates the review document in MongoDB.
    await newReview.save();

    // Saving the updated listing containing the new review reference.
    // This updates the reviews array in the Listings collection.
    await listing.save();

    // Storing a success message in the session using connect-flash.
    // It will be displayed after the redirect.
    req.flash("success", "New Review Created!");

    // Redirecting the user to the listing's show page.
    res.redirect(`/listings/${listing._id}`);
  }),
);


// ============================================================
// 4. DELETE REVIEW ROUTE
// ============================================================

// DELETE ROUTE: Removes a review from a particular listing.
// FLOW:
// 1. User clicks the Delete Review button.
// 2. Form sends a DELETE request.
// 3. methodOverride converts the form request into DELETE.
// 4. isLoggedIn checks whether the user is authenticated.
// 5. isReviewAuthor checks whether the user wrote the review.
// 6. req.params extracts both listing ID and review ID.
// 7. $pull removes the review reference from listing.reviews.
// 8. findByIdAndDelete() deletes the actual review document.
// 9. A success flash message is created.
// 10. User is redirected to the listing's show page.

router.delete(
  "/:reviewId",
  isLoggedIn,
  // Checks whether the logged-in user is the author of this review.
  // Only the review author should be allowed to delete it.
  isReviewAuthor,

  wrapAsync(async (req, res) => {
    let { id, reviewId } = req.params;

    // $pull is a MongoDB update operator.
    // It removes the specified reviewId from the reviews array of the parent listing.
    // Example:
    // Before: reviews = [review1, review2, review3]
    // After:  reviews = [review1, review3]
    // Here, review2 is removed from the array.
    await Listing.findByIdAndUpdate(id, {
      $pull: { reviews: reviewId },
    });

    // Deleting the actual review document from the Reviews collection.
    // This removes the review permanently from MongoDB.
    // Important:
    // Removing a review reference from the listing array and deleting the actual review document are two separate operations.
    await Review.findByIdAndDelete(reviewId);

    req.flash("success", "Review Deleted!");
    res.redirect(`/listings/${id}`);
  }),
);

module.exports = router;
