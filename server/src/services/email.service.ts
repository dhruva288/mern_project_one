import nodemailer from "nodemailer"
import dotenv from "dotenv";

dotenv.config();

const transporter = nodemailer.createTransport({
  host:  process.env.SMTP_HOST,
  port: 587,
  pool: true, // 👈 Explicitly enables connection pooling for high-volume traffic
    maxConnections: 5, // Limits concurrent connections
    maxMessages: 100, // Limits messages per connection before recycling
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export {transporter}