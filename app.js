// ============================================================
// 1. IMPORTING REQUIRED PACKAGES AND MODULES
// ============================================================

// dotenv: Loads environment variables from the .env file. We use it to access sensitive information like MongoDB URL.
require("dotenv").config();

// Express: Node.js framework used to create our web server and handle HTTP requests (GET, POST, PUT, DELETE).
const express = require("express");

// Creating an Express application. 'app' will be used to configure middleware and define routes.
const app = express();

// Mongoose: Connects Node.js with MongoDB and provides methods to perform database operations.
const mongoose = require("mongoose");

// Importing our Listing model. Defined in models/listing.js.
// Used to create, read, update and delete listings.
const Listing = require("./models/listing.js");

// Path: Core Node.js module used to work with file and folder paths.
const path = require("path");

// Method-Override: Allows HTML forms to send PUT and DELETE requests because HTML forms natively support only GET and POST.
const methodOverride = require("method-override");

// ejs-mate: Provides layout and block functionality in EJS templates.
// We use it for reusable layouts such as boilerplate.ejs.
const ejsMate = require("ejs-mate");

// Custom utility to handle errors in asynchronous routes.
// Prevents us from writing try-catch in every async route.
const wrapAsync = require("./utils/wrapAsync.js");

// Custom error class used to create errors with status codes.
const ExpressError = require("./utils/ExpressError.js");

// Importing Joi validation schemas.
// listingSchema validates listing data.
// reviewSchema validates review data.
const { listingSchema, reviewSchema } = require("./schema.js");

// Importing Review model. Defined in models/review.js.
// Used to create and delete review documents.
const Review = require("./models/review.js");


// ============================================================
// 2. CONFIGURING EXPRESS APPLICATION
// ============================================================

// Setting EJS as our template engine.
// EJS allows us to write dynamic HTML using JavaScript.
app.set("view engine", "ejs");

// Setting the location of our EJS views folder.
// __dirname represents the current project directory.
// path.join() creates a correct path to the views folder.
app.set("views", path.join(__dirname, "views"));

// Middleware: Reads data submitted through HTML forms.
// extended: true allows nested objects such as:
// listing[title], listing[description], review[rating].
// The submitted data becomes available inside req.body.
app.use(express.urlencoded({ extended: true }));

// Middleware: Converts requests containing ?_method=PUT
// or ?_method=DELETE into actual PUT or DELETE requests.
app.use(methodOverride("_method"));

// Registering ejs-mate as the EJS engine.
// This enables layouts and reusable blocks in EJS files.
app.engine("ejs", ejsMate);

// Static middleware: Makes files inside the public folder accessible directly through the browser.
// Example: CSS, JavaScript, images.
app.use(express.static(path.join(__dirname, "/public")));


// ============================================================
// 3. CONNECTING NODE.JS WITH MONGODB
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
// 4. ROOT ROUTE
// ============================================================

// GET ROUTE: Handles requests made to the root URL '/'.
app.get("/", (req, res) => {
  res.send("Hi! I am root");
});


// ============================================================
// 5. JOI VALIDATION MIDDLEWARE
// ============================================================

// Middleware to validate listing data using Joi.
// It runs before the actual route handler.

// req.body contains the submitted form data.
// listingSchema contains the validation rules.
const validateListing = (req, res, next) => {

  // Joi validates the submitted data against listingSchema.
  // If validation fails, error contains the validation details.
  let { error } = listingSchema.validate(req.body);

  if (error) {
    // Extracting all validation error messages.
    // map() collects each message.
    // join(",") combines them into one string.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Creating a custom error with HTTP status code 400.
    // This error is passed to our centralized error handler.
    throw new ExpressError(400, errMsg);

  } else {
    // next() passes control to the next middleware or route handler.
    next();
  }
};


