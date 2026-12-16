
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Importing passport-local-mongoose.
// This plugin adds username/password authentication functionality to the User schema.
const passportLocalMongoose = require("passport-local-mongoose").default;

// Creating the User schema.
// It defines which fields a User document will contain.
const userSchema = new Schema({

    // EMAIL FIELD
    email: {
        // Email will be stored as a String.
        type: String,

        // Every registered user must provide an email.
        required: true
    },

    // ==========================================
// PASSWORD RESET OTP FIELDS
// ==========================================

// Stores the hashed OTP, not the original OTP.
resetPasswordOTP: {
    type: String,
    default: null
},

// Stores the OTP expiry date and time.
resetPasswordOTPExpires: {
    type: Date,
    default: null
},

// Tracks incorrect OTP attempts.
resetPasswordAttempts: {
    type: Number,
    default: 0
},

// ==========================================
// WISHLIST FIELD
// ==========================================

// Stores the IDs of listings saved by this user.
// One user can save multiple listings.
wishlist: [
    {
        type: Schema.Types.ObjectId,
        ref: "Listing",
    },
],
});

// Applying the passport-local-mongoose plugin to the User schema.
// This plugin automatically adds:
// 1. username field.
// 2. Hash and salt fields for securely storing passwords.
// 3. Methods such as User.register() and user.authenticate().
// 4. Authentication-related helper methods.

// This is why we don't need to define username and password fields manually.
userSchema.plugin(passportLocalMongoose);

// Creating and exporting the User model.
// "User" is the model name.
// Mongoose uses this model to interact with the users collection in MongoDB.
module.exports = mongoose.model("User", userSchema);
