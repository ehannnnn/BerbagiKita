import { escapeHtml } from '../assets/js/utils.js';
import { getCategoryIcon, Icons } from '../components/Icons.js';
import { openConfirmDialog, openModal, showToast } from '../components/Modal.js';
import {
  clearFormErrors,
  renderInputField,
  renderSelect,
  renderTable,
  renderTextarea,
  setFieldError,
} from '../components/UI.js';
import { createCategory, deleteCategory, getCategories, updateCategory } from '../data/store.js';
import { bindAdminLayout, renderAdminLayout } from '../layouts/AdminLayout.js';

const ICON_OPTIONS = [
  { value: 'book', label: 'Pendidikan (Buku)' },
  { value: 'medical', label: 'Kesehatan (Medis)' },
  { value: 'disaster', label: 'Bencana Alam (Sinyal Darurat)' },
  { value: 'social', label: 'Sosial (Makanan & Komunitas)' },
  { value: 'humanity', label: 'Kemanusiaan (Global)' },
  { value: 'leaf', label: 'Lingkungan (Daun)' },
  { value: 'heart', label: 'Kepedulian (Hati)' },
];

export function renderAdminCategoriesPage({ root }) {
  function openCategoryModal(category = null) {
    const isEdit = Boolean(category);
    openModal({
      title: isEdit ? 'Edit Kategori' : 'Tambah Kategori Baru',
      maxWidth: 'max-w-md',
      contentHtml: `
        <form id="category-modal-form" class="space-y-4" novalidate>
          ${renderInputField({
            id: 'cat-name',
            label: 'Nama Kategori',
            value: category?.name || '',
            placeholder: 'Contoh: Pendidikan',
            required: true,
          })}
          ${renderTextarea({
            id: 'cat-desc',
            label: 'Deskripsi',
            rows: 3,
            value: category?.description || '',
            placeholder: 'Penjelasan singkat cakupan kampanye pada kategori ini...',
            required: true,
          })}
          ${renderSelect({
            id: 'cat-icon',
            label: 'Ikon Kategori',
            value: category?.icon || 'heart',
            options: ICON_OPTIONS,
            required: true,
          })}
          <div class="pt-2 flex justify-end gap-2">
            <button type="button" data-modal-close class="bk-btn bk-btn-outline bk-btn-sm">Batal</button>
            <button type="submit" class="bk-btn bk-btn-primary bk-btn-sm">${isEdit ? 'Simpan Perubahan' : 'Tambah Kategori'}</button>
          </div>
        </form>
      `,
      onMount: (overlay, close) => {
        const form = overlay.querySelector('#category-modal-form');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          clearFormErrors(form);

          const name = form.querySelector('#cat-name').value.trim();
          const description = form.querySelector('#cat-desc').value.trim();
          const icon = form.querySelector('#cat-icon').value;

          let valid = true;
          if (!name || name.length < 3) {
            setFieldError(form, 'cat-name', 'Nama kategori minimal 3 karakter.');
            valid = false;
          }
          if (!description || description.length < 10) {
            setFieldError(form, 'cat-desc', 'Deskripsi wajib diisi minimal 10 karakter.');
            valid = false;
          }
          if (!valid) return;

          if (isEdit) {
            const updated = updateCategory(category.id, { name, description, icon });
            if (!updated) {
              showToast({ title: 'Gagal Menyimpan', message: 'Kategori tidak dapat diperbarui. Pastikan Anda adalah Pengelola.', type: 'error' });
              return;
            }
            showToast({ title: 'Kategori Diperbarui', message: `Kategori "${name}" berhasil diperbarui.`, type: 'success' });
          } else {
            const created = createCategory({ name, description, icon });
            if (!created) {
              showToast({ title: 'Gagal Menyimpan', message: 'Kategori tidak dapat ditambahkan. Pastikan Anda adalah Pengelola.', type: 'error' });
              return;
            }
            showToast({ title: 'Kategori Ditambahkan', message: `Kategori "${name}" berhasil ditambahkan.`, type: 'success' });
          }
          close();
          draw();
        });
      },
    });
  }

  function draw() {
    const categories = getCategories();

    const columns = [
      {
        label: 'Ikon',
        render: (cat) => `
          <div class="w-10 h-10 rounded-xl bg-[#E0F3EC] text-[#087F70] flex items-center justify-center">
            ${getCategoryIcon(cat.icon, 'w-5 h-5')}
          </div>
        `,
      },
      {
        label: 'Nama Kategori',
        render: (cat) => `<span class="font-bold text-[#17243A]">${escapeHtml(cat.name)}</span>`,
      },
      {
        label: 'Deskripsi',
        render: (cat) => `<p class="text-sm text-[#526071] max-w-md">${escapeHtml(cat.description)}</p>`,
      },
      {
        label: 'Jumlah Kampanye',
        render: (cat) => `<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-[#F7F8FC] border border-[#E6EAF0] text-xs font-bold text-[#17243A]">${cat.campaigns_count} kampanye</span>`,
      },
      {
        label: 'Aksi',
        align: 'right',
        render: (cat) => `
          <div class="inline-flex items-center justify-end gap-1.5">
            <button type="button" data-edit-cat="${cat.id}" class="bk-btn bk-btn-outline bk-btn-sm px-2.5" title="Edit Kategori">
              ${Icons.edit('w-4 h-4')}
            </button>
            <button type="button" data-delete-cat="${cat.id}" data-cat-name="${escapeHtml(cat.name)}" class="bk-btn bk-btn-outline bk-btn-sm px-2.5 text-[#D94A4A] hover:bg-[#FDECEC] hover:border-[#D94A4A]" title="Hapus Kategori">
              ${Icons.trash('w-4 h-4')}
            </button>
          </div>
        `,
      },
    ];

    const contentHtml = `
      <div class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-xl sm:text-2xl font-bold text-[#17243A]">Manajemen Kategori</h2>
            <p class="text-sm text-[#526071]">Atur pengelompokan kampanye agar donatur mudah menemukan program kebaikan.</p>
          </div>
          <button type="button" id="add-category-btn" class="bk-btn bk-btn-primary self-start sm:self-auto">
            ${Icons.plus('w-4 h-4')}
            <span>Tambah Kategori</span>
          </button>
        </div>

        ${renderTable({
          columns,
          rows: categories,
          emptyTitle: 'Belum ada kategori',
          emptyDescription: 'Tambahkan kategori baru untuk mengelompokkan kampanye.',
        })}
      </div>
    `;

    root.innerHTML = renderAdminLayout({
      activePath: '/admin/categories',
      title: 'Manajemen Kategori',
      breadcrumbs: [
        { label: 'Admin', href: '#/admin/dashboard' },
        { label: 'Kategori' },
      ],
      contentHtml,
    });
    bindAdminLayout(root);

    root.querySelector('#add-category-btn')?.addEventListener('click', () => openCategoryModal());

    root.querySelectorAll('[data-edit-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-edit-cat'));
        const found = categories.find((c) => Number(c.id) === id);
        if (found) openCategoryModal(found);
      });
    });

    root.querySelectorAll('[data-delete-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-delete-cat'));
        const name = btn.getAttribute('data-cat-name');
        openConfirmDialog({
          title: 'Hapus Kategori?',
          message: `Anda yakin ingin menghapus kategori "${name}"?`,
          confirmLabel: 'Hapus',
          cancelLabel: 'Batal',
          variant: 'danger',
          onConfirm: () => {
            const res = deleteCategory(id);
            if (!res.ok) {
              showToast({ title: 'Tidak Dapat Menghapus', message: res.message, type: 'warning' });
              return;
            }
            showToast({ title: 'Kategori Dihapus', message: `Kategori "${name}" berhasil dihapus.`, type: 'success' });
            draw();
          },
        });
      });
    });
  }

  draw();
}