// Middleware to validate review data using Joi.
const validateReview = (req, res, next) => {

  // Checking submitted review data against reviewSchema.
  let { error } = reviewSchema.validate(req.body);

  if (error) {
    // Extracting and combining validation error messages.
    let errMsg = error.details.map((el) => el.message).join(",");

    // Passing validation error to the centralized error handler.
    throw new ExpressError(400, errMsg);

  } else {
    // Validation successful: continue to the next function.
    next();
  }
};


// ============================================================
// 6. INDEX ROUTE - READ ALL LISTINGS
// ============================================================

// GET ROUTE: Displays all available listings.
// FLOW:
// 1. Browser sends GET request to /listings.
// 2. Express executes this route.
// 3. Listing.find({}) fetches ALL documents from MongoDB.
// 4. The fetched data is stored in allListings.
// 5. res.render() sends allListings to index.ejs.
// 6. EJS displays all listings on the webpage.

app.get("/listings", async (req, res) => {
  // find({}) returns all listing documents from the database.
  const allListings = await Listing.find({});

  // Rendering index.ejs and passing the fetched data.
  // allListings becomes accessible inside index.ejs.
  res.render("listings/index.ejs", { allListings });
});


// ============================================================
// 7. NEW ROUTE - DISPLAY FORM TO CREATE A LISTING
// ============================================================

// GET ROUTE: Displays the form for creating a new listing.
// FLOW:
// 1. User clicks the New Listing button.
// 2. Browser sends GET request to /listings/new.
// 3. Express renders new.ejs.
// 4. User gets an empty form to enter listing details.

// IMPORTANT:
// This route must be declared BEFORE /listings/:id.
// Otherwise, Express may treat "new" as a listing ID.

app.get("/listings/new", (req, res) => {
  // Displays the form present in new.ejs.
  res.render("listings/new.ejs");
});


// ============================================================
// 8. SHOW ROUTE - READ ONE PARTICULAR LISTING
// ============================================================

// GET ROUTE: Displays details of one specific listing.
// :id is a dynamic route parameter.
// Every listing has a unique MongoDB _id.
// FLOW:
// 1. User clicks a particular listing.
// 2. Browser sends GET request with its ID.
// 3. req.params extracts the ID from the URL.
// 4. Listing.findById(id) searches MongoDB.
// 5. populate("reviews") replaces review references with the actual review documents.
// 6. The listing is passed to show.ejs.
// 7. show.ejs displays its details and reviews.

app.get(
  "/listings/:id",
  wrapAsync(async (req, res) => {
    // Extracting the dynamic ID from the URL.
    // Example: /listings/12345 -> id = "12345"
    let { id } = req.params;

    // Finding one listing using its MongoDB ID.
    // populate("reviews") fetches actual review data instead of returning only review ObjectIds.
    const listing = await Listing.findById(id).populate("reviews");

    // Sending the fetched listing to show.ejs.
    // The listing variable becomes accessible inside EJS.
    res.render("listings/show.ejs", { listing });
  }),
);


// ============================================================
// 9. CREATE ROUTE - SAVE A NEW LISTING
// ============================================================

// POST ROUTE: Creates and saves a new listing in MongoDB.
// FLOW:
// 1. User fills out the form in new.ejs.
// 2. User clicks Submit.
// 3. Form sends a POST request to /listings.
// 4. Form data is available inside req.body.
// 5. req.body.listing contains all listing information.
// 6. A new Listing document is created.
// 7. save() stores it in MongoDB.
// 8. User is redirected to the listings page.

// Example form field:
// name="listing[title]"

// This creates a nested object:
// req.body = {
//   listing: {
//     title: "Beautiful Villa"
//   }
// }

app.post(
  "/listings",
  wrapAsync(async (req, res, next) => {
    // Creating a new document using submitted form data.
    const newListing = new Listing(req.body.listing);

    // Saving the new document permanently in MongoDB.
    await newListing.save();

    // Redirecting the user to the listings page.
    res.redirect("/listings");
  }),
);


