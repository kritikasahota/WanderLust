
const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");

// ============================================================
// 1. CREATE BOOKING
// ============================================================


// ============================================================
// 1. CREATE BOOKING
// ============================================================

module.exports.createBooking = async (req, res) => {

  const { listingId } = req.params;

  // Check whether booking details were submitted.
  if (!req.body.booking) {
    req.flash("error", "Please provide booking details.");
    return res.redirect(`/listings/${listingId}`);
  }

  const { checkIn, checkOut, guests } = req.body.booking;

  // Find the property for which the guest wants to book.
  const listing = await Listing.findById(listingId);

  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Convert selected dates into JavaScript Date objects.
  const startDate = new Date(checkIn);
  const endDate = new Date(checkOut);

  // Get today's date at UTC midnight.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // Validate check-in and check-out dates.
  if (
    !checkIn ||
    !checkOut ||
    isNaN(startDate.getTime()) ||
    isNaN(endDate.getTime()) ||
    startDate < today ||
    endDate <= startDate
  ) {
    req.flash("error", "Please select valid check-in and check-out dates.");
    return res.redirect(`/listings/${listingId}`);
  }

  // Convert guest count into a number.
  const guestCount = Number(guests);

  // Validate the number of guests.
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    req.flash("error", "Please enter a valid number of guests.");
    return res.redirect(`/listings/${listingId}`);
  }

  // ==========================================
  // CHECK BOOKING AVAILABILITY
  // ==========================================

  // Find an existing confirmed booking that overlaps
  // with the selected check-in and check-out dates.

  const existingBooking = await Booking.findOne({
    listing: listingId,
    status: "Confirmed",

    // Existing check-in must be before the new check-out.
    checkIn: { $lt: endDate },

    // Existing check-out must be after the new check-in.
    checkOut: { $gt: startDate },
  });

  if (existingBooking) {
    req.flash(
      "error",
      "This property is already booked for those dates. Please select different dates."
    );

    return res.redirect(`/listings/${listingId}`);
  }

  // ==========================================
  // CALCULATE TOTAL PRICE
  // ==========================================

  const millisecondsPerDay = 1000 * 60 * 60 * 24;

  // Calculate the number of nights.
  const numberOfNights = Math.round(
    (endDate - startDate) / millisecondsPerDay
  );

  // Calculate total booking amount.
  const totalPrice = numberOfNights * listing.price;

  // ==========================================
  // CREATE BOOKING
  // ==========================================

  const newBooking = new Booking({

    listing: listing._id,

    user: req.user._id,

    checkIn: startDate,

    checkOut: endDate,

    guests: guestCount,

    pricePerNight: listing.price,

    totalPrice: totalPrice,

  });

  // Save the booking in MongoDB.
  await newBooking.save();

  req.flash("success", "Your booking request has been submitted!");

  return res.redirect(`/listings/${listingId}`);
};



// ============================================================
// 2. DISPLAY MY BOOKINGS
// ============================================================

module.exports.myBookings = async (req, res) => {

  const bookings = await Booking.find({
    user: req.user._id
  })
    .populate("listing")
    .sort({ createdAt: -1 });

  res.render("bookings/myBookings.ejs", { bookings });
};


// ============================================================
// 3. CANCEL BOOKING
// ============================================================

module.exports.cancelBooking = async (req, res) => {

  // Get the booking ID from the URL.
  const { bookingId } = req.params;

  // Find only a booking belonging to the logged-in user.
  const booking = await Booking.findOne({
    _id: bookingId,
    user: req.user._id
  });

  // Check whether the booking exists.
  if (!booking) {
    req.flash("error", "Booking not found!");
    return res.redirect("/bookings");
  }

  // Prevent cancellation of an already cancelled booking.
  if (booking.status === "Cancelled") {
    req.flash("error", "This booking is already cancelled!");
    return res.redirect("/bookings");
  }

  // Update the booking status.
  booking.status = "Cancelled";

  // Save the updated booking in MongoDB.
  await booking.save();

  req.flash("success", "Your booking has been cancelled!");

  res.redirect("/bookings");
};

// ============================================================
// 4. CONFIRM BOOKING
// ============================================================

module.exports.confirmBooking = async (req, res) => {

  const { bookingId } = req.params;

  // Find the booking and populate its property.
  const booking = await Booking.findById(bookingId)
    .populate("listing");

  if (!booking || !booking.listing) {
    req.flash("error", "Booking or property not found!");
    return res.redirect("/host/dashboard");
  }

  // Verify that the logged-in user owns this property.
  if (!booking.listing.owner.equals(req.user._id)) {
    req.flash("error", "You are not authorized to manage this booking!");
    return res.redirect("/host/dashboard");
  }

  // Only pending bookings can be confirmed.
  if (booking.status !== "Pending") {
    req.flash("error", "This booking is no longer pending!");
    return res.redirect("/host/dashboard");
  }

  // Check for overlapping confirmed bookings.
  const existingBooking = await Booking.findOne({
    _id: { $ne: booking._id },
    listing: booking.listing._id,
    status: "Confirmed",
    checkIn: { $lt: booking.checkOut },
    checkOut: { $gt: booking.checkIn },
  });

  if (existingBooking) {
    req.flash("error", "These dates are already booked!");
    return res.redirect("/host/dashboard");
  }

  booking.status = "Confirmed";
  await booking.save();

  req.flash("success", "Reservation confirmed successfully!");

  res.redirect("/host/dashboard");
};


// ============================================================
// 5. REJECT BOOKING
// ============================================================

module.exports.rejectBooking = async (req, res) => {

  const { bookingId } = req.params;

  const booking = await Booking.findById(bookingId)
    .populate("listing");

  if (!booking || !booking.listing) {
    req.flash("error", "Booking or property not found!");
    return res.redirect("/host/dashboard");
  }

  // Verify property ownership.
  if (!booking.listing.owner.equals(req.user._id)) {
    req.flash("error", "You are not authorized to manage this booking!");
    return res.redirect("/host/dashboard");
  }

  if (booking.status !== "Pending") {
    req.flash("error", "Only pending bookings can be rejected!");
    return res.redirect("/host/dashboard");
  }

  booking.status = "Rejected";
  await booking.save();

  req.flash("success", "Reservation rejected successfully!");

  res.redirect("/host/dashboard");
};