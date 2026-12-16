import { escapeHtml, exportToCsv, formatDate, formatNumber, formatRupiah } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import { renderStatusBadge, renderTable } from '../components/UI.js';
import { getCampaigns, getCurrentUser, getTransactions } from '../data/store.js';
import { bindAdminLayout, renderAdminLayout } from '../layouts/AdminLayout.js';

function toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function renderAdminReportsPage({ root }) {
  const state = {
    period: 'all', // 'all' | '30d' | '7d' | 'custom'
    campaignId: 'all',
    status: 'all',
    dateFrom: '',
    dateTo: '',
  };

  async function getFilteredData() {
    const managerId = getCurrentUser()?.id ?? null;
    const allCampaigns = await getCampaigns({ managerId });
    const scopedCampaigns =
      state.campaignId === 'all'
        ? allCampaigns
        : allCampaigns.filter((c) => String(c.id) === String(state.campaignId));

    // Tentukan rentang tanggal efektif sesuai filter periode
    let effectiveFrom = state.dateFrom;
    let effectiveTo = state.dateTo;
    const now = new Date();

    if (state.period === '7d') {
      const d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      effectiveFrom = toLocalDateStr(d);
      effectiveTo = toLocalDateStr(now);
    } else if (state.period === '30d') {
      const d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      effectiveFrom = toLocalDateStr(d);
      effectiveTo = toLocalDateStr(now);
    }

    const filteredTrx = await getTransactions({
      campaignId: state.campaignId,
      status: state.status,
      dateFrom: effectiveFrom,
      dateTo: effectiveTo,
    });

    // Untuk ringkasan status tetap hitung seluruh status di dalam rentang tanggal & kampanye terpilih
    const periodTrxAllStatus = await getTransactions({
      campaignId: state.campaignId,
      status: 'all',
      dateFrom: effectiveFrom,
      dateTo: effectiveTo,
    });

    return {
      allCampaigns,
      scopedCampaigns,
      filteredTrx,
      periodTrxAllStatus,
      effectiveFrom,
      effectiveTo,
    };
  }

  function buildChartBuckets(trxs, period) {
    // BR-08: grafik laporan hanya menghitung donasi berstatus success.
    const source = trxs.filter((t) => t.status === 'success');

    if (source.length === 0) {
      return [];
    }

    if (period === '7d') {
      // Bucket harian untuk 7 hari terakhir (dari transaksi terurut kronologis)
      const map = new Map();
      [...source]
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .forEach((t) => {
          const d = new Date(t.created_at);
          const key = toLocalDateStr(d);
          const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
          if (!map.has(key)) map.set(key, { key, label, amount: 0, count: 0 });
          const cur = map.get(key);
          cur.amount += t.status === 'success' ? Number(t.amount || 0) : 0;
          cur.count += 1;
        });
      return Array.from(map.values());
    }

    // Bucket bulanan secara dinamis dari data transaksi terfilter
    const map = new Map();
    [...source]
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .forEach((t) => {
        const d = new Date(t.created_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
        if (!map.has(key)) map.set(key, { key, label, amount: 0, count: 0 });
        const cur = map.get(key);
        cur.amount += t.status === 'success' ? Number(t.amount || 0) : 0;
        cur.count += 1;
      });
    return Array.from(map.values());
  }

  async function draw() {
    const {
      allCampaigns,
      scopedCampaigns,
      filteredTrx,
      periodTrxAllStatus,
      effectiveFrom,
      effectiveTo,
    } = await getFilteredData();

    const successTrx = filteredTrx.filter((t) => t.status === 'success');
    const pendingTrx = periodTrxAllStatus.filter((t) => t.status === 'pending');
    const failedTrx = periodTrxAllStatus.filter((t) => t.status === 'failed');
    const expiredTrx = periodTrxAllStatus.filter((t) => t.status === 'expired');

    const totalPeriodVerified = successTrx.reduce((sum, t) => sum + Number(t.amount || 0), 0);
    // BR-08: total nominal laporan hanya menghitung donasi sukses.
    const totalFilteredAmount = totalPeriodVerified;
    const avgDonation = successTrx.length > 0 ? Math.round(totalPeriodVerified / successTrx.length) : 0;

    // Sinkronisasi total donatur kampanye vs donatur periode terfilter
    const syncedCampaignDonors = scopedCampaigns.reduce((sum, c) => sum + Number(c.donors_count || 0), 0);
    const totalTargetScoped = scopedCampaigns.reduce((sum, c) => sum + Number(c.target_amount || 0), 0);
    const totalCollectedScoped = scopedCampaigns.reduce((sum, c) => sum + Number(c.total_collected || 0), 0);
    const targetAchievementPct = totalTargetScoped > 0 ? Math.min(100, Math.round((totalCollectedScoped / totalTargetScoped) * 100)) : 0;

    const chartBuckets = buildChartBuckets(filteredTrx, state.period);
    const maxSeries = Math.max(...chartBuckets.map((s) => s.amount), 1);

    const periodLabelMap = {
      all: 'Semua Periode',
      '30d': '30 Hari Terakhir',
      '7d': '7 Hari Terakhir',
      custom: effectiveFrom || effectiveTo ? `${effectiveFrom || '...'} s/d ${effectiveTo || '...'}` : 'Rentang Kustom',
    };

    const statusTotal = Math.max(1, periodTrxAllStatus.length);
    const pctOf = (n) => Math.round((n / statusTotal) * 100);

    const trxColumns = [
      {
        label: 'Kode Transaksi',
        render: (t) => `<span class="font-mono text-xs font-bold text-[#131B2E]">${escapeHtml(t.id)}</span>`,
      },
      {
        label: 'Tanggal',
        className: 'whitespace-nowrap text-xs text-[#64748B]',
        render: (t) => formatDate(t.created_at, true),
      },
      {
        label: 'Donatur',
        className: 'font-semibold text-[#131B2E]',
        render: (t) => escapeHtml(t.is_anonymous ? `${t.donor_name} (Anonim)` : t.donor_name),
      },
      {
        label: 'Kampanye',
        render: (t) => `<span class="line-clamp-1 max-w-[230px] font-medium text-[#131B2E]">${escapeHtml(t.campaign.title)}</span>`,
      },
      {
        label: 'Metode',
        className: 'whitespace-nowrap text-xs text-[#3D4946]',
        render: (t) => escapeHtml(t.payment_method),
      },
      {
        label: 'Nominal',
        className: 'whitespace-nowrap font-bold text-[#00685B]',
        render: (t) => formatRupiah(t.amount),
      },
      {
        label: 'Status',
        render: (t) => renderStatusBadge(t.status),
      },
    ];

    const hasActiveFilter =
      state.period !== 'all' || state.campaignId !== 'all' || state.status !== 'all' || state.dateFrom !== '' || state.dateTo !== '';

    const contentHtml = `
      <div class="space-y-6">
        <!-- Header Bar & Aksi Ekspor/Cetak (Figma 16:9186) -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-2xl sm:text-[28px] font-extrabold text-[#131B2E]">Laporan Donasi &amp; Transparansi</h2>
              <span class="px-2.5 py-0.5 rounded-full bg-[#E0F3EC] text-[#00685B] text-xs font-bold">${escapeHtml(periodLabelMap[state.period])}</span>
            </div>
            <p class="text-sm text-[#3D4946] mt-0.5">Rekapitulasi donasi terverifikasi, jumlah donatur per kampanye, dan mutasi transaksi real-time.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" id="report-print-btn" class="bk-btn bk-btn-outline bk-btn-sm cursor-pointer">
              ${Icons.printer('w-4 h-4')}
              <span>Cetak Laporan</span>
            </button>
            <button type="button" id="report-export-csv" class="bk-btn bk-btn-primary bk-btn-sm cursor-pointer">
              ${Icons.download('w-4 h-4')}
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        <!-- Toolbar Filter Periode, Kampanye, Status & Tanggal (Figma 16:9186) -->
        <section class="bk-card p-5 no-print">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
            <div class="lg:col-span-2">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5" for="report-period">Periode</label>
              <select id="report-period" class="bk-input text-xs sm:text-sm">
                <option value="all" ${state.period === 'all' ? 'selected' : ''}>Semua Periode</option>
                <option value="30d" ${state.period === '30d' ? 'selected' : ''}>30 Hari Terakhir</option>
                <option value="7d" ${state.period === '7d' ? 'selected' : ''}>7 Hari Terakhir</option>
                <option value="custom" ${state.period === 'custom' ? 'selected' : ''}>Rentang Kustom</option>
              </select>
            </div>

            <div class="lg:col-span-3">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5" for="report-campaign">Filter Kampanye</label>
              <select id="report-campaign" class="bk-input text-xs sm:text-sm">
                <option value="all" ${state.campaignId === 'all' ? 'selected' : ''}>Semua Kampanye (${allCampaigns.length})</option>
                ${allCampaigns
                  .map(
                    (c) =>
                      `<option value="${c.id}" ${String(state.campaignId) === String(c.id) ? 'selected' : ''}>${escapeHtml(c.title)} (${c.donors_count} donatur)</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="lg:col-span-2">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5" for="report-status">Status Transaksi</label>
              <select id="report-status" class="bk-input text-xs sm:text-sm">
                <option value="all" ${state.status === 'all' ? 'selected' : ''}>Semua Status</option>
                <option value="success" ${state.status === 'success' ? 'selected' : ''}>Berhasil</option>
                <option value="pending" ${state.status === 'pending' ? 'selected' : ''}>Menunggu</option>
                <option value="failed" ${state.status === 'failed' ? 'selected' : ''}>Gagal</option>
                <option value="expired" ${state.status === 'expired' ? 'selected' : ''}>Kedaluwarsa</option>
              </select>
            </div>

            <div class="lg:col-span-2">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5" for="report-date-from">Dari Tanggal</label>
              <input type="date" id="report-date-from" value="${escapeHtml(effectiveFrom)}" class="bk-input text-xs" />
            </div>

            <div class="lg:col-span-2">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5" for="report-date-to">Sampai Tanggal</label>
              <input type="date" id="report-date-to" value="${escapeHtml(effectiveTo)}" class="bk-input text-xs" />
            </div>

            <div class="lg:col-span-1">
              <button type="button" id="report-reset-btn" ${hasActiveFilter ? '' : 'disabled'} class="bk-btn bk-btn-outline bk-btn-sm w-full disabled:opacity-45 cursor-pointer">
                Reset
              </button>
            </div>
          </div>
        </section>

        <!-- 4 KPI Laporan Dinamis (Figma 16:9186) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" id="report-kpi-grid">
          <div class="bk-card p-5">
            <span class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Donasi Terverifikasi (Filter)</span>
            <p id="report-kpi-verified" class="mt-2 text-2xl font-extrabold text-[#00685B]">${formatRupiah(totalPeriodVerified)}</p>
            <p class="mt-1 text-xs text-[#006947] font-medium">${formatNumber(successTrx.length)} transaksi sukses pada filter aktif</p>
          </div>

          <div class="bk-card p-5">
            <span class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Donatur Sesuai Filter</span>
            <p id="report-kpi-donors" class="mt-2 text-2xl font-extrabold text-[#131B2E]">${formatNumber(successTrx.length)}</p>
            <p class="mt-1 text-xs text-[#64748B]">Total donatur kampanye tersinkron: <strong class="text-[#131B2E]">${formatNumber(syncedCampaignDonors)}</strong></p>
          </div>

          <div class="bk-card p-5">
            <span class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Rata-Rata Donasi</span>
            <p id="report-kpi-avg" class="mt-2 text-2xl font-extrabold text-[#131B2E]">${formatRupiah(avgDonation)}</p>
            <p class="mt-1 text-xs text-[#64748B]">Total nominal filter: ${formatRupiah(totalFilteredAmount)}</p>
          </div>

          <div class="bk-card p-5">
            <span class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Capaian Target Kampanye</span>
            <p id="report-kpi-target" class="mt-2 text-2xl font-extrabold text-[#B45309]">${targetAchievementPct}%</p>
            <p class="mt-1 text-xs text-[#64748B]">${formatRupiah(totalCollectedScoped)} / ${formatRupiah(totalTargetScoped)}</p>
          </div>
        </div>

        <!-- Visualisasi Grafik & Ringkasan Status -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section class="lg:col-span-8 bk-card p-6">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <h3 class="text-base sm:text-lg font-bold text-[#131B2E]">Grafik Donasi (${escapeHtml(periodLabelMap[state.period])})</h3>
                <p class="text-xs text-[#64748B]">Distribusi nominal donasi berhasil berdasarkan periode &amp; kampanye yang dipilih</p>
              </div>
              <span class="text-xs font-bold text-[#00685B] bg-[#E0F3EC] px-2.5 py-1 rounded-full">${chartBuckets.length} Titik Data</span>
            </div>

            ${chartBuckets.length === 0 ? `
              <div class="h-52 rounded-xl bg-[#FAF8FF] border border-dashed border-[#BCC9C5] flex items-center justify-center text-sm text-[#64748B] text-center px-4">
                Belum ada transaksi donasi berhasil pada rentang filter ini.
              </div>
            ` : `
              <div class="grid gap-3 items-end h-56 pt-6" style="grid-template-columns: repeat(${chartBuckets.length}, minmax(0, 1fr));">
                ${chartBuckets
                  .map((item) => {
                    const heightPct = Math.max(12, Math.round((item.amount / maxSeries) * 100));
                    return `
                      <div class="flex flex-col items-center gap-2 h-full justify-end min-w-0">
                        <span class="text-[11px] font-bold text-[#131B2E] text-center truncate w-full">${formatRupiah(item.amount).replace('Rp', '').trim()}</span>
                        <div class="w-full max-w-[54px] bg-[#E0F3EC] rounded-t-xl flex items-end h-36 overflow-hidden">
                          <div class="w-full bg-gradient-to-t from-[#00685B] to-[#00855B] rounded-t-xl transition-all duration-300" style="height: ${heightPct}%;"></div>
                        </div>
                        <span class="text-[11px] font-semibold text-[#64748B] text-center truncate w-full">${escapeHtml(item.label)} (${item.count})</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `}
          </section>

          <!-- Distribusi Status Transaksi -->
          <section class="lg:col-span-4 bk-card p-6 space-y-4">
            <div>
              <h3 class="text-base sm:text-lg font-bold text-[#131B2E]">Distribusi Status</h3>
              <p class="text-xs text-[#64748B]">Dari ${formatNumber(periodTrxAllStatus.length)} transaksi pada periode terpilih</p>
            </div>

            <div class="space-y-3 text-xs">
              <div>
                <div class="flex justify-between font-semibold mb-1">
                  <span class="text-[#006947]">Berhasil</span>
                  <span class="text-[#131B2E]">${successTrx.length} (${pctOf(successTrx.length)}%)</span>
                </div>
                <div class="w-full h-2 rounded-full bg-[#EAEDFF] overflow-hidden">
                  <div class="h-full bg-[#006947] rounded-full" style="width: ${pctOf(successTrx.length)}%"></div>
                </div>
              </div>

              <div>
                <div class="flex justify-between font-semibold mb-1">
                  <span class="text-[#B45309]">Menunggu Pembayaran</span>
                  <span class="text-[#131B2E]">${pendingTrx.length} (${pctOf(pendingTrx.length)}%)</span>
                </div>
                <div class="w-full h-2 rounded-full bg-[#EAEDFF] overflow-hidden">
                  <div class="h-full bg-[#FEA619] rounded-full" style="width: ${pctOf(pendingTrx.length)}%"></div>
                </div>
              </div>

              <div>
                <div class="flex justify-between font-semibold mb-1">
                  <span class="text-[#BA1A1A]">Gagal</span>
                  <span class="text-[#131B2E]">${failedTrx.length} (${pctOf(failedTrx.length)}%)</span>
                </div>
                <div class="w-full h-2 rounded-full bg-[#EAEDFF] overflow-hidden">
                  <div class="h-full bg-[#BA1A1A] rounded-full" style="width: ${pctOf(failedTrx.length)}%"></div>
                </div>
              </div>

              <div>
                <div class="flex justify-between font-semibold mb-1">
                  <span class="text-[#64748B]">Kedaluwarsa</span>
                  <span class="text-[#131B2E]">${expiredTrx.length} (${pctOf(expiredTrx.length)}%)</span>
                </div>
                <div class="w-full h-2 rounded-full bg-[#EAEDFF] overflow-hidden">
                  <div class="h-full bg-[#64748B] rounded-full" style="width: ${pctOf(expiredTrx.length)}%"></div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Ringkasan Kinerja per Kampanye (Sinkronisasi Donatur) -->
        <section class="bk-card p-6">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 class="text-base sm:text-lg font-bold text-[#131B2E]">Ringkasan Kinerja &amp; Sinkronisasi Donatur Kampanye</h3>
              <p class="text-xs text-[#64748B]">Menampilkan jumlah donatur terverifikasi per kampanye sesuai filter periode dan total keseluruhan program.</p>
            </div>
            <span class="text-xs font-semibold text-[#3D4946]">${scopedCampaigns.length} Program Ditampilkan</span>
          </div>

          <div class="overflow-x-auto rounded-xl border border-[#E2E7FF]">
            <table class="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr class="bg-[#F2F3FF] border-b border-[#E2E7FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th class="py-3 px-4">Program Kampanye</th>
                  <th class="py-3 px-4">Kategori</th>
                  <th class="py-3 px-4">Donatur (Filter Periode)</th>
                  <th class="py-3 px-4">Donasi Terkumpul (Filter)</th>
                  <th class="py-3 px-4">Total Akumulasi / Target</th>
                  <th class="py-3 px-4">Capaian</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E2E7FF] text-sm">
                ${scopedCampaigns
                  .map((c) => {
                    const campSuccessInPeriod = successTrx.filter((t) => Number(t.campaign_id) === Number(c.id));
                    const periodSum = campSuccessInPeriod.reduce((s, t) => s + Number(t.amount || 0), 0);
                    const pct = c.target_amount > 0 ? Math.min(100, Math.round((c.total_collected / c.target_amount) * 100)) : 0;
                    return `
                      <tr class="hover:bg-[#FAF8FF]">
                        <td class="py-3.5 px-4">
                          <a href="#/campaigns/${c.id}" class="font-bold text-[#131B2E] hover:text-[#00685B] line-clamp-1">${escapeHtml(c.title)}</a>
                          <p class="text-[11px] text-[#64748B]">${escapeHtml(c.code || `CMP-${String(c.id).padStart(4, '0')}`)} &bull; Total ${formatNumber(c.donors_count)} donatur terdaftar</p>
                        </td>
                        <td class="py-3.5 px-4">
                          <span class="px-2.5 py-0.5 rounded-full bg-[#E0F3EC] text-[#00685B] text-xs font-semibold whitespace-nowrap">${escapeHtml(c.category?.name || '-')}</span>
                        </td>
                        <td class="py-3.5 px-4 font-bold text-[#131B2E] whitespace-nowrap">${formatNumber(campSuccessInPeriod.length)} donatur</td>
                        <td class="py-3.5 px-4 font-bold text-[#00685B] whitespace-nowrap">${formatRupiah(periodSum)}</td>
                        <td class="py-3.5 px-4 whitespace-nowrap text-xs text-[#3D4946]">
                          <strong class="text-[#131B2E]">${formatRupiah(c.total_collected)}</strong> / ${formatRupiah(c.target_amount)}
                        </td>
                        <td class="py-3.5 px-4 font-bold text-[#006947] whitespace-nowrap">${pct}%</td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Tabel Laporan Transaksi Terfilter -->
        <section>
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-base sm:text-lg font-bold text-[#131B2E]">Tabel Rincian Transaksi (${filteredTrx.length} Baris)</h3>
            <span class="text-xs text-[#64748B]">Diperbarui sesuai filter periode, kampanye &amp; status</span>
          </div>
          ${renderTable({
            columns: trxColumns,
            rows: filteredTrx,
            emptyTitle: 'Belum Ada Data Transaksi Pada Filter Ini',
            emptyDescription: 'Silakan pilih rentang tanggal, status, atau kampanye lain.',
          })}
        </section>
      </div>
    `;

    root.innerHTML = renderAdminLayout({
      activePath: '/admin/reports',
      title: 'Laporan',
      breadcrumbs: [
        { label: 'Pengelola', href: '#/admin/dashboard' },
        { label: 'Laporan' },
      ],
      contentHtml,
    });
    bindAdminLayout(root);

    root.querySelector('#report-period')?.addEventListener('change', (e) => {
      state.period = e.target.value;
      if (state.period !== 'custom') {
        state.dateFrom = '';
        state.dateTo = '';
      }
      draw();
    });

    root.querySelector('#report-campaign')?.addEventListener('change', (e) => {
      state.campaignId = e.target.value;
      draw();
    });

    root.querySelector('#report-status')?.addEventListener('change', (e) => {
      state.status = e.target.value;
      draw();
    });

    root.querySelector('#report-date-from')?.addEventListener('change', (e) => {
      state.dateFrom = e.target.value;
      state.period = 'custom';
      draw();
    });

    root.querySelector('#report-date-to')?.addEventListener('change', (e) => {
      state.dateTo = e.target.value;
      state.period = 'custom';
      draw();
    });

    root.querySelector('#report-reset-btn')?.addEventListener('click', () => {
      state.period = 'all';
      state.campaignId = 'all';
      state.status = 'all';
      state.dateFrom = '';
      state.dateTo = '';
      draw();
    });

    root.querySelector('#report-print-btn')?.addEventListener('click', () => {
      window.print();
    });

    root.querySelector('#report-export-csv')?.addEventListener('click', () => {
      const headers = ['Kode Transaksi', 'Tanggal', 'Donatur', 'Kampanye', 'Metode Pembayaran', 'Nominal (Rp)', 'Status'];
      const rows = filteredTrx.map((t) => [
        t.id,
        formatDate(t.created_at, true),
        t.donor_name,
        t.campaign.title,
        t.payment_method,
        t.amount,
        t.status,
      ]);
      exportToCsv(`laporan-donasi-berbagikita-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
      showToast({
        title: 'Laporan CSV Diekspor',
        message: `${filteredTrx.length} baris transaksi berhasil diunduh.`,
        type: 'success',
      });
    });
  }

  await draw();
}