// ============================================================
// 10. EDIT ROUTE - DISPLAY EXISTING DATA IN EDIT FORM
// ============================================================

// GET ROUTE: Displays the edit form for a particular listing.
// FLOW:
// 1. User clicks the Edit button on show.ejs.
// 2. Browser sends GET request to /listings/:id/edit.
// 3. req.params extracts the listing ID.
// 4. Listing.findById(id) fetches existing data.
// 5. The listing object is passed to edit.ejs.
// 6. EJS displays existing values inside the form.
// 7. User can modify the information.

// IMPORTANT:
// We must pass { listing } to res.render().
// Otherwise, EJS will give "listing is not defined".

app.get(
  "/listings/:id/edit",
  wrapAsync(async (req, res) => {
    // Extracting the listing ID from the URL.
    let { id } = req.params;

    // Fetching the existing listing from MongoDB.
    const listing = await Listing.findById(id);

    // Passing the fetched listing to edit.ejs.
    // Now we can use listing.title, listing.price, etc.
    res.render("listings/edit.ejs", { listing });
  }),
);


// ============================================================
// 11. UPDATE ROUTE - UPDATE EXISTING LISTING
// ============================================================

// PUT ROUTE: Updates an existing listing in MongoDB.
// FLOW:
// 1. User edits information in edit.ejs.
// 2. User clicks Update.
// 3. Form sends a POST request with ?_method=PUT.
// 4. methodOverride converts it into a PUT request.
// 5. validateListing checks submitted data using Joi.
// 6. req.params extracts the listing ID.
// 7. req.body.listing contains updated form information.
// 8. findByIdAndUpdate() updates the document.
// 9. User is redirected to the updated listing page.

app.put(
  "/listings/:id",
  validateListing,
  wrapAsync(async (req, res) => {
    // Extracting the ID of the listing to be updated.
    let { id } = req.params;

    // Finding the document using its ID and updating its fields.
    // Spread operator (...) copies all properties of
    // req.body.listing into a new object.
    // Example: { ...req.body.listing }
    // This sends the updated title, description, price, etc. to MongoDB.
    await Listing.findByIdAndUpdate(id, { ...req.body.listing });

    // Redirecting to the updated listing's show page.
    res.redirect(`/listings/${id}`);
  }),
);


// ============================================================
// 12. DELETE ROUTE - DELETE A LISTING
// ============================================================

// DELETE ROUTE: Permanently deletes a listing from MongoDB.
// FLOW:
// 1. User clicks Delete on show.ejs.
// 2. Browser submits a DELETE request.
// 3. methodOverride converts the form request into DELETE.
// 4. req.params extracts the listing ID.
// 5. findByIdAndDelete() removes the document.
// 6. User is redirected to the index page.

app.delete(
  "/listings/:id",
  wrapAsync(async (req, res) => {
    // Extracting the ID of the listing to be deleted.
    let { id } = req.params;

    // Finding the listing using its ID and deleting it.
    // The deleted document is returned and stored in deletedListing.
    let deletedListing = await Listing.findByIdAndDelete(id);

    console.log(deletedListing);
    res.redirect("/listings");
  }),
);


// ============================================================
// 13. REVIEW ROUTES - CREATE AND DELETE REVIEWS
// ============================================================

// ------------------------------------------------------------
// CREATE REVIEW ROUTE
// ------------------------------------------------------------

// POST ROUTE: Adds a new review to a particular listing.
// FLOW:
// 1. User opens a listing's show page.
// 2. User fills out the review form.
// 3. Form sends a POST request to /listings/:id/reviews.
// 4. validateReview checks review data using Joi.
// 5. wrapAsync handles any asynchronous errors.
// 6. Listing.findById() finds the parent listing.
// 7. A new Review document is created.
// 8. Its reference is pushed into listing.reviews.
// 9. Review document and updated listing are saved.
// 10. User is redirected to the listing's show page.

