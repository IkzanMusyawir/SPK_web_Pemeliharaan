'use strict';

const $ = (id) => document.getElementById(id);
let ahpMatrix = null;
let current = null;
let manualRows = [];
let uploadValidated = false;
let rfPage = 1, rankPage = 1, comparePage = 1;
const PAGE_SIZE = 25;
const COLS = {
  air: 'Air temperature [K]', process: 'Process temperature [K]',
  rpm: 'Rotational speed [rpm]', torque: 'Torque [Nm]', wear: 'Tool wear [min]'
};

const esc = (v) => String(v ?? '—').replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt = (x, d = 4) => (x === null || x === undefined || !Number.isFinite(Number(x)))
  ? '—' : Number(x).toLocaleString('id-ID', {minimumFractionDigits:d, maximumFractionDigits:d});
const num = (x) => Number(x ?? 0).toLocaleString('id-ID');
const pct = (x, d = 2) => x === null || x === undefined ? '—' : `${fmt(Number(x) * 100, d)}%`;

function showToast(message, kind = 'info') {
  const container = $('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${kind}`;
  const iconSvg = kind === 'success'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><polyline points="20 6 9 17 4 12"/></svg>`
    : kind === 'warning'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
  toast.innerHTML = `<span class="toast-icon">${iconSvg}</span><span>${esc(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function showAlert(message, kind = 'info') {
  $('globalAlert').textContent = message;
  $('globalAlert').className = `alert alert-${kind}`;
  showToast(message, kind);
}

function setBusy(on) {
  $('progress').classList.toggle('hidden', !on);
  ['validateUpload', 'analyzeUpload', 'analyzeManual', 'analyzeDemo'].forEach((id) => {
    if ($(id)) $(id).disabled = on || (id === 'analyzeManual' && !manualRows.length);
  });
}

async function api(url, options = {}) {
  const response = await fetch(url, options);
  let body;
  try { body = await response.json(); } catch { body = {detail: await response.text()}; }
  if (!response.ok) throw new Error(body.detail || 'Permintaan gagal diproses.');
  return body;
}

function switchTabs() {
  document.querySelectorAll('.input-tabs .tab').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.input-tabs .tab').forEach((x) => x.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((x) => x.classList.remove('active'));
      button.classList.add('active');
      $(button.dataset.tab).classList.add('active');
    });
  });
}

function setupSidebar() {
  const sidebar = $('sidebar');
  const toggleBtn = $('sidebarToggle');
  const mobileBtn = $('mobileMenuBtn');
  
  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });
  }

  if (mobileBtn && sidebar) {
    let overlay = document.querySelector('.mobile-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'mobile-overlay hidden';
      document.body.appendChild(overlay);
    }
    const closeMobile = () => {
      sidebar.classList.remove('mobile-open');
      overlay.classList.add('hidden');
    };
    mobileBtn.addEventListener('click', () => {
      sidebar.classList.toggle('mobile-open');
      overlay.classList.toggle('hidden', !sidebar.classList.contains('mobile-open'));
    });
    overlay.addEventListener('click', closeMobile);
    document.querySelectorAll('.sidebar-nav .nav-item').forEach((item) => {
      item.addEventListener('click', () => {
        if (window.innerWidth <= 850) closeMobile();
      });
    });
  }

  // Active link scrollspy
  const sectionIds = ['overview-section', 'input-section', 'rf-section', 'ahp-section', 'topsis-section', 'compare-section', 'evaluation-section', 'method-section', 'export-section'];
  window.addEventListener('scroll', () => {
    let currentId = '';
    const scrollPos = window.scrollY + 140;
    sectionIds.forEach((id) => {
      const el = $(id);
      if (el && el.offsetTop <= scrollPos) {
        currentId = id;
      }
    });
    if (currentId) {
      document.querySelectorAll('.sidebar-nav .nav-item').forEach((link) => {
        const target = link.getAttribute('data-nav') || link.getAttribute('href')?.replace('#', '');
        link.classList.toggle('active', target === currentId);
      });
      // Update topbar breadcrumb
      const activeLink = document.querySelector(`.sidebar-nav .nav-item.active`);
      const breadcrumb = $('breadcrumbLabel');
      if (breadcrumb && activeLink) {
        const label = activeLink.querySelector('.nav-text')?.textContent?.trim() || '';
        if (label) breadcrumb.textContent = label;
      }
    }
  }, { passive: true });
}

