import { bindAdminSidebarEvents, renderAdminChrome } from '../components/AdminSidebar.js';

export function renderAdminLayout({ activePath, title, breadcrumbs = [], contentHtml = '' } = {}) {
  return renderAdminChrome({ activePath, title, breadcrumbs, contentHtml });
}

export function bindAdminLayout(root = document) {
  bindAdminSidebarEvents(root);
}
