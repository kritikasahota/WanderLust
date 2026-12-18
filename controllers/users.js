const User = require("../models/user");
const crypto = require("crypto");

// User model is used to interact with the users collection in MongoDB.
// Crypto module is used to generate and hash OTPs securely.

// ============================================================
// 1. RENDER SIGNUP FORM
// ============================================================

// FLOW:
// 1. User visits /signup.
// 2. This controller renders the signup form.
// 3. User enters username, email and password.

module.exports.renderSignupForm = (req, res) => {
  // Render the signup.ejs template.
  // The user can enter their registration details on this page.
  res.render("users/signup.ejs");
};

// ============================================================
// 2. SIGNUP - REGISTER A NEW USER
// ============================================================

// FLOW:
// 1. User submits the signup form.
// 2. Extract username, email, password and confirmPassword.
// 3. Check whether both passwords match.
// 4. Create a new User document.
// 5. Register the user using Passport Local Mongoose.
// 6. Automatically log in the registered user.
// 7. Display a success message and redirect.

module.exports.signup = async (req, res, next) => {
  try {
    // Extract registration data submitted through the signup form.
    // req.body contains the data sent by the user.
    let { username, email, password, confirmPassword } = req.body;

    // STEP 1: Check whether the entered passwords match.
    if (password !== confirmPassword) {
      // Store an error message temporarily using connect-flash.
      req.flash("error", "Passwords do not match!");

      // Stop further execution and redirect to signup page.
      return res.redirect("/signup");
    }

    // STEP 2: Create a new User document.
    // Username and email are passed to the User model.
    // Password is handled separately by User.register().
    const newUser = new User({ email, username });

    // STEP 3: Register the user using Passport Local Mongoose.
    // User.register() automatically:
    // - Generates a salt.
    // - Hashes the password.
    // - Stores the user in MongoDB.
    // We do not manually store the plain-text password.
    const registeredUser = await User.register(newUser, password);

    // Display registered user information for debugging.
    console.log(registeredUser);

    // STEP 4: Automatically log in the newly registered user.
    // req.login() is provided by Passport.
    // It establishes the user's authenticated session.
    req.login(registeredUser, (err) => {
      // If login fails, pass the error to Express error-handling middleware.
      if (err) {
        return next(err);
      }

      // Store a temporary success message.
      req.flash("success", "Welcome to Wanderlust");

      // Redirect the newly registered user to the listings page.
      res.redirect("/listings");
    });
  } catch (e) {
    // Handle registration errors.
    // For example, username already exists or validation fails.
    req.flash("error", e.message);

    // Redirect back to signup page.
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
// 4. Display a success message.
// 5. Redirect to the originally requested page or /listings.

module.exports.login = (req, res) => {
  // Display a temporary success message after login.
  req.flash("success", "Welcome back to Wanderlust");

  // Get the URL the user originally wanted to access.
  // If no original URL exists, redirect to /listings.
  let redirectUrl = res.locals.redirectUrl || "/listings";

  // Remove the saved redirect URL from the session.
  // This prevents an old redirect URL from being reused later.
  delete req.session.redirectUrl;

  // Redirect the user to the originally requested page.
  res.redirect(redirectUrl);
};

// ============================================================
// 5. LOGOUT - LOG OUT THE USER
// ============================================================

// FLOW:
// 1. User clicks Logout.
// 2. req.logout() removes Passport authentication.
// 3. Check whether logout produced an error.
// 4. Display a success message.
// 5. Redirect to /listings.

module.exports.logout = (req, res, next) => {
  // Passport's logout() removes the authenticated user from the current session.
  req.logout((err) => {
    // If logout fails, forward the error to Express error-handling middleware.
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
// 3. User enters their registered email address.

module.exports.renderForgotPasswordForm = (req, res) => {
  // Render the forgot password form.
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
  // Extract the email entered by the user.
  const { email } = req.body;

  // Find the user whose email matches the submitted email.
  const user = await User.findOne({ email });

  // Check whether an account exists with this email.
  if (!user) {
    // Display an error message if no account is found.
    req.flash("error", "No account found with this email.");

    return res.redirect("/forgot-password");
  }

  // STEP 1: Generate a random six-digit OTP.
  // crypto.randomInt() generates a number from 100000 to 999999.
  // toString() converts the number into a string.
  const otp = crypto.randomInt(100000, 1000000).toString();

  // STEP 2: Hash the OTP before storing it in MongoDB.
  // SHA-256 converts the OTP into a fixed-length hash.
  // This means the original OTP is not stored directly.
  user.resetPasswordOTP = crypto.createHash("sha256").update(otp).digest("hex");

  // STEP 3: Set the OTP expiry time to five minutes.
  // Date.now() returns the current time in milliseconds.
  // 5 * 60 * 1000 represents five minutes in milliseconds.
  user.resetPasswordOTPExpires = Date.now() + 5 * 60 * 1000;

  // Reset the incorrect OTP attempt counter.
  // The user gets a fresh attempt limit for the new OTP.
  user.resetPasswordAttempts = 0;

  // STEP 4: Save the hashed OTP, expiry time and attempt count in MongoDB.
  await user.save();

  // DEVELOPMENT ONLY:
  // Display the OTP on the verification page for testing.
  // In production, send the OTP through email or SMS instead.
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
  // Render the OTP verification page.
  // req.query.email retrieves the email from the URL query string.
  // otp: null means no OTP is being displayed by this controller.
  res.render("users/verifyOTP.ejs", {
    email: req.query.email,
    otp: null,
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
// 6. Hash the entered OTP and compare it with the stored hash.
// 7. If correct, allow password reset.

module.exports.verifyOTP = async (req, res) => {
  // Extract email and OTP entered by the user.
  const { email, otp } = req.body;

  // STEP 1: Find the user using the submitted email.
  const user = await User.findOne({ email });

  // STEP 2: Check whether the user exists and has a stored OTP.
  if (!user || !user.resetPasswordOTP) {
    req.flash("error", "Invalid OTP request.");

    return res.redirect("/forgot-password");
  }

  // STEP 3: Check whether the OTP has expired.
  // Also check whether an expiry time exists.
  if (
    !user.resetPasswordOTPExpires ||
    user.resetPasswordOTPExpires <= Date.now()
  ) {
    // Clear expired OTP information from the database.
    user.resetPasswordOTP = null;
    user.resetPasswordOTPExpires = null;
    user.resetPasswordAttempts = 0;

    // Save the cleared OTP information.
    await user.save();

    req.flash("error", "OTP has expired. Please request a new one.");

    return res.redirect("/forgot-password");
  }

  // STEP 4: Check the maximum number of incorrect attempts.
  // The user is allowed a maximum of five incorrect attempts.
  if (user.resetPasswordAttempts >= 5) {
    // Clear the OTP after the maximum attempts are reached.
    user.resetPasswordOTP = null;
    user.resetPasswordOTPExpires = null;
    user.resetPasswordAttempts = 0;

    await user.save();

    req.flash("error", "Too many incorrect attempts. Request a new OTP.");

    return res.redirect("/forgot-password");
  }

  // STEP 5: Hash the OTP entered by the user.
  // We use the same SHA-256 algorithm used when generating the OTP.
  const hashedOTP = crypto.createHash("sha256").update(otp).digest("hex");

  // STEP 6: Compare the entered OTP hash with the stored OTP hash.
  if (hashedOTP !== user.resetPasswordOTP) {
    // If OTP is incorrect, increase the attempt counter by one.
    user.resetPasswordAttempts += 1;

    // Save the updated attempt count in MongoDB.
    await user.save();

    req.flash("error", "Incorrect OTP.");

    // Redirect back to the verification page.
    // encodeURIComponent() safely encodes the email for use in a URL.
    return res.redirect(`/verify-otp?email=${encodeURIComponent(email)}`);
  }

  // STEP 7: OTP verified successfully.
  // Store the user's ID in the session.
  // This identifies which account is allowed to reset its password.
  req.session.resetUserId = user._id.toString();

  // STEP 8: Set a temporary password-reset permission.
  // The permission expires after ten minutes.
  req.session.resetPasswordExpires = Date.now() + 10 * 60 * 1000;

  // STEP 9: Make the OTP single-use by clearing it.
  user.resetPasswordOTP = null;
  user.resetPasswordOTPExpires = null;
  user.resetPasswordAttempts = 0;

  // Save the cleared OTP information.
  await user.save();

  // Redirect the user to the new password form.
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
  // Check whether a valid password-reset session exists.
  // resetUserId confirms OTP verification.
  // resetPasswordExpires confirms that permission has not expired.
  if (
    !req.session.resetUserId ||
    !req.session.resetPasswordExpires ||
    req.session.resetPasswordExpires <= Date.now()
  ) {
    // Remove invalid or expired reset permission from the session.
    delete req.session.resetUserId;
    delete req.session.resetPasswordExpires;

    req.flash("error", "Please verify your OTP again.");

    return res.redirect("/forgot-password");
  }

  // If the reset permission is valid, render the new password form.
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
  // Extract the new password and confirmation from the submitted form.
  const { password, confirmPassword } = req.body;

  // STEP 1: Check whether OTP was verified and reset permission is valid.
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

  // STEP 2: Check whether both entered passwords match.
  if (password !== confirmPassword) {
    req.flash("error", "Passwords do not match!");

    return res.redirect("/reset-password");
  }

  // STEP 3: Validate the minimum password length on the server.
  // A password must contain at least eight characters.
  if (!password || password.length < 8) {
    req.flash("error", "Password must contain at least 8 characters.");

    return res.redirect("/reset-password");
  }

  // STEP 4: Find the user using the ID stored in the session.
  // We do not take the user ID from the form.
  // This ensures the reset applies to the account that verified the OTP.
  const user = await User.findById(req.session.resetUserId);

  // Check whether the user still exists.
  if (!user) {
    // Clear reset session if the user does not exist.
    delete req.session.resetUserId;
    delete req.session.resetPasswordExpires;

    req.flash("error", "User not found.");

    return res.redirect("/forgot-password");
  }

  // STEP 5: Update the password using Passport Local Mongoose.
  // setPassword() automatically generates a new salt and hash.
  // We do not manually hash or directly update the password field.
  await user.setPassword(password);

  // STEP 6: Save the updated user document in MongoDB.
  await user.save();

  // STEP 7: Remove temporary password-reset permission.
  // The user must verify a new OTP before another password reset.
  delete req.session.resetUserId;
  delete req.session.resetPasswordExpires;

  // Display a success message.
  req.flash("success", "Password reset successfully! Please log in.");

  // Redirect the user to the login page.
  res.redirect("/login");
};
