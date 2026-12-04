// Uji API A1-A13 sesuai PRD (butuh server berjalan di http://localhost:3000).
// Jalankan: node scripts/uji-api.js
// Catatan: skrip ini menambah lalu menghapus kembali data uji (B008 dan satu
// transaksi), sehingga data awal kembali seperti semula setelah selesai.

const BASE = process.env.BASE_URL || 'http://localhost:3000';

let gagal = 0;

function cek(kondisi, pesan) {
  if (kondisi) {
    console.log(`  OK   ${pesan}`);
  } else {
    gagal += 1;
    console.log(`  GAGAL ${pesan}`);
  }
}

async function minta(method, path, body) {
  const opsi = { method, headers: {} };
  if (body !== undefined) {
    opsi.headers['Content-Type'] = 'application/json';
    opsi.body = JSON.stringify(body);
  }

  const res = await fetch(`${BASE}${path}`, opsi);
  let data = null;
  try {
    data = await res.json();
  } catch (err) {
    data = null;
  }
  return { status: res.status, data };
}

function tanggalLokalHariIni() {
  const sekarang = new Date();
  const lokal = new Date(sekarang.getTime() - sekarang.getTimezoneOffset() * 60000);
  return lokal.toISOString().slice(0, 10);
}

async function main() {
  console.log(`Uji API di ${BASE}\n`);

  console.log('A1  GET /api/buku');
  {
    const { status, data } = await minta('GET', '/api/buku');
    cek(status === 200, `status 200 (dapat ${status})`);
    cek(Array.isArray(data) && data.length === 7, `7 buku (dapat ${Array.isArray(data) ? data.length : '?'})`);
  }

  console.log('\nA2  GET /api/buku?q=munir');
  {
    const { status, data } = await minta('GET', '/api/buku?q=munir');
    const id = Array.isArray(data) ? data.map((b) => b.id_buku) : [];
    cek(status === 200, `status 200 (dapat ${status})`);
    cek(id.length === 2 && id.includes('B003') && id.includes('B007'), `B003 dan B007 (dapat ${id.join(', ')})`);
  }

  console.log('\nA3  POST /api/buku B008');
  {
    const { status } = await minta('POST', '/api/buku', {
      id_buku: 'B008',
      judul: 'Clean Code',
      pengarang: 'Robert C. Martin',
      penerbit: 'Prentice Hall',
      tahun_terbit: 2008,
      stok: 5,
    });
    cek(status === 201, `status 201 (dapat ${status})`);
  }

  console.log('\nA4  POST /api/buku B008 lagi');
  {
    const { status, data } = await minta('POST', '/api/buku', {
      id_buku: 'B008',
      judul: 'Duplikat',
      pengarang: 'Tes',
      stok: 1,
    });
    cek(status === 409, `status 409 (dapat ${status})`);
    cek(Array.isArray(data?.errors), 'body memakai format { errors: [...] }');
  }

  console.log('\nA5  POST /api/buku ID X1');
  {
    const { status } = await minta('POST', '/api/buku', {
      id_buku: 'X1',
      judul: 'ID Salah',
      pengarang: 'Tes',
      stok: 1,
    });
    cek(status === 422, `status 422 (dapat ${status})`);
  }

  console.log('\nA6  PUT /api/buku/B008 stok 8');
  {
    const { status } = await minta('PUT', '/api/buku/B008', {
      judul: 'Clean Code',
      pengarang: 'Robert C. Martin',
      penerbit: 'Prentice Hall',
      tahun_terbit: 2008,
      stok: 8,
    });
    const detail = await minta('GET', '/api/buku/B008');
    cek(status === 200, `status 200 (dapat ${status})`);
    cek(detail.data?.stok === 8, `stok tersimpan 8 (dapat ${detail.data?.stok})`);
  }

  console.log('\nA7  DELETE /api/buku/B008');
  {
    const { status } = await minta('DELETE', '/api/buku/B008');
    cek(status === 200, `status 200 (dapat ${status})`);
  }

  console.log('\nA8  DELETE /api/buku/B001 (masih direferensikan)');
  {
    const { status, data } = await minta('DELETE', '/api/buku/B001');
    cek(status === 409, `status 409 (dapat ${status})`);
    cek(data?.errors?.[0]?.includes('riwayat peminjaman'), 'pesan foreign key sesuai');
  }

  console.log('\nA9  GET /api/peminjaman?status=dipinjam');
  {
    const { status, data } = await minta('GET', '/api/peminjaman?status=dipinjam');
    cek(status === 200, `status 200 (dapat ${status})`);
    cek(Array.isArray(data) && data.length > 0 && data.every((p) => p.status === 'dipinjam'),
      `hanya transaksi dipinjam (${Array.isArray(data) ? data.length : '?'} baris)`);
    cek(Array.isArray(data) && data.every((p) => 'hari_terlambat' in p && 'nama' in p && 'judul' in p),
      'JOIN + kolom hari_terlambat tersedia');
  }

  console.log('\nA10 POST /api/peminjaman A006/B007');
  const tgl = tanggalLokalHariIni();
  let idBaru = null;
  {
    const sebelum = await minta('GET', '/api/buku/B007');
    const { status } = await minta('POST', '/api/peminjaman', {
      id_anggota: 'A006',
      id_buku: 'B007',
      tgl_pinjam: tgl,
    });
    const sesudah = await minta('GET', '/api/buku/B007');
    const daftar = await minta('GET', '/api/peminjaman?status=dipinjam');
    if (Array.isArray(daftar.data)) {
      const milikA006 = daftar.data.filter((p) => p.id_anggota === 'A006' && p.id_buku === 'B007' && p.tgl_pinjam === tgl);
      idBaru = milikA006.length > 0 ? Math.max(...milikA006.map((p) => p.id_pinjam)) : null;
    }
    cek(status === 201, `status 201 (dapat ${status})`);
    cek(sesudah.data?.stok === sebelum.data?.stok - 1,
      `stok B007 turun 1 (${sebelum.data?.stok} -> ${sesudah.data?.stok})`);
    cek(idBaru !== null, `transaksi baru ditemukan (id ${idBaru})`);
  }

  console.log('\nA11 PATCH /api/peminjaman/{id}/kembali');
  if (idBaru === null) {
    cek(false, 'tidak ada id transaksi untuk diuji');
  } else {
    const { status } = await minta('PATCH', `/api/peminjaman/${idBaru}/kembali`);
    const stok = await minta('GET', '/api/buku/B007');
    const ulang = await minta('PATCH', `/api/peminjaman/${idBaru}/kembali`);
    cek(status === 200, `status 200 (dapat ${status})`);
    cek(stok.data?.stok === 7, `stok B007 kembali 7 (dapat ${stok.data?.stok})`);
    cek(ulang.status === 409, `pengembalian kedua 409 (dapat ${ulang.status})`);

    console.log('\nA12 DELETE /api/peminjaman/{id}');
    const hapus = await minta('DELETE', `/api/peminjaman/${idBaru}`);
    cek(hapus.status === 200, `status 200 (dapat ${hapus.status})`);
  }

  console.log('\nA13 GET /api/tidakada');
  {
    const { status, data } = await minta('GET', '/api/tidakada');
    cek(status === 404, `status 404 (dapat ${status})`);
    cek(Array.isArray(data?.errors), 'body JSON { errors: [...] }');
  }

  console.log('\nUji tambahan (temuan PRD)');
  {
    const tanggalSalah = await minta('POST', '/api/peminjaman', {
      id_anggota: 'A006',
      id_buku: 'B007',
      tgl_pinjam: '2026-13-45',
    });
    cek(tanggalSalah.status === 422, `tanggal 2026-13-45 ditolak 422 (dapat ${tanggalSalah.status})`);

    const lowercase = await minta('GET', '/api/buku/b003');
    cek(lowercase.status === 200 && lowercase.data?.id_buku === 'B003',
      `ID huruf kecil di URL tetap ditemukan (dapat ${lowercase.status})`);
  }

  console.log(`\nSelesai. ${gagal === 0 ? 'Semua uji lolos.' : `${gagal} uji gagal.`}`);
  process.exitCode = gagal === 0 ? 0 : 1;
}

main().catch((err) => {
  console.error('Uji terhenti:', err);
  process.exitCode = 1;
});
