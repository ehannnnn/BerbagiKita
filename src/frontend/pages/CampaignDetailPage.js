import { copyText, escapeHtml, formatDate, formatRupiah, getDaysRemaining, getInitials } from '../assets/js/utils.js';
import { renderCampaignCard } from '../components/CampaignCard.js';
import { Icons } from '../components/Icons.js';
import { openConfirmDialog, openModal, showToast } from '../components/Modal.js';
import {
  clearFormErrors,
  renderEmptyState,
  renderInputField,
  renderStatusBadge,
  renderTextarea,
  setFieldError,
} from '../components/UI.js';
import {
  createCampaignUpdate,
  deleteCampaignUpdate,
  getCampaignById,
  getCampaignDonors,
  getCampaigns,
  getCurrentUser,
  isCampaignOwner,
} from '../data/store.js';
import { bindPublicLayout, renderPublicLayout } from '../layouts/PublicLayout.js';

export async function renderCampaignDetailPage({ root, params }) {
  const user = getCurrentUser();
  const campaign = await getCampaignById(params.id);

  if (!campaign || (campaign.status === 'draft' && !isCampaignOwner(campaign, user))) {
    root.innerHTML = renderPublicLayout({
      activePath: '/campaigns',
      contentHtml: `
        <div class="bk-container py-16">
          ${renderEmptyState({
            title: 'Kampanye Tidak Ditemukan',
            description: 'Kampanye yang Anda cari mungkin telah dihapus atau tautan tidak valid.',
            actionLabel: 'Kembali ke Katalog Kampanye',
            actionHref: '#/campaigns',
            icon: Icons.megaphone('w-7 h-7'),
          })}
        </div>
      `,
    });
    bindPublicLayout(root);
    return;
  }

  const target = Number(campaign.target_amount) || 0;
  const collected = Number(campaign.total_collected) || 0;
  const percent = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const remaining = Math.max(0, target - collected);
  const daysLeft = getDaysRemaining(campaign.deadline);
  const isClosed = campaign.status !== 'active' || daysLeft === 0 || (target > 0 && collected >= target);
  const isDraft = campaign.status === 'draft';

  // Daftar donatur aktual tersinkronisasi persis dengan jumlah orang yang berdonasi
  const [donors, relatedAll] = await Promise.all([
    getCampaignDonors(campaign.id),
    getCampaigns({ status: 'active' }),
  ]);
  const donorCount = Math.max(donors.length, Number(campaign.donors_count) || 0);
  const isOwner = isCampaignOwner(campaign, user);

  const related = relatedAll
    .filter((c) => Number(c.id) !== Number(campaign.id))
    .slice(0, 3);

  const paragraphs = String(campaign.description || '')
    .split(/\n+/)
    .filter(Boolean);

  const storySections = campaign.story_sections?.length
    ? campaign.story_sections
    : [{ heading: 'Latar Belakang & Tujuan Kampanye', body: paragraphs.join(' ') }];

  const gallery = campaign.gallery?.length
    ? campaign.gallery
    : [];

  const faqs = campaign.faqs?.length
    ? campaign.faqs
    : [
        {
          q: 'Bagaimana jika target donasi tidak terkumpul 100%?',
          a: 'Dana yang terkumpul tetap disalurkan sesuai skala prioritas kebutuhan di lapangan dengan laporan transparansi terbuka.',
        },
        {
          q: 'Apakah saya mendapatkan laporan pertanggungjawaban?',
          a: 'Ya, seluruh perkembangan penyaluran dapat dipantau di bagian Kabar Terbaru maupun halaman Riwayat Donasi.',
        },
      ];

  const updates = campaign.updates || [];


  const contentHtml = `
    <div class="bk-container py-6 sm:py-9">
      <!-- Breadcrumb & ID Kampanye (Figma 16:4388) -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <nav class="flex items-center gap-2 text-xs sm:text-sm text-[#64748B] overflow-x-auto whitespace-nowrap" aria-label="Breadcrumb">
          <a href="#/" class="hover:text-[#00685B]">Beranda</a>
          <span>&rsaquo;</span>
          <a href="#/campaigns" class="hover:text-[#00685B]">Kampanye</a>
          <span>&rsaquo;</span>
          <span class="text-[#131B2E] font-semibold truncate">${escapeHtml(campaign.title)}</span>
        </nav>
        <span class="px-3 py-1 rounded-full bg-[#F2F3FF] text-xs font-semibold text-[#3D4946]">
          ID Kampanye: ${escapeHtml(campaign.code || `CMP-${String(campaign.id).padStart(4, '0')}`)}
        </span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <!-- KOLOM UTAMA KIRI -->
        <div class="lg:col-span-8 space-y-6">
          <div class="bk-card p-6 sm:p-8 space-y-5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F3EC] text-[#00685B] text-xs font-semibold">
                ${escapeHtml(campaign.category?.name || 'Sosial')}
              </span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EF] text-[#006947] text-xs font-semibold">
                ${Icons.checkCircle('w-3.5 h-3.5')}
                Terverifikasi 100%
              </span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2F3FF] text-[#3D4946] text-xs font-semibold">
                ${escapeHtml(campaign.manager?.location || 'Indonesia')}
              </span>
            </div>

            <h1 class="text-2xl sm:text-[32px] font-extrabold text-[#131B2E] leading-tight">
              ${escapeHtml(campaign.title)}
            </h1>

            <!-- Organizer Bar -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-[#00685B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  ${escapeHtml(getInitials(campaign.manager?.name))}
                </div>
                <div>
                  <p class="text-sm font-bold text-[#131B2E] inline-flex items-center gap-1.5">
                    <span>${escapeHtml(campaign.manager?.name || 'BerbagiKita Care')}</span>
                    <span class="text-[#00685B]">${Icons.checkCircle('w-4 h-4')}</span>
                  </p>
                  <p class="text-xs text-[#64748B]">Penggalang Dana Terverifikasi &bull; ${escapeHtml(campaign.manager?.description || 'Mitra resmi')}</p>
                </div>
              </div>
              <button type="button" id="share-top-btn" class="bk-btn bk-btn-soft bk-btn-sm">
                ${Icons.share('w-4 h-4')}
                <span>Bagikan</span>
              </button>
            </div>

            <!-- Foto Utama Kampanye -->
            <figure class="space-y-2">
              <div class="rounded-2xl overflow-hidden bg-[#EAEDFF] aspect-video relative">
                <img
                  src="${escapeHtml(campaign.image_url)}"
                  alt="${escapeHtml(campaign.title)}"
                  class="w-full h-full object-cover"
                />
                <span class="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#131B2E]/75 backdrop-blur-xs text-white text-[11px] font-medium">
                  Dokumentasi Lapangan &bull; ${escapeHtml(campaign.manager?.name || 'BerbagiKita')}
                </span>
              </div>
              <figcaption class="text-xs italic text-[#64748B]">
                ${escapeHtml(campaign.short_description || campaign.title)}
              </figcaption>
            </figure>

            <!-- Nav Anchor Chips -->
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <a href="#story-section" data-scroll-sec="story-section" class="px-4 py-1.5 rounded-full bg-[#00685B] text-white text-xs font-semibold">Deskripsi Kampanye</a>
              <a href="#updates-section" data-scroll-sec="updates-section" class="px-4 py-1.5 rounded-full bg-[#F2F3FF] text-[#3D4946] hover:text-[#00685B] text-xs font-semibold">Kabar Terbaru (${updates.length})</a>
              <a href="#donors-section" data-scroll-sec="donors-section" class="px-4 py-1.5 rounded-full bg-[#F2F3FF] text-[#3D4946] hover:text-[#00685B] text-xs font-semibold">Donatur (${donorCount})</a>
              <a href="#faq-section" data-scroll-sec="faq-section" class="px-4 py-1.5 rounded-full bg-[#F2F3FF] text-[#3D4946] hover:text-[#00685B] text-xs font-semibold">FAQ (${faqs.length})</a>
            </div>
          </div>

          <!-- Cerita & Detail Berita Kampanye -->
          <section id="story-section" class="bk-card p-6 sm:p-8 space-y-6">
            <div class="rounded-xl bg-[#F2F3FF] p-4 sm:p-5 flex items-start gap-3">
              <span class="w-9 h-9 rounded-lg bg-white text-[#00685B] flex items-center justify-center shrink-0">
                ${Icons.heart('w-5 h-5')}
              </span>
              <div>
                <p class="text-sm font-bold text-[#131B2E]">Setiap Kepedulian Adalah Harapan Hidup</p>
                <p class="mt-1 text-sm text-[#3D4946] leading-relaxed">${escapeHtml(campaign.lead_quote || campaign.short_description || '')}</p>
              </div>
            </div>

            ${storySections
              .map(
                (sec, idx) => `
              <div class="space-y-3">
                <h2 class="text-lg sm:text-xl font-bold text-[#131B2E]">${escapeHtml(sec.heading)}</h2>
                <p class="text-[15px] text-[#3D4946] leading-relaxed">${escapeHtml(sec.body)}</p>
                ${sec.bullets?.length
                  ? `
                  <ul class="space-y-2.5 pt-1">
                    ${sec.bullets
                      .map(
                        (b) => `
                      <li class="flex items-start gap-2.5 text-sm text-[#3D4946]">
                        <span class="text-[#00685B] mt-0.5 shrink-0">${Icons.checkCircle('w-4 h-4')}</span>
                        <span><strong class="text-[#131B2E]">${escapeHtml(b.title)}:</strong> ${escapeHtml(b.detail)}</span>
                      </li>
                    `
                      )
                      .join('')}
                  </ul>
                `
                  : ''}
              </div>
              ${idx === 0 && gallery.length ? `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  ${gallery
                    .map(
                      (g) => `
                    <figure class="rounded-xl overflow-hidden border border-[#E2E7FF] bg-[#FAF8FF]">
                      <img src="${escapeHtml(g.url)}" alt="${escapeHtml(g.caption)}" class="w-full aspect-[16/10] object-cover" />
                      <figcaption class="px-3.5 py-2.5 text-xs font-medium text-[#3D4946]">${escapeHtml(g.caption)}</figcaption>
                    </figure>
                  `
                    )
                    .join('')}
                </div>
              ` : ''}
            `
              )
              .join('')}


            <!-- Pertanyaan Sering Diajukan (FAQ Accordion sesuai Figma 16:4388) -->
            <div id="faq-section" class="pt-5 border-t border-[#E2E7FF] space-y-3">
              <h2 class="text-base sm:text-lg font-bold text-[#131B2E]">Pertanyaan Sering Diajukan</h2>
              <div class="space-y-2.5">
                ${faqs
                  .map(
                    (item, idx) => `
                  <details class="group rounded-xl border border-[#E2E7FF] bg-[#FAF8FF] overflow-hidden" ${idx === 0 ? 'open' : ''}>
                    <summary class="px-4 py-3.5 text-sm font-bold text-[#131B2E] cursor-pointer flex items-center justify-between gap-3 list-none select-none hover:bg-[#F2F3FF]">
                      <span>${escapeHtml(item.q)}</span>
                      <span class="text-[#00685B] transition-transform group-open:rotate-180 shrink-0">
                        ${Icons.chevronRight('w-4 h-4 rotate-90')}
                      </span>
                    </summary>
                    <div class="px-4 pb-4 pt-1 text-sm text-[#3D4946] leading-relaxed border-t border-[#E2E7FF]/70 bg-white">
                      ${escapeHtml(item.a)}
                    </div>
                  </details>
                `
                  )
                  .join('')}
              </div>
            </div>
          </section>

          <!-- Kabar Terbaru (Figma 16:4388) -->
          <section id="updates-section" class="bk-card p-6 sm:p-8">
            <div class="flex items-center justify-between gap-4 mb-4">
              <h2 class="text-lg sm:text-xl font-bold text-[#131B2E]">Kabar Terbaru (${updates.length})</h2>
              ${isOwner
                ? `<button type="button" id="add-update-btn" class="bk-btn bk-btn-outline bk-btn-sm">Tulis Kabar</button>`
                : `<span class="text-xs font-semibold text-[#00685B]">Laporan Lapangan Berkala</span>`}
            </div>
            ${updates.length
              ? `
                <div class="space-y-3.5">
                  ${updates
                    .map(
                      (u) => `
                    <article class="p-4 sm:p-5 rounded-xl bg-[#F2F3FF] border border-[#E2E7FF] space-y-2">
                      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span class="px-2.5 py-0.5 rounded-full bg-white text-[#00685B] font-bold">${escapeHtml(u.stage || 'Kabar Penyaluran')}</span>
                        <span class="text-[#64748B] font-medium">${formatDate(u.created_at)}</span>
                      </div>
                      <h3 class="text-sm sm:text-base font-bold text-[#131B2E]">${escapeHtml(u.title)}</h3>
                      <p class="text-sm text-[#3D4946] leading-relaxed">${escapeHtml(u.content)}</p>
                      <p class="text-[11px] font-medium text-[#64748B] pt-1">Oleh: ${escapeHtml(campaign.manager?.name || 'Tim BerbagiKita')}</p>
                      ${isOwner ? `<button type="button" data-delete-update="${u.id}" class="text-[11px] font-semibold text-[#BA1A1A] hover:underline cursor-pointer">Hapus kabar</button>` : ''}
                    </article>
                  `
                    )
                    .join('')}
                </div>
              `
              : `<p class="text-sm text-[#64748B] bg-[#F2F3FF] p-4 rounded-xl">Belum ada pembaruan lapangan terbaru untuk kampanye ini.</p>`}
          </section>

          <!-- Riwayat Donatur (Sesuai persis dengan jumlah donatur yang berdonasi) -->
          <section id="donors-section" class="bk-card p-6 sm:p-8">
            <div class="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="text-lg sm:text-xl font-bold text-[#131B2E]">Daftar Donatur (${donorCount})</h2>
                <p class="text-xs sm:text-sm text-[#3D4946]">Menampilkan ${donors.length} donasi terbaru dari total ${donorCount} donasi berhasil pada kampanye ini.</p>
              </div>
              <span class="px-3 py-1 rounded-full bg-[#E0F3EC] text-[#00685B] text-xs font-bold shrink-0">
                ${donorCount} Donatur
              </span>
            </div>

            ${donors.length
              ? `
                <div class="space-y-3">
                  ${donors
                    .map(
                      (d) => `
                    <div class="p-4 rounded-xl bg-[#F2F3FF]/60 border border-[#E2E7FF] flex items-start gap-3.5">
                      <div class="w-10 h-10 rounded-full bg-[#00685B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        ${escapeHtml(getInitials(d.display_name))}
                      </div>
                      <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <p class="text-sm font-bold text-[#131B2E]">${escapeHtml(d.display_name)}</p>
                          <span class="text-sm font-bold text-[#00685B]">${formatRupiah(d.amount)}</span>
                        </div>
                        <p class="text-xs text-[#64748B] mt-0.5">${formatDate(d.paid_at || d.created_at, true)}</p>
                        ${d.message ? `<p class="mt-2 text-sm text-[#3D4946] bg-white p-3 rounded-lg italic">"${escapeHtml(d.message)}"</p>` : ''}
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              `
              : `
                <div class="p-6 rounded-xl bg-[#F2F3FF] text-center text-sm text-[#3D4946]">
                  Jadilah donatur pertama yang mengirimkan doa dan dukungan melalui halaman ini!
                </div>
              `}
          </section>
        </div>

        <!-- KOLOM SAMPING STICKY -->
        <aside class="lg:col-span-4 lg:sticky lg:top-[96px] space-y-5">
          <div class="bk-card p-6 space-y-5">
            <div class="flex items-center justify-between gap-2">
              ${renderStatusBadge(isClosed ? 'closed' : campaign.status)}
              <span class="text-xs font-semibold text-[#3D4946] inline-flex items-center gap-1">
                ${Icons.clock('w-3.5 h-3.5 text-[#00685B]')}
                ${isClosed ? 'Selesai' : `Sisa ${daysLeft} Hari Lagi`}
              </span>
            </div>

            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Dana Terkumpul</p>
              <p class="mt-1 text-2xl sm:text-[30px] font-extrabold text-[#00685B]">${formatRupiah(collected)}</p>
              <div class="mt-1 flex items-center justify-between text-xs text-[#3D4946]">
                <span>Target: <strong class="text-[#131B2E]">${formatRupiah(target)}</strong></span>
                <span class="font-bold text-[#00685B]">${percent}% Tercapai</span>
              </div>
              <div class="mt-2 w-full h-2.5 bg-[#E2E7FF] rounded-full overflow-hidden">
                <div class="h-full bg-[#00685B] rounded-full transition-all duration-300" style="width: ${percent}%"></div>
              </div>
              <div class="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B]">
                <span>Tercapai ${percent}%</span>
                <span>Kekurangan ${formatRupiah(remaining)}</span>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div class="p-3 rounded-xl bg-[#F2F3FF] text-center">
                <p class="text-lg font-extrabold text-[#131B2E]">${donorCount}</p>
                <p class="text-[11px] font-semibold text-[#3D4946]">Donatur Dermawan</p>
              </div>
              <div class="p-3 rounded-xl bg-[#F2F3FF] text-center">
                <p class="text-lg font-extrabold text-[#131B2E]">${isClosed ? '0' : daysLeft}</p>
                <p class="text-[11px] font-semibold text-[#3D4946]">Hari Tersisa</p>
              </div>
            </div>

            ${isClosed
              ? `<button type="button" disabled class="bk-btn bk-btn-soft w-full">${isDraft ? 'Kampanye Belum Aktif' : 'Kampanye Telah Selesai'}</button>`
              : user?.role === 'pengelola'
                ? `
                  <a href="#/admin/campaigns/${campaign.id}/edit" class="bk-btn bk-btn-soft bk-btn-lg w-full font-bold">
                    ${Icons.edit('w-5 h-5')}
                    <span>Kelola Kampanye Ini</span>
                  </a>
                `
                : !user
                  ? `
                    <a href="#/login" class="bk-btn bk-btn-secondary bk-btn-lg w-full font-bold">
                      ${Icons.lock('w-5 h-5')}
                      <span>Masuk untuk Berdonasi</span>
                    </a>
                  `
                  : `
                    <a href="#/donate/${campaign.id}" class="bk-btn bk-btn-secondary bk-btn-lg w-full font-bold">
                      ${Icons.heart('w-5 h-5')}
                      <span>Donasi Sekarang</span>
                    </a>
                  `}

            <button type="button" id="share-campaign-btn" class="bk-btn bk-btn-soft w-full text-sm">
              ${Icons.share('w-4 h-4')}
              <span>Bagikan Kampanye</span>
            </button>

            <div class="p-3.5 rounded-xl bg-[#F0F8F4] border border-[#E0F3EC] flex items-start gap-2.5 text-xs text-[#3D4946]">
              <span class="text-[#00685B] shrink-0 mt-0.5">${Icons.shieldCheck('w-4 h-4')}</span>
              <span>Donasi Anda tercatat di buku kas transparan &amp; dapat dipantau setiap saat.</span>
            </div>
          </div>

          <div class="bk-card p-5 space-y-3.5">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold text-[#131B2E]">Donatur Terbaru (${donorCount})</h3>
              <a href="#donors-section" data-scroll-sec="donors-section" class="text-xs font-semibold text-[#00685B] hover:underline">Lihat semua (${donorCount})</a>
            </div>
            ${donors.length ? `
              <div class="space-y-2.5">
                ${donors
                  .slice(0, 4)
                  .map(
                    (d) => `
                  <div class="p-3 rounded-xl bg-[#F2F3FF]/75 flex items-start gap-2.5">
                    <span class="w-8 h-8 rounded-full bg-[#00685B] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      ${escapeHtml(getInitials(d.display_name))}
                    </span>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-bold text-[#131B2E] truncate">${escapeHtml(d.display_name)}</span>
                        <span class="text-xs font-bold text-[#00685B] shrink-0">${formatRupiah(d.amount)}</span>
                      </div>
                      ${d.message ? `<p class="mt-1 text-[11px] text-[#3D4946] line-clamp-2 italic">"${escapeHtml(d.message)}"</p>` : ''}
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            ` : `<p class="text-xs text-[#64748B]">Belum ada donatur untuk kampanye ini.</p>`}
          </div>
        </aside>
      </div>

      ${related.length ? `
        <section class="mt-14">
          <div class="flex items-center justify-between gap-4 mb-6">
            <h2 class="text-xl sm:text-2xl font-bold text-[#131B2E]">Kampanye Terkait Lainnya</h2>
            <a href="#/campaigns" class="text-sm font-semibold text-[#00685B] hover:underline">Lihat Semua</a>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${related.map((c) => renderCampaignCard(c)).join('')}
          </div>
        </section>
      ` : ''}
    </div>
  `;

  root.innerHTML = renderPublicLayout({ activePath: '/campaigns', contentHtml });
  bindPublicLayout(root);

  const handleShare = () => {
    copyText(window.location.href).then(() => {
      showToast({
        title: 'Tautan Disalin',
        message: 'Tautan kampanye siap dibagikan untuk mengajak lebih banyak kebaikan.',
        type: 'success',
      });
    });
  };
  root.querySelector('#share-campaign-btn')?.addEventListener('click', handleShare);
  root.querySelector('#share-top-btn')?.addEventListener('click', handleShare);

  root.querySelector('#add-update-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Tulis Kabar Terbaru',
      maxWidth: 'max-w-lg',
      contentHtml: `
        <form id="update-form" class="space-y-4" novalidate>
          ${renderInputField({ id: 'upd-title', label: 'Judul Kabar', placeholder: 'Contoh: Penyaluran Tahap 1 Selesai', required: true })}
          ${renderTextarea({ id: 'upd-content', label: 'Isi Kabar', rows: 5, placeholder: 'Ceritakan perkembangan terbaru kepada para donatur...', required: true })}
          <div class="pt-2 flex justify-end gap-2">
            <button type="button" data-modal-close class="bk-btn bk-btn-outline bk-btn-sm">Batal</button>
            <button type="submit" class="bk-btn bk-btn-primary bk-btn-sm">Terbitkan Kabar</button>
          </div>
        </form>
      `,
      onMount: (overlay, close) => {
        const form = overlay.querySelector('#update-form');
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          clearFormErrors(form);
          const title = form.querySelector('#upd-title').value.trim();
          const content = form.querySelector('#upd-content').value.trim();
          let valid = true;
          if (title.length < 3) {
            setFieldError(form, 'upd-title', 'Judul kabar minimal 3 karakter.');
            valid = false;
          }
          if (content.length < 10) {
            setFieldError(form, 'upd-content', 'Isi kabar minimal 10 karakter.');
            valid = false;
          }
          if (!valid) return;
          const result = await createCampaignUpdate(campaign.id, { title, content });
          if (!result.ok) {
            showToast({ title: 'Gagal Menerbitkan Kabar', message: result.message, type: 'error' });
            return;
          }
          close();
          showToast({ title: 'Kabar Diterbitkan', message: 'Kabar terbaru berhasil ditambahkan.', type: 'success' });
          await renderCampaignDetailPage({ root, params });
        });
      },
    });
  });

  root.querySelectorAll('[data-delete-update]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openConfirmDialog({
        title: 'Hapus Kabar?',
        message: 'Kabar ini akan dihapus dari halaman kampanye.',
        confirmLabel: 'Ya, Hapus',
        cancelLabel: 'Batal',
        variant: 'danger',
        onConfirm: async () => {
          const result = await deleteCampaignUpdate(btn.getAttribute('data-delete-update'));
          if (!result.ok) {
            showToast({ title: 'Gagal Menghapus', message: result.message, type: 'error' });
            return;
          }
          await renderCampaignDetailPage({ root, params });
        },
      });
    });
  });

  root.querySelectorAll('[data-scroll-sec]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('data-scroll-sec');
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}