const User = require("../models/user");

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
    // Extract form data from req.body.
    let { username, email, password } = req.body;

    // Create a new User document with username and email.
    // Password is handled separately by User.register().
    const newUser = new User({ email, username });

    // User.register() is provided by Passport Local Mongoose.
    // It hashes the password and saves the new user in MongoDB.
    // The original plain-text password is not stored.
    const registeredUser = await User.register(newUser, password);

    // Display registered user information for debugging.
    console.log(registeredUser);

    // Automatically log in the newly registered user.
    // req.login() is provided by Passport.
    // It establishes an authenticated session for this user.
    req.login(registeredUser, (err) => {
      // Forward login errors to Express error-handling middleware.
      if (err) {
        return next(err);
      }

      // Store a temporary success message in the session.
      req.flash("success", "Welcome to Wanderlust");

      // Redirect to the listings page after successful registration.
      res.redirect("/listings");
    });
  } catch (e) {
    // Catch registration errors such as duplicate usernames.
    // Display the error message and redirect to signup.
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
