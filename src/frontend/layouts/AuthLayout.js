import { escapeHtml } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { renderLogo } from '../components/Logo.js';

/**
 * Layout Autentikasi Dua Kolom sesuai Figma BerbagiKita (16:4009 & 16:3557)
 * Kiri: Panel Branding & Narasi Hijau Teal Bergradasi
 * Kanan: Area Form Putih di atas latar #FAF8FF + Footer Sandbox Strip
 */
export function renderAuthLayout({
  mode = 'login', // 'login' | 'register'
  topTag = 'Platform Gotong Royong Terpercaya',
  brandTitle = 'Berbagi Kebaikan, Pantau Setiap Donasi.',
  brandDescription = 'Setiap rupiah amanah gotong royong Anda tercatat secara terbuka, terverifikasi berkala, dan dapat dilacak langsung hingga tangan penerima manfaat di seluruh Indonesia.',
  illustrationUrl = '/assets/images/hero-gotong-royong.jpg',
  illustrationAlt = 'Kegiatan gotong royong BerbagiKita',
  rightTopLinkLabel = 'Bantuan Akses',
  rightTopLinkHref = '#/campaigns',
  contentHtml = '',
} = {}) {
  const isRegister = mode === 'register';

  const leftShowcaseCard = isRegister
    ? `
      <div class="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 overflow-hidden shadow-2xl">
        <div class="relative h-52 sm:h-56 overflow-hidden">
          <img src="${escapeHtml(illustrationUrl)}" alt="${escapeHtml(illustrationAlt)}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-[#00685B]/95 via-[#00685B]/35 to-transparent"></div>
          <span class="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[#131B2E] text-xs font-semibold shadow-sm">
            <span class="text-[#00685B]">${Icons.checkCircle('w-3.5 h-3.5')}</span>
            Transparansi 100%
          </span>
          <div class="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="flex -space-x-2">
                <span class="w-8 h-8 rounded-full bg-white text-[#00685B] text-[11px] font-bold flex items-center justify-center ring-2 ring-[#00685B]">AF</span>
                <span class="w-8 h-8 rounded-full bg-[#FFDDB8] text-[#2A1700] text-[11px] font-bold flex items-center justify-center ring-2 ring-[#00685B]">SN</span>
                <span class="w-8 h-8 rounded-full bg-[#83F6E0] text-[#00201B] text-[11px] font-bold flex items-center justify-center ring-2 ring-[#00685B]">84k</span>
              </div>
              <div class="leading-tight">
                <p class="text-sm font-bold text-white">84.200+ Jiwa</p>
                <p class="text-[11px] text-[#83F6E0]">Donatur Aktif Berkelanjutan</p>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded bg-[#FEA619] text-[#684000] text-[10px] font-bold uppercase tracking-wider shrink-0">
              Buku Kas Real-Time
            </span>
          </div>
        </div>
      </div>
    `
    : `
      <div class="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 shadow-2xl space-y-3">
        <div class="rounded-xl overflow-hidden h-48 sm:h-52">
          <img src="${escapeHtml(illustrationUrl)}" alt="${escapeHtml(illustrationAlt)}" class="w-full h-full object-cover" />
        </div>
        <div class="rounded-xl bg-white/15 backdrop-blur-md p-3.5 flex items-center justify-between gap-3 shadow-sm">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-10 h-10 rounded-full bg-[#FEA619]/90 text-[#2A1700] flex items-center justify-center shrink-0">
              ${Icons.wallet('w-5 h-5')}
            </span>
            <div class="min-w-0">
              <p class="text-[11px] font-medium text-[#83F6E0] truncate">Dana Disalurkan Transparan</p>
              <p class="text-base sm:text-lg font-bold text-white truncate">Rp 14.820.500.000+</p>
            </div>
          </div>
          <div class="text-right shrink-0">
            <p class="text-[11px] text-white/75">Donatur Aktif</p>
            <p class="text-sm font-bold text-[#FFDDB8]">84.200+ Jiwa</p>
          </div>
        </div>
      </div>
    `;

  const bottomBadges = isRegister
    ? `
      <div class="grid grid-cols-3 gap-2 rounded-xl bg-white/10 backdrop-blur-xs p-3 text-center">
        <div class="space-y-1">
          <span class="inline-flex justify-center text-[#83F6E0]">${Icons.shieldCheck('w-5 h-5')}</span>
          <p class="text-[11px] leading-tight text-white">Verifikasi Identitas Cepat</p>
        </div>
        <div class="space-y-1">
          <span class="inline-flex justify-center text-[#83F6E0]">${Icons.lock('w-5 h-5')}</span>
          <p class="text-[11px] leading-tight text-white">Privasi Data Terjamin</p>
        </div>
        <div class="space-y-1">
          <span class="inline-flex justify-center text-[#83F6E0]">${Icons.fileText('w-5 h-5')}</span>
          <p class="text-[11px] leading-tight text-white">Pelaporan Buku Kas Terbuka</p>
        </div>
      </div>
    `
    : `
      <div class="flex flex-wrap gap-2.5">
        <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-white">
          <span class="text-[#83F6E0]">${Icons.checkCircle('w-4 h-4')}</span>
          100% Terverifikasi
        </span>
        <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-white">
          <span class="text-[#83F6E0]">${Icons.chart('w-4 h-4')}</span>
          Laporan Real-Time
        </span>
        <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-white">
          <span class="text-[#83F6E0]">${Icons.shieldCheck('w-4 h-4')}</span>
          Privasi Donatur Terlindungi
        </span>
      </div>
    `;

  return `
    <div class="min-h-screen bg-[#FAF8FF] flex flex-col justify-between">
      <div class="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <!-- KOLOM KIRI: PANEL BRANDING GRADASI HIJAU TEAL -->
        <aside
          class="${isRegister ? 'lg:col-span-5' : 'lg:col-span-6'} relative overflow-hidden text-white p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-8"
          style="background-image: linear-gradient(123deg, #00685B 0%, #008373 50%, #006947 100%);"
        >
          <div class="pointer-events-none absolute -left-24 -top-24 w-96 h-96 rounded-full bg-[#83F6E0]/15 blur-3xl"></div>
          <div class="pointer-events-none absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-[#FEA619]/20 blur-3xl"></div>

          <div class="relative z-10 flex flex-wrap items-center justify-between gap-3">
            ${renderLogo({ variant: 'light', href: '#/', size: 'md' })}
            <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold text-white">
              <span class="w-2 h-2 rounded-full bg-[#FFDDB8]"></span>
              ${escapeHtml(topTag)}
            </span>
          </div>

          <div class="relative z-10 space-y-6 my-auto max-w-[512px] mx-auto w-full">
            ${leftShowcaseCard}

            <div class="space-y-2.5">
              <h2 class="text-2xl sm:text-[32px] font-bold leading-tight text-white">
                ${escapeHtml(brandTitle)}
              </h2>
              <p class="text-sm sm:text-base text-white/85 leading-relaxed">
                ${escapeHtml(brandDescription)}
              </p>
            </div>
          </div>

          <div class="relative z-10 max-w-[512px] mx-auto w-full">
            ${bottomBadges}
          </div>
        </aside>

        <!-- KOLOM KANAN: AREA FORM PUTIH -->
        <main class="${isRegister ? 'lg:col-span-7' : 'lg:col-span-6'} bg-[#FAF8FF] p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div class="w-full max-w-[500px] mx-auto">
            <div class="flex items-center justify-between gap-3 mb-6">
              <a href="#/" class="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3D4946] hover:text-[#00685B] transition-colors">
                ${Icons.arrowLeft('w-4 h-4')}
                <span>Kembali ke Beranda</span>
              </a>
              <a href="${rightTopLinkHref}" class="px-3 py-1 rounded-full bg-[#EAEDFF] text-xs font-semibold text-[#00685B] hover:bg-[#DDE2FF] transition-colors">
                ${escapeHtml(rightTopLinkLabel)}
              </a>
            </div>

            <div class="bg-white rounded-2xl p-6 sm:p-8 shadow-[0_20px_35px_-10px_rgba(19,27,46,0.08)] border border-[#E2E7FF]/70">
              ${contentHtml}
            </div>

            <div class="mt-4 rounded-xl bg-[#EAEDFF]/80 px-4 py-2.5 flex items-center gap-2 text-xs text-[#3D4946]">
              <span class="text-[#00685B] shrink-0">${Icons.shieldCheck('w-4 h-4')}</span>
              <span>Mode Simulasi Edukasi &mdash; Tidak ada data kredensial sungguhan yang diproses ke server luar.</span>
            </div>

            <div class="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span>&copy; 2026 BerbagiKita. Gotong Royong Digital Indonesia.</span>
              <span>Syarat &amp; Ketentuan &bull; Privasi</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  `;
}
