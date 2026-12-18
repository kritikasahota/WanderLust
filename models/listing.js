const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");

// ============================================================
// 1. CREATING LISTING SCHEMA
// ============================================================

const listingSchema = new Schema({
  // TITLE FIELD
  // Stores the name or title of the property.
  title: {
    type: String, // Stores text.
    required: true, // Every listing must have a title.
  },

  // DESCRIPTION FIELD
  // Stores detailed information about the property.
  // Optional because required is not set to true.
  description: String,

  // SINGLE IMAGE FIELD (LEGACY SUPPORT)
  // Stores one image's information.
  // url contains the Cloudinary image URL.
  // filename contains the Cloudinary image identifier.
  // This field supports older listings and fallback image display.
  image: {
    url: String,
    filename: String,
  },

  // MULTIPLE PROPERTY IMAGES
  // Stores multiple images uploaded for one listing.
  // Each image is an object containing:
  // url      -> Image URL from Cloudinary.
  // filename -> Cloudinary image identifier.
  // An array allows one property to have multiple photos.
  images: [
    {
      url: String,
      filename: String,
    },
  ],

  // PRICE FIELD
  // Stores the property's price per night.
  // Number is used because price is a numeric value.
  price: Number,

  // LOCATION FIELD
  // Stores the city, area, or location of the property.
  location: String,

  // COUNTRY FIELD
  // Stores the country where the property is located.
  country: String,

  // GEOGRAPHICAL COORDINATES
  // Stores the geographical location of the property.
  // These coordinates can be used for maps and nearby-place searches.
  geometry: {
    // TYPE OF GEOMETRY
    // GeoJSON uses "Point" to represent a single geographical location.
    type: {
      type: String,

      // enum restricts the geometry type to "Point".
      enum: ["Point"],

      // Automatically assigns Point if no type is provided.
      default: "Point",
    },

    // COORDINATES ARRAY
    // Stores geographical coordinates in this order: [longitude, latitude]
    // default: undefined means the array is not automatically initialized when coordinates are not provided.
    coordinates: {
      type: [Number],
      default: undefined,
    },
  },

  // PROPERTY TYPE
  // Stores the type of accommodation.
  // Examples: Hotel, Villa, Apartment, Cottage.
  propertyType: {
    type: String,

    // If no property type is provided, it defaults to Other.
    default: "Other",
  },

  // LISTING CATEGORY
  // Stores the travel category of the property.
  // Used for category-based filtering on the listings page.
  // Examples:
  // Mountains -> Properties in mountain destinations.
  // Beach     -> Properties near beaches.
  // City      -> Properties in cities.
  // Camping   -> Camping accommodations.
  // Arctic    -> Properties in cold destinations.
  // Rooms     -> Room-based accommodations.
  // Trending  -> Trending travel listings.
  category: {
    type: String,

    // enum allows only the listed category values.
    enum: [
      "Mountains",
      "Beach",
      "City",
      "Camping",
      "Arctic",
      "Rooms",
      "Trending",
    ],

    // Rooms is assigned when no category is provided.
    default: "Rooms",
  },

  // AMENITIES
  // Stores the facilities available at the property.
  // Examples: Wi-Fi, Swimming Pool, Parking, AC.
  // type: [String] means multiple text values can be stored.
  // default: [] initializes an empty array.
  amenities: {
    type: [String],
    default: [],
  },

  // PROPERTY HIGHLIGHTS
  // Stores special features of the property.
  // Examples: Mountain View, Private Balcony, Beachfront.
  // A listing can have multiple highlights.
  highlights: {
    type: [String],
    default: [],
  },

  // TRENDING STATUS
  // Boolean stores either true or false.
  // Used to identify listings marked as trending.
  // true  -> Listing is trending.
  // false -> Listing is not trending.
  isTrending: {
    type: Boolean,
    default: false,
  },

  // ----------------------------------------------------------
  // REVIEWS FIELD - LISTING AND REVIEW RELATIONSHIP
  // ----------------------------------------------------------

  // One listing can have multiple reviews.
  // This array stores the ObjectIds of associated reviews.
  // Schema.Types.ObjectId represents MongoDB document IDs.
  // ref: "Review" connects these IDs with the Review model.
  // populate("reviews") retrieves the actual Review documents from the reviews collection using these references.
  reviews: [
    {
      type: Schema.Types.ObjectId,
      ref: "Review",
    },
  ],

  // ----------------------------------------------------------
  // OWNER FIELD - LISTING AND USER RELATIONSHIP
  // ----------------------------------------------------------

  // Each listing belongs to a user (host).
  // This field stores the ObjectId of the user who created it.

  // ref: "User" connects this ID with the User model.
  // populate("owner") retrieves the actual User document.

  // It is also used to check ownership before allowing operations such as editing or deleting a listing.
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
});

// ============================================================
// 2. POST MIDDLEWARE - DELETE ASSOCIATED REVIEWS
// ============================================================

// Middleware is code that executes during a Mongoose operation.

// A post middleware executes AFTER the specified operation.
// "findOneAndDelete" runs after a document is deleted using findOneAndDelete() or findByIdAndDelete().
// This middleware automatically removes reviews belonging to a listing when that listing is deleted.

listingSchema.post("findOneAndDelete", async (listing) => {
  // Check whether a listing was actually found and deleted.
  if (listing) {
    // listing.reviews contains the ObjectIds of its reviews.
    // $in is a MongoDB operator that matches documents whose _id exists in the supplied array.
    // Review.deleteMany() deletes all Review documents whose IDs are present in listing.reviews.
    // This prevents orphaned reviews from remaining in the database after their listing is deleted.
    await Review.deleteMany({
      _id: { $in: listing.reviews },
    });
  }
});

// ============================================================
// 3. CREATING MONGOOSE MODEL
// ============================================================

// mongoose.model() creates a Model using the defined Schema.
// First argument: "Listing" - name of the model.
// Second argument: listingSchema - schema used by the model.

// Mongoose converts the model name into the collection name "listings" by default.


const Listing = mongoose.model("Listing", listingSchema);


module.exports = Listing;
