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

  rating: {
    // Stores the user's rating as a number.
    type: Number,
    min: 1,
    max: 5,
  },

  // ----------------------------------------------------------
  // CREATED AT FIELD
  // ----------------------------------------------------------

  createdAt: {
    // Date data type stores date and time information.
    type: Date,

    // DEFAULT VALUE:
    // Date.now is a JavaScript function.
    // It returns the current date and time when called.
    // Mongoose uses this default when a new review is created without a createdAt value.

    // Note: Date.now is passed as a function reference.
    // Mongoose calls it when generating the default value.
    default: Date.now(),
  },

  // ----------------------------------------------------------
  // AUTHOR FIELD - RELATIONSHIP BETWEEN REVIEW AND USER
  // ----------------------------------------------------------

  // Stores the MongoDB ObjectId of the user who wrote this review.
  // Each review is associated with a user.

  // type: Schema.Types.ObjectId
  // Stores the author's MongoDB ObjectId.
  // ref: "User"
  // Connects this ObjectId to the User model.
  // This allows us to use populate("author") to fetch the author's details.

  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
});

module.exports = mongoose.model("Review", reviewSchema);
