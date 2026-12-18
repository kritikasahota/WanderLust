const Listing = require("../models/listing.js");
const { cloudinary } = require("../cloudConfig.js");
const geocode = require("../utils/geocode.js");
const fetchNearbyPlaces = require("../utils/nearbyPlaces.js");
const Booking = require("../models/booking.js");
// ============================================================
// 1. INDEX - DISPLAY ALL LISTINGS
// ============================================================

// FLOW:
// 1. User visits /listings.
// 2. Route calls listingController.index.
// 3. All listings are fetched from MongoDB.
// 4. Data is passed to index.ejs.
// 5. EJS displays all listings in the browser.


// ============================================================
// 1. INDEX - DISPLAY AND FILTER LISTINGS
// ============================================================


module.exports.index = async (req, res) => {

    // Extract all filter values from URL query parameters.
    const {
        search,
        minPrice,
        maxPrice,
        propertyType,
        sort,
        category
    } = req.query;

    // Create MongoDB filter object.
    const filter = {};

    // --------------------------------------------------------
    // 1. SEARCH BY TITLE, LOCATION OR COUNTRY
    // --------------------------------------------------------

    
// --------------------------------------------------------
// 1. SEARCH BY TITLE, LOCATION, COUNTRY OR CATEGORY
// --------------------------------------------------------

if (typeof search === "string" && search.trim() !== "") {

    const safeSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

    filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
        { country: { $regex: safeSearch, $options: "i" } },
        { category: { $regex: safeSearch, $options: "i" } }
    ];
}


    // --------------------------------------------------------
    // 2. FILTER BY MINIMUM AND MAXIMUM PRICE
    // --------------------------------------------------------

    const min = typeof minPrice === "string" && minPrice.trim() !== ""
        ? Number(minPrice)
        : null;

    const max = typeof maxPrice === "string" && maxPrice.trim() !== ""
        ? Number(maxPrice)
        : null;

    const validMin = min !== null && Number.isFinite(min) && min >= 0;
    const validMax = max !== null && Number.isFinite(max) && max >= 0;

    if (validMin || validMax) {

        filter.price = {};

        if (validMin) {
            filter.price.$gte = min;
        }

        if (validMax) {
            filter.price.$lte = max;
        }
    }

    // --------------------------------------------------------
    // 3. FILTER BY PROPERTY TYPE
    // --------------------------------------------------------

    if (
        typeof propertyType === "string" &&
        propertyType.trim() !== "" &&
        propertyType !== "All"
    ) {
        filter.propertyType = propertyType;
    }

    // --------------------------------------------------------
    // 4. FILTER BY CATEGORY
    // --------------------------------------------------------

    const validCategories = [
        "Mountains",
        "Beach",
        "City",
        "Camping",
        "Arctic",
        "Rooms"
    ];

    if (
        typeof category === "string" &&
        validCategories.includes(category)
    ) {
        filter.category = category;
    }

    // Trending will use a separate boolean field.
    if (category === "Trending") {
        filter.isTrending = true;
    }

    // --------------------------------------------------------
    // 5. SORT LISTINGS
    // --------------------------------------------------------

    let sortOption = {};

    if (sort === "lowToHigh") {
        sortOption = { price: 1 };
    } else if (sort === "highToLow") {
        sortOption = { price: -1 };
    } else if (sort === "newest") {
        sortOption = { _id: -1 };
    }

    // --------------------------------------------------------
    // 6. FETCH FILTERED LISTINGS
    // --------------------------------------------------------

    const allListings = await Listing.find(filter).sort(sortOption);

    // --------------------------------------------------------
    // 7. GET LOGGED-IN USER'S WISHLIST IDS
    // --------------------------------------------------------

    let wishlistIds = [];

    if (req.user) {
        wishlistIds = (req.user.wishlist || []).map(
            id => id.toString()
        );
    }

    // --------------------------------------------------------
    // 8. RENDER LISTINGS PAGE
    // --------------------------------------------------------

    res.render("listings/index.ejs", {
        allListings,
        wishlistIds,

        filters: {
            search: search || "",
            minPrice: validMin ? minPrice : "",
            maxPrice: validMax ? maxPrice : "",
            propertyType: propertyType || "",
            sort: sort || "",
            category: category || ""
        }
    });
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

  // Fetch all confirmed bookings for this listing.
  const confirmedBookings = await Booking.find({
    listing: listing._id,
    status: "Confirmed"
  }).select("checkIn checkOut -_id");

  // Convert booking dates into YYYY-MM-DD format.
  const bookedDates = confirmedBookings.map(booking => ({
    checkIn: booking.checkIn.toISOString().split("T")[0],
    checkOut: booking.checkOut.toISOString().split("T")[0]
  }));

  console.log("Listing Owner:", listing.owner);
  console.log("Listing ID:", listing._id);

  // FETCH NEARBY ATTRACTIONS
  let nearbyPlaces = [];

  if (
    listing.geometry &&
    listing.geometry.coordinates &&
    listing.geometry.coordinates.length === 2
  ) {
    nearbyPlaces = await fetchNearbyPlaces(
      listing.geometry.coordinates
    );
  }

  console.log("Nearby Places:", nearbyPlaces);

  // Pass listing, bookings and nearby places to show.ejs.
  res.render("listings/show.ejs", {
    listing,
    nearbyPlaces,
    bookedDates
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

  // 1. Find the existing listing.
  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // 2. Check whether location or country has changed.
  const locationChanged =
    listing.location !== req.body.listing.location ||
    listing.country !== req.body.listing.country;

  // 3. Update basic listing details, including category.
  Object.assign(listing, req.body.listing);

  // 4. Update Trending status.
  // An unchecked checkbox is not included in the form submission.
  // Therefore, explicitly set it to false when unchecked.
  listing.isTrending = req.body.listing.isTrending === "true";

  // 5. Generate new coordinates if location or country changed.
  if (locationChanged) {
    const geometry = await geocode(
      listing.location,
      listing.country
    );

    // Do not keep old coordinates for a different location.
    listing.geometry = geometry || undefined;
  }

  // 6. Get existing images.
  const existingImages =
    listing.images && listing.images.length > 0
      ? [...listing.images]
      : listing.image && listing.image.url
        ? [listing.image]
        : [];

  // 7. Get image filenames selected for deletion.
  let deleteImages = req.body.deleteImages || [];

  if (!Array.isArray(deleteImages)) {
    deleteImages = [deleteImages];
  }

  // 8. Only delete images belonging to this listing.
  const imagesToDelete = existingImages.filter((img) =>
    deleteImages.includes(img.filename)
  );

  // 9. Keep images that were not selected for deletion.
  const remainingImages = existingImages.filter(
    (img) => !deleteImages.includes(img.filename)
  );

  // 10. Delete selected images from Cloudinary.
  if (imagesToDelete.length > 0) {
    await Promise.all(
      imagesToDelete.map((img) =>
        cloudinary.uploader.destroy(img.filename)
      )
    );
  }

  // 11. Process newly uploaded images.
  const newImages = req.files
    ? req.files.map((file) => ({
        url: file.path,
        filename: file.filename,
      }))
    : [];

  // 12. Combine remaining and newly uploaded images.
  listing.images = [...remainingImages, ...newImages];

  // 13. Keep the first image for backward compatibility.
  listing.image = listing.images[0] || undefined;

  // 14. Save all changes.
  await listing.save();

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


// const Listing = require("../models/listing.js");
// const { cloudinary } = require("../cloudConfig.js");
// const geocode = require("../utils/geocode.js");
// const fetchNearbyPlaces = require("../utils/nearbyPlaces.js");
// const Booking = require("../models/booking.js");

// // ============================================================
// // 1. INDEX - DISPLAY AND FILTER LISTINGS
// // ============================================================

// // FLOW:
// // 1. User visits /listings.
// // 2. Browser sends a GET request with optional query parameters.
// // 3. Controller extracts search and filter values from req.query.
// // 4. MongoDB filter object is created dynamically.
// // 5. Matching listings are fetched from MongoDB.
// // 6. Wishlist IDs are extracted for the logged-in user.
// // 7. Data is passed to index.ejs.
// // 8. EJS displays the filtered listings.

// module.exports.index = async (req, res) => {
//   // Extract search and filter values from URL query parameters.
//   // Example URL:
//   // /listings?search=Goa&minPrice=1000&maxPrice=5000
//   // req.query contains:
//   // {
//   //   search: "Goa",
//   //   minPrice: "1000",
//   //   maxPrice: "5000"
//   // }

//   const { search, minPrice, maxPrice, propertyType, sort, category } =
//     req.query;

//   // Create an empty MongoDB filter object.
//   // Conditions will be added dynamically depending on which filters the user selects.
//   const filter = {};

//   // --------------------------------------------------------
//   // 1. SEARCH BY TITLE, LOCATION, COUNTRY OR CATEGORY
//   // --------------------------------------------------------

//   // Check whether the search value is a non-empty string.
//   // trim() removes unnecessary spaces from the beginning and end.

//   if (typeof search === "string" && search.trim() !== "") {
//     // Escape special regular expression characters.
//     // This prevents user input from being interpreted as a regular expression pattern.
//     const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

//     // $or is a MongoDB operator.
//     // It matches a listing if ANY ONE of these conditions is true.
//     // $regex performs pattern-based searching.
//     // $options: "i" makes the search case-insensitive.
//     // Example: Searching "goa" can match "Goa Beach Resort".

//     filter.$or = [
//       { title: { $regex: safeSearch, $options: "i" } },
//       { location: { $regex: safeSearch, $options: "i" } },
//       { country: { $regex: safeSearch, $options: "i" } },
//       { category: { $regex: safeSearch, $options: "i" } },
//     ];
//   }

//   // --------------------------------------------------------
//   // 2. FILTER BY MINIMUM AND MAXIMUM PRICE
//   // --------------------------------------------------------

//   // Convert minimum price from string to number.
//   // If the value is missing or empty, assign null.

//   const min =
//     typeof minPrice === "string" && minPrice.trim() !== ""
//       ? Number(minPrice)
//       : null;

//   // Convert maximum price from string to number.
//   const max =
//     typeof maxPrice === "string" && maxPrice.trim() !== ""
//       ? Number(maxPrice)
//       : null;

//   // Validate minimum and maximum prices.
//   //
//   // Number.isFinite() checks that the value is a valid finite number.
//   // min >= 0 and max >= 0 prevent negative prices.

//   const validMin = min !== null && Number.isFinite(min) && min >= 0;
//   const validMax = max !== null && Number.isFinite(max) && max >= 0;

//   // If at least one valid price is provided, add a price condition to the MongoDB filter.

//   if (validMin || validMax) {
//     // Create an empty price filter object.
//     filter.price = {};

//     // $gte means greater than or equal to.
//     // Find properties whose price is at least the minimum price.

//     if (validMin) {
//       filter.price.$gte = min;
//     }

//     // $lte means less than or equal to.
//     // Find properties whose price does not exceed the maximum price.

//     if (validMax) {
//       filter.price.$lte = max;
//     }
//   }

//   // --------------------------------------------------------
//   // 3. FILTER BY PROPERTY TYPE
//   // --------------------------------------------------------

//   // Check whether a valid property type has been selected.
//   // "All" means the user wants to see every property type.
//   // Therefore, no propertyType condition is added in that case.

//   if (
//     typeof propertyType === "string" &&
//     propertyType.trim() !== "" &&
//     propertyType !== "All"
//   ) {
//     // Add the selected property type to the MongoDB filter.
//     filter.propertyType = propertyType;
//   }

//   // --------------------------------------------------------
//   // 4. FILTER BY CATEGORY
//   // --------------------------------------------------------

//   // Define the categories allowed by the application.
//   // This prevents unsupported category values from being used.

//   const validCategories = [
//     "Mountains",
//     "Beach",
//     "City",
//     "Camping",
//     "Arctic",
//     "Rooms",
//   ];

//   // Check whether the selected category exists in the validCategories array using includes().

//   if (typeof category === "string" && validCategories.includes(category)) {
//     // Add the selected category to the MongoDB filter.
//     filter.category = category;
//   }

//   // Trending is handled separately because it uses a boolean field named isTrending in the Listing model.

//   if (category === "Trending") {
//     filter.isTrending = true;
//   }

//   // --------------------------------------------------------
//   // 5. SORT LISTINGS
//   // --------------------------------------------------------

//   // Create an empty sorting object.
//   let sortOption = {};

//   // Sort properties by price in ascending order.
//   // 1 means ascending: lowest price comes first.

//   if (sort === "lowToHigh") {
//     sortOption = { price: 1 };

//     // Sort properties by price in descending order.
//     // -1 means descending: highest price comes first.
//   } else if (sort === "highToLow") {
//     sortOption = { price: -1 };

//     // Sort properties by MongoDB ID in descending order.
//     // This displays newer listings first.
//   } else if (sort === "newest") {
//     sortOption = { _id: -1 };
//   }

//   // --------------------------------------------------------
//   // 6. FETCH FILTERED LISTINGS
//   // --------------------------------------------------------

//   // Listing.find(filter) fetches all listings matching the conditions stored in the filter object.
//   // sort(sortOption) arranges the matching results according to the selected sorting option.

//   const allListings = await Listing.find(filter).sort(sortOption);

//   // --------------------------------------------------------
//   // 7. GET LOGGED-IN USER'S WISHLIST IDS
//   // --------------------------------------------------------

//   // Initialize an empty array for wishlist IDs.
//   // This also works for users who are not logged in.

//   let wishlistIds = [];

//   // Check whether a user is currently logged in.
//   // Passport makes the logged-in user available through req.user.

//   if (req.user) {
//     // Get the wishlist array from the user document.
//     // If wishlist does not exist, use an empty array.
//     // map() converts MongoDB ObjectIds into strings.
//     // This makes it easier to compare wishlist IDs with listing IDs in the EJS template.

//     wishlistIds = (req.user.wishlist || []).map((id) => id.toString());
//   }

//   // --------------------------------------------------------
//   // 8. RENDER LISTINGS PAGE
//   // --------------------------------------------------------

//   // Render listings/index.ejs and pass the fetched listings, wishlist IDs and selected filter values to the template.

//   res.render("listings/index.ejs", {
//     // All listings matching the selected filters.
//     allListings,

//     // IDs of properties saved in the user's wishlist.
//     wishlistIds,

//     // Pass selected filter values back to EJS.
//     // This keeps the selected search and filter values visible after the page reloads.

//     filters: {
//       search: search || "",
//       minPrice: validMin ? minPrice : "",
//       maxPrice: validMax ? maxPrice : "",
//       propertyType: propertyType || "",
//       sort: sort || "",
//       category: category || "",
//     },
//   });
// };
