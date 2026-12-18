// Create a custom error class by extending JavaScript's built-in Error class.
// This allows us to handle application errors with an HTTP status code along with the error message.
class ExpressError extends Error {
  // The constructor receives two arguments:
  // statusCode: HTTP status code (e.g., 404, 500).
  // message: Description of the error.
  constructor(statusCode, message) {
    // Call the parent Error class constructor.
    // It initializes the standard error message.
    super(message);

    // Store the HTTP status code in the custom error object.
    // Example: 404 means the requested resource was not found.
    this.statusCode = statusCode;

    // Store the error message.
    // Example: "Listing not found!"
    this.message = message;
  }
}

module.exports = ExpressError;
