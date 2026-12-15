// ============================================================
// 1. IMPORTING REQUIRED MODELS AND MODULES
// ============================================================

// Listing model: used to find listing documents in MongoDB.
// We use it to check who owns a particular listing.
const Listing = require("./models/listing.js");

// Review model: used to find review documents in MongoDB.
// We use it to check who wrote a particular review.
const Review = require("./models/review.js");

// Custom error class: creates errors with an HTTP status code
// and a message. These errors are handled by our error middleware.
const ExpressError = require("./utils/ExpressError.js");

// Importing Joi validation schemas.
// These schemas contain the rules for validating listing and review data.
const { reviewSchema } = require("./schema.js");
const { listingSchema } = require("./schema.js");

// ============================================================
// 2. AUTHENTICATION MIDDLEWARE
// ============================================================

// Checks whether the user is logged in.
// req.isAuthenticated() is provided by Passport.
// It returns true if the user is authenticated.

module.exports.isLoggedIn = (req, res, next) => {
  console.log("isLoggedIn middleware executed!");
  console.log("Requested URL:", req.originalUrl);

  if (!req.isAuthenticated()) {
    // Save the URL the user originally wanted to access.
    // Example: /listings/new
    // After successful login, we can redirect the user to this URL.
    req.session.redirectUrl = req.originalUrl;

    // Store an error message in the session.
    // This message can be displayed on the login page using flash messages.
    req.flash("error", "You must be logged in to create listing!");

    // Save the session before redirecting.
    // This helps ensure redirectUrl is stored before the login request begins.
    req.session.save((err) => {
      if (err) {
        return next(err);
      }
      res.redirect("/login");
    });

    // Stop execution so next middleware does not run.
    return;
  }
  // If the user is logged in, continue to the next middleware or route handler.
  next();
};

// ============================================================
// 3. SAVE REDIRECT URL MIDDLEWARE
// ============================================================

// Retrieves the original URL saved in the session.
// It makes that URL available to the login route through res.locals.

module.exports.saveRedirectUrl = (req, res, next) => {

  // Check whether the user originally requested another page.
  if (req.session.redirectUrl) {
    // Copy the saved URL from the session into res.locals.
    // res.locals is available to the current request's templates and route handlers.
    res.locals.redirectUrl = req.session.redirectUrl;
  }
  
  // Continue to the next middleware or route handler.
  next();
};

// ============================================================
// 4. CHECK LISTING OWNER MIDDLEWARE
// ============================================================

// Checks whether the logged-in user owns the listing they want to edit or delete.
// This prevents other users from modifying or deleting someone else's listing.
// async is used because we need to fetch the listing from MongoDB.

module.exports.isOwner = async (req, res, next) => {
  // Extract the listing ID from the URL parameters.
  let { id } = req.params;

  // Find the listing document using its MongoDB ID.
  let listing = await Listing.findById(id);

  // Check whether the listing exists.
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Compare the listing owner's ID with the logged-in user's ID.
  // listing.owner contains the listing owner's ID.
  // res.locals.currUser._id contains the currently logged-in user's ID.
  // equals() is a Mongoose method used to compare ObjectIds.
  if (!listing.owner.equals(res.locals.currUser._id)) {
    // If the IDs do not match, the user is not the owner.
    req.flash("error", "You are not the owner of this listing!");

    // Redirect the user to the listing page.
    // return prevents next() from executing.
    return res.redirect(`/listings/${id}`);
  }

  // If the user owns the listing, allow the request to continue.
  next();
};

// ============================================================
// 5. JOI VALIDATION MIDDLEWARE FOR LISTINGS
// ============================================================

// Validates listing form data using Joi.
// req.body contains the submitted form data.
// listingSchema contains the validation rules.
// This prevents invalid listing data from being saved in MongoDB.

module.exports.validateListing = (req, res, next) => {
  // Validate the submitted data against the listing Joi schema.
  // If validation fails, Joi returns an error object.
  // If validation succeeds, error is undefined.
  let { error } = listingSchema.validate({
  listing: req.body.listing,
});
  if (error) {
    // Collect all validation error messages into one string.
    // map() extracts each message.
    // join(",") combines them.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Create a custom HTTP 400 (Bad Request) error.
    // The centralized error-handling middleware will handle it.
    throw new ExpressError(400, errMsg);
  } else {
    // If validation succeeds, continue to the controller.
    next();
  }
};

// ============================================================
// 6. JOI VALIDATION MIDDLEWARE FOR REVIEWS
// ============================================================

// Validates review form data using Joi.
// req.body contains the submitted review information.
// reviewSchema contains the review validation rules.

module.exports.validateReview = (req, res, next) => {
  // Check whether the submitted review data follows the Joi rules.
  let { error } = reviewSchema.validate(req.body);

  if (error) {
    // Extract all validation error messages and combine them into one string.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Create an HTTP 400 (Bad Request) error.
    // Pass it to the centralized error-handling middleware.
    throw new ExpressError(400, errMsg);
  } else {
    // If validation succeeds, continue to the controller.
    next();
  }
};

// ============================================================
// 7. CHECK REVIEW AUTHOR MIDDLEWARE
// ============================================================

// Checks whether the logged-in user is the person who created the review.
// This prevents other users from deleting someone else's review.
// async is used because we need to retrieve the review from MongoDB.

module.exports.isReviewAuthor = async (req, res, next) => {
  // Extract listing ID and review ID from the URL parameters.
  let { id, reviewId } = req.params;

  // Find the review document using its MongoDB ID.
  let review = await Review.findById(reviewId);

  // Check whether the review exists.
  if (!review) {
    req.flash("error", "Review not found!");
    return res.redirect(`/listings/${id}`);
  }

  // Compare the review author's ID with the logged-in user's ID.
  // review.author contains the ID of the person who wrote the review.
  // res.locals.currUser._id contains the currently logged-in user's ID.
  // equals() compares the two Mongoose ObjectIds.
  if (!review.author.equals(res.locals.currUser._id)) {
    // If the IDs do not match, the user is not allowed to delete this review.
    req.flash("error", "You are not the author of this review!");

    return res.redirect(`/listings/${id}`);
  }

  // If the user is the review author, continue to the next middleware or route.
  next();
};
