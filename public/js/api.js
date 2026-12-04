// Helper bersama untuk seluruh halaman frontend.

async function api(url, options = {}) {
  const opts = {
    ...options,
    headers: { ...(options.headers || {}) },
  };

  if (opts.body !== undefined && opts.body !== null) {
    if (typeof opts.body !== 'string') {
      opts.body = JSON.stringify(opts.body);
    }
    opts.headers['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(url, opts);
  } catch (err) {
    throw new Error('Tidak dapat terhubung ke server.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch (err) {
    // Respons tanpa body JSON (misalnya halaman error HTML).
  }

  if (!res.ok) {
    const pesan = data && Array.isArray(data.errors) && data.errors.length > 0
      ? data.errors.join(' ')
      : `Permintaan gagal (HTTP ${res.status}).`;
    throw new Error(pesan);
  }

  return data;
}

function escapeHtml(nilai) {
  if (nilai === null || nilai === undefined) {
    return '-';
  }

  const peta = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };

  return String(nilai).replace(/[&<>"']/g, (karakter) => peta[karakter]);
}

function tampilPesan(pesan, tipe = 'success') {
  const wadah = document.getElementById('pesan');
  if (!wadah) {
    return;
  }

  const alert = document.createElement('div');
  alert.className = `alert alert-${tipe} alert-dismissible fade show`;
  alert.setAttribute('role', 'alert');
  alert.textContent = pesan;

  const tombol = document.createElement('button');
  tombol.type = 'button';
  tombol.className = 'btn-close';
  tombol.setAttribute('data-bs-dismiss', 'alert');
  tombol.setAttribute('aria-label', 'Tutup');
  alert.appendChild(tombol);

  wadah.appendChild(alert);

  // Pesan sukses hilang otomatis setelah 3 detik.
  if (tipe === 'success') {
    setTimeout(() => {
      if (alert.parentNode) {
        alert.classList.remove('show');
        setTimeout(() => alert.remove(), 150);
      }
    }, 3000);
  }
}
