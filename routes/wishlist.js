const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const wishlistController = require("../controllers/wishlist.js");

// ============================================================
// 1. GET ROUTE - DISPLAY USER WISHLIST
// ============================================================

// Full URL: GET /wishlist
// This route displays all listings saved by the logged-in user.
// Middleware execution order:
//
// 1. isLoggedIn
//    Checks whether the user is authenticated.
//    If the user is not logged in, redirects to the login page.
//
// 2. wrapAsync
//    Handles errors from the asynchronous controller function
//    and forwards them to centralized error-handling middleware.
//
// 3. showWishlist
//    Fetches the user's saved listings from MongoDB
//    and displays them on the wishlist page.

router.get("/", isLoggedIn, wrapAsync(wishlistController.showWishlist));

// ============================================================
// 2. POST ROUTE - ADD LISTING TO WISHLIST
// ============================================================

// Full URL: POST /wishlist/:id
// This route adds a particular listing to the logged-in user's wishlist.
// :id represents the listing ID received from the URL.
// It can be accessed inside the controller using req.params.id.
// Middleware execution order:
//
// 1. isLoggedIn
//    Ensures that only logged-in users can add listings.
//
// 2. wrapAsync
//    Handles asynchronous errors from the controller.
//
// 3. addToWishlist
//    Finds the listing and user, then adds the listing ID
//    to the user's wishlist in MongoDB.

router.post("/:id", isLoggedIn, wrapAsync(wishlistController.addToWishlist));

// ============================================================
// 3. DELETE ROUTE - REMOVE LISTING FROM WISHLIST
// ============================================================

// Full URL: DELETE /wishlist/:id
// This route removes a particular listing from the user's wishlist.
// :id represents the listing ID that needs to be removed.
// Middleware execution order:
//
// 1. isLoggedIn
//    Ensures that only authenticated users can remove listings.
//
// 2. wrapAsync
//    Forwards asynchronous errors to Express error-handling middleware.
//
// 3. removeFromWishlist
//    Removes the specified listing ID from the user's wishlist
//    and updates the user document in MongoDB.

router.delete(
  "/:id",
  isLoggedIn,
  wrapAsync(wishlistController.removeFromWishlist),
);


module.exports = router;
