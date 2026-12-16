
const User = require("../models/user");
const crypto = require("crypto");

// ============================================================
// 1. RENDER SIGNUP FORM
// ============================================================

// FLOW:
// 1. User visits /signup.
// 2. This controller renders the signup form.
// 3. User enters username, email and password.

module.exports.renderSignupForm = (req, res) => {
  // Render the signup.ejs template.
  res.render("users/signup.ejs");
};

// ============================================================
// 2. SIGNUP - REGISTER A NEW USER
// ============================================================

// FLOW:
// 1. User submits the signup form.
// 2. Extract username, email and password.
// 3. Create a new User document.
// 4. Register the user using Passport Local Mongoose.
// 5. Automatically log in the registered user.
// 6. Display success message and redirect.

module.exports.signup = async (req, res, next) => {
  try {
    // Extract all form data from req.body.
    let { username, email, password, confirmPassword } = req.body;

    // STEP 1: Check whether both passwords match.
    if (password !== confirmPassword) {
      req.flash("error", "Passwords do not match!");
      return res.redirect("/signup");
    }

    // STEP 2: Create a new User document with username and email.
    // Password is handled separately by User.register().
    const newUser = new User({ email, username });

    // STEP 3: Register the user using Passport Local Mongoose.
    // It hashes the password and saves the user in MongoDB.
    const registeredUser = await User.register(newUser, password);

    // Display registered user information for debugging.
    console.log(registeredUser);

    // STEP 4: Automatically log in the newly registered user.
    req.login(registeredUser, (err) => {

      // Forward login errors to Express error-handling middleware.
      if (err) {
        return next(err);
      }

      // Display success message.
      req.flash("success", "Welcome to Wanderlust");

      // Redirect to listings after successful registration.
      res.redirect("/listings");
    });

  } catch (e) {
    // Handle registration errors such as duplicate usernames.
    req.flash("error", e.message);
    res.redirect("/signup");
  }
};

// ============================================================
// 3. RENDER LOGIN FORM
// ============================================================

// FLOW:
// 1. User visits /login.
// 2. This controller renders the login form.
// 3. User enters username and password.

module.exports.renderLoginForm = (req, res) => {
  // Render the login.ejs template.
  res.render("users/login.ejs");
};

// ============================================================
// 4. LOGIN - HANDLE SUCCESSFUL LOGIN
// ============================================================

// FLOW:
// 1. User submits login credentials.
// 2. Passport Local authentication middleware verifies them.
// 3. If authentication succeeds, this controller executes.
// 4. Display success message.
// 5. Redirect to the originally requested page or /listings.

module.exports.login = (req, res) => {
  // Authentication has already been performed by Passport.
  req.flash("success", "Welcome back to Wanderlust");

  // Retrieve the URL the user originally wanted to access.
  let redirectUrl = res.locals.redirectUrl || "/listings";

  // Redirect the user to the intended destination.
  res.redirect(redirectUrl);
};

// ============================================================
// 5. LOGOUT - LOG OUT THE USER
// ============================================================

// FLOW:
// 1. User clicks Logout.
// 2. req.logout() removes Passport authentication.
// 3. Check whether logout produced an error.
// 4. Display success message.
// 5. Redirect to /listings.

module.exports.logout = (req, res, next) => {

  // Passport's logout() removes the authenticated user
  // from the session.
  req.logout((err) => {

    // Forward logout errors to Express error-handling middleware.
    if (err) {
      return next(err);
    }

    // Store a temporary success message.
    req.flash("success", "You are logged out!");

    // Redirect the user to the listings page.
    res.redirect("/listings");
  });
};

// ============================================================
// 6. FORGOT PASSWORD - RENDER FORM
// ============================================================

// FLOW:
// 1. User visits /forgot-password.
// 2. Display the email input form.

module.exports.renderForgotPasswordForm = (req, res) => {
  res.render("users/forgotPassword.ejs");
};

// ============================================================
// 7. FORGOT PASSWORD - GENERATE OTP
// ============================================================

// FLOW:
// 1. User submits their registered email.
// 2. Find the user in MongoDB.
// 3. Generate a random six-digit OTP.
// 4. Hash the OTP.
// 5. Store the hashed OTP and expiry time.
// 6. Display the OTP for development/testing.

module.exports.forgotPassword = async (req, res) => {

  const { email } = req.body;

  // Find user using registered email.
  const user = await User.findOne({ email });

  if (!user) {
    req.flash("error", "No account found with this email.");
    return res.redirect("/forgot-password");
  }

  // Generate a random six-digit OTP.
  const otp = crypto.randomInt(100000, 1000000).toString();

  // Hash OTP before storing it in MongoDB.
  user.resetPasswordOTP = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  // OTP expires after 5 minutes.
  user.resetPasswordOTPExpires = Date.now() + 5 * 60 * 1000;

  // Reset incorrect attempt counter.
  user.resetPasswordAttempts = 0;

  // Save OTP information in MongoDB.
  await user.save();

  // Development only: display OTP on the verification page.
  res.render("users/verifyOTP.ejs", { email, otp });
};

// ============================================================
// 8. VERIFY OTP - RENDER FORM
// ============================================================

// FLOW:
// 1. User visits /verify-otp.
// 2. Display the OTP input form.
// 3. Email is retrieved from the query string.

module.exports.renderVerifyOTPForm = (req, res) => {

  res.render("users/verifyOTP.ejs", {
    email: req.query.email,
    otp: null
  });
};

