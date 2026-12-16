/**
 * Utilitas pemformatan, validasi, ekspor CSV, dan keamanan HTML.
 */

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return 'Rp' + new Intl.NumberFormat('id-ID').format(Math.round(num));
}

export function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(Number(value) || 0);
}

export function formatDate(isoString, includeTime = false) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  const options = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  };
  return new Intl.DateTimeFormat('id-ID', options).format(date);
}

export function formatDateInput(isoString) {
  if (!isoString) return '';
  return String(isoString).slice(0, 10);
}

export function getDaysRemaining(deadlineString) {
  if (!deadlineString) return 0;
  const now = new Date();
  const target = new Date(deadlineString);
  target.setHours(23, 59, 59, 999);
  const diffMs = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s-]/g, '');
  return /^(\+62|62|0)8[1-9][0-9]{7,11}$/.test(cleaned);
}

export function maskDonorName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'Donatur';
  if (parts.length === 1) {
    const word = parts[0];
    return word.length <= 2 ? `${word[0] || 'D'}***` : `${word.slice(0, 2)}***`;
  }
  return `${parts[0]} ${parts.slice(1).map((part) => `${part[0]}.`).join(' ')}`;
}

export function getInitials(name) {
  const parts = String(name || 'BK')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'BK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (cell) => {
    let str = cell === null || cell === undefined ? '' : String(cell);
    // Cegah CSV/formula injection: sel teks yang diawali = + - @ dianggap rumus oleh Excel.
    if (typeof cell === 'string' && /^[=+\-@\t\r]/.test(str)) str = `'${str}`;
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  // Tambahkan UTF-8 BOM agar Excel Indonesia membuka karakter dengan benar
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  return Promise.resolve();
}