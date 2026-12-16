import { copyText, escapeHtml, formatDate, formatRupiah } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import { renderEmptyState } from '../components/UI.js';
import { getCurrentUser, getTransactionById } from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';

export async function renderPaymentSuccessPage({ root, params }) {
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
              ? 'Halaman bukti pembayaran hanya dapat diakses oleh Donatur pemilik transaksi.'
              : 'Masuk sebagai Donatur untuk melihat bukti pembayaran donasi Anda.',
            actionLabel: user ? 'Kembali ke Beranda' : 'Masuk',
            actionHref: user ? '#/' : '#/login',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  if (!trx || trx.status !== 'success') {
    root.innerHTML = renderPublicLayout({
      activePath: '/donation-history',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Data Transaksi Tidak Ditemukan',
            description: 'Kami tidak menemukan catatan transaksi berhasil tersebut pada akun Anda.',
            actionLabel: 'Kembali ke Beranda',
            actionHref: '#/',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  const donorName = escapeHtml(trx.donor_name || 'Donatur');
  const campaignName = escapeHtml(trx.campaign?.title || 'Kampanye BerbagiKita');
  const categoryName = escapeHtml(trx.campaign?.category?.name || 'Sosial');
  const campaignImg = escapeHtml(trx.campaign?.image_url || '/assets/images/campaign-sosial.jpg');
  const transactionId = escapeHtml(trx.id || '-');
  const paymentMethod = escapeHtml(trx.payment_method || '-');
  const transactionDate = formatDate(trx.paid_at || trx.created_at, true);
  const amount = formatRupiah(trx.amount);

  const contentHtml = `
    <section class="relative overflow-hidden bg-[#FAF8FF] py-10 sm:py-14 px-4">
      <!-- Ambient soft glows (Figma 16:3784) -->
      <div class="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-28 w-[640px] h-[320px] rounded-full bg-[#00685B]/10 blur-3xl"></div>
      <div class="pointer-events-none absolute -left-20 bottom-0 w-80 h-80 rounded-full bg-[#83F6E0]/20 blur-3xl"></div>
      <div class="pointer-events-none absolute -right-20 top-1/3 w-72 h-72 rounded-full bg-[#FEA619]/15 blur-3xl"></div>

      <div class="relative z-10 max-w-[640px] mx-auto bg-white rounded-2xl p-6 sm:p-10 shadow-[0_20px_35px_-8px_rgba(19,27,46,0.10)] border border-[#E2E7FF]/70">
        <!-- Badge Sukses dengan Aksen Partikel -->
        <div class="flex flex-col items-center text-center">
          <div class="relative flex items-center justify-center mb-5">
            <span class="absolute -left-4 -top-2 w-2.5 h-2.5 rounded-full bg-[#FEA619]"></span>
            <span class="absolute -right-3 top-0 w-2 h-2 rounded-full bg-[#008373]"></span>
            <span class="absolute -left-6 bottom-2 w-3 h-3 rounded-full bg-[#65DAC4]/70"></span>
            <span class="absolute -right-3 -bottom-1 w-2.5 h-2.5 rounded-full bg-[#F7C65B]"></span>
            <div class="w-24 h-24 rounded-full bg-[#00855B]/15 flex items-center justify-center">
              <div class="w-16 h-16 rounded-full bg-[#00685B] text-white flex items-center justify-center shadow-md">
                ${Icons.checkCircle('w-9 h-9')}
              </div>
            </div>
          </div>

          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00855B]/10 text-[#006947] text-xs font-semibold uppercase tracking-wider">
            <span class="w-2 h-2 rounded-full bg-[#006947]"></span>
            TRANSAKSI TERKONFIRMASI
          </span>

          <h1 class="mt-3 text-2xl sm:text-[32px] font-extrabold text-[#131B2E]">Donasi Berhasil!</h1>
          <p class="mt-2 text-sm sm:text-base text-[#3D4946] leading-relaxed max-w-lg">
            Terima kasih, <strong class="text-[#131B2E]">${donorName}</strong>! Kebaikan dan amanah donasi Anda telah kami terima dan dicatat ke dalam buku kas transparan kampanye.
          </p>
        </div>

        <!-- Ringkasan Kampanye (Figma #F2F3FF banner) -->
        <div class="mt-6 rounded-xl bg-[#F2F3FF] p-4 flex items-center gap-4">
          <img
            src="${campaignImg}"
            alt="${campaignName}"
            class="w-24 h-20 rounded-lg object-cover shrink-0 bg-[#EAEDFF]"
          />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span class="px-2.5 py-0.5 rounded-full bg-[#008373]/15 text-[#00685B] text-[11px] font-semibold">${categoryName}</span>
              <span class="inline-flex items-center gap-1 text-[11px] text-[#3D4946]">
                ${Icons.checkCircle('w-3.5 h-3.5 text-[#00685B]')}
                Penyelenggara Terverifikasi
              </span>
            </div>
            <p class="text-sm sm:text-base font-semibold text-[#131B2E] line-clamp-2 leading-snug">${campaignName}</p>
          </div>
        </div>

        <!-- Rincian Tanda Terima -->
        <div class="mt-4 rounded-xl bg-[#F2F3FF] p-5 sm:p-6 space-y-4">
          <div class="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E7FF]">
            <div class="flex items-center gap-2.5">
              <span class="w-8 h-8 rounded-lg bg-white text-[#00685B] flex items-center justify-center shadow-2xs">
                ${Icons.fileText('w-4 h-4')}
              </span>
              <div>
                <p class="text-sm sm:text-base font-bold text-[#131B2E] leading-none">Rincian Tanda Terima</p>
                <p class="text-[11px] text-[#3D4946] mt-1">Kwitansi Sah Digital BerbagiKita</p>
              </div>
            </div>
            <button type="button" id="print-receipt-btn" class="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-xs font-semibold text-[#131B2E] shadow-2xs hover:bg-[#EAEDFF] transition-colors cursor-pointer">
              ${Icons.download('w-3.5 h-3.5')}
              <span>Unduh PDF</span>
            </button>
          </div>

          <div class="space-y-3 text-sm">
            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Kode Referensi</span>
              <div class="flex items-center gap-1.5">
                <code class="px-2.5 py-1 rounded-md bg-white text-xs sm:text-sm font-bold text-[#131B2E]">${transactionId}</code>
                <button type="button" id="copy-success-ref" class="no-print w-8 h-8 rounded-lg bg-white text-[#3D4946] hover:text-[#00685B] flex items-center justify-center cursor-pointer" title="Salin Kode Referensi">
                  ${Icons.copy('w-4 h-4')}
                </button>
              </div>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Nominal Donasi</span>
              <span class="text-lg font-extrabold text-[#00685B]">${amount}</span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Metode Pembayaran</span>
              <span class="font-semibold text-[#131B2E]">${paymentMethod}</span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Waktu Transaksi</span>
              <span class="font-medium text-[#131B2E] text-right">${transactionDate}</span>
            </div>
            <div class="pt-2 border-t border-dashed border-[#BCC9C5]/60 flex items-center justify-between gap-3">
              <span class="text-[#3D4946]">Status Transaksi</span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EF] text-[#006947] text-xs font-bold">
                <span class="w-1.5 h-1.5 rounded-full bg-[#006947]"></span>
                Berhasil
              </span>
            </div>
          </div>
        </div>

        <!-- Transparansi Penyaluran Dana -->
        <div class="mt-4 rounded-xl bg-[#00855B]/10 border border-[#006947]/15 p-4 flex items-start gap-3">
          <span class="w-8 h-8 rounded-full bg-[#006947] text-white flex items-center justify-center shrink-0 shadow-2xs">
            ${Icons.shieldCheck('w-4 h-4')}
          </span>
          <div class="text-xs sm:text-sm text-[#3D4946] leading-relaxed">
            <p class="font-bold text-[#006947] text-sm sm:text-base">Transparansi Penyaluran Dana</p>
            <p class="mt-1">
              Laporan penyaluran donasi dan dokumentasi progres kampanye <strong class="text-[#131B2E]">${campaignName}</strong> akan dikirimkan secara berkala ke email dan dashboard Anda secara transparan 100%.
            </p>
          </div>
        </div>

        <!-- Tombol Aksi -->
        <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
          <a href="#/" class="bk-btn bk-btn-soft w-full">
            ${Icons.home('w-4 h-4')}
            <span>Kembali ke Beranda</span>
          </a>
          <a href="#/donation-history" class="bk-btn bk-btn-primary w-full">
            ${Icons.history('w-4 h-4')}
            <span>Lihat Riwayat Donasi</span>
          </a>
        </div>

        <div class="mt-5 pt-4 border-t border-[#E2E7FF] text-center no-print">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2.5">Ajak Lebih Banyak Sahabat Berbagi</p>
          <button type="button" id="share-success-btn" class="bk-btn bk-btn-outline bk-btn-sm">
            ${Icons.share('w-4 h-4')}
            <span>Bagikan Kebaikan</span>
          </button>
        </div>
      </div>
    </section>
  `;

  root.innerHTML = renderPublicLayout({
    activePath: '/donation-history',
    contentHtml,
  });
  bindPublicLayout(root);

  root.querySelector('#print-receipt-btn')?.addEventListener('click', () => {
    window.print();
  });

  root.querySelector('#copy-success-ref')?.addEventListener('click', () => {
    copyText(trx.id).then(() => {
      showToast({ title: 'Disalin', message: `Kode referensi ${trx.id} disalin.`, type: 'success' });
    });
  });

  root.querySelector('#share-success-btn')?.addEventListener('click', () => {
    const shareText = `Saya baru saja berdonasi ${amount} melalui BerbagiKita untuk ${trx.campaign?.title}. Yuk ikut berbagi!`;
    copyText(`${shareText} ${window.location.href}`).then(() => {
      showToast({ title: 'Tautan Siap Dibagikan', message: 'Pesan dan tautan donasi disalin ke clipboard.', type: 'success' });
    });
  });
}