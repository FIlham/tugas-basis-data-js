// Halaman Buku: client-side rendering + modal tambah/edit.

const tabelBuku = document.getElementById('tabelBuku');
const formBuku = document.getElementById('formBuku');
const modalBuku = new bootstrap.Modal(document.getElementById('modalBuku'));
const modalError = document.getElementById('modalError');
const inputCari = document.getElementById('cari');
const btnSimpan = document.getElementById('btnSimpan');

let modeEdit = null; // berisi ID buku saat mengedit, null saat menambah
let timerCari = null;

function renderBuku(daftar) {
  if (daftar.length === 0) {
    tabelBuku.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-muted py-4">Data tidak ditemukan.</td>
      </tr>`;
    return;
  }

  tabelBuku.innerHTML = daftar.map((buku) => `
    <tr>
      <td><span class="badge text-bg-secondary">${escapeHtml(buku.id_buku)}</span></td>
      <td>${escapeHtml(buku.judul)}</td>
      <td>${escapeHtml(buku.pengarang)}</td>
      <td>${escapeHtml(buku.penerbit)}</td>
      <td>${escapeHtml(buku.tahun_terbit)}</td>
      <td class="text-center">${Number(buku.stok)}</td>
      <td class="text-end text-nowrap">
        <button type="button" class="btn btn-sm btn-outline-primary"
                data-aksi="edit" data-id="${escapeHtml(buku.id_buku)}">Edit</button>
        <button type="button" class="btn btn-sm btn-outline-danger"
                data-aksi="hapus" data-id="${escapeHtml(buku.id_buku)}">Hapus</button>
      </td>
    </tr>`).join('');
}

async function muatBuku() {
  const q = inputCari.value.trim();
  const url = q ? `/api/buku?q=${encodeURIComponent(q)}` : '/api/buku';

  try {
    const daftar = await api(url);
    renderBuku(daftar);
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

function sembunyikanErrorModal() {
  modalError.textContent = '';
  modalError.classList.add('d-none');
}

function tampilkanErrorModal(pesan) {
  modalError.textContent = pesan;
  modalError.classList.remove('d-none');
}

function bukaTambah() {
  modeEdit = null;
  formBuku.reset();
  formBuku.classList.remove('was-validated');
  sembunyikanErrorModal();

  const inputId = document.getElementById('id_buku');
  inputId.readOnly = false;
  document.getElementById('modalBukuLabel').textContent = 'Tambah Buku';

  modalBuku.show();
}

async function bukaEdit(id) {
  try {
    const buku = await api(`/api/buku/${encodeURIComponent(id)}`);

    modeEdit = buku.id_buku;
    formBuku.reset();
    formBuku.classList.remove('was-validated');
    sembunyikanErrorModal();

    const inputId = document.getElementById('id_buku');
    inputId.value = buku.id_buku;
    inputId.readOnly = true;
    document.getElementById('judul').value = buku.judul;
    document.getElementById('pengarang').value = buku.pengarang;
    document.getElementById('penerbit').value = buku.penerbit ?? '';
    document.getElementById('tahun_terbit').value = buku.tahun_terbit ?? '';
    document.getElementById('stok').value = buku.stok;
    document.getElementById('modalBukuLabel').textContent = 'Edit Buku';

    modalBuku.show();
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

async function hapusBuku(id) {
  if (!confirm(`Hapus buku ${id}? Tindakan ini tidak dapat dibatalkan.`)) {
    return;
  }

  try {
    await api(`/api/buku/${encodeURIComponent(id)}`, { method: 'DELETE' });
    tampilPesan('Buku berhasil dihapus.');
    await muatBuku();
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

formBuku.addEventListener('submit', async (event) => {
  event.preventDefault();
  sembunyikanErrorModal();

  if (!formBuku.checkValidity()) {
    formBuku.classList.add('was-validated');
    return;
  }

  const payload = {
    judul: document.getElementById('judul').value.trim(),
    pengarang: document.getElementById('pengarang').value.trim(),
    penerbit: document.getElementById('penerbit').value.trim(),
    tahun_terbit: document.getElementById('tahun_terbit').value.trim(),
    stok: document.getElementById('stok').value.trim(),
  };

  if (!modeEdit) {
    payload.id_buku = document.getElementById('id_buku').value.trim().toUpperCase();
  }

  btnSimpan.disabled = true;
  try {
    if (modeEdit) {
      await api(`/api/buku/${encodeURIComponent(modeEdit)}`, { method: 'PUT', body: payload });
      tampilPesan('Buku berhasil diperbarui.');
    } else {
      await api('/api/buku', { method: 'POST', body: payload });
      tampilPesan('Buku berhasil ditambahkan.');
    }

    modalBuku.hide();
    await muatBuku();
  } catch (err) {
    // Modal tetap terbuka supaya pengguna bisa memperbaiki input.
    tampilkanErrorModal(err.message);
  } finally {
    btnSimpan.disabled = false;
  }
});

// Event delegation untuk tombol Edit/Hapus di dalam tbody.
tabelBuku.addEventListener('click', (event) => {
  const tombol = event.target.closest('button[data-aksi]');
  if (!tombol) {
    return;
  }

  const id = tombol.dataset.id;
  if (tombol.dataset.aksi === 'edit') {
    bukaEdit(id);
  } else if (tombol.dataset.aksi === 'hapus') {
    hapusBuku(id);
  }
});

document.getElementById('btnTambah').addEventListener('click', bukaTambah);

// Pencarian tanpa reload, sedikit ditunda agar tidak membanjiri server.
inputCari.addEventListener('input', () => {
  clearTimeout(timerCari);
  timerCari = setTimeout(muatBuku, 250);
});

// ID buku selalu huruf besar.
document.getElementById('id_buku').addEventListener('input', (event) => {
  event.target.value = event.target.value.toUpperCase();
});

muatBuku();
