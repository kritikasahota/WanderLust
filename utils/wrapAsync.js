// ============================================================
// ASYNC ERROR-HANDLING WRAPPER
// ============================================================

// Export a higher-order function that receives an asynchronous route handler and returns a new Express middleware function.
module.exports = (fn) => {
  // This function receives the original asynchronous route handler (fn).
  // It returns a new middleware function that Express can execute.
  return (req, res, next) => {
    // Execute the original route handler by passing:
    // req  = incoming request from the client.
    // res  = response object used to send a response.
    // next = function used to pass control or errors to middleware.

    // Since fn is asynchronous, it returns a Promise.
    // If the Promise is rejected due to an error, .catch(next) forwards that error to Express's centralized error-handling middleware.
    fn(req, res, next).catch(next);
  };
};
