import { escapeHtml, formatRupiah, getDaysRemaining } from '../assets/js/utils.js';
import { getCurrentUser } from '../services/auth.js';
import { getCategoryIcon, Icons } from './Icons.js';
import { renderStatusBadge } from './UI.js';

/**
 * Kartu Kampanye & Kartu Kategori sesuai desain Figma BerbagiKita
 */
export function renderCampaignCard(campaign) {
  const user = getCurrentUser();
  const target = Number(campaign.target_amount) || 0;
  const collected = Number(campaign.total_collected) || 0;
  const percent = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
  const daysLeft = getDaysRemaining(campaign.deadline);
  const isClosed = campaign.status !== 'active' || daysLeft === 0 || (target > 0 && collected >= target);
  const closedLabel = campaign.status === 'draft' ? 'Kampanye belum aktif' : 'Kampanye selesai';

  return `
    <article class="bk-card bk-card-hover overflow-hidden flex flex-col h-full bg-white rounded-xl">
      <a href="#/campaigns/${campaign.id}" class="relative block aspect-video w-full bg-[#EAEDFF] overflow-hidden group">
        <img
          src="${escapeHtml(campaign.image_url)}"
          alt="${escapeHtml(campaign.title)}"
          class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <span class="absolute top-4 left-4 inline-flex items-center bg-white/95 backdrop-blur-xs text-[#00685B] text-xs font-semibold px-4 py-1 rounded-full shadow-xs">
          ${escapeHtml(campaign.category?.name || 'Sosial')}
        </span>
        ${isClosed ? `<span class="absolute top-4 right-4">${renderStatusBadge(campaign.status === 'draft' ? 'draft' : 'closed')}</span>` : ''}
      </a>

      <div class="p-6 flex flex-col flex-1">
        <div>
          <h3 class="text-[19px] font-semibold text-[#131B2E] leading-snug line-clamp-2">
            <a href="#/campaigns/${campaign.id}" class="hover:text-[#00685B] transition-colors">
              ${escapeHtml(campaign.title)}
            </a>
          </h3>
          <p class="mt-1.5 text-sm text-[#3D4946] line-clamp-2 leading-relaxed">
            ${escapeHtml(campaign.short_description || campaign.description)}
          </p>
        </div>

        <div class="mt-auto pt-5 space-y-2.5">
          <div>
            <div class="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span class="text-[#3D4946]">Progres Dana</span>
              <span class="text-sm font-semibold text-[#00685B]">${percent}%</span>
            </div>
            <div class="w-full h-2 bg-[#E2E7FF] rounded-full overflow-hidden">
              <div
                class="h-full rounded-full bg-[#00685B] transition-all duration-300"
                style="width: ${percent}%"
              ></div>
            </div>
          </div>

          <p class="text-sm text-[#3D4946] leading-snug">
            <strong class="font-semibold text-[#131B2E]">Terkumpul ${formatRupiah(collected)}</strong>
            <span> dari ${formatRupiah(target)}</span>
          </p>

          <p class="inline-flex items-center gap-1.5 text-xs ${daysLeft <= 7 && !isClosed ? 'text-[#B45309] font-semibold' : 'text-[#3D4946]'}">
            ${Icons.clock('w-4 h-4 shrink-0')}
            <span>${isClosed ? closedLabel : `${daysLeft} hari tersisa`}</span>
          </p>

          <div class="pt-1">
            ${isClosed ? `
              <a href="#/campaigns/${campaign.id}" class="bk-btn bk-btn-soft w-full text-sm">
                Lihat Laporan Kampanye
              </a>
            ` : user?.role === 'pengelola' ? `
              <a href="#/campaigns/${campaign.id}" class="bk-btn bk-btn-soft w-full text-sm font-semibold">
                Lihat Kampanye
              </a>
            ` : !user ? `
              <a href="#/login" class="bk-btn bk-btn-secondary w-full text-sm font-semibold">
                Masuk untuk Berdonasi
              </a>
            ` : `
              <a href="#/donate/${campaign.id}" class="bk-btn bk-btn-secondary w-full text-sm font-semibold">
                Donasi Sekarang
              </a>
            `}
          </div>
        </div>
      </div>
    </article>
  `;
}

export function renderCategoryCard(category, campaignCount = 0) {
  return `
    <a
      href="#/campaigns?category=${encodeURIComponent(category.id)}"
      class="bk-card bk-card-hover p-5 flex flex-col items-start gap-3 group"
    >
      <div class="w-12 h-12 rounded-2xl bg-[#E0F3EC] text-[#00685B] flex items-center justify-center group-hover:bg-[#00685B] group-hover:text-white transition-colors">
        ${getCategoryIcon(category.icon, 'w-6 h-6')}
      </div>
      <div>
        <h3 class="text-base font-semibold text-[#131B2E] group-hover:text-[#00685B] transition-colors">
          ${escapeHtml(category.name)}
        </h3>
        <p class="mt-1 text-xs text-[#3D4946] line-clamp-2 leading-relaxed">
          ${escapeHtml(category.description)}
        </p>
      </div>
      <span class="mt-auto text-xs font-semibold text-[#00685B] inline-flex items-center gap-1">
        ${campaignCount} kampanye ${Icons.arrowRight('w-3.5 h-3.5')}
      </span>
    </a>
  `;
}