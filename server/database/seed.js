const bcrypt = require('bcryptjs');
const pool = require('../config/db');
require('dotenv').config();

async function seedAdmin() {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@educonnect.com').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword || adminPassword.length < 12) {
      console.error('Set ADMIN_PASSWORD (at least 12 characters) in .env first.');
      process.exitCode = 1;
      return;
    }
    const adminName = 'EduConnect Administrator';
    const adminMobile = '+94 77 000 0001';

    // Check if admin account already exists
    const [existing] = await pool.query(
      'SELECT id, email, role FROM users WHERE email = ?',
      [adminEmail]
    );

    if (existing.length > 0) {
      console.log(`Admin account (${adminEmail}) already exists (ID: ${existing[0].id}).`);
      return;
    }

    // Hash password with bcrypt
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(adminPassword, saltRounds);

    // Insert admin record
    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, mobile, status)
       VALUES (?, ?, ?, 'admin', ?, 'active')`,
      [adminName, adminEmail, passwordHash, adminMobile]
    );

    console.log(`Admin account created successfully with ID: ${result.insertId}`);
    console.log(`Email: ${adminEmail}`);
    console.log(`Role: admin`);
  } catch (error) {
    console.error('Error seeding admin account:', error.message);
  } finally {
    await pool.end();
    process.exit(process.exitCode || 0);
  }
}

seedAdmin();
