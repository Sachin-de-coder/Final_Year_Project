const nodemailer = require('nodemailer');

let transporter = null;

if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

const sendEmail = async ({ to, subject, html, text }) => {
  if (!transporter) {
    console.log(`📧 [Email Preview] To: ${to} | Subject: ${subject} | Body: ${text || html}`);
    return { preview: true };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@smartfoodportal.org',
      to,
      subject,
      text,
      html,
    });
    return info;
  } catch (error) {
    console.error('Email send error:', error.message);
    return null;
  }
};

module.exports = { sendEmail };
