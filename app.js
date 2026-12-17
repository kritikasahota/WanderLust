// ============================================================
// 1. IMPORTING REQUIRED PACKAGES AND MODULES
// ============================================================

// dotenv loads environment variables from the .env file.
require("dotenv").config();

// Express framework.
const express = require("express");

// Creating Express application.
const app = express();

// Mongoose connects Node.js with MongoDB.
const mongoose = require("mongoose");

// Node.js module for handling file and folder paths.
const path = require("path");

// Allows HTML forms to send PUT and DELETE requests.
const methodOverride = require("method-override");

// Provides layouts and reusable blocks in EJS.
const ejsMate = require("ejs-mate");

// Custom error class for handling errors with HTTP status codes.
const ExpressError = require("./utils/ExpressError.js");

// Importing listing and review routers.
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");

// Session management middleware.
const session = require("express-session");

// MongoDB session store.
// It stores session data inside MongoDB instead of server memory.
const MongoStore = require("connect-mongo").default;

// Middleware for temporary flash messages.
const flash = require("connect-flash");

// Passport authentication middleware.
const passport = require("passport");

// Passport strategy for username/password authentication.
const LocalStrategy = require("passport-local");

// User model.
const User = require("./models/user.js");

// User authentication routes.
const userRouter = require("./routes/user.js");

const wishlistRouter = require("./routes/wishlist.js");

const bookingRouter = require("./routes/booking.js");

const hostRouter = require("./routes/host.js");
// ============================================================
// 2. CONFIGURING EXPRESS APPLICATION
// ============================================================

// Setting EJS as our template engine.
app.set("view engine", "ejs");

// Setting the location of the views folder.
app.set("views", path.join(__dirname, "views"));

// Reads form data and supports nested objects.
// Example: listing[title] becomes req.body.listing.title.
app.use(express.urlencoded({ extended: true }));

// Converts ?_method=PUT and ?_method=DELETE
// into actual PUT and DELETE requests.
app.use(methodOverride("_method"));

// Registering ejs-mate for layouts and reusable EJS blocks.
app.engine("ejs", ejsMate);

// Makes files inside the public folder accessible through the browser.
app.use(express.static(path.join(__dirname, "/public")));


// ============================================================
// 3. CONFIGURING SESSION OPTIONS WITH MONGODB STORE
// ============================================================

// Session configuration controls how user sessions are created,
// stored and maintained across multiple HTTP requests.

const sessionOptions = {

  // Secret key used to sign the session ID cookie.
  // Store this secret inside the .env file.
  secret: process.env.SECRET,

  // Prevents saving the session again if nothing has changed.
  resave: false,

  // Creates a session only when something is stored in it.
  saveUninitialized: false,

  // MongoDB session store.
  // Instead of storing sessions in server memory,
  // connect-mongo stores them inside MongoDB.
  store: MongoStore.create({

    // MongoDB Atlas connection URL from the .env file.
    mongoUrl: process.env.MONGODB_URL,

    // Name of the MongoDB collection used to store sessions.
    collectionName: "sessions",

    // Session lifetime in seconds (7 days).
    ttl: 7 * 24 * 60 * 60,

    // Automatically removes expired sessions using MongoDB TTL.
    autoRemove: "native",
  }),

  // Cookie settings control how the session cookie behaves in the browser.
  cookie: {

    // Cookie lifetime: 7 days in milliseconds.
    maxAge: 7 * 24 * 60 * 60 * 1000,

    // Prevents client-side JavaScript from accessing the cookie.
    httpOnly: true,

    // Set secure: true when deployed with HTTPS.
    // For local HTTP development, keep it false.
    secure: false,
  },
};


// ============================================================
// 4. CONNECTING NODE.JS WITH MONGODB
// ============================================================

// Function responsible for connecting our application with MongoDB Atlas.
async function main() {

  // Read MongoDB connection URL from the .env file.
  await mongoose.connect(process.env.MONGODB_URL);

  console.log("connected to DB");
}


