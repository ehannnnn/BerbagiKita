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
      r.handler({ root, path, params, query });
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
  }

  // Fallback jika route tidak dikenal -> arahkan ke Beranda
  const home = routes.find((r) => r.pattern === '/');
  if (home) {
    home.handler({ root, path: '/', params: {}, query });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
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
