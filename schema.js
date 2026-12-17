const Joi = require("joi");
// Joi is a JavaScript validation library.
// It is used to validate user-submitted data before processing or saving it into the database.

// In WanderLust, we use Joi for:
// 1. Validating listing form data.
// 2. Validating review form data.

// ============================================================
// 1. LISTING VALIDATION SCHEMA
// ============================================================

// Joi.object() creates an object validation schema.
// Our listing form sends data in this structure:

// req.body = {
//   listing: {
//     title: "Beautiful Villa",
//     description: "Near the beach",
//     location: "Goa",
//     country: "India",
//     price: 5000,
//     image: "image-url"
//   }
// }

// We validate the complete listing object using Joi.


module.exports.listingSchema = Joi.object({
  listing: Joi.object({
    title: Joi.string().required(),
    description: Joi.string().required(),
    location: Joi.string().required(),
    country: Joi.string().required(),
    price: Joi.number().required().min(0),
    image: Joi.string().allow("", null),

    // New fields
    propertyType: Joi.string().allow("", null),

    amenities: Joi.array()
      .items(Joi.string())
      .default([]),

    highlights: Joi.array()
      .items(Joi.string())
      .default([]),

      category: Joi.string()
  .valid("Mountains", "Beach", "City", "Camping", "Arctic", "Rooms")
  .required(),

isTrending: Joi.boolean().optional(),
  }).required(),
});


// ============================================================
// 2. REVIEW VALIDATION SCHEMA
// ============================================================

// This schema validates review data submitted through the review form.
// Expected structure:

// req.body = {
//   review: {
//     rating: 5,
//     comment: "Amazing place!"
//   }
// }

module.exports.reviewSchema = Joi.object({
  // review must be an object.
  review: Joi.object({
    rating: Joi.number().required(),
    comment: Joi.string().required(),
  }).required(),
});