// ============================================================
// 5. ROOT ROUTE
// ============================================================

// Handles requests made to the root URL '/'.
//
app.get("/", (req, res) => {
  res.redirect("/listings");
});


// ============================================================
// 6. SESSION MIDDLEWARE
// ============================================================

// Activates session management in our Express application.
//
// connect-mongo stores session data in MongoDB.
// The browser receives a session cookie containing the session ID.
//
// This middleware must execute before connect-flash and Passport session.
app.use(session(sessionOptions));


// ============================================================
// 7. CONNECT-FLASH AND PASSPORT CONFIGURATION
// ============================================================

// Activates connect-flash middleware.
// It stores and retrieves temporary success and error messages.
app.use(flash());

// Initializes Passport authentication.
app.use(passport.initialize());

// Connects Passport authentication with Express sessions.
// This maintains the user's login across multiple requests.
app.use(passport.session());

// Configures Passport to use LocalStrategy.
// User.authenticate() is provided by passport-local-mongoose.
passport.use(new LocalStrategy(User.authenticate()));

// Stores the user's identification information in the session.
passport.serializeUser(User.serializeUser());

// Retrieves the logged-in user from MongoDB using session information.
// The retrieved user becomes available through req.user.
passport.deserializeUser(User.deserializeUser());


// ============================================================
// 8. SETTING LOCAL VARIABLES FOR EJS TEMPLATES
// ============================================================

// Makes flash messages and logged-in user information
// available in all EJS templates through res.locals.

app.use((req, res, next) => {

  // Retrieve success flash messages.
  res.locals.success = req.flash("success");

  // Retrieve error flash messages.
  res.locals.error = req.flash("error");

  // Store currently logged-in user information in res.locals.
  // Available as currUser inside EJS templates.
  res.locals.currUser = req.user;

  // Continue to the next middleware or route.
  next();
});

// Store the current page URL for navbar active-link styling
app.use((req, res, next) => {
    res.locals.currentPath = req.path;
    next();
});
// ============================================================
// 9. MOUNTING ROUTERS
// ============================================================

// All listing routes start with /listings.
app.use("/listings", listingRouter);

// All review routes start with /listings/:id/reviews.
// mergeParams: true in review.js allows access to the parent listing ID.
app.use("/listings/:id/reviews", reviewRouter);

// User routes such as signup, login and logout.
app.use("/", userRouter);

app.use("/wishlist", wishlistRouter);
// All booking routes start with /bookings.
app.use("/bookings", bookingRouter);
app.use("/host", hostRouter);
// ============================================================
// 10. 404 ROUTE - HANDLE UNKNOWN URLS
// ============================================================

// Handles requests that do not match any previously defined route.
// {*splat} is Express 5 wildcard syntax.
app.all("/{*splat}", (req, res, next) => {

  // Pass a custom 404 error to the error-handling middleware.
  next(new ExpressError(404, "page not found!"));
});


// ============================================================
// 11. CENTRALIZED ERROR HANDLING MIDDLEWARE
// ============================================================

// Handles errors passed using next(error)
// or forwarded by wrapAsync.
app.use((err, req, res, next) => {

  // If headers have already been sent, let Express handle the error.
  if (res.headersSent) {
    return next(err);
  }

  // Extract status code and error message.
  let {
    statusCode = 500,
    message = "something went wrong"
  } = err;

  // Render error.ejs with the appropriate HTTP status code.
  res.status(statusCode).render("error.ejs", { message });
});


// ============================================================
// 12. STARTING THE EXPRESS SERVER
// ============================================================

// First connect to MongoDB.
// Only after a successful connection, start the Express server.
main()
  .then(() => {

    // Use the deployment-provided port or 8080 locally.
    const PORT = process.env.PORT || 8080;

    app.listen(PORT, () => {
      console.log(`server is listening to port ${PORT}`);
    });

  })
  .catch((err) => {

    // If MongoDB connection fails, log the error
    // and do not start the server.
    console.error("Database connection failed:", err);

  });
