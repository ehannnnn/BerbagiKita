import { escapeHtml } from '../assets/js/utils.js';
import { renderCampaignCard } from '../components/CampaignCard.js';
import { Icons } from '../components/Icons.js';
import { renderEmptyState, renderPagination, renderSearchBar } from '../components/UI.js';
import { getCampaigns, getCategories } from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';

const PER_PAGE = 6;

export async function renderCampaignsPage({ root, query }) {
  const state = {
    search: query.get('q') || '',
    categoryId: query.get('category') || 'all',
    sort: query.get('sort') || 'latest',
    page: Math.max(1, Number(query.get('page')) || 1),
  };

  async function draw() {
    const categories = await getCategories();
    const filtered = await getCampaigns({
      search: state.search,
      categoryId: state.categoryId,
      sort: state.sort,
    }).filter((c) => c.status !== 'draft');

    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = (state.page - 1) * PER_PAGE;
    const paginated = filtered.slice(startIdx, startIdx + PER_PAGE);

    const contentHtml = `
      <section class="bg-white border-b border-[#E6EAF0]">
        <div class="bk-container py-10 sm:py-12">
          <div class="max-w-3xl">
            <span class="text-xs font-bold uppercase tracking-wider text-[#087F70]">Katalog Kebaikan</span>
            <h1 class="mt-1.5 text-[28px] sm:text-[32px] font-bold text-[#17243A]">Jelajahi Kampanye Kebaikan</h1>
            <p class="mt-2 text-sm sm:text-base text-[#526071]">
              Temukan program sosial terverifikasi dan salurkan donasi Anda secara langsung dan transparan.
            </p>
          </div>

          <div class="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div class="lg:col-span-8">
              ${renderSearchBar({
                id: 'catalog-search-input',
                value: state.search,
                placeholder: 'Cari judul kampanye, penggalang dana, atau topik kebaikan...',
                buttonLabel: 'Cari Kampanye',
              })}
            </div>
            <div class="lg:col-span-4 flex items-center gap-2">
              <label for="catalog-sort" class="text-xs font-semibold text-[#526071] shrink-0">Urutkan:</label>
              <select id="catalog-sort" class="bk-select text-sm">
                <option value="latest" ${state.sort === 'latest' ? 'selected' : ''}>Terbaru</option>
                <option value="most_funded" ${state.sort === 'most_funded' ? 'selected' : ''}>Donasi Terbanyak</option>
                <option value="ending_soon" ${state.sort === 'ending_soon' ? 'selected' : ''}>Segera Berakhir</option>
              </select>
            </div>
          </div>

          <!-- Filter Kategori -->
          <div class="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              data-cat-filter="all"
              class="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                state.categoryId === 'all'
                  ? 'bg-[#087F70] text-white shadow-xs'
                  : 'bg-[#F7F8FC] text-[#526071] border border-[#E6EAF0] hover:border-[#087F70] hover:text-[#087F70]'
              }"
            >
              Semua Kategori
            </button>
            ${categories
              .map((cat) => {
                const active = String(state.categoryId) === String(cat.id);
                return `
                  <button
                    type="button"
                    data-cat-filter="${cat.id}"
                    class="px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#087F70] text-white shadow-xs'
                        : 'bg-[#F7F8FC] text-[#526071] border border-[#E6EAF0] hover:border-[#087F70] hover:text-[#087F70]'
                    }"
                  >
                    ${escapeHtml(cat.name)}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </section>

      <section class="bk-container py-10">
        <div class="flex items-center justify-between gap-4 mb-6">
          <p class="text-sm text-[#526071]">
            Menampilkan <strong class="text-[#17243A]">${paginated.length}</strong> dari <strong class="text-[#17243A]">${filtered.length}</strong> kampanye
          </p>
          ${(state.search || state.categoryId !== 'all') ? `
            <button type="button" id="reset-filters-btn" class="text-xs font-semibold text-[#087F70] hover:underline cursor-pointer">
              Reset Filter
            </button>
          ` : ''}
        </div>

        ${paginated.length
          ? `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              ${paginated.map((c) => renderCampaignCard(c)).join('')}
            </div>
            ${renderPagination({ currentPage: state.page, totalPages })}
          `
          : renderEmptyState({
              title: 'Kampanye tidak ditemukan',
              description: 'Tidak ada kampanye yang sesuai dengan pencarian atau filter kategori yang Anda pilih.',
              actionLabel: 'Tampilkan Semua Kampanye',
              actionId: 'empty-reset-btn',
              icon: Icons.search('w-7 h-7'),
            })}
      </section>
    `;

    root.innerHTML = renderPublicLayout({ activePath: '/campaigns', contentHtml });
    bindPublicLayout(root);

    const searchForm = root.querySelector('[data-search-form]');
    const searchInput = root.querySelector('#catalog-search-input');
    searchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.search = searchInput.value.trim();
      state.page = 1;
      draw();
    });

    root.querySelector('#catalog-sort')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      state.page = 1;
      draw();
    });

    root.querySelectorAll('[data-cat-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.categoryId = btn.getAttribute('data-cat-filter');
        state.page = 1;
        draw();
      });
    });

    root.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPage = Number(btn.getAttribute('data-page'));
        if (nextPage >= 1 && nextPage <= totalPages) {
          state.page = nextPage;
          draw();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    const resetAll = () => {
      state.search = '';
      state.categoryId = 'all';
      state.sort = 'latest';
      state.page = 1;
      draw();
    };
    root.querySelector('#reset-filters-btn')?.addEventListener('click', resetAll);
    root.querySelector('#empty-reset-btn')?.addEventListener('click', resetAll);
  }

  await draw();
}