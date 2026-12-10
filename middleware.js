// ============================================================
// 1. IMPORTING REQUIRED MODELS AND MODULES
// ============================================================

// Importing Listing model. Used to find listing documents in MongoDB.
// We need it to check who owns a particular listing.
const Listing = require("./models/listing.js");

// Importing Review model. Used to find review documents in MongoDB.
// We need it to check who wrote a particular review.
const Review = require("./models/review.js");

// Importing custom error class.
// Used to create errors with a specific HTTP status code and message.
const ExpressError = require("./utils/ExpressError.js");

// Importing Joi validation schema.
// reviewSchema contains validation rules for review data.
const { reviewSchema } = require("./schema.js");

// Importing Joi validation schema.
// It is used to validate listing data submitted through forms.
const { listingSchema } = require("./schema.js");

// ============================================================
// 2. AUTHENTICATION MIDDLEWARE
// ============================================================

// isLoggedIn checks whether the user is logged in or not.
// req.isAuthenticated() is provided by Passport.
// It returns true if the user is authenticated.

module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    // If the user is not logged in, save the URL they originally wanted to access.
    // req.originalUrl contains the complete requested URL.
    // Example: /listings/new
    // We save it in the session so that after login, we can redirect the user to the same page.
    req.session.redirectUrl = req.originalUrl;

    // Store an error flash message in the session.
    // It will be displayed on the login page.
    req.flash("error", "You must be logged in to create listing!");

    // Redirect the user to the login page.
    // return prevents the execution of the remaining code.
    return res.redirect("/login");
  }

  // If the user is already logged in, allow the request to continue to the next middleware or route.
  next();
};

// ============================================================
// 3. SAVE REDIRECT URL MIDDLEWARE
// ============================================================

// This middleware retrieves the original URL saved during login.
// It is used to remember which page the user wanted to visit before being redirected to the login page.
// res.locals makes the redirectUrl available in the application through response locals.

module.exports.saveRedirectUrl = (req, res, next) => {
  // Checking whether an original URL exists in the session.
  if (req.session.redirectUrl) {
    // Copying the saved URL from the session into res.locals.
    // This makes it available to the login route.
    // The login route can use it after successful authentication.
    res.locals.redirectUrl = req.session.redirectUrl;
  }
  next();
};

// ============================================================
// 4. CHECK LISTING OWNER MIDDLEWARE
// ============================================================

// isOwner checks whether the currently logged-in user is the owner of the listing they want to edit or delete.
// This prevents other logged-in users from modifying or deleting someone else's listing.
// async is used because we are fetching data from MongoDB.

module.exports.isOwner = async (req, res, next) => {
  // Extracting listing ID from the URL parameters.
  let { id } = req.params;
  let listing = await Listing.findById(id);

  // Comparing the listing owner's ID with the logged-in user's ID.
  // listing.owner contains the ID of the listing owner.
  // res.locals.currUser._id contains the logged-in user's ID.
  // equals() is used to compare Mongoose ObjectIds.
  // If both IDs are different, the user is not the owner.
  if (!listing.owner.equals(res.locals.currUser._id)) {
    req.flash("error", "You are not the owner of this listing!");
    // return prevents the next() statement from executing.
    return res.redirect(`/listings/${id}`);
  }

  // If the logged-in user is the owner, allow the request to continue to the next middleware or route.
  next();
};

// ============================================================
// 5. JOI VALIDATION MIDDLEWARE FOR LISTINGS
// ============================================================

// Middleware to validate listing data using Joi.
// It executes before the actual route handler.
// req.body contains the data submitted through the form.
// listingSchema contains the validation rules.
// This prevents invalid listing data from being saved in the MongoDB database.

module.exports.validateListing = (req, res, next) => {
  // Validating submitted form data against the Joi schema.
  // validate() checks whether req.body follows all the rules defined inside listingSchema.
  // If validation fails, Joi returns an error.
  // If validation succeeds, error will be undefined.
  let { error } = listingSchema.validate(req.body);

  if (error) {
    // Extracting all validation error messages.
    // map() collects individual error messages.
    // join(",") combines them into one string.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Creating a custom error with status code 400 (Bad Request).
    // Passing the error to the centralized error-handling middleware.
    throw new ExpressError(400, errMsg);
  } else {
    next();
  }
};

// ============================================================
// 6. JOI VALIDATION MIDDLEWARE FOR REVIEWS
// ============================================================

// Middleware to validate review data using Joi.
// It executes before the actual route handler.
// req.body contains the review information submitted through the form.
// reviewSchema contains the validation rules.
// This ensures that submitted reviews follow the validation rules before being saved in MongoDB.

module.exports.validateReview = (req, res, next) => {
  // Validating submitted review data against the Joi schema.
  // Joi checks the submitted review information against the rules defined inside reviewSchema.
  let { error } = reviewSchema.validate(req.body);

  if (error) {
    // Extracting all validation error messages.
    // map() collects individual error messages.
    // join(",") combines them into one string.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Creating a custom error with HTTP status code 400 (Bad Request).
    // Passing the error to the centralized error-handling middleware.
    throw new ExpressError(400, errMsg);
  } else {
    next();
  }
};

// ============================================================
// 7. CHECK REVIEW AUTHOR MIDDLEWARE
// ============================================================

// isReviewAuthor checks whether the currently logged-in user is the person who created the review.
// This prevents other users from deleting someone else's review.
// async is used because we need to retrieve the review from MongoDB.

module.exports.isReviewAuthor = async (req, res, next) => {
  // Extracting listing ID and review ID from URL parameters.
  let { id, reviewId } = req.params;
  let review = await Review.findById(reviewId);

  // Checking whether the review exists in MongoDB.
  if (!review) {
    req.flash("error", "Review not found!");
    return res.redirect(`/listings/${id}`);
  }

  // Comparing the review author's ID with the logged-in user's ID.
  // review.author contains the ID of the person who wrote the review.
  // res.locals.currUser._id contains the ID of the logged-in user.
  // equals() compares the two Mongoose ObjectIds.
  if (!review.author.equals(res.locals.currUser._id)) {
    req.flash("error", "You are not the author of this review!");
    return res.redirect(`/listings/${id}`);
  }
  next();
};
