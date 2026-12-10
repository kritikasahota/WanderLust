// ============================================================
// 1. IMPORTING REQUIRED PACKAGES, MODELS AND MIDDLEWARE
// ============================================================

// Express is used to create routes and handle HTTP requests.
const express = require("express");

// Creating an Express router.
// Router allows us to keep listing-related routes in a separate file instead of writing every route inside app.js.
const router = express.Router();

// Custom utility to handle errors in asynchronous routes.
// It catches errors from async functions and passes them to Express error middleware.
const wrapAsync = require("../utils/wrapAsync.js");

// Importing Listing model to perform CRUD operations on MongoDB.
// We use this model to create, find, update and delete listings.
const Listing = require("../models/listing.js");

// Importing isLoggedIn middleware.
// It checks whether the user is authenticated before accessing a route.
const { isLoggedIn } = require("../middleware.js");

// Importing isOwner middleware.
// It checks whether the logged-in user owns the listing.
const { isOwner } = require("../middleware.js");

// Importing validateListing middleware.
// It validates submitted listing data using Joi before saving or updating.
const { validateListing } = require("../middleware.js");

// ============================================================
// 2. INDEX ROUTE - READ ALL LISTINGS
// ============================================================

// GET ROUTE: Displays all available listings.
//
// FLOW:
// 1. Browser sends GET request to /listings.
// 2. Listing.find({}) fetches all listing documents from MongoDB.
// 3. The fetched documents are stored in allListings.
// 4. res.render() renders index.ejs.
// 5. allListings is passed to the EJS file.
// 6. EJS displays all listings on the webpage.

router.get("/", async (req, res) => {
  // Fetching all listing documents from the database.
  // find({}) searches for all documents because
  // we have not provided any filtering condition.
  // await waits until MongoDB returns the documents.
  const allListings = await Listing.find({});

  // Rendering index.ejs and passing allListings to the template.
  // We can access this data using the allListings variable inside EJS.
  // res.render() sends the rendered HTML page to the browser.
  res.render("listings/index.ejs", { allListings });
});

// ============================================================
// 3. NEW ROUTE - DISPLAY FORM TO CREATE A LISTING
// ============================================================

// GET ROUTE: Displays the form for creating a new listing.
// FLOW:
// 1. User clicks the New Listing button.
// 2. Browser sends GET request to /listings/new.
// 3. isLoggedIn checks whether the user is logged in.
// 4. If authenticated, Express renders new.ejs.
// 5. User gets an empty form to enter listing details.
// IMPORTANT:
// This route is declared before /:id because Express might otherwise treat "new" as a listing ID.

router.get("/new", isLoggedIn, (req, res) => {
  // Rendering the form used to create a new listing.
  // The user can enter title, description, price, location, etc.
  res.render("listings/new.ejs");
});

// ============================================================
// 4. SHOW ROUTE - READ ONE PARTICULAR LISTING
// ============================================================

// GET ROUTE: Displays details of one specific listing.
// FLOW:
// 1. User clicks a particular listing.
// 2. Browser sends GET request to /listings/:id.
// 3. req.params extracts the listing ID from the URL.
// 4. Listing.findById(id) searches for that listing in MongoDB.
// 5. populate("reviews") fetches the actual review documents.
// 6. populate("author") fetches the user who wrote each review.
// 7. populate("owner") fetches the listing owner's information.
// 8. The listing data is passed to show.ejs.
// 9. show.ejs displays the listing details and reviews.

router.get(
  "/:id",

  // wrapAsync catches errors from the asynchronous route handler and forwards them to the centralized error-handling middleware.
  wrapAsync(async (req, res) => {
    let { id } = req.params;

    // Finding a particular listing using its MongoDB ID.
    // populate("reviews") replaces review ObjectIds with actual review documents.
    // Nested populate: populate author fetches the user who created each review.
    // populate("owner") fetches the user who owns the listing.
    const listing = await Listing.findById(id)
      .populate({ path: "reviews", populate: { path: "author" } })
      .populate("owner");

    // Checking whether the requested listing exists in the database.
    if (!listing) {
      req.flash("error", "Listing not found!");
      return res.redirect("/listings");
    }
    res.render("listings/show.ejs", { listing });
  }),
);

// ============================================================
// 5. CREATE ROUTE - SAVE A NEW LISTING
// ============================================================

