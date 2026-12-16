/**
 * Koleksi ikon SVG seragam (outline 24x24, stroke-width 1.8) untuk BerbagiKita.
 * Menghindari ketergantungan CDN ikon eksternal dan menjaga konsistensi visual.
 */

const BASE = 'fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"';

export const Icons = {
  search: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  heart: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 21s-7-4.5-9.2-8.7C1 8.8 3.2 5 6.8 5c2 0 3.7 1.1 5.2 2.8C13.5 6.1 15.2 5 17.2 5c3.6 0 5.8 3.8 4 7.3C19 16.5 12 21 12 21Z"/></svg>`,
  handHeart: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 2 3l2 2Z"/></svg>`,
  users: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  megaphone: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>`,
  wallet: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
  shieldCheck: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>`,
  checkCircle: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`,
  xCircle: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>`,
  clock: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
  calendar: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>`,
  arrowRight: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  arrowLeft: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
  chevronRight: (cls = 'w-4 h-4') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m9 18 6-6-6-6"/></svg>`,
  chevronLeft: (cls = 'w-4 h-4') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m15 18-6-6 6-6"/></svg>`,
  menu: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>`,
  close: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  eye: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  eyeOff: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.4 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.6 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
  copy: (cls = 'w-4 h-4') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  plus: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
  edit: (cls = 'w-4 h-4') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  trash: (cls = 'w-4 h-4') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  dashboard: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
  folder: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>`,
  tag: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>`,
  receipt: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>`,
  chart: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>`,
  logout: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
  download: (cls = 'w-4 h-4') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
  printer: (cls = 'w-4 h-4') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
  upload: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`,
  bank: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><polygon points="12 2 2 7 22 7 12 2"/><line x1="4" x2="4" y1="10" y2="18"/><line x1="10" x2="10" y1="10" y2="18"/><line x1="14" x2="14" y1="10" y2="18"/><line x1="20" x2="20" y1="10" y2="18"/><line x1="2" x2="22" y1="21" y2="21"/></svg>`,
  smartphone: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></svg>`,
  qrCode: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/></svg>`,
  info: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
  alertCircle: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`,
  alertTriangle: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
  book: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  medical: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>`,
  disaster: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M2 16.1A5 5 0 0 1 5.9 20M2 12.05A9 9 0 0 1 9.95 20M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/><path d="M2 20h.01"/></svg>`,
  social: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" x2="6" y1="1" y2="4"/><line x1="10" x2="10" y1="1" y2="4"/><line x1="14" x2="14" y1="1" y2="4"/></svg>`,
  humanity: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
  leaf: (cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
  history: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
  lock: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  fileText: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`,
  helpCircle: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`,
  home: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  share: (cls = 'w-5 h-5') => `<svg class="${cls}" viewBox="0 0 24 24" ${BASE}><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>`,
};

export function getCategoryIcon(iconKey, cls = 'w-6 h-6') {
  const map = {
    book: Icons.book,
    medical: Icons.medical,
    disaster: Icons.disaster,
    social: Icons.social,
    humanity: Icons.humanity,
    leaf: Icons.leaf,
    heart: Icons.heart,
    users: Icons.users,
  };
  const fn = map[iconKey] || Icons.heart;
  return fn(cls);
}
