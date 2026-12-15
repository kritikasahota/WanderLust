
const nodemailer = require("nodemailer");

// Create a connection with Ethereal SMTP server.
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: false, // Port 587 uses STARTTLS.
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Export transporter so controllers can send emails.
module.exports = transporter;
