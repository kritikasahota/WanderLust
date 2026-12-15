
const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const passport = require("passport");

const { saveRedirectUrl } = require("../middleware.js");
const userController = require("../controllers/users.js");

// ============================================================
// 1. FORGOT PASSWORD ROUTES
// ============================================================

// GET /forgot-password
// Displays the forgot password form.
router.get(
  "/forgot-password",
  userController.renderForgotPasswordForm
);

// POST /forgot-password
// Handles the password reset request and sends the email.
router.post(
  "/forgot-password",
  wrapAsync(userController.forgotPassword)
);

// ============================================================
// 2. SIGNUP ROUTES
// ============================================================

router
  .route("/signup")
  .get(userController.renderSignupForm)
  .post(wrapAsync(userController.signup));

// ============================================================
// 3. LOGIN ROUTES
// ============================================================

router
  .route("/login")
  .get(userController.renderLoginForm)
  .post(
    saveRedirectUrl,
    passport.authenticate("local", {
      failureRedirect: "/login",
      failureFlash: true,
    }),
    userController.login
  );

// ============================================================
// 4. LOGOUT ROUTE
// ============================================================

router.post("/logout", userController.logout);

module.exports = router;
