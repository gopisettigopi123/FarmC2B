const nodemailer = require('nodemailer');

const hasSmtpConfig = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.MAIL_FROM);

const getTransporter = () => {
  if (!hasSmtpConfig()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
};

exports.isConfigured = hasSmtpConfig;

exports.sendPasswordResetOtp = async (email, otp) => {
  const transporter = getTransporter();
  if (!transporter) {
    const error = new Error('Password reset email is not configured');
    error.statusCode = 503;
    throw error;
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'FarmC2B password reset code',
    text: `Your FarmC2B password reset code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif"><h2>FarmC2B password reset</h2><p>Your one-time reset code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:8px">${otp}</p><p>This code expires in 10 minutes. Never share it with anyone.</p></div>`,
  });
};
