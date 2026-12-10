// Importing Express.
const express = require("express");

// Creating a router for user-related routes.
// This router keeps signup, login and logout routes separate from the main app.js file.
const router = express.Router();

// Importing wrapAsync.
// It catches errors from asynchronous controller functions and forwards them to Express error-handling middleware.
const wrapAsync = require("../utils/wrapAsync.js");

// Importing Passport for authentication.
// Passport checks the username and password during login.
const passport = require("passport");

// Importing middleware that saves the URL
// the user originally wanted to visit before being redirected to login.
const { saveRedirectUrl } = require("../middleware.js");

// Importing user controller functions.
// These functions contain signup, login and logout logic.
const userController = require("../controllers/users.js");

// ============================================================
// 1. SIGNUP ROUTES
// ============================================================

// Both routes use the same URL: /signup
router
  .route("/signup")

  // GET /signup
  // Displays the registration form to the user.
  .get(userController.renderSignupForm)

  // POST /signup
  // Runs when the user submits the signup form.
  .post(
    // Handles errors from the asynchronous signup controller.
    wrapAsync(userController.signup),
  );

// ============================================================
// 2. LOGIN ROUTES
// ============================================================

// Both routes use the same URL: /login
router
  .route("/login")

  // GET /login
  // Displays the login form.
  .get(userController.renderLoginForm)

  // POST /login
  // Runs when the user submits their username and password.
  .post(
    // STEP 1: SAVE THE ORIGINAL URL
    // If the user was redirected to login while accessing a protected page, this middleware saves that URL.
    saveRedirectUrl,

    // STEP 2: PASSPORT AUTHENTICATION
    // Passport's local strategy checks the submitted credentials.
    passport.authenticate("local", {
      // If authentication fails, redirect to the login page.
      failureRedirect: "/login",

      // Displays a flash message when authentication fails.
      failureFlash: true,
    }),

    // STEP 3: LOGIN CONTROLLER
    // Runs after successful authentication.
    // It displays a success message and redirects the user to the originally requested page or /listings.
    userController.login,
  );

// ============================================================
// 3. LOGOUT ROUTE
// ============================================================

// POST /logout
// Runs when the user submits the logout form.
// POST is appropriate because logout changes the user's authentication session.
router.post(
  "/logout",

  // Calls the logout controller.
  // Passport's req.logout() removes the user's login session.
  userController.logout,
);

module.exports = router;
