
const mongoose = require("mongoose");

const Schema = mongoose.Schema;

// ============================================================
// 1. CREATING BOOKING SCHEMA
// ============================================================

const bookingSchema = new Schema({

  // LISTING REFERENCE
  // Stores which property the user wants to book.
  // ref: "Listing" connects this ID with the Listing model.
  listing: {
    type: Schema.Types.ObjectId,
    ref: "Listing",
    required: true,
  },

  // USER REFERENCE
  // Stores the ID of the user who created the booking.
  // ref: "User" connects this ID with the User model.
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  // CHECK-IN DATE
  // Date on which the guest will arrive.
  checkIn: {
    type: Date,
    required: true,
  },

  // CHECK-OUT DATE
  // Date on which the guest will leave.
  checkOut: {
    type: Date,
    required: true,
  },

  // NUMBER OF GUESTS
  // Stores how many people will stay at the property.
  guests: {
    type: Number,
    required: true,
    min: 1,
  },

  // PRICE PER NIGHT
  // Saves the property's price when the booking is created.
  // This keeps old bookings unchanged if the listing price changes.
  pricePerNight: {
    type: Number,
    required: true,
    min: 0,
  },

  // TOTAL BOOKING PRICE
  // Calculated on the server:
  // Number of nights × price per night.
  totalPrice: {
    type: Number,
    required: true,
    min: 0,
  },

  // BOOKING STATUS
  // Pending: Booking request submitted.
  // Confirmed: Booking approved.
  // Cancelled: Booking cancelled.
  status: {
    type: String,
    enum: ["Pending", "Confirmed", "Cancelled", "Rejected"],
    default: "Pending",
  },

}, {
  // Automatically adds createdAt and updatedAt fields.
  timestamps: true,
});

// ============================================================
// 2. CREATING BOOKING MODEL
// ============================================================

const Booking = mongoose.model("Booking", bookingSchema);

// Exporting the model for use in controllers and routes.
module.exports = Booking;
