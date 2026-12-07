module.exports = (fn) => {
    // This function receives an asynchronous route handler (fn).
    // It returns a new middleware function that Express can execute.
    return (req, res, next) => {

        // Execute the original route handler with req, res and next.
        // If the async function fails, .catch(next) forwards the error to Express's error-handling middleware.
        fn(req, res, next).catch(next);
    };
};
