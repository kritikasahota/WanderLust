require("dotenv").config();
const mongoose = require("mongoose");

// Importing sample data from data.js.
// This file contains predefined listing objects that we want to insert into our MongoDB database.
const initData = require("./data.js");

// Importing the Listing model from models/listing.js.
// This model defines the structure of listing documents and provides methods to interact with MongoDB.
const Listing = require("../models/listing.js");

main()
  .then((res) => {
    console.log("connected to DB");

    // Calling initDB() to insert sample listing data.
    // return ensures the Promise from initDB() is passed to the .then() chain, so its errors can reach .catch().
    return initDB();
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(process.env.MONGODB_URL);
};

// ============================================================
// 4. DATABASE INITIALIZATION FUNCTION
// ============================================================

// This asynchronous function prepares our database with predefined sample listing data.
// It performs two main operations:
// 1. Deletes existing listing documents.
// 2. Inserts fresh sample listing documents.
// This process is called DATABASE SEEDING.

const initDB = async () => {
  // STEP 1: DELETE EXISTING LISTINGS
  // deleteMany({}) deletes ALL documents from the listings collection because an empty filter matches every document.
  // This prevents duplicate sample records when we run the initialization script again.
  // IMPORTANT: This also deletes listings created by users!
  await Listing.deleteMany({});

  // STEP 2: INSERT SAMPLE LISTINGS
  // initData.data contains the array of sample listing objects imported from init/data.js.
  // insertMany() inserts all those objects into MongoDB as multiple documents.
  await Listing.insertMany(initData.data);

  // STEP 3: CONFIRM INITIALIZATION
  // This message is printed after all sample data has been successfully inserted.
  console.log("data was initialized");
};
