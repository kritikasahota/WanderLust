// ============================================================
// 1. IMPORTING REQUIRED PACKAGES AND MODULES
// ============================================================

// dotenv loads environment variables from the .env file.
// This allows us to access sensitive configuration values using process.env without hardcoding them.
require("dotenv").config();

// Import Express framework to create the web application and handle HTTP requests and responses.
const express = require("express");

// Create the Express application.
const app = express();

// Import Mongoose to connect Node.js with MongoDB and interact with database collections using models.
const mongoose = require("mongoose");

// Import Node.js path module to create platform-independent file and folder paths.
const path = require("path");

// Import method-override.
// HTML forms support only GET and POST by default.
// This package allows us to use PUT and DELETE methods.
const methodOverride = require("method-override");

// Import ejs-mate.
// It provides support for layouts and reusable blocks in EJS templates.
const ejsMate = require("ejs-mate");

// Import our custom error class.
// It allows us to create errors with specific HTTP status codes and error messages.
const ExpressError = require("./utils/ExpressError.js");

// Import listing and review routers.
// These routers contain routes related to properties and reviews.
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");

// Import express-session for managing user sessions.
// Sessions help maintain user information across HTTP requests.
const session = require("express-session");

// Import connect-mongo session store.
// It stores session information in MongoDB instead of server memory.
const MongoStore = require("connect-mongo").default;

// Import connect-flash.
// It provides temporary success and error messages.
const flash = require("connect-flash");

// Import Passport for user authentication.
const passport = require("passport");

// Import Passport Local Strategy.
// It authenticates users using a username and password.
const LocalStrategy = require("passport-local");

// Import User model to interact with user documents in MongoDB.
const User = require("./models/user.js");

// Import user router.
// It contains signup, login, logout and password-reset routes.
const userRouter = require("./routes/user.js");

// Import wishlist router.
// It handles displaying, adding and removing saved properties.
const wishlistRouter = require("./routes/wishlist.js");

// Import booking router.
// It handles booking creation, cancellation and management.
const bookingRouter = require("./routes/booking.js");

// Import host router.
// It handles the property management dashboard.
const hostRouter = require("./routes/host.js");

// ============================================================
// 2. CONFIGURING EXPRESS APPLICATION
// ============================================================

// Tell Express to use EJS as the template engine.
// EJS allows us to generate dynamic HTML pages using JavaScript.
app.set("view engine", "ejs");

// Set the path of the views folder.
// __dirname represents the current project directory.
app.set("views", path.join(__dirname, "views"));

// Middleware to read incoming form data.
// extended: true allows nested form objects.
// Example: listing[title] becomes req.body.listing.title.
app.use(express.urlencoded({ extended: true }));

// Enable PUT and DELETE requests through HTML forms.
// Example: ?_method=PUT converts a POST request into PUT.
app.use(methodOverride("_method"));

// Register ejs-mate as the EJS template engine.
// This enables layouts and reusable template blocks.
app.engine("ejs", ejsMate);

// Serve static files such as CSS, JavaScript and images from the public folder.
// These files can be accessed directly through the browser.
app.use(express.static(path.join(__dirname, "/public")));

// ============================================================
// 3. CONFIGURING SESSION OPTIONS WITH MONGODB STORE
// ============================================================

// Sessions allow the application to remember users across multiple HTTP requests.
// The session ID is stored in the browser's cookie, while session data is stored in MongoDB.

const sessionOptions = {
  // Secret key used to sign the session ID cookie.
  // This helps protect the cookie from being modified.
  // The secret is stored in the .env file.
  secret: process.env.SECRET,

  // Prevent saving the session repeatedly when no changes have been made to it.
  resave: false,

  // Do not create a session until something is actually stored in it.
  saveUninitialized: false,

  // Configure MongoDB as the session storage system.
  // This prevents session data from being stored only in server memory.
  store: MongoStore.create({
    // MongoDB Atlas connection URL from the .env file.
    mongoUrl: process.env.MONGODB_URL,

    // Name of the collection where session documents are stored.
    collectionName: "sessions",

    // Session lifetime in seconds.
    // 7 * 24 * 60 * 60 represents 7 days.
    ttl: 7 * 24 * 60 * 60,

    // Use MongoDB's native TTL functionality to automatically remove expired session documents.
    autoRemove: "native",
  }),

  // Configure the session cookie sent to the browser.
  cookie: {
    // Cookie expiration time in milliseconds.
    // 7 days * 24 hours * 60 minutes * 60 seconds * 1000.
    maxAge: 7 * 24 * 60 * 60 * 1000,

    // Prevent JavaScript running in the browser from accessing the session cookie.
    httpOnly: true,

    // false allows cookies over local HTTP connections.
    // For an HTTPS production deployment, secure cookies should be enabled with the appropriate proxy configuration.
    secure: false,
  },
};

// ============================================================
// 4. CONNECTING NODE.JS WITH MONGODB
// ============================================================

// Create an asynchronous function to establish a connection between our application and MongoDB Atlas.
async function main() {
  // Connect Mongoose to the MongoDB database using the connection URL stored in the .env file.
  await mongoose.connect(process.env.MONGODB_URL);

  // Display a message after a successful database connection.
  console.log("connected to DB");
}

// ============================================================
// 5. ROOT ROUTE
// ============================================================

// Handle requests made to the root URL '/'.
// When someone visits the main website URL, redirect them to the listings page.
app.get("/", (req, res) => {
  // Redirect the user to the main properties listing page.
  res.redirect("/listings");
});

