const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// Importing passport-local-mongoose.
// This plugin adds username/password authentication functionality to the User schema.
const passportLocalMongoose = require("passport-local-mongoose").default;

// ============================================================
// 1. CREATING USER SCHEMA
// ============================================================

// The User schema defines which fields a User document contains.
const userSchema = new Schema({
  // ----------------------------------------------------------
  // EMAIL FIELD
  // ----------------------------------------------------------

  // Stores the email address provided during registration.
  email: {
    // Email is stored as a String.
    type: String,

    // Every registered user must provide an email.
    required: true,
  },

  // ----------------------------------------------------------
  // PASSWORD RESET OTP FIELDS
  // ----------------------------------------------------------

  // STORES HASHED OTP
  // Stores the hashed version of the OTP instead of the original OTP for better security.
  resetPasswordOTP: {
    type: String,

    // null means no password-reset OTP is currently stored.
    default: null,
  },

  // OTP EXPIRY DATE
  // Stores the date and time until which the OTP is valid.
  // The controller checks this field during OTP verification.
  resetPasswordOTPExpires: {
    type: Date,
    default: null,
  },

  // OTP ATTEMPTS
  // Tracks the number of incorrect OTP verification attempts.
  // The controller uses this field to limit repeated attempts.
  resetPasswordAttempts: {
    type: Number,

    // Initially, no incorrect attempts have been made.
    default: 0,
  },

  // ----------------------------------------------------------
  // WISHLIST FIELD
  // ----------------------------------------------------------

  // Stores the IDs of listings saved by the logged-in user.
  // One user can save multiple properties to their wishlist.
  //
  // Schema.Types.ObjectId stores MongoDB document IDs.
  // ref: "Listing" connects these IDs with the Listing model.
  //
  // populate("wishlist") retrieves the actual Listing documents instead of returning only their ObjectIds.
  wishlist: [
    {
      type: Schema.Types.ObjectId,
      ref: "Listing",
    },
  ],
});

// ============================================================
// 2. APPLYING PASSPORT-LOCAL-MONGOOSE PLUGIN
// ============================================================

// Applying passport-local-mongoose to the User schema.
// This plugin automatically adds authentication functionality:
// 1. username field.
// 2. Password hashing and salt fields.
// 3. User.register() method for registering users.
// 4. Authentication methods for verifying login credentials.
// 5. Helper methods for managing local authentication.

// Passwords are not stored as plain text.
// The plugin uses hashing and salt to protect password data.
// This is why we don't need to define username and password fields manually in our schema.

userSchema.plugin(passportLocalMongoose);

// ============================================================
// 3. CREATING AND EXPORTING USER MODEL
// ============================================================

module.exports = mongoose.model("User", userSchema);
