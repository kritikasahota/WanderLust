
const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");

// ============================================================
// 1. CREATE BOOKING
// ============================================================

// This controller handles the booking process when a guest submits the booking form for a particular property.

module.exports.createBooking = async (req, res) => {

  // Get the listing ID from the URL parameters.
  const { listingId } = req.params;

  // Check whether booking details were submitted through the form.
  if (!req.body.booking) {
    req.flash("error", "Please provide booking details.");
    return res.redirect(`/listings/${listingId}`);
  }

  // Extract check-in date, check-out date and number of guests from the submitted booking form.
  const { checkIn, checkOut, guests } = req.body.booking;

  // Find the property in MongoDB using its listing ID.
  const listing = await Listing.findById(listingId);

  // If the property does not exist, display an error message and redirect the user to the listings page.
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Convert the selected date strings into JavaScript Date objects.
  // This allows us to compare dates and calculate the stay duration.
  const startDate = new Date(checkIn);
  const endDate = new Date(checkOut);

  // Get today's date at UTC midnight.
  // This removes the current time so that we compare dates only.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // Validate check-in and check-out dates.
  // Conditions:
  // 1. Both dates must be provided.
  // 2. Both dates must be valid.
  // 3. Check-in cannot be in the past.
  // 4. Check-out must be after check-in.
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

  // Convert the guest count from a string into a number.
  const guestCount = Number(guests);

  // Validate the guest count. It must be a whole number and at least 1.
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    req.flash("error", "Please enter a valid number of guests.");
    return res.redirect(`/listings/${listingId}`);
  }

  // ==========================================
  // CHECK BOOKING AVAILABILITY
  // ==========================================

  // Check whether another confirmed booking already exists for this property during the selected dates.
  const existingBooking = await Booking.findOne({
    listing: listingId,

    // Only consider confirmed bookings.
    status: "Confirmed",

    // Existing booking's check-in must be before the new booking's check-out.
    checkIn: { $lt: endDate },

    // Existing booking's check-out must be after the new booking's check-in.
    checkOut: { $gt: startDate },
  });

  // If an overlapping confirmed booking is found, the property is unavailable for the selected dates.
  if (existingBooking) {
    req.flash(
      "error",
      "This property is already booked for those dates. Please select different dates.",
    );

    return res.redirect(`/listings/${listingId}`);
  }

  // ==========================================
  // CALCULATE TOTAL PRICE
  // ==========================================

  // Number of milliseconds in one day.
  const millisecondsPerDay = 1000 * 60 * 60 * 24;

  // Calculate the total number of nights between check-in and check-out by dividing the time difference by one day.
  const numberOfNights = Math.round((endDate - startDate) / millisecondsPerDay);

  // Calculate the total booking amount.
  // Formula: Number of Nights × Property Price Per Night.
  const totalPrice = numberOfNights * listing.price;

  // ==========================================
  // CREATE BOOKING
  // ==========================================

  // Create a new booking document using the Booking model.
  const newBooking = new Booking({

    // Reference to the property being booked.
    listing: listing._id,

    // Reference to the currently logged-in user.
    user: req.user._id,

    // Store the selected check-in and check-out dates.
    checkIn: startDate,
    checkOut: endDate,

    // Store the number of guests.
    guests: guestCount,

    // Save the property's current price per night.
    pricePerNight: listing.price,

    // Save the calculated total booking amount.
    totalPrice: totalPrice,
  });

  // Save the new booking document in MongoDB.
  await newBooking.save();

  // Display a success flash message after saving the booking.
  req.flash("success", "Your booking request has been submitted!");

  // Redirect the user back to the property details page.
  return res.redirect(`/listings/${listingId}`);
};


// ============================================================
// 2. DISPLAY MY BOOKINGS
// ============================================================

// This controller displays all bookings made by the currently logged-in user.

module.exports.myBookings = async (req, res) => {

  // Find all bookings that belong to the logged-in user.
  const bookings = await Booking.find({
    user: req.user._id,
  })

    // Populate replaces the listing reference ID with the actual property document from the Listing collection.
    .populate("listing")

    // Display the latest bookings first.
    .sort({ createdAt: -1 });

  // Render the My Bookings page and pass the bookings data to the EJS template.
  res.render("bookings/myBookings.ejs", { bookings });
};


// ============================================================
// 3. CANCEL BOOKING
// ============================================================

// This controller allows a guest to cancel their own booking.