// ============================================================
// 6. SESSION MIDDLEWARE
// ============================================================

// Activate session management in the Express application.
// This middleware:
// 1. Reads the session ID from the browser cookie.
// 2. Retrieves the corresponding session from MongoDB.
// 3. Makes session data available through req.session.
// 4. Creates or updates sessions when required.

// It must execute before connect-flash and Passport session because those middlewares depend on session information.
app.use(session(sessionOptions));

// ============================================================
// 7. CONNECT-FLASH AND PASSPORT CONFIGURATION
// ============================================================

// Activate connect-flash middleware.
// It allows us to store temporary messages in the session.
// These messages are generally displayed after redirects.
app.use(flash());

// Initialize Passport authentication.
// This makes Passport authentication methods available to the Express application.
app.use(passport.initialize());

// Connect Passport with Express session management.
// This maintains the authenticated user's login across multiple HTTP requests.
app.use(passport.session());

// Configure Passport to use Local Strategy.
// User.authenticate() is provided by passport-local-mongoose.
// It verifies the submitted username and password.
passport.use(new LocalStrategy(User.authenticate()));

// Serialize the user.
// This stores the user's identification information in the session after successful login.
passport.serializeUser(User.serializeUser());

// Deserialize the user.
// On subsequent requests, Passport retrieves the user from MongoDB using the information stored in the session.
// The authenticated user becomes available as req.user.
passport.deserializeUser(User.deserializeUser());

// ============================================================
// 8. SETTING LOCAL VARIABLES FOR EJS TEMPLATES
// ============================================================

// Middleware to make commonly used information available in all EJS templates through res.locals.

app.use((req, res, next) => {
  // Retrieve success messages stored using connect-flash.
  // These messages can be displayed in EJS templates.
  res.locals.success = req.flash("success");

  // Retrieve error messages stored using connect-flash.
  res.locals.error = req.flash("error");

  // Make the currently logged-in user available in all EJS templates through the currUser variable.
  res.locals.currUser = req.user;

  // Pass control to the next middleware or route.
  next();
});

// ============================================================
// 8.1. CURRENT PAGE PATH MIDDLEWARE
// ============================================================

// Store the current URL path in res.locals.
// This makes the currentPath variable available in EJS templates.
// It can be used to highlight the active navbar link.
app.use((req, res, next) => {
  // req.path contains the pathname of the current request.
  res.locals.currentPath = req.path;

  // Continue to the next middleware or route.
  next();
});

// ============================================================
// 9. MOUNTING ROUTERS
// ============================================================

// Mount the listing router.
// All routes inside listingRouter will start with /listings.
// Example: GET /listings, POST /listings, GET /listings/:id.
app.use("/listings", listingRouter);

// Mount the review router.
// All review routes will start with /listings/:id/reviews.
// mergeParams: true in review.js allows the child router to access the listing ID from the parent route.
app.use("/listings/:id/reviews", reviewRouter);

// Mount user authentication routes.
// These include signup, login, logout and password-reset routes.
app.use("/", userRouter);

// Mount wishlist routes.
// All wishlist routes will start with /wishlist.
app.use("/wishlist", wishlistRouter);

// Mount booking routes.
// All booking routes will start with /bookings.
app.use("/bookings", bookingRouter);

// Mount host dashboard routes.
// All host-related routes will start with /host.
app.use("/host", hostRouter);

// ============================================================
// 10. 404 ROUTE - HANDLE UNKNOWN URLS
// ============================================================

// This middleware handles requests that do not match any of the routes registered above.
// Express 5 uses {*splat} syntax to match all remaining paths.
app.all("/{*splat}", (req, res, next) => {
  // Create a custom 404 error and pass it to the centralized error-handling middleware using next(error).
  next(new ExpressError(404, "page not found!"));
});

// ============================================================
// 11. CENTRALIZED ERROR-HANDLING MIDDLEWARE
// ============================================================

// This middleware handles application errors.
// Errors can reach here through:
// 1. next(error).
// 2. wrapAsync when an asynchronous controller fails.
// 3. The custom ExpressError class.

app.use((err, req, res, next) => {
  // Check whether response headers have already been sent.
  // If they have, pass the error to Express's default handler.
  if (res.headersSent) {
    return next(err);
  }

  // Extract the HTTP status code and error message.
  // If the error does not contain a statusCode, use 500 (Internal Server Error).
  // If the error does not contain a message, use a default error message.
  let { statusCode = 500, message = "something went wrong" } = err;

  // Set the HTTP response status code.
  // Render the error.ejs page and pass the error message to it.
  res.status(statusCode).render("error.ejs", { message });
});

// ============================================================
// 12. STARTING THE EXPRESS SERVER
// ============================================================

// First establish the MongoDB connection.
// Start the Express server only after the database connection has been successfully established.

main()
  // Execute this block when the database connection succeeds.
  .then(() => {
    // Use the port provided by the deployment platform.
    // If no port is provided, use 8080 for local development.
    const PORT = process.env.PORT || 8080;

    // Start the Express server and listen for incoming requests.
    app.listen(PORT, () => {
      // Display a message after the server starts successfully.
      console.log(`server is listening to port ${PORT}`);
    });
  })

  // Handle database connection errors.
  .catch((err) => {
    // Display the error in the terminal.
    // The server is not started if the database connection fails.
    console.error("Database connection failed:", err);
  });
