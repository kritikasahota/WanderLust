// Import Joi, a JavaScript data validation library.
// Joi allows us to define rules for incoming data and check whether submitted values follow those rules.
const Joi = require("joi");

// ============================================================
// 1. LISTING VALIDATION SCHEMA
// ============================================================

// This schema validates data submitted through the listing form.
// Expected request body structure:
// req.body = {
//   listing: {
//     title: "Beautiful Villa",
//     description: "Near the beach",
//     location: "Goa",
//     country: "India",
//     price: 5000,
//     image: "image-url",
//     propertyType: "Villa",
//     amenities: ["WiFi", "Parking"],
//     highlights: ["Sea View"],
//     category: "Beach",
//     isTrending: true
//   }
// }

// Joi.object() defines an object validation schema.
// The outer object contains a property named "listing".
// The inner object defines validation rules for each listing field.

module.exports.listingSchema = Joi.object({
  // The listing field must contain an object.
  listing: Joi.object({
    // title must be a string and cannot be empty or missing.
    title: Joi.string().required(),

    // description must be a string and is mandatory.
    description: Joi.string().required(),

    // location must be a string and is mandatory.
    location: Joi.string().required(),

    // country must be a string and is mandatory.
    country: Joi.string().required(),

    // price must be a number.
    // It is required and cannot be less than zero.
    price: Joi.number().required().min(0),

    // image must be a string if provided.
    // allow("", null) also permits an empty string or null value.
    image: Joi.string().allow("", null),

    // --------------------------------------------------------
    // ADDITIONAL PROPERTY FIELDS
    // --------------------------------------------------------

    // propertyType must be a string if provided.
    // Empty strings and null values are also allowed.
    propertyType: Joi.string().allow("", null),

    // amenities must be an array containing string values.
    // Example: ["WiFi", "Swimming Pool", "Parking"]
    // default([]) supplies an empty array when the value is undefined during Joi validation.
    amenities: Joi.array().items(Joi.string()).default([]),

    // highlights must also be an array of strings.
    // Example: ["Mountain View", "Near Beach"]
    // If the value is undefined, Joi supplies an empty array.
    highlights: Joi.array().items(Joi.string()).default([]),

    // category must be one of the predefined categories.
    // valid() restricts the field to the listed values.
    // required() makes category mandatory.
    category: Joi.string()
      .valid("Mountains", "Beach", "City", "Camping", "Arctic", "Rooms")
      .required(),

    // isTrending must be a boolean if provided.
    // optional() means this field is not mandatory.
    isTrending: Joi.boolean().optional(),
  }).required(), // The listing object itself is mandatory.
});

// ============================================================
// 2. REVIEW VALIDATION SCHEMA
// ============================================================

// This schema validates review data submitted through the review form.
// Expected request body structure:
// req.body = {
//   review: {
//     rating: 5,
//     comment: "Amazing place!"
//   }
// }

// The outer object contains a "review" property.
// The inner object defines the validation rules for review fields.

module.exports.reviewSchema = Joi.object({
  // The review field must contain an object.
  review: Joi.object({
    // rating must be a number and cannot be missing.
    rating: Joi.number().required(),

    // comment must be a string and is mandatory.
    comment: Joi.string().required(),
  }).required(), // The review object itself is mandatory.
});
