import { escapeHtml, getInitials } from '../assets/js/utils.js';
import { getCurrentUser, logoutUser } from '../data/store.js';
import { navigate } from '../routes/router.js';
import { Icons } from './Icons.js';
import { renderLogo } from './Logo.js';
import { showToast } from './Modal.js';

/**
 * Public Navbar sesuai desain Figma BerbagiKita
 */
export function renderNavbar(activePath = '/') {
  const user = getCurrentUser();
  const isHome = activePath === '/';
  const isCampaigns = activePath.startsWith('/campaigns') || activePath.startsWith('/donate');
  const isHistory = activePath.startsWith('/donation-history');

  const navLinkClass = (active) =>
    `px-4 py-2 rounded-full text-[15px] font-semibold transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#00685B] text-white shadow-xs'
        : 'text-[#3D4946] hover:text-[#00685B] hover:bg-[#F2F3FF]'
    }`;

  return `
    <header class="sticky top-0 z-40 bg-[#FAF8FF]/95 backdrop-blur-md border-b border-[#BCC9C5]/30 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div class="bk-container h-[76px] flex items-center justify-between gap-6">
        <div class="flex items-center gap-8 lg:gap-10">
          ${renderLogo({ href: '#/', size: 'md', subtitle: '' })}

          <nav class="hidden md:flex items-center gap-2" aria-label="Navigasi utama">
            <a href="#/" class="${navLinkClass(isHome)}">Beranda</a>
            <a href="#/campaigns" class="${navLinkClass(isCampaigns)}">Kampanye</a>
            ${user?.role === 'donatur' ? `<a href="#/donation-history" class="${navLinkClass(isHistory)}">Riwayat Donasi</a>` : ''}
            ${user?.role === 'pengelola' ? `<a href="#/admin/dashboard" class="px-4 py-2 rounded-full text-[15px] font-semibold text-[#00685B] bg-[#E0F3EC]/70 hover:bg-[#E0F3EC] transition-colors whitespace-nowrap">Dashboard Admin</a>` : ''}
          </nav>
        </div>

        <div class="hidden md:flex items-center gap-3">
          ${user ? `
            <div class="flex items-center gap-3">
              <a href="${user.role === 'pengelola' ? '#/admin/dashboard' : '#/donation-history'}" class="flex items-center gap-3 py-1.5 px-3 rounded-full hover:bg-[#F2F3FF] transition-colors border border-transparent hover:border-[#E2E7FF]">
                <span class="w-9 h-9 rounded-full bg-[#00685B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  ${escapeHtml(getInitials(user.name))}
                </span>
                <span class="text-left leading-tight">
                  <span class="block text-sm font-bold text-[#131B2E] max-w-[155px] truncate">${escapeHtml(user.name)}</span>
                  <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-[#006947]">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#006947]"></span>
                    ${user.role === 'pengelola' ? 'Pengelola' : 'Donatur'}
                  </span>
                </span>
              </a>
              <button type="button" id="navbar-logout-btn" class="bk-btn bk-btn-outline bk-btn-sm">
                ${Icons.logout('w-4 h-4')}
                <span>Keluar</span>
              </button>
            </div>
          ` : `
            <a href="#/login" class="bk-btn bk-btn-outline bk-btn-sm px-5">Masuk</a>
            <a href="#/register" class="bk-btn bk-btn-primary bk-btn-sm px-5">Daftar</a>
          `}
        </div>

        <button
          type="button"
          id="mobile-menu-toggle"
          aria-label="Buka menu navigasi"
          aria-expanded="false"
          class="md:hidden w-10 h-10 rounded-xl border border-[#E2E7FF] bg-white text-[#131B2E] flex items-center justify-center hover:bg-[#F2F3FF] transition-colors"
        >
          ${Icons.menu('w-5 h-5')}
        </button>
      </div>

      <!-- Menu Mobile -->
      <div id="mobile-nav-drawer" class="hidden md:hidden border-t border-[#E2E7FF] bg-white">
        <div class="bk-container py-4 space-y-1.5">
          <a href="#/" class="block px-4 py-2.5 rounded-xl text-sm font-semibold ${isHome ? 'bg-[#00685B] text-white' : 'text-[#3D4946]'}">Beranda</a>
          <a href="#/campaigns" class="block px-4 py-2.5 rounded-xl text-sm font-semibold ${isCampaigns ? 'bg-[#00685B] text-white' : 'text-[#3D4946]'}">Kampanye</a>
          ${user?.role === 'donatur' ? `
            <a href="#/donation-history" class="block px-4 py-2.5 rounded-xl text-sm font-semibold ${isHistory ? 'bg-[#00685B] text-white' : 'text-[#3D4946]'}">Riwayat Donasi</a>
          ` : ''}
          ${user?.role === 'pengelola' ? `
            <a href="#/admin/dashboard" class="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#00685B] bg-[#E0F3EC]/60">Dashboard Admin</a>
          ` : ''}
          <div class="pt-3 mt-3 border-t border-[#E2E7FF] flex flex-col gap-2">
            ${user ? `
              <div class="flex items-center justify-between px-2 py-1">
                <div class="flex items-center gap-2.5">
                  <span class="w-9 h-9 rounded-full bg-[#00685B] text-white font-bold text-xs flex items-center justify-center">
                    ${escapeHtml(getInitials(user.name))}
                  </span>
                  <div>
                    <p class="text-sm font-bold text-[#131B2E]">${escapeHtml(user.name)}</p>
                    <p class="text-xs font-semibold text-[#00685B]">${user.role === 'pengelola' ? 'Pengelola' : 'Donatur'}</p>
                  </div>
                </div>
                <button type="button" id="mobile-logout-btn" class="bk-btn bk-btn-outline bk-btn-sm">Keluar</button>
              </div>
            ` : `
              <div class="grid grid-cols-2 gap-2">
                <a href="#/login" class="bk-btn bk-btn-outline bk-btn-sm">Masuk</a>
                <a href="#/register" class="bk-btn bk-btn-primary bk-btn-sm">Daftar</a>
              </div>
            `}
          </div>
        </div>
      </div>
    </header>
  `;
}

export function bindNavbarEvents(root = document) {
  const toggleBtn = root.querySelector('#mobile-menu-toggle');
  const drawer = root.querySelector('#mobile-nav-drawer');
  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      const isHidden = drawer.classList.contains('hidden');
      drawer.classList.toggle('hidden', !isHidden);
      toggleBtn.setAttribute('aria-expanded', String(isHidden));
      toggleBtn.innerHTML = isHidden ? Icons.close('w-5 h-5') : Icons.menu('w-5 h-5');
    });
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.classList.add('hidden');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.innerHTML = Icons.menu('w-5 h-5');
      });
    });
  }

  const handleLogout = async () => {
    await logoutUser();
    showToast({ title: 'Berhasil Keluar', message: 'Sesi Anda telah diakhiri.', type: 'info' });
    navigate('/login');
  };

  root.querySelector('#navbar-logout-btn')?.addEventListener('click', handleLogout);
  root.querySelector('#mobile-logout-btn')?.addEventListener('click', handleLogout);
}