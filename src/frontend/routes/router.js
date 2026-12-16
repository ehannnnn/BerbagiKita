/**
 * Router SPA BerbagiKita
 * Mendukung hash routing (#/...) secara penuh di server statis apa pun
 * serta sinkron dengan pathname jika diakses langsung via rewrite/Caddy.
 */

const routes = [];

export function registerRoute(pattern, handler) {
  const paramNames = [];
  const regexStr = pattern
    .replace(/\/+$/, '')
    .replace(/:([^/]+)/g, (_, key) => {
      paramNames.push(key);
      return '([^/]+)';
    });
  const regex = new RegExp(`^${regexStr || '/'}$`);
  routes.push({ pattern, regex, paramNames, handler });
}

export function getCurrentRoute() {
  const hash = window.location.hash;
  let fullPath = '/';

  if (hash && hash.startsWith('#')) {
    fullPath = hash.slice(1) || '/';
  } else if (window.location.pathname && window.location.pathname !== '/' && !window.location.pathname.endsWith('.html')) {
    fullPath = window.location.pathname + window.location.search;
  }

  const [rawPath, rawQuery = ''] = fullPath.split('?');
  const path = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(rawQuery);
  return { path, query };
}

export function navigate(to) {
  const target = to.startsWith('/') ? to : `/${to}`;
  if (window.location.hash === `#${target}`) {
    resolveRoute();
    return;
  }
  window.location.hash = `#${target}`;
}

const LOADING_HTML = `
  <div class="min-h-[60vh] flex items-center justify-center" role="status" aria-live="polite">
    <div class="flex flex-col items-center gap-3 text-sm text-[#526071]">
      <span class="w-9 h-9 rounded-full border-4 border-[#E2E7FF] border-t-[#00685B] animate-spin"></span>
      <span>Memuat data...</span>
    </div>
  </div>
`;

function errorHtml(message) {
  const safe = String(message || 'Terjadi kesalahan.')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `
    <div class="min-h-[60vh] flex items-center justify-center px-4">
      <div class="max-w-md text-center space-y-4">
        <h1 class="text-xl font-extrabold text-[#131B2E]">Halaman Tidak Dapat Dimuat</h1>
        <p class="text-sm text-[#3D4946]">${safe}</p>
        <button type="button" id="route-retry-btn" class="bk-btn bk-btn-primary">Coba Lagi</button>
      </div>
    </div>
  `;
}

// Setiap render memakai kontainer sendiri. Jika pengguna sudah berpindah halaman
// saat data masih dimuat, hasil render lama masuk ke kontainer yang sudah dilepas
// dari DOM (tidak menimpa halaman baru).
let renderSeq = 0;

function runHandler(handler, root, ctx) {
  const seq = ++renderSeq;
  const view = document.createElement('div');
  view.style.display = 'contents';
  view.innerHTML = LOADING_HTML;
  root.replaceChildren(view);

  const showError = (error) => {
    if (seq !== renderSeq) return;
    console.error(error);
    view.innerHTML = errorHtml(error?.message);
    view.querySelector('#route-retry-btn')?.addEventListener('click', resolveRoute);
  };

  try {
    const result = handler({ ...ctx, root: view });
    if (result && typeof result.then === 'function') result.catch(showError);
  } catch (error) {
    showError(error);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function resolveRoute() {
  const { path, query } = getCurrentRoute();
  const root = document.getElementById('app');
  if (!root) return;

  for (const r of routes) {
    const match = path.match(r.regex);
    if (match) {
      const params = {};
      r.paramNames.forEach((name, idx) => {
        params[name] = decodeURIComponent(match[idx + 1]);
      });
      runHandler(r.handler, root, { path, params, query });
      return;
    }
  }

  // Fallback jika route tidak dikenal -> arahkan ke Beranda
  const home = routes.find((r) => r.pattern === '/');
  if (home) runHandler(home.handler, root, { path: '/', params: {}, query });
}

export function initRouter() {
  window.addEventListener('hashchange', resolveRoute);
  window.addEventListener('popstate', resolveRoute);

  // Normalisasi jika user membuka root tanpa hash
  if (!window.location.hash && (window.location.pathname === '/' || window.location.pathname.endsWith('index.html'))) {
    window.history.replaceState(null, '', '#/');
  }

  resolveRoute();
}