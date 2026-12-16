require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const run = async () => {
  const name = process.env.ADMIN_NAME;
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!name || !email || !password) throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD before running this script');
  if (password.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  await mongoose.connect(process.env.MONGO_URI);
  const existing = await User.findOne({ email }).select('+password');
  if (existing) {
    existing.name = name; existing.role = 'admin'; existing.isActive = true; existing.isVerified = true; existing.verificationStatus = 'approved'; existing.password = password;
    await existing.save();
    console.log(`Admin account updated: ${email}`);
  } else {
    await User.create({ name, email, password, role: 'admin', isActive: true, isVerified: true, verificationStatus: 'approved' });
    console.log(`Admin account created: ${email}`);
  }
  await mongoose.disconnect();
};

run().catch(async (error) => { console.error(error.message); await mongoose.disconnect().catch(() => {}); process.exitCode = 1; });
