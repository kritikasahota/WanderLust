const Listing = require("../models/listing.js");
const Booking = require("../models/booking.js");

// ============================================================
// 1. HOST DASHBOARD
// ============================================================

// This controller displays the dashboard of the logged-in host.
// It shows the host's properties, received bookings and statistics.

module.exports.dashboard = async (req, res) => {
  // ==========================================
  // FETCH HOST LISTINGS
  // ==========================================

  // Find all properties created by the currently logged-in host.
  // req.user._id contains the ID of the logged-in user.
  // The owner field in the Listing collection stores the ID of the user who created the property.

  const listings = await Listing.find({
    owner: req.user._id,
  });

  // ==========================================
  // GET LISTING IDS
  // ==========================================

  // Extract the MongoDB IDs of all properties owned by the host.
  // map() creates a new array containing only the _id of each listing.
  // Example:
  // listings = [{ _id: 101 }, { _id: 102 }]
  // listingIds = [101, 102]

  const listingIds = listings.map((listing) => listing._id);

  // ==========================================
  // FETCH BOOKINGS
  // ==========================================

  // Find all bookings received for the host's properties.
  // $in is a MongoDB operator that matches documents where the listing field contains any ID from listingIds.
  // This ensures that the host only sees bookings related to their own properties.

  const bookings = await Booking.find({
    listing: { $in: listingIds },
  })

    // Populate the listing reference.
    // Instead of getting only the listing ID, we get the complete property information.
    .populate("listing")

    // Populate the user reference.
    // This gives us the guest's information, such as their name and email.
    .populate("user")

    // Sort bookings by creation date in descending order.
    // -1 means newest bookings appear first.
    .sort({ createdAt: -1 });

  // ==========================================
  // CALCULATE DASHBOARD STATISTICS
  // ==========================================

  // Total number of properties owned by the host.
  // length returns the number of elements in the listings array.

  const totalListings = listings.length;

  // Total number of bookings received for all host properties.
  const totalBookings = bookings.length;

  // Count bookings whose status is Pending.
  //
  // filter() creates a new array containing only the bookings that satisfy the given condition.
  // length returns the total number of pending bookings.

  const pendingBookings = bookings.filter(
    (booking) => booking.status === "Pending",
  ).length;

  // Count bookings whose status is Confirmed.
  // Only bookings with Confirmed status are included.

  const confirmedBookings = bookings.filter(
    (booking) => booking.status === "Confirmed",
  ).length;

  // ==========================================
  // CALCULATE TOTAL EARNINGS
  // ==========================================

  // Calculate total earnings from confirmed bookings only.
  // Step 1: filter() selects only confirmed bookings.
  // Step 2: reduce() adds the totalPrice of every confirmed booking to calculate the final earnings.
  // total represents the accumulated amount.
  // booking.totalPrice represents the amount of one booking.
  // 0 is the initial value of the accumulator.

  const totalEarnings = bookings

    // Include only confirmed bookings.
    .filter((booking) => booking.status === "Confirmed")

    // Add the total price of all confirmed bookings.
    .reduce((total, booking) => total + booking.totalPrice, 0);

  // ==========================================
  // RENDER HOST DASHBOARD
  // ==========================================

  // Render the host dashboard EJS page.
  // Pass all fetched data and calculated statistics to the EJS template so that they can be displayed dynamically on the dashboard.

  res.render("host/dashboard.ejs", {
    // Host's property details.
    listings,

    // Booking details with populated listing and user information.
    bookings,

    // Dashboard statistics.
    totalListings,
    totalBookings,
    pendingBookings,
    confirmedBookings,
    totalEarnings,
  });
};
