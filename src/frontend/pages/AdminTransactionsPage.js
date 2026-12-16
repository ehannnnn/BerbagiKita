import { copyText, escapeHtml, exportToCsv, formatDate, formatNumber, formatRupiah, getInitials } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import { renderSearchBar, renderStatusBadge, renderTable } from '../components/UI.js';
import {
  getCampaigns,
  getCurrentUser,
  getTransactionById,
  getTransactions,
} from '../data/store.js';
import { bindAdminLayout, renderAdminLayout } from '../layouts/AdminLayout.js';

export async function renderAdminTransactionsPage({ root }) {
  const state = {
    search: '',
    status: 'all',
    method: 'all',
    campaignId: 'all',
    dateFrom: '',
    dateTo: '',
    selectedId: null,
  };

  function renderDrawerHtml(trx) {
    if (!trx) return '';
    const dotClass = (st) => {
      if (st === 'success') return 'bg-[#006947]';
      if (st === 'pending') return 'bg-[#B45309]';
      if (st === 'expired') return 'bg-[#64748B]';
      return 'bg-[#BA1A1A]';
    };

    return `
      <div id="trx-drawer-backdrop" class="fixed inset-0 z-50 bg-[#131B2E]/45 backdrop-blur-[1px] flex justify-end">
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Detail Transaksi"
          class="w-full max-w-[460px] bg-white h-full shadow-2xl border-l border-[#E2E7FF] flex flex-col overflow-hidden"
        >
          <!-- Drawer Header -->
          <div class="px-6 py-4 border-b border-[#E2E7FF] flex items-center justify-between gap-3 bg-[#FAF8FF]">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#00685B]">Rincian Transaksi Pengelola</p>
              <h3 class="text-base font-extrabold text-[#131B2E]">${escapeHtml(trx.id)}</h3>
            </div>
            <div class="flex items-center gap-2">
              ${renderStatusBadge(trx.status)}
              <button type="button" id="close-trx-drawer" class="w-8 h-8 rounded-lg bg-white border border-[#E2E7FF] text-[#3D4946] hover:text-[#131B2E] flex items-center justify-center cursor-pointer" aria-label="Tutup Panel">
                ${Icons.close('w-4 h-4')}
              </button>
            </div>
          </div>

          <!-- Drawer Body -->
          <div class="flex-1 overflow-y-auto p-6 space-y-5">
            <!-- Nominal Breakdown -->
            <div class="rounded-2xl bg-[#F2F3FF] border border-[#E2E7FF] p-4 space-y-2.5">
              <div class="flex items-center justify-between text-xs text-[#3D4946]">
                <span>Subtotal Donasi</span>
                <span class="font-semibold text-[#131B2E]">${formatRupiah(trx.amount)}</span>
              </div>
              <div class="flex items-center justify-between text-xs text-[#3D4946]">
                <span>Potongan Platform</span>
                <span class="font-semibold text-[#006947]">100% Bebas Potongan &bull; Rp0</span>
              </div>
              <div class="pt-2 border-t border-dashed border-[#BCC9C5]/70 flex items-center justify-between">
                <span class="text-xs font-bold text-[#131B2E]">Total Transaksi Dibayar</span>
                <span class="text-lg font-extrabold text-[#00685B]">${formatRupiah(trx.amount)}</span>
              </div>
            </div>

            <!-- Info Donatur -->
            <div class="rounded-xl border border-[#E2E7FF] p-4 space-y-2">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Identitas Donatur</p>
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-full bg-[#E0F3EC] text-[#00685B] font-bold text-xs flex items-center justify-center shrink-0">
                  ${escapeHtml(getInitials(trx.is_anonymous ? 'Hamba Allah' : trx.donor_name))}
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-bold text-[#131B2E] truncate">${escapeHtml(trx.donor_name)}</p>
                  <p class="text-xs text-[#64748B] truncate">${trx.is_anonymous ? 'Donasi anonim' : 'Donatur terdaftar'}</p>
                </div>
              </div>
              <p class="text-[11px] font-medium text-[#00685B]">
                ${trx.is_anonymous ? 'Ditampilkan sebagai Hamba Allah (Anonim) di halaman publik' : 'Nama donatur ditampilkan secara publik'}
              </p>
              ${trx.message ? `
                <div class="mt-2 p-3 rounded-lg bg-[#FAF8FF] border border-[#E2E7FF] text-xs text-[#3D4946] italic">
                  "${escapeHtml(trx.message)}"
                </div>
              ` : ''}
            </div>

            <!-- Kampanye & Metode -->
            <div class="rounded-xl border border-[#E2E7FF] p-4 space-y-3">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Program &amp; Kanal Pembayaran</p>
              <div class="flex items-center gap-3">
                <img src="${escapeHtml(trx.campaign.image_url)}" alt="${escapeHtml(trx.campaign.title)}" class="w-14 h-11 rounded-lg object-cover shrink-0 bg-[#EAEDFF]" />
                <div class="min-w-0">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[#00685B]">${escapeHtml(trx.campaign.category?.name || 'Sosial')}</span>
                  <p class="text-xs font-bold text-[#131B2E] line-clamp-2">${escapeHtml(trx.campaign.title)}</p>
                </div>
              </div>
              <div class="pt-2 border-t border-[#E2E7FF] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span class="text-[#64748B]">Metode Pembayaran</span>
                  <p class="font-bold text-[#131B2E] mt-0.5">${escapeHtml(trx.payment_method)}</p>
                  <p class="text-[11px] text-[#64748B] font-mono">${escapeHtml(trx.payment_account || '-')}</p>
                </div>
                <div>
                  <span class="text-[#64748B]">Waktu Transaksi</span>
                  <p class="font-semibold text-[#131B2E] mt-0.5">${formatDate(trx.created_at, true)}</p>
                  ${trx.paid_at ? `<p class="text-[11px] text-[#006947] font-semibold">Lunas: ${formatDate(trx.paid_at, true)}</p>` : ''}
                </div>
              </div>
            </div>

            <!-- Linimasa Transaksi -->
            <div class="rounded-xl border border-[#E2E7FF] p-4">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-3">Linimasa Status Transaksi</p>
              <ol class="space-y-3">
                ${(trx.history || [])
                  .map(
                    (h) => `
                  <li class="flex items-start gap-2.5">
                    <span class="w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${dotClass(h.status)}"></span>
                    <div>
                      <p class="text-xs font-semibold text-[#131B2E]">${escapeHtml(h.label)}</p>
                      <p class="text-[11px] text-[#64748B]">${formatDate(h.time, true)}</p>
                    </div>
                  </li>
                `
                  )
                  .join('')}
              </ol>
            </div>

            <!-- Catatan Pemantauan -->
            <div class="rounded-xl bg-[#FAF8FF] border border-[#E2E7FF] p-4 space-y-1.5">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Pemantauan Transaksi</p>
              <p class="text-xs text-[#3D4946] leading-relaxed">
                Pengelola hanya dapat memantau transaksi pada kampanye miliknya. Perubahan status pembayaran dilakukan oleh Donatur melalui simulasi pembayaran atau otomatis oleh sistem.
              </p>
            </div>
          </div>

          <!-- Drawer Footer -->
          <div class="px-6 py-4 border-t border-[#E2E7FF] bg-[#FAF8FF] flex items-center gap-2.5">
            <button type="button" id="drawer-copy-id" data-copy-id="${escapeHtml(trx.id)}" class="bk-btn bk-btn-outline bk-btn-sm shrink-0 cursor-pointer">
              ${Icons.copy('w-3.5 h-3.5')}
              <span>Salin Kode</span>
            </button>
            <a href="#/admin/transactions/${escapeHtml(trx.id)}" class="bk-btn bk-btn-primary bk-btn-sm flex-1 text-center">
              <span>Buka Halaman Detail Penuh</span>
            </a>
          </div>
        </aside>
      </div>
    `;
  }

  async function draw() {
    const managerId = getCurrentUser()?.id ?? null;
    const allCampaigns = await getCampaigns({ managerId });
    const scopedTransactions = await getTransactions({ campaignId: state.campaignId });
    const filtered = await getTransactions({
      search: state.search,
      status: state.status,
      method: state.method,
      campaignId: state.campaignId,
      dateFrom: state.dateFrom,
      dateTo: state.dateTo,
    });

    const pendingTrxs = scopedTransactions.filter((t) => t.status === 'pending');
    const successTrxs = scopedTransactions.filter((t) => t.status === 'success');
    const failedTrxs = scopedTransactions.filter((t) => t.status === 'failed');
    const expiredTrxs = scopedTransactions.filter((t) => t.status === 'expired');

    const sumAmount = (arr) => arr.reduce((acc, t) => acc + Number(t.amount || 0), 0);

    const allTransactions = await getTransactions();
    const methods = Array.from(new Set(allTransactions.map((t) => t.payment_method).filter(Boolean)));
    const hasFilter =
      state.search.trim() !== '' ||
      state.status !== 'all' ||
      state.method !== 'all' ||
      state.campaignId !== 'all' ||
      state.dateFrom !== '' ||
      state.dateTo !== '';

    const columns = [
      {
        label: 'Kode & Waktu',
        render: (t) => `
          <div class="whitespace-nowrap">
            <p class="font-mono text-xs font-bold text-[#131B2E]">${escapeHtml(t.id)}</p>
            <p class="text-[11px] text-[#64748B] mt-0.5">${formatDate(t.created_at, true)}</p>
          </div>
        `,
      },
      {
        label: 'Donatur',
        render: (t) => `
          <div class="min-w-[155px]">
            <p class="font-bold text-[#131B2E]">${escapeHtml(t.donor_name)}</p>
            <p class="text-[11px] text-[#64748B]">${t.is_anonymous ? 'Anonim' : 'Donatur terdaftar'}</p>
          </div>
        `,
      },
      {
        label: 'Kampanye',
        render: (t) => `
          <div class="min-w-[180px] max-w-[230px]">
            <p class="font-semibold text-[#131B2E] line-clamp-1">${escapeHtml(t.campaign.title)}</p>
            <p class="text-[11px] text-[#00685B] font-medium">${escapeHtml(t.campaign.category?.name || 'Umum')}</p>
          </div>
        `,
      },
      {
        label: 'Nominal',
        className: 'whitespace-nowrap font-bold text-[#00685B]',
        render: (t) => formatRupiah(t.amount),
      },
      {
        label: 'Metode Pembayaran',
        className: 'whitespace-nowrap text-[#3D4946]',
        render: (t) => `
          <div>
            <p class="font-semibold text-[#131B2E] text-xs">${escapeHtml(t.payment_method)}</p>
            <p class="text-[11px] text-[#64748B] font-mono">${escapeHtml(t.payment_account || '-')}</p>
          </div>
        `,
      },
      {
        label: 'Status',
        render: (t) => renderStatusBadge(t.status),
      },
      {
        label: 'Aksi',
        className: 'text-right',
        render: (t) => `
          <div class="inline-flex items-center gap-1.5">
            <button type="button" data-open-drawer="${escapeHtml(t.id)}" class="bk-btn bk-btn-outline bk-btn-sm text-xs cursor-pointer">
              ${Icons.eye('w-3.5 h-3.5')}
              <span>Detail</span>
            </button>
          </div>
        `,
      },
    ];

    const selectedTrx = state.selectedId ? await getTransactionById(state.selectedId) : null;

    const contentHtml = `
      <div class="space-y-6">
        <!-- Header + Global Campaign Selector & Export (Figma 16:7026 / 16:8672) -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 class="text-2xl sm:text-[28px] font-extrabold text-[#131B2E]">Transaksi &amp; Dana Masuk</h2>
            <p class="text-sm text-[#3D4946] mt-0.5">Pantau seluruh arus transaksi donasi, status verifikasi kanal pembayaran, dan ekspor mutasi.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <select id="trx-campaign-filter" class="bk-input text-xs sm:text-sm min-w-[220px]">
              <option value="all" ${state.campaignId === 'all' ? 'selected' : ''}>Semua Kampanye (${allTransactions.length} Trx)</option>
              ${allCampaigns
                .map(
                  (c) =>
                    `<option value="${c.id}" ${String(state.campaignId) === String(c.id) ? 'selected' : ''}>${escapeHtml(c.title)}</option>`
                )
                .join('')}
            </select>
            <button type="button" id="trx-export-csv" class="bk-btn bk-btn-outline bk-btn-sm whitespace-nowrap cursor-pointer">
              ${Icons.download('w-4 h-4')}
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        <!-- 4 KPI Cards (Menunggu, Berhasil, Gagal, Kedaluwarsa) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="bk-card p-5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[#B45309]">Menunggu Pembayaran</span>
              <span class="w-8 h-8 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">${Icons.clock('w-4 h-4')}</span>
            </div>
            <p class="mt-2.5 text-2xl font-extrabold text-[#131B2E]">${formatRupiah(sumAmount(pendingTrxs))}</p>
            <p class="mt-1 text-xs text-[#64748B]">${formatNumber(pendingTrxs.length)} transaksi belum dibayar</p>
          </div>

          <div class="bk-card p-5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[#006947]">Dana Terverifikasi</span>
              <span class="w-8 h-8 rounded-xl bg-[#E0F3EC] text-[#006947] flex items-center justify-center">${Icons.checkCircle('w-4 h-4')}</span>
            </div>
            <p class="mt-2.5 text-2xl font-extrabold text-[#00685B]">${formatRupiah(sumAmount(successTrxs))}</p>
            <p class="mt-1 text-xs text-[#006947]">${formatNumber(successTrxs.length)} transaksi berhasil</p>
          </div>

          <div class="bk-card p-5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[#BA1A1A]">Gagal</span>
              <span class="w-8 h-8 rounded-xl bg-[#FDECEC] text-[#BA1A1A] flex items-center justify-center">${Icons.xCircle('w-4 h-4')}</span>
            </div>
            <p class="mt-2.5 text-2xl font-extrabold text-[#131B2E]">${formatRupiah(sumAmount(failedTrxs))}</p>
            <p class="mt-1 text-xs text-[#64748B]">${formatNumber(failedTrxs.length)} transaksi gagal</p>
          </div>

          <div class="bk-card p-5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Kedaluwarsa</span>
              <span class="w-8 h-8 rounded-xl bg-[#EAEDFF] text-[#3D4946] flex items-center justify-center">${Icons.alertCircle('w-4 h-4')}</span>
            </div>
            <p class="mt-2.5 text-2xl font-extrabold text-[#131B2E]">${formatRupiah(sumAmount(expiredTrxs))}</p>
            <p class="mt-1 text-xs text-[#64748B]">${formatNumber(expiredTrxs.length)} transaksi melewati batas waktu</p>
          </div>
        </div>

        <!-- Unified Filter Toolbar -->
        <div class="bk-card p-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div class="sm:col-span-2 lg:col-span-4">
              ${renderSearchBar({
                id: 'trx-search',
                placeholder: 'Cari kode transaksi, donatur, kampanye...',
                value: state.search,
                showButton: false,
              })}
            </div>
            <div class="lg:col-span-2">
              <select id="trx-status-filter" class="bk-input text-xs sm:text-sm">
                <option value="all" ${state.status === 'all' ? 'selected' : ''}>Semua Status</option>
                <option value="success" ${state.status === 'success' ? 'selected' : ''}>Berhasil</option>
                <option value="pending" ${state.status === 'pending' ? 'selected' : ''}>Menunggu Pembayaran</option>
                <option value="failed" ${state.status === 'failed' ? 'selected' : ''}>Gagal</option>
                <option value="expired" ${state.status === 'expired' ? 'selected' : ''}>Kedaluwarsa</option>
              </select>
            </div>
            <div class="lg:col-span-2">
              <select id="trx-method-filter" class="bk-input text-xs sm:text-sm">
                <option value="all" ${state.method === 'all' ? 'selected' : ''}>Semua Metode</option>
                ${methods
                  .map(
                    (m) =>
                      `<option value="${escapeHtml(m)}" ${state.method === m ? 'selected' : ''}>${escapeHtml(m)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="lg:col-span-3 grid grid-cols-2 gap-2">
              <input type="date" id="trx-date-from" value="${escapeHtml(state.dateFrom)}" class="bk-input text-xs" aria-label="Dari tanggal" />
              <input type="date" id="trx-date-to" value="${escapeHtml(state.dateTo)}" class="bk-input text-xs" aria-label="Sampai tanggal" />
            </div>
            <div class="lg:col-span-1">
              <button type="button" id="trx-reset-filter" ${hasFilter ? '' : 'disabled'} class="bk-btn bk-btn-outline bk-btn-sm w-full disabled:opacity-45 cursor-pointer">
                Reset
              </button>
            </div>
          </div>
        </div>

        <!-- Tabel Transaksi -->
        <div>
          <div class="flex items-center justify-between text-xs text-[#64748B] mb-2.5 px-1">
            <span>Menampilkan <strong class="text-[#131B2E]">${filtered.length}</strong> transaksi &bull; Total nominal tampil: <strong class="text-[#00685B]">${formatRupiah(sumAmount(filtered))}</strong></span>
          </div>
          ${renderTable({
            columns,
            rows: filtered,
            emptyTitle: 'Tidak Ada Transaksi Cocok',
            emptyDescription: 'Coba ubah filter tanggal, status, metode pembayaran, atau kata kunci pencarian.',
          })}
        </div>
      </div>
      ${renderDrawerHtml(selectedTrx)}
    `;

    root.innerHTML = renderAdminLayout({
      activePath: '/admin/transactions',
      title: 'Manajemen Transaksi',
      breadcrumbs: [
        { label: 'Pengelola', href: '#/admin/dashboard' },
        { label: 'Transaksi' },
      ],
      contentHtml,
    });
    bindAdminLayout(root);

    const searchEl = root.querySelector('#trx-search');
    searchEl?.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      state.search = e.target.value;
      draw();
      const restored = root.querySelector('#trx-search');
      if (restored) {
        restored.focus();
        if (typeof pos === 'number') restored.setSelectionRange(pos, pos);
      }
    });

    root.querySelector('#trx-campaign-filter')?.addEventListener('change', (e) => {
      state.campaignId = e.target.value;
      draw();
    });

    root.querySelector('#trx-status-filter')?.addEventListener('change', (e) => {
      state.status = e.target.value;
      draw();
    });

    root.querySelector('#trx-method-filter')?.addEventListener('change', (e) => {
      state.method = e.target.value;
      draw();
    });

    root.querySelector('#trx-date-from')?.addEventListener('change', (e) => {
      state.dateFrom = e.target.value;
      draw();
    });

    root.querySelector('#trx-date-to')?.addEventListener('change', (e) => {
      state.dateTo = e.target.value;
      draw();
    });

    root.querySelector('#trx-reset-filter')?.addEventListener('click', () => {
      state.search = '';
      state.status = 'all';
      state.method = 'all';
      state.campaignId = 'all';
      state.dateFrom = '';
      state.dateTo = '';
      draw();
    });

    root.querySelector('#trx-export-csv')?.addEventListener('click', () => {
      const headers = ['Kode Transaksi', 'Tanggal', 'Donatur', 'Kampanye', 'Nominal (Rp)', 'Metode', 'Status'];
      const rows = filtered.map((t) => [
        t.id,
        formatDate(t.created_at, true),
        t.donor_name,
        t.campaign.title,
        t.amount,
        t.payment_method,
        t.status,
      ]);
      exportToCsv(`transaksi-berbagikita-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
      showToast({ title: 'CSV Diekspor', message: `${filtered.length} transaksi diunduh.`, type: 'success' });
    });

    root.querySelectorAll('[data-open-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedId = btn.getAttribute('data-open-drawer');
        draw();
      });
    });

    root.querySelector('#close-trx-drawer')?.addEventListener('click', () => {
      state.selectedId = null;
      draw();
    });

    root.querySelector('#trx-drawer-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'trx-drawer-backdrop') {
        state.selectedId = null;
        draw();
      }
    });

    root.querySelector('#drawer-copy-id')?.addEventListener('click', async (e) => {
      const code = e.currentTarget.getAttribute('data-copy-id');
      await copyText(code);
      showToast({ title: 'Kode Disalin', message: `${code} disalin ke clipboard.`, type: 'success' });
    });
  }

  await draw();
}