// POST ROUTE: Creates and saves a new listing in MongoDB.
// FLOW:
// 1. User fills out the form in new.ejs.
// 2. User clicks Submit.
// 3. Form sends a POST request to /listings.
// 4. Form data becomes available inside req.body.
// 5. validateListing checks the submitted data using Joi.
// 6. req.body.listing contains the submitted listing information.
// 7. A new Listing document is created.
// 8. The logged-in user's ID is assigned as the owner.
// 9. save() stores the document in MongoDB.
// 10. A success flash message is created.
// 11. User is redirected to the listings page.

// Example form field:
// name="listing[title]"
//
// This creates the following nested object:
//
// req.body = {
//   listing: {
//     title: "Beautiful Villa"
//   }
// }

router.post(
  "/",

  // First middleware: Checks whether the user is logged in.
  // In this route, validateListing is also executed before the handler.
  validateListing,

  // wrapAsync catches asynchronous errors from the route handler.
  wrapAsync(async (req, res, next) => {
    // Creating a new Listing document using the submitted form data.
    // req.body.listing contains the listing information.
    const newListing = new Listing(req.body.listing);

    // Assigning the logged-in user's MongoDB ID as the listing owner.
    // req.user is provided by Passport after authentication.
    newListing.owner = req.user._id;

    // Saving the new listing permanently in MongoDB.
    await newListing.save();

    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
  }),
);

// ============================================================
// 6. EDIT ROUTE - DISPLAY EXISTING DATA IN EDIT FORM
// ============================================================

// GET ROUTE: Displays the edit form for a particular listing.
// FLOW:
// 1. User clicks the Edit button on show.ejs.
// 2. Browser sends GET request to /listings/:id/edit.
// 3. isLoggedIn checks whether the user is logged in.
// 4. isOwner checks whether the user owns the listing.
// 5. req.params extracts the listing ID.
// 6. Listing.findById(id) fetches existing listing data.
// 7. The listing object is passed to edit.ejs.
// 8. EJS displays the existing values inside the form.
// 9. User can modify the information.
// IMPORTANT:
// We must pass { listing } to res.render().
// Otherwise, EJS will give "listing is not defined".

router.get(
  "/:id/edit",
  isLoggedIn,
  isOwner,
  wrapAsync(async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/edit.ejs", { listing });
  }),
);

// ============================================================
// 7. UPDATE ROUTE - UPDATE EXISTING LISTING
// ============================================================

// PUT ROUTE: Updates an existing listing in MongoDB.
// FLOW:
// 1. User edits information in edit.ejs.
// 2. User clicks Update.
// 3. Form sends a POST request with ?_method=PUT.
// 4. methodOverride converts POST into PUT.
// 5. isLoggedIn checks authentication.
// 6. isOwner checks listing ownership.
// 7. validateListing checks the submitted data using Joi.
// 8. req.params extracts the listing ID.
// 9. req.body.listing contains the updated information.
// 10. findByIdAndUpdate() updates the document in MongoDB.
// 11. A success flash message is created.
// 12. User is redirected to the updated listing's show page.

router.put(
  "/:id",
  isLoggedIn,
  isOwner,
  validateListing,
  wrapAsync(async (req, res) => {
    let { id } = req.params;

    // Finding the listing using its ID and updating its fields.
    // Spread operator (...) copies all properties of req.body.listing.
    // Example:
    // { ...req.body.listing }
    // This updates the submitted title, description, price, location, etc.
    await Listing.findByIdAndUpdate(id, { ...req.body.listing });

    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
  }),
);

// ============================================================
// 8. DELETE ROUTE - DELETE A LISTING
// ============================================================

// DELETE ROUTE: Permanently deletes a listing from MongoDB.
// FLOW:
// 1. User clicks Delete on show.ejs.
// 2. Browser submits a DELETE request.
// 3. methodOverride converts the form request into DELETE.
// 4. isLoggedIn checks authentication.
// 5. isOwner checks listing ownership.
// 6. req.params extracts the listing ID.
// 7. findByIdAndDelete() searches for and deletes the listing.
// 8. If the listing does not exist, an error flash message is created.
// 9. Otherwise, a success flash message is created.
// 10. User is redirected to the listings index page.

router.delete(
  "/:id",
  isLoggedIn,
  isOwner,
  wrapAsync(async (req, res) => {
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);

    // Checking whether the listing was actually found and deleted.
    if (!deletedListing) {
      req.flash("error", "Listing not found!");
      return res.redirect("/listings");
    }
    console.log(deletedListing);
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
  }),
);

module.exports = router;
