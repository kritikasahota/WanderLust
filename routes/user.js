const express = require("express");

// Creating an Express router.
// This router handles all user-related routes such as signup, login and logout.
const router = express.Router();

// Importing the User model.
// Used to create new users and interact with the users collection in MongoDB.
const User = require("../models/user.js");

// Importing wrapAsync.
// It catches errors from asynchronous route handlers and forwards them to Express error handling.
const wrapAsync = require("../utils/wrapAsync.js");

// Importing Passport.
// Passport handles user authentication (checking whether a user is valid).
const passport = require("passport");

// Importing saveRedirectUrl middleware.
// It retrieves the URL the user originally wanted to visit before being redirected to login.
const { saveRedirectUrl } = require("../middleware.js");

// ============================================================
// 1. SIGNUP ROUTE - DISPLAY SIGNUP FORM
// ============================================================

// GET ROUTE: Displays the signup page.
// When the user visits /signup, Express renders the signup EJS template.
router.get("/signup", (req, res) => {
  res.render("users/signup.ejs");
});

// ============================================================
// 2. SIGNUP ROUTE - REGISTER A NEW USER
// ============================================================

// POST ROUTE: Receives signup form data and creates a new user.
// FLOW:
// 1. User submits the signup form.
// 2. Form data is available through req.body.
// 3. A new User object is created.
// 4. User.register() registers the user and securely handles the password.
// 5. req.login() logs the newly registered user in.
// 6. A success flash message is stored.
// 7. User is redirected to /listings.

router.post(
  "/signup",
  wrapAsync(async (req, res) => {
    try {
      // Extracting username, email and password from the signup form.
      let { username, email, password } = req.body;

      // Creating a new User object.
      // The password is not passed here because passport-local-mongoose handles password hashing through User.register().
      const newUser = new User({ email, username });

      // Registering the user in MongoDB.
      // User.register() stores the user and securely hashes the password.
      const registeredUser = await User.register(newUser, password);

      // Displaying the registered user's details in the terminal.
      console.log(registeredUser);

      // Automatically logging in the newly registered user.
      // This creates the login session for the user.
      req.login(registeredUser, (err) => {
        if(err){
          // If login fails, forward the error to Express error handling.
          return next(err);
        }

        // Storing a success message in the session using connect-flash.
        req.flash("success", "Welcome to Wanderlust");

        // Redirecting the newly registered user to the listings page.
        res.redirect("/listings");
      });
    } catch (e) {
      // If registration fails, store the error message.
      req.flash("error", e.message);

      // Redirecting back to the signup page.
      res.redirect("/signup");
    }
  }),
);

// ============================================================
// 3. LOGIN ROUTE - DISPLAY LOGIN FORM
// ============================================================

// GET ROUTE: Displays the login page.
// When the user visits /login, Express renders the login EJS template.
router.get("/login", (req, res) => {
  res.render("users/login.ejs");
});

// ============================================================
// 4. LOGIN ROUTE - AUTHENTICATE USER
// ============================================================

// POST ROUTE: Checks the user's login credentials.
// FLOW:
// 1. User submits email/username and password.
// 2. saveRedirectUrl restores the URL the user originally wanted to visit.
// 3. passport.authenticate("local") checks the credentials.
// 4. If authentication fails, user is redirected to /login.
// 5. If authentication succeeds, Passport creates the login session.
// 6. A success flash message is stored.
// 7. User is redirected to the original URL or /listings.

router.post(
  "/login",

  // Saving the original URL before authentication.
  saveRedirectUrl,

  // Passport's local strategy checks the submitted credentials.
  passport.authenticate("local", {
    // If authentication fails, redirect to the login page.
    failureRedirect: "/login",

    // Automatically creates a flash message when authentication fails.
    failureFlash: true,
  }),

  // This handler runs only after successful authentication.
  async (req, res) => {
    // Storing a success message.
    req.flash("success", "Welcome back to Wanderlust");

    // Getting the original URL from res.locals.
    // If there is no saved URL, redirect to /listings.
    let redirectUrl = res.locals.redirectUrl || "/listings";

    // Redirecting the user to the original page or listings page.
    res.redirect(redirectUrl);
  },
);

// ============================================================
// 5. LOGOUT ROUTE - LOG OUT THE USER
// ============================================================

// GET ROUTE: Logs out the currently authenticated user.
// FLOW:
// 1. User visits /logout.
// 2. req.logout() removes the user's login session.
// 3. A success flash message is stored.
// 4. User is redirected to /listings.

router.get("/logout", (req, res) => {

    // Passport's logout method removes the authenticated user from the session.
    req.logout((err) => {
        if(err) {
            // If logout fails, forward the error to Express error handling.
            return next(err);
        }

        // Storing a success message after logout.
        req.flash("success", "You are logged out!");

        // Redirecting the user to the listings page.
        res.redirect("/listings");
    });
});


module.exports = router;
