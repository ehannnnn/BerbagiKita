import { renderLogo } from './Logo.js';
import { Icons } from './Icons.js';

/**
 * Footer Terang Konsisten sesuai desain Figma BerbagiKita (#F2F3FF)
 */
export function renderFooter() {
  return `
    <footer class="bg-[#F2F3FF] border-t border-[#BCC9C5]/40 mt-16 no-print">
      <div class="bk-container py-10 lg:py-12">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div class="lg:col-span-5 space-y-3.5">
            ${renderLogo({ href: '#/', size: 'sm', subtitle: '' })}
            <p class="text-sm text-[#3D4946] leading-relaxed max-w-md">
              Wadah urun dana sosial dan kemanusiaan berbasis gotong royong dengan komitmen transparansi penuh dan integritas terpercaya bagi seluruh masyarakat Indonesia.
            </p>
            <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EAEDFF] text-xs font-medium text-[#3D4946]">
              ${Icons.info('w-4 h-4 text-[#00685B] shrink-0')}
              <span>Simulasi &ndash; tidak ada uang sungguhan yang diproses.</span>
            </div>
          </div>

          <div class="lg:col-span-3 space-y-3">
            <h3 class="text-sm font-bold text-[#131B2E]">Navigasi Cepat</h3>
            <ul class="space-y-2 text-sm text-[#3D4946]">
              <li><a href="#/campaigns" class="hover:text-[#00685B] transition-colors">Katalog Kampanye</a></li>
              <li><a href="#/donation-history" class="hover:text-[#00685B] transition-colors">Laporan Donasi Saya</a></li>
              <li><a href="#/?section=tentang-kami" class="hover:text-[#00685B] transition-colors">Tentang Kami &amp; Misi</a></li>
              <li><a href="#/admin/dashboard" class="hover:text-[#00685B] transition-colors">Portal Pengelola / Admin</a></li>
            </ul>
          </div>

          <div class="lg:col-span-4 space-y-3">
            <h3 class="text-sm font-bold text-[#131B2E]">Integritas &amp; Kebijakan</h3>
            <ul class="space-y-2 text-sm text-[#3D4946]">
              <li><a href="#/campaigns" class="hover:text-[#00685B] transition-colors">Laporan Penyaluran Dana</a></li>
              <li><a href="#/register" class="hover:text-[#00685B] transition-colors">Syarat &amp; Ketentuan</a></li>
              <li><a href="#/login" class="hover:text-[#00685B] transition-colors">Kebijakan Privasi</a></li>
              <li><a href="#/admin/reports" class="hover:text-[#00685B] transition-colors">Transparansi &amp; Akuntabilitas</a></li>
            </ul>
          </div>
        </div>

        <div class="mt-8 pt-5 border-t border-[#BCC9C5]/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#3D4946]">
          <p>&copy; 2026 BerbagiKita Platform Gotong Royong Indonesia. Seluruh hak cipta dilindungi.</p>
          <p>Sistem Simulasi Aman &bull; Gotong Royong Membangun Negeri</p>
        </div>
      </div>
    </footer>
  `;
}
