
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

    // PASSWORD RESET TOKEN
    // Stores a temporary token generated when a user requests
    // a password reset.
    resetPasswordToken: {
        type: String,
        default: null
    },

    // PASSWORD RESET EXPIRY
    // Stores the date and time until which the reset token is valid.
    resetPasswordExpires: {
        type: Date,
        default: null
    }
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
