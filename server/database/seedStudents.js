const bcrypt = require('bcryptjs');
const pool = require('../config/db');
require('dotenv').config();

const DUMMY_STUDENTS = [
  {
    fullName: 'Kasun Perera',
    email: 'kasun.perera@gmail.com',
    mobile: '+94 77 101 0001',
    academicLevel: 'GCE A/L',
  },
  {
    fullName: 'Nethmi Silva',
    email: 'nethmi.silva@gmail.com',
    mobile: '+94 71 101 0002',
    academicLevel: 'GCE A/L',
  },
  {
    fullName: 'Tharindu Jayawardena',
    email: 'tharindu.j@gmail.com',
    mobile: '+94 76 101 0003',
    academicLevel: 'GCE O/L',
  },
  {
    fullName: 'Dinithi Fernando',
    email: 'dinithi.fernando@gmail.com',
    mobile: '+94 77 101 0004',
    academicLevel: 'GCE A/L',
  },
  {
    fullName: 'Pasindu Wijesinghe',
    email: 'pasindu.w@gmail.com',
    mobile: '+94 70 101 0005',
    academicLevel: 'GCE O/L',
  },
  {
    fullName: 'Amaya Gunasekara',
    email: 'amaya.g@gmail.com',
    mobile: '+94 75 101 0006',
    academicLevel: 'GCE A/L',
  },
  {
    fullName: 'Sahan Bandara',
    email: 'sahan.bandara@gmail.com',
    mobile: '+94 77 101 0007',
    academicLevel: 'GCE O/L',
  },
  {
    fullName: 'Hiruni Rajapaksa',
    email: 'hiruni.r@gmail.com',
    mobile: '+94 71 101 0008',
    academicLevel: 'GCE A/L',
  },
  {
    fullName: 'Dulan Rathnayake',
    email: 'dulan.r@gmail.com',
    mobile: '+94 76 101 0009',
    academicLevel: 'GCE O/L',
  },
  {
    fullName: 'Kavindi Mendis',
    email: 'kavindi.mendis@gmail.com',
    mobile: '+94 77 101 0010',
    academicLevel: 'GCE A/L',
  },
];

async function seedStudents() {
  try {
    const studentPassword = process.env.SEED_STUDENT_PASSWORD;

    if (!studentPassword || studentPassword.length < 8) {
      console.error('Set SEED_STUDENT_PASSWORD (at least 8 characters) before running this seed.');
      process.exitCode = 1;
      return;
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(studentPassword, saltRounds);

    let created = 0;
    let skipped = 0;

    for (const student of DUMMY_STUDENTS) {
      const email = student.email.trim().toLowerCase();

      const [existing] = await pool.query(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (existing.length > 0) {
        console.log(`Skipped (already exists): ${email} (ID: ${existing[0].id})`);
        skipped += 1;
        continue;
      }

      const [result] = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, role, mobile, academic_level, status)
         VALUES (?, ?, ?, 'student', ?, ?, 'active')`,
        [student.fullName, email, passwordHash, student.mobile, student.academicLevel]
      );

      console.log(`Created: ${student.fullName} <${email}> (ID: ${result.insertId})`);
      created += 1;
    }

    console.log(`\nDone. Created: ${created}, Skipped: ${skipped}`);
  } catch (error) {
    console.error('Error seeding student accounts:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
    process.exit(process.exitCode || 0);
  }
}

seedStudents();
