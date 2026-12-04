const mysql = require('mysql2/promise');

// Pool dibuat sekali dan dipakai ulang oleh seluruh request.
// dateStrings: true -> kolom DATE dikembalikan sebagai string YYYY-MM-DD.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_perpustakaan',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

module.exports = pool;
