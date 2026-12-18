const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// ============================================================
// 1. CREATING BOOKING SCHEMA
// ============================================================

const bookingSchema = new Schema(
  {
    // LISTING REFERENCE
    // Stores the ID of the property being booked.
    // ObjectId represents MongoDB's unique document ID.
    // ref: "Listing" creates a relationship with the Listing model.
    // required: true means every booking must belong to a listing.
    listing: {
      type: Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },

    // USER REFERENCE
    // Stores the ID of the user who created the booking.
    // ref: "User" connects this field with the User model.
    // This helps us identify which user made the reservation.
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // CHECK-IN DATE
    // Stores the date on which the guest will arrive.
    // Date type allows MongoDB to store date and time information.
    // required: true ensures that a booking has a check-in date.
    checkIn: {
      type: Date,
      required: true,
    },

    // CHECK-OUT DATE
    // Stores the date on which the guest will leave the property.
    // required: true ensures that a booking has a check-out date.
    checkOut: {
      type: Date,
      required: true,
    },

    // NUMBER OF GUESTS
    // Stores the total number of people included in the booking.
    // type: Number means this field accepts numeric values.
    // min: 1 prevents bookings with zero or negative guests.
    guests: {
      type: Number,
      required: true,
      min: 1,
    },

    // PRICE PER NIGHT
    // Stores the property's price for one night at booking time.
    // We save this value so that existing bookings retain their original price even if the listing price changes later.
    // min: 0 prevents negative prices.
    pricePerNight: {
      type: Number,
      required: true,
      min: 0,
    },

    // TOTAL BOOKING PRICE
    // Stores the complete amount payable for the booking.
    // It is calculated in the booking controller:
    // Total Price = Number of Nights × Price Per Night.
    // This value is stored so we can display the booking amount later.
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    // BOOKING STATUS
    // Tracks the current state of a booking request.
    // Pending   -> Booking request has been submitted.
    // Confirmed -> Host has approved the booking.
    // Cancelled -> Booking has been cancelled.
    // Rejected  -> Host has rejected the booking.
    // enum restricts the status to these four allowed values.
    // default: "Pending" automatically assigns Pending when a new booking is created without a specified status.
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled", "Rejected"],
      default: "Pending",
    },
  },
  {
    // TIMESTAMPS
    // Automatically creates two fields:
    // createdAt -> Date and time when the booking was created.
    // updatedAt -> Date and time when the booking was last updated.
    // Useful for displaying booking history and tracking changes.
    timestamps: true,
  },
);

// ============================================================
// 2. CREATING BOOKING MODEL
// ============================================================

// mongoose.model() creates a model using the bookingSchema.
// The Booking model is used to perform database operations such as creating, finding, updating and deleting bookings.
// Mongoose automatically creates a MongoDB collection named "bookings" for this model.
const Booking = mongoose.model("Booking", bookingSchema);


module.exports = Booking;
