const express = require('express');
const pool = require('../db');

const router = express.Router();

const STATUS_VALID = ['dipinjam', 'kembali'];

class GagalProses extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Pola begin -> kerja -> commit/rollback -> release yang dipakai semua aksi tulis.
async function transaksi(res, next, kerja, statusSukses = 200) {
  let conn;

  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const hasil = await kerja(conn);

    await conn.commit();
    return res.status(statusSukses).json(hasil);
  } catch (err) {
    if (conn) {
      try {
        await conn.rollback();
      } catch (errRollback) {
        // Jangan sampai error rollback menutupi error asli.
        console.error('Rollback gagal:', errRollback.message);
      }
    }
    return next(err);
  } finally {
    if (conn) {
      conn.release();
    }
  }
}

// Validasi tanggal YYYY-MM-DD sekaligus memastikan tanggalnya benar-benar ada.
function tanggalValid(teks) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) {
    return false;
  }

  const [tahun, bulan, hari] = teks.split('-').map(Number);
  const tanggal = new Date(Date.UTC(tahun, bulan - 1, hari));

  return (
    tanggal.getUTCFullYear() === tahun &&
    tanggal.getUTCMonth() === bulan - 1 &&
    tanggal.getUTCDate() === hari
  );
}

// GET /api/peminjaman?status= -> daftar transaksi (JOIN)
router.get('/', async (req, res, next) => {
  const status = String(req.query.status ?? '').trim();

  let sql = `
    SELECT
      p.id_pinjam,
      p.id_anggota,
      a.nama,
      p.id_buku,
      b.judul,
      p.tgl_pinjam,
      p.tgl_kembali,
      p.status,
      CASE
        WHEN p.status = 'dipinjam'
          THEN GREATEST(DATEDIFF(CURDATE(), p.tgl_pinjam) - 7, 0)
        ELSE 0
      END AS hari_terlambat
    FROM peminjaman p
    INNER JOIN anggota a ON a.id_anggota = p.id_anggota
    INNER JOIN buku b ON b.id_buku = p.id_buku
  `;

  const params = [];

  // Whitelist: nilai status selain dua ini diabaikan (tampilkan semua).
  if (STATUS_VALID.includes(status)) {
    sql += ' WHERE p.status = ?';
    params.push(status);
  }

  sql += ' ORDER BY p.tgl_pinjam DESC, p.id_pinjam DESC';

  try {
    const [rows] = params.length > 0
      ? await pool.execute(sql, params)
      : await pool.query(sql);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// POST /api/peminjaman -> catat peminjaman
router.post('/', async (req, res, next) => {
  const id_anggota = String(req.body?.id_anggota ?? '').trim();
  const id_buku = String(req.body?.id_buku ?? '').trim().toUpperCase();
  const tgl_pinjam = String(req.body?.tgl_pinjam ?? '').trim();

  const errors = [];
  if (!id_anggota) {
    errors.push('Anggota wajib dipilih.');
  }
  if (!id_buku) {
    errors.push('Buku wajib dipilih.');
  }
  if (!tgl_pinjam) {
    errors.push('Tanggal pinjam wajib diisi.');
  } else if (!tanggalValid(tgl_pinjam)) {
    errors.push('Tanggal pinjam harus berupa tanggal valid berformat YYYY-MM-DD.');
  }

  if (errors.length > 0) {
    return res.status(422).json({ errors });
  }

  return transaksi(res, next, async (conn) => {
    const [bukuRows] = await conn.execute(
      'SELECT stok FROM buku WHERE id_buku = ? FOR UPDATE',
      [id_buku]
    );

    if (bukuRows.length === 0) {
      throw new GagalProses(409, 'Buku tidak ditemukan.');
    }
    if (bukuRows[0].stok < 1) {
      throw new GagalProses(409, 'Stok buku habis.');
    }

    try {
      await conn.execute(
        `INSERT INTO peminjaman (id_anggota, id_buku, tgl_pinjam, status)
         VALUES (?, ?, ?, 'dipinjam')`,
        [id_anggota, id_buku, tgl_pinjam]
      );
    } catch (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        throw new GagalProses(422, 'Anggota atau buku tidak valid.');
      }
      throw err;
    }

    await conn.execute(
      'UPDATE buku SET stok = stok - 1 WHERE id_buku = ?',
      [id_buku]
    );

    return { message: 'Peminjaman berhasil dicatat.' };
  }, 201);
});

// PATCH /api/peminjaman/:id/kembali -> proses pengembalian
router.patch('/:id/kembali', async (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(409).json({ errors: ['Transaksi peminjaman tidak ditemukan.'] });
  }

  return transaksi(res, next, async (conn) => {
    const [rows] = await conn.execute(
      'SELECT id_buku, status FROM peminjaman WHERE id_pinjam = ? FOR UPDATE',
      [id]
    );

    if (rows.length === 0) {
      throw new GagalProses(409, 'Transaksi peminjaman tidak ditemukan.');
    }
    if (rows[0].status !== 'dipinjam') {
      throw new GagalProses(409, 'Buku sudah dikembalikan.');
    }

    await conn.execute(
      `UPDATE peminjaman
       SET status = 'kembali', tgl_kembali = CURDATE()
       WHERE id_pinjam = ?`,
      [id]
    );

    await conn.execute(
      'UPDATE buku SET stok = stok + 1 WHERE id_buku = ?',
      [rows[0].id_buku]
    );

    return { message: 'Buku berhasil dikembalikan.' };
  });
});

// DELETE /api/peminjaman/:id -> hapus transaksi
router.delete('/:id', async (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).json({ errors: ['Transaksi peminjaman tidak ditemukan.'] });
  }

  return transaksi(res, next, async (conn) => {
    const [rows] = await conn.execute(
      'SELECT id_buku, status FROM peminjaman WHERE id_pinjam = ? FOR UPDATE',
      [id]
    );

    if (rows.length === 0) {
      throw new GagalProses(404, 'Transaksi peminjaman tidak ditemukan.');
    }

    // Menghapus transaksi yang masih dipinjam mengembalikan stok.
    if (rows[0].status === 'dipinjam') {
      await conn.execute(
        'UPDATE buku SET stok = stok + 1 WHERE id_buku = ?',
        [rows[0].id_buku]
      );
    }

    await conn.execute('DELETE FROM peminjaman WHERE id_pinjam = ?', [id]);

    return { message: 'Transaksi peminjaman berhasil dihapus.' };
  });
});

module.exports = router;
