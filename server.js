// dotenv harus dimuat paling awal: src/db.js membaca process.env saat di-require.
require('dotenv').config();

const path = require('path');
const express = require('express');

const bukuRouter = require('./src/routes/buku');
const anggotaRouter = require('./src/routes/anggota');
const peminjamanRouter = require('./src/routes/peminjaman');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/buku', bukuRouter);
app.use('/api/anggota', anggotaRouter);
app.use('/api/peminjaman', peminjamanRouter);

// Endpoint /api yang tidak dikenal.
app.use('/api', (req, res) => {
  res.status(404).json({ errors: ['Endpoint tidak ditemukan.'] });
});

// Error handler terpusat. Error yang memang punya status (404/409/422)
// dikembalikan apa adanya; sisanya dicatat di server dan dibalas 500 umum.
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errors: ['Body JSON tidak valid.'] });
  }

  if (err.status && err.status < 500) {
    return res.status(err.status).json({ errors: [err.message] });
  }

  console.error(err);
  return res.status(500).json({ errors: ['Terjadi kesalahan pada server.'] });
});

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
