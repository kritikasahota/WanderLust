const express = require("express");

// Router allows us to organize application routes in separate files.
// These routes are mounted in app.js using app.use("/listings", listingRouter).
const router = express.Router();

// Importing wrapAsync to handle errors from asynchronous route handlers.
// It forwards rejected Promise errors to Express error-handling middleware.
const wrapAsync = require("../utils/wrapAsync.js");

// Importing middleware functions.
const {
  isLoggedIn, // Checks whether the user is authenticated.
  isOwner, // Checks whether the logged-in user owns the listing.
  validateListing, // Validates listing data using Joi.
} = require("../middleware.js");

// Importing listing controller functions.
// Routes decide which functions execute.
// Controllers contain the actual application logic.
const listingController = require("../controllers/listings.js");

// ============================================================
// MULTER CONFIGURATION - HANDLE IMAGE UPLOADS
// ============================================================

// Multer is middleware used to handle multipart/form-data.
// It processes files uploaded through HTML forms.

// Importing multer to handle file uploads.
const multer = require("multer");

// Importing Cloudinary storage configuration.
// storage defines where uploaded images will be stored.
const { storage } = require("../cloudConfig.js");

// Creating a Multer upload instance using Cloudinary storage.
const upload = multer({ storage });

// ============================================================
// 1. INDEX AND CREATE LISTING ROUTES
// ============================================================

// Both routes use the same base URL: /listings.
// GET  /listings -> Display all listings.
// POST /listings -> Create a new listing.
// route("/") allows multiple HTTP methods to be chained for the same URL.

router
  .route("/")

  // GET /listings
  // Fetches and displays all listings.
  .get(wrapAsync(listingController.index))

  // POST /listings
  // Handles submission of the new listing form.
  .post(
    isLoggedIn, // Only authenticated users can create listings.

    // Processes the uploaded image.
    // "listing[image]" is the name attribute of the file input.
    // single() handles one uploaded file.
    // The uploaded file becomes available through req.file.
    upload.single("listing[image]"),
    validateListing, // Validates submitted listing data using Joi.

    // Creates and saves the listing in MongoDB.
    wrapAsync(listingController.createListing),
  );

// ============================================================
// 2. NEW LISTING FORM ROUTE
// ============================================================

// GET /listings/new
// Displays the form for creating a new listing.

router.get(
  "/new",
  isLoggedIn, // User must be logged in.
  // Renders the new.ejs form.
  listingController.renderNewForm,
);

// ============================================================
// 3. SHOW, UPDATE AND DELETE LISTING ROUTES
// ============================================================

// :id is a dynamic route parameter.
// Example: /listings/12345
// req.params.id contains the value of this parameter.
// These routes handle operations on one particular listing.

router
  .route("/:id")

  // GET /listings/:id
  // Displays the details of a particular listing.
  .get(wrapAsync(listingController.showListing))

  // PUT /listings/:id
  // Updates an existing listing.
  .put(
    isLoggedIn, // User must be authenticated.
    isOwner, // Only the listing owner can update it.
    // Processes a newly uploaded image, if provided.
    upload.single("listing[image]"),
    validateListing, // Validates updated listing data.
    // Updates the listing in MongoDB.
    wrapAsync(listingController.updateListing),
  )

  // DELETE /listings/:id
  // Deletes an existing listing.
  .delete(
    isLoggedIn, // User must be authenticated.
    isOwner, // Only the listing owner can delete it.
    // Deletes the listing from MongoDB.
    wrapAsync(listingController.destroyListing),
  );

// ============================================================
// 4. EDIT LISTING FORM ROUTE
// ============================================================

// GET /listings/:id/edit
// Displays the edit form for a particular listing.

router.get(
  "/:id/edit",
  isLoggedIn, // User must be authenticated.
  isOwner, // Only the listing owner can edit it.
  // Fetches the existing listing and renders edit.ejs.
  wrapAsync(listingController.renderEditForm),
);

module.exports = router;
