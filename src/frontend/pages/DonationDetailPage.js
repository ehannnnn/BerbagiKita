import { copyText, escapeHtml, formatDate, formatRupiah } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { openModal, showToast } from '../components/Modal.js';
import { renderEmptyState, renderStatusBadge } from '../components/UI.js';
import { getCurrentUser, getTransactionById } from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';

export async function renderDonationDetailPage({ root, params }) {
  const user = getCurrentUser();

  // BR-02 & BR-11: detail transaksi hanya untuk Donatur pemilik transaksi.
  if (!user) {
    root.innerHTML = renderPublicLayout({
      activePath: '/donation-history',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Masuk Diperlukan',
            description: 'Masuk sebagai Donatur untuk melihat detail transaksi donasi Anda.',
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
            description: 'Detail donasi pribadi hanya dapat diakses oleh Donatur. Pengelola dapat memantau transaksi melalui halaman Transaksi.',
            actionLabel: 'Buka Halaman Transaksi',
            actionHref: '#/admin/transactions',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  const trx = await getTransactionById(params.id);

  if (!trx) {
    root.innerHTML = renderPublicLayout({
      activePath: '/donation-history',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Detail Transaksi Tidak Ditemukan',
            description: 'Kode transaksi yang diminta tidak ditemukan dalam riwayat akun Anda.',
            actionLabel: 'Kembali ke Riwayat',
            actionHref: '#/donation-history',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  const contentHtml = `
    <div class="bk-container py-6 sm:py-9">
      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <nav class="flex items-center gap-2 text-xs text-[#64748B] mb-2">
            <a href="#/" class="hover:text-[#00685B]">Beranda</a>
            <span>&rsaquo;</span>
            <a href="#/donation-history" class="hover:text-[#00685B]">Riwayat Donasi</a>
            <span>&rsaquo;</span>
            <span class="text-[#00685B] font-semibold">Detail Donasi</span>
          </nav>
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E0F3EC] text-[#00685B] text-[11px] font-bold uppercase tracking-wider">Bukti Kontribusi Sah</span>
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F2F3FF] text-[#3D4946] text-[11px] font-semibold">
              ${Icons.shieldCheck('w-3.5 h-3.5 text-[#00685B]')} Audit Tersertifikasi
            </span>
          </div>
          <h1 class="mt-1.5 text-2xl sm:text-[30px] font-extrabold text-[#131B2E]">Detail Transaksi Donasi</h1>
          <p class="text-sm text-[#3D4946] mt-0.5">Bukti resmi penerimaan dan pencatatan kontribusi gotong royong digital.</p>
        </div>
        <div class="flex items-center gap-2.5 no-print">
          <a href="#/donation-history" class="bk-btn bk-btn-soft bk-btn-sm">
            ${Icons.arrowLeft('w-4 h-4')}
            <span>Kembali ke Riwayat</span>
          </a>
          <button type="button" id="print-detail-btn" class="bk-btn bk-btn-primary bk-btn-sm">
            ${Icons.download('w-4 h-4')}
            <span>Unduh Kwitansi (.PDF)</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- KIRI: Tanda Terima Elektronik + Ajak Teman (Figma 16:6021) -->
        <div class="lg:col-span-7 space-y-5">
          <div class="bk-card overflow-hidden">
            <div class="h-1.5 bg-gradient-to-r from-[#00685B] to-[#FEA619]"></div>
            <div class="p-6 sm:p-8 space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <span class="w-9 h-9 rounded-xl bg-[#E0F3EC] text-[#00685B] flex items-center justify-center">${Icons.receipt('w-5 h-5')}</span>
                  <div>
                    <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Tanda Terima Elektronik</p>
                    <p class="text-sm font-bold text-[#131B2E]">BerbagiKita Indonesia</p>
                  </div>
                </div>
                ${renderStatusBadge(trx.status)}
              </div>

              <div class="rounded-xl bg-[#F2F3FF] p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Nominal Donasi Bersih</p>
                  <p class="mt-1 text-2xl sm:text-3xl font-extrabold text-[#131B2E]">${formatRupiah(trx.amount)}</p>
                </div>
                <div class="sm:text-right">
                  <p class="text-sm font-bold text-[#00685B]">${escapeHtml(trx.payment_method)} BerbagiKita</p>
                  <p class="text-xs text-[#64748B]">Settlement Otomatis Bank Indonesia</p>
                </div>
              </div>

              <div class="space-y-3 text-sm">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-[#3D4946]"># Kode Referensi Transaksi</span>
                  <div class="flex items-center gap-1.5">
                    <code class="px-2.5 py-1 rounded bg-[#EAEDFF] text-xs font-bold text-[#131B2E]">${escapeHtml(trx.id)}</code>
                    <button type="button" id="copy-detail-ref" class="no-print text-[#64748B] hover:text-[#00685B] cursor-pointer" title="Salin Kode">${Icons.copy('w-4 h-4')}</button>
                  </div>
                </div>

                <div class="p-3.5 rounded-xl bg-[#F2F3FF]/70 flex items-center gap-3.5">
                  <img src="${escapeHtml(trx.campaign.image_url)}" alt="${escapeHtml(trx.campaign.title)}" class="w-14 h-12 rounded-lg object-cover shrink-0" />
                  <div class="min-w-0 flex-1">
                    <span class="text-[11px] font-bold text-[#00685B]">${escapeHtml(trx.campaign.category?.name || 'Sosial')}</span>
                    <a href="#/campaigns/${trx.campaign.id}" class="block text-sm font-bold text-[#131B2E] hover:text-[#00685B] line-clamp-1">${escapeHtml(trx.campaign.title)}</a>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-3">
                  <span class="text-[#3D4946]">Subtotal Donasi</span>
                  <span class="font-semibold text-[#131B2E]">${formatRupiah(trx.amount)}</span>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-[#3D4946]">Biaya Operasional Platform</span>
                  <span class="font-bold text-[#00685B]">100% Bebas Potongan &bull; Rp0</span>
                </div>
                <div class="pt-2 border-t border-dashed border-[#E2E7FF] flex items-center justify-between gap-3">
                  <span class="font-bold text-[#131B2E]">Total Transaksi Dibayar</span>
                  <span class="text-xl font-extrabold text-[#00685B]">${formatRupiah(trx.amount)}</span>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-[#3D4946]">Kanal Pembayaran</span>
                  <span class="font-semibold text-[#131B2E]">${escapeHtml(trx.payment_method)} BerbagiKita</span>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span class="text-[#3D4946]">Waktu Transaksi Dibuat</span>
                  <span class="font-medium text-[#131B2E]">${formatDate(trx.created_at, true)}</span>
                </div>
                ${trx.paid_at ? `
                  <div class="flex items-center justify-between gap-3">
                    <span class="text-[#3D4946]">Waktu Pembayaran Selesai</span>
                    <span class="font-semibold text-[#006947]">${formatDate(trx.paid_at, true)}</span>
                  </div>
                ` : ''}
                <div class="flex items-center justify-between gap-3">
                  <span class="text-[#3D4946]">Tampil di Kolom Donatur</span>
                  <span class="font-semibold text-[#131B2E]">
                    ${escapeHtml(trx.donor_name)}
                    <span class="ml-1 px-2 py-0.5 rounded bg-[#E0F3EC] text-[#00685B] text-[10px] font-bold">${trx.is_anonymous ? 'Anonim' : 'Publik'}</span>
                  </span>
                </div>
              </div>

              <div class="rounded-xl bg-[#FEF5E4]/65 border border-[#FEA619]/25 p-4 space-y-1">
                <p class="text-xs font-bold text-[#B45309]">Doa &amp; Pesan Dukungan Anda</p>
                <p class="text-sm text-[#131B2E] italic">
                  ${trx.message ? `"${escapeHtml(trx.message)}"` : 'Tidak ada pesan tambahan yang ditulis.'}
                </p>
                <p class="text-[11px] text-[#64748B] pt-1">Tercantum di papan pesan kebaikan kampanye</p>
              </div>

              <!-- Footer Kwitansi Sah (Figma 16:6021) -->
              <div class="pt-4 border-t border-[#E2E7FF] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div class="flex items-center gap-2 text-[#64748B]">
                  <span class="text-[#00685B]">${Icons.shieldCheck('w-4 h-4')}</span>
                  <div>
                    <p class="font-bold text-[#131B2E]">Kwitansi Digital Sah &bull; BerbagiKita ID #${escapeHtml(trx.id)}</p>
                    <p>Tercatat dalam sistem transparansi BerbagiKita</p>
                  </div>
                </div>
                <button type="button" id="copy-receipt-link-btn" class="no-print bk-btn bk-btn-soft bk-btn-sm">
                  ${Icons.share('w-3.5 h-3.5')}
                  <span>Salin Tautan Kwitansi</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Ajak Teman Ikut Berbagi -->
          <div class="bk-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
            <div class="flex items-center gap-3.5">
              <span class="w-10 h-10 rounded-full bg-[#FEF5E4] text-[#B45309] flex items-center justify-center shrink-0">
                ${Icons.users('w-5 h-5')}
              </span>
              <div>
                <p class="text-sm font-bold text-[#131B2E]">Ajak Teman Ikut Berbagi</p>
                <p class="text-xs text-[#3D4946]">Satu donatur menginspirasi hingga 5 donatur lainnya dengan membagikan kampanye ini.</p>
              </div>
            </div>
            <button type="button" id="share-campaign-detail-btn" class="bk-btn bk-btn-secondary bk-btn-sm shrink-0">
              ${Icons.share('w-4 h-4')}
              <span>Bagikan Kampanye</span>
            </button>
          </div>
        </div>

        <!-- KANAN: Linimasa Transaksi, Akuntabilitas & Dukungan -->
        <aside class="lg:col-span-5 space-y-5">
          <div class="bk-card p-6 space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-base font-bold text-[#131B2E]">Linimasa Transaksi</h2>
                <p class="text-xs text-[#64748B]">Riwayat proses dari pemesanan hingga verifikasi</p>
              </div>
              <span class="text-[#00685B]">${Icons.history('w-4 h-4')}</span>
            </div>
            <ol class="space-y-4">
              ${(trx.history || [])
                .map(
                  (h) => `
                <li class="flex items-start gap-3">
                  <span class="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    h.status === 'success' ? 'bg-[#E6F6EF] text-[#006947]' : h.status === 'pending' ? 'bg-[#FEF5E4] text-[#B45309]' : 'bg-[#FFDAD6] text-[#BA1A1A]'
                  }">
                    ${h.status === 'success' ? Icons.checkCircle('w-3.5 h-3.5') : h.status === 'pending' ? Icons.clock('w-3.5 h-3.5') : Icons.xCircle('w-3.5 h-3.5')}
                  </span>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-semibold text-[#131B2E]">${escapeHtml(h.label)}</p>
                    <p class="text-xs text-[#64748B]">${formatDate(h.time, true)}</p>
                  </div>
                </li>
              `
                )
                .join('')}
            </ol>
            <div class="pt-3 border-t border-[#E2E7FF] flex items-center justify-between text-xs">
              <span class="text-[#64748B] font-semibold">Status Transaksi</span>
              ${renderStatusBadge(trx.status)}
            </div>
          </div>

          <div class="bk-card p-6 bg-[#E6F6EF]/55 border-[#00685B]/15 space-y-2.5">
            <p class="text-sm font-bold text-[#00685B] inline-flex items-center gap-2">
              ${Icons.shieldCheck('w-4 h-4')}
              <span>Keterbukaan &amp; Akuntabilitas</span>
            </p>
            <p class="text-xs text-[#3D4946] leading-relaxed">
              Demi menjaga transparansi dan integritas publik, seluruh transaksi donasi yang telah sukses tercatat secara permanen dan real-time dalam buku kas terbuka BerbagiKita.
            </p>
            <a href="#/campaigns/${trx.campaign.id}" class="inline-flex items-center gap-1 text-xs font-bold text-[#00685B] hover:underline">
              <span>Pelajari Tata Kelola Dana Donasi</span>
              ${Icons.arrowRight('w-3.5 h-3.5')}
            </a>
          </div>

          <div class="bk-card p-6 space-y-3 no-print">
            <div class="flex items-start gap-3">
              <span class="w-9 h-9 rounded-full bg-[#F2F3FF] text-[#00685B] flex items-center justify-center shrink-0">
                ${Icons.helpCircle('w-5 h-5')}
              </span>
              <div>
                <p class="text-sm font-bold text-[#131B2E]">Butuh Bantuan Transaksi?</p>
                <p class="text-xs text-[#3D4946] mt-0.5">Tim Dukungan Donatur siap membantu Anda 24/7.</p>
              </div>
            </div>
            ${trx.status === 'pending' ? `
              <a href="#/payment/${escapeHtml(trx.id)}" class="bk-btn bk-btn-secondary w-full">Lanjutkan Pembayaran</a>
            ` : ''}
            <button type="button" id="contact-support-btn" class="bk-btn bk-btn-soft w-full text-sm">
              <span>Hubungi Dukungan Donatur</span>
            </button>
            <a href="#/donation-history" class="bk-btn bk-btn-primary w-full text-sm">
              <span>Kembali ke Riwayat Donasi</span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  `;

  root.innerHTML = renderPublicLayout({ activePath: '/donation-history', contentHtml });
  bindPublicLayout(root);

  root.querySelector('#print-detail-btn')?.addEventListener('click', () => window.print());

  root.querySelector('#copy-detail-ref')?.addEventListener('click', () => {
    copyText(trx.id).then(() => {
      showToast({ title: 'Disalin', message: `Kode ${trx.id} disalin.`, type: 'success' });
    });
  });

  root.querySelector('#copy-receipt-link-btn')?.addEventListener('click', () => {
    copyText(window.location.href).then(() => {
      showToast({ title: 'Tautan Kwitansi Disalin', message: 'Tautan bukti donasi siap dibagikan.', type: 'success' });
    });
  });

  root.querySelector('#share-campaign-detail-btn')?.addEventListener('click', () => {
    const campaignUrl = `${window.location.origin}/#/campaigns/${trx.campaign.id}`;
    copyText(campaignUrl).then(() => {
      showToast({ title: 'Tautan Kampanye Disalin', message: 'Ajak teman Anda ikut berdonasi!', type: 'success' });
    });
  });

  root.querySelector('#contact-support-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Dukungan Donatur 24/7',
      maxWidth: 'max-w-md',
      contentHtml: `
        <div class="space-y-4 text-sm text-[#3D4946]">
          <p>Untuk pertanyaan terkait transaksi <strong class="text-[#131B2E]">${escapeHtml(trx.id)}</strong>, hubungi kami:</p>
          <div class="rounded-xl bg-[#F2F3FF] p-4 space-y-1.5 text-xs">
            <p><strong class="text-[#131B2E]">Email:</strong> peduli@berbagikita.id</p>
            <p><strong class="text-[#131B2E]">Telepon:</strong> (021) 5088-2026</p>
          </div>
          <div class="flex justify-end">
            <button type="button" data-modal-close class="bk-btn bk-btn-primary bk-btn-sm">Tutup</button>
          </div>
        </div>
      `,
    });
  });
}