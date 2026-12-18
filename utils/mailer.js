// Import Nodemailer package.
// Nodemailer is used to send emails from a Node.js application.
const nodemailer = require("nodemailer");

// ============================================================
// EMAIL TRANSPORTER CONFIGURATION
// ============================================================

// Create a transporter to establish a connection with the Ethereal SMTP email testing service.
const transporter = nodemailer.createTransport({
  // SMTP server hostname, loaded from the .env file.
  host: process.env.EMAIL_HOST,

  // SMTP port number, loaded from the .env file.
  // Number() converts the environment variable from a string to a number.
  port: Number(process.env.EMAIL_PORT),

  // false means the connection does not start with SSL/TLS immediately.
  // Port 587 generally uses STARTTLS to upgrade the connection to TLS.
  secure: false,

  // Authentication credentials for the SMTP server.
  // These values are stored in the .env file for security.
  auth: {
    // Email account username used to authenticate with the SMTP server.
    user: process.env.EMAIL_USER,

    // Email account password or SMTP app password.
    pass: process.env.EMAIL_PASS,
  },
});

module.exports = transporter;
