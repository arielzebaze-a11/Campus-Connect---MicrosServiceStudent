const { Pool } = require('pg');
require('dotenv').config();

const sslEnabled = process.env.DB_SSL === 'true' || process.env.PGSSLMODE === 'require';

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5434,
  database: process.env.DB_NAME || 'student_db',
  user: process.env.DB_USER || 'campus_student',
  password: process.env.DB_PASSWORD || 'student_password_dev',
  ssl: sslEnabled ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('Erreur inattendue sur le client PostgreSQL', err);
});

module.exports = pool;
