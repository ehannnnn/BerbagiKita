import { escapeHtml } from '../assets/js/utils.js';
import { Icons } from './Icons.js';

/**
 * Komponen UI Reusable BerbagiKita
 */

export function renderButton({
  label,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size = 'md', // 'sm' | 'md' | 'lg'
  type = 'button',
  id = '',
  href = '',
  icon = '',
  iconRight = '',
  disabled = false,
  fullWidth = false,
  attrs = '',
  className = '',
} = {}) {
  const variantMap = {
    primary: 'bk-btn-primary',
    secondary: 'bk-btn-secondary',
    outline: 'bk-btn-outline',
    ghost: 'bk-btn-ghost',
    danger: 'bk-btn-danger',
  };
  const sizeMap = {
    sm: 'bk-btn-sm',
    md: '',
    lg: 'bk-btn-lg',
  };
  const classes = [
    'bk-btn',
    variantMap[variant] || 'bk-btn-primary',
    sizeMap[size] || '',
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = `
    ${icon ? `<span class="inline-flex shrink-0">${icon}</span>` : ''}
    <span>${escapeHtml(label)}</span>
    ${iconRight ? `<span class="inline-flex shrink-0">${iconRight}</span>` : ''}
  `;

  if (href) {
    return `<a ${id ? `id="${id}"` : ''} href="${href}" class="${classes}" ${attrs}>${content}</a>`;
  }
  return `<button ${id ? `id="${id}"` : ''} type="${type}" class="${classes}" ${disabled ? 'disabled' : ''} ${attrs}>${content}</button>`;
}

export function renderInputField({
  id,
  name,
  label,
  type = 'text',
  value = '',
  placeholder = '',
  required = false,
  error = '',
  helper = '',
  disabled = false,
  icon = '',
  togglePassword = false,
  attrs = '',
} = {}) {
  const hasError = Boolean(error);
  const inputName = name || id;
  return `
    <div class="space-y-1.5" data-field-wrap="${escapeHtml(id)}">
      ${label ? `
        <label for="${escapeHtml(id)}" class="block text-sm font-semibold text-[#17243A]">
          ${escapeHtml(label)} ${required ? '<span class="text-[#D94A4A]">*</span>' : ''}
        </label>
      ` : ''}
      <div class="relative">
        ${icon ? `<span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#84909E]">${icon}</span>` : ''}
        <input
          id="${escapeHtml(id)}"
          name="${escapeHtml(inputName)}"
          type="${escapeHtml(type)}"
          value="${escapeHtml(value)}"
          placeholder="${escapeHtml(placeholder)}"
          ${required ? 'required' : ''}
          ${disabled ? 'disabled' : ''}
          class="bk-input ${icon ? 'pl-10' : ''} ${togglePassword ? 'pr-11' : ''} ${hasError ? 'is-error' : ''}"
          ${attrs}
        />
        ${togglePassword ? `
          <button
            type="button"
            data-toggle-password="${escapeHtml(id)}"
            aria-label="Tampilkan atau sembunyikan kata sandi"
            class="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#84909E] hover:text-[#17243A] transition-colors"
          >
            ${Icons.eye('w-5 h-5')}
          </button>
        ` : ''}
      </div>
      ${helper && !hasError ? `<p class="text-xs text-[#84909E]">${escapeHtml(helper)}</p>` : ''}
      <p class="text-xs text-[#D94A4A] ${hasError ? '' : 'hidden'}" data-field-error="${escapeHtml(id)}">${escapeHtml(error)}</p>
    </div>
  `;
}

export function renderTextarea({
  id,
  name,
  label,
  value = '',
  placeholder = '',
  rows = 4,
  required = false,
  error = '',
  helper = '',
  attrs = '',
} = {}) {
  const hasError = Boolean(error);
  return `
    <div class="space-y-1.5" data-field-wrap="${escapeHtml(id)}">
      ${label ? `
        <label for="${escapeHtml(id)}" class="block text-sm font-semibold text-[#17243A]">
          ${escapeHtml(label)} ${required ? '<span class="text-[#D94A4A]">*</span>' : ''}
        </label>
      ` : ''}
      <textarea
        id="${escapeHtml(id)}"
        name="${escapeHtml(name || id)}"
        rows="${rows}"
        placeholder="${escapeHtml(placeholder)}"
        ${required ? 'required' : ''}
        class="bk-textarea ${hasError ? 'is-error' : ''}"
        ${attrs}
      >${escapeHtml(value)}</textarea>
      ${helper && !hasError ? `<p class="text-xs text-[#84909E]">${escapeHtml(helper)}</p>` : ''}
      <p class="text-xs text-[#D94A4A] ${hasError ? '' : 'hidden'}" data-field-error="${escapeHtml(id)}">${escapeHtml(error)}</p>
    </div>
  `;
}

export function renderSelect({
  id,
  name,
  label,
  options = [],
  value = '',
  placeholder = '',
  required = false,
  error = '',
  attrs = '',
} = {}) {
  const hasError = Boolean(error);
  return `
    <div class="space-y-1.5" data-field-wrap="${escapeHtml(id)}">
      ${label ? `
        <label for="${escapeHtml(id)}" class="block text-sm font-semibold text-[#17243A]">
          ${escapeHtml(label)} ${required ? '<span class="text-[#D94A4A]">*</span>' : ''}
        </label>
      ` : ''}
      <select
        id="${escapeHtml(id)}"
        name="${escapeHtml(name || id)}"
        ${required ? 'required' : ''}
        class="bk-select ${hasError ? 'is-error' : ''}"
        ${attrs}
      >
        ${placeholder ? `<option value="">${escapeHtml(placeholder)}</option>` : ''}
        ${options
          .map(
            (opt) =>
              `<option value="${escapeHtml(opt.value)}" ${String(opt.value) === String(value) ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
          )
          .join('')}
      </select>
      <p class="text-xs text-[#D94A4A] ${hasError ? '' : 'hidden'}" data-field-error="${escapeHtml(id)}">${escapeHtml(error)}</p>
    </div>
  `;
}

export function renderSearchBar({
  id = 'search-input',
  placeholder = 'Cari kampanye kebaikan...',
  value = '',
  buttonLabel = 'Cari',
  showButton = true,
  className = '',
} = {}) {
  return `
    <form class="flex items-center gap-2 bg-white border border-[#E6EAF0] rounded-xl p-1.5 shadow-xs focus-within:border-[#087F70] focus-within:ring-3 focus-within:ring-[#087F70]/15 transition-all ${className}" data-search-form>
      <span class="pl-2.5 text-[#84909E] shrink-0">${Icons.search('w-5 h-5')}</span>
      <input
        id="${escapeHtml(id)}"
        type="search"
        value="${escapeHtml(value)}"
        placeholder="${escapeHtml(placeholder)}"
        class="w-full min-w-0 bg-transparent text-sm text-[#17243A] placeholder:text-[#84909E] focus:outline-none py-2 px-1"
      />
      ${showButton ? `<button type="submit" class="bk-btn bk-btn-primary bk-btn-sm shrink-0">${escapeHtml(buttonLabel)}</button>` : ''}
    </form>
  `;
}

export function renderStatusBadge(status) {
  const normalized = String(status || '').toLowerCase();
  const configs = {
    success: { label: 'Berhasil', bg: 'bg-[#E6F6EF]', text: 'text-[#16865C]', dot: 'bg-[#16865C]' },
    berhasil: { label: 'Berhasil', bg: 'bg-[#E6F6EF]', text: 'text-[#16865C]', dot: 'bg-[#16865C]' },
    active: { label: 'Aktif', bg: 'bg-[#E0F3EC]', text: 'text-[#087F70]', dot: 'bg-[#087F70]' },
    aktif: { label: 'Aktif', bg: 'bg-[#E0F3EC]', text: 'text-[#087F70]', dot: 'bg-[#087F70]' },
    pending: { label: 'Menunggu Pembayaran', bg: 'bg-[#FEF5E4]', text: 'text-[#D99017]', dot: 'bg-[#D99017]' },
    menunggu: { label: 'Menunggu Pembayaran', bg: 'bg-[#FEF5E4]', text: 'text-[#D99017]', dot: 'bg-[#D99017]' },
    failed: { label: 'Gagal', bg: 'bg-[#FDECEC]', text: 'text-[#D94A4A]', dot: 'bg-[#D94A4A]' },
    gagal: { label: 'Gagal', bg: 'bg-[#FDECEC]', text: 'text-[#D94A4A]', dot: 'bg-[#D94A4A]' },
    expired: { label: 'Kedaluwarsa', bg: 'bg-[#FDECEC]', text: 'text-[#D94A4A]', dot: 'bg-[#D94A4A]' },
    closed: { label: 'Selesai', bg: 'bg-[#EEF2F6]', text: 'text-[#526071]', dot: 'bg-[#84909E]' },
    selesai: { label: 'Selesai', bg: 'bg-[#EEF2F6]', text: 'text-[#526071]', dot: 'bg-[#84909E]' },
    draft: { label: 'Draf', bg: 'bg-[#EAF3FB]', text: 'text-[#2877BD]', dot: 'bg-[#2877BD]' },
  };
  const cfg = configs[normalized] || { label: status || '-', bg: 'bg-[#EEF2F6]', text: 'text-[#526071]', dot: 'bg-[#84909E]' };

  return `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${cfg.bg} ${cfg.text}">
      <span class="w-1.5 h-1.5 rounded-full ${cfg.dot}"></span>
      ${escapeHtml(cfg.label)}
    </span>
  `;
}

export function renderStatisticsCard({
  label,
  value,
  subtext = '',
  icon = '',
  accent = 'teal', // 'teal' | 'orange' | 'success' | 'info'
} = {}) {
  const accentMap = {
    teal: 'bg-[#E0F3EC] text-[#087F70]',
    orange: 'bg-[#FEF5E4] text-[#D99017]',
    success: 'bg-[#E6F6EF] text-[#16865C]',
    info: 'bg-[#EAF3FB] text-[#2877BD]',
  };
  return `
    <div class="bk-card p-5 flex items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <p class="text-xs font-semibold uppercase tracking-wide text-[#84909E]">${escapeHtml(label)}</p>
        <p class="mt-2 text-xl sm:text-[22px] font-extrabold text-[#131B2E] leading-tight break-words">${escapeHtml(value)}</p>
        ${subtext ? `<p class="mt-1.5 text-xs text-[#3D4946]">${escapeHtml(subtext)}</p>` : ''}
      </div>
      ${icon ? `<div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentMap[accent] || accentMap.teal}">${icon}</div>` : ''}
    </div>
  `;
}

export function renderPagination({ currentPage, totalPages, onPageAttr = 'data-page' } = {}) {
  if (!totalPages || totalPages <= 1) return '';
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }
  return `
    <nav class="flex items-center justify-center gap-1.5 pt-6" aria-label="Navigasi halaman">
      <button
        type="button"
        ${onPageAttr}="${currentPage - 1}"
        ${currentPage <= 1 ? 'disabled' : ''}
        class="bk-btn bk-btn-outline bk-btn-sm px-2.5"
        aria-label="Halaman sebelumnya"
      >
        ${Icons.chevronLeft('w-4 h-4')}
      </button>
      ${pages
        .map((p) => {
          const active = p === currentPage;
          return `
            <button
              type="button"
              ${onPageAttr}="${p}"
              class="w-9 h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#087F70] text-white shadow-xs'
                  : 'bg-white border border-[#E6EAF0] text-[#526071] hover:border-[#087F70] hover:text-[#087F70]'
              }"
            >
              ${p}
            </button>
          `;
        })
        .join('')}
      <button
        type="button"
        ${onPageAttr}="${currentPage + 1}"
        ${currentPage >= totalPages ? 'disabled' : ''}
        class="bk-btn bk-btn-outline bk-btn-sm px-2.5"
        aria-label="Halaman berikutnya"
      >
        ${Icons.chevronRight('w-4 h-4')}
      </button>
    </nav>
  `;
}

export function renderTable({ columns = [], rows = [], emptyTitle = 'Belum ada data', emptyDescription = 'Data akan tampil di sini setelah tersedia.' } = {}) {
  if (!rows.length) {
    return renderEmptyState({ title: emptyTitle, description: emptyDescription });
  }
  return `
    <div class="w-full overflow-x-auto rounded-xl border border-[#E6EAF0] bg-white">
      <table class="w-full text-left border-collapse min-w-[680px]">
        <thead>
          <tr class="border-b border-[#E6EAF0] bg-[#F7F8FC]">
            ${columns
              .map(
                (col) =>
                  `<th class="py-3.5 px-4 text-xs font-semibold uppercase tracking-wider text-[#526071] ${col.align === 'right' ? 'text-right' : ''}">${escapeHtml(col.label)}</th>`
              )
              .join('')}
          </tr>
        </thead>
        <tbody class="divide-y divide-[#E6EAF0] text-sm">
          ${rows
            .map(
              (row) => `
              <tr class="hover:bg-[#F0F8F4]/50 transition-colors">
                ${columns
                  .map(
                    (col) =>
                      `<td class="py-3.5 px-4 align-middle ${col.align === 'right' ? 'text-right' : ''}">${col.render ? col.render(row) : escapeHtml(row[col.key])}</td>`
                  )
                  .join('')}
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

export function renderEmptyState({
  title = 'Data tidak ditemukan',
  description = 'Coba ubah kata kunci pencarian atau filter yang dipilih.',
  actionLabel = '',
  actionHref = '',
  actionId = '',
  icon = Icons.search('w-7 h-7'),
} = {}) {
  return `
    <div class="bk-card p-10 text-center flex flex-col items-center justify-center max-w-lg mx-auto">
      <div class="w-14 h-14 rounded-2xl bg-[#E0F3EC] text-[#087F70] flex items-center justify-center mb-4">
        ${icon}
      </div>
      <h3 class="text-lg font-bold text-[#17243A]">${escapeHtml(title)}</h3>
      <p class="mt-1.5 text-sm text-[#526071] leading-relaxed">${escapeHtml(description)}</p>
      ${actionLabel ? `
        <div class="mt-5">
          ${renderButton({ label: actionLabel, href: actionHref, id: actionId, variant: 'primary', size: 'sm' })}
        </div>
      ` : ''}
    </div>
  `;
}

export function renderLoadingState({ label = 'Memuat data BerbagiKita...' } = {}) {
  return `
    <div class="py-16 flex flex-col items-center justify-center gap-3 text-center">
      <div class="w-10 h-10 rounded-full border-[3px] border-[#E0F3EC] border-t-[#087F70] animate-spin"></div>
      <p class="text-sm font-medium text-[#526071]">${escapeHtml(label)}</p>
    </div>
  `;
}

/**
 * Helper validasi field form di DOM
 */
export function setFieldError(formEl, fieldId, message) {
  const input = formEl.querySelector(`#${CSS.escape(fieldId)}`);
  const errEl = formEl.querySelector(`[data-field-error="${fieldId}"]`);
  if (input) {
    input.classList.toggle('is-error', Boolean(message));
  }
  if (errEl) {
    errEl.textContent = message || '';
    errEl.classList.toggle('hidden', !message);
  }
}

export function clearFormErrors(formEl) {
  formEl.querySelectorAll('.is-error').forEach((el) => el.classList.remove('is-error'));
  formEl.querySelectorAll('[data-field-error]').forEach((el) => {
    el.textContent = '';
    el.classList.add('hidden');
  });
}

export function bindPasswordToggles(root = document) {
  root.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = root.querySelector(`#${CSS.escape(targetId)}`);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.innerHTML = isPassword ? Icons.eyeOff('w-5 h-5') : Icons.eye('w-5 h-5');
    });
  });
}
