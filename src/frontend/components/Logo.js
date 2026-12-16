/**
 * Logo SVG Original BerbagiKita — GOTONG ROYONG DIGITAL
 * Konsisten dengan warna hijau teal Figma (#00685B)
 */
export function renderLogo({
  variant = 'default', // 'default' | 'light' | 'compact' | 'admin'
  href = '#/',
  size = 'md', // 'sm' | 'md' | 'lg'
  subtitle = 'GOTONG ROYONG DIGITAL',
} = {}) {
  const isLight = variant === 'light';
  const sizes = {
    sm: { box: 'w-9 h-9', title: 'text-[17px]', sub: 'text-[9px]' },
    md: { box: 'w-10 h-10', title: 'text-[19px]', sub: 'text-[9.5px]' },
    lg: { box: 'w-11 h-11', title: 'text-[22px]', sub: 'text-[10px]' },
  };
  const s = sizes[size] || sizes.md;

  const iconBg = isLight ? 'rgba(255,255,255,0.16)' : '#00685B';
  const iconBorder = isLight ? 'rgba(255,255,255,0.28)' : 'transparent';
  const titleColor = isLight ? 'text-white' : 'text-[#00685B]';
  const subColor = isLight ? 'text-[#83F6E0]' : 'text-[#3D4946]';

  const content = `
    <span class="inline-flex items-center gap-2.5 select-none shrink-0">
      <svg class="${s.box} shrink-0 drop-shadow-xs" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="1" y="1" width="42" height="42" rx="12" fill="${iconBg}" stroke="${iconBorder}" stroke-width="1.5"/>
        <path d="M22 18.6C22 18.6 17.5 15.7 17.5 12.8C17.5 11.2 18.75 10 20.3 10C21.15 10 21.85 10.45 22 11.1C22.15 10.45 22.85 10 23.7 10C25.25 10 26.5 11.2 26.5 12.8C26.5 15.7 22 18.6 22 18.6Z" fill="#FEA619"/>
        <path d="M10.5 26.2C10.5 24.4 11.9 23 13.7 23H18.2C19.3 23 20.3 23.6 20.8 24.5L22 26.5L23.2 24.5C23.7 23.6 24.7 23 25.8 23H30.3C32.1 23 33.5 24.4 33.5 26.2V27.4C33.5 30.8 30.8 33.5 27.4 33.5H16.6C13.2 33.5 10.5 30.8 10.5 27.4V26.2Z" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M15.5 28.2C17.2 29.8 19.5 30.5 22 30.5C24.5 30.5 26.8 29.8 28.5 28.2" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
      ${variant === 'compact' ? '' : `
      <span class="flex flex-col leading-none">
        <span class="${s.title} font-extrabold tracking-tight ${titleColor}">
          BerbagiKita
        </span>
        ${subtitle ? `
        <span class="${s.sub} font-semibold tracking-[0.08em] uppercase mt-1 ${subColor}">
          ${subtitle}
        </span>` : ''}
      </span>
      `}
    </span>
  `;

  if (!href) return content;
  return `<a href="${href}" class="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00685B] rounded-xl">${content}</a>`;
}
