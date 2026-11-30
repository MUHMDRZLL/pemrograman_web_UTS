'use strict';
/*
 * Sistem Informasi Petani Kopi Giri Mekar
 * - Mode DATABASE : data disimpan di MySQL lewat api.php (jalankan via XAMPP/Laragon)
 * - Mode LOCAL    : jika api.php tidak terdeteksi (index.html dibuka langsung),
 *                   data disimpan di localStorage agar fitur JavaScript tetap berjalan.
 */

const API = 'api.php';
let useDB = true;
let editId = null;
let allPetani = [];
let allPanen = [];
const charts = {};

const $ = (id) => document.getElementById(id);

/* ---------- Data awal (hanya untuk mode LOCAL) ---------- */
const seedPetani = [
  { id: 1, id_petani: 'GM-001', nama: 'Asep Sunandar', alamat: 'Kp. Giri Mekar RT 01/03', luas_lahan: 1.5 },
  { id: 2, id_petani: 'GM-002', nama: 'Dede Suryana', alamat: 'Kp. Cibeusi RT 02/05', luas_lahan: 2.25 },
  { id: 3, id_petani: 'GM-003', nama: 'Ujang Hidayat', alamat: 'Kp. Cipanjalu RT 04/02', luas_lahan: 0.8 }
];
const seedPanen = [
  { id: 1, id_petani: 'GM-001', tanggal: '2026-06-12', jenis_kopi: 'Arabika', jumlah_kg: 420 },
  { id: 2, id_petani: 'GM-002', tanggal: '2026-06-15', jenis_kopi: 'Robusta', jumlah_kg: 610 },
  { id: 3, id_petani: 'GM-003', tanggal: '2026-07-02', jenis_kopi: 'Arabika', jumlah_kg: 180 }
];

/* ---------- Utilitas ---------- */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function showMsg(el, text, tipe = 'sukses') {
  el.textContent = text;
  el.className = 'pesan ' + tipe;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = 'pesan'; }, 4000);
}

function srvErr(msg) {
  const e = new Error(msg);
  e.server = true; // error logis dari server (validasi), bukan koneksi
  return e;
}

/* ---------- Penyimpanan lokal (fallback) ---------- */
const lget = (k, seed) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    if (v) return v;
  } catch (e) { /* abaikan */ }
  localStorage.setItem(k, JSON.stringify(seed));
  return JSON.parse(JSON.stringify(seed));
};
const lset = (k, v) => localStorage.setItem(k, JSON.stringify(v));

const local = {
  list_petani: ({ q = '' }) => ({
    data: lget('petani', seedPetani).filter((p) => p.nama.toLowerCase().includes(q.toLowerCase()))
  }),
  add_petani: (d) => {
    const l = lget('petani', seedPetani);
    if (l.some((p) => p.id_petani.toLowerCase() === d.id_petani.toLowerCase())) throw srvErr('ID Petani sudah terdaftar');
    l.push({ id: Date.now(), ...d });
    lset('petani', l);
    return {};
  },
  update_petani: (d) => {
    const l = lget('petani', seedPetani);
    if (l.some((p) => String(p.id) !== String(d.id) && p.id_petani.toLowerCase() === d.id_petani.toLowerCase())) throw srvErr('ID Petani sudah terdaftar');
    const i = l.findIndex((p) => String(p.id) === String(d.id));
    if (i >= 0) l[i] = { ...l[i], ...d };
    lset('petani', l);
    return {};
  },
  delete_petani: ({ id }) => {
    const l = lget('petani', seedPetani);
    const p = l.find((x) => String(x.id) === String(id));
    lset('petani', l.filter((x) => String(x.id) !== String(id)));
    if (p) lset('panen', lget('panen', seedPanen).filter((h) => h.id_petani !== p.id_petani));
    return {};
  },
  list_panen: () => {
    const ps = lget('petani', seedPetani);
    const data = lget('panen', seedPanen)
      .map((h) => ({ ...h, nama: (ps.find((p) => p.id_petani === h.id_petani) || {}).nama || '-' }))
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    return { data };
  },
  add_panen: (d) => {
    const l = lget('panen', seedPanen);
    l.push({ id: Date.now(), ...d });
    lset('panen', l);
    return {};
  },
  delete_panen: ({ id }) => {
    lset('panen', lget('panen', seedPanen).filter((x) => String(x.id) !== String(id)));
    return {};
  }
};

