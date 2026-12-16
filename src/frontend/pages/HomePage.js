import { escapeHtml } from '../assets/js/utils.js';
import { renderCampaignCard } from '../components/CampaignCard.js';
import { Icons } from '../components/Icons.js';
import { renderEmptyState, renderPagination } from '../components/UI.js';
import { getCampaigns, getCategories } from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';

const PER_PAGE = 6;

export async function renderHomePage({ root, query }) {
  const state = {
    search: query.get('q') || '',
    categoryId: query.get('category') || 'all',
    status: 'active',
    page: Math.max(1, Number(query.get('page')) || 1),
  };

  async function draw() {
    const categories = await getCategories();
    const allMatching = await getCampaigns({
      search: state.search,
      categoryId: state.categoryId,
      status: state.status,
      sort: 'latest',
    });

    const totalPages = Math.max(1, Math.ceil(allMatching.length / PER_PAGE));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = (state.page - 1) * PER_PAGE;
    const displayedCampaigns = allMatching.slice(startIdx, startIdx + PER_PAGE);

    const contentHtml = `
      <!-- HERO SECTION (Figma 16:3229) -->
      <section class="w-full bg-[#FAF8FF]">
        <div class="bk-container py-10 sm:py-14 lg:py-16">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <!-- Kolom Kiri -->
            <div class="lg:col-span-6 space-y-6">
              <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F2F3FF] text-[#00685B] text-xs font-semibold tracking-[0.06em] uppercase">
                <span class="w-2 h-2 rounded-full bg-[#00685B]"></span>
                GOTONG ROYONG DIGITAL
              </div>

              <h1 class="text-[34px] sm:text-[42px] lg:text-[46px] font-extrabold text-[#131B2E] leading-[1.16] tracking-[-0.025em]">
                Berbagi Kebaikan, Pantau Setiap Donasi
              </h1>

              <p class="text-[16px] sm:text-[17px] text-[#3D4946] leading-[1.65] max-w-xl">
                Wujudkan kepedulian nyata melalui platform urun dana sosial yang amanah, terverifikasi, dan menghadirkan laporan penyaluran dana secara transparan.
              </p>

              <!-- Search Bar Hero (Figma pill style) -->
              <form id="hero-search-form" class="pt-1 max-w-[576px]">
                <div class="flex items-center gap-2 bg-white rounded-full pl-5 pr-1.5 py-1.5 shadow-[0_4px_12px_rgba(19,27,46,0.08)] border border-[#E2E7FF] focus-within:border-[#00685B] focus-within:ring-3 focus-within:ring-[#00685B]/15 transition-all">
                  <span class="text-[#3D4946] shrink-0">${Icons.search('w-5 h-5')}</span>
                  <input
                    id="hero-search-input"
                    type="search"
                    value="${escapeHtml(state.search)}"
                    placeholder="Cari kampanye..."
                    class="w-full min-w-0 bg-transparent text-[15px] text-[#131B2E] placeholder:text-[#64748B] focus:outline-none py-2 px-1"
                  />
                  <button type="submit" class="bk-btn bk-btn-primary bk-btn-sm px-6 shrink-0">
                    Cari
                  </button>
                </div>
              </form>

              <!-- Indikator Kepercayaan -->
              <div class="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-[13px] font-semibold text-[#3D4946]">
                <span class="inline-flex items-center gap-1.5">
                  <span class="text-[#00685B] shrink-0">${Icons.checkCircle('w-4 h-4')}</span>
                  100% Terverifikasi
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="text-[#00685B] shrink-0">${Icons.chart('w-4 h-4')}</span>
                  Laporan Real-Time
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="text-[#00685B] shrink-0">${Icons.users('w-4 h-4')}</span>
                  12.400+ Donatur Aktif
                </span>
              </div>
            </div>

            <!-- Kolom Kanan: Ilustrasi Gotong Royong -->
            <div class="lg:col-span-6 relative">
              <div class="pointer-events-none absolute inset-4 rounded-full bg-[#00685B]/10 blur-3xl"></div>
              <div class="relative rounded-2xl overflow-hidden shadow-[0_14px_34px_rgba(19,27,46,0.10)] border border-white bg-white p-2">
                <img
                  src="/assets/images/hero-gotong-royong.jpg"
                  alt="Ilustrasi komunitas Indonesia saling membantu dalam semangat gotong royong"
                  class="w-full aspect-[4/3] object-cover rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- FILTER BAR (Figma 16:3271: #F2F3FF rounded-xl) -->
      <section id="katalog-beranda" class="bk-container pb-8">
        <div class="bg-[#F2F3FF] p-2 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div class="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0" role="tablist" aria-label="Filter kategori kampanye">
            <button
              type="button"
              data-home-category="all"
              class="px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                state.categoryId === 'all'
                  ? 'bg-[#00685B] text-white shadow-xs'
                  : 'bg-white text-[#3D4946] hover:text-[#00685B]'
              }"
            >
              Semua
            </button>
            ${categories
              .map((cat) => {
                const active = String(state.categoryId) === String(cat.id);
                return `
                  <button
                    type="button"
                    data-home-category="${cat.id}"
                    class="px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#00685B] text-white shadow-xs'
                        : 'bg-white text-[#3D4946] hover:text-[#00685B]'
                    }"
                  >
                    ${escapeHtml(cat.name)}
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="flex items-center justify-end gap-2 shrink-0">
            <div class="inline-flex items-center gap-2 bg-white rounded-full px-3.5 py-1.5 shadow-2xs text-xs sm:text-sm font-semibold text-[#131B2E]">
              <span class="text-[#00685B]">${Icons.tag('w-3.5 h-3.5')}</span>
              <label for="home-status-select" class="sr-only">Filter Status</label>
              <select id="home-status-select" class="bg-transparent focus:outline-none cursor-pointer font-semibold text-[#131B2E] pr-1">
                <option value="active" ${state.status === 'active' ? 'selected' : ''}>Status: Aktif</option>
                <option value="all" ${state.status === 'all' ? 'selected' : ''}>Status: Semua</option>
                <option value="closed" ${state.status === 'closed' ? 'selected' : ''}>Status: Selesai</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <!-- GRID KARTU KAMPANYE 3 KOLOM (Figma 16:3292) -->
      <section class="bk-container pb-6">
        ${(state.search || state.categoryId !== 'all' || state.status !== 'active') ? `
          <div class="flex items-center justify-between gap-4 mb-5">
            <p class="text-sm text-[#3D4946]">
              Menampilkan <strong class="text-[#131B2E]">${allMatching.length}</strong> kampanye
              ${state.search ? `untuk kata kunci "<strong class="text-[#00685B]">${escapeHtml(state.search)}</strong>"` : ''}
            </p>
            <button type="button" id="home-reset-filter" class="text-sm font-semibold text-[#00685B] hover:underline cursor-pointer">
              Reset Filter
            </button>
          </div>
        ` : ''}

        ${displayedCampaigns.length
          ? `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              ${displayedCampaigns.map((c) => renderCampaignCard(c)).join('')}
            </div>

            ${totalPages > 1
              ? renderPagination({ currentPage: state.page, totalPages })
              : `
                <div class="mt-8 flex justify-center">
                  <a href="#/campaigns" class="bk-btn bk-btn-outline">
                    <span>Jelajahi Seluruh Kampanye</span>
                    ${Icons.arrowRight('w-4 h-4')}
                  </a>
                </div>
              `}
          `
          : renderEmptyState({
              title: 'Kampanye tidak ditemukan',
              description: 'Tidak ada kampanye yang sesuai dengan kata kunci atau kategori yang dipilih.',
              actionLabel: 'Tampilkan Semua Kampanye',
              actionId: 'home-empty-reset',
            })}
      </section>

      <!-- TENTANG KAMI & CARA KERJA RINGKAS -->
      <section id="tentang-kami" class="bk-container pt-10">
        <div class="bk-card p-6 sm:p-10 bg-white">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-[#00685B]">Gotong Royong Transparan</span>
              <h2 class="mt-1 text-2xl sm:text-[28px] font-bold text-[#131B2E]">Berdonasi Mudah dalam Tiga Langkah</h2>
            </div>
            <a href="#/campaigns" class="text-sm font-semibold text-[#00685B] hover:underline inline-flex items-center gap-1">
              <span>Lihat Semua Kampanye</span>
              ${Icons.arrowRight('w-4 h-4')}
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div class="rounded-2xl bg-[#F2F3FF] p-5 space-y-2.5">
              <div class="w-10 h-10 rounded-xl bg-[#00685B] text-white flex items-center justify-center font-bold text-sm">01</div>
              <h3 class="text-base font-bold text-[#131B2E]">Pilih Kampanye</h3>
              <p class="text-sm text-[#3D4946]">Telusuri program pendidikan, kesehatan, bencana, atau sosial yang telah terverifikasi.</p>
            </div>
            <div class="rounded-2xl bg-[#F2F3FF] p-5 space-y-2.5">
              <div class="w-10 h-10 rounded-xl bg-[#00685B] text-white flex items-center justify-center font-bold text-sm">02</div>
              <h3 class="text-base font-bold text-[#131B2E]">Tentukan Nominal Donasi</h3>
              <p class="text-sm text-[#3D4946]">Pilih nominal mulai Rp10.000, tuliskan doa, dan pilih metode pembayaran simulasi.</p>
            </div>
            <div class="rounded-2xl bg-[#F2F3FF] p-5 space-y-2.5">
              <div class="w-10 h-10 rounded-xl bg-[#00685B] text-white flex items-center justify-center font-bold text-sm">03</div>
              <h3 class="text-base font-bold text-[#131B2E]">Pantau Penyaluran</h3>
              <p class="text-sm text-[#3D4946]">Dapatkan tanda terima digital dan pantau riwayat donasi serta kabar penyaluran secara real-time.</p>
            </div>
          </div>
        </div>
      </section>
    `;

    root.innerHTML = renderPublicLayout({ activePath: '/', contentHtml });
    bindPublicLayout(root);

    root.querySelector('#hero-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.search = root.querySelector('#hero-search-input').value.trim();
      state.page = 1;
      draw();
      document.getElementById('katalog-beranda')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    root.querySelectorAll('[data-home-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.categoryId = btn.getAttribute('data-home-category');
        state.page = 1;
        draw();
      });
    });

    root.querySelector('#home-status-select')?.addEventListener('change', (e) => {
      state.status = e.target.value;
      state.page = 1;
      draw();
    });

    root.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPage = Number(btn.getAttribute('data-page'));
        if (nextPage >= 1 && nextPage <= totalPages) {
          state.page = nextPage;
          draw();
          document.getElementById('katalog-beranda')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    const resetHome = () => {
      state.search = '';
      state.categoryId = 'all';
      state.status = 'active';
      state.page = 1;
      draw();
    };
    root.querySelector('#home-reset-filter')?.addEventListener('click', resetHome);
    root.querySelector('#home-empty-reset')?.addEventListener('click', resetHome);
  }

  await draw();

  if (query.get('section') === 'tentang-kami') {
    setTimeout(() => {
      document.getElementById('tentang-kami')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }
}