
const User = require("../models/user.js");
const Listing = require("../models/listing.js");

// ============================================================
// 1. TOGGLE LISTING IN WISHLIST
// ============================================================

module.exports.addToWishlist = async (req, res) => {
  const { id } = req.params;

  // Find the listing the user wants to add or remove.
  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Find the logged-in user.
  const user = await User.findById(req.user._id);

  if (!user) {
    req.flash("error", "User not found!");
    return res.redirect("/listings");
  }

  // Check whether this listing is already saved.
  const alreadySaved = (user.wishlist || []).some((savedId) =>
    savedId.equals(listing._id)
  );

  if (alreadySaved) {
    // If already saved, remove it.
    user.wishlist = user.wishlist.filter(
      (savedId) => !savedId.equals(listing._id)
    );

    await user.save();

    req.flash("success", "Listing removed from wishlist!");
  } else {
    // If not saved, add it.
    user.wishlist.push(listing._id);

    await user.save();

    req.flash("success", "Listing added to wishlist!");
  }

  // Return to the listings page.
  res.redirect("/listings");
};


// ============================================================
// 2. REMOVE LISTING FROM WISHLIST
// ============================================================

module.exports.removeFromWishlist = async (req, res) => {
  const { id } = req.params;

  // Remove the listing ID from the user's wishlist.
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { wishlist: id },
  });

  req.flash("success", "Listing removed from wishlist!");
  res.redirect("/wishlist");
};


// ============================================================
// 3. DISPLAY USER WISHLIST
// ============================================================

module.exports.showWishlist = async (req, res) => {
  // Find the logged-in user and populate saved listings.
  const user = await User.findById(req.user._id)
    .populate("wishlist");

  // Remove any deleted listings that could not be populated.
  const wishlist = (user.wishlist || []).filter(Boolean);

  // Pass saved listings to the EJS page.
  res.render("listings/wishlist.ejs", {
    wishlist,
  });
};
