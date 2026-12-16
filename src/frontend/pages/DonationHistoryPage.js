import { copyText, escapeHtml, formatDate, formatRupiah } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import { renderEmptyState, renderSearchBar, renderStatusBadge } from '../components/UI.js';
import { getCurrentUser, getTransactions } from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';

export async function renderDonationHistoryPage({ root }) {
  const user = getCurrentUser();

  // BR-02 & BR-11: riwayat donasi hanya untuk Donatur yang sudah login.
  if (!user) {
    root.innerHTML = renderPublicLayout({
      activePath: '/donation-history',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Masuk Diperlukan',
            description: 'Masuk sebagai Donatur untuk melihat riwayat dan status transaksi donasi Anda.',
            actionLabel: 'Masuk',
            actionHref: '#/login',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  if (user.role !== 'donatur') {
    root.innerHTML = renderPublicLayout({
      activePath: '/campaigns',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Akses Ditolak',
            description: 'Riwayat Donasi hanya dapat diakses oleh akun Donatur. Pengelola dapat memantau transaksi kampanyenya melalui dashboard pengelola.',
            actionLabel: 'Buka Dashboard Pengelola',
            actionHref: '#/admin/transactions',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  const state = {
    search: '',
    status: 'all',
  };

  async function draw() {
    const allUserTransactions = await getTransactions();
    const filtered = await getTransactions({
      search: state.search,
      status: state.status,
    });

    const successCount = allUserTransactions.filter((t) => t.status === 'success').length;
    const pendingCount = allUserTransactions.filter((t) => t.status === 'pending').length;
    const failedCount = allUserTransactions.filter((t) => t.status === 'failed').length;
    const expiredCount = allUserTransactions.filter((t) => t.status === 'expired').length;
    const totalSuccessAmount = allUserTransactions
      .filter((t) => t.status === 'success')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const contentHtml = `
      <div class="bk-container py-6 sm:py-9 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <nav class="flex items-center gap-2 text-xs text-[#64748B] mb-2">
              <a href="#/" class="hover:text-[#00685B]">Beranda</a>
              <span>&rsaquo;</span>
              <span class="text-[#00685B] font-semibold">Riwayat Donasi</span>
            </nav>
            <h1 class="text-2xl sm:text-[32px] font-extrabold text-[#131B2E]">Riwayat Donasi Saya</h1>
            <p class="mt-1 text-sm text-[#3D4946]">
              Pantau status transaksi dan bukti kwitansi akun ${escapeHtml(user.name)}.
            </p>
          </div>
          <a href="#/campaigns" class="bk-btn bk-btn-secondary bk-btn-sm self-start sm:self-auto">
            ${Icons.plus('w-4 h-4')}
            <span>Eksplorasi Kampanye</span>
          </a>
        </div>

        <!-- Ringkasan 2 Kartu Asimetris (Figma 16:5594 dengan 4 kotak status: Berhasil, Pending, Gagal, Kedaluwarsa) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-5 bk-card p-6 flex flex-col justify-between">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Total Donasi Berhasil</p>
                <p class="mt-2 text-3xl sm:text-4xl font-extrabold text-[#00685B]">${formatRupiah(totalSuccessAmount)}</p>
              </div>
              <span class="w-11 h-11 rounded-xl bg-[#E0F3EC] text-[#00685B] flex items-center justify-center shrink-0">
                ${Icons.handHeart('w-5 h-5')}
              </span>
            </div>
            <div class="mt-5 pt-4 border-t border-[#E2E7FF] flex items-center justify-between text-xs">
              <span class="px-2.5 py-1 rounded-full bg-[#E6F6EF] text-[#006947] font-bold">100% Terverifikasi</span>
              <span class="text-[#3D4946]">Tersalurkan ke penerima manfaat</span>
            </div>
          </div>

          <div class="lg:col-span-7 bk-card p-6 flex flex-col justify-between">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-xs font-bold uppercase tracking-wider text-[#64748B]">Jumlah Donasi</p>
                <p class="mt-1 text-2xl sm:text-3xl font-extrabold text-[#131B2E]">
                  ${allUserTransactions.length} <span class="text-base font-medium text-[#64748B]">Transaksi</span>
                </p>
              </div>
              <span class="w-11 h-11 rounded-xl bg-[#FEF5E4] text-[#B45309] flex items-center justify-center shrink-0">
                ${Icons.receipt('w-5 h-5')}
              </span>
            </div>

            <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div class="p-3 rounded-xl bg-[#E6F6EF]/70">
                <p class="text-xs font-semibold text-[#006947]">Berhasil</p>
                <p class="text-lg font-extrabold text-[#131B2E] mt-0.5">${successCount}</p>
              </div>
              <div class="p-3 rounded-xl bg-[#FEF5E4]/80">
                <p class="text-xs font-semibold text-[#B45309]">Pending</p>
                <p class="text-lg font-extrabold text-[#131B2E] mt-0.5">${pendingCount}</p>
              </div>
              <div class="p-3 rounded-xl bg-[#FFDAD6]/50">
                <p class="text-xs font-semibold text-[#BA1A1A]">Gagal</p>
                <p class="text-lg font-extrabold text-[#131B2E] mt-0.5">${failedCount}</p>
              </div>
              <div class="p-3 rounded-xl bg-[#F2F3FF] border border-[#E2E7FF]">
                <p class="text-xs font-semibold text-[#64748B]">Kedaluwarsa</p>
                <p class="text-lg font-extrabold text-[#131B2E] mt-0.5">${expiredCount}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Bar Pencarian & Filter Status -->
        <div class="bk-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div class="md:col-span-6">
            ${renderSearchBar({
              id: 'history-search-input',
              value: state.search,
              placeholder: 'Cari kampanye atau kode referensi...',
              buttonLabel: 'Cari',
            })}
          </div>
          <div class="md:col-span-6 flex flex-wrap items-center gap-2 md:justify-end">
            <select id="history-status-select" class="bk-select w-full sm:w-56 text-sm">
              <option value="all" ${state.status === 'all' ? 'selected' : ''}>Status: Semua</option>
              <option value="success" ${state.status === 'success' ? 'selected' : ''}>Berhasil</option>
              <option value="pending" ${state.status === 'pending' ? 'selected' : ''}>Menunggu Pembayaran</option>
              <option value="failed" ${state.status === 'failed' ? 'selected' : ''}>Gagal</option>
              <option value="expired" ${state.status === 'expired' ? 'selected' : ''}>Kedaluwarsa</option>
            </select>
            ${(state.search || state.status !== 'all') ? `
              <button type="button" id="reset-history-btn" class="bk-btn bk-btn-soft bk-btn-sm">Reset</button>
            ` : ''}
          </div>
        </div>

        <!-- Tabel Riwayat Transaksi -->
        ${filtered.length
          ? `
            <div class="bk-card overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr class="bg-[#F2F3FF] border-b border-[#E2E7FF] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      <th class="py-3.5 px-5">Tanggal</th>
                      <th class="py-3.5 px-4">Kampanye</th>
                      <th class="py-3.5 px-4">Kode Referensi</th>
                      <th class="py-3.5 px-4">Nominal</th>
                      <th class="py-3.5 px-4">Status</th>
                      <th class="py-3.5 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#E2E7FF] text-sm">
                    ${filtered
                      .map(
                        (trx) => `
                      <tr class="hover:bg-[#FAF8FF] transition-colors">
                        <td class="py-4 px-5 text-xs font-medium text-[#3D4946] whitespace-nowrap">${formatDate(trx.created_at, true)}</td>
                        <td class="py-4 px-4">
                          <div class="flex items-center gap-3 min-w-[220px]">
                            <img src="${escapeHtml(trx.campaign.image_url)}" alt="${escapeHtml(trx.campaign.title)}" class="w-11 h-10 rounded-lg object-cover shrink-0 bg-[#EAEDFF]" />
                            <div class="min-w-0">
                              <span class="block text-[10px] font-bold uppercase text-[#00685B]">${escapeHtml(trx.campaign.category?.name || 'Sosial')}</span>
                              <a href="#/donation-history/${escapeHtml(trx.id)}" class="font-bold text-[#131B2E] hover:text-[#00685B] line-clamp-1">${escapeHtml(trx.campaign.title)}</a>
                            </div>
                          </div>
                        </td>
                        <td class="py-4 px-4">
                          <div class="inline-flex items-center gap-1.5 bg-[#F2F3FF] px-2.5 py-1 rounded-md">
                            <code class="text-xs font-bold text-[#131B2E]">${escapeHtml(trx.id)}</code>
                            <button type="button" data-copy-ref="${escapeHtml(trx.id)}" class="text-[#64748B] hover:text-[#00685B] cursor-pointer" title="Salin Kode">${Icons.copy('w-3.5 h-3.5')}</button>
                          </div>
                        </td>
                        <td class="py-4 px-4 whitespace-nowrap">
                          <p class="font-bold text-[#131B2E]">${formatRupiah(trx.amount)}</p>
                          <p class="text-[11px] text-[#64748B]">${escapeHtml(trx.payment_method)}</p>
                        </td>
                        <td class="py-4 px-4">${renderStatusBadge(trx.status)}</td>
                        <td class="py-4 px-5 text-right">
                          <div class="inline-flex items-center justify-end gap-2">
                            ${trx.status === 'pending' ? `
                              <a href="#/payment/${escapeHtml(trx.id)}" class="bk-btn bk-btn-secondary bk-btn-sm">Bayar Sekarang</a>
                            ` : ''}
                            <a href="#/donation-history/${escapeHtml(trx.id)}" class="bk-btn bk-btn-outline bk-btn-sm">Detail</a>
                          </div>
                        </td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `
          : renderEmptyState({
              title: 'Belum ada transaksi donasi',
              description: state.search || state.status !== 'all'
                ? 'Tidak ada transaksi yang cocok dengan filter yang dipilih.'
                : 'Anda belum memiliki riwayat donasi. Mari mulai berbagi kebaikan hari ini!',
              actionLabel: state.search || state.status !== 'all' ? 'Reset Filter' : 'Jelajahi Kampanye',
              actionHref: state.search || state.status !== 'all' ? '' : '#/campaigns',
              actionId: state.search || state.status !== 'all' ? 'empty-history-reset' : '',
              icon: Icons.receipt('w-7 h-7'),
            })}
      </div>
    `;

    root.innerHTML = renderPublicLayout({ activePath: '/donation-history', contentHtml });
    bindPublicLayout(root);

    root.querySelector('[data-search-form]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.search = root.querySelector('#history-search-input').value.trim();
      draw();
    });

    root.querySelector('#history-status-select')?.addEventListener('change', (e) => {
      state.status = e.target.value;
      draw();
    });

    const reset = () => {
      state.search = '';
      state.status = 'all';
      draw();
    };
    root.querySelector('#reset-history-btn')?.addEventListener('click', reset);
    root.querySelector('#empty-history-reset')?.addEventListener('click', reset);

    root.querySelectorAll('[data-copy-ref]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ref = btn.getAttribute('data-copy-ref');
        copyText(ref).then(() => {
          showToast({ title: 'Disalin', message: `Kode referensi ${ref} disalin.`, type: 'success' });
        });
      });
    });
  }

  await draw();
}