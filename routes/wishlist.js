const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const wishlistController = require("../controllers/wishlist.js");

// DISPLAY USER WISHLIST
router.get(
  "/",
  isLoggedIn,
  wrapAsync(wishlistController.showWishlist)
);

// ADD LISTING TO WISHLIST
router.post(
  "/:id",
  isLoggedIn,
  wrapAsync(wishlistController.addToWishlist)
);

// REMOVE LISTING FROM WISHLIST
router.delete(
  "/:id",
  isLoggedIn,
  wrapAsync(wishlistController.removeFromWishlist)
);

module.exports = router;