const User = require("../models/user");
const crypto = require("crypto");
const transporter = require("../utils/mailer.js");
const nodemailer = require("nodemailer");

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
  // This controller executes only after successful authentication.
  req.flash("success", "Welcome back to Wanderlust");

  // Retrieve the URL the user originally wanted to access.
  // saveRedirectUrl middleware makes it available through res.locals.
  // If no saved URL exists, use /listings as the default.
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
  // It uses a callback to handle possible errors.
  req.logout((err) => {
    // Forward logout errors to Express error-handling middleware.
    if (err) {
      return next(err);
    }

    // Store a temporary success message.
    req.flash("success", "You are logged out!");

    // Redirect to the listings page.
    res.redirect("/listings");
  });
};


// ==========================================
// FORGOT PASSWORD - RENDER FORM
// ==========================================

module.exports.renderForgotPasswordForm = (req, res) => {
    res.render("users/forgotPassword.ejs");
};


// ==========================================
// FORGOT PASSWORD - SEND RESET EMAIL
// ==========================================

module.exports.forgotPassword = async (req, res) => {

    const { email } = req.body;

    // Find the user using their registered email.
    const user = await User.findOne({ email });

    // Show a generic response whether the account exists or not.
    if (!user) {
        req.flash("success", "If your account exists, a reset link will be sent.");
        return res.redirect("/login");
    }

    // Generate a random reset token.
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Store only the hashed token in the database.
    user.resetPasswordToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    // Token will expire after 15 minutes.
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    // Create the password reset URL.
    const resetURL = `http://${req.get("host")}/reset-password/${resetToken}`;

    // Send the reset email using Ethereal.
    const info = await transporter.sendMail({
        from: '"WanderLust" <no-reply@wanderlust.com>',
        to: user.email,
        subject: "Reset Your WanderLust Password",
        html: `
            <h2>Password Reset Request</h2>
            <p>Click the link below to reset your password:</p>
            <a href="${resetURL}">Reset Password</a>
            <p>This link expires in 15 minutes.</p>
        `
    });

    // Ethereal provides a preview URL for the test email.
    console.log("Preview Email:", nodemailer.getTestMessageUrl(info));

    req.flash("success", "If your account exists, a reset link will be sent.");
    res.redirect("/login");
};