async function refreshStatus() {
  try {
    const status = await api('/api/health');
    const readyForResearch = status.research_reference_ready;
    const modelReady = status.model_ready;
    $('systemBadge').textContent = modelReady ? 'Model live siap' : (readyForResearch ? 'Mode data penelitian siap' : 'Model belum siap');
    $('systemBadge').className = `status-pill ${modelReady ? 'good' : (readyForResearch ? 'warning' : 'bad')}`;
    $('modelName').textContent = status.model_name || 'RF-SMOTENC';
    $('modelVersion').textContent = modelReady
      ? `Versi ${status.model_version || 'tercatat pada metadata'}`
      : `${num(status.research_reference_rows)} prediksi referensi tersimpan`;
    if (modelReady) {
      $('activeMode').textContent = 'Model live untuk data baru';
      showAlert('Pipeline model tersedia. Dashboard dapat memproses data penelitian maupun data sensor baru.', 'success');
    } else if (readyForResearch) {
      $('activeMode').textContent = 'Data uji penelitian';
      showAlert('Artefak model untuk data baru belum dipasang. Analisis test set AI4I 2020 yang cocok persis dapat dijalankan menggunakan prediksi dari notebook final; data baru belum dapat diprediksi.', 'warning');
    } else {
      $('activeMode').textContent = 'Menunggu artefak model';
      showAlert(status.model_error || 'Artefak model dan output referensi belum tersedia.', 'warning');
    }
    const ahp = await api('/api/ahp/default');
    ahpMatrix = ahp.matrix;
    renderAHP(ahp);
    renderSameInput(status.same_input_verification);
  } catch (error) {
    $('systemBadge').textContent = 'Layanan belum terhubung';
    $('systemBadge').className = 'status-pill bad';
    showAlert(error.message, 'warning');
  }
}

