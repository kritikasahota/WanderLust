const Listing = require("../models/listing.js");
const { cloudinary } = require("../cloudConfig.js");
const geocode = require("../utils/geocode.js");
const fetchNearbyPlaces = require("../utils/nearbyPlaces.js");
const Booking = require("../models/booking.js");

// ============================================================
// 1. INDEX - DISPLAY AND FILTER LISTINGS
// ============================================================

// FLOW:
// 1. User visits /listings.
// 2. Browser sends a GET request with optional query parameters.
// 3. Controller extracts search and filter values from req.query.
// 4. MongoDB filter object is created dynamically.
// 5. Matching listings are fetched from MongoDB.
// 6. Wishlist IDs are extracted for the logged-in user.
// 7. Data is passed to index.ejs.
// 8. EJS displays the filtered listings.

module.exports.index = async (req, res) => {
  // Extract search and filter values from URL query parameters.
  // Example URL:
  // /listings?search=Goa&minPrice=1000&maxPrice=5000
  // req.query contains:
  // {
  //   search: "Goa",
  //   minPrice: "1000",
  //   maxPrice: "5000"
  // }

  const { search, minPrice, maxPrice, propertyType, sort, category } =
    req.query;

  // Create an empty MongoDB filter object.
  // Conditions will be added dynamically depending on which filters the user selects.
  const filter = {};

  // --------------------------------------------------------
  // 1. SEARCH BY TITLE, LOCATION, COUNTRY OR CATEGORY
  // --------------------------------------------------------

  // Check whether the search value is a non-empty string.
  // trim() removes unnecessary spaces from the beginning and end.

  if (typeof search === "string" && search.trim() !== "") {
    // Escape special regular expression characters.
    // This prevents user input from being interpreted as a regular expression pattern.
    const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // $or is a MongoDB operator.
    // It matches a listing if ANY ONE of these conditions is true.
    // $regex performs pattern-based searching.
    // $options: "i" makes the search case-insensitive.
    // Example: Searching "goa" can match "Goa Beach Resort".

    filter.$or = [
      { title: { $regex: safeSearch, $options: "i" } },
      { location: { $regex: safeSearch, $options: "i" } },
      { country: { $regex: safeSearch, $options: "i" } },
      { category: { $regex: safeSearch, $options: "i" } },
    ];
  }

  // --------------------------------------------------------
  // 2. FILTER BY MINIMUM AND MAXIMUM PRICE
  // --------------------------------------------------------

  // Convert minimum price from string to number.
  // If the value is missing or empty, assign null.

  const min =
    typeof minPrice === "string" && minPrice.trim() !== ""
      ? Number(minPrice)
      : null;

  // Convert maximum price from string to number.
  const max =
    typeof maxPrice === "string" && maxPrice.trim() !== ""
      ? Number(maxPrice)
      : null;

  // Validate minimum and maximum prices.
  //
  // Number.isFinite() checks that the value is a valid finite number.
  // min >= 0 and max >= 0 prevent negative prices.

  const validMin = min !== null && Number.isFinite(min) && min >= 0;
  const validMax = max !== null && Number.isFinite(max) && max >= 0;

  // If at least one valid price is provided, add a price condition to the MongoDB filter.

  if (validMin || validMax) {
    // Create an empty price filter object.
    filter.price = {};

    // $gte means greater than or equal to.
    // Find properties whose price is at least the minimum price.

    if (validMin) {
      filter.price.$gte = min;
    }

    // $lte means less than or equal to.
    // Find properties whose price does not exceed the maximum price.

    if (validMax) {
      filter.price.$lte = max;
    }
  }

  // --------------------------------------------------------
  // 3. FILTER BY PROPERTY TYPE
  // --------------------------------------------------------

  // Check whether a valid property type has been selected.
  // "All" means the user wants to see every property type.
  // Therefore, no propertyType condition is added in that case.

  if (
    typeof propertyType === "string" &&
    propertyType.trim() !== "" &&
    propertyType !== "All"
  ) {
    // Add the selected property type to the MongoDB filter.
    filter.propertyType = propertyType;
  }

  // --------------------------------------------------------
  // 4. FILTER BY CATEGORY
  // --------------------------------------------------------

  // Define the categories allowed by the application.
  // This prevents unsupported category values from being used.

  const validCategories = [
    "Mountains",
    "Beach",
    "City",
    "Camping",
    "Arctic",
    "Rooms",
  ];

  // Check whether the selected category exists in the validCategories array using includes().

  if (typeof category === "string" && validCategories.includes(category)) {
    // Add the selected category to the MongoDB filter.
    filter.category = category;
  }

  // Trending is handled separately because it uses a boolean field named isTrending in the Listing model.

  if (category === "Trending") {
    filter.isTrending = true;
  }

  // --------------------------------------------------------
  // 5. SORT LISTINGS
  // --------------------------------------------------------

  // Create an empty sorting object.
  let sortOption = {};

  // Sort properties by price in ascending order.
  // 1 means ascending: lowest price comes first.

  if (sort === "lowToHigh") {
    sortOption = { price: 1 };

    // Sort properties by price in descending order.
    // -1 means descending: highest price comes first.
  } else if (sort === "highToLow") {
    sortOption = { price: -1 };

    // Sort properties by MongoDB ID in descending order.
    // This displays newer listings first.
  } else if (sort === "newest") {
    sortOption = { _id: -1 };
  }

  // --------------------------------------------------------
  // 6. FETCH FILTERED LISTINGS
  // --------------------------------------------------------

  // Listing.find(filter) fetches all listings matching the conditions stored in the filter object.
  // sort(sortOption) arranges the matching results according to the selected sorting option.

  const allListings = await Listing.find(filter).sort(sortOption);

  // --------------------------------------------------------
  // 7. GET LOGGED-IN USER'S WISHLIST IDS
  // --------------------------------------------------------

  // Initialize an empty array for wishlist IDs.
  // This also works for users who are not logged in.

  let wishlistIds = [];

  // Check whether a user is currently logged in.
  // Passport makes the logged-in user available through req.user.

  if (req.user) {
    // Get the wishlist array from the user document.
    // If wishlist does not exist, use an empty array.
    // map() converts MongoDB ObjectIds into strings.
    // This makes it easier to compare wishlist IDs with listing IDs in the EJS template.

    wishlistIds = (req.user.wishlist || []).map((id) => id.toString());
  }

  // --------------------------------------------------------
  // 8. RENDER LISTINGS PAGE
  // --------------------------------------------------------

  // Render listings/index.ejs and pass the fetched listings, wishlist IDs and selected filter values to the template.

  res.render("listings/index.ejs", {
    // All listings matching the selected filters.
    allListings,

    // IDs of properties saved in the user's wishlist.
    wishlistIds,

    // Pass selected filter values back to EJS.
    // This keeps the selected search and filter values visible after the page reloads.

    filters: {
      search: search || "",
      minPrice: validMin ? minPrice : "",
      maxPrice: validMax ? maxPrice : "",
      propertyType: propertyType || "",
      sort: sort || "",
      category: category || "",
    },
  });
};
