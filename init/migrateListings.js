require("dotenv").config({ path: "../.env" });
const mongoose = require("mongoose");
const Listing = require("../models/listing.js");

// ============================================================
// 1. DATABASE CONNECTION
// ============================================================

// This is the main function that controls the migration process.

async function main() {
  // STEP 1: Connect to MongoDB using the connection URL
  // stored in the .env file.
  await mongoose.connect(process.env.MONGODB_URL);

  // Display a message after successfully connecting to MongoDB.
  console.log("Connected to DB");

  // STEP 2: Start the listing migration process.
  // This function retrieves existing listings and updates their image structure where required.
  await migrateListings();
}

// ============================================================
// 2. MIGRATE EXISTING LISTINGS
// ============================================================

// This function migrates old listing data into the new structure.
// Earlier, listings stored their main image in: listing.image
// The updated structure supports multiple images in: listing.images
// This migration copies the old main image into the new images array so existing listings remain compatible with the updated application.

async function migrateListings() {
  // STEP 1: Retrieve all existing listing documents from MongoDB.
  // An empty object {} means there is no filter, so all listings are returned.
  const listings = await Listing.find({});

  // Display the total number of listings retrieved.
  console.log("Total listings found:", listings.length);

  // Initialize a counter to track how many listings are updated.
  let updatedCount = 0;

  // STEP 2: Loop through every listing one by one.
  for (const listing of listings) {
    // This flag tracks whether the current listing needs updating.
    // Initially, we assume no changes are required.
    let isUpdated = false;

    // ----------------------------------------------------------
    // STEP 1: MIGRATE MAIN IMAGE INTO IMAGES ARRAY
    // ----------------------------------------------------------

    // Check two conditions:
    // 1. The images array does not exist or is empty.
    // 2. The old image object contains a valid URL.
    // Optional chaining (?.) safely checks image.url.
    // If listing.image is null or undefined, it avoids an error.
    if (
      (!listing.images || listing.images.length === 0) &&
      listing.image?.url
    ) {
      // Copy the old image information into the new images array.
      // The new array contains an image object with:
      // - url: Cloudinary image URL.
      // - filename: Cloudinary public identifier or filename.
      // This allows older listings to work with the new multiple-image structure.
      listing.images = [
        {
          url: listing.image.url,
          filename: listing.image.filename,
        },
      ];

      // Mark the listing as updated.
      // This tells the next section that the document must be saved.
      isUpdated = true;
    }

    // ----------------------------------------------------------
    // STEP 2: SAVE ONLY WHEN SOMETHING CHANGED
    // ----------------------------------------------------------

    // Check whether any migration changes were made to the current listing.
    if (isUpdated) {
      // Save the updated listing document in MongoDB.
      // Mongoose applies the schema rules while saving.
      await listing.save();

      // Increase the count of successfully updated listings.
      updatedCount++;

      // Display the title of the updated listing.
      console.log("Updated:", listing.title);
    }
  }

  // ----------------------------------------------------------
  // STEP 3: DISPLAY MIGRATION SUMMARY
  // ----------------------------------------------------------

  // Print a separator to make the terminal output easier to read.
  console.log("--------------------------------");

  // Display migration completion message.
  console.log("Migration completed!");

  // Display the total number of listings processed.
  console.log("Total listings:", listings.length);

  // Display how many listings actually needed updating.
  console.log("Updated listings:", updatedCount);

  // Print the closing separator.
  console.log("--------------------------------");
}

// ============================================================
// 3. EXECUTE MIGRATION
// ============================================================

// Call main() to start the migration process.
main()
  // catch() handles errors that occur during migration.
  // For example:
  // - MongoDB connection failure.
  // - Database query errors.
  // - Listing validation or save errors.
  .catch((err) => {
    console.error("Migration failed:", err);
  })

  // finally() runs whether the migration succeeds or fails.
  // It is used here to clean up the database connection.
  .finally(async () => {
    // Disconnect Mongoose from MongoDB.
    await mongoose.disconnect();

    // Display a message after closing the connection.
    console.log("Database connection closed");
  });
