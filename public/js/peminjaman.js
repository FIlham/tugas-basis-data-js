// Halaman Peminjaman: form pinjam, filter, kembalikan, hapus.

const tabelPeminjaman = document.getElementById('tabelPeminjaman');
const formPinjam = document.getElementById('formPinjam');
const pilihanAnggota = document.getElementById('id_anggota');
const pilihanBuku = document.getElementById('id_buku');
const inputTanggal = document.getElementById('tgl_pinjam');
const filterStatus = document.getElementById('filterStatus');
const btnPinjam = document.getElementById('btnPinjam');

function tanggalLokalHariIni() {
  const sekarang = new Date();
  const lokal = new Date(sekarang.getTime() - sekarang.getTimezoneOffset() * 60000);
  return lokal.toISOString().slice(0, 10);
}

function isiTanggalHariIni() {
  inputTanggal.value = tanggalLokalHariIni();
}

function badgeStatus(transaksi) {
  if (transaksi.status === 'kembali') {
    return '<span class="badge text-bg-success">Kembali</span>';
  }
  if (Number(transaksi.hari_terlambat) > 0) {
    return '<span class="badge text-bg-danger">Dipinjam (terlambat)</span>';
  }
  return '<span class="badge text-bg-warning text-dark">Dipinjam</span>';
}

function renderPeminjaman(daftar) {
  if (daftar.length === 0) {
    tabelPeminjaman.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-muted py-4">Tidak ada transaksi.</td>
      </tr>`;
    return;
  }

  tabelPeminjaman.innerHTML = daftar.map((transaksi) => {
    const terlambat = Number(transaksi.hari_terlambat) > 0
      ? `<span class="text-danger fw-semibold">${Number(transaksi.hari_terlambat)} hari</span>`
      : '-';

    const tombolKembali = transaksi.status === 'dipinjam'
      ? `<button type="button" class="btn btn-sm btn-outline-success"
                 data-aksi="kembali" data-id="${Number(transaksi.id_pinjam)}">Kembalikan</button>`
      : '';

    return `
      <tr>
        <td>${Number(transaksi.id_pinjam)}</td>
        <td>
          ${escapeHtml(transaksi.nama)}
          <div class="small text-muted">${escapeHtml(transaksi.id_anggota)}</div>
        </td>
        <td>
          ${escapeHtml(transaksi.judul)}
          <div class="small text-muted">${escapeHtml(transaksi.id_buku)}</div>
        </td>
        <td>${escapeHtml(transaksi.tgl_pinjam)}</td>
        <td>${escapeHtml(transaksi.tgl_kembali)}</td>
        <td>${terlambat}</td>
        <td>${badgeStatus(transaksi)}</td>
        <td class="text-end text-nowrap">
          ${tombolKembali}
          <button type="button" class="btn btn-sm btn-outline-danger"
                  data-aksi="hapus" data-id="${Number(transaksi.id_pinjam)}">Hapus</button>
        </td>
      </tr>`;
  }).join('');
}

async function muatAnggota() {
  try {
    const daftar = await api('/api/anggota');
    pilihanAnggota.innerHTML = '<option value="">-- Pilih anggota --</option>' +
      daftar.map((anggota) => `
        <option value="${escapeHtml(anggota.id_anggota)}">
          ${escapeHtml(anggota.id_anggota)} - ${escapeHtml(anggota.nama)}
        </option>`).join('');
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

async function muatBukuDropdown() {
  try {
    const daftar = await api('/api/buku');
    const tersedia = daftar.filter((buku) => Number(buku.stok) > 0);
    const nilaiLama = pilihanBuku.value;

    pilihanBuku.innerHTML = '<option value="">-- Pilih buku --</option>' +
      tersedia.map((buku) => `
        <option value="${escapeHtml(buku.id_buku)}">
          ${escapeHtml(buku.id_buku)} - ${escapeHtml(buku.judul)} (sisa ${Number(buku.stok)})
        </option>`).join('');

    // Pertahankan pilihan pengguna bila bukunya masih tersedia.
    if (nilaiLama && tersedia.some((buku) => buku.id_buku === nilaiLama)) {
      pilihanBuku.value = nilaiLama;
    }
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

async function muatPeminjaman() {
  const status = filterStatus.value;
  const url = status
    ? `/api/peminjaman?status=${encodeURIComponent(status)}`
    : '/api/peminjaman';

  try {
    const daftar = await api(url);
    renderPeminjaman(daftar);
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

// Tabel dan dropdown selalu diperbarui bersamaan setelah aksi sukses.
async function segarkanSemua() {
  await Promise.all([muatPeminjaman(), muatBukuDropdown()]);
}

async function prosesKembali(id) {
  if (!confirm(`Proses pengembalian untuk transaksi #${id}?`)) {
    return;
  }

  try {
    await api(`/api/peminjaman/${id}/kembali`, { method: 'PATCH' });
    tampilPesan('Buku berhasil dikembalikan.');
    await segarkanSemua();
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

async function hapusPeminjaman(id) {
  if (!confirm(`Hapus transaksi #${id}? Tindakan ini tidak dapat dibatalkan.`)) {
    return;
  }

  try {
    await api(`/api/peminjaman/${id}`, { method: 'DELETE' });
    tampilPesan('Transaksi peminjaman berhasil dihapus.');
    await segarkanSemua();
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

formPinjam.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!formPinjam.checkValidity()) {
    formPinjam.classList.add('was-validated');
    return;
  }

  const payload = {
    id_anggota: pilihanAnggota.value,
    id_buku: pilihanBuku.value,
    tgl_pinjam: inputTanggal.value,
  };

  btnPinjam.disabled = true;
  try {
    await api('/api/peminjaman', { method: 'POST', body: payload });
    tampilPesan('Peminjaman berhasil dicatat.');

    formPinjam.reset();
    formPinjam.classList.remove('was-validated');
    isiTanggalHariIni();

    await segarkanSemua();
  } catch (err) {
    tampilPesan(err.message, 'danger');
  } finally {
    btnPinjam.disabled = false;
  }
});

// Event delegation untuk tombol Kembalikan/Hapus.
tabelPeminjaman.addEventListener('click', (event) => {
  const tombol = event.target.closest('button[data-aksi]');
  if (!tombol) {
    return;
  }

  const id = Number(tombol.dataset.id);
  if (tombol.dataset.aksi === 'kembali') {
    prosesKembali(id);
  } else if (tombol.dataset.aksi === 'hapus') {
    hapusPeminjaman(id);
  }
});

filterStatus.addEventListener('change', muatPeminjaman);

isiTanggalHariIni();
Promise.all([muatAnggota(), muatBukuDropdown(), muatPeminjaman()]);
