import { escapeHtml, exportToCsv, formatDate, formatNumber, formatRupiah, getDaysRemaining, getInitials } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import { renderStatisticsCard, renderStatusBadge } from '../components/UI.js';
import {
  getCampaigns,
  getCurrentUser,
  getMonthlyChartSeries,
  getPlatformStats,
  getTransactions,
} from '../data/store.js';
import { bindAdminLayout, renderAdminLayout } from '../layouts/AdminLayout.js';

function formatChartAmount(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return '0';
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)}rb`;
  }
  return String(num);
}

export async function renderAdminDashboardPage({ root }) {
  const managerId = getCurrentUser()?.id ?? null;
  const [stats, series, campaigns, allTransactions] = await Promise.all([
    getPlatformStats(managerId),
    getMonthlyChartSeries(managerId),
    getCampaigns({ sort: 'most_funded', managerId }),
    getTransactions(),
  ]);
  const recentTransactions = allTransactions.slice(0, 5);

  const pendingAmount = allTransactions
    .filter((t) => t.status === 'pending')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const maxAmount = Math.max(...series.map((s) => s.amount), 1);

  // Hitung titik grafik SVG halus (600x200)
  const chartW = 560;
  const chartH = 170;
  const padX = 24;
  const padY = 18;
  const points = series.map((item, idx) => {
    const x = padX + (idx / Math.max(1, series.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (item.amount / maxAmount) * (chartH - padY * 2);
    return { x: Math.round(x), y: Math.round(y), item };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartH - padY} L ${points[0].x} ${chartH - padY} Z`;

  const contentHtml = `
    <div class="space-y-6">
      <!-- Header Bar (Figma 16:6448) -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5">
            <h2 class="text-2xl sm:text-[28px] font-extrabold text-[#131B2E]">Dashboard Pengelola</h2>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E6F6EF] text-[#006947] text-xs font-bold">
              <span class="w-1.5 h-1.5 rounded-full bg-[#006947]"></span>
              Langsung
            </span>
          </div>
          <p class="mt-1 text-sm text-[#3D4946]">Ringkasan performa penggalangan dana, tren gotong royong, dan verifikasi donasi real-time.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button type="button" id="dash-export-csv" class="bk-btn bk-btn-outline bk-btn-sm">
            ${Icons.download('w-4 h-4')}
            <span>Ekspor Laporan (.CSV)</span>
          </button>
          <a href="#/admin/campaigns/create" class="bk-btn bk-btn-primary bk-btn-sm">
            ${Icons.plus('w-4 h-4')}
            <span>Buat Kampanye Baru</span>
          </a>
        </div>
      </div>

      <!-- 4 Kartu Statistik Utama -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        ${renderStatisticsCard({
          label: 'Total Donasi Berhasil',
          value: formatRupiah(stats.totalCollected),
          subtext: `${stats.successTransactions} transaksi terverifikasi`,
          icon: Icons.wallet('w-5 h-5'),
          accent: 'teal',
        })}
        ${renderStatisticsCard({
          label: 'Jumlah Donatur',
          value: `${formatNumber(stats.totalDonors)} Donatur`,
          subtext: 'Partisipan gotong royong',
          icon: Icons.users('w-5 h-5'),
          accent: 'info',
        })}
        ${renderStatisticsCard({
          label: 'Kampanye Aktif',
          value: `${stats.activeCampaigns} Kampanye`,
          subtext: `dari ${stats.totalCampaigns} total program`,
          icon: Icons.megaphone('w-5 h-5'),
          accent: 'success',
        })}
        ${renderStatisticsCard({
          label: 'Donasi Pending',
          value: formatRupiah(pendingAmount),
          subtext: `${stats.pendingTransactions} transaksi menunggu`,
          icon: Icons.clock('w-5 h-5'),
          accent: 'orange',
        })}
      </div>

      <!-- Tren Donasi Masuk + Transaksi Terbaru (Figma 16:6448) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section class="lg:col-span-7 bk-card p-6 flex flex-col justify-between">
          <div>
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-base sm:text-lg font-bold text-[#131B2E]">Tren Donasi Masuk</h3>
                  <span class="px-2 py-0.5 rounded bg-[#E0F3EC] text-[#00685B] text-[10px] font-bold">Akumulatif</span>
                </div>
                <p class="mt-1 text-2xl font-extrabold text-[#131B2E]">
                  ${formatRupiah(series[series.length - 1].amount)}
                  <span class="text-xs font-medium text-[#64748B] ml-1">Bulan Berjalan</span>
                </p>
              </div>
              <span class="px-3 py-1 rounded-full bg-[#F2F3FF] text-[#00685B] text-xs font-semibold">6 Bulan Terakhir</span>
            </div>

            <div class="w-full overflow-hidden">
              <svg viewBox="0 0 ${chartW} ${chartH + 26}" class="w-full h-52" role="img" aria-label="Grafik tren donasi masuk">
                <defs>
                  <linearGradient id="bkAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#00685B" stop-opacity="0.25"/>
                    <stop offset="100%" stop-color="#00685B" stop-opacity="0.02"/>
                  </linearGradient>
                </defs>
                <!-- Grid lines -->
                <line x1="${padX}" y1="${padY}" x2="${chartW - padX}" y2="${padY}" stroke="#E2E7FF" stroke-dasharray="4 4"/>
                <line x1="${padX}" y1="${Math.round(chartH / 2)}" x2="${chartW - padX}" y2="${Math.round(chartH / 2)}" stroke="#E2E7FF" stroke-dasharray="4 4"/>
                <line x1="${padX}" y1="${chartH - padY}" x2="${chartW - padX}" y2="${chartH - padY}" stroke="#E2E7FF"/>

                <path d="${areaPath}" fill="url(#bkAreaGrad)"/>
                <path d="${linePath}" fill="none" stroke="#00685B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

                ${points
                  .map(
                    (p) => `
                  <circle cx="${p.x}" cy="${p.y}" r="5" fill="#FFFFFF" stroke="#00685B" stroke-width="2.5"/>
                  <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" fill="#131B2E" font-size="10" font-weight="700">${formatChartAmount(p.item.amount)}</text>
                  <text x="${p.x}" y="${chartH + 14}" text-anchor="middle" fill="#64748B" font-size="11" font-weight="600">${escapeHtml(p.item.label)}</text>
                `
                  )
                  .join('')}
              </svg>
            </div>
          </div>

          <div class="mt-4 pt-3 border-t border-[#E2E7FF] flex items-center justify-between gap-2 text-xs text-[#3D4946]">
            <span>Puncak partisipasi gotong royong tercapai pada bulan berjalan.</span>
            <a href="#/admin/reports" class="font-bold text-[#00685B] hover:underline shrink-0">Lihat Laporan &rarr;</a>
          </div>
        </section>

        <section class="lg:col-span-5 bk-card p-6">
          <div class="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 class="text-base sm:text-lg font-bold text-[#131B2E]">Transaksi Terbaru</h3>
              <p class="text-xs text-[#64748B]">Aktivitas donasi waktu nyata</p>
            </div>
            <a href="#/admin/transactions" class="text-xs font-semibold text-[#00685B] hover:underline">Lihat Semua</a>
          </div>

          <div class="space-y-3.5">
            ${recentTransactions
              .map(
                (t) => `
              <a href="#/admin/transactions/${escapeHtml(t.id)}" class="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#F2F3FF] transition-colors">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="w-9 h-9 rounded-full bg-[#E0F3EC] text-[#00685B] font-bold text-xs flex items-center justify-center shrink-0">
                    ${escapeHtml(getInitials(t.is_anonymous ? 'Hamba Allah' : t.donor_name))}
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-bold text-[#131B2E] truncate">${t.is_anonymous ? 'Hamba Allah' : escapeHtml(t.donor_name)}</p>
                    <p class="text-[11px] text-[#64748B] truncate">${escapeHtml(t.campaign.title)} &bull; ${formatDate(t.created_at)}</p>
                  </div>
                </div>
                <div class="text-right shrink-0 space-y-1">
                  <p class="text-sm font-extrabold text-[#131B2E]">${formatRupiah(t.amount)}</p>
                  ${renderStatusBadge(t.status)}
                </div>
              </a>
            `
              )
              .join('')}
          </div>
        </section>
      </div>

      <!-- Kampanye Teratas (Figma Table) -->
      <section class="bk-card p-6">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-lg font-bold text-[#131B2E]">Kampanye Teratas</h3>
              <span id="dash-top-count-badge" class="px-2.5 py-0.5 rounded-full bg-[#F2F3FF] text-[#00685B] text-xs font-bold">${campaigns.length} Program</span>
            </div>
            <p class="text-xs text-[#64748B] mt-0.5">Pantau capaian target, donasi masuk, dan progres penyaluran program.</p>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <div class="relative w-full sm:w-64">
              <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#64748B]">
                ${Icons.search('w-4 h-4')}
              </span>
              <input
                type="search"
                id="dash-top-campaign-search"
                placeholder="Filter nama kampanye..."
                class="bk-input pl-9 pr-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <a href="#/admin/campaigns" class="text-xs sm:text-sm font-semibold text-[#00685B] hover:underline whitespace-nowrap">Kelola Semua Kampanye &rsaquo;</a>
          </div>
        </div>

        <div class="overflow-x-auto rounded-xl border border-[#E2E7FF]">
          <table class="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr class="bg-[#F2F3FF] border-b border-[#E2E7FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <th class="py-3 px-4">Judul &amp; Kategori</th>
                <th class="py-3 px-4">Target Dana</th>
                <th class="py-3 px-4">Terkumpul</th>
                <th class="py-3 px-4">Progres Capaian</th>
                <th class="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody id="dash-top-campaigns-tbody" class="divide-y divide-[#E2E7FF] text-sm"></tbody>
          </table>
        </div>
        <div id="dash-top-campaigns-footer" class="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]"></div>
      </section>
    </div>
  `;

  root.innerHTML = renderAdminLayout({
    activePath: '/admin/dashboard',
    title: 'Dashboard',
    breadcrumbs: [{ label: 'Pengelola', href: '#/admin/dashboard' }, { label: 'Dashboard' }],
    contentHtml,
  });
  bindAdminLayout(root);

  let topSearch = '';
  let topPage = 1;
  const topPerPage = 5;

  function renderTopCampaignsTable() {
    const tbody = root.querySelector('#dash-top-campaigns-tbody');
    const footer = root.querySelector('#dash-top-campaigns-footer');
    const badge = root.querySelector('#dash-top-count-badge');
    if (!tbody) return;

    const q = topSearch.trim().toLowerCase();
    const filtered = q
      ? campaigns.filter((c) => {
          const code = (c.code || `CMP-${String(c.id).padStart(4, '0')}`).toLowerCase();
          return (
            c.title.toLowerCase().includes(q) ||
            (c.category?.name || '').toLowerCase().includes(q) ||
            code.includes(q)
          );
        })
      : campaigns;

    const totalPages = Math.max(1, Math.ceil(filtered.length / topPerPage));
    if (topPage > totalPages) topPage = totalPages;
    const startIdx = (topPage - 1) * topPerPage;
    const visible = filtered.slice(startIdx, startIdx + topPerPage);

    if (badge) badge.textContent = `${filtered.length} Program`;

    if (visible.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="py-8 px-4 text-center text-sm text-[#64748B]">
            Tidak ada kampanye yang cocok dengan pencarian "<strong>${escapeHtml(topSearch)}</strong>".
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = visible
        .map((c) => {
          const pct = c.target_amount > 0 ? Math.min(100, Math.round((c.total_collected / c.target_amount) * 100)) : 0;
          const daysLeft = getDaysRemaining(c.deadline);
          const code = c.code || `CMP-${String(c.id).padStart(4, '0')}`;
          return `
            <tr class="hover:bg-[#FAF8FF]">
              <td class="py-3.5 px-4">
                <div class="flex items-center gap-3 min-w-[230px]">
                  <img src="${escapeHtml(c.image_url)}" alt="${escapeHtml(c.title)}" class="w-11 h-10 rounded-lg object-cover shrink-0 bg-[#EAEDFF]" />
                  <div class="min-w-0">
                    <a href="#/admin/campaigns/${c.id}/edit" class="font-bold text-[#131B2E] hover:text-[#00685B] line-clamp-1">${escapeHtml(c.title)}</a>
                    <div class="flex items-center gap-2 mt-0.5">
                      <span class="px-2 py-0.5 rounded bg-[#E0F3EC] text-[#00685B] text-[10px] font-bold">${escapeHtml(c.category?.name || '-')}</span>
                      <span class="text-[11px] text-[#64748B]">ID: ${escapeHtml(code)}</span>
                    </div>
                  </div>
                </div>
              </td>
              <td class="py-3.5 px-4 font-medium text-[#3D4946] whitespace-nowrap">${formatRupiah(c.target_amount)}</td>
              <td class="py-3.5 px-4 font-bold text-[#00685B] whitespace-nowrap">${formatRupiah(c.total_collected)}</td>
              <td class="py-3.5 px-4 min-w-[160px]">
                <div class="flex items-center justify-between text-xs mb-1">
                  <span class="font-bold text-[#00685B]">${pct}%</span>
                  <span class="text-[11px] text-[#64748B]">${formatNumber(c.donors_count)} donatur &bull; ${daysLeft} hari</span>
                </div>
                <div class="w-full h-2 bg-[#E2E7FF] rounded-full overflow-hidden">
                  <div class="h-full bg-[#00685B] rounded-full" style="width: ${pct}%"></div>
                </div>
              </td>
              <td class="py-3.5 px-4 text-right">${renderStatusBadge(c.status)}</td>
            </tr>
          `;
        })
        .join('');
    }

    if (footer) {
      footer.innerHTML = `
        <span>Menampilkan ${filtered.length === 0 ? 0 : startIdx + 1}&ndash;${Math.min(startIdx + topPerPage, filtered.length)} dari ${filtered.length} kampanye</span>
        ${totalPages > 1 ? `
          <div class="flex items-center gap-1.5">
            <button type="button" data-dash-page="${topPage - 1}" ${topPage <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-[#E2E7FF] bg-white text-[#131B2E] font-semibold disabled:opacity-40 cursor-pointer">Prev</button>
            <span class="px-2 font-semibold text-[#131B2E]">${topPage} / ${totalPages}</span>
            <button type="button" data-dash-page="${topPage + 1}" ${topPage >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-[#E2E7FF] bg-white text-[#131B2E] font-semibold disabled:opacity-40 cursor-pointer">Next</button>
          </div>
        ` : ''}
      `;
      footer.querySelectorAll('[data-dash-page]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = Number(btn.getAttribute('data-dash-page'));
          if (next >= 1 && next <= totalPages) {
            topPage = next;
            renderTopCampaignsTable();
          }
        });
      });
    }
  }

  renderTopCampaignsTable();

  root.querySelector('#dash-top-campaign-search')?.addEventListener('input', (e) => {
    topSearch = e.target.value;
    topPage = 1;
    renderTopCampaignsTable();
  });

  root.querySelector('#dash-export-csv')?.addEventListener('click', () => {
    const headers = ['Kode Transaksi', 'Tanggal', 'Donatur', 'Kampanye', 'Metode', 'Nominal (Rp)', 'Status'];
    const rows = allTransactions.map((t) => [
      t.id,
      formatDate(t.created_at, true),
      t.donor_name,
      t.campaign.title,
      t.payment_method,
      t.amount,
      t.status,
    ]);
    exportToCsv(`ringkasan-donasi-berbagikita-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    showToast({ title: 'Ekspor CSV Berhasil', message: `${allTransactions.length} transaksi diunduh.`, type: 'success' });
  });
}