// ============================================================
// 1. IMPORTING REQUIRED MODELS AND MODULES
// ============================================================

// Import the Listing model to find property documents in MongoDB.
// Used to check whether the logged-in user owns a particular listing.
const Listing = require("./models/listing.js");

// Import the Review model to find review documents in MongoDB.
// Used to check whether the logged-in user wrote a particular review.
const Review = require("./models/review.js");

// Import the custom error class.
// It creates errors containing an HTTP status code and message.
// These errors are passed to the centralized error-handling middleware.
const ExpressError = require("./utils/ExpressError.js");

// Import Joi validation schemas.
// listingSchema contains validation rules for listing form data.
// reviewSchema contains validation rules for review form data.
const { reviewSchema } = require("./schema.js");
const { listingSchema } = require("./schema.js");

// ============================================================
// 2. AUTHENTICATION MIDDLEWARE
// ============================================================

// Checks whether the user is logged in before allowing access to protected routes.
// req.isAuthenticated() is provided by Passport.
// It returns true when the current request belongs to an authenticated user.

module.exports.isLoggedIn = (req, res, next) => {
  // Debugging statements to check whether this middleware executes and which URL the user is trying to access.
  console.log("isLoggedIn middleware executed!");
  console.log("Requested URL:", req.originalUrl);

  // Check whether the user is NOT authenticated.
  if (!req.isAuthenticated()) {
    // Save the URL the user originally wanted to visit.
    // Example: /listings/new
    // After successful login, the user can be redirected to this URL.
    req.session.redirectUrl = req.originalUrl;

    // Store an error message using connect-flash.
    // It can be displayed on the login page.
    req.flash("error", "You must be logged in to create listing!");

    // Save the updated session before redirecting.
    // This helps ensure that redirectUrl is stored in the session.
    req.session.save((err) => {
      // If saving the session fails, pass the error to the centralized error-handling middleware.
      if (err) {
        return next(err);
      }

      // Redirect the unauthenticated user to the login page.
      res.redirect("/login");
    });

    // Stop execution here.
    // The next middleware must not execute for an unauthenticated user.
    return;
  }

  // If the user is authenticated, allow the request to continue.
  next();
};

// ============================================================
// 3. SAVE REDIRECT URL MIDDLEWARE
// ============================================================

// Retrieves the original URL saved in the session.
// Makes it available through res.locals so the login controller can redirect the user to the page they originally requested.

module.exports.saveRedirectUrl = (req, res, next) => {
  // Check whether an original URL exists in the session.
  if (req.session.redirectUrl) {
    // Copy the URL from the session to res.locals.
    // res.locals is available during the current request.
    // The login controller can access it using res.locals.redirectUrl.
    res.locals.redirectUrl = req.session.redirectUrl;
  }

  // Continue to the next middleware or route handler.
  next();
};

// ============================================================
// 4. CHECK LISTING OWNER MIDDLEWARE
// ============================================================

// Checks whether the logged-in user owns the listing they are trying to edit or delete.
// This is authorization middleware.
// It prevents users from modifying another user's property.
// async is used because Listing.findById() returns a Promise.

module.exports.isOwner = async (req, res, next) => {
  // Extract the listing ID from the URL parameters.
  // Example: /listings/12345
  let { id } = req.params;

  // Find the listing document in MongoDB using its ID.
  let listing = await Listing.findById(id);

  // Check whether the requested listing exists.
  if (!listing) {
    // Display an error message if the listing does not exist.
    req.flash("error", "Listing not found!");

    // Redirect to the listings page and stop execution.
    return res.redirect("/listings");
  }

  // Compare the listing owner's ID with the logged-in user's ID.
  // listing.owner: ID of the user who created the listing.
  // res.locals.currUser._id: ID of the currently logged-in user.
  // equals() is a Mongoose ObjectId comparison method.
  if (!listing.owner.equals(res.locals.currUser._id)) {
    // If the IDs do not match, the current user is not the owner.
    req.flash("error", "You are not the owner of this listing!");

    // Redirect to the listing details page.
    // return prevents the next middleware from executing.
    return res.redirect(`/listings/${id}`);
  }

  // If the listing belongs to the logged-in user, allow the request to continue to the controller.
  next();
};

// ============================================================
// 5. JOI VALIDATION MIDDLEWARE FOR LISTINGS
// ============================================================

// Validates listing form data before it reaches the controller.
// req.body contains the data submitted through the listing form.
// listingSchema contains the validation rules defined using Joi.
// This prevents invalid listing data from being saved in MongoDB.

module.exports.validateListing = (req, res, next) => {
  // Validate the listing object submitted through the form.
  // Joi checks the data against listingSchema.
  // If validation fails, it returns an error object.
  // If validation succeeds, error is undefined.
  let { error } = listingSchema.validate({
    listing: req.body.listing,
  });

  // Check whether Joi found any validation errors.
  if (error) {
    // Extract the individual validation error messages.
    // map() gets the message from each error.
    // join(",") combines all messages into one string.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Create a custom HTTP 400 Bad Request error.
    // The centralized error-handling middleware handles this error.
    throw new ExpressError(400, errMsg);
  } else {
    // If validation succeeds, continue to the controller.
    next();
  }
};

// ============================================================
// 6. JOI VALIDATION MIDDLEWARE FOR REVIEWS
// ============================================================

// Validates review form data before it reaches the controller.
// req.body contains the submitted review information.
// reviewSchema contains the validation rules for reviews.
// This ensures that reviews follow the required data structure.

module.exports.validateReview = (req, res, next) => {
  // Validate the submitted review data against reviewSchema.
  let { error } = reviewSchema.validate(req.body);

  // Check whether Joi found any validation errors.
  if (error) {
    // Extract all validation messages and combine them into one string.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Create an HTTP 400 Bad Request error.
    // It will be handled by the centralized error-handling middleware.
    throw new ExpressError(400, errMsg);
  } else {
    // If validation succeeds, continue to the controller.
    next();
  }
};

// ============================================================
// 7. CHECK REVIEW AUTHOR MIDDLEWARE
// ============================================================

// Checks whether the logged-in user is the author of a review.
// This is authorization middleware.
// It prevents users from deleting reviews written by other users.
// async is used because Review.findById() retrieves data from MongoDB.

module.exports.isReviewAuthor = async (req, res, next) => {
  // Extract the listing ID and review ID from the URL parameters.
  // id: ID of the listing containing the review.
  // reviewId: ID of the particular review.
  let { id, reviewId } = req.params;

  // Find the review document in MongoDB using its ID.
  let review = await Review.findById(reviewId);

  // Check whether the review exists.
  if (!review) {
    // Display an error message if the review does not exist.
    req.flash("error", "Review not found!");

    // Redirect to the listing details page.
    return res.redirect(`/listings/${id}`);
  }

  // Compare the review author's ID with the logged-in user's ID.
  // review.author: ID of the user who created the review.
  // res.locals.currUser._id: ID of the currently logged-in user.
  // equals() compares the two Mongoose ObjectIds.
  if (!review.author.equals(res.locals.currUser._id)) {
    // If the IDs do not match, the user is not authorized to delete this review.
    req.flash("error", "You are not the author of this review!");

    // Redirect to the listing details page.
    return res.redirect(`/listings/${id}`);
  }
  // If the logged-in user is the review author, allow the request to continue.
  next();
};
