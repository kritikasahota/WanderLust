const mongoose = require("mongoose");

// Mongoose is an ODM (Object Data Modeling) library.
// It allows Node.js applications to interact with MongoDB.

// Schema is a class provided by Mongoose.
// We use it to define the structure and rules of our documents.
const Schema = mongoose.Schema;

const Review = require("./review.js");

// ============================================================
// 1. CREATING LISTING SCHEMA
// ============================================================

// A Schema defines the structure of documents stored in MongoDB.
// It specifies:
// 1. Field names.
// 2. Data types.
// 3. Default values.
// 4. Validation rules.
// 5. Relationships with other collections.
//
// Think of Schema as a blueprint.
// Every Listing document created in WanderLust follows this structure.

const listingSchema = new Schema({
  title: {
    // type: String means the title will store text.
    type: String,
    // required: true means title cannot be missing.
    required: true,
  },

  // Stores the description of the property.
  // Its data type is String.
  // It is optional because required is not set to true.
  description: String,

  image: {
    // Stores the image URL as a String.
    type: String,

    // DEFAULT VALUE:
    // If the user does not provide an image, Mongoose uses this URL as the default value.
    default:
      "https://i.pinimg.com/1200x/34/a6/39/34a6399d9d2671b4ff99aa431cc0f6dd.jpg",

    // SETTER FUNCTION:
    // A setter allows us to modify a value before Mongoose assigns it to the document.
    // 'v' represents the value being assigned to image.
    // If the assigned value matches the specified URL, the setter returns "default link".
    // Otherwise, it returns the original value.
    set: (v) =>
      v === ""
        ? "https://i.pinimg.com/1200x/34/a6/39/34a6399d9d2671b4ff99aa431cc0f6dd.jpg"
        : v,
  },

  // Stores the price of the property.
  price: Number,

  // Stores the property location.
  location: String,

  // Stores the country in which the property is located.
  country: String,

  // ----------------------------------------------------------
  // REVIEWS FIELD - RELATIONSHIP BETWEEN LISTING AND REVIEW
  // ----------------------------------------------------------

  // One listing can have multiple reviews.
  // We store the MongoDB ObjectIds of reviews in this array.
  // We do not store the complete review objects here.
  // type: Schema.Types.ObjectId
  // Specifies that each array element stores an ObjectId.
  // ref: "Review"
  // Establishes a reference to the Review model.
  // This is called referencing in MongoDB.

  // In app.js, we use:
  // Listing.findById(id).populate("reviews")
  // populate() uses this reference to fetch the actual review documents from the Reviews collection.

  reviews: [
    {
      type: Schema.Types.ObjectId,
      ref: "Review",
    },
  ],

  // ----------------------------------------------------------
  // OWNER FIELD - RELATIONSHIP BETWEEN LISTING AND USER
  // ----------------------------------------------------------

  // Stores the ObjectId of the user who created this listing.
  // Each listing has one owner.

  // type: Schema.Types.ObjectId
  // Stores the owner's MongoDB ObjectId.
  // ref: "User"
  // Connects this ObjectId to the User model.

  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
});

// ----------------------------------------------------------
// POST MIDDLEWARE - AUTOMATICALLY DELETE ASSOCIATED REVIEWS
// ----------------------------------------------------------

// This is a Mongoose post middleware (post hook).
// It runs after a findOneAndDelete operation successfully deletes a listing.

// The deleted listing document is received in the "listing" parameter.
listingSchema.post("findOneAndDelete", async (listing) => {
  // Checking whether a listing was actually found and deleted.
  if (listing) {
    // Deleting all reviews whose ObjectIds exist in the deleted listing's reviews array.
    // $in matches any review _id present in listing.reviews.
    // This prevents reviews from remaining in MongoDB after their listing is deleted.
    await Review.deleteMany({ _id: { $in: listing.reviews } });
  }
});

// ============================================================
// 2. CREATING MONGOOSE MODEL
// ============================================================

// mongoose.model() creates a Model using our Schema.
//
// First argument: "Listing". This is the name of our model.
// Second argument: listingSchema. Defines the structure and validation rules.

// A Model is used to interact with MongoDB.

// Mongoose normally converts the model name "Listing" into the MongoDB collection name "listings".
// We use this model in app.js to perform CRUD operations.

const Listing = mongoose.model("Listing", listingSchema);

module.exports = Listing;
