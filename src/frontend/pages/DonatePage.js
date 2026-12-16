import { escapeHtml, formatRupiah, getDaysRemaining, isValidEmail, isValidPhone } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import {
  clearFormErrors,
  renderButton,
  renderEmptyState,
  renderInputField,
  renderTextarea,
  setFieldError,
} from '../components/UI.js';
import { createDonationTransaction, getCampaignById, getCurrentUser } from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';
import { navigate } from '../routes/router.js';

const PRESET_CARDS = [
  { amount: 10000, label: 'Rp10.000', sub: 'Paket Kebaikan Dasar' },
  { amount: 25000, label: 'Rp25.000', sub: 'Dukungan Program' },
  { amount: 50000, label: 'Rp50.000', sub: 'Pilihan Populer', favorite: true },
  { amount: 100000, label: 'Rp100.000', sub: 'Kontribusi Penuh' },
  { amount: 250000, label: 'Rp250.000', sub: 'Gotong Royong Utama' },
];

export function renderDonatePage({ root, params }) {
  const campaign = getCampaignById(params.campaignId);
  const user = getCurrentUser();

  if (!campaign) {
    root.innerHTML = renderPublicLayout({
      activePath: '/campaigns',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Kampanye Tidak Ditemukan',
            description: 'Kampanye tujuan donasi tidak ditemukan.',
            actionLabel: 'Cari Kampanye Lain',
            actionHref: '#/campaigns',
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  // BR-02: pengguna wajib login untuk berdonasi.
  if (!user) {
    root.innerHTML = renderPublicLayout({
      activePath: '/campaigns',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Masuk untuk Berdonasi',
            description: 'Anda harus masuk sebagai Donatur terlebih dahulu sebelum mengisi formulir donasi.',
            actionLabel: 'Masuk sebagai Donatur',
            actionHref: '#/login',
            icon: Icons.lock('w-7 h-7'),
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  // Matriks hak akses: Pengelola tidak dapat mengisi formulir donasi.
  if (user.role !== 'donatur') {
    root.innerHTML = renderPublicLayout({
      activePath: '/campaigns',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Pengelola Tidak Dapat Berdonasi',
            description: 'Akun Pengelola hanya dapat membuat dan mengelola kampanye serta memantau transaksi pada kampanyenya sendiri.',
            actionLabel: 'Kembali ke Dashboard Pengelola',
            actionHref: '#/admin/dashboard',
            icon: Icons.shieldCheck('w-7 h-7'),
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  if (campaign.status !== 'active') {
    root.innerHTML = renderPublicLayout({
      activePath: '/campaigns',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: campaign.status === 'draft' ? 'Kampanye Belum Aktif' : 'Kampanye Telah Ditutup',
            description:
              campaign.status === 'draft'
                ? 'Kampanye ini masih berstatus draf dan belum menerima donasi publik.'
                : 'Penggalangan dana untuk kampanye ini sudah selesai atau ditutup.',
            actionLabel: 'Lihat Kampanye Aktif',
            actionHref: '#/campaigns',
            icon: Icons.checkCircle('w-7 h-7'),
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  let selectedAmount = 50000;
  const target = Number(campaign.target_amount) || 0;
  const collected = Number(campaign.total_collected) || 0;
  const percent = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const daysLeft = getDaysRemaining(campaign.deadline);

  const contentHtml = `
    <div class="bk-container py-6 sm:py-9">
      <nav class="flex items-center gap-2 text-xs sm:text-sm text-[#64748B] mb-4 overflow-x-auto whitespace-nowrap">
        <a href="#/" class="hover:text-[#00685B]">Beranda</a>
        <span>&rsaquo;</span>
        <a href="#/campaigns/${campaign.id}" class="hover:text-[#00685B]">${escapeHtml(campaign.title)}</a>
        <span>&rsaquo;</span>
        <span class="text-[#131B2E] font-semibold">Formulir Donasi</span>
      </nav>

      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F3EC] text-[#00685B] text-xs font-semibold mb-2">
            <span class="w-1.5 h-1.5 rounded-full bg-[#00685B]"></span>
            Satu Langkah Berbagi Kebaikan
          </span>
          <h1 class="text-2xl sm:text-[32px] font-extrabold text-[#131B2E]">Formulir Donasi</h1>
          <p class="mt-1 text-sm text-[#3D4946]">Salurkan niat baik Anda dengan aman, cepat, dan transparan melalui gotong royong digital.</p>
        </div>
        <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white border border-[#E2E7FF] text-xs">
          <span class="w-8 h-8 rounded-full bg-[#E0F3EC] text-[#00685B] flex items-center justify-center">${Icons.shieldCheck('w-4 h-4')}</span>
          <div>
            <p class="font-bold text-[#131B2E]">Tervalidasi Resmi</p>
            <p class="text-[#64748B]">Transparan &amp; Tercatat</p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-7">
          <form id="donate-form" class="bk-card p-6 sm:p-8 space-y-6" novalidate>
            <!-- 1. Pilih Nominal Donasi -->
            <div class="space-y-3.5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5">
                  <span class="w-6 h-6 rounded-full bg-[#00685B] text-white text-xs font-bold flex items-center justify-center">1</span>
                  <h2 class="text-base font-bold text-[#131B2E]">Pilih Nominal Donasi</h2>
                </div>
                <span class="text-xs text-[#64748B]">Mulai dari Rp10.000</span>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                ${PRESET_CARDS.map((p) => {
                  const active = p.amount === selectedAmount;
                  return `
                    <button
                      type="button"
                      data-preset-amount="${p.amount}"
                      class="relative p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#00685B] text-white border-[#00685B] shadow-sm'
                          : 'bg-[#F2F3FF]/60 text-[#131B2E] border-[#E2E7FF] hover:border-[#00685B]'
                      }"
                    >
                      ${p.favorite ? `<span class="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-[#FEA619] text-[#2A1700] text-[9px] font-extrabold uppercase">Favorit</span>` : ''}
                      <span class="block text-base font-bold">${p.label}</span>
                      <span class="block text-[11px] mt-0.5 ${active ? 'text-white/85' : 'text-[#64748B]'}">${p.sub}</span>
                    </button>
                  `;
                }).join('')}

                <button
                  type="button"
                  id="focus-custom-amount"
                  class="p-3.5 rounded-xl border border-[#E2E7FF] bg-[#F2F3FF]/60 hover:border-[#00685B] text-left flex items-center gap-2 text-sm font-bold text-[#131B2E] cursor-pointer"
                >
                  <span class="text-[#00685B]">${Icons.edit('w-4 h-4')}</span>
                  <span>Nominal Lainnya</span>
                </button>
              </div>

              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label for="custom-amount" class="text-xs font-semibold text-[#131B2E]">
                    Nominal Donasi <span class="text-[#BA1A1A]">*</span>
                  </label>
                  <span class="text-xs text-[#64748B]">Min. donasi Rp10.000</span>
                </div>
                <div class="relative">
                  <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#3D4946]">Rp</span>
                  <input
                    id="custom-amount"
                    type="number"
                    min="10000"
                    step="1000"
                    value="${selectedAmount}"
                    placeholder="Contoh: 150000"
                    class="bk-input pl-10 font-bold text-base text-[#131B2E]"
                  />
                </div>
                <p class="text-xs text-[#BA1A1A] hidden mt-1" data-field-error="custom-amount"></p>
              </div>
            </div>

            <!-- 2. Data Donatur & Pesan -->
            <div class="pt-5 border-t border-[#E2E7FF] space-y-4">
              <div class="flex items-center gap-2.5">
                <span class="w-6 h-6 rounded-full bg-[#00685B] text-white text-xs font-bold flex items-center justify-center">2</span>
                <h2 class="text-base font-bold text-[#131B2E]">Informasi Donatur &amp; Doa</h2>
              </div>

              ${renderInputField({
                id: 'donor-name',
                label: 'Nama Lengkap',
                value: user?.name || '',
                placeholder: 'Masukkan nama Anda',
                required: true,
              })}

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                ${renderInputField({
                  id: 'donor-email',
                  type: 'email',
                  label: 'Email',
                  value: user?.email || '',
                  placeholder: 'nama@email.com',
                  required: true,
                })}

                ${renderInputField({
                  id: 'donor-phone',
                  type: 'tel',
                  label: 'Nomor Telepon / WhatsApp',
                  value: user?.phone || '',
                  placeholder: '0812xxxxxxxx',
                  required: true,
                })}
              </div>

              ${renderTextarea({
                id: 'donor-message',
                label: 'Pesan Dukungan & Doa (Opsional)',
                rows: 3,
                placeholder: 'Tuliskan doa atau kata-kata penyemangat untuk warga dan relawan...',
              })}

              <label class="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F2F3FF] cursor-pointer select-none">
                <div>
                  <span class="block text-sm font-bold text-[#131B2E]">Donasi sebagai Anonim</span>
                  <span class="block text-xs text-[#3D4946] mt-0.5">Identitas Anda ditampilkan sebagai "Hamba Allah / Anonim".</span>
                </div>
                <input id="donor-anonymous" type="checkbox" class="w-5 h-5 accent-[#00685B] rounded cursor-pointer shrink-0" />
              </label>
            </div>

            <div class="pt-1 space-y-2.5">
              ${renderButton({
                type: 'submit',
                label: 'Lanjut ke Pembayaran',
                variant: 'secondary',
                size: 'lg',
                fullWidth: true,
                iconRight: Icons.arrowRight('w-5 h-5'),
              })}
              <div class="flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold text-[#3D4946]">
                <span class="inline-flex items-center gap-1">${Icons.checkCircle('w-3.5 h-3.5 text-[#00685B]')} Pencatatan Real-time</span>
                <span class="inline-flex items-center gap-1">${Icons.shieldCheck('w-3.5 h-3.5 text-[#00685B]')} Terverifikasi Resmi</span>
                <span class="inline-flex items-center gap-1">${Icons.eye('w-3.5 h-3.5 text-[#00685B]')} Transparansi 100%</span>
              </div>
            </div>
          </form>

          <!-- Kotak Pertanyaan Alokasi Donasi (Figma 16:5220) -->
          <div class="mt-4 rounded-2xl bg-[#F2F3FF] border border-[#E2E7FF] p-5 flex items-start gap-3.5">
            <span class="w-9 h-9 rounded-xl bg-white text-[#00685B] flex items-center justify-center shrink-0 shadow-2xs">
              ${Icons.helpCircle('w-5 h-5')}
            </span>
            <div class="space-y-1 text-xs sm:text-sm text-[#3D4946] leading-relaxed">
              <p class="font-bold text-[#131B2E]">Ada Pertanyaan Seputar Alokasi Donasi?</p>
              <p>
                Seluruh dana yang terkumpul disalurkan langsung secara bertahap kepada mitra pelaksana dengan laporan kemajuan berkala di tab <a href="#/campaigns/${campaign.id}" class="font-semibold text-[#00685B] hover:underline">Kabar Terbaru</a>.
              </p>
            </div>
          </div>
        </div>

        <!-- Ringkasan Kampanye & Donasi (Figma right panel) -->
        <aside class="lg:col-span-5 lg:sticky lg:top-[96px] space-y-4">
          <div class="bk-card p-5 sm:p-6 space-y-4">
            <div class="flex items-center justify-between text-xs">
              <span class="px-2.5 py-1 rounded-full bg-[#FEF5E4] text-[#B45309] font-bold">&bull; Kampanye Pilihan</span>
              <span class="text-[#64748B]">${escapeHtml(campaign.manager?.location || 'Indonesia')}</span>
            </div>

            <div class="rounded-xl overflow-hidden aspect-video bg-[#EAEDFF]">
              <img src="${escapeHtml(campaign.image_url)}" alt="${escapeHtml(campaign.title)}" class="w-full h-full object-cover" />
            </div>

            <div>
              <h2 class="text-base sm:text-lg font-bold text-[#131B2E] leading-snug">${escapeHtml(campaign.title)}</h2>
              <p class="mt-1 text-xs text-[#3D4946]">Dikelola oleh <strong class="text-[#131B2E]">${escapeHtml(campaign.manager?.name || 'BerbagiKita')}</strong></p>
            </div>

            <div>
              <div class="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span class="text-[#3D4946]">Terkumpul: <strong class="text-[#131B2E]">${formatRupiah(collected)}</strong></span>
                <span class="text-[#00685B] font-bold">${percent}% Tercapai</span>
              </div>
              <div class="w-full h-2 bg-[#E2E7FF] rounded-full overflow-hidden">
                <div class="h-full bg-[#00685B] rounded-full" style="width: ${percent}%"></div>
              </div>
              <div class="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B]">
                <span>Target: ${formatRupiah(target)}</span>
                <span>${daysLeft} hari tersisa</span>
              </div>
            </div>

            <div class="rounded-xl bg-[#F2F3FF] p-4 space-y-2.5 text-sm">
              <p class="font-bold text-[#131B2E]">Ringkasan Donasi</p>
              <div class="flex items-center justify-between text-xs sm:text-sm">
                <span class="text-[#3D4946]">Donasi Pokok</span>
                <span id="summary-nominal" class="font-bold text-[#131B2E]">${formatRupiah(selectedAmount)}</span>
              </div>
              <div class="flex items-center justify-between text-xs sm:text-sm">
                <span class="text-[#3D4946]">Biaya Operasional Platform (0%)</span>
                <span class="font-bold text-[#00685B]">Rp0</span>
              </div>
              <div class="pt-2.5 border-t border-[#E2E7FF] flex items-center justify-between">
                <span class="text-sm font-bold text-[#131B2E]">Total Pembayaran</span>
                <span id="summary-total" class="text-xl font-extrabold text-[#00685B]">${formatRupiah(selectedAmount)}</span>
              </div>
            </div>

            <div class="rounded-xl bg-[#F2F3FF] p-3.5 text-xs text-[#3D4946] leading-relaxed">
              <strong class="block text-[#131B2E] mb-0.5">Simulasi Edukasi &amp; Purwarupa</strong>
              Transaksi ini merupakan simulasi antarmuka BerbagiKita. Tidak ada pemotongan saldo riil.
            </div>
          </div>
        </aside>
      </div>
    </div>
  `;

  root.innerHTML = renderPublicLayout({ activePath: '/campaigns', contentHtml });
  bindPublicLayout(root);

  const form = root.querySelector('#donate-form');
  const customInput = root.querySelector('#custom-amount');
  const summaryNominal = root.querySelector('#summary-nominal');
  const summaryTotal = root.querySelector('#summary-total');
  const presetBtns = root.querySelectorAll('[data-preset-amount]');

  function updateAmountUI(amount) {
    selectedAmount = Number(amount) || 0;
    const formatted = formatRupiah(Math.max(0, selectedAmount));
    summaryNominal.textContent = formatted;
    summaryTotal.textContent = formatted;

    presetBtns.forEach((btn) => {
      const btnVal = Number(btn.getAttribute('data-preset-amount'));
      const active = btnVal === selectedAmount;
      const subSpan = btn.querySelector('span:last-child');
      btn.className = `relative p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
        active
          ? 'bg-[#00685B] text-white border-[#00685B] shadow-sm'
          : 'bg-[#F2F3FF]/60 text-[#131B2E] border-[#E2E7FF] hover:border-[#00685B]'
      }`;
      if (subSpan) {
        subSpan.className = `block text-[11px] mt-0.5 ${active ? 'text-white/85' : 'text-[#64748B]'}`;
      }
    });
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.getAttribute('data-preset-amount'));
      customInput.value = String(val);
      setFieldError(form, 'custom-amount', '');
      updateAmountUI(val);
    });
  });

  root.querySelector('#focus-custom-amount')?.addEventListener('click', () => {
    customInput.focus();
    customInput.select();
  });

  customInput.addEventListener('input', () => {
    updateAmountUI(customInput.value);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFormErrors(form);

    const amount = Number(customInput.value);
    const name = form.querySelector('#donor-name').value.trim();
    const email = form.querySelector('#donor-email').value.trim();
    const phone = form.querySelector('#donor-phone').value.trim();
    const isAnonymous = form.querySelector('#donor-anonymous').checked;
    const message = form.querySelector('#donor-message').value.trim();

    let valid = true;
    if (!amount || amount < 10000) {
      setFieldError(form, 'custom-amount', 'Nominal minimal donasi adalah Rp10.000. Mohon sesuaikan nominal Anda.');
      valid = false;
    } else if (amount > 1000000000) {
      setFieldError(form, 'custom-amount', 'Nominal maksimal donasi adalah Rp1.000.000.000.');
      valid = false;
    }
    if (!name || name.length < 2) {
      setFieldError(form, 'donor-name', 'Nama donatur wajib diisi.');
      valid = false;
    }
    if (!email || !isValidEmail(email)) {
      setFieldError(form, 'donor-email', 'Masukkan format email yang valid.');
      valid = false;
    }
    if (!phone || !isValidPhone(phone)) {
      setFieldError(form, 'donor-phone', 'Masukkan nomor telepon Indonesia yang valid.');
      valid = false;
    }

    if (!valid) {
      showToast({ title: 'Formulir Belum Lengkap', message: 'Periksa kembali nominal dan data diri Anda.', type: 'error' });
      return;
    }

    const result = createDonationTransaction({
      campaign_id: campaign.id,
      donor_name: name,
      donor_email: email,
      donor_phone: phone,
      amount,
      is_anonymous: isAnonymous,
      message,
    });

    if (!result.ok) {
      showToast({ title: 'Donasi Gagal Dibuat', message: result.message, type: 'error' });
      return;
    }

    navigate(`/payment/${result.transaction.id}`);
  });
}