/* ---------- Lapisan data: coba database dulu, jika gagal pakai lokal ---------- */
async function callAPI(action, data) {
  const res = await fetch(`${API}?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await res.json(); // gagal jika yang kembali bukan JSON (PHP tidak jalan)
  if (!json.success) {
    if (json.fallback) throw new Error('db_down');
    throw srvErr(json.message || 'Terjadi kesalahan pada server');
  }
  return json;
}

async function run(action, data = {}) {
  if (useDB) {
    try {
      return await callAPI(action, data);
    } catch (e) {
      if (e.server) throw e;
      useDB = false;
      updateBadge();
    }
  }
  return local[action](data);
}

function updateBadge() {
  $('badgeMode').textContent = useDB
    ? 'Mode: Database MySQL'
    : 'Mode: LocalStorage (server PHP/MySQL tidak terdeteksi)';
}

/* ---------- Render tabel ---------- */
function renderPetani(list) {
  const tb = document.querySelector('#tabelPetani tbody');
  if (!list.length) {
    tb.innerHTML = '<tr><td colspan="6" class="kosong">Data petani tidak ditemukan</td></tr>';
    return;
  }
  tb.innerHTML = list.map((p, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${esc(p.id_petani)}</td>
      <td>${esc(p.nama)}</td>
      <td>${esc(p.alamat)}</td>
      <td>${Number(p.luas_lahan).toLocaleString('id-ID')} ha</td>
      <td class="aksi">
        <button class="btn btn-kuning btn-kecil" data-aksi="edit" data-id="${esc(p.id)}">Edit</button>
        <button class="btn btn-merah btn-kecil" data-aksi="hapus" data-id="${esc(p.id)}">Hapus</button>
      </td>
    </tr>`).join('');
}

