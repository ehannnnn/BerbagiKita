import { bindNavbarEvents, renderNavbar } from '../components/Navbar.js';
import { renderFooter } from '../components/Footer.js';

export function renderPublicLayout({ activePath = '/', contentHtml = '' } = {}) {
  return `
    <div class="min-h-screen flex flex-col bg-[#FAF8FF]">
      ${renderNavbar(activePath)}
      <main class="flex-1">
        ${contentHtml}
      </main>
      ${renderFooter()}
    </div>
  `;
}

export function bindPublicLayout(root = document) {
  bindNavbarEvents(root);
}
