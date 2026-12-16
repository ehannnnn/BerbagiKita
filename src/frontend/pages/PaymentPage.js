import { copyText, escapeHtml, formatDate, formatRupiah } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { openConfirmDialog, openModal, showToast } from '../components/Modal.js';
import { renderEmptyState } from '../components/UI.js';
import { PAYMENT_METHODS } from '../data/paymentMethods.js';
import {
  completeTransactionPayment,
  getCurrentUser,
  getTransactionById,
} from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';
import { navigate } from '../routes/router.js';

function renderPaymentGate(root, { title, description, actionLabel, actionHref, icon }) {
  root.innerHTML = renderPublicLayout({
    activePath: '/campaigns',
    contentHtml: `
      <div class="bk-container py-16">
        ${renderEmptyState({ title, description, actionLabel, actionHref, icon })}
      </div>
    `,
  });
  bindPublicLayout(root);
}

export async function renderPaymentPage({ root, params }) {
  const user = getCurrentUser();

  // BR-02: pembayaran simulasi hanya untuk Donatur yang sudah login.
  if (!user) {
    renderPaymentGate(root, {
      title: 'Masuk Diperlukan',
      description: 'Anda harus masuk sebagai Donatur untuk melanjutkan pembayaran simulasi.',
      actionLabel: 'Masuk',
      actionHref: '#/login',
      icon: Icons.lock('w-7 h-7'),
    });
    return;
  }
  if (user.role !== 'donatur') {
    renderPaymentGate(root, {
      title: 'Akses Ditolak',
      description: 'Pembayaran simulasi hanya dapat dilakukan oleh Donatur. Pengelola hanya dapat memantau transaksi pada kampanyenya.',
      actionLabel: 'Kembali ke Dashboard Pengelola',
      actionHref: '#/admin/dashboard',
      icon: Icons.shieldCheck('w-7 h-7'),
    });
    return;
  }

  let trx = await getTransactionById(params.transactionId);

  if (!trx) {
    renderPaymentGate(root, {
      title: 'Transaksi Tidak Ditemukan',
      description: 'Kode transaksi tidak valid, sudah dihapus, atau bukan milik akun Anda.',
      actionLabel: 'Lihat Riwayat Donasi',
      actionHref: '#/donation-history',
    });
    return;
  }

  if (trx.status !== 'pending') {
    renderPaymentGate(root, {
      title: 'Transaksi Tidak Dapat Dibayar',
      description:
        trx.status === 'success'
          ? 'Donasi ini sudah berhasil dibayar dan tidak dapat diubah kembali.'
          : 'Transaksi ini sudah tidak berstatus menunggu pembayaran. Silakan buat donasi baru bila ingin berdonasi lagi.',
      actionLabel: 'Lihat Detail Transaksi',
      actionHref: `#/donation-history/${encodeURIComponent(trx.id)}`,
      icon: Icons.info('w-7 h-7'),
    });
    return;
  }

  let selectedMethodId = trx.payment_method || 'QRIS';
  // Batas bayar mengikuti server (BR-10: 24 jam sejak donasi dibuat)
  let remainingSeconds = trx.expires_at
    ? Math.max(0, Math.floor((new Date(trx.expires_at).getTime() - Date.now()) / 1000))
    : 24 * 60 * 60;
  let timerHandle = null;

  function getMethodObj() {
    return PAYMENT_METHODS.find((m) => m.id === selectedMethodId) || PAYMENT_METHODS[0];
  }

  function formatCountdown(secs) {
    const h = Math.floor(secs / 3600);
    const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
    const sec = String(secs % 60).padStart(2, '0');
    return h > 0 ? `${h} jam ${m} menit ${sec} detik` : `${m} menit ${sec} detik`;
  }

  function renderMethodBadges(id) {
    if (id === 'Transfer Bank') {
      return `<div class="hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-[#3D4946]">
        <span class="px-2 py-0.5 rounded bg-white">BCA</span>
        <span class="px-2 py-0.5 rounded bg-white">Mandiri</span>
        <span class="px-2 py-0.5 rounded bg-white">BRI</span>
      </div>`;
    }
    if (id === 'E-Wallet') {
      return `<div class="hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-[#3D4946]">
        <span class="px-2 py-0.5 rounded bg-white">GoPay</span>
        <span class="px-2 py-0.5 rounded bg-white">OVO</span>
        <span class="px-2 py-0.5 rounded bg-white">DANA</span>
      </div>`;
    }
    return `<span class="w-9 h-9 rounded-lg bg-[#E0F3EC] text-[#00685B] flex items-center justify-center shrink-0">${Icons.qrCode('w-5 h-5')}</span>`;
  }

  function renderPaymentDetailsBox(method) {
    return `
      <div class="bk-card p-6 space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-[#131B2E]">
              ${method.id === 'QRIS' ? 'Pindai Kode QRIS Sandbox' : `Instruksi ${escapeHtml(method.label)}`}
            </h2>
            <p class="text-xs text-[#64748B] mt-0.5">${escapeHtml(method.accountLabel)}: <strong class="text-[#131B2E]">${escapeHtml(method.accountNumber)}</strong></p>
          </div>
          <div class="text-right">
            <p class="text-[11px] text-[#64748B]">Nominal Donasi</p>
            <p class="text-xl font-extrabold text-[#00685B]">${formatRupiah(trx.amount)}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center bg-[#F2F3FF] p-5 rounded-2xl">
          ${method.id === 'QRIS' ? `
            <div class="sm:col-span-5 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-[#E2E7FF]">
              <svg id="qris-svg-el" class="w-36 h-36 text-[#131B2E]" viewBox="0 0 120 120" fill="none" aria-label="Kode QRIS Simulasi">
                <rect width="120" height="120" rx="10" fill="#FFFFFF"/>
                <rect x="12" y="12" width="30" height="30" rx="4" stroke="#131B2E" stroke-width="5"/>
                <rect x="20" y="20" width="14" height="14" rx="2" fill="#00685B"/>
                <rect x="78" y="12" width="30" height="30" rx="4" stroke="#131B2E" stroke-width="5"/>
                <rect x="86" y="20" width="14" height="14" rx="2" fill="#00685B"/>
                <rect x="12" y="78" width="30" height="30" rx="4" stroke="#131B2E" stroke-width="5"/>
                <rect x="20" y="86" width="14" height="14" rx="2" fill="#00685B"/>
                <path d="M52 14h8v8h-8zm12 0h6v14h-6zm-12 16h8v12h-8zm14 14h10v8H66zm-52 8h10v8H14zm16 0h16v8H30zm22 0h10v16H52zm16 12h12v8H68zm18-12h20v8H86zm0 16h10v14H86zm14 8h8v20h-8zm-48 8h14v8H52zm20 12h12v14H72zm-18 8h10v8H54z" fill="#131B2E"/>
              </svg>
            </div>
          ` : `
            <div class="sm:col-span-5 bg-white p-4 rounded-xl border border-[#E2E7FF] space-y-2">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-[#00685B]">${escapeHtml(method.bankName)}</p>
              <code class="block text-base sm:text-lg font-extrabold text-[#131B2E] break-all">${escapeHtml(method.accountNumber)}</code>
              <p class="text-[11px] text-[#64748B]">Atas nama BerbagiKita</p>
            </div>
          `}

          <div class="sm:col-span-7 space-y-3">
            <p class="text-xs font-bold text-[#131B2E] uppercase tracking-wider">Panduan Langkah Pembayaran:</p>
            <ol class="space-y-2 text-xs sm:text-sm text-[#3D4946]">
              ${method.instructions
                .map(
                  (step, idx) => `
                <li class="flex items-start gap-2.5">
                  <span class="w-5 h-5 rounded-full bg-[#E0F3EC] text-[#00685B] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
                  <span>${escapeHtml(step)}</span>
                </li>
              `
                )
                .join('')}
            </ol>
            <div class="pt-1 flex flex-wrap items-center gap-2">
              ${method.id === 'QRIS' ? `
                <button type="button" id="download-qr-btn" class="bk-btn bk-btn-soft bk-btn-sm">
                  ${Icons.download('w-4 h-4')}
                  <span>Unduh QR Code</span>
                </button>
              ` : ''}
              <button type="button" id="copy-account-btn" class="bk-btn bk-btn-soft bk-btn-sm">
                ${Icons.copy('w-4 h-4')}
                <span>Salin Kode Tagihan</span>
              </button>
            </div>
          </div>
        </div>

        <div class="rounded-xl bg-[#F2F3FF]/70 p-3.5 flex items-start gap-2.5 text-xs text-[#3D4946]">
          <span class="text-[#00685B] shrink-0 mt-0.5">${Icons.shieldCheck('w-4 h-4')}</span>
          <span><strong>Penyaluran 100% Bebas Biaya Potongan:</strong> Seluruh donasi langsung dicatat pada buku kas kampanye.</span>
        </div>
      </div>
    `;
  }

  function render() {
    const method = getMethodObj();

    const contentHtml = `
      <div class="bk-container py-6 sm:py-9">
        <nav class="flex items-center gap-2 text-xs sm:text-sm text-[#64748B] mb-4 overflow-x-auto whitespace-nowrap">
          <a href="#/" class="hover:text-[#00685B]">Beranda</a>
          <span>&rsaquo;</span>
          <a href="#/campaigns/${trx.campaign.id}" class="hover:text-[#00685B]">${escapeHtml(trx.campaign.title)}</a>
          <span>&rsaquo;</span>
          <span class="text-[#131B2E] font-semibold">Pembayaran Simulasi</span>
        </nav>

        <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F3EC] text-[#00685B] text-xs font-semibold mb-2">
              <span class="w-1.5 h-1.5 rounded-full bg-[#00685B]"></span>
              Tahap Terakhir: Selesaikan Kontribusi
            </span>
            <h1 class="text-2xl sm:text-[32px] font-extrabold text-[#131B2E]">Instruksi Pembayaran Donasi</h1>
            <p class="mt-1 text-sm text-[#3D4946]">Pilih kanal simulasi pembayaran untuk menyelesaikan kontribusi gotong royong Anda.</p>
          </div>
          <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white border border-[#E2E7FF] text-xs">
            <span class="text-[#00685B]">${Icons.lock('w-4 h-4')}</span>
            <div>
              <p class="font-bold text-[#131B2E]">Enkripsi Sandbox 256-bit</p>
              <p class="text-[#64748B]">ID Transaksi Terverifikasi</p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- KIRI: Pilih Metode + Detail -->
          <div class="lg:col-span-7 space-y-5">
            <div class="bk-card p-6 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h2 class="text-base font-bold text-[#131B2E]">Pilih Metode Pembayaran (Simulasi)</h2>
                <span class="text-xs text-[#64748B]">Pilihan instan terverifikasi</span>
              </div>

              <div class="space-y-2.5">
                ${PAYMENT_METHODS.map((m) => {
                  const active = m.id === selectedMethodId;
                  return `
                    <button
                      type="button"
                      data-select-method="${escapeHtml(m.id)}"
                      class="w-full p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        active
                          ? 'border-[#00685B] bg-[#F2F3FF] ring-2 ring-[#00685B]/15'
                          : 'border-[#E2E7FF] bg-white hover:border-[#00685B]/60'
                      }"
                    >
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? 'border-[#00685B]' : 'border-[#CBD5E1]'}">
                          ${active ? '<span class="w-2.5 h-2.5 rounded-full bg-[#00685B]"></span>' : ''}
                        </span>
                        <div class="min-w-0">
                          <div class="flex flex-wrap items-center gap-2">
                            <span class="text-sm font-bold text-[#131B2E]">${escapeHtml(m.label)}</span>
                            ${m.id === 'QRIS' ? '<span class="px-2 py-0.5 rounded bg-[#00685B] text-white text-[10px] font-bold uppercase">Direkomendasikan</span>' : ''}
                          </div>
                          <span class="block text-xs text-[#3D4946] mt-0.5">${escapeHtml(m.description)}</span>
                        </div>
                      </div>
                      ${renderMethodBadges(m.id)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            ${renderPaymentDetailsBox(method)}
          </div>

          <!-- KANAN: Rincian Pembayaran & Aksi Simulasi -->
          <aside class="lg:col-span-5 lg:sticky lg:top-[96px] space-y-4">
            <div class="bk-card p-6 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h2 class="text-base font-bold text-[#131B2E]">Rincian Pembayaran</h2>
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF5E4] text-[#B45309] text-xs font-bold">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#FEA619]"></span>
                  Menunggu Pembayaran
                </span>
              </div>

              <div class="rounded-xl bg-[#F2F3FF] p-3.5 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <span class="text-[#00685B]">${Icons.clock('w-5 h-5')}</span>
                  <div>
                    <p class="text-[11px] text-[#64748B]">Batas Waktu Transaksi</p>
                    <p id="payment-timer" class="text-sm font-bold text-[#131B2E]">${formatCountdown(remainingSeconds)}</p>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full bg-white text-xs font-semibold text-[#131B2E]">Simulasi</span>
              </div>

              <div class="rounded-xl bg-[#F2F3FF] p-3.5 flex items-center gap-3">
                <img src="${escapeHtml(trx.campaign.image_url)}" alt="${escapeHtml(trx.campaign.title)}" class="w-12 h-12 rounded-lg object-cover shrink-0" />
                <div class="min-w-0">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[#00685B]">${escapeHtml(trx.campaign.category?.name || 'Sosial')}</p>
                  <p class="text-sm font-bold text-[#131B2E] line-clamp-1">${escapeHtml(trx.campaign.title)}</p>
                  <p class="text-[11px] text-[#3D4946]">${trx.is_anonymous ? 'Anonim' : escapeHtml(trx.donor_name)}</p>
                </div>
              </div>

              <div class="space-y-2.5 text-sm border-y border-[#E2E7FF] py-3.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[#3D4946]">Nomor Referensi</span>
                  <div class="flex items-center gap-1.5">
                    <code class="text-xs font-bold text-[#131B2E]">${escapeHtml(trx.id)}</code>
                    <button type="button" id="copy-trx-id-btn" class="text-[#64748B] hover:text-[#00685B] cursor-pointer" title="Salin Kode">
                      ${Icons.copy('w-3.5 h-3.5')}
                    </button>
                  </div>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[#3D4946]">Tanggal Pembuatan</span>
                  <span class="font-medium text-[#131B2E]">${formatDate(trx.created_at, true)}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[#3D4946]">Donasi Pokok</span>
                  <span class="font-semibold text-[#131B2E]">${formatRupiah(trx.amount)}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[#3D4946]">Biaya Platform BerbagiKita</span>
                  <span class="font-bold text-[#00685B]">Rp0 (Gratis)</span>
                </div>
              </div>

              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-[#131B2E]">Total Pembayaran</span>
                <span class="text-2xl font-extrabold text-[#00685B]">${formatRupiah(trx.amount)}</span>
              </div>

              <div class="space-y-2.5 pt-1">
                <button type="button" id="confirm-paid-btn" class="bk-btn bk-btn-primary w-full">
                  ${Icons.checkCircle('w-4 h-4')}
                  <span>Saya Sudah Membayar</span>
                </button>
                <button type="button" id="cancel-payment-btn" class="bk-btn w-full bg-[#FFDAD6]/70 text-[#93000A] hover:bg-[#FFDAD6]">
                  ${Icons.xCircle('w-4 h-4')}
                  <span>Batalkan Transaksi</span>
                </button>
                <a href="#/campaigns/${trx.campaign.id}" class="block text-center text-xs font-semibold text-[#3D4946] hover:text-[#00685B] underline pt-1">
                  Batalkan donasi dan kembali ke kampanye
                </a>
                <div class="pt-3 mt-2 border-t border-[#E2E7FF] text-center">
                  <button type="button" id="payment-support-btn" class="inline-flex items-center gap-1.5 text-xs text-[#3D4946] hover:text-[#00685B] cursor-pointer">
                    ${Icons.helpCircle('w-4 h-4 text-[#00685B]')}
                    <span>Butuh bantuan konfirmasi? <strong class="text-[#00685B] underline">Dukungan Donatur 24/7</strong></span>
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    root.innerHTML = renderPublicLayout({ activePath: '/campaigns', contentHtml });
    bindPublicLayout(root);

    root.querySelectorAll('[data-select-method]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMethodId = btn.getAttribute('data-select-method');
        trx = { ...trx, payment_method: selectedMethodId }; // metode dikirim ke server saat konfirmasi bayar
        clearInterval(timerHandle);
        render();
      });
    });

    root.querySelector('#copy-account-btn')?.addEventListener('click', () => {
      const number = getMethodObj().accountNumber;
      copyText(number).then(() => {
        showToast({ title: 'Berhasil Disalin', message: `Kode pembayaran ${number} disalin.`, type: 'success' });
      });
    });

    root.querySelector('#download-qr-btn')?.addEventListener('click', () => {
      const svgEl = root.querySelector('#qris-svg-el');
      if (!svgEl) return;
      const svgData = new XMLSerializer().serializeToString(svgEl);
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `qris-berbagikita-${trx.id}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast({ title: 'QR Code Diunduh', message: `Gambar QRIS (${trx.id}) berhasil diunduh.`, type: 'success' });
      };
      img.src = url;
    });

    root.querySelector('#payment-support-btn')?.addEventListener('click', () => {
      openModal({
        title: 'Dukungan Donatur 24/7',
        maxWidth: 'max-w-md',
        contentHtml: `
          <div class="space-y-4 text-sm text-[#3D4946]">
            <p class="leading-relaxed">
              Mengalami kendala saat konfirmasi pembayaran untuk kode transaksi <strong class="text-[#131B2E]">${escapeHtml(trx.id)}</strong>? Tim Layanan Donatur BerbagiKita siap membantu Anda 24 jam.
            </p>
            <div class="rounded-xl bg-[#F2F3FF] p-4 space-y-2 text-xs">
              <p><strong class="text-[#131B2E]">Email Bantuan:</strong> peduli@berbagikita.id</p>
              <p><strong class="text-[#131B2E]">Hotline / WhatsApp:</strong> (021) 5088-2026 / 0812-8800-2026</p>
              <p><strong class="text-[#131B2E]">Catatan Simulasi:</strong> Tekan tombol <em>Saya Sudah Membayar</em> untuk langsung memverifikasi pembayaran simulasi Anda.</p>
            </div>
            <div class="flex justify-end">
              <button type="button" data-modal-close class="bk-btn bk-btn-primary bk-btn-sm">Mengerti</button>
            </div>
          </div>
        `,
      });
    });

    root.querySelector('#copy-trx-id-btn')?.addEventListener('click', () => {
      copyText(trx.id).then(() => {
        showToast({ title: 'Kode Disalin', message: `Kode transaksi ${trx.id} disalin.`, type: 'success' });
      });
    });

    root.querySelector('#confirm-paid-btn')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.innerHTML = `
        <span class="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"></span>
        <span>Memverifikasi Pembayaran...</span>
      `;
      clearInterval(timerHandle);
      setTimeout(async () => {
        const result = await completeTransactionPayment(trx.id, 'success', selectedMethodId);
        if (!result.ok) {
          showToast({ title: 'Pembayaran Gagal Diproses', message: result.message, type: 'error' });
          render();
          return;
        }
        showToast({ title: 'Pembayaran Berhasil', message: 'Terima kasih! Donasi Anda telah tercatat.', type: 'success' });
        navigate(`/payment/success/${trx.id}`);
      }, 850);
    });

    root.querySelector('#cancel-payment-btn')?.addEventListener('click', () => {
      openConfirmDialog({
        title: 'Batalkan Transaksi?',
        message: 'Apakah Anda yakin ingin membatalkan transaksi donasi ini?',
        confirmLabel: 'Ya, Batalkan',
        cancelLabel: 'Lanjutkan Bayar',
        variant: 'danger',
        onConfirm: async () => {
          clearInterval(timerHandle);
          const result = await completeTransactionPayment(trx.id, 'failed', selectedMethodId);
          if (!result.ok) {
            showToast({ title: 'Gagal Membatalkan', message: result.message, type: 'error' });
            render();
            return;
          }
          navigate(`/payment/failed/${trx.id}`);
        },
      });
    });

    timerHandle = setInterval(async () => {
      const timerEl = document.getElementById('payment-timer');
      if (!timerEl) {
        clearInterval(timerHandle);
        return;
      }
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        clearInterval(timerHandle);
        // BR-10: donasi pending yang melewati batas waktu menjadi expired.
        await completeTransactionPayment(trx.id, 'expired', selectedMethodId);
        navigate(`/payment/failed/${trx.id}`);
        return;
      }
      timerEl.textContent = formatCountdown(remainingSeconds);
    }, 1000);
  }

  render();
}