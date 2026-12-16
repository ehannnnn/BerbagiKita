import { copyText, escapeHtml, formatDate, formatRupiah, getInitials } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import { renderEmptyState, renderStatusBadge } from '../components/UI.js';
import { getTransactionById } from '../data/store.js';
import { bindAdminLayout, renderAdminLayout } from '../layouts/AdminLayout.js';

export function renderAdminTransactionDetailPage({ root, params }) {
  function draw() {
    const trx = getTransactionById(params.id);

    if (!trx) {
      root.innerHTML = renderAdminLayout({
        activePath: '/admin/transactions',
        title: 'Transaksi Tidak Ditemukan',
        breadcrumbs: [
          { label: 'Pengelola', href: '#/admin/dashboard' },
          { label: 'Transaksi', href: '#/admin/transactions' },
          { label: 'Detail' },
        ],
        contentHtml: renderEmptyState({
          title: 'Transaksi Tidak Ditemukan',
          description: 'Kode transaksi tersebut tidak ditemukan pada data transaksi.',
          actionLabel: 'Kembali ke Daftar Transaksi',
          actionHref: '#/admin/transactions',
        }),
      });
      bindAdminLayout(root);
      return;
    }

    const dotClass = (st) => {
      if (st === 'success') return 'bg-[#006947]';
      if (st === 'pending') return 'bg-[#B45309]';
      if (st === 'expired') return 'bg-[#64748B]';
      return 'bg-[#BA1A1A]';
    };

    const contentHtml = `
      <div class="max-w-5xl space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <a href="#/admin/transactions" class="bk-btn bk-btn-outline bk-btn-sm">
              ${Icons.arrowLeft('w-4 h-4')}
              <span>Kembali ke Daftar Transaksi</span>
            </a>
            ${renderStatusBadge(trx.status)}
          </div>
          <div class="flex items-center gap-2 no-print">
            <button type="button" id="admin-trx-copy" class="bk-btn bk-btn-outline bk-btn-sm cursor-pointer">
              ${Icons.copy('w-4 h-4')}
              <span>Salin Kode Referensi</span>
            </button>
            <button type="button" id="admin-trx-print" class="bk-btn bk-btn-soft bk-btn-sm cursor-pointer">
              ${Icons.printer('w-4 h-4')}
              <span>Cetak Bukti</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- Kolom Kiri: Rincian Lengkap -->
          <div class="lg:col-span-7 space-y-6">
            <div class="bk-card p-6 space-y-5">
              <div class="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E7FF]">
                <div>
                  <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Kode Referensi Transaksi</p>
                  <h2 class="mt-1 text-xl font-extrabold font-mono text-[#131B2E]">${escapeHtml(trx.id)}</h2>
                </div>
                <div class="text-left sm:text-right">
                  <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Total Transaksi Dibayar</p>
                  <p class="mt-1 text-2xl font-extrabold text-[#00685B]">${formatRupiah(trx.amount)}</p>
                </div>
              </div>

              <!-- Rincian Nominal & Potongan (Figma 16:6021) -->
              <div class="rounded-2xl bg-[#F2F3FF] border border-[#E2E7FF] p-4 space-y-2.5 text-sm">
                <div class="flex items-center justify-between">
                  <span class="text-[#3D4946]">Subtotal Donasi</span>
                  <span class="font-semibold text-[#131B2E]">${formatRupiah(trx.amount)}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-[#3D4946]">Biaya Administrasi / Platform</span>
                  <span class="font-semibold text-[#006947]">100% Bebas Potongan &bull; Rp0</span>
                </div>
                <div class="pt-2 border-t border-dashed border-[#BCC9C5]/70 flex items-center justify-between">
                  <span class="font-bold text-[#131B2E]">Dana Diterima Kampanye</span>
                  <span class="text-base font-extrabold text-[#00685B]">${formatRupiah(trx.amount)}</span>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div class="p-4 rounded-xl bg-[#FAF8FF] border border-[#E2E7FF]">
                  <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Informasi Donatur</p>
                  <div class="mt-2.5 flex items-center gap-3">
                    <span class="w-9 h-9 rounded-full bg-[#E0F3EC] text-[#00685B] font-bold text-xs flex items-center justify-center shrink-0">
                      ${escapeHtml(getInitials(trx.is_anonymous ? 'Hamba Allah' : trx.donor_name))}
                    </span>
                    <div class="min-w-0">
                      <p class="font-bold text-[#131B2E] truncate">${escapeHtml(trx.donor_name)}</p>
                      <p class="text-xs text-[#64748B] truncate">${escapeHtml(trx.donor_email)}</p>
                    </div>
                  </div>
                  <p class="mt-2 text-xs text-[#3D4946]">Telepon: ${escapeHtml(trx.donor_phone || '-')}</p>
                  <p class="mt-1 text-xs font-semibold text-[#00685B]">
                    ${trx.is_anonymous ? 'Tampil sebagai Hamba Allah (Anonim) di publik' : 'Nama ditampilkan secara publik'}
                  </p>
                </div>

                <div class="p-4 rounded-xl bg-[#FAF8FF] border border-[#E2E7FF]">
                  <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Metode &amp; Waktu</p>
                  <p class="mt-2 font-bold text-[#131B2E]">${escapeHtml(trx.payment_method)}</p>
                  <p class="text-xs text-[#3D4946] font-mono">${escapeHtml(trx.payment_account || '-')}</p>
                  <p class="mt-2 text-xs text-[#64748B]">Dibuat: ${formatDate(trx.created_at, true)}</p>
                  ${trx.paid_at ? `<p class="text-xs text-[#006947] font-semibold mt-0.5">Terverifikasi: ${formatDate(trx.paid_at, true)}</p>` : ''}
                </div>
              </div>

              <!-- Kampanye Tujuan -->
              <div class="p-4 rounded-xl bg-[#FAF8FF] border border-[#E2E7FF] flex items-center gap-3.5">
                <img src="${escapeHtml(trx.campaign.image_url)}" alt="${escapeHtml(trx.campaign.title)}" class="w-16 h-12 rounded-lg object-cover shrink-0 bg-[#EAEDFF]" />
                <div class="min-w-0 flex-1">
                  <p class="text-[11px] font-bold uppercase tracking-wider text-[#00685B]">${escapeHtml(trx.campaign.category?.name || 'Sosial')}</p>
                  <p class="text-sm font-bold text-[#131B2E] truncate">${escapeHtml(trx.campaign.title)}</p>
                  <p class="text-[11px] text-[#64748B]">ID Kampanye: ${escapeHtml(trx.campaign.code || `CMP-${String(trx.campaign.id).padStart(4, '0')}`)}</p>
                </div>
                <a href="#/campaigns/${trx.campaign.id}" class="bk-btn bk-btn-ghost bk-btn-sm text-xs shrink-0">Lihat Program</a>
              </div>

              ${trx.message ? `
                <div>
                  <p class="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">Pesan / Doa Donatur</p>
                  <p class="text-sm text-[#3D4946] bg-[#FAF8FF] border border-[#E2E7FF] p-3.5 rounded-xl italic">"${escapeHtml(trx.message)}"</p>
                </div>
              ` : ''}

              <div class="pt-3 border-t border-[#E2E7FF] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>Kwitansi Digital Sah &bull; BerbagiKita ID #${escapeHtml(trx.id)}</span>
                <span class="font-semibold text-[#006947]">Audit Trail Aktif</span>
              </div>
            </div>

            <!-- Linimasa Status Transaksi -->
            <div class="bk-card p-6">
              <h3 class="text-base font-bold text-[#131B2E] mb-4">Linimasa Status Transaksi</h3>
              <ol class="space-y-4">
                ${(trx.history || [])
                  .map(
                    (h) => `
                  <li class="flex items-start gap-3">
                    <span class="w-3 h-3 rounded-full mt-1 shrink-0 ${dotClass(h.status)}"></span>
                    <div>
                      <p class="text-sm font-semibold text-[#131B2E]">${escapeHtml(h.label)}</p>
                      <p class="text-xs text-[#64748B]">${formatDate(h.time, true)}</p>
                    </div>
                  </li>
                `
                  )
                  .join('')}
              </ol>
            </div>
          </div>

          <!-- Kolom Kanan: Pemantauan & Akuntabilitas -->
          <aside class="lg:col-span-5 space-y-5">
            <div class="bk-card p-6 space-y-3 no-print">
              <h3 class="text-base font-bold text-[#131B2E]">Pemantauan Transaksi</h3>
              <p class="text-xs text-[#3D4946] leading-relaxed">
                Halaman ini bersifat baca saja untuk Pengelola. Status transaksi dikelola oleh sistem dan Donatur melalui pembayaran simulasi; Pengelola tidak dapat mengubah status pembayaran atau membatalkan donasi.
              </p>
            </div>

            <div class="rounded-2xl bg-[#E0F3EC]/65 border border-[#00685B]/15 p-5 flex items-start gap-3">
              <span class="w-9 h-9 rounded-xl bg-white text-[#00685B] flex items-center justify-center shrink-0">
                ${Icons.shieldCheck('w-4 h-4')}
              </span>
              <div class="text-xs text-[#3D4946] leading-relaxed">
                <p class="font-bold text-[#00685B]">Keterbukaan &amp; Akuntabilitas</p>
                <p class="mt-1">
                  Setiap status transaksi tercatat dalam riwayat audit pengelola dan tersinkronisasi dengan kwitansi digital donatur serta halaman kampanye publik.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    root.innerHTML = renderAdminLayout({
      activePath: '/admin/transactions',
      title: 'Detail Transaksi',
      breadcrumbs: [
        { label: 'Pengelola', href: '#/admin/dashboard' },
        { label: 'Transaksi', href: '#/admin/transactions' },
        { label: trx.id },
      ],
      contentHtml,
    });
    bindAdminLayout(root);

    root.querySelector('#admin-trx-copy')?.addEventListener('click', async () => {
      await copyText(trx.id);
      showToast({ title: 'Kode Referensi Disalin', message: `${trx.id} disalin ke clipboard.`, type: 'success' });
    });

    root.querySelector('#admin-trx-print')?.addEventListener('click', () => {
      window.print();
    });
  }

  draw();
}
