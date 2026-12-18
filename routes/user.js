const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");

// Import Passport.js.
// Passport is used to handle user authentication.
const passport = require("passport");

// Import saveRedirectUrl middleware.
// It saves the originally requested URL in the session so the user can be redirected there after successful login.
const { saveRedirectUrl } = require("../middleware.js");

const userController = require("../controllers/users.js");

// ============================================================
// 1. FORGOT PASSWORD + OTP VERIFICATION ROUTES
// ============================================================

// ------------------------------------------------------------
// GET ROUTE - DISPLAY FORGOT PASSWORD FORM
// ------------------------------------------------------------

// GET /forgot-password
// Displays the form where the user enters their registered email.
router.get("/forgot-password", userController.renderForgotPasswordForm);

// ------------------------------------------------------------
// POST ROUTE - GENERATE OTP
// ------------------------------------------------------------

// POST /forgot-password
// Receives the user's email and generates a password-reset OTP.
// wrapAsync handles any asynchronous errors that occur inside the forgotPassword controller.
router.post("/forgot-password", wrapAsync(userController.forgotPassword));

// ------------------------------------------------------------
// GET ROUTE - DISPLAY OTP VERIFICATION FORM
// ------------------------------------------------------------

// GET /verify-otp
// Displays the form where the user enters the OTP received for password verification.
router.get("/verify-otp", userController.renderVerifyOTPForm);

// ------------------------------------------------------------
// POST ROUTE - VERIFY SUBMITTED OTP
// ------------------------------------------------------------

// POST /verify-otp
// Receives the OTP entered by the user and verifies it.
// The controller checks whether the OTP is correct, has not expired and has not exceeded the allowed attempts.
router.post("/verify-otp", wrapAsync(userController.verifyOTP));

// ------------------------------------------------------------
// GET ROUTE - DISPLAY NEW PASSWORD FORM
// ------------------------------------------------------------

// GET /reset-password
// Displays the form where the user can enter a new password.
// The controller checks whether the user has successfully verified the OTP before displaying the form.
router.get("/reset-password", userController.renderResetPasswordForm);

// ------------------------------------------------------------
// POST ROUTE - SAVE NEW PASSWORD
// ------------------------------------------------------------

// POST /reset-password
// Receives the new password and updates the user's password after successful OTP verification.
// wrapAsync forwards asynchronous errors to error middleware.
router.post("/reset-password", wrapAsync(userController.resetPassword));

// ============================================================
// 2. SIGNUP ROUTES
// ============================================================

// Use route() to define GET and POST methods for the same URL: /signup.
// GET  -> Displays the signup form.
// POST -> Receives signup details and creates a new user.
// wrapAsync handles errors from the asynchronous signup controller.
router
  .route("/signup")
  .get(userController.renderSignupForm)
  .post(wrapAsync(userController.signup));

// ============================================================
// 3. LOGIN ROUTES
// ============================================================

// Use route() to define GET and POST methods for the same URL: /login.
// GET -> Displays the login form.
// POST -> Authenticates the user using Passport's Local Strategy.
router
  .route("/login")
  .get(userController.renderLoginForm)
  .post(
    // 1. SAVE ORIGINAL REQUESTED URL
    // Store the URL the user originally wanted to access.
    // After login, the user can be redirected to that URL.
    saveRedirectUrl,

    // 2. PASSPORT LOCAL AUTHENTICATION
    // passport.authenticate("local") uses the Local Strategy to verify the submitted username and password.
    passport.authenticate("local", {
      // If authentication fails, redirect the user to the login page.
      failureRedirect: "/login",

      // Display an error message using connect-flash
      // if authentication fails.
      failureFlash: true,
    }),

    // 3. LOGIN CONTROLLER
    // If authentication succeeds, Passport establishes the login session and passes control to this controller.
    // The controller handles the successful login response and redirects the user to the appropriate page.
    userController.login,
  );

// ============================================================
// 4. LOGOUT ROUTE
// ============================================================

// POST /logout
// Logs out the currently authenticated user.
// The logout controller uses Passport's logout functionality to terminate the user's authenticated session.
router.post("/logout", userController.logout);


module.exports = router;