module.exports.cancelBooking = async (req, res) => {

  // Get the booking ID from the URL parameters.
  const { bookingId } = req.params;

  // Find the booking using both booking ID and user ID.
  // This ensures that users can only cancel their own bookings.
  const booking = await Booking.findOne({
    _id: bookingId,
    user: req.user._id,
  });

  // If no matching booking exists, display an error.
  if (!booking) {
    req.flash("error", "Booking not found!");
    return res.redirect("/bookings");
  }

  // Prevent the user from cancelling an already cancelled booking.
  if (booking.status === "Cancelled") {
    req.flash("error", "This booking is already cancelled!");
    return res.redirect("/bookings");
  }

  // Update the booking status to Cancelled.
  // The booking record is not deleted from MongoDB.
  booking.status = "Cancelled";

  // Save the updated booking document in MongoDB.
  await booking.save();

  // Display a success message.
  req.flash("success", "Your booking has been cancelled!");

  // Redirect the user to the My Bookings page.
  res.redirect("/bookings");
};


// ============================================================
// 4. CONFIRM BOOKING
// ============================================================

// This controller allows a property owner (host) to confirm a pending booking request.

module.exports.confirmBooking = async (req, res) => {

  // Get the booking ID from the URL.
  const { bookingId } = req.params;

  // Find the booking and populate its listing information.
  // We need listing details to verify property ownership.
  const booking = await Booking.findById(bookingId).populate("listing");

  // Check whether the booking or its associated property exists.
  if (!booking || !booking.listing) {
    req.flash("error", "Booking or property not found!");
    return res.redirect("/host/dashboard");
  }

  // Check whether the logged-in user owns this property.
  // ObjectId.equals() compares MongoDB ObjectIds correctly.
  if (!booking.listing.owner.equals(req.user._id)) {
    req.flash("error", "You are not authorized to manage this booking!");
    return res.redirect("/host/dashboard");
  }

  // Only bookings with Pending status can be confirmed.
  if (booking.status !== "Pending") {
    req.flash("error", "This booking is no longer pending!");
    return res.redirect("/host/dashboard");
  }

  // Check whether another confirmed booking overlaps with this booking's selected dates.
  const existingBooking = await Booking.findOne({

    // Exclude the current booking from the search.
    _id: { $ne: booking._id },

    // Search for bookings belonging to the same property.
    listing: booking.listing._id,

    // Only confirmed bookings should block availability.
    status: "Confirmed",

    // Check for overlapping check-in and check-out dates.
    checkIn: { $lt: booking.checkOut },
    checkOut: { $gt: booking.checkIn },
  });

  // If another confirmed booking overlaps, prevent the host from confirming this booking.
  if (existingBooking) {
    req.flash("error", "These dates are already booked!");
    return res.redirect("/host/dashboard");
  }

  // Update the booking status to Confirmed.
  booking.status = "Confirmed";

  // Save the updated booking in MongoDB.
  await booking.save();

  // Display a success message.
  req.flash("success", "Reservation confirmed successfully!");

  // Redirect the host to the dashboard.
  res.redirect("/host/dashboard");
};


// ============================================================
// 5. REJECT BOOKING
// ============================================================

// This controller allows the property owner to reject a pending booking request.

module.exports.rejectBooking = async (req, res) => {

  // Get the booking ID from the URL parameters.
  const { bookingId } = req.params;

  // Find the booking and populate its associated property.
  const booking = await Booking.findById(bookingId).populate("listing");

  // Check whether the booking and property exist.
  if (!booking || !booking.listing) {
    req.flash("error", "Booking or property not found!");
    return res.redirect("/host/dashboard");
  }

  // Verify that the logged-in user owns the property.
  // Only the property owner can reject its booking requests.
  if (!booking.listing.owner.equals(req.user._id)) {
    req.flash("error", "You are not authorized to manage this booking!");
    return res.redirect("/host/dashboard");
  }

  // Only pending bookings can be rejected.
  if (booking.status !== "Pending") {
    req.flash("error", "Only pending bookings can be rejected!");
    return res.redirect("/host/dashboard");
  }

  // Change the booking status to Rejected.
  booking.status = "Rejected";

  // Save the updated booking document in MongoDB.
  await booking.save();

  // Display a success message.
  req.flash("success", "Reservation rejected successfully!");

  // Redirect the host to the dashboard.
  res.redirect("/host/dashboard");
};
