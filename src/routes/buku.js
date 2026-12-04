const express = require('express');
const pool = require('../db');

const router = express.Router();

const POLA_ID = /^B\d{3}$/;
const BATAS_INT = 2147483647;

function ambilInput(body = {}) {
  return {
    id_buku: String(body.id_buku ?? '').trim().toUpperCase(),
    judul: String(body.judul ?? '').trim(),
    pengarang: String(body.pengarang ?? '').trim(),
    penerbit: String(body.penerbit ?? '').trim(),
    tahun_terbit: String(body.tahun_terbit ?? '').trim(),
    stok: String(body.stok ?? '').trim(),
  };
}

// Validasi server: jangan bergantung pada atribut required/min/max di HTML.
function validasi(data) {
  const errors = [];

  if (!POLA_ID.test(data.id_buku)) {
    errors.push('ID buku harus berformat B diikuti 3 angka (contoh: B008).');
  }
  if (!data.judul) {
    errors.push('Judul wajib diisi.');
  }
  if (!data.pengarang) {
    errors.push('Pengarang wajib diisi.');
  }

  let tahun_terbit = null;
  if (data.tahun_terbit !== '') {
    if (!/^\d+$/.test(data.tahun_terbit)) {
      errors.push('Tahun terbit harus berupa angka.');
    } else {
      tahun_terbit = Number(data.tahun_terbit);
      if (tahun_terbit < 1000 || tahun_terbit > 2100) {
        errors.push('Tahun terbit harus di antara 1000 dan 2100.');
      }
    }
  }

  let stok = null;
  if (data.stok === '') {
    errors.push('Stok wajib diisi.');
  } else if (!/^\d+$/.test(data.stok)) {
    errors.push('Stok harus berupa bilangan bulat 0 atau lebih.');
  } else {
    stok = Number(data.stok);
    if (stok > BATAS_INT) {
      errors.push('Stok melebihi batas yang dapat disimpan.');
    }
  }

  return {
    errors,
    nilai: {
      judul: data.judul,
      pengarang: data.pengarang,
      penerbit: data.penerbit || null,
      tahun_terbit,
      stok,
    },
  };
}

function idDariUrl(req) {
  return String(req.params.id ?? '').trim().toUpperCase();
}

// GET /api/buku?q= -> daftar + pencarian judul/pengarang
router.get('/', async (req, res, next) => {
  const q = String(req.query.q ?? '').trim();

  try {
    if (q) {
      const like = `%${q}%`;
      const [rows] = await pool.execute(
        `SELECT id_buku, judul, pengarang, penerbit, tahun_terbit, stok
         FROM buku
         WHERE judul LIKE ? OR pengarang LIKE ?
         ORDER BY id_buku`,
        [like, like]
      );
      return res.json(rows);
    }

    const [rows] = await pool.query(
      `SELECT id_buku, judul, pengarang, penerbit, tahun_terbit, stok
       FROM buku
       ORDER BY id_buku`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/buku/:id -> detail satu buku
router.get('/:id', async (req, res, next) => {
  const id = idDariUrl(req);

  try {
    const [rows] = await pool.execute(
      `SELECT id_buku, judul, pengarang, penerbit, tahun_terbit, stok
       FROM buku
       WHERE id_buku = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    }

    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

// POST /api/buku -> tambah buku
router.post('/', async (req, res, next) => {
  const input = ambilInput(req.body);
  const { errors, nilai } = validasi(input);

  if (errors.length > 0) {
    return res.status(422).json({ errors });
  }

  try {
    await pool.execute(
      `INSERT INTO buku (id_buku, judul, pengarang, penerbit, tahun_terbit, stok)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [input.id_buku, nilai.judul, nilai.pengarang, nilai.penerbit, nilai.tahun_terbit, nilai.stok]
    );

    return res.status(201).json({ message: 'Buku berhasil ditambahkan.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ errors: ['ID buku sudah digunakan.'] });
    }
    return next(err);
  }
});

// PUT /api/buku/:id -> ubah buku (ID selalu dari URL)
router.put('/:id', async (req, res, next) => {
  const id = idDariUrl(req);
  const input = { ...ambilInput(req.body), id_buku: id };
  const { errors, nilai } = validasi(input);

  if (errors.length > 0) {
    return res.status(422).json({ errors });
  }

  try {
    const [hasil] = await pool.execute(
      `UPDATE buku
       SET judul = ?, pengarang = ?, penerbit = ?, tahun_terbit = ?, stok = ?
       WHERE id_buku = ?`,
      [nilai.judul, nilai.pengarang, nilai.penerbit, nilai.tahun_terbit, nilai.stok, id]
    );

    if (hasil.affectedRows === 0) {
      // affectedRows juga 0 bila data yang dikirim sama persis, jadi cek dulu.
      const [cek] = await pool.execute('SELECT 1 FROM buku WHERE id_buku = ?', [id]);
      if (cek.length === 0) {
        return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
      }
    }

    return res.json({ message: 'Buku berhasil diperbarui.' });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/buku/:id -> hapus buku
router.delete('/:id', async (req, res, next) => {
  const id = idDariUrl(req);

  try {
    const [hasil] = await pool.execute('DELETE FROM buku WHERE id_buku = ?', [id]);

    if (hasil.affectedRows === 0) {
      return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    }

    return res.json({ message: 'Buku berhasil dihapus.' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        errors: ['Buku tidak dapat dihapus karena memiliki riwayat peminjaman.'],
      });
    }
    return next(err);
  }
});

module.exports = router;
