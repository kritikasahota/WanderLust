const Listing = require("../models/listing");
const Review = require("../models/review");

// ============================================================
// 1. CREATE REVIEW
// ============================================================

// This controller handles the creation of a new review for a particular property.
// FLOW:
// 1. Get Listing ID from URL.
// 2. Find the listing in MongoDB.
// 3. Create a new Review document using form data.
// 4. Assign the logged-in user as the review author.
// 5. Add the Review reference to listing.reviews.
// 6. Save the Review document.
// 7. Save the updated Listing document.
// 8. Display success message and redirect.

module.exports.createReview = async (req, res) => {
  // ==========================================
  // 1. FIND LISTING
  // ==========================================

  // req.params.id contains the listing ID from the URL.
  // Example: POST /listings/12345/reviews
  // findById() searches for the listing using its MongoDB ObjectId.

  let listing = await Listing.findById(req.params.id);

  // Check whether the requested listing exists.
  // If not, display an error message and redirect to listings.

  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // ==========================================
  // 2. CREATE REVIEW DOCUMENT
  // ==========================================

  // Create a new Review document using the data submitted through the review form.
  // req.body.review contains information such as:
  // - rating
  // - comment
  // At this stage, the document is created in memory.
  // It has not yet been saved in MongoDB.

  let newReview = new Review(req.body.review);

  // ==========================================
  // 3. ASSIGN REVIEW AUTHOR
  // ==========================================

  // Assign the currently logged-in user's ID as the author.
  // req.user is provided by Passport after successful login.
  // This establishes a relationship between the User and Review documents.

  newReview.author = req.user._id;

  // ==========================================
  // 4. ADD REVIEW TO LISTING
  // ==========================================

  // Add the new Review document to the listing's reviews array.
  // listing.reviews stores references (ObjectIds) to Review documents.
  // Mongoose automatically extracts the new review's ID.
  // This establishes a relationship between the Listing and Review collections.

  listing.reviews.push(newReview);

  // ==========================================
  // 5. SAVE REVIEW
  // ==========================================

  // Save the new Review document in the Reviews collection.
  // This stores the review's rating, comment and author ID permanently in MongoDB.

  await newReview.save();

  // ==========================================
  // 6. SAVE UPDATED LISTING
  // ==========================================

  // Save the updated Listing document.
  // This stores the new Review's ObjectId in the listing.reviews array.

  await listing.save();

  // ==========================================
  // 7. SUCCESS MESSAGE AND REDIRECT
  // ==========================================

  // Store a temporary success message in the session.
  // It will be displayed to the user after redirection.

  req.flash("success", "New Review Created!");

  // Redirect the user to the property details page.
  res.redirect(`/listings/${listing._id}`);
};

// ============================================================
// 2. DELETE REVIEW
// ============================================================

// This controller allows a review to be deleted.
// FLOW:
// 1. Extract Listing ID and Review ID from URL.
// 2. Find the listing in MongoDB.
// 3. Find the Review document.
// 4. Remove the Review ID from listing.reviews.
// 5. Delete the actual Review document.
// 6. Display success message and redirect.

module.exports.destroyReview = async (req, res) => {
  // ==========================================
  // 1. EXTRACT URL PARAMETERS
  // ==========================================

  // Extract both dynamic parameters from the URL.
  // id       = ID of the property.
  // reviewId = ID of the review being deleted.
  // Example:
  // DELETE /listings/12345/reviews/67890

  let { id, reviewId } = req.params;

  // ==========================================
  // 2. FIND LISTING
  // ==========================================

  // Find the listing using its MongoDB ObjectId.
  const listing = await Listing.findById(id);

  // Check whether the listing exists.
  // If it does not exist, display an error and redirect.

  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // ==========================================
  // 3. FIND REVIEW
  // ==========================================

  // Find the actual Review document in the Reviews collection.
  const review = await Review.findById(reviewId);

  // Check whether the requested review exists.
  // If not, display an error and return to the listing page.

  if (!review) {
    req.flash("error", "Review not found!");
    return res.redirect(`/listings/${id}`);
  }

  // ==========================================
  // 4. REMOVE REVIEW REFERENCE FROM LISTING
  // ==========================================

  // $pull is a MongoDB update operator.
  // It removes all matching values from an array.
  // Here:
  // reviews is the array containing Review ObjectIds.
  // reviewId is the ID that needs to be removed.
  // findByIdAndUpdate() finds the listing and updates it without requiring us to fetch and save the entire document.

  await Listing.findByIdAndUpdate(id, {
    $pull: { reviews: reviewId },
  });

  // ==========================================
  // 5. DELETE ACTUAL REVIEW DOCUMENT
  // ==========================================

  // Remove the actual Review document from MongoDB.
  // Removing the reference from listing.reviews alone does not delete the Review document itself.
  // Therefore, findByIdAndDelete() is used to delete the corresponding document from the Reviews collection.

  await Review.findByIdAndDelete(reviewId);

  // ==========================================
  // 6. SUCCESS MESSAGE AND REDIRECT
  // ==========================================

  // Display a temporary success message after deletion.
  req.flash("success", "Review Deleted!");

  // Redirect the user to the listing details page.
  res.redirect(`/listings/${id}`);
};
