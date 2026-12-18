const User = require("../models/user.js");
const Listing = require("../models/listing.js");

// User model is used to access and update the logged-in user's wishlist.
// Listing model is used to check whether a listing exists.

// ============================================================
// 1. TOGGLE LISTING IN WISHLIST
// ============================================================

// FLOW:
// 1. User clicks the wishlist heart button.
// 2. Get the listing ID from the URL.
// 3. Find the listing in MongoDB.
// 4. Find the logged-in user.
// 5. Check whether the listing is already saved.
// 6. If saved, remove it from the wishlist.
// 7. Otherwise, add it to the wishlist.
// 8. Save the updated user document.
// 9. Redirect to the listings page.

module.exports.addToWishlist = async (req, res) => {
  // Extract the listing ID from the route parameter.
  // Example: /wishlist/12345
  const { id } = req.params;

  // STEP 1: Find the listing using its ID.
  // This ensures that the listing the user wants to save actually exists.
  const listing = await Listing.findById(id);

  // If the listing does not exist, display an error message.
  if (!listing) {
    req.flash("error", "Listing not found!");

    // Stop execution and redirect to the listings page.
    return res.redirect("/listings");
  }

  // STEP 2: Find the currently logged-in user in MongoDB.
  // req.user is provided by Passport after successful authentication.
  // We use its _id to retrieve the complete User document.
  const user = await User.findById(req.user._id);

  // Check whether the user exists.
  if (!user) {
    req.flash("error", "User not found!");
    return res.redirect("/listings");
  }

  // STEP 3: Check whether the listing is already present in the wishlist.
  // user.wishlist contains an array of Listing ObjectIds.
  //
  // some() checks whether at least one array element satisfies the condition.
  // equals() compares MongoDB ObjectIds correctly.
  //
  // If the listing ID is found, alreadySaved becomes true.
  // Otherwise, it becomes false.
  const alreadySaved = (user.wishlist || []).some((savedId) =>
    savedId.equals(listing._id),
  );

  // STEP 4: If the listing is already saved, remove it.
  if (alreadySaved) {
    // filter() creates a new array containing all IDs
    // except the ID of the listing being removed.
    //
    // The ! operator keeps IDs that do NOT match the selected listing.
    user.wishlist = user.wishlist.filter(
      (savedId) => !savedId.equals(listing._id),
    );

    // Save the updated wishlist in MongoDB.
    await user.save();

    // Display a success message.
    req.flash("success", "Listing removed from wishlist!");
  } else {
    // STEP 5: If the listing is not saved, add its ID to the wishlist.
    // push() adds the listing ObjectId to the wishlist array.
    user.wishlist.push(listing._id);

    // Save the updated user document in MongoDB.
    await user.save();

    // Display a success message.
    req.flash("success", "Listing added to wishlist!");
  }

  // STEP 6: Redirect the user to the listings page.
  res.redirect("/listings");
};

// ============================================================
// 2. REMOVE LISTING FROM WISHLIST
// ============================================================

// FLOW:
// 1. User clicks the remove button on the wishlist page.
// 2. Get the listing ID from the URL.
// 3. Find the user and remove that ID from the wishlist.
// 4. Display a success message.
// 5. Redirect to the wishlist page.

module.exports.removeFromWishlist = async (req, res) => {
  // Extract the listing ID from the URL.
  const { id } = req.params;

  // Remove the listing ID from the user's wishlist.
  // findByIdAndUpdate() finds the user using their ID and updates the document.
  // $pull is a MongoDB update operator.
  // It removes all matching values from an array.
  // Here, it removes the listing ID from the wishlist array.
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { wishlist: id },
  });

  // Display a success message after removal.
  req.flash("success", "Listing removed from wishlist!");

  // Redirect the user back to their wishlist page.
  res.redirect("/wishlist");
};

// ============================================================
// 3. DISPLAY USER WISHLIST
// ============================================================

// FLOW:
// 1. User visits /wishlist.
// 2. Find the logged-in user in MongoDB.
// 3. Populate the wishlist with complete listing documents.
// 4. Remove deleted or missing listings.
// 5. Pass the wishlist data to the EJS page.
// 6. Render the wishlist page.

module.exports.showWishlist = async (req, res) => {
  // STEP 1: Find the currently logged-in user.
  // req.user._id identifies the user authenticated by Passport.
  const user = await User.findById(req.user._id)

    // Populate replaces the Listing ObjectIds stored in wishlist
    // with the complete corresponding Listing documents.
    // Without populate(), we would only have listing IDs.
    // With populate(), we can access title, price, images, location, etc.
    .populate("wishlist");

  // STEP 2: Remove any missing listings.
  // filter(Boolean) removes null and undefined values.
  // This can happen if a listing was deleted from the database but its ID still exists in the user's wishlist.
  const wishlist = (user.wishlist || []).filter(Boolean);

  // STEP 3: Render the wishlist EJS page.
  // Pass the populated listing documents to the template.
  // The EJS page can now display listing details and images.
  res.render("listings/wishlist.ejs", {
    wishlist,
  });
};
