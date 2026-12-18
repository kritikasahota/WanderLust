const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const {
  isLoggedIn, 
  isOwner, 
  validateListing, 
} = require("../middleware.js");

const listingController = require("../controllers/listings.js");

// ============================================================
//  MULTER CONFIGURATION - HANDLE IMAGE UPLOADS
// ============================================================

// Multer is middleware used to handle multipart/form-data.
// It processes files uploaded through HTML forms.
// Importing multer to handle file uploads.
const multer = require("multer");

// Importing Cloudinary storage configuration.
// storage defines where uploaded images will be stored.
const { storage } = require("../cloudConfig.js");

// Creating a Multer upload instance using Cloudinary storage.
// Uploaded files will be stored in Cloudinary instead of being saved directly on the local server.
const upload = multer({ storage });

// ============================================================
// 1.  INDEX AND CREATE LISTING ROUTES
// ============================================================

// Both routes use the same base URL: /listings.
// GET  /listings -> Display all listings.
// POST /listings -> Create a new listing.
// route("/") allows multiple HTTP methods to be chained for the same URL.

router
  .route("/")

  // ----------------------------------------------------------
  // GET /listings - DISPLAY ALL LISTINGS
  // ----------------------------------------------------------

  // Calls the index controller.
  // It fetches listings and applies search, filtering and sorting.
  .get(wrapAsync(listingController.index))

  // ----------------------------------------------------------
  // POST /listings - CREATE A NEW LISTING
  // ----------------------------------------------------------

  // Handles submission of the new listing form.
  .post(
    // Only authenticated users can create listings.
    isLoggedIn,

    // Accepts up to 5 uploaded images.
    // "listing[images]" is the name attribute used in the form.
    // The uploaded files are available in req.files.
    upload.array("listing[images]", 5),

    // Validates submitted listing data using Joi.
    // Invalid data is rejected before reaching the controller.
    validateListing,

    // Calls the createListing controller.
    // It processes the listing data and saves the listing in MongoDB.
    wrapAsync(listingController.createListing),
  );

// ============================================================
// 2. NEW LISTING FORM ROUTE
// ============================================================

// GET /listings/new
// Purpose: Displays the form for creating a new property listing.
// Flow:
// 1. User requests the new listing page.
// 2. isLoggedIn checks authentication.
// 3. renderNewForm renders the new.ejs page.

router.get(
  "/new",

  // User must be logged in to access the form.
  isLoggedIn,

  // Renders the new.ejs form.
  listingController.renderNewForm,
);

// ============================================================
// 3. SHOW, UPDATE AND DELETE LISTING ROUTES
// ============================================================

// These routes handle operations on one particular listing.

router
  .route("/:id")

  // ----------------------------------------------------------
  // GET /listings/:id - SHOW LISTING
  // ----------------------------------------------------------

  // Displays the complete details of a particular property.
  // Calls showListing to fetch the listing and render show.ejs.
  .get(wrapAsync(listingController.showListing))

  // ----------------------------------------------------------
  // PUT /listings/:id - UPDATE LISTING
  // ----------------------------------------------------------

  // Updates an existing property listing.
  .put(
    // User must be authenticated.
    isLoggedIn,

    // Only the listing owner can update the listing.
    isOwner,

    // Accepts up to 5 new images when editing a listing.
    // Uploaded files are available in req.files.
    upload.array("listing[images]", 5),

    // Validates the updated listing data using Joi.
    validateListing,

    // Calls updateListing to update the listing in MongoDB.
    wrapAsync(listingController.updateListing),
  )

  // ----------------------------------------------------------
  // DELETE /listings/:id - DELETE LISTING
  // ----------------------------------------------------------

  // Deletes an existing listing.
  .delete(
    // User must be authenticated.
    isLoggedIn,

    // Only the listing owner can delete the listing.
    isOwner,

    // Calls destroyListing to delete the listing.
    // The Listing model's post middleware also deletes associated reviews.
    wrapAsync(listingController.destroyListing),
  );

// ============================================================
//  4. EDIT LISTING FORM ROUTE
// ============================================================

// GET /listings/:id/edit
// Purpose: Displays the edit form for a particular property.
// Flow:
// 1. User requests the edit page.
// 2. isLoggedIn checks authentication.
// 3. isOwner checks listing ownership.
// 4. renderEditForm fetches the listing.
// 5. The controller renders edit.ejs.

router.get(
  "/:id/edit",

  // User must be authenticated.
  isLoggedIn,

  // Only the listing owner can access the edit form.
  isOwner,

  // Fetches the existing listing and renders edit.ejs.
  wrapAsync(listingController.renderEditForm),
);


module.exports = router;