function renderPanen(list) {
  const tb = document.querySelector('#tabelPanen tbody');
  if (!list.length) {
    tb.innerHTML = '<tr><td colspan="7" class="kosong">Belum ada data panen</td></tr>';
    return;
  }
  tb.innerHTML = list.map((h, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${esc(h.id_petani)}</td>
      <td>${esc(h.nama)}</td>
      <td>${esc(h.tanggal)}</td>
      <td>${esc(h.jenis_kopi)}</td>
      <td>${Number(h.jumlah_kg).toLocaleString('id-ID')}</td>
      <td class="aksi"><button class="btn btn-merah btn-kecil" data-aksi="hapus-panen" data-id="${esc(h.id)}">Hapus</button></td>
    </tr>`).join('');
}

function fillSelect() {
  const sel = $('panenPetani');
  const cur = sel.value;
  sel.innerHTML = '<option value="">-- Pilih petani --</option>' +
    allPetani.map((p) => `<option value="${esc(p.id_petani)}">${esc(p.id_petani)} - ${esc(p.nama)}</option>`).join('');
  sel.value = cur;
}

/* Animasi hitung angka (count-up) */
function animateNumber(el, to, dec = 0) {
  const from = parseFloat(el.dataset.v || 0);
  el.dataset.v = to;
  const t0 = performance.now();
  const dur = 1000;
  function step(t) {
    const p = Math.min((t - t0) / dur, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = (from + (to - from) * e).toLocaleString('id-ID', { maximumFractionDigits: dec });
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function renderStats() {
  animateNumber($('statPetani'), allPetani.length, 0);
  const lahan = allPetani.reduce((s, p) => s + Number(p.luas_lahan), 0);
  animateNumber($('statLahan'), lahan, 2);
  const panen = allPanen.reduce((s, h) => s + Number(h.jumlah_kg), 0);
  animateNumber($('statPanen'), panen, 1);
}

/* ---------- Grafik (Chart.js) ---------- */
function makeChart(id, type, labels, data, label, colors) {
  if (typeof Chart === 'undefined') {
    const box = $(id).parentElement;
    box.innerHTML = '<p class="muted">Grafik tidak dapat dimuat (Chart.js membutuhkan koneksi internet).</p>';
    return;
  }
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart($(id), {
    type,
    data: { labels, datasets: [{ label, data, backgroundColor: colors, borderColor: '#fffdf8', borderWidth: 2, borderRadius: type === 'bar' ? 10 : 0 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1400, easing: 'easeOutQuart' },
      plugins: { legend: { display: type === 'doughnut' } },
      scales: type === 'doughnut' ? {} : { y: { beginAtZero: true } }
    }
  });
}

function renderCharts() {
  if ($('chartLahan').tagName !== 'CANVAS') return;
  // 1) Luas lahan per petani
  makeChart('chartLahan', 'bar',
    allPetani.map((p) => p.nama),
    allPetani.map((p) => Number(p.luas_lahan)),
    'Luas Lahan (ha)', '#0b3d2c');

  // 2) Total panen per petani
  const totalPerPetani = {};
  allPanen.forEach((h) => { totalPerPetani[h.nama] = (totalPerPetani[h.nama] || 0) + Number(h.jumlah_kg); });
  makeChart('chartPanen', 'bar',
    Object.keys(totalPerPetani), Object.values(totalPerPetani),
    'Total Panen (kg)', '#c9a24b');

  // 3) Panen per jenis kopi
  const perJenis = {};
  allPanen.forEach((h) => { perJenis[h.jenis_kopi] = (perJenis[h.jenis_kopi] || 0) + Number(h.jumlah_kg); });
  makeChart('chartJenis', 'doughnut',
    Object.keys(perJenis), Object.values(perJenis),
    'Panen (kg)', ['#0b3d2c', '#c9a24b', '#7b5233', '#7fae93']);
}

/* ---------- Muat ulang semua data ---------- */
async function refresh() {
  try {
    const q = $('cari').value.trim();
    allPetani = (await run('list_petani', { q: '' })).data;
    const tampil = q ? (await run('list_petani', { q })).data : allPetani;
    allPanen = (await run('list_panen')).data;
    renderPetani(tampil);
    renderPanen(allPanen);
    fillSelect();
    renderStats();
    renderCharts();
  } catch (e) {
    showMsg($('pesanPetani'), 'Gagal memuat data: ' + e.message, 'gagal');
  }
}

/* ---------- Form Petani: validasi + simpan ---------- */
function setErr(inputId, errId, msg) {
  $(errId).textContent = msg;
  $(inputId).classList.toggle('invalid', !!msg);
}

function resetFormPetani() {
  $('formPetani').reset();
  editId = null;
  $('btnSimpan').textContent = 'Simpan';
  $('btnBatal').hidden = true;
  ['nama', 'idPetani', 'luas'].forEach((i) => $(i).classList.remove('invalid'));
  ['errNama', 'errId', 'errLuas'].forEach((i) => { $(i).textContent = ''; });
}

$('formPetani').addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = {
    nama: $('nama').value.trim(),
    id_petani: $('idPetani').value.trim(),
    alamat: $('alamat').value.trim(),
    luas_lahan: parseFloat($('luas').value)
  };

  // Validasi input
  let valid = true;
  setErr('nama', 'errNama', d.nama ? '' : 'Nama petani tidak boleh kosong');
  setErr('idPetani', 'errId', d.id_petani ? '' : 'NIK / ID petani tidak boleh kosong');
  if (!d.nama || !d.id_petani) valid = false;
  if (isNaN(d.luas_lahan) || d.luas_lahan < 0) {
    setErr('luas', 'errLuas', 'Luas lahan harus berupa angka (0 atau lebih)');
    valid = false;
  } else {
    setErr('luas', 'errLuas', '');
  }
  if (!valid) {
    showMsg($('pesanPetani'), 'Data belum valid, periksa kembali isian form.', 'gagal');
    return;
  }

  try {
    if (editId) {
      await run('update_petani', { ...d, id: editId });
      showMsg($('pesanPetani'), 'Data petani berhasil diperbarui!');
    } else {
      await run('add_petani', d);
      showMsg($('pesanPetani'), 'Data berhasil ditambahkan!');
    }
    resetFormPetani();
    await refresh();
  } catch (err) {
    showMsg($('pesanPetani'), err.message, 'gagal');
  }
});

$('btnBatal').addEventListener('click', resetFormPetani);

/* ---------- Aksi tabel petani: edit / hapus ---------- */
document.querySelector('#tabelPetani tbody').addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.aksi === 'edit') {
    const p = allPetani.find((x) => String(x.id) === String(id));
    if (!p) return;
    $('nama').value = p.nama;
    $('idPetani').value = p.id_petani;
    $('alamat').value = p.alamat;
    $('luas').value = p.luas_lahan;
    editId = p.id;
    $('btnSimpan').textContent = 'Update';
    $('btnBatal').hidden = false;
    $('formPetani').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else if (btn.dataset.aksi === 'hapus') {
    if (!confirm('Hapus data petani ini beserta data panennya?')) return;
    try {
      await run('delete_petani', { id });
      showMsg($('pesanPetani'), 'Data petani berhasil dihapus.');
      if (String(editId) === String(id)) resetFormPetani();
      await refresh();
    } catch (err) {
      showMsg($('pesanPetani'), err.message, 'gagal');
    }
  }
});

/* ---------- Pencarian petani berdasarkan nama ---------- */
let timerCari;
$('cari').addEventListener('input', () => {
  clearTimeout(timerCari);
  timerCari = setTimeout(async () => {
    try {
      const r = await run('list_petani', { q: $('cari').value.trim() });
      renderPetani(r.data);
    } catch (err) {
      showMsg($('pesanPetani'), err.message, 'gagal');
    }
  }, 250);
});

/* ---------- Form Panen ---------- */
$('panenTanggal').value = new Date().toISOString().slice(0, 10);

$('formPanen').addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = {
    id_petani: $('panenPetani').value,
    tanggal: $('panenTanggal').value,
    jenis_kopi: $('panenJenis').value,
    jumlah_kg: parseFloat($('panenJumlah').value)
  };
  let valid = true;
  setErr('panenPetani', 'errPanenPetani', d.id_petani ? '' : 'Pilih petani terlebih dahulu');
  setErr('panenTanggal', 'errPanenTanggal', d.tanggal ? '' : 'Tanggal wajib diisi');
  if (isNaN(d.jumlah_kg) || d.jumlah_kg <= 0) {
    setErr('panenJumlah', 'errPanenJumlah', 'Jumlah panen harus lebih dari 0');
    valid = false;
  } else {
    setErr('panenJumlah', 'errPanenJumlah', '');
  }
  if (!d.id_petani || !d.tanggal) valid = false;
  if (!valid) {
    showMsg($('pesanPanen'), 'Data panen belum valid.', 'gagal');
    return;
  }
  try {
    await run('add_panen', d);
    showMsg($('pesanPanen'), 'Data panen berhasil ditambahkan!');
    $('panenJumlah').value = '';
    await refresh();
  } catch (err) {
    showMsg($('pesanPanen'), err.message, 'gagal');
  }
});

document.querySelector('#tabelPanen tbody').addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn || btn.dataset.aksi !== 'hapus-panen') return;
  if (!confirm('Hapus data panen ini?')) return;
  try {
    await run('delete_panen', { id: btn.dataset.id });
    showMsg($('pesanPanen'), 'Data panen berhasil dihapus.');
    await refresh();
  } catch (err) {
    showMsg($('pesanPanen'), err.message, 'gagal');
  }
});

/* ---------- Efek UI & animasi ---------- */
// Progress bar scroll + tombol kembali ke atas
const progress = $('scrollProgress');
const toTop = $('toTop');
window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const persen = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
  progress.style.width = persen + '%';
  toTop.classList.toggle('show', h.scrollTop > 400);
}, { passive: true });
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// Muncul halus saat section masuk layar
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      en.target.classList.add('show');
      revealObs.unobserve(en.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

// Menu navigasi aktif mengikuti section yang terlihat
const navLinks = document.querySelectorAll('nav a');
const navObs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
    }
  });
}, { rootMargin: '-40% 0px -50% 0px' });
document.querySelectorAll('main section').forEach((s) => navObs.observe(s));

// Efek ripple pada tombol
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;
  const r = btn.getBoundingClientRect();
  const size = Math.max(r.width, r.height);
  const rip = document.createElement('span');
  rip.className = 'ripple';
  rip.style.width = rip.style.height = size + 'px';
  rip.style.left = e.clientX - r.left - size / 2 + 'px';
  rip.style.top = e.clientY - r.top - size / 2 + 'px';
  btn.appendChild(rip);
  setTimeout(() => rip.remove(), 600);
});

/* ---------- Mulai ---------- */
(async function init() {
  await refresh();
  updateBadge();
})();