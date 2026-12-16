import { escapeHtml } from '../assets/js/utils.js';
import { Icons } from './Icons.js';

/**
 * Sistem Notifikasi Toast, Modal Dialog, dan Confirmation Dialog
 */

function ensureToastRoot() {
  let root = document.getElementById('bk-toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'bk-toast-root';
    root.className = 'fixed top-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none';
    document.body.appendChild(root);
  }
  return root;
}

export function showToast({ title = '', message, type = 'success', duration = 3800 } = {}) {
  const root = ensureToastRoot();
  const styles = {
    success: {
      border: 'border-[#16865C]/25',
      iconBg: 'bg-[#E6F6EF] text-[#16865C]',
      icon: Icons.checkCircle('w-5 h-5'),
    },
    error: {
      border: 'border-[#D94A4A]/25',
      iconBg: 'bg-[#FDECEC] text-[#D94A4A]',
      icon: Icons.xCircle('w-5 h-5'),
    },
    warning: {
      border: 'border-[#D99017]/25',
      iconBg: 'bg-[#FEF5E4] text-[#D99017]',
      icon: Icons.alertTriangle('w-5 h-5'),
    },
    info: {
      border: 'border-[#2877BD]/25',
      iconBg: 'bg-[#EAF3FB] text-[#2877BD]',
      icon: Icons.info('w-5 h-5'),
    },
  };
  const cfg = styles[type] || styles.info;

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto bk-animate-in bg-white border ${cfg.border} rounded-2xl p-3.5 shadow-lg flex items-start gap-3`;
  toast.innerHTML = `
    <span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cfg.iconBg}">${cfg.icon}</span>
    <div class="min-w-0 flex-1">
      ${title ? `<p class="text-sm font-bold text-[#17243A] leading-snug">${escapeHtml(title)}</p>` : ''}
      <p class="text-xs sm:text-sm text-[#526071] leading-snug ${title ? 'mt-0.5' : ''}">${escapeHtml(message)}</p>
    </div>
    <button type="button" class="text-[#84909E] hover:text-[#17243A] p-1 shrink-0" aria-label="Tutup notifikasi">
      ${Icons.close('w-4 h-4')}
    </button>
  `;

  const removeToast = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-4px)';
    toast.style.transition = 'opacity 160ms ease, transform 160ms ease';
    setTimeout(() => toast.remove(), 170);
  };

  toast.querySelector('button').addEventListener('click', removeToast);
  root.appendChild(toast);

  if (duration > 0) {
    setTimeout(removeToast, duration);
  }
}

export function openModal({
  title,
  contentHtml,
  maxWidth = 'max-w-lg',
  onMount,
} = {}) {
  closeAllModals();

  const overlay = document.createElement('div');
  overlay.id = 'bk-modal-overlay';
  overlay.className = 'fixed inset-0 z-[90] bg-[#17243A]/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto';
  overlay.innerHTML = `
    <div class="bk-animate-in bg-white border border-[#E6EAF0] rounded-2xl shadow-2xl w-full ${maxWidth} overflow-hidden my-auto" role="dialog" aria-modal="true">
      <div class="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E6EAF0]">
        <h3 class="text-lg font-bold text-[#17243A]">${escapeHtml(title)}</h3>
        <button type="button" data-modal-close class="w-8 h-8 rounded-lg flex items-center justify-center text-[#84909E] hover:bg-[#F7F8FC] hover:text-[#17243A] transition-colors" aria-label="Tutup modal">
          ${Icons.close('w-5 h-5')}
        </button>
      </div>
      <div class="p-6" data-modal-body>
        ${contentHtml}
      </div>
    </div>
  `;

  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onEsc);
  };

  const onEsc = (e) => {
    if (e.key === 'Escape') close();
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-modal-close]')) {
      close();
    }
  });
  document.addEventListener('keydown', onEsc);
  document.body.appendChild(overlay);

  if (typeof onMount === 'function') {
    onMount(overlay, close);
  }
  return { overlay, close };
}

export function closeAllModals() {
  const existing = document.getElementById('bk-modal-overlay');
  if (existing) existing.remove();
}

export function openConfirmDialog({
  title = 'Konfirmasi Tindakan',
  message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'danger', // 'danger' | 'primary'
  onConfirm,
} = {}) {
  const iconWrap =
    variant === 'danger'
      ? `<div class="w-12 h-12 rounded-2xl bg-[#FDECEC] text-[#D94A4A] flex items-center justify-center mx-auto mb-4">${Icons.alertTriangle('w-6 h-6')}</div>`
      : `<div class="w-12 h-12 rounded-2xl bg-[#E0F3EC] text-[#087F70] flex items-center justify-center mx-auto mb-4">${Icons.info('w-6 h-6')}</div>`;

  const confirmClass = variant === 'danger' ? 'bk-btn bk-btn-danger' : 'bk-btn bk-btn-primary';

  openModal({
    title,
    maxWidth: 'max-w-md',
    contentHtml: `
      <div class="text-center">
        ${iconWrap}
        <p class="text-sm text-[#526071] leading-relaxed">${escapeHtml(message)}</p>
        <div class="mt-6 flex flex-col-reverse sm:flex-row items-center justify-center gap-2.5">
          <button type="button" data-modal-close class="bk-btn bk-btn-outline w-full sm:w-auto">${escapeHtml(cancelLabel)}</button>
          <button type="button" data-confirm-action class="${confirmClass} w-full sm:w-auto">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `,
    onMount: (overlay, close) => {
      overlay.querySelector('[data-confirm-action]').addEventListener('click', () => {
        close();
        if (typeof onConfirm === 'function') onConfirm();
      });
    },
  });
}
