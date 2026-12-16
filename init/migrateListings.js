
require("dotenv").config({ path: "../.env" });

const mongoose = require("mongoose");
const Listing = require("../models/listing.js");

// ============================================================
// 1. DATABASE CONNECTION
// ============================================================

async function main() {
  await mongoose.connect(process.env.MONGODB_URL);

  console.log("Connected to DB");

  await migrateListings();
}

// ============================================================
// 2. MIGRATE EXISTING LISTINGS
// ============================================================

async function migrateListings() {

  // Find all existing listings.
  const listings = await Listing.find({});

  console.log("Total listings found:", listings.length);

  let updatedCount = 0;

  for (const listing of listings) {

    let isUpdated = false;

    // STEP 1: MIGRATE MAIN IMAGE INTO IMAGES ARRAY

    if (
      (!listing.images || listing.images.length === 0) &&
      listing.image?.url
    ) {
      listing.images = [
        {
          url: listing.image.url,
          filename: listing.image.filename,
        },
      ];

      isUpdated = true;
    }

    // STEP 2: SAVE ONLY WHEN SOMETHING CHANGED

    if (isUpdated) {
      await listing.save();

      updatedCount++;

      console.log("Updated:", listing.title);
    }
  }

  console.log("--------------------------------");
  console.log("Migration completed!");
  console.log("Total listings:", listings.length);
  console.log("Updated listings:", updatedCount);
  console.log("--------------------------------");
}

// ============================================================
// 3. EXECUTE MIGRATION
// ============================================================

main()
  .catch((err) => {
    console.error("Migration failed:", err);
  })
  .finally(async () => {
    await mongoose.disconnect();
    console.log("Database connection closed");
  });
