require("dotenv").config({ path: "../.env" });
const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

// ============================================================
// 1. ORIGINAL INTERNATIONAL SAMPLE LISTING TITLES
// ============================================================

// These are the titles of the old international sample listings.
// We use these exact titles to identify and delete the old demo data.
// This helps replace the original international listings with more relevant Indian sample listings.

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

// This is the main function that controls the execution of the database script.

async function main() {
  // STEP 1: Connect to MongoDB using the connection URL stored in the .env file.
  // mongoose.connect() establishes a connection between our Node.js application and MongoDB.
  await mongoose.connect(process.env.MONGODB_URL);

  // Display a message after a successful database connection.
  console.log("Connected to DB");

  // STEP 2: Inspect existing listings.
  // This function only retrieves and displays existing data.
  // We do not call initDB() here because this execution is currently meant only for inspecting database records.
  await inspectOldListings();
}

// ============================================================
// 3. DATABASE INITIALIZATION
// ============================================================

// This function contains the actual database initialization logic.
// It removes old sample listings and inserts new Indian listings.
// NOTE:
// main() currently calls inspectOldListings(), not initDB().
// Therefore, initDB() will not execute automatically in this script.

const initDB = async () => {
  // ----------------------------------------------------------
  // STEP 1: FIND THE DEMO OWNER
  // ----------------------------------------------------------

  // Find the user whose username is travel_host1.
  // This account will become the owner of all new sample listings.
  const seedOwner = await User.findOne({
    username: "travel_host1",
  });

  // Check whether the demo owner account exists.
  // If the user is not found, stop initialization.
  if (!seedOwner) {
    throw new Error("Seed owner not found. Check username.");
  }

  // Display the owner account found in MongoDB.
  console.log("Seed Owner:", seedOwner.username);

  // ----------------------------------------------------------
  // STEP 2: DELETE OLD INTERNATIONAL SAMPLE LISTINGS
  // ----------------------------------------------------------

  // Find all listings whose titles match the old sample titles.
  // $in is a MongoDB query operator.
  // It matches documents where the title is present in the oldSampleTitles array.
  // We intentionally do not filter by owner because these old demo listings may belong to multiple users.
  const oldListings = await Listing.find({
    title: { $in: oldSampleTitles },
  });

  // Display the number of old international listings found.
  console.log("Old international listings found:", oldListings.length);

  // Delete old listings one by one.
  // A loop is used to process each listing separately.
  for (const listing of oldListings) {
    // Delete the current listing using its MongoDB ID.
    // findOneAndDelete() triggers the corresponding post(findOneAndDelete) middleware defined in listing.js.
    // That middleware also deletes associated reviews.
    await Listing.findOneAndDelete({
      _id: listing._id,
    });

    // Display the title of the deleted listing.
    console.log("Deleted old sample:", listing.title);
  }

  // Display a confirmation after removing old sample listings.
  console.log("Old international sample listings removed");

  // ----------------------------------------------------------
  // STEP 3: PREVENT DUPLICATE INDIAN SAMPLE LISTINGS
  // ----------------------------------------------------------

  // Extract all listing titles from the new Indian sample data.
  // map() creates a new array containing only the title property from each listing object.
  const indianSampleTitles = initData.data.map((listing) => listing.title);

  // Find previously inserted Indian sample listings belonging to the seed owner.
  // The query checks both:
  // 1. Whether the listing title exists in indianSampleTitles.
  // 2. Whether the listing owner matches seedOwner._id.
  const existingIndianListings = await Listing.find({
    title: { $in: indianSampleTitles },
    owner: seedOwner._id,
  });

  // Delete previously inserted matching sample listings.
  // This prevents duplicate Indian demo listings when the initialization function is run again.
  for (const listing of existingIndianListings) {
    await Listing.findOneAndDelete({
      _id: listing._id,
    });

    // Display the title of the removed listing.
    console.log("Removed previous Indian sample:", listing.title);
  }

  // ----------------------------------------------------------
  // STEP 4: ASSIGN OWNER TO NEW INDIAN LISTINGS
  // ----------------------------------------------------------

  // Prepare the new listing objects before inserting them.
  // map() loops through every listing in initData.data.
  // The spread operator (...listing) copies all existing properties of the listing object.
  // owner: seedOwner._id assigns the demo owner's ID to every new listing.
  const updatedListings = initData.data.map((listing) => ({
    ...listing,
    owner: seedOwner._id,
  }));

  // ----------------------------------------------------------
  // STEP 5: INSERT NEW INDIAN LISTINGS
  // ----------------------------------------------------------

  // insertMany() inserts multiple listing documents into the MongoDB listings collection in one operation.
  await Listing.insertMany(updatedListings);

  // Display the number of newly inserted listings.
  console.log(
    `${updatedListings.length} Indian demo listings inserted successfully`,
  );

  // ----------------------------------------------------------
  // STEP 6: VERIFY INSERTED LISTINGS
  // ----------------------------------------------------------

  // Count the listings that:
  // 1. Belong to the seed owner.
  // 2. Have country set to India.
  // countDocuments() returns the number of matching documents.
  const totalIndianListings = await Listing.countDocuments({
    owner: seedOwner._id,
    country: "India",
  });

  // Display the final number of Indian listings.
  console.log("Indian listings belonging to seed owner:", totalIndianListings);

  // Display a success message after initialization is complete.
  console.log("Database initialization completed successfully!");
};

// ============================================================
// 4. INSPECT EXISTING LISTINGS
// ============================================================

// This function retrieves and displays all listings whose country is not India.
// It is useful for checking existing database records before performing a data migration.

const inspectOldListings = async () => {
  // Find listings where country is not equal to India.
  // $ne means "not equal".
  const listings = await Listing.find({
    country: { $ne: "India" },
  });

  // Display the number of matching listings.
  console.log("Existing listings:", listings.length);

  // Loop through every retrieved listing.
  listings.forEach((listing) => {
    // toObject() converts the Mongoose document into a normal JavaScript object.
    // This makes it easier to display the complete listing data.
    console.log("FULL LISTING DATA:", listing.toObject());
  });
};

// ============================================================
// 5. EXECUTE DATABASE SCRIPT
// ============================================================

// Call main() to start the database operation.
main()
  // catch() handles errors that occur during execution.
  // For example:
  // - MongoDB connection failure.
  // - Invalid connection URL.
  // - Database query errors.
  .catch((err) => {
    console.error("Database initialization failed:", err);
  })

  // finally() executes whether the operation succeeds or fails.
  // It ensures that the MongoDB connection is closed.
  .finally(async () => {
    // Disconnect Mongoose from MongoDB.
    await mongoose.disconnect();

    // Display a confirmation message.
    console.log("Database connection closed");
  });
