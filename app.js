// ============================================================
// 1. IMPORTING REQUIRED PACKAGES AND MODULES
// ============================================================

// dotenv: Loads environment variables from the .env file.
// We use it to access sensitive information like MongoDB URL.
require("dotenv").config();

// Express: Node.js framework used to create our web server and handle HTTP requests (GET, POST, PUT, DELETE).
const express = require("express");

// Creating an Express application. 'app' will be used to configure middleware and define routes.
const app = express();

// Mongoose: Connects Node.js with MongoDB and provides methods to perform database operations.
const mongoose = require("mongoose");

// Path: Core Node.js module used to work with file and folder paths.
const path = require("path");

// Method-Override: Allows HTML forms to send PUT and DELETE requests because HTML forms natively support only GET and POST.
const methodOverride = require("method-override");

// ejs-mate: Provides layout and block functionality in EJS templates. We use it for reusable layouts such as boilerplate.ejs.
const ejsMate = require("ejs-mate");

// Custom error class used to create errors with status codes.
const ExpressError = require("./utils/ExpressError.js");

// Importing route files.
// These files contain all the routes related to listings and reviews.
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");

// express-session: Middleware used to manage user sessions.
// It helps maintain user-specific information across multiple HTTP requests.
const session = require("express-session");

// connect-flash: Allows us to display temporary messages such as "Listing Created Successfully" or "Listing Deleted".
const flash = require("connect-flash");

// Passport: Authentication middleware. It helps us implement user login and authentication.
const passport = require("passport");

// LocalStrategy: Passport strategy used for username/password authentication.
const LocalStrategy = require("passport-local");

// User model: Used to interact with the users collection in MongoDB.
const User = require("./models/user.js");

// Importing user-related routes such as signup, login and logout.
const userRouter = require("./routes/user.js");


// ============================================================
// 2. CONFIGURING EXPRESS APPLICATION
// ============================================================

// Setting EJS as our template engine. EJS allows us to write dynamic HTML using JavaScript.
app.set("view engine", "ejs");

// Setting the location of our EJS views folder.
// __dirname represents the current project directory.
// path.join() creates a correct path to the views folder.
app.set("views", path.join(__dirname, "views"));

// Middleware: Reads data submitted through HTML forms.
// extended: true allows nested objects such as: listing[title], listing[description], review[rating].
// The submitted data becomes available inside req.body.

// Example:
// If a user submits a listing form, req.body can contain { listing: { title: "My Home" } }.
app.use(express.urlencoded({ extended: true }));

// Middleware: Converts requests containing ?_method=PUT or ?_method=DELETE into actual PUT or DELETE requests.
// Example:
// A form submits POST /listings/123?_method=DELETE.
// This middleware converts it into DELETE /listings/123.
app.use(methodOverride("_method"));

// Registering ejs-mate as the EJS engine. This enables layouts and reusable blocks in EJS files.
app.engine("ejs", ejsMate);

// Static middleware: Makes files inside the public folder accessible directly through the browser.
// Example:
// public/css/style.css can be accessed using /css/style.css.
app.use(express.static(path.join(__dirname, "/public")));


// ============================================================
// 3. CONFIGURING SESSION OPTIONS
// ============================================================

// It defines how sessions and session cookies should behave.
const sessionOptions = {

  // Secret key used to sign the session ID cookie.
  // In a real application, store this in the .env file.
  secret: "mysecretcode",

  // false: Prevents saving the session back to the session store if nothing has changed.
  resave: false,

  // true: Saves a new session even if it has not been modified.
  saveUninitialized: true,

  // Cookie settings control how the session cookie behaves in the browser.
  cookie: {

    // Cookie expiration date: 7 days from the current time.
    expires: Date.now() + 7 * 24 * 60 * 60 * 1000,

    // Cookie lifetime in milliseconds (7 days).
    maxAge: 7 * 24 * 60 * 60 * 1000,

    // httpOnly: Prevents client-side JavaScript from accessing the cookie.
    // Helps protect the cookie against certain XSS attacks.
    httpOnly: true,
  },
};


// ============================================================
// 4. CONNECTING NODE.JS WITH MONGODB
// ============================================================

// Calling main() to establish a connection with MongoDB Atlas.
// .then(): Executes when the database connection succeeds.
// .catch(): Handles errors if the connection fails.
main()
  .then((res) => {
    console.log("connected to DB");
  })
  .catch((err) => {
    console.log(err);
  });

// Function responsible for connecting our application with the MongoDB database using Mongoose.
async function main() {

  // process.env.MONGODB_URL reads the database connection URL from the .env file.
  // await waits until the MongoDB connection is established.
  await mongoose.connect(process.env.MONGODB_URL);
}


// ============================================================
// 5. ROOT ROUTE
// ============================================================

