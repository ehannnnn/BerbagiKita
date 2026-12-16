import { copyText, escapeHtml, formatDate, formatRupiah } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import { renderEmptyState } from '../components/UI.js';
import { getCurrentUser, getTransactionById } from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';

export async function renderPaymentFailedPage({ root, params }) {
  const user = getCurrentUser();
  const trx = await getTransactionById(params.transactionId);

  if (!user || user.role !== 'donatur') {
    root.innerHTML = renderPublicLayout({
      activePath: '/donation-history',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: user ? 'Akses Ditolak' : 'Masuk Diperlukan',
            description: user
              ? 'Halaman status pembayaran hanya dapat diakses oleh Donatur pemilik transaksi.'
              : 'Masuk sebagai Donatur untuk melihat status pembayaran donasi Anda.',
            actionLabel: user ? 'Kembali ke Beranda' : 'Masuk',
            actionHref: user ? '#/' : '#/login',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  if (!trx || !['failed', 'expired'].includes(trx.status)) {
    root.innerHTML = renderPublicLayout({
      activePath: '/donation-history',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Transaksi Tidak Ditemukan',
            description: 'Data transaksi tidak tersedia pada akun Anda.',
            actionLabel: 'Kembali ke Beranda',
            actionHref: '#/',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  const isExpired = trx.status === 'expired';
  const lastHistory = trx.history?.length ? trx.history[trx.history.length - 1] : null;
  const failureReason =
    trx.failure_reason ||
    lastHistory?.label ||
    'Waktu transaksi habis atau otorisasi pembayaran dibatalkan.';

  const contentHtml = `
    <section class="relative overflow-hidden bg-[#FAF8FF] py-10 sm:py-14 px-4">
      <!-- Ambient soft glows (Figma 16:4201) -->
      <div class="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-24 w-[640px] h-[300px] rounded-full bg-gradient-to-b from-[#FFDAD6]/45 to-transparent blur-3xl"></div>
      <div class="pointer-events-none absolute -left-20 bottom-12 w-72 h-72 rounded-full bg-[#83F6E0]/20 blur-3xl"></div>
      <div class="pointer-events-none absolute -right-20 top-1/3 w-72 h-72 rounded-full bg-[#FFDDB8]/25 blur-3xl"></div>

      <div class="relative z-10 max-w-[640px] mx-auto bg-white rounded-2xl p-6 sm:p-10 shadow-[0_20px_35px_-8px_rgba(19,27,46,0.10)] border border-[#E2E7FF]/70 space-y-6">
        <!-- Indikator Status Gagal -->
        <div class="flex flex-col items-center text-center">
          <div class="w-24 h-24 rounded-full bg-[#FFDAD6]/50 flex items-center justify-center mb-4">
            <div class="w-16 h-16 rounded-full bg-[#FFDAD6] text-[#BA1A1A] flex items-center justify-center shadow-xs">
              ${Icons.xCircle('w-9 h-9')}
            </div>
          </div>

          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFDAD6] text-[#93000A] text-xs font-semibold">
            <span class="w-1.5 h-1.5 rounded-full bg-[#BA1A1A]"></span>
            ${isExpired ? 'Transaksi Kedaluwarsa' : 'Transaksi Tidak Berhasil'}
          </span>

          <h1 class="mt-3 text-2xl sm:text-[32px] font-extrabold text-[#131B2E]">
            ${isExpired ? 'Pembayaran Kedaluwarsa' : 'Pembayaran Gagal'}
          </h1>
          <p class="mt-2 text-sm sm:text-base text-[#3D4946] leading-relaxed max-w-lg">
            ${isExpired
              ? 'Batas waktu pembayaran telah berakhir sehingga donasi ini kedaluwarsa dan tidak tercatat berhasil.'
              : 'Pembayaran belum berhasil diproses sehingga donasi belum tercatat berhasil.'}
            <strong class="block text-[#131B2E] mt-1">Tenang, saldo Anda tidak terpotong.</strong>
          </p>
        </div>

        <!-- Rincian Transaksi Donasi (Figma #F2F3FF box) -->
        <div class="rounded-xl bg-[#F2F3FF] p-5 sm:p-6 space-y-4">
          <div class="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E7FF]">
            <div class="flex items-center gap-2">
              <span class="text-[#00685B]">${Icons.receipt('w-5 h-5')}</span>
              <span class="text-sm sm:text-base font-bold text-[#131B2E]">Rincian Transaksi Donasi</span>
            </div>
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFDAD6] text-[#93000A] text-xs font-semibold">
              <span class="w-2 h-2 rounded-full bg-[#BA1A1A]"></span>
              ${isExpired ? 'Kedaluwarsa' : 'Gagal'}
            </span>
          </div>

          <div class="space-y-3 text-sm">
            <!-- Info Kampanye & Foto Kecil -->
            <div class="flex items-start justify-between gap-4 py-1">
              <span class="text-[#3D4946] shrink-0">Kampanye</span>
              <div class="flex items-center gap-2.5 text-right max-w-[70%]">
                <img
                  src="${escapeHtml(trx.campaign.image_url)}"
                  alt="${escapeHtml(trx.campaign.title)}"
                  class="w-11 h-10 rounded-lg object-cover shrink-0 bg-[#EAEDFF]"
                />
                <span class="font-semibold text-[#131B2E] leading-snug text-left line-clamp-2">${escapeHtml(trx.campaign.title)}</span>
              </div>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Nominal Donasi</span>
              <span class="text-base sm:text-lg font-bold text-[#131B2E]">${formatRupiah(trx.amount)}</span>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Kode Referensi</span>
              <div class="flex items-center gap-1.5">
                <code class="px-2.5 py-1 rounded-md bg-[#EAEDFF] text-xs sm:text-sm font-bold text-[#131B2E]">${escapeHtml(trx.id)}</code>
                <button type="button" id="copy-failed-ref" class="w-8 h-8 rounded-lg bg-[#EAEDFF] text-[#3D4946] hover:text-[#00685B] flex items-center justify-center cursor-pointer" title="Salin Kode Referensi">
                  ${Icons.copy('w-4 h-4')}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Metode Pembayaran</span>
              <span class="font-semibold text-[#131B2E]">${escapeHtml(trx.payment_method)}</span>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Waktu Pembayaran</span>
              <span class="font-medium text-[#131B2E] text-right">${formatDate(trx.created_at, true)}</span>
            </div>

            <div class="pt-2 border-t border-dashed border-[#BCC9C5]/60 flex items-start justify-between gap-3">
              <span class="text-[#3D4946] shrink-0">Penyebab Kegagalan</span>
              <span class="text-xs sm:text-sm font-semibold text-[#BA1A1A] text-right max-w-[65%]">${escapeHtml(failureReason)}</span>
            </div>
          </div>
        </div>

        <!-- Kotak Informasi Bantuan -->
        <div class="rounded-xl bg-[#F2F3FF] border border-[#E2E7FF] p-4 flex items-start gap-3">
          <span class="w-8 h-8 rounded-lg bg-white text-[#00685B] flex items-center justify-center shrink-0">
            ${Icons.helpCircle('w-4 h-4')}
          </span>
          <div class="text-xs sm:text-sm text-[#3D4946] leading-relaxed">
            <p class="font-bold text-[#131B2E]">Ingin tetap berdonasi?</p>
            <p class="mt-0.5">
              Transaksi yang gagal atau kedaluwarsa tidak dapat dibayar ulang. Anda dapat membuat donasi baru pada kampanye ini dengan metode pembayaran pilihan Anda.
            </p>
          </div>
        </div>

        <!-- Tombol Aksi -->
        <div class="space-y-2.5">
          <a href="#/donate/${escapeHtml(String(trx.campaign_id))}" class="bk-btn bk-btn-secondary w-full font-bold">
            <span>Buat Donasi Baru</span>
          </a>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a href="#/donation-history" class="bk-btn bk-btn-soft w-full text-sm">
              ${Icons.receipt('w-4 h-4')}
              <span>Lihat Riwayat Donasi</span>
            </a>
            <a href="#/" class="bk-btn bk-btn-soft w-full text-sm">
              ${Icons.home('w-4 h-4')}
              <span>Kembali ke Beranda</span>
            </a>
          </div>
        </div>

        <p class="text-center text-xs text-[#64748B] flex items-center justify-center gap-1.5">
          ${Icons.shieldCheck('w-4 h-4 text-[#00685B]')}
          <span>Keamanan transaksi gotong royong dilindungi enkripsi 256-bit BerbagiKita</span>
        </p>
      </div>
    </section>
  `;

  root.innerHTML = renderPublicLayout({ activePath: '/donation-history', contentHtml });
  bindPublicLayout(root);

  root.querySelector('#copy-failed-ref')?.addEventListener('click', () => {
    copyText(trx.id).then(() => {
      showToast({ title: 'Disalin', message: `Kode referensi ${trx.id} disalin.`, type: 'success' });
    });
  });
}