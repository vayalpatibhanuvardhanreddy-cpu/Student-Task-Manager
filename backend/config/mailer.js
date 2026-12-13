const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

const sendReminderEmail = async (to, subject, message) => {
    return await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        text: message
    });
};

module.exports = sendReminderEmail;