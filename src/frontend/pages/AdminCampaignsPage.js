import { escapeHtml, formatDate, formatNumber, formatRupiah, getDaysRemaining } from '../assets/js/utils.js';
import { Icons } from '../components/Icons.js';
import { openConfirmDialog, showToast } from '../components/Modal.js';
import { renderSearchBar, renderStatusBadge, renderTable } from '../components/UI.js';
import { deleteCampaign, getCampaigns, getCategories, getCurrentUser } from '../data/store.js';
import { bindAdminLayout, renderAdminLayout } from '../layouts/AdminLayout.js';

export async function renderAdminCampaignsPage({ root }) {
  const managerId = getCurrentUser()?.id ?? null;
  const state = {
    search: '',
    categoryId: 'all',
    status: 'all',
    sort: 'latest',
  };

  async function draw() {
    const categories = await getCategories();
    const allCampaigns = await getCampaigns({ managerId });

    // Hitung ringkasan 5 KPI sesuai Figma 16:7910
    const activeCount = allCampaigns.filter((c) => c.status === 'active').length;
    const draftCount = allCampaigns.filter((c) => c.status === 'draft').length;
    const reachedCount = allCampaigns.filter((c) => c.target_amount > 0 && c.total_collected >= c.target_amount).length;
    const closedCount = allCampaigns.filter((c) => c.status === 'closed').length;

    const rawFiltered = await getCampaigns({
      search: '',
      categoryId: state.categoryId,
      status: state.status,
      sort: state.sort,
      managerId,
    });

    const q = state.search.trim().toLowerCase();
    const campaigns = q
      ? rawFiltered.filter((c) => {
          const code = (c.code || `CMP-${String(c.id).padStart(4, '0')}`).toLowerCase();
          const managerName = (c.manager?.name || c.manager || '').toLowerCase();
          return (
            c.title.toLowerCase().includes(q) ||
            managerName.includes(q) ||
            (c.category?.name || '').toLowerCase().includes(q) ||
            code.includes(q)
          );
        })
      : rawFiltered;

    const columns = [
      {
        label: 'Cover',
        render: (c) => `
          <img
            src="${escapeHtml(c.image_url)}"
            alt="${escapeHtml(c.title)}"
            class="w-12 h-9 rounded-lg object-cover shrink-0 bg-[#EAEDFF] border border-[#E2E7FF]"
          />
        `,
      },
      {
        label: 'Judul & ID',
        render: (c) => {
          const code = c.code || `CMP-${String(c.id).padStart(4, '0')}`;
          const managerName = typeof c.manager === 'object' ? c.manager?.name : c.manager;
          return `
            <div class="min-w-[140px] max-w-[185px]">
              <a href="#/campaigns/${c.id}" class="font-bold text-[#131B2E] hover:text-[#00685B] line-clamp-1">${escapeHtml(c.title)}</a>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="px-1.5 py-0.5 rounded bg-[#F2F3FF] text-[#3D4946] font-mono text-[10px] font-bold shrink-0">${escapeHtml(code)}</span>
                <span class="text-[11px] text-[#64748B] truncate">${escapeHtml(managerName || 'Pengelola')}</span>
              </div>
            </div>
          `;
        },
      },
      {
        label: 'Kategori',
        render: (c) =>
          `<span class="inline-flex items-center px-2 py-0.5 rounded-full bg-[#E0F3EC] text-[#00685B] text-[11px] font-semibold whitespace-nowrap">${escapeHtml(c.category?.name || 'Umum')}</span>`,
      },
      {
        label: 'Target',
        className: 'whitespace-nowrap text-xs font-medium text-[#3D4946]',
        render: (c) => formatRupiah(c.target_amount),
      },
      {
        label: 'Terkumpul',
        className: 'whitespace-nowrap text-xs font-bold text-[#00685B]',
        render: (c) => formatRupiah(c.total_collected),
      },
      {
        label: 'Progres',
        render: (c) => {
          const pct = c.target_amount > 0 ? Math.min(100, Math.round((c.total_collected / c.target_amount) * 100)) : 0;
          return `
            <div class="min-w-[105px]">
              <div class="flex items-center justify-between text-[11px] mb-1">
                <span class="font-bold text-[#00685B]">${pct}%</span>
                <span class="text-[#64748B]">${formatNumber(c.donors_count)} donatur</span>
              </div>
              <div class="w-full h-1.5 bg-[#E2E7FF] rounded-full overflow-hidden">
                <div class="h-full ${pct >= 100 ? 'bg-[#006947]' : 'bg-[#00685B]'} rounded-full" style="width: ${pct}%"></div>
              </div>
            </div>
          `;
        },
      },
      {
        label: 'Status',
        render: (c) => {
          const daysLeft = getDaysRemaining(c.deadline);
          return `
            <div class="space-y-0.5 whitespace-nowrap">
              ${renderStatusBadge(c.status)}
              <p class="text-[10px] text-[#64748B]">${formatDate(c.deadline)} (${daysLeft}h)</p>
            </div>
          `;
        },
      },
      {
        label: 'Aksi',
        className: 'text-right whitespace-nowrap',
        render: (c) => `
          <div class="inline-flex items-center justify-end gap-1">
            <a href="#/campaigns/${c.id}" class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E2E7FF] bg-white text-[#131B2E] hover:border-[#00685B] hover:text-[#00685B] transition-colors" title="Detail Kampanye" aria-label="Detail Kampanye">
              ${Icons.eye('w-3.5 h-3.5')}
            </a>
            <a href="#/admin/campaigns/${c.id}/edit" class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E2E7FF] bg-white text-[#131B2E] hover:border-[#00685B] hover:text-[#00685B] transition-colors" title="Edit Kampanye" aria-label="Edit Kampanye">
              ${Icons.edit('w-3.5 h-3.5')}
            </a>
            <button type="button" data-delete-campaign="${c.id}" class="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FDECEC] text-[#BA1A1A] hover:bg-[#BA1A1A] hover:text-white transition-colors cursor-pointer" title="Hapus Kampanye" aria-label="Hapus Kampanye">
              ${Icons.trash('w-3.5 h-3.5')}
            </button>
          </div>
        `,
      },
    ];

    const hasActiveFilter =
      state.search.trim() !== '' || state.categoryId !== 'all' || state.status !== 'all' || state.sort !== 'latest';

    const contentHtml = `
      <div class="space-y-6">
        <!-- Header Bar (Figma 16:7910) -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-2xl sm:text-[28px] font-extrabold text-[#131B2E]">Kampanye Saya</h2>
            <p class="text-sm text-[#3D4946] mt-0.5">Kelola, pantau progres dana, dan perbarui rincian program sosial Anda.</p>
          </div>
          <a href="#/admin/campaigns/create" class="bk-btn bk-btn-primary shrink-0">
            ${Icons.plus('w-4 h-4')}
            <span>Buat Kampanye</span>
          </a>
        </div>

        <!-- 5 Mini Summary Cards (Figma 16:7910) -->
        <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
          <div class="bk-card p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Total Program</p>
            <p class="mt-2 text-2xl font-extrabold text-[#131B2E]">${formatNumber(allCampaigns.length)}</p>
            <p class="mt-1 text-[11px] text-[#64748B]">Terdaftar di sistem</p>
          </div>
          <div class="bk-card p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#006947]">Aktif Berjalan</p>
            <p class="mt-2 text-2xl font-extrabold text-[#00685B]">${formatNumber(activeCount)}</p>
            <p class="mt-1 text-[11px] text-[#006947]">Menerima donasi publik</p>
          </div>
          <div class="bk-card p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">Draf Tersimpan</p>
            <p class="mt-2 text-2xl font-extrabold text-[#D97706]">${formatNumber(draftCount)}</p>
            <p class="mt-1 text-[11px] text-[#64748B]">Menunggu publikasi</p>
          </div>
          <div class="bk-card p-4">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#00685B]">Target Capai</p>
            <p class="mt-2 text-2xl font-extrabold text-[#00685B]">${formatNumber(reachedCount)}</p>
            <p class="mt-1 text-[11px] text-[#64748B]">Mencapai &ge; 100% target</p>
          </div>
          <div class="bk-card p-4 col-span-2 sm:col-span-1">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Arsip / Tutup</p>
            <p class="mt-2 text-2xl font-extrabold text-[#3D4946]">${formatNumber(closedCount)}</p>
            <p class="mt-1 text-[11px] text-[#64748B]">Program telah selesai</p>
          </div>
        </div>

        <!-- Filter & Search Bar -->
        <div class="bk-card p-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div class="sm:col-span-2 lg:col-span-5">
              ${renderSearchBar({
                id: 'admin-campaign-search',
                placeholder: 'Cari judul kampanye atau ID (mis. CMP-0001)...',
                value: state.search,
                showButton: false,
              })}
            </div>
            <div class="lg:col-span-2">
              <select id="admin-campaign-cat" class="bk-input text-xs sm:text-sm">
                <option value="all">Semua Kategori</option>
                ${categories
                  .map(
                    (cat) =>
                      `<option value="${cat.id}" ${String(state.categoryId) === String(cat.id) ? 'selected' : ''}>${escapeHtml(cat.name)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="lg:col-span-2">
              <select id="admin-campaign-status" class="bk-input text-xs sm:text-sm">
                <option value="all" ${state.status === 'all' ? 'selected' : ''}>Semua Status</option>
                <option value="active" ${state.status === 'active' ? 'selected' : ''}>Aktif</option>
                <option value="draft" ${state.status === 'draft' ? 'selected' : ''}>Draf</option>
                <option value="closed" ${state.status === 'closed' ? 'selected' : ''}>Ditutup / Selesai</option>
              </select>
            </div>
            <div class="lg:col-span-2">
              <select id="admin-campaign-sort" class="bk-input text-xs sm:text-sm">
                <option value="latest" ${state.sort === 'latest' ? 'selected' : ''}>Terbaru Ditambahkan</option>
                <option value="most_funded" ${state.sort === 'most_funded' ? 'selected' : ''}>Donasi Terbanyak</option>
                <option value="ending_soon" ${state.sort === 'ending_soon' ? 'selected' : ''}>Segera Berakhir</option>
              </select>
            </div>
            <div class="lg:col-span-1 flex justify-end">
              <button type="button" id="admin-campaign-reset" ${hasActiveFilter ? '' : 'disabled'} class="bk-btn bk-btn-outline bk-btn-sm w-full disabled:opacity-45">
                Reset
              </button>
            </div>
          </div>
        </div>

        <!-- Tabel Kampanye -->
        <div>
          <div class="flex items-center justify-between text-xs text-[#64748B] mb-2.5 px-1">
            <span>Menampilkan <strong class="text-[#131B2E]">${campaigns.length}</strong> dari ${allCampaigns.length} kampanye</span>
          </div>
          ${renderTable({
            columns,
            rows: campaigns,
            emptyTitle: 'Belum Ada Kampanye Sesuai Filter',
            emptyDescription: 'Coba ubah filter pencarian atau buat kampanye baru untuk mulai menggalang donasi.',
          })}
        </div>

        <!-- Prinsip Akuntabilitas (Figma 16:7910) -->
        <div class="rounded-2xl bg-[#E0F3EC]/65 border border-[#00685B]/15 p-5 flex items-start gap-3.5">
          <span class="w-10 h-10 rounded-xl bg-white text-[#00685B] flex items-center justify-center shrink-0 shadow-2xs">
            ${Icons.shieldCheck('w-5 h-5')}
          </span>
          <div class="text-xs sm:text-sm text-[#3D4946] leading-relaxed">
            <p class="font-bold text-[#00685B]">Prinsip Akuntabilitas &amp; Verifikasi Kampanye</p>
            <p class="mt-1">
              Pastikan setiap perubahan target dana, tenggat waktu, maupun laporan kabar terbaru disertai dokumentasi yang dapat dipertanggungjawabkan agar kepercayaan donatur tetap terjaga.
            </p>
          </div>
        </div>
      </div>
    `;

    root.innerHTML = renderAdminLayout({
      activePath: '/admin/campaigns',
      title: 'Manajemen Kampanye',
      breadcrumbs: [
        { label: 'Pengelola', href: '#/admin/dashboard' },
        { label: 'Kampanye Saya' },
      ],
      contentHtml,
    });
    bindAdminLayout(root);

    const searchInput = root.querySelector('#admin-campaign-search');
    searchInput?.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      state.search = e.target.value;
      draw();
      const restored = root.querySelector('#admin-campaign-search');
      if (restored) {
        restored.focus();
        if (typeof pos === 'number') restored.setSelectionRange(pos, pos);
      }
    });

    root.querySelector('#admin-campaign-cat')?.addEventListener('change', (e) => {
      state.categoryId = e.target.value;
      draw();
    });

    root.querySelector('#admin-campaign-status')?.addEventListener('change', (e) => {
      state.status = e.target.value;
      draw();
    });

    root.querySelector('#admin-campaign-sort')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      draw();
    });

    root.querySelector('#admin-campaign-reset')?.addEventListener('click', () => {
      state.search = '';
      state.categoryId = 'all';
      state.status = 'all';
      state.sort = 'latest';
      draw();
    });

    root.querySelectorAll('[data-delete-campaign]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-delete-campaign'));
        const target = allCampaigns.find((c) => Number(c.id) === id);
        openConfirmDialog({
          title: 'Hapus Kampanye?',
          message: `Anda yakin ingin menghapus kampanye "${target?.title || ''}"? Tindakan ini tidak dapat dibatalkan.`,
          confirmLabel: 'Ya, Hapus',
          cancelLabel: 'Batal',
          variant: 'danger',
          onConfirm: async () => {
            const result = await deleteCampaign(id);
            if (!result.ok) {
              showToast({
                title: 'Kampanye Tidak Dapat Dihapus',
                message: result.message,
                type: 'warning',
              });
              return;
            }
            showToast({
              title: 'Kampanye Dihapus',
              message: `"${target?.title || ''}" telah dihapus.`,
              type: 'success',
            });
            await draw();
          },
        });
      });
    });
  }

  await draw();
}