// GET ROUTE: Handles requests made to the root URL '/'.
// When someone opens http://localhost:8080, this route sends a simple text response.
app.get("/", (req, res) => {
  res.send("Hi! I am root");
});


// ============================================================
// 6. SESSION MIDDLEWARE
// ============================================================

// Activating session middleware in our Express application.
// It creates or retrieves a session for each visitor.
// The session information becomes available through req.session.
// This middleware must be placed before connect-flash because connect-flash uses the session to store flash messages.
app.use(session(sessionOptions));


// ============================================================
// 7. CONNECT-FLASH MIDDLEWARE
// ============================================================

// Activating connect-flash middleware.
// flash() must be called to initialize the middleware.
// req.flash("success", "message") stores a temporary message.
// req.flash("success") retrieves and removes stored messages.
app.use(flash());

// Passport initialization.
// This adds Passport functionality to the Express application.
app.use(passport.initialize());

// Passport session middleware.
// It connects Passport authentication with Express sessions.
// It helps maintain the logged-in user's authentication across multiple requests.
app.use(passport.session());

// Configuring Passport to use LocalStrategy.
// User.authenticate() is provided by passport-local-mongoose.
// It checks the user's login credentials.
passport.use(new LocalStrategy(User.authenticate()));

// serializeUser: Stores the user's identification information in the session after successful login.
passport.serializeUser(User.serializeUser());

// deserializeUser: Retrieves the user from the database using the stored information in the session.
// The retrieved user becomes available through req.user.
passport.deserializeUser(User.deserializeUser());


// ============================================================
// 8. SETTING LOCAL VARIABLES FOR EJS TEMPLATES
// ============================================================

// Custom middleware to make flash messages available in all EJS templates.

// res.locals stores variables that can be accessed directly inside EJS files.

// This means we do not need to pass success and error messages separately in every res.render() call.
app.use((req, res, next) => {

  // Retrieving success flash messages from the current session.
  // These messages are displayed in flash.ejs.
  res.locals.success = req.flash("success");

  // Retrieving error flash messages from the current session.
  res.locals.error = req.flash("error");

  // req.user contains the currently authenticated user.
  // If the user is logged in, their information is available here.
  // If nobody is logged in, it will be undefined.
  
  // currUser can now be accessed in all EJS templates.
  res.locals.currUser = req.user;

  // Pass control to the next middleware or route.
  next();
});


// ============================================================
// 9. MOUNTING ROUTERS
// ============================================================

// Mounting the listing router.
// All routes defined inside routes/listing.js will start with /listings.
// Example:
// router.get("/")       becomes GET /listings
// router.post("/")      becomes POST /listings
// router.get("/:id")    becomes GET /listings/:id
app.use("/listings", listingRouter);

// Mounting the review router.
// All routes defined inside routes/review.js will start with /listings/:id/reviews.
// Example:
// router.post("/")              becomes POST /listings/:id/reviews
// router.delete("/:reviewId")   becomes DELETE /listings/:id/reviews/:reviewId
// The parent listing ID is available in the review router because mergeParams: true is enabled in review.js.
app.use("/listings/:id/reviews", reviewRouter);

// Mounting the user router.
// All routes defined inside routes/user.js will be accessible from the root path.
// Example:
// router.get("/signup") becomes GET /signup
// router.get("/login") becomes GET /login.
app.use("/", userRouter);


// ============================================================
// 10. 404 ROUTE - HANDLE UNKNOWN URLS
// ============================================================

// app.all() handles requests using ALL HTTP methods.
// This route is placed after all application routes.
// If no previous route matches the requested URL, Express reaches this route.
// {*splat} is Express 5 wildcard syntax. It matches the remaining URL path.
app.all("/{*splat}", (req, res, next) => {

  // Creating a custom 404 error.
  // next(err) passes it to the centralized error handler below.
  next(new ExpressError(404, "page not found!"));
});


// ============================================================
// 11. CENTRALIZED ERROR HANDLING MIDDLEWARE
// ============================================================

// Express error-handling middleware always has four parameters: err, req, res, next.
// It receives errors passed using next(error) or errors forwarded by wrapAsync.
app.use((err, req, res, next) => {

  // Extracting statusCode and message from the error object.
  // Default values are used if they are not provided.
  let { statusCode = 500, message = "something went wrong" } = err;

  // Rendering error.ejs and passing the error message.
  // statusCode sets the appropriate HTTP response status.
  res.status(statusCode).render("error.ejs", { message });

  // Alternative: Send the error as plain text instead.
  // res.status(statusCode).send(message);
});


// ============================================================
// 12. STARTING THE EXPRESS SERVER
// ============================================================

// app.listen() starts our server on port 8080.
// After starting the server, open:
// http://localhost:8080
// The callback executes when the server starts listening.
app.listen(8080, () => {
  console.log("server is listening to port 8080");
});
