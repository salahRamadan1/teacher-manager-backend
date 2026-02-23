import nodemailer from 'nodemailer';

/**
 * Sends an email using nodemailer.
 *
 * @param {string} email - The recipient's email address.
 * @param {string} message - The HTML content of the email.
 * @returns {Promise<void>} - A promise that resolves when the email is sent.
 */
const sendEmail = async (email, message) => {
    // Create a nodemailer transporter using Outlook service.
    const transporter = nodemailer.createTransport({
        host: "smtp.office365.com",
        port: 587,
        
        service: 'outlook',
        auth: {
            user: 'E-commerce12@outlook.com', // Sender's Outlook email address.
            pass: process.env.PASSWORDOUTLOOK, // Sender's Outlook password (from environment variables).
        },
        tls: {
            rejectUnauthorized: false //  Bypass certificate validation (use only in dev)
        }
    });

    // Send the email using the transporter.
    const info = await transporter.sendMail({
        from: '"salah" <E-commerce12@outlook.com>', // Sender's name and email address.
        to: email, // Recipient's email address.
        html: message, // HTML content of the email.
    });

    // Note: You might want to handle the 'info' object (e.g., log message ID) for debugging.
    // console.log("Message sent: %s", info.messageId);

};

export { sendEmail };