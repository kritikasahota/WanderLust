
const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const passport = require("passport");

const { saveRedirectUrl } = require("../middleware.js");
const userController = require("../controllers/users.js");

// ============================================================
// 1. FORGOT PASSWORD + OTP VERIFICATION ROUTES
// ============================================================

// Display forgot password form.
router.get(
  "/forgot-password",
  userController.renderForgotPasswordForm
);

// Generate OTP.
router.post(
  "/forgot-password",
  wrapAsync(userController.forgotPassword)
);

// Display OTP verification form.
router.get(
  "/verify-otp",
  userController.renderVerifyOTPForm
);

// Verify submitted OTP.
router.post(
  "/verify-otp",
  wrapAsync(userController.verifyOTP)
);

// Display new password form after OTP verification.
router.get(
  "/reset-password",
  userController.renderResetPasswordForm
);

// Save the new password.
router.post(
  "/reset-password",
  wrapAsync(userController.resetPassword)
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
