const mongoose = require("mongoose");

// Mongoose is an ODM (Object Data Modeling) library.
// It allows Node.js applications to interact with MongoDB.

// Schema defines the structure and validation rules of documents.
const Schema = mongoose.Schema;

// Importing the Review model.
// It is used in the post middleware to delete associated reviews.
const Review = require("./review.js");

// ============================================================
// 1. CREATING LISTING SCHEMA
// ============================================================

const listingSchema = new Schema({
  // TITLE FIELD
  title: {
    type: String, // Stores text.
    required: true, // Title must be provided.
  },

  // Stores the property description.
  // Optional because required is not set to true.
  description: String,

  // Stores image information returned by Cloudinary.
  // url contains the image URL.
  // filename contains the Cloudinary image identifier.
  image: {
    url: String,
    filename: String,
  },


  // MULTIPLE PROPERTY IMAGES
  // Stores multiple images uploaded for one listing.
  // Each image contains its Cloudinary URL and filename.
  images: [
    {
      url: String,
      filename: String,
    },
  ],

  // Stores the property price as a number.
  price: Number,

  // Stores the property location.
  location: String,

  // Stores the property's country.
  country: String,

  // GEOGRAPHICAL COORDINATES
// Stores the property's geographical location.
geometry: {
  type: {
    type: String,
    enum: ["Point"],
    default: "Point",
  },
  coordinates: {
    type: [Number],
    default: undefined,
  },
},


  // PROPERTY TYPE
  // Stores the category of accommodation.
  propertyType: {
    type: String,
    default: "Other",
  },


  // LISTING CATEGORY
  // Stores the travel category of the property.
  // Examples: Mountains, Beach, City, Camping, Arctic, Rooms.
  category: {
    type: String,
    enum: [
      "Mountains",
      "Beach",
      "City",
      "Camping",
      "Arctic",
      "Rooms",
      "Trending"
    ],
    default: "Rooms"
  },


  // AMENITIES
  // Stores facilities available at the property.
  // A listing can have multiple amenities.
  amenities: {
    type: [String],
    default: [],
  },

  // PROPERTY HIGHLIGHTS
  // Stores special features that make the property unique.
  highlights: {
    type: [String],
    default: [],
  },
   

isTrending: {
    type: Boolean,
    default: false
},


  // ----------------------------------------------------------
  // REVIEWS FIELD - LISTING AND REVIEW RELATIONSHIP
  // ----------------------------------------------------------

  // One listing can have multiple reviews.
  // We store the ObjectIds of those reviews in an array.
  //
  // Schema.Types.ObjectId specifies the data type.
  // ref: "Review" connects these IDs to the Review model.
  //
  // populate("reviews") uses this reference to retrieve
  // the actual Review documents from the reviews collection.

  reviews: [
    {
      type: Schema.Types.ObjectId,
      ref: "Review",
    },
  ],

  // ----------------------------------------------------------
  // OWNER FIELD - LISTING AND USER RELATIONSHIP
  // ----------------------------------------------------------

  // Each listing has one owner.
  // This field stores the ObjectId of the user who created it.
  // ref: "User" connects the stored ObjectId to the User model.
  // populate("owner") retrieves the actual User document.

  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
});

// ============================================================
// 2. POST MIDDLEWARE - DELETE ASSOCIATED REVIEWS
// ============================================================

// A post middleware (post hook) executes after a Mongoose operation.
// findOneAndDelete middleware runs after a document is deleted using findOneAndDelete() or findByIdAndDelete().

listingSchema.post("findOneAndDelete", async (listing) => {
  // Check whether a listing was actually found and deleted.
  if (listing) {
    // $in is a MongoDB operator that matches any value present in the specified array.
    // listing.reviews contains the ObjectIds of associated reviews.
    // Review.deleteMany() deletes all matching Review documents.
    // This prevents orphaned reviews from remaining in MongoDB.
    await Review.deleteMany({ _id: { $in: listing.reviews } });
  }
});

// ============================================================
// 3. CREATING MONGOOSE MODEL
// ============================================================

// mongoose.model() creates a Model using the defined Schema.
// First argument: "Listing" - model name.
// Second argument: listingSchema - schema used by the model.
// Mongoose converts "Listing" into the collection name "listings" by default.

const Listing = mongoose.model("Listing", listingSchema);

// Exporting the model so other files can import and use it.
module.exports = Listing;
