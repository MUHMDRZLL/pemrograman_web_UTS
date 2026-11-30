const farmerForm = document.querySelector('#farmer-form');
const harvestForm = document.querySelector('#harvest-form');
const search = document.querySelector('#search');
const tbody = document.querySelector('#farmer-rows');
let searchTimer;
let currentData = { farmers: [], harvest: [], land: [], stats: {} };

function toast(message, error = false) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.className = `toast visible${error ? ' error' : ''}`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('visible'), 3200);
}

async function send(action, data) {
  const response = await fetch(`api.php?action=${encodeURIComponent(action)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Permintaan gagal diproses.');
  return result;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[char]);
}

function renderFarmers(farmers) {
  document.querySelector('#farmer-count').textContent = `${farmers.length} DATA`;
  document.querySelector('#result-count').textContent = farmers.length;
  if (!farmers.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty">Tidak ada data petani yang cocok. Tambahkan data melalui formulir.</td></tr>';
    return;
  }
  tbody.innerHTML = farmers.map((farmer, index) => `<tr>
    <td class="muted">${index + 1}</td>
    <td><span class="id-tag">${escapeHTML(farmer.id_petani)}</span></td>
    <td class="name-cell">${escapeHTML(farmer.nama)}</td>
    <td>${escapeHTML(farmer.alamat || '—')}</td>
    <td>${Number(farmer.luas_lahan).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha</td>
    <td class="actions"><button class="edit-btn" data-id="${escapeHTML(farmer.id_petani)}" data-name="${escapeHTML(farmer.nama)}" data-address="${escapeHTML(farmer.alamat || '')}" data-area="${escapeHTML(farmer.luas_lahan)}" aria-label="Ubah ${escapeHTML(farmer.nama)}">✎</button><button class="delete-btn" data-id="${escapeHTML(farmer.id_petani)}" aria-label="Hapus ${escapeHTML(farmer.nama)}">×</button></td>
  </tr>`).join('');
}

function renderCharts(harvest, land) {
  const chart = document.querySelector('#harvest-chart');
  const labels = document.querySelector('#chart-labels');
  const orderedHarvest = [...harvest].reverse();
  const maxValue = Math.max(...orderedHarvest.map(item => Number(item.total)), 1);
  if (!orderedHarvest.length) {
    chart.innerHTML = '<p class="chart-empty">Grafik akan tampil setelah data panen pertama dicatat.</p>';
    labels.innerHTML = '';
  } else {
    chart.innerHTML = orderedHarvest.map(item => {
      const height = Math.max(5, Number(item.total) / maxValue * 100);
      const month = new Date(`${item.bulan}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'short' });
      return `<div class="bar-column" title="${escapeHTML(month)}: ${Number(item.total).toLocaleString('id-ID')} kg"><span>${Number(item.total).toLocaleString('id-ID')}</span><div class="bar" style="height:${height}%"></div></div>`;
    }).join('');
    labels.innerHTML = orderedHarvest.map(item => `<span>${new Date(`${item.bulan}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'short' })}</span>`).join('');
  }

  const landChart = document.querySelector('#land-chart');
  const maxArea = Math.max(...land.map(item => Number(item.luas_lahan)), 1);
  if (!land.length) {
    landChart.innerHTML = '<p class="chart-empty">Grafik akan tampil setelah data petani ditambahkan.</p>';
  } else {
    landChart.innerHTML = land.map(item => `<div class="land-row"><span title="${escapeHTML(item.nama)}">${escapeHTML(item.nama)}</span><div class="land-track"><i style="width:${Math.max(2, Number(item.luas_lahan) / maxArea * 100)}%"></i></div><b>${Number(item.luas_lahan).toLocaleString('id-ID')} ha</b></div>`).join('');
  }
}

function renderStats(stats) {
  document.querySelector('#stat-farmers').innerHTML = `${Number(stats.jumlah_petani || 0).toLocaleString('id-ID')}<small> orang</small>`;
  document.querySelector('#stat-area').innerHTML = `${Number(stats.total_lahan || 0).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<small> ha</small>`;
  document.querySelector('#stat-harvest').innerHTML = `${Number(stats.total_panen || 0).toLocaleString('id-ID')}<small> kg</small>`;
}

function renderFarmerOptions(farmers) {
  const select = document.querySelector('#panen_petani');
  select.innerHTML = '<option value="">Pilih petani</option>' + farmers.map(farmer => `<option value="${escapeHTML(farmer.id_petani)}">${escapeHTML(farmer.nama)} (${escapeHTML(farmer.id_petani)})</option>`).join('');
}

async function loadData(query = '') {
  const response = await fetch(`api.php?q=${encodeURIComponent(query)}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Data tidak dapat dimuat.');
  currentData = data;
  renderFarmers(data.farmers);
  renderFarmerOptions(data.farmerOptions);
  renderCharts(data.harvest, data.land);
  renderStats(data.stats);
  document.querySelector('#db-notice').hidden = true;
}

farmerForm.addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(farmerForm));
  if (!data.nama.trim() || !data.id_petani.trim()) return toast('Nama dan ID petani wajib diisi.', true);
  try {
    const result = await send('save_farmer', data);
    farmerForm.reset();
    await loadData(search.value);
    toast(result.message);
  } catch (error) { toast(error.message, true); }
});

search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadData(search.value).catch(error => toast(error.message, true)), 220);
});

tbody.addEventListener('click', async event => {
  const editButton = event.target.closest('.edit-btn');
  if (editButton) {
    const nama = prompt('Nama petani:', editButton.dataset.name);
    if (nama === null) return;
    const alamat = prompt('Alamat:', editButton.dataset.address);
    if (alamat === null) return;
    const luas_lahan = prompt('Luas lahan (hektare):', editButton.dataset.area);
    if (luas_lahan === null) return;
    try {
      const result = await send('update_farmer', { id_petani: editButton.dataset.id, nama, alamat, luas_lahan });
      await loadData(search.value);
      toast(result.message);
    } catch (error) { toast(error.message, true); }
    return;
  }
  const button = event.target.closest('.delete-btn');
  if (!button) return;
  if (!confirm(`Hapus data petani ${button.dataset.id}? Catatan panennya juga akan dihapus.`)) return;
  try {
    const result = await send('delete_farmer', { id_petani: button.dataset.id });
    await loadData(search.value);
    toast(result.message);
  } catch (error) { toast(error.message, true); }
});

harvestForm.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const result = await send('save_harvest', Object.fromEntries(new FormData(harvestForm)));
    harvestForm.reset();
    await loadData(search.value);
    toast(result.message);
  } catch (error) { toast(error.message, true); }
});

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault(); search.focus();
  }
});

loadData().catch(error => {
  document.querySelector('#db-notice').hidden = false;
  tbody.innerHTML = '<tr><td colspan="6" class="empty">Data belum dapat dimuat. Periksa koneksi database.</td></tr>';
  toast(error.message, true);
});
