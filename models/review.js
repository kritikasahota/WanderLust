const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// ============================================================
// 1. CREATING REVIEW SCHEMA
// ============================================================

const reviewSchema = new Schema({
  // ----------------------------------------------------------
  // COMMENT FIELD
  // ----------------------------------------------------------

  // Stores the text written by the user in a review.
  // Example: "Amazing place! Had a wonderful experience."
  // String means this field stores text.
  // It is optional because required: true is not specified.
  comment: String,

  // ----------------------------------------------------------
  // RATING FIELD
  // ----------------------------------------------------------

  // Stores the rating given by the user for a property.
  rating: {
    // Number means this field accepts numeric values.
    type: Number,

    // min: 1 prevents ratings below 1.
    min: 1,

    // max: 5 prevents ratings above 5.
    max: 5,
  },

  // ----------------------------------------------------------
  // CREATED AT FIELD
  // ----------------------------------------------------------

  // Stores the date and time when the review was created.
  createdAt: {
    // Date stores date and time information.
    type: Date,

    // DEFAULT VALUE: Date.now() returns the current date and time.
    // Mongoose uses this value if createdAt is not provided.
    default: Date.now(),
  },

  // ----------------------------------------------------------
  // AUTHOR FIELD - RELATIONSHIP BETWEEN REVIEW AND USER
  // ----------------------------------------------------------

  // Stores the MongoDB ObjectId of the user who wrote the review.
  // type: Schema.Types.ObjectId
  // Stores the author's unique MongoDB document ID.
  // ref: "User" Connects this ObjectId to the User model.
  // populate("author") can then retrieve the actual user document instead of returning only the ObjectId.
  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
});

// ============================================================
// 2. CREATING AND EXPORTING REVIEW MODEL
// ============================================================

module.exports = mongoose.model("Review", reviewSchema);
