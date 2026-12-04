const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/anggota -> daftar anggota untuk dropdown
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id_anggota, nama FROM anggota ORDER BY id_anggota'
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
