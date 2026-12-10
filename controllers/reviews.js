const Listing = require("../models/listing");
const Review = require("../models/review");

// ============================================================
// 1. CREATE REVIEW
// ============================================================

// FLOW:
// 1. Get Listing ID.
// 2. Find the listing.
// 3. Create a Review document.
// 4. Assign the logged-in user as author.
// 5. Add Review ID to listing.reviews.
// 6. Save Review and Listing.
// 7. Display success message and redirect.

module.exports.createReview = async (req, res) => {
  // req.params.id contains the listing ID from the URL.
  // Example: /listings/12345/reviews
  let listing = await Listing.findById(req.params.id);

  // Check whether the requested listing exists.
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Create a new Review document using the submitted form data.
  // req.body.review contains fields such as rating and comment.
  // The document is currently in memory, not yet saved in MongoDB.
  let newReview = new Review(req.body.review);

  // Assign the currently logged-in user's ID as the review author.
  // req.user is provided by Passport after successful authentication.
  newReview.author = req.user._id;

  // Add the new Review document to the listing's reviews array.
  // Mongoose stores its ObjectId reference in this array.
  listing.reviews.push(newReview);

  // Save the actual Review document in the reviews collection.
  await newReview.save();

  // Save the updated listing containing the new review's ID.
  await listing.save();

  // Store a temporary success message in the session.
  req.flash("success", "New Review Created!");

  // Redirect to the listing details page.
  res.redirect(`/listings/${listing._id}`);
};

// ============================================================
// 2. DELETE REVIEW
// ============================================================

// FLOW:
// 1. Extract Listing ID and Review ID.
// 2. Find the listing.
// 3. Find the review.
// 4. Remove the review ID from listing.reviews.
// 5. Delete the actual Review document.
// 6. Display success message and redirect.

module.exports.destroyReview = async (req, res) => {
  // Extract both dynamic parameters from the URL.
  // id       = Listing ID
  // reviewId = Review ID
  let { id, reviewId } = req.params;

  // Find the listing using its MongoDB ObjectId.
  const listing = await Listing.findById(id);

  // Check whether the listing exists.
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Find the actual Review document in the reviews collection.
  const review = await Review.findById(reviewId);

  // Check whether the review exists.
  if (!review) {
    req.flash("error", "Review not found!");
    return res.redirect(`/listings/${id}`);
  }

  // $pull is a MongoDB update operator.
  // It removes matching values from an array.
  // Here, it removes reviewId from the listing's reviews array.
  await Listing.findByIdAndUpdate(id, {
    $pull: { reviews: reviewId },
  });

  // Delete the actual Review document from the reviews collection.
  await Review.findByIdAndDelete(reviewId);

  req.flash("success", "Review Deleted!");

  // Redirect to the listing details page.
  res.redirect(`/listings/${id}`);
};