// ============================================================
// 9. VERIFY OTP
// ============================================================

// FLOW:
// 1. User submits email and OTP.
// 2. Find the user in MongoDB.
// 3. Check whether OTP exists.
// 4. Check OTP expiry.
// 5. Check maximum attempts.
// 6. Hash the entered OTP and compare it.
// 7. If correct, allow password reset.

module.exports.verifyOTP = async (req, res) => {

  const { email, otp } = req.body;

  // Find user using email.
  const user = await User.findOne({ email });

  // Check whether user and OTP exist.
  if (!user || !user.resetPasswordOTP) {
    req.flash("error", "Invalid OTP request.");
    return res.redirect("/forgot-password");
  }

  // Check whether OTP is missing an expiry or has expired.
  if (
    !user.resetPasswordOTPExpires ||
    user.resetPasswordOTPExpires <= Date.now()
  ) {

    // Clear expired OTP information.
    user.resetPasswordOTP = null;
    user.resetPasswordOTPExpires = null;
    user.resetPasswordAttempts = 0;

    await user.save();

    req.flash("error", "OTP has expired. Please request a new one.");
    return res.redirect("/forgot-password");
  }

  // Allow a maximum of five incorrect attempts.
  if (user.resetPasswordAttempts >= 5) {

    // Clear OTP after maximum attempts.
    user.resetPasswordOTP = null;
    user.resetPasswordOTPExpires = null;
    user.resetPasswordAttempts = 0;

    await user.save();

    req.flash("error", "Too many incorrect attempts. Request a new OTP.");
    return res.redirect("/forgot-password");
  }

  // Hash the OTP entered by the user.
  const hashedOTP = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  // Compare entered OTP hash with stored OTP hash.
  if (hashedOTP !== user.resetPasswordOTP) {

    // Increase incorrect attempt counter.
    user.resetPasswordAttempts += 1;

    await user.save();

    req.flash("error", "Incorrect OTP.");

    // Redirect back to OTP verification page.
    return res.redirect(
      `/verify-otp?email=${encodeURIComponent(email)}`
    );
  }

  // OTP verified successfully.
  // Store user ID in the session.
  req.session.resetUserId = user._id.toString();

  // Password reset permission expires after 10 minutes.
  req.session.resetPasswordExpires = Date.now() + 10 * 60 * 1000;

  // OTP is single-use.
  user.resetPasswordOTP = null;
  user.resetPasswordOTPExpires = null;
  user.resetPasswordAttempts = 0;

  await user.save();

  // Redirect user to new password form.
  res.redirect("/reset-password");
};

// ============================================================
// 10. RESET PASSWORD - RENDER FORM
// ============================================================

// FLOW:
// 1. User visits /reset-password.
// 2. Check whether OTP was verified.
// 3. Check whether reset permission is still valid.
// 4. Display the new password form.

module.exports.renderResetPasswordForm = (req, res) => {

  // Check whether reset session exists and has not expired.
  if (
    !req.session.resetUserId ||
    !req.session.resetPasswordExpires ||
    req.session.resetPasswordExpires <= Date.now()
  ) {

    // Remove invalid or expired reset permission.
    delete req.session.resetUserId;
    delete req.session.resetPasswordExpires;

    req.flash("error", "Please verify your OTP again.");
    return res.redirect("/forgot-password");
  }

  // Render reset password page.
  res.render("users/resetPassword.ejs");
};

// ============================================================
// 11. RESET PASSWORD - SAVE NEW PASSWORD
// ============================================================

// FLOW:
// 1. User submits new password and confirmation.
// 2. Check reset permission in session.
// 3. Check whether passwords match.
// 4. Check minimum password length.
// 5. Find user in MongoDB.
// 6. Update password using Passport Local Mongoose.
// 7. Clear reset session.
// 8. Redirect to login.

module.exports.resetPassword = async (req, res) => {

  const { password, confirmPassword } = req.body;

  // Check whether OTP was verified and reset permission is valid.
  if (
    !req.session.resetUserId ||
    !req.session.resetPasswordExpires ||
    req.session.resetPasswordExpires <= Date.now()
  ) {

    // Remove invalid or expired reset permission.
    delete req.session.resetUserId;
    delete req.session.resetPasswordExpires;

    req.flash("error", "Please verify your OTP again.");
    return res.redirect("/forgot-password");
  }

  // Check whether both passwords match.
  if (password !== confirmPassword) {
    req.flash("error", "Passwords do not match!");
    return res.redirect("/reset-password");
  }

  // Check minimum password length on the server.
  if (!password || password.length < 8) {
    req.flash("error", "Password must contain at least 8 characters.");
    return res.redirect("/reset-password");
  }

  // Find user using the ID stored in the session.
  const user = await User.findById(req.session.resetUserId);

  if (!user) {

    // Clear reset session if user does not exist.
    delete req.session.resetUserId;
    delete req.session.resetPasswordExpires;

    req.flash("error", "User not found.");
    return res.redirect("/forgot-password");
  }

  // Update password using Passport Local Mongoose.
  // It automatically hashes the new password.
  await user.setPassword(password);

  // Save updated user document.
  await user.save();

  // Remove temporary reset permission.
  delete req.session.resetUserId;
  delete req.session.resetPasswordExpires;

  // Display success message.
  req.flash("success", "Password reset successfully! Please log in.");

  // Redirect user to login page.
  res.redirect("/login");
};
