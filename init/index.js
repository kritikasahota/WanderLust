require("dotenv").config({ path: "../.env" });
const mongoose = require("mongoose");

// Import predefined sample listing data from data.js.
const initData = require("./data.js");

// Import the Listing model to interact with the listings collection.
const Listing = require("../models/listing.js");

main()
  .then((res) => {
    console.log("connected to DB");

    // Start database initialization.
    // return passes the initDB() Promise to the .then() chain.
    // This ensures that errors from initDB() are also handled by .catch().
    return initDB();
  })
  .catch((err) => {
    console.log(err);
  });

// ============================================================
// 2. DATABASE CONNECTION FUNCTION
// ============================================================

async function main() {
  await mongoose.connect(process.env.MONGODB_URL);
}

// ============================================================
// 3. DATABASE INITIALIZATION FUNCTION
// ============================================================

// DATABASE SEEDING:
// Seeding means inserting predefined sample data into a database.
//
// This function performs three main operations:
// 1. Deletes existing listing documents.
// 2. Assigns an owner to every sample listing.
// 3. Inserts the sample listings into MongoDB.

const initDB = async () => {
  // STEP 1: DELETE EXISTING LISTINGS

  // deleteMany({}) deletes ALL documents from the listings collection.
  // {} is an empty filter, so every document matches.
  // This prevents old sample listings from remaining when seeding again.
  
  await Listing.deleteMany({});

  // STEP 2: ASSIGN OWNER TO EACH LISTING

  // initData.data is an array containing predefined listing objects.
  // map() iterates over every object and creates a new array.
  // The spread operator (...obj) copies all existing properties.
  // owner adds the MongoDB ObjectId of the user who owns the listing.
  // Every sample listing receives the same owner ID.
  initData.data = initData.data.map((obj) => ({
    ...obj,
    owner: "6b196a396bb05f19655a9dfb",
  }));

  // STEP 3: INSERT SAMPLE LISTINGS

  // insertMany() inserts all objects from the array into MongoDB.
  // Each object becomes a separate document in the listings collection.
  await Listing.insertMany(initData.data);

  // STEP 4: CONFIRM INITIALIZATION

  // This message appears after all documents are successfully inserted.
  console.log("data was initialized");
};
