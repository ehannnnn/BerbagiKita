import { escapeHtml, formatRupiah } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { showToast } from '../components/Modal.js';
import {
  clearFormErrors,
  renderButton,
  renderEmptyState,
  renderInputField,
  renderSelect,
  renderTextarea,
  setFieldError,
} from '../components/UI.js';
import {
  createCampaign,
  getCampaignById,
  getCategories,
  getCurrentUser,
  isCampaignOwner,
  updateCampaign,
} from '../data/store.js';
import { bindAdminLayout, renderAdminLayout } from '../layouts/AdminLayout.js';
import { navigate } from '../routes/router.js';

const PRESET_IMAGES = [
  { label: 'Air Bersih', url: '/assets/images/campaign-air-bersih.jpg' },
  { label: 'Pendidikan', url: '/assets/images/campaign-pendidikan.jpg' },
  { label: 'Kesehatan', url: '/assets/images/campaign-kesehatan.jpg' },
  { label: 'Bencana Alam', url: '/assets/images/campaign-bencana.jpg' },
  { label: 'Berbagi Makanan', url: '/assets/images/campaign-sosial.jpg' },
  { label: 'Sembako', url: '/assets/images/campaign-kemanusiaan.jpg' },
];

export async function renderAdminCampaignFormPage({ root, params }) {
  const isEdit = Boolean(params?.id);
  const existing = isEdit ? await getCampaignById(params.id) : null;
  const currentUser = getCurrentUser();

  if (isEdit && (!existing || !isCampaignOwner(existing, currentUser))) {
    root.innerHTML = renderAdminLayout({
      activePath: '/admin/campaigns',
      title: 'Kampanye Tidak Ditemukan',
      breadcrumbs: [
        { label: 'Pengelola', href: '#/admin/dashboard' },
        { label: 'Kampanye Saya', href: '#/admin/campaigns' },
        { label: 'Edit' },
      ],
      contentHtml: renderEmptyState({
        title: 'Kampanye Tidak Ditemukan',
        description: 'Kampanye yang ingin Anda edit tidak tersedia atau bukan milik akun Anda.',
        actionLabel: 'Kembali ke Daftar Kampanye',
        actionHref: '#/admin/campaigns',
      }),
    });
    bindAdminLayout(root);
    return;
  }

  const categories = await getCategories();
  let previewImage = existing?.image_url || PRESET_IMAGES[0].url;
  // Gambar yang akan diunggah: File pilihan pengguna, atau preset (kampanye baru memakai preset pertama)
  let selectedFile = null;
  let selectedPreset = isEdit ? null : PRESET_IMAGES[0].url;
  const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  async function presetToFile(url) {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const ext = (blob.type.split('/')[1] || 'jpeg').replace('jpeg', 'jpg');
      return new File([blob], `preset.${ext}`, { type: blob.type });
    } catch {
      return null;
    }
  }

  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const statusOptions =
    existing?.status === 'active'
      ? [
          { value: 'active', label: 'Aktif' },
          { value: 'closed', label: 'Tutup Kampanye' },
        ]
      : existing?.status === 'closed'
        ? [{ value: 'closed', label: 'Selesai / Ditutup' }]
        : [
            { value: 'active', label: 'Langsung Aktif' },
            { value: 'draft', label: 'Simpan Draf' },
            { value: 'closed', label: 'Selesai / Ditutup' },
          ];
  const todayStr = new Date().toISOString().slice(0, 10);
  const isLocked = isEdit && existing?.status === 'closed';

  const initialCatName =
    categories.find((c) => Number(c.id) === Number(existing?.category_id || categories[0]?.id))?.name || 'Pendidikan';

  const contentHtml = `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-extrabold text-[#131B2E]">
            ${isEdit ? 'Edit Kampanye' : 'Buat Kampanye Baru'}
          </h2>
          <p class="text-sm text-[#3D4946] mt-0.5">
            Lengkapi informasi program gotong royong dan publikasikan penggalangan dana secara transparan.
          </p>
        </div>
        <a href="#/admin/campaigns" class="bk-btn bk-btn-outline bk-btn-sm">
          ${Icons.arrowLeft('w-4 h-4')}
          <span>Kembali ke Kampanye Saya</span>
        </a>
      </div>

      ${isLocked ? `
        <div class="p-4 rounded-xl bg-[#FEF5E4] border border-[#F59E0B]/40 flex items-start gap-3 text-sm text-[#92400E]">
          ${Icons.lock('w-5 h-5 shrink-0 mt-0.5 text-[#B45309]')}
          <div>
            <p class="font-bold">Kampanye Terkunci (Selesai / Ditutup)</p>
            <p class="mt-0.5 text-xs leading-relaxed">
              Kampanye yang telah mencapai target, melewati batas waktu, atau ditutup tidak dapat diubah maupun diperpanjang kembali.
            </p>
          </div>
        </div>
      ` : ''}

      <form id="admin-campaign-form" class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" novalidate>
        <!-- KOLOM KIRI: Form Detail Program (Figma 16:7533) -->
        <div class="lg:col-span-7 bk-card p-6 sm:p-8 space-y-5">
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E7FF]">
            <div class="flex items-center gap-2.5">
              <span class="w-6 h-6 rounded-full bg-[#00685B] text-white text-xs font-bold flex items-center justify-center">1</span>
              <h3 class="text-base font-bold text-[#131B2E]">Detail Informasi Program</h3>
            </div>
            <span class="px-2.5 py-0.5 rounded bg-[#FEF5E4] text-[#B45309] text-[11px] font-bold">Langkah 1 dari 2</span>
          </div>

          ${renderInputField({
            id: 'camp-title',
            label: 'Judul Kampanye',
            value: existing?.title || '',
            placeholder: 'Contoh: Air Bersih untuk Desa Pelosok NTT',
            required: true,
          })}

          ${renderSelect({
            id: 'camp-category',
            label: 'Kategori Kampanye',
            value: existing?.category_id || categories[0]?.id || '',
            placeholder: 'Pilih Kategori',
            required: true,
            options: categories.map((cat) => ({ value: cat.id, label: cat.name })),
          })}

          <div class="space-y-2">
            ${renderInputField({
              id: 'camp-target',
              type: 'number',
              label: 'Target Donasi (Rp)',
              value: existing?.target_amount || 25000000,
              placeholder: 'Contoh: 50000000',
              required: true,
              attrs: 'min="100000"',
            })}
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs text-[#64748B]">Rekomendasi Cepat:</span>
              ${[10000000, 25000000, 50000000]
                .map(
                  (val) => `
                <button type="button" data-target-preset="${val}" class="px-2.5 py-1 rounded-full bg-[#F2F3FF] hover:bg-[#E0F3EC] text-xs font-semibold text-[#131B2E] cursor-pointer">
                  ${formatRupiah(val)}
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${renderInputField({
              id: 'camp-deadline',
              type: 'date',
              label: 'Batas Waktu Penggalangan',
              value: existing?.deadline || '',
              required: true,
            })}
          </div>

          ${renderSelect({
            id: 'camp-status',
            label: 'Status Publikasi',
            value: existing?.status || 'active',
            required: true,
            options: statusOptions,
          })}

          ${renderTextarea({
            id: 'camp-description',
            label: 'Cerita & Rincian Program',
            rows: 5,
            value: existing?.description || '',
            placeholder: 'Jelaskan latar belakang, tujuan penyaluran dana, dan penerima manfaat secara faktual...',
            required: true,
          })}
        </div>

        <!-- KOLOM KANAN: Upload Foto + Live Pratinjau Kartu Donatur -->
        <div class="lg:col-span-5 space-y-5">
          <div class="bk-card p-6 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-[#00685B] text-white text-xs font-bold flex items-center justify-center">2</span>
                <h3 class="text-base font-bold text-[#131B2E]">Foto Dokumentasi Utama</h3>
              </div>
              <span class="text-xs font-semibold text-[#00685B]">Siap Tayang</span>
            </div>

            <label for="camp-image-file" class="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F2F3FF]/60 hover:border-[#00685B] hover:bg-[#E0F3EC]/30 transition-colors cursor-pointer text-center">
              <span class="w-10 h-10 rounded-full bg-white text-[#00685B] flex items-center justify-center mb-2 shadow-2xs">${Icons.upload('w-5 h-5')}</span>
              <span class="text-sm font-bold text-[#131B2E]">Klik untuk unggah foto</span>
              <span class="text-[11px] text-[#64748B] mt-0.5">Format JPG/PNG/WebP (Rekomendasi 16:9)</span>
              <input id="camp-image-file" type="file" accept="image/*" class="hidden" />
            </label>

            <div>
              <p class="text-xs font-semibold text-[#3D4946] mb-2">Atau pilih foto bawaan:</p>
              <div class="flex flex-wrap gap-1.5">
                ${PRESET_IMAGES.map(
                  (img) => `
                  <button type="button" data-preset-img="${img.url}" class="px-2.5 py-1 rounded-full text-xs font-semibold border border-[#E2E7FF] bg-[#F2F3FF] hover:border-[#00685B] hover:text-[#00685B] cursor-pointer">
                    ${escapeHtml(img.label)}
                  </button>
                `
                ).join('')}
              </div>
            </div>
          </div>

          <!-- Pratinjau Kartu Donatur (Figma 16:7533 right card) -->
          <div class="bk-card p-5 space-y-3">
            <div class="flex items-center justify-between text-xs">
              <span class="font-bold text-[#131B2E] inline-flex items-center gap-1.5">${Icons.eye('w-4 h-4 text-[#00685B]')} Pratinjau Kartu Donatur</span>
              <span class="text-[#64748B]">Tampilan Publik</span>
            </div>

            <div class="rounded-xl border border-[#E2E7FF] overflow-hidden bg-white">
              <div class="relative aspect-video bg-[#EAEDFF]">
                <img id="camp-image-preview" src="${escapeHtml(previewImage)}" alt="Preview foto kampanye" class="w-full h-full object-cover" />
                <span id="preview-cat-badge" class="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 text-[#00685B] text-[11px] font-bold shadow-xs">${escapeHtml(initialCatName)}</span>
              </div>
              <div class="p-4 space-y-2.5">
                <h4 id="preview-title" class="text-sm font-bold text-[#131B2E] line-clamp-2">${escapeHtml(existing?.title || 'Judul Kampanye Baru Anda')}</h4>
                <div class="w-full h-1.5 bg-[#E2E7FF] rounded-full overflow-hidden">
                  <div class="h-full bg-[#00685B] w-1/4 rounded-full"></div>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <div>
                    <span class="block text-[10px] text-[#64748B]">Terkumpul</span>
                    <strong class="text-[#00685B]">${formatRupiah(existing?.total_collected || 0)}</strong>
                  </div>
                  <div class="text-right">
                    <span class="block text-[10px] text-[#64748B]">Target</span>
                    <strong id="preview-target" class="text-[#131B2E]">${formatRupiah(existing?.target_amount || 25000000)}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Aksi Simpan -->
          <div class="bk-card p-5 flex flex-col sm:flex-row items-center justify-end gap-2.5">
            ${isLocked
              ? `<a href="#/admin/campaigns" class="bk-btn bk-btn-primary w-full">Kembali ke Daftar Kampanye</a>`
              : `
                <a href="#/admin/campaigns" class="bk-btn bk-btn-soft w-full sm:w-auto">Batal</a>
                ${renderButton({
                  type: 'submit',
                  label: isEdit ? 'Simpan Perubahan' : 'Simpan & Aktifkan',
                  variant: 'primary',
                  className: 'w-full sm:flex-1',
                })}
              `}
          </div>
        </div>
      </form>
    </div>
  `;

  root.innerHTML = renderAdminLayout({
    activePath: '/admin/campaigns',
    title: isEdit ? 'Edit Kampanye' : 'Buat Kampanye Baru',
    breadcrumbs: [
      { label: 'Pengelola', href: '#/admin/dashboard' },
      { label: 'Kampanye Saya', href: '#/admin/campaigns' },
      { label: isEdit ? 'Edit' : 'Buat Baru' },
    ],
    contentHtml,
  });
  bindAdminLayout(root);

  const form = root.querySelector('#admin-campaign-form');
  const previewEl = root.querySelector('#camp-image-preview');
  const previewTitleEl = root.querySelector('#preview-title');
  const previewCatEl = root.querySelector('#preview-cat-badge');
  const previewTargetEl = root.querySelector('#preview-target');
  const fileInput = root.querySelector('#camp-image-file');

  if (isLocked) {
    form.querySelectorAll('input, select, textarea, button').forEach((el) => {
      el.disabled = true;
      el.classList.add('opacity-60', 'cursor-not-allowed');
    });
    const uploadLabel = form.querySelector('label[for="camp-image-file"]');
    if (uploadLabel) {
      uploadLabel.classList.remove('hover:border-[#00685B]', 'hover:bg-[#E0F3EC]/30', 'cursor-pointer');
      uploadLabel.classList.add('opacity-60', 'cursor-not-allowed');
    }
  }

  form.querySelector('#camp-title').addEventListener('input', (e) => {
    previewTitleEl.textContent = e.target.value.trim() || 'Judul Kampanye Baru Anda';
  });

  form.querySelector('#camp-category').addEventListener('change', (e) => {
    const opt = e.target.selectedOptions[0];
    previewCatEl.textContent = opt?.textContent || 'Sosial';
  });

  form.querySelector('#camp-target').addEventListener('input', (e) => {
    previewTargetEl.textContent = formatRupiah(Number(e.target.value) || 0);
  });

  root.querySelectorAll('[data-target-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.getAttribute('data-target-preset'));
      form.querySelector('#camp-target').value = String(val);
      previewTargetEl.textContent = formatRupiah(val);
    });
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      showToast({ title: 'Format Tidak Valid', message: 'Gunakan file gambar JPG, PNG, atau WebP.', type: 'error' });
      fileInput.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showToast({ title: 'Ukuran Terlalu Besar', message: 'Ukuran gambar maksimal 2 MB.', type: 'error' });
      fileInput.value = '';
      return;
    }
    selectedFile = file;
    selectedPreset = null;
    const reader = new FileReader();
    reader.onload = () => {
      previewImage = String(reader.result);
      previewEl.src = previewImage;
    };
    reader.readAsDataURL(file);
  });
  root.querySelectorAll('[data-preset-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      previewImage = btn.getAttribute('data-preset-img');
      selectedPreset = previewImage;
      selectedFile = null;
      previewEl.src = previewImage;
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isLocked) return;
    clearFormErrors(form);

    const title = form.querySelector('#camp-title').value.trim();
    const category_id = form.querySelector('#camp-category').value;
    const status = form.querySelector('#camp-status').value;
    const description = form.querySelector('#camp-description').value.trim();
    const target_amount = Number(form.querySelector('#camp-target').value);
    const deadline = form.querySelector('#camp-deadline').value;

    let valid = true;
    if (!title || title.length < 5) {
      setFieldError(form, 'camp-title', 'Judul kampanye wajib diisi minimal 5 karakter.');
      valid = false;
    }
    if (!category_id) {
      setFieldError(form, 'camp-category', 'Silakan pilih kategori kampanye.');
      valid = false;
    }
    if (!description || description.length < 20) {
      setFieldError(form, 'camp-description', 'Deskripsi kampanye wajib diisi minimal 20 karakter.');
      valid = false;
    }
    if (!target_amount || target_amount < 100000) {
      setFieldError(form, 'camp-target', 'Target donasi minimal Rp100.000.');
      valid = false;
    }
    if (!deadline) {
      setFieldError(form, 'camp-deadline', 'Batas waktu penggalangan wajib diisi.');
      valid = false;
    } else if (deadline <= localToday && !(isEdit && existing?.deadline === deadline)) {
      setFieldError(form, 'camp-deadline', 'Batas waktu harus setelah hari ini.');
      valid = false;
    }

    if (!valid) {
      showToast({ title: 'Validasi Gagal', message: 'Lengkapi seluruh kolom yang wajib diisi.', type: 'error' });
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const imageFile = selectedFile || (selectedPreset ? await presetToFile(selectedPreset) : null);
    const payload = { title, category_id, status, description, target_amount, deadline, imageFile };
    const result = isEdit ? await updateCampaign(existing.id, payload) : await createCampaign(payload);

    if (submitBtn) submitBtn.disabled = false;

    if (!result.ok) {
      const fieldMap = {
        title: 'camp-title',
        category_id: 'camp-category',
        description: 'camp-description',
        target_amount: 'camp-target',
        deadline: 'camp-deadline',
      };
      Object.entries(result.fieldErrors || {}).forEach(([field, message]) => {
        if (fieldMap[field]) setFieldError(form, fieldMap[field], message);
      });
      showToast({ title: 'Gagal Menyimpan', message: result.message, type: 'error' });
      return;
    }
    showToast(
      isEdit
        ? { title: 'Kampanye Diperbarui', message: `"${title}" berhasil disimpan.`, type: 'success' }
        : { title: 'Kampanye Ditambahkan', message: `"${title}" berhasil disimpan.`, type: 'success' }
    );
    navigate('/admin/campaigns');
  });
}