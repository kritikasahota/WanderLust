// Create a custom error class by extending JavaScript's built-in Error class.
class ExpressError extends Error {
    // The constructor receives the HTTP status code and error message.
    constructor(statusCode, message){

        // Call the parent Error class constructor.
        // This sets up the standard error message and error properties.
        super(message);

        // Store the HTTP status code in this custom error object.
        // Example: 404 for Page Not Found, 400 for Bad Request.
        this.statusCode = statusCode;

        // Store the error message.
        // Example: "Page not found!"
        this.message = message;
    }
}

module.exports = ExpressError;