app.post(
  "/listings/:id/reviews",
  validateReview,
  wrapAsync(async (req, res) => {

    // Finding the listing using the ID received from the URL.
    let listing = await Listing.findById(req.params.id);

    // Creating a new Review document using submitted form data.
    // req.body.review contains the review information.
    let newReview = new Review(req.body.review);

    // Adding the new review's reference to the listing's reviews array.
    // This works because Listing schema contains a reviews reference field.
    listing.reviews.push(newReview);

    // Saving the actual review document in the Reviews collection.
    await newReview.save();

    // Saving the updated listing containing the review reference.
    await listing.save();

    // Redirecting back to the listing's show page.
    res.redirect(`/listings/${listing._id}`);
  }),
);


// ------------------------------------------------------------
// DELETE REVIEW ROUTE
// ------------------------------------------------------------

// DELETE ROUTE: Removes a review from a particular listing.
// FLOW:
// 1. User clicks the Delete Review button.
// 2. Form sends a DELETE request.
// 3. methodOverride converts the request into DELETE.
// 4. req.params extracts listing ID and review ID.
// 5. $pull removes the review reference from the listing.
// 6. findByIdAndDelete() deletes the actual review document.
// 7. User is redirected to the listing's show page.

app.delete(
  "/listing/:id/reviews/:reviewId",
  wrapAsync(async (req, res) => {

    // Extracting both IDs from the URL.
    let { id, reviewId } = req.params;

    // $pull: MongoDB operator used to remove a matching value from an array.
    // Here, it removes the review reference from listing.reviews.
    await Listing.findByIdAndUpdate(id, {
      $pull: { reviews: reviewId }
    });

    // Deleting the actual review document from the Reviews collection.
    await Review.findByIdAndDelete(reviewId);
    res.redirect(`/listings/${id}`);
  }),
);


// ============================================================
// 15. 404 ROUTE - HANDLE UNKNOWN URLS
// ============================================================

// app.all() handles requests using ALL HTTP methods.
// This route is placed after all application routes.

// If no previous route matches the requested URL, Express reaches this route.
// {*splat} is Express 5 wildcard syntax.
// It matches the remaining URL path.

app.all("/{*splat}", (req, res, next) => {
  // Creating a custom 404 error.
  // next(err) passes it to the centralized error handler below.
  next(new ExpressError(404, "page not found!"));
});


// ============================================================
// 16. CENTRALIZED ERROR HANDLING MIDDLEWARE
// ============================================================

// Express error-handling middleware always has four parameters: err, req, res, next.
// It receives errors passed using next(error) or errors forwarded by wrapAsync.

app.use((err, req, res, next) => {
  // Extracting statusCode and message from the error object.
  // Default values are used if they are not provided.
  let {
    statusCode = 500,
    message = "something went wrong"
  } = err;

  // Rendering error.ejs and passing the error message.
  // statusCode sets the appropriate HTTP response status.
  res.status(statusCode).render("error.ejs", { message });

  // Alternative: Send the error as plain text instead.
  // res.status(statusCode).send(message);

});


// ============================================================
// 17. STARTING THE EXPRESS SERVER
// ============================================================

// app.listen() starts our server on port 8080.
// After starting the server, open:
// http://localhost:8080
// The callback executes when the server starts listening.

app.listen(8080, () => {
  console.log("server is listening to port 8080");
});



// ============================================================
// 14. TEST ROUTE (CURRENTLY COMMENTED)
// ============================================================

// This route was previously used to test MongoDB connection and check whether a listing could be saved.
// Since it is commented, Express will NOT execute this route.
// app.get("/testListing", async (req, res) => {
//   // Creating a sample listing document.
//   let sampleListing = new Listing({
//     title: "My new villa",
//     description: "By the beach",
//     price: 1200,
//     location: "Calangute, Goa",
//     country: "India",
//   });

//   // Saving the sample listing in MongoDB.
//   await sampleListing.save();

//   console.log("sample was saved");
//   res.send("successfull testing");

// });