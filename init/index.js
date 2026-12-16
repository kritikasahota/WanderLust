
require("dotenv").config({ path: "../.env" });

const mongoose = require("mongoose");

const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

// ============================================================
// 1. ORIGINAL INTERNATIONAL SAMPLE LISTING TITLES
// ============================================================

const oldSampleTitles = [
  "Cozy Beachfront Cottage",
  "Modern Loft in Downtown",
  "Mountain Retreat",
  "Historic Villa in Tuscany",
  "Secluded Treehouse Getaway",
  "Beachfront Paradise",
  "Rustic Cabin by the Lake",
  "Luxury Penthouse with City Views",
  "Ski-In/Ski-Out Chalet",
  "Safari Lodge in the Serengeti",
  "Historic Canal House",
  "Private Island Retreat",
  "Charming Cottage in the Cotswolds",
  "Historic Brownstone in Boston",
  "Beachfront Bungalow in Bali",
  "Mountain View Cabin in Banff",
  "Art Deco Apartment in Miami",
  "Tropical Villa in Phuket",
  "Historic Castle in Scotland",
  "Desert Oasis in Dubai",
  "Rustic Log Cabin in Montana",
  "Beachfront Villa in Greece",
  "Eco-Friendly Treehouse Retreat",
  "Historic Cottage in Charleston",
  "Modern Apartment in Tokyo",
  "Lakefront Cabin in New Hampshire",
  "Luxury Villa in the Maldives",
  "Ski Chalet in Aspen",
  "Secluded Beach House in Costa Rica",
];

// ============================================================
// 2. DATABASE CONNECTION
// ============================================================

async function main() {
  await mongoose.connect(process.env.MONGODB_URL);

  console.log("Connected to DB");

  // Only inspect existing listings.
  // Do not run initDB() during migration inspection.
  await inspectOldListings();
}

// ============================================================
// 3. DATABASE INITIALIZATION
// ============================================================

const initDB = async () => {

  // STEP 1: FIND THE DEMO OWNER

  // All new Indian sample listings will belong to travel_host1.

  const seedOwner = await User.findOne({
    username: "travel_host1",
  });

  if (!seedOwner) {
    throw new Error("Seed owner not found. Check username.");
  }

  console.log("Seed Owner:", seedOwner.username);


  // STEP 2: DELETE OLD INTERNATIONAL SAMPLE LISTINGS

  // We inspected these exact titles in the database.
  // They are the original sample listings from the old data.js.
  // We intentionally do not filter by owner because they
  // were distributed among multiple demo users.

  const oldListings = await Listing.find({
    title: { $in: oldSampleTitles },
  });

  console.log(
    "Old international listings found:",
    oldListings.length
  );

  // Delete one by one using findOneAndDelete.
  // This triggers the post(findOneAndDelete) middleware
  // in listing.js, which also deletes associated reviews.

  for (const listing of oldListings) {
    await Listing.findOneAndDelete({
      _id: listing._id,
    });

    console.log("Deleted old sample:", listing.title);
  }

  console.log("Old international sample listings removed");


  // STEP 3: PREVENT DUPLICATE INDIAN SAMPLE LISTINGS

  // If this script is run again, previously inserted Indian
  // demo listings belonging to our seed owner are removed first.

  const indianSampleTitles = initData.data.map(
    (listing) => listing.title
  );

  const existingIndianListings = await Listing.find({
    title: { $in: indianSampleTitles },
    owner: seedOwner._id,
  });

  for (const listing of existingIndianListings) {
    await Listing.findOneAndDelete({
      _id: listing._id,
    });

    console.log("Removed previous Indian sample:", listing.title);
  }


  // STEP 4: ASSIGN OWNER TO NEW INDIAN LISTINGS

  const updatedListings = initData.data.map((listing) => ({
    ...listing,
    owner: seedOwner._id,
  }));


  // STEP 5: INSERT NEW INDIAN LISTINGS

  await Listing.insertMany(updatedListings);

  console.log(
    `${updatedListings.length} Indian demo listings inserted successfully`
  );


  // STEP 6: VERIFY INSERTED LISTINGS

  const totalIndianListings = await Listing.countDocuments({
    owner: seedOwner._id,
    country: "India",
  });

  console.log(
    "Indian listings belonging to seed owner:",
    totalIndianListings
  );

  console.log("Database initialization completed successfully!");
};

const inspectOldListings = async () => {
  const listings = await Listing.find({
    country: { $ne: "India" },
  });

  console.log("Existing listings:", listings.length);

  listings.forEach((listing) => {
    console.log("FULL LISTING DATA:", listing.toObject());
  });
};
// ============================================================
// 4. EXECUTE INITIALIZATION
// ============================================================

main()
  .catch((err) => {
    console.error("Database initialization failed:", err);
  })
  .finally(async () => {
    await mongoose.disconnect();
    console.log("Database connection closed");
  });
