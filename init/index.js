require("dotenv").config({ path: "../.env" });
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

  // STEP 2: ASSIGN AN OWNER TO EACH SAMPLE LISTING
  // initData.data is an array containing sample listing objects.
  // map() loops through each object and creates a new object using the spread operator (...obj).
  // The spread operator copies all existing properties of the listing.
  // owner: "6b196a396bb05f19655a9dfb" adds the owner field to each listing.
  // This assigns the same User ObjectId as the owner of every sample listing.
  initData.data = initData.data.map((obj) => ({...obj, owner: "6b196a396bb05f19655a9dfb"}))

  // STEP 3: INSERT SAMPLE LISTINGS
  // initData.data contains the array of sample listing objects imported from init/data.js.
  // insertMany() inserts all those objects into MongoDB as multiple documents.
  await Listing.insertMany(initData.data);

  // STEP 4: CONFIRM INITIALIZATION
  // This message is printed after all sample data has been successfully inserted.
  console.log("data was initialized");
};
