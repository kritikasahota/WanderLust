const Listing = require("../models/listing.js");
const { cloudinary } = require("../cloudConfig.js");
const geocode = require("../utils/geocode.js");
const fetchNearbyPlaces = require("../utils/nearbyPlaces.js");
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
  let { id } = req.params;

  // Find listing and populate reviews and owner.
  const listing = await Listing.findById(id)
    .populate({ path: "reviews", populate: { path: "author" } })
    .populate("owner");

  // Check whether listing exists.
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  console.log("Listing Owner:", listing.owner);
  console.log("Listing ID:", listing._id);

  // ==================================================
  // FETCH NEARBY ATTRACTIONS
  // ==================================================

  let nearbyPlaces = [];

  // Check whether geographical coordinates exist.
  if (
    listing.geometry &&
    listing.geometry.coordinates &&
    listing.geometry.coordinates.length === 2
  ) {
    // Fetch nearby attractions using listing coordinates.
    nearbyPlaces = await fetchNearbyPlaces(
      listing.geometry.coordinates
    );
  }

  console.log("Nearby Places:", nearbyPlaces);
  // Pass listing and nearby places to show.ejs.
  res.render("listings/show.ejs", {
    listing,
    nearbyPlaces,
  });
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
  // Get listing details submitted through the form.
  const newListing = new Listing(req.body.listing);

  // Assign the logged-in user's ID as the owner.
  newListing.owner = req.user._id;

  // Convert the property address into geographical coordinates.
  const geometry = await geocode(
    newListing.location,
    newListing.country
  );

  console.log("Location:", newListing.location);
console.log("Country:", newListing.country);
console.log("Geocoding result:", geometry);

  // Save coordinates if a matching location is found.
  if (geometry) {
    newListing.geometry = geometry;
  }

  // Check whether multiple images were uploaded.
  if (req.files && req.files.length > 0) {
    newListing.images = req.files.map((file) => ({
      url: file.path,
      filename: file.filename,
    }));

    // Keep the first image for backward compatibility.
    newListing.image = newListing.images[0];
  }

  // Save the listing in MongoDB.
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

  // Update the basic listing details.
  const updatedListing = await Listing.findByIdAndUpdate(
    id,
    { ...req.body.listing },
    { runValidators: true, new: true },
  );

  // Check whether the listing exists.
  if (!updatedListing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Get the existing images.
  // For older listings, use the old single image field.
  const existingImages =
    updatedListing.images && updatedListing.images.length > 0
      ? [...updatedListing.images]
      : updatedListing.image && updatedListing.image.url
        ? [updatedListing.image]
        : [];

  // Get the filenames selected by the user for deletion.
  // A single checkbox may send a string; multiple checkboxes send an array.
  let deleteImages = req.body.deleteImages || [];

  if (!Array.isArray(deleteImages)) {
    deleteImages = [deleteImages];
  }

  // Only select images that actually belong to this listing.
  const imagesToDelete = existingImages.filter((img) =>
    deleteImages.includes(img.filename)
  );

  // Keep images that were not selected for deletion.
  const remainingImages = existingImages.filter(
    (img) => !deleteImages.includes(img.filename)
  );

  // Delete selected images from Cloudinary.
  if (imagesToDelete.length > 0) {
    await Promise.all(
      imagesToDelete.map((img) =>
        cloudinary.uploader.destroy(img.filename)
      )
    );
  }

  // Convert newly uploaded files into the required image format.
  const newImages = req.files
    ? req.files.map((file) => ({
        url: file.path,
        filename: file.filename,
      }))
    : [];

  // Combine remaining old images with newly uploaded images.
  updatedListing.images = [...remainingImages, ...newImages];

  // Keep the first gallery image in the old image field.
  // This maintains compatibility with older parts of the project.
  updatedListing.image = updatedListing.images[0] || undefined;

  // Save all image changes in MongoDB.
  await updatedListing.save();

  req.flash("success", "Listing Updated!");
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