function renderAHP(result) {
  ahpMatrix = result.matrix || ahpMatrix;
  const codes = ['C1', 'C2', 'C3', 'C4', 'C5'];
  const labels = ['Air temp.', 'Process temp.', 'Rotational speed', 'Torque', 'Tool wear'];
  let html = '<table class="matrix"><thead><tr><th></th>' + codes.map((x) => `<th>${x}</th>`).join('') + '</tr></thead><tbody>';
  for (let i = 0; i < 5; i++) {
    html += `<tr><th>${codes[i]}</th>`;
    for (let j = 0; j < 5; j++) {
      if (i === j) html += '<td class="diag">1</td>';
      else html += `<td class="${i === j ? 'diag' : ''}">${fmt(ahpMatrix[i][j], 4)}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  $('ahpMatrix').innerHTML = html;
  const weights = result.weights || [];
  const maxWeight = Math.max(...weights, 1);
  $('weightBars').innerHTML = weights.map((weight, i) => `
    <div class="weight-row"><span title="${labels[i]}">${codes[i]}</span>
      <div class="weight-track"><div class="weight-fill" style="width:${Math.max(0, Math.min(100, weight * 100 / maxWeight))}%"></div></div>
      <strong>${pct(weight, 2)}</strong></div>`).join('');
  $('lambdaValue').textContent = fmt(result.lambda_max, 6);
  $('ciValue').textContent = fmt(result.ci, 6);
  $('riValue').textContent = fmt(result.ri, 2);
  $('crValue').textContent = fmt(result.cr, 6);
  $('ahpStatus').textContent = 'Profil dasar terkunci';
  $('ahpStatus').className = `status-pill ${result.consistent ? 'warning' : 'bad'}`;
  $('crNotice').textContent = result.consistent
    ? 'CR ≤ 0,10: matriks konsisten secara matematis. Nilai bobot adalah profil dasar penelitian dengan justifikasi literatur; bukan angka bobot yang disalin langsung dari satu jurnal dan belum dinilai langsung oleh pakar.'
    : 'CR > 0,10: perbaiki perbandingan sebelum menjalankan TOPSIS.';
  $('crNotice').className = `alert compact ${result.consistent ? 'alert-info' : 'alert-warning'}`;
  $('ahpNormalized').textContent = JSON.stringify(result.normalized_matrix || [], null, 2);
  $('ahpLambda').textContent = JSON.stringify({A_times_w: result.aw, lambda_each: result.lambdas, lambda_max: result.lambda_max, CI: result.ci, RI: result.ri, CR: result.cr}, null, 2);
  $('metricCR').textContent = fmt(result.cr, 4);
  $('metricCRCaption').textContent = result.consistent ? 'Konsisten · profil dasar v1.0' : 'Belum konsisten';
}

async function validateUpload() {
  const file = $('fileInput').files[0];
  if (!file) { showAlert('Pilih file CSV atau XLSX terlebih dahulu.', 'warning'); return; }
  const form = new FormData(); form.append('file', file);
  $('validateUpload').disabled = true;
  try {
    const result = await api('/api/validate', {method:'POST', body:form});
    uploadValidated = true;
    $('analyzeUpload').disabled = false;
    const rows = result.preview || [];
    const cols = Object.keys(rows[0] || {});
    const previewTable = rows.length ? `<div class="table-wrap preview-table"><table><thead><tr>${cols.map((c)=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((row)=>`<tr>${cols.map((c)=>`<td>${esc(row[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">Tidak ada baris pratinjau.</p>';
    $('uploadPreview').innerHTML = `<div class="preview-summary"><strong>Validasi berhasil · ${num(result.rows)} baris</strong><span>${result.has_actual_label ? 'Label aktual ditemukan' : 'Tanpa label aktual'}</span></div>${previewTable}<p class="hint">Kolom terbaca: ${cols.map(esc).join(', ')}</p>`;
    $('uploadPreview').classList.remove('hidden');
    showAlert('File valid dan pratinjau berhasil dibuat. Klik Jalankan analisis untuk melanjutkan.', 'success');
  } catch (error) {
    uploadValidated = false;
    $('analyzeUpload').disabled = true;
    $('uploadPreview').classList.add('hidden');
    showAlert(error.message, 'warning');
  } finally { $('validateUpload').disabled = false; }
}

async function runUpload() {
  const file = $('fileInput').files[0];
  if (!file) { showAlert('Pilih file CSV atau XLSX terlebih dahulu.', 'warning'); return; }
  if (!uploadValidated) {
    await validateUpload();
    if (!uploadValidated) return;
  }
  const form = new FormData(); form.append('file', file); form.append('ahp_matrix', JSON.stringify(ahpMatrix));
  await runRequest('/api/analyze/upload', form);
}

async function runDemo() {
  const form = new FormData(); form.append('ahp_matrix', JSON.stringify(ahpMatrix));
  await runRequest('/api/analyze/demo', form);
}

async function runManual() {
  await runRequest('/api/analyze/manual', {rows: manualRows, ahp_matrix: ahpMatrix}, true);
}

async function runRequest(url, body, isJson = false) {
  setBusy(true);
  try {
    const options = isJson
      ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}
      : {method:'POST', body};
    current = await api(url, options);
    renderResults(current);
    document.querySelector('#overview-section').scrollIntoView({behavior:'smooth', block:'start'});
    showAlert('Analisis selesai. Periksa catatan mode model, sumber AHP, dan batas interpretasi sebelum menggunakan hasil.', 'success');
  } catch (error) {
    showAlert(error.message, 'warning');
  } finally { setBusy(false); }
}

function renderResults(result) {
  const summary = result.summary;
  $('metricTotal').textContent = num(summary.input_rows);
  $('metricFail').textContent = num(summary.predicted_failed);
  $('metricNormal').textContent = num(summary.predicted_normal);
  $('metricCandidates').textContent = num(summary.candidate_count);
  const modeLabel = result.mode === 'MODEL_LIVE' ? 'Prediksi model live' : 'Data penelitian terverifikasi';
  $('activeMode').textContent = modeLabel;
  $('analysisModeTag').textContent = modeLabel;
  $('metricCR').textContent = fmt(result.ahp.cr, 4);
  $('metricCRCaption').textContent = result.ahp.consistent ? 'Konsisten · asumsi peneliti' : 'Tidak konsisten';
  renderRF(result);
  renderAHP(result.ahp);
  renderRanking(result);
  renderComparison(result.comparison);
  renderSameInput(result.same_input_verification);
  renderEvaluation(result.evaluation);
  $('exportXlsx').disabled = false;
  $('exportRankingCsv').disabled = false;
  $('exportPredCsv').disabled = false;
  $('exportCompareCsv').disabled = !(result.comparison && result.comparison.available);
  $('exportXlsx').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.xlsx`; };
  $('exportRankingCsv').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.csv?kind=ranking`; };
  $('exportPredCsv').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.csv?kind=predictions`; };
  $('exportCompareCsv').onclick = () => { window.location.href = `/api/export/${result.analysis_id}.csv?kind=comparison`; };
  $('export-section').scrollIntoView({behavior:'auto', block:'nearest'});
}

function renderRF(result) {
  const evals = result.evaluation;
  const metrics = evals
    ? [['Accuracy', pct(evals.accuracy)], ['Precision', pct(evals.precision)], ['Recall', pct(evals.recall)], ['F1-score', pct(evals.f1)], ['Balanced accuracy', pct(evals.balanced_accuracy)]]
    : [['Sumber', result.mode === 'MODEL_LIVE' ? 'Pipeline model' : 'Output notebook'], ['Threshold', fmt(result.summary.threshold, 2)], ['Data berlabel', 'Tidak tersedia'], ['Prediksi gagal', num(result.summary.predicted_failed)], ['Prediksi normal', num(result.summary.predicted_normal)]];
  $('rfMetrics').innerHTML = metrics.map(([key, value]) => `<div class="rf-mini"><span>${esc(key)}</span><strong>${esc(value)}</strong></div>`).join('');
  rfPage = 1; renderRFTable(result.predictions);
}

function renderRFTable(rows) {
  const query = $('rfSearch').value.trim().toLowerCase();
  const filter = $('rfFilter').value;
  const filtered = rows.filter((row) => {
    const searchMatch = [row.UDI, row.Status_RF, row.Type].some((v) => String(v ?? '').toLowerCase().includes(query));
    return searchMatch && (filter === 'all' || String(row.Prediksi_RF) === filter);
  });
  $('rfCount').textContent = `${num(filtered.length)} baris`;
  const page = pageItems(filtered, rfPage);
  $('rfTable').innerHTML = page.items.map((row) => `<tr>
    <td>${esc(row.UDI)}</td><td>${esc(row.Type)}</td><td>${fmt(row[COLS.air],1)}</td><td>${fmt(row[COLS.process],1)}</td>
    <td>${fmt(row[COLS.rpm],0)}</td><td>${fmt(row[COLS.torque],1)}</td><td>${fmt(row[COLS.wear],0)}</td>
    <td><span class="badge ${row.Prediksi_RF === 1 ? 'fail' : 'normal'}">${esc(row.Status_RF)}</span></td>
    <td>${pct(row.Pfailure)}</td><td>${row['Machine failure'] === undefined ? '—' : (Number(row['Machine failure']) === 1 ? 'Gagal' : 'Normal')}</td></tr>`).join('') || '<tr><td colspan="10" class="empty-cell">Tidak ada baris yang cocok.</td></tr>';
  renderPagination('rfPagination', filtered.length, rfPage, (p) => { rfPage = p; renderRFTable(rows); });
}

function pageItems(rows, page) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.max(1, Math.min(page, pages));
  const start = (safePage - 1) * PAGE_SIZE;
  return {items: rows.slice(start, start + PAGE_SIZE), pages, page: safePage};
}

function renderPagination(id, total, page, callback) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.max(1, Math.min(page, pages));
  $(id).innerHTML = `<span>Halaman ${safePage} dari ${pages}</span><button type="button" ${safePage <= 1 ? 'disabled' : ''} data-page="${safePage-1}" aria-label="Halaman sebelumnya">‹</button><button type="button" ${safePage >= pages ? 'disabled' : ''} data-page="${safePage+1}" aria-label="Halaman berikutnya">›</button>`;
  $(id).querySelectorAll('button').forEach((button) => button.addEventListener('click', () => callback(Number(button.dataset.page))));
}

function formatRank(rank) {
  const r = Number(rank);
  if (r === 1) return `<span class="rank-badge rank-1" title="Top 1">1</span>`;
  if (r === 2) return `<span class="rank-badge rank-2" title="Top 2">2</span>`;
  if (r === 3) return `<span class="rank-badge rank-3" title="Top 3">3</span>`;
  return esc(rank);
}

function renderRanking(result) {
  const rows = result.ranking || [];
  const hasActual = rows.some((row) => row['Machine failure'] !== undefined && row['Machine failure'] !== null);
  $('rankFilter').disabled = !hasActual;
  if (!hasActual) $('rankFilter').value = 'all';
  $('rankFilter').title = hasActual ? 'Filter berdasarkan label aktual' : 'Tidak tersedia karena data baru tidak menyertakan label aktual';
  $('topsisCount').textContent = `${num(rows.length)} alternatif`;
  $('idealPos').textContent = JSON.stringify(result.topsis_summary.ideal_positive || [], null, 2);
  $('idealNeg').textContent = JSON.stringify(result.topsis_summary.ideal_negative || [], null, 2);
  const top = rows.slice(0, 10);
  $('topChart').innerHTML = top.map((row) => `<div class="bar-row"><span>Rank ${row.Rank}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(0,Math.min(100,Number(row.Vi)*100))}%"></div></div><strong>${fmt(row.Vi,4)}</strong></div>`).join('') || '<p class="muted">Kurang dari dua alternatif prediksi gagal; pemeringkatan TOPSIS tidak dihitung.</p>';
  const normalized = (result.topsis_summary.normalized_matrix || []).slice(0, 10);
  const weighted = (result.topsis_summary.weighted_matrix || []).slice(0, 10);
  $('matrixDetail').textContent = JSON.stringify({normalized_first_10:normalized, weighted_first_10:weighted, note:'Ditampilkan 10 baris pertama; ekspor Excel berisi hasil ranking.'}, null, 2);
  rankPage = 1; renderRankTable(rows);
}

function renderRankTable(rows) {
  const query = $('rankSearch').value.trim().toLowerCase();
  const filter = $('rankFilter').value;
  const view = $('rankView').value;
  let base = rows;
  if (view === 'top10') base = rows.slice(0, 10);
  if (view === 'top20') base = rows.slice(0, 20);
  if (view === 'bottom5') base = rows.slice(-5);
  const filtered = base.filter((row) => String(row.UDI).toLowerCase().includes(query) && (filter === 'all' || String(row['Machine failure']) === filter));
  $('rankCount').textContent = `${num(filtered.length)} baris`;
  const page = pageItems(filtered, rankPage);
  $('rankTable').innerHTML = page.items.map((row) => `<tr>
    <td>${formatRank(row.Rank)}</td><td>${esc(row.UDI)}</td><td>${esc(row.Type)}</td><td>${fmt(row[COLS.air],1)}</td><td>${fmt(row[COLS.process],1)}</td>
    <td>${fmt(row[COLS.rpm],0)}</td><td>${fmt(row[COLS.torque],1)}</td><td>${fmt(row[COLS.wear],0)}</td><td>${pct(row.Pfailure)}</td>
    <td>${fmt(row.D_plus,6)}</td><td>${fmt(row.D_minus,6)}</td><td><strong>${fmt(row.Vi,6)}</strong></td>
    <td>${row['Machine failure'] === undefined ? '—' : (Number(row['Machine failure']) === 1 ? 'Gagal' : 'Normal')}</td></tr>`).join('') || '<tr><td colspan="13" class="empty-cell">Belum ada alternatif yang dapat ditampilkan.</td></tr>';
  renderPagination('rankPagination', filtered.length, rankPage, (p) => { rankPage = p; renderRankTable(rows); });
}

function renderSameInput(result) {
  if (!result || !result.available) {
    $('sameInputRank').textContent = 'Belum tersedia';
    $('sameInputDiff').textContent = result?.message || 'Berkas validasi belum tersedia.';
    return;
  }
  $('sameInputRank').textContent = `${num(result.rank_same)}/${num(result.rank_total)}`;
  $('sameInputDiff').textContent = `Selisih Vi maksimum: ${Number(result.max_vi_difference).toExponential(3)}`;
}

function renderComparison(comparison) {
  if (!comparison || !comparison.available) {
    $('compareStats').innerHTML = '<div class="compare-stat"><span>Status</span><strong>Belum tersedia untuk batch ini</strong></div>';
    $('compareWarning').textContent = comparison?.message || 'Perbandingan manual hanya ditampilkan untuk batch test set penelitian.';
    $('compareTable').innerHTML = '<tr><td colspan="7" class="empty-cell">Perbandingan belum tersedia.</td></tr>';
    $('topOverlap').textContent = '—'; $('bottomOverlap').textContent = '—'; $('compareCount').textContent = '';
    $('comparePagination').innerHTML = '';
    return;
  }
  const stats = [
    ['Alternatif manual', num(comparison.manual_count)], ['Alternatif sistem', num(comparison.system_count)],
    ['UDI yang sama', num(comparison.common_udi)], ['Rank sama di irisan', `${num(comparison.same_absolute_rank)} (${fmt(comparison.rank_agreement_pct,2)}%)`],
    ['Hanya manual', num(comparison.manual_only)], ['Hanya sistem', num(comparison.system_only)],
    ['Jaccard himpunan', pct(comparison.jaccard_pct / 100)], ['Spearman', fmt(comparison.spearman,6)],
    ['Kendall τ', fmt(comparison.kendall,6)]
  ];
  $('compareStats').innerHTML = stats.map(([key,value]) => `<div class="compare-stat"><span>${esc(key)}</span><strong>${esc(value)}</strong></div>`).join('');
  $('compareWarning').textContent = comparison.warning;
  $('topOverlap').innerHTML = `<p>UDI yang sama pada Top 20: <strong>${num(comparison.top20_overlap)} dari 20</strong></p>`;
  $('bottomOverlap').innerHTML = `<p>UDI yang sama pada Bottom 5: <strong>${num(comparison.bottom5_overlap)} dari 5</strong></p>`;
  comparePage = 1; renderCompareTable(comparison.table || []);
}

function renderCompareTable(rows) {
  const query = $('compareSearch').value.trim().toLowerCase();
  const filter = $('compareFilter').value;
  const filtered = rows.filter((row) => {
    const status = row.Status_Kesesuaian || '';
    const matchText = String(row.UDI).toLowerCase().includes(query);
    const matchFilter = filter === 'all' || (filter === 'same' && status.includes('SESUAI')) ||
      (filter === 'diff' && status.includes('BERBEDA')) || (filter === 'manual' && status.includes('TIDAK ADA DI SISTEM')) ||
      (filter === 'system' && status.includes('HANYA ADA DI SISTEM'));
    return matchText && matchFilter;
  });
  $('compareCount').textContent = `${num(filtered.length)} UDI`;
  const page = pageItems(filtered, comparePage);
  $('compareTable').innerHTML = page.items.map((row) => {
    const cls = row.Status_Kesesuaian?.includes('SESUAI') ? 'same' : row.Status_Kesesuaian?.includes('BERBEDA') ? 'diff' : 'missing';
    const rankDelta = row.Rank_Manual == null || row.Rank_Sistem == null ? '—' : fmt(Math.abs(row.Rank_Manual - row.Rank_Sistem),0);
    return `<tr><td>${esc(row.UDI)}</td><td>${esc(row.Rank_Manual ?? '—')}</td><td>${esc(row.Rank_Sistem ?? '—')}</td>
      <td>${fmt(row.Vi_Manual,6)}</td><td>${fmt(row.Vi_Sistem,6)}</td><td>${rankDelta}</td>
      <td><span class="badge ${cls}">${esc(row.Status_Kesesuaian)}</span></td></tr>`;
  }).join('') || '<tr><td colspan="7" class="empty-cell">Tidak ada UDI pada filter ini.</td></tr>';
  renderPagination('comparePagination', filtered.length, comparePage, (p) => { comparePage = p; renderCompareTable(rows); });
}

function renderEvaluation(evaluation) {
  if (!evaluation) {
    $('evaluationContent').innerHTML = '<div class="empty-state">Label aktual Machine failure tidak tersedia. Metrik klasifikasi dan Precision@K/Recall@K tidak dihitung untuk batch ini.</div>';
    return;
  }
  const values = [
    ['True Positive (TP)', evaluation.tp], ['False Positive (FP)', evaluation.fp], ['False Negative (FN)', evaluation.fn], ['True Negative (TN)', evaluation.tn],
    ['Accuracy', pct(evaluation.accuracy)], ['Precision', pct(evaluation.precision)], ['Recall', pct(evaluation.recall)], ['F1-score', pct(evaluation.f1)]
  ];
  const atK = evaluation.at_k || [];
  $('evaluationContent').innerHTML = `
    <div class="evaluation-grid">${values.map(([key,value]) => `<div><span>${esc(key)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>
    <div class="table-wrap at-k-table"><table><thead><tr><th>K</th><th>Gagal aktual Top-K</th><th>Precision@K</th><th>Recall@K · seluruh data (n=${num(evaluation.actual_failures_test)})</th><th>Recall@K · kandidat (n=${num(evaluation.actual_failures_candidates ?? 0)})</th></tr></thead>
    <tbody>${atK.map((row) => `<tr><td>${num(row.K)}</td><td>${num(row.actual_failures_top_k)}</td><td>${pct(row.precision_at_k)}</td><td>${pct(row.recall_at_k_all_test)}</td><td>${pct(row.recall_at_k_candidates)}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Precision@K = kegagalan aktual di Top-K / K. Recall@K seluruh data menggunakan seluruh label gagal dalam batch. Recall@K kandidat menggunakan kegagalan aktual yang lolos penyaringan RF.</p>`;
}

function addManual() {
  if (manualRows.length >= 500) { showAlert('Input manual dibatasi maksimal 500 observasi per batch.', 'warning'); return; }
  const row = {
    UDI: $('mUdi').value.trim() || `MANUAL-${String(manualRows.length + 1).padStart(4,'0')}`,
    Type: $('mType').value,
    [COLS.air]: Number($('mAir').value), [COLS.process]: Number($('mProcess').value),
    [COLS.rpm]: Number($('mRpm').value), [COLS.torque]: Number($('mTorque').value), [COLS.wear]: Number($('mWear').value)
  };
  const numbers = [row[COLS.air], row[COLS.process], row[COLS.rpm], row[COLS.torque], row[COLS.wear]];
  if (numbers.some((value) => !Number.isFinite(value)) || !['L','M','H'].includes(row.Type)) {
    showAlert('Isi lima sensor dengan angka yang valid sebelum menambahkan baris.', 'warning'); return;
  }
  manualRows.push(row); renderManualBatch();
  ['mUdi','mAir','mProcess','mRpm','mTorque','mWear'].forEach((id) => { $(id).value = ''; });
}

function renderManualBatch() {
  $('manualBatch').classList.toggle('empty', manualRows.length === 0);
  $('manualBatch').innerHTML = manualRows.length ? manualRows.map((row,index) => `
    <div class="batch-row"><span>${index+1}. ${esc(row.UDI)} · Type ${esc(row.Type)} · Air ${fmt(row[COLS.air],1)} K · Wear ${fmt(row[COLS.wear],0)} min</span>
      <button type="button" data-index="${index}" aria-label="Hapus baris ${index+1}">Hapus</button></div>`).join('') : 'Belum ada observasi ditambahkan.';
  $('manualBatch').querySelectorAll('button').forEach((button) => button.addEventListener('click', () => {
    manualRows.splice(Number(button.dataset.index),1); renderManualBatch();
  }));
  $('analyzeManual').disabled = manualRows.length === 0;
}

$('refreshStatus').addEventListener('click', refreshStatus);
$('validateUpload').addEventListener('click', validateUpload);
$('analyzeUpload').addEventListener('click', runUpload);
$('analyzeDemo').addEventListener('click', runDemo);
$('analyzeManual').addEventListener('click', runManual);
$('addManual').addEventListener('click', addManual);
$('clearManual').addEventListener('click', () => { manualRows = []; renderManualBatch(); });
$('fileInput').addEventListener('change', () => { uploadValidated = false; $('analyzeUpload').disabled = true; $('uploadPreview').classList.add('hidden'); });
$('rfSearch').addEventListener('input', () => { rfPage = 1; if (current) renderRFTable(current.predictions); });
$('rfFilter').addEventListener('change', () => { rfPage = 1; if (current) renderRFTable(current.predictions); });
$('rankSearch').addEventListener('input', () => { rankPage = 1; if (current) renderRankTable(current.ranking); });
$('rankFilter').addEventListener('change', () => { rankPage = 1; if (current) renderRankTable(current.ranking); });
$('rankView').addEventListener('change', () => { rankPage = 1; if (current) renderRankTable(current.ranking); });
$('compareSearch').addEventListener('input', () => { comparePage = 1; if (current?.comparison?.available) renderCompareTable(current.comparison.table); });
$('compareFilter').addEventListener('change', () => { comparePage = 1; if (current?.comparison?.available) renderCompareTable(current.comparison.table); });

switchTabs();
setupSidebar();
refreshStatus();
