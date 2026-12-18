// Import the Cloudinary SDK and use its v2 API.
const cloudinary = require("cloudinary").v2;

// Import CloudinaryStorage, which allows Multer to upload files directly to Cloudinary instead of storing them locally.
const { CloudinaryStorage } = require("multer-storage-cloudinary-v2");

// ============================================================
// 1. CLOUDINARY CONFIGURATION
// ============================================================

// Configure the Cloudinary account using credentials stored in the project's .env file.
// These environment variables keep sensitive credentials outside the source code.
cloudinary.config({
  cloud_name: process.env.CLOUD_NAME, // Cloudinary account name.
  api_key: process.env.CLOUD_API_KEY, // API key for authentication.
  api_secret: process.env.CLOUD_API_SECRET, // Secret key for secure access.
});

// ============================================================
// 2. CLOUDINARY STORAGE CONFIGURATION
// ============================================================

// Configure Multer's storage engine to use Cloudinary.
// Whenever a user uploads a property image through Multer, this configuration determines where and how the file is stored.
const storage = new CloudinaryStorage({
  cloudinary: cloudinary, // Cloudinary account used for uploading.

  params: {
    // Folder inside Cloudinary where uploaded images will be stored.
    folder: "wanderlust_DEV",

    // Only allow these image formats.
    allowedFormats: ["png", "jpg", "jpeg"],
  },
});

// ============================================================
// 3. EXPORT CONFIGURATION
// ============================================================

// Export both Cloudinary and its storage configuration.
// cloudinary: Used for operations such as deleting uploaded images.
// storage: Used by Multer middleware to upload images to Cloudinary.
module.exports = {
  cloudinary,
  storage,
};
