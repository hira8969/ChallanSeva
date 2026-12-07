require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const config = require('../config/env');

async function main() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'ChallanSEVA Administrator', ADMIN_PHONE } = process.env;
  if (!config.mongoUri) throw new Error('Set MONGODB_URI before creating an administrator.');
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_PHONE) throw new Error('Set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_PHONE.');
  if (ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD must have at least 12 characters.');
  await mongoose.connect(config.mongoUri);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (await User.exists({ email })) throw new Error('An account with ADMIN_EMAIL already exists.');
  await User.create({
    name: ADMIN_NAME.trim(), email, phone: ADMIN_PHONE.trim(),
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: 'super_admin',
  });
  console.log(`Created the super-admin account for ${email}.`);
}

main().catch((error) => {
  console.error('[admin:create]', error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState) await mongoose.disconnect();
});
