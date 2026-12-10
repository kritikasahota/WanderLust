
const Listing = require("../models/listing.js");

// ============================================================
// 1. INDEX - DISPLAY ALL LISTINGS
// ============================================================

// FLOW:
// 1. User visits /listings.
// 2. Route calls listingController.index.
// 3. All listings are fetched from MongoDB.
// 4. Data is passed to index.ejs.
// 5. EJS displays all listings in the browser.

module.exports.index = async (req, res) => {
  // find({}) retrieves all documents because {} is an empty filter.
  // await waits for MongoDB to return the matching documents.
  const allListings = await Listing.find({});

  // render() renders the EJS file and passes data to its template.
  // allListings becomes available as a variable inside index.ejs.
  res.render("listings/index.ejs", { allListings });
};

// ============================================================
// 2. RENDER NEW FORM - DISPLAY CREATE LISTING FORM
// ============================================================

// FLOW:
// 1. User visits /listings/new.
// 2. Authentication middleware checks whether the user is logged in.
// 3. This controller renders the new listing form.

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs");
};

// ============================================================
// 3. SHOW LISTING - DISPLAY ONE PARTICULAR LISTING
// ============================================================

// FLOW:
// 1. User clicks on a listing.
// 2. Browser sends GET /listings/:id.
// 3. The listing ID is extracted from the URL.
// 4. MongoDB fetches the requested listing.
// 5. populate() fetches related reviews, authors and owner.
// 6. Listing data is passed to show.ejs.

module.exports.showListing = async (req, res) => {
  // req.params contains dynamic URL parameters.
  // Example: /listings/12345 -> req.params.id = "12345"
  let { id } = req.params;

  // findById() searches for a document using its MongoDB ObjectId.
  // populate("reviews") replaces review IDs with actual Review documents.
  // Nested populate fetches the User document associated with each review's author.
  // populate("owner") fetches the User document who owns the listing.
  const listing = await Listing.findById(id)
    .populate({ path: "reviews", populate: { path: "author" } })
    .populate("owner");

  // findById() returns null if no matching document exists.
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  console.log("Listing Owner:", listing.owner);
  console.log("Listing ID:", listing._id);

  // Pass the listing document to show.ejs.
  // Its properties can be accessed using listing.title, listing.price, etc.
  res.render("listings/show.ejs", { listing });
};

// ============================================================
// 4. CREATE LISTING - SAVE A NEW LISTING
// ============================================================

// FLOW:
// 1. User submits the new listing form.
// 2. POST /listings request reaches the route.
// 3. Authentication and validation middlewares execute.
// 4. Multer processes the uploaded image.
// 5. This controller creates and saves the listing.
// 6. User is redirected to /listings.

module.exports.createListing = async (req, res) => {
  // req.file contains information about the uploaded image.
  // Cloudinary stores the image and provides its URL and filename.
  let url = req.file.path;
  let filename = req.file.filename;

  // req.body contains form data submitted by the user.
  // req.body.listing contains the listing-related fields.
  // new Listing() creates a Mongoose document in memory.
  const newListing = new Listing(req.body.listing);

  // Passport makes the currently authenticated user available through req.user.
  // Assigning the logged-in user's ID establishes listing ownership.
  newListing.owner = req.user._id;

  // Storing the uploaded image information in the listing document.
  newListing.image = { url, filename };

  // save() inserts the new document into MongoDB.
  await newListing.save();

  req.flash("success", "New Listing Created!");
  res.redirect("/listings");
};

// ============================================================
// 5. RENDER EDIT FORM - DISPLAY EXISTING LISTING DATA
// ============================================================

// FLOW:
// 1. User clicks the Edit button.
// 2. GET /listings/:id/edit request is sent.
// 3. Authentication and ownership middlewares execute.
// 4. Existing listing is fetched from MongoDB.
// 5. Data is passed to edit.ejs.
// 6. The form displays existing listing values.

module.exports.renderEditForm = async (req, res) => {
  // Extract the listing ID from the URL.
  let { id } = req.params;

  console.log("EDIT CONTROLLER EXECUTED!");
  console.log("Edit Listing ID:", id);

  // Fetch the existing listing using its MongoDB ObjectId.
  const listing = await Listing.findById(id);

  console.log("Edit Listing Found:", listing);

  // Check whether the requested listing exists.
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  console.log("Rendering edit.ejs now...");

  // Pass the existing listing data to the edit form.
  res.render("listings/edit.ejs", { listing });
};

// ============================================================
// 6. UPDATE LISTING - MODIFY AN EXISTING LISTING
// ============================================================

// FLOW:
// 1. User edits listing details in edit.ejs.
// 2. Form sends a PUT request to /listings/:id.
// 3. Authentication, ownership and validation middlewares execute.
// 4. Listing details are updated in MongoDB.
// 5. If a new image is uploaded, image information is updated too.
// 6. User is redirected to the updated listing page.

module.exports.updateListing = async (req, res) => {
  let { id } = req.params;

  // findByIdAndUpdate() finds a document by ID and updates its fields.
  // The spread operator copies the submitted listing properties into a new object.
  // runValidators: true enables Mongoose schema validation during the update.
  // new: true is not specified, so the returned document is the OLD document.
  const updatedListing = await Listing.findByIdAndUpdate(
    id,
    { ...req.body.listing },
    { runValidators: true },
  );

  // Check whether a new image was uploaded.
  // If no new file was uploaded, the existing image remains unchanged.
  if (typeof req.file !== "undefined") {
    let url = req.file.path;
    let filename = req.file.filename;

    // Replace the existing image information with the new uploaded image.
    updatedListing.image = { url, filename };

    // Save the image changes in MongoDB.
    await updatedListing.save();
  }

  // Check whether a listing with the given ID exists.
  if (!updatedListing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  req.flash("success", "Listing Updated!");

  // Redirect to the show page of the updated listing.
  res.redirect(`/listings/${id}`);
};

// ============================================================
// 7. DESTROY LISTING - DELETE AN EXISTING LISTING
// ============================================================

// FLOW:
// 1. User clicks the Delete button.
// 2. Form sends DELETE /listings/:id.
// 3. method-override converts the form method into DELETE.
// 4. Authentication and ownership middlewares execute.
// 5. Listing is deleted from MongoDB.
// 6. Listing model middleware can perform related cleanup.
// 7. User is redirected to /listings.

module.exports.destroyListing = async (req, res) => {
  let { id } = req.params;

  // findByIdAndDelete() finds the listing using its ID and deletes it.
  // It returns the deleted document, or null if no document exists.
  let deletedListing = await Listing.findByIdAndDelete(id);

  if (!deletedListing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  console.log(deletedListing);

  req.flash("success", "Listing Deleted!");
  res.redirect("/listings");
};
