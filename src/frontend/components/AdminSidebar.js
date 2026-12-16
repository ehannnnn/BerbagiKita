import { escapeHtml, getInitials } from '../assets/js/utils.js';
import { getCurrentUser, logoutUser } from '../data/store.js';
import { navigate } from '../routes/router.js';
import { Icons } from './Icons.js';
import { renderLogo } from './Logo.js';
import { showToast } from './Modal.js';

/**
 * Sidebar Pengelola/Admin sesuai Figma BerbagiKita
 */
const MENU_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', href: '#/admin/dashboard', match: ['/admin/dashboard'], icon: Icons.dashboard },
  { key: 'campaigns', label: 'Kampanye Saya', href: '#/admin/campaigns', match: ['/admin/campaigns'], icon: Icons.megaphone },
  { key: 'categories', label: 'Kategori', href: '#/admin/categories', match: ['/admin/categories'], icon: Icons.tag },
  { key: 'transactions', label: 'Transaksi', href: '#/admin/transactions', match: ['/admin/transactions'], icon: Icons.receipt },
  { key: 'reports', label: 'Laporan', href: '#/admin/reports', match: ['/admin/reports'], icon: Icons.chart },
];

function renderSidebarContent(activePath) {
  return `
    <div class="flex flex-col h-full bg-white border-r border-[#E2E7FF]">
      <div class="h-[76px] px-5 flex items-center justify-between border-b border-[#E2E7FF] shrink-0">
        ${renderLogo({ href: '#/', size: 'sm', subtitle: 'Pengelola Kampanye' })}
      </div>

      <div class="px-4 py-5 flex-1 overflow-y-auto space-y-1.5">
        <p class="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Menu Utama</p>
        ${MENU_ITEMS.map((item) => {
          const isActive = item.match.some((prefix) => activePath.startsWith(prefix));
          return `
            <a
              href="${item.href}"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-[#00685B] text-white shadow-xs'
                  : 'text-[#3D4946] hover:bg-[#F2F3FF] hover:text-[#00685B]'
              }"
            >
              ${item.icon('w-5 h-5 shrink-0')}
              <span>${escapeHtml(item.label)}</span>
            </a>
          `;
        }).join('')}

        <div class="pt-5 mt-5 border-t border-[#E2E7FF]">
          <a href="#/" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#3D4946] hover:bg-[#F2F3FF] hover:text-[#00685B] transition-colors">
            ${Icons.arrowLeft('w-4 h-4 shrink-0')}
            <span>Lihat Halaman Publik</span>
          </a>
        </div>
      </div>

      <div class="p-4 space-y-3 border-t border-[#E2E7FF] shrink-0">
        <div class="rounded-xl bg-[#F2F3FF] p-3.5 text-xs space-y-1">
          <p class="font-bold text-[#00685B] inline-flex items-center gap-1.5">
            ${Icons.shieldCheck('w-4 h-4')}
            <span>Pengelola Terverifikasi</span>
          </p>
          <p class="text-[#3D4946] leading-relaxed">Akun pengelola gotong royong berlisensi resmi.</p>
        </div>

        <button
          type="button"
          data-admin-logout
          class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6]/45 transition-colors cursor-pointer"
        >
          ${Icons.logout('w-5 h-5 shrink-0')}
          <span>Keluar</span>
        </button>
      </div>
    </div>
  `;
}

export function renderAdminChrome({ activePath, title, breadcrumbs = [], contentHtml }) {
  const user = getCurrentUser();
  if (!user || user.role !== 'pengelola') return '';

  return `
    <div class="min-h-screen bg-[#FAF8FF] flex">
      <aside class="hidden lg:block w-[256px] shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        ${renderSidebarContent(activePath)}
      </aside>

      <div id="admin-mobile-drawer" class="hidden fixed inset-0 z-50 lg:hidden no-print">
        <div class="fixed inset-0 bg-[#131B2E]/50 backdrop-blur-[1px]" data-close-admin-drawer></div>
        <aside class="relative w-[264px] max-w-[85vw] h-full bg-white shadow-2xl z-10">
          ${renderSidebarContent(activePath)}
        </aside>
      </div>

      <div class="flex-1 lg:pl-[256px] min-w-0 flex flex-col bk-admin-main">
        <header class="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#E2E7FF] no-print">
          <div class="px-4 sm:px-6 lg:px-8 h-[76px] flex items-center justify-between gap-4">
            <div class="flex items-center gap-3 min-w-0">
              <button
                type="button"
                id="admin-drawer-open"
                aria-label="Buka menu admin"
                class="lg:hidden w-10 h-10 rounded-xl border border-[#E2E7FF] bg-white text-[#131B2E] flex items-center justify-center hover:bg-[#F2F3FF] shrink-0"
              >
                ${Icons.menu('w-5 h-5')}
              </button>
              <div class="min-w-0">
                ${breadcrumbs.length ? `
                  <nav class="flex items-center gap-1.5 text-xs text-[#64748B] mb-0.5 overflow-x-auto whitespace-nowrap">
                    ${breadcrumbs
                      .map((b, idx) =>
                        idx < breadcrumbs.length - 1
                          ? `<a href="${b.href}" class="hover:text-[#00685B]">${escapeHtml(b.label)}</a><span>&rsaquo;</span>`
                          : `<span class="text-[#00685B] font-semibold">${escapeHtml(b.label)}</span>`
                      )
                      .join('')}
                  </nav>
                ` : ''}
                <h1 class="text-lg sm:text-xl font-bold text-[#131B2E] truncate">${escapeHtml(title)}</h1>
              </div>
            </div>

            <div class="flex items-center gap-3 shrink-0">
              <a href="#/admin/campaigns" class="hidden md:flex items-center gap-2 bg-[#F2F3FF] border border-[#E2E7FF] rounded-full px-3.5 py-1.5 text-xs text-[#64748B] hover:border-[#00685B] transition-colors">
                ${Icons.search('w-4 h-4')}
                <span>Cari kampanye atau transaksi...</span>
              </a>
              <div class="flex items-center gap-2.5 pl-2">
                <div class="hidden sm:block text-right leading-tight">
                  <p class="text-sm font-bold text-[#131B2E]">${escapeHtml(user.name)}</p>
                  <p class="text-xs text-[#00685B] font-medium">Koordinator Pengelola</p>
                </div>
                <div class="w-10 h-10 rounded-full bg-[#00685B] text-white font-bold text-sm flex items-center justify-center shadow-xs">
                  ${escapeHtml(getInitials(user.name))}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          ${contentHtml}
        </main>
      </div>
    </div>
  `;
}

export function bindAdminSidebarEvents(root = document) {
  const drawer = root.querySelector('#admin-mobile-drawer');
  const openBtn = root.querySelector('#admin-drawer-open');
  if (openBtn && drawer) {
    openBtn.addEventListener('click', () => drawer.classList.remove('hidden'));
    drawer.querySelectorAll('[data-close-admin-drawer], a').forEach((el) => {
      el.addEventListener('click', () => drawer.classList.add('hidden'));
    });
  }

  root.querySelectorAll('[data-admin-logout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await logoutUser();
      showToast({ title: 'Logout Berhasil', message: 'Anda telah keluar dari panel pengelola.', type: 'info' });
      navigate('/login');
    });
  });
}