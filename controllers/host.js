
const Listing = require("../models/listing.js");
const Booking = require("../models/booking.js");

// ============================================================
// 1. HOST DASHBOARD
// ============================================================

module.exports.dashboard = async (req, res) => {

  // Find all properties created by the logged-in host.
  const listings = await Listing.find({
    owner: req.user._id
  });

  // Get the IDs of the host's properties.
  const listingIds = listings.map(listing => listing._id);

  // Find all bookings received for these properties.
  const bookings = await Booking.find({
    listing: { $in: listingIds }
  })
    .populate("listing")
    .populate("user")
    .sort({ createdAt: -1 });

  // Calculate dashboard statistics.
  const totalListings = listings.length;

  const totalBookings = bookings.length;

  const pendingBookings = bookings.filter(
    booking => booking.status === "Pending"
  ).length;

  const confirmedBookings = bookings.filter(
    booking => booking.status === "Confirmed"
  ).length;

  // Calculate earnings from confirmed bookings only.
  const totalEarnings = bookings
    .filter(booking => booking.status === "Confirmed")
    .reduce((total, booking) => total + booking.totalPrice, 0);

  // Render the host dashboard.
  res.render("host/dashboard.ejs", {
    listings,
    bookings,
    totalListings,
    totalBookings,
    pendingBookings,
    confirmedBookings,
    totalEarnings
  });
};
