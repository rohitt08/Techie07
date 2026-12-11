import type { ProjectItem } from '../types/project';
import { iconSvg } from './icons';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapes untrusted strings before interpolation into innerHTML templates.
 */
export function escapeHtml(value: string | number): string {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

/**
 * Renders a restrained Locked / Unlocked indicator matching the dark ink token ramp.
 */
export function renderLockStatusBadge(isUnlocked: boolean): string {
  if (isUnlocked) {
    return `<span class="font-mono-code text-[11px] font-medium px-2 py-0.5 rounded-[6px] bg-[#1E2228] border border-[#4CC38A]/35 text-[#F1F3F5] inline-flex items-center gap-1.5 whitespace-nowrap">
      <span class="w-1.5 h-1.5 rounded-full bg-[#4CC38A]" aria-hidden="true"></span>
      <span>Unlocked</span>
    </span>`;
  }
  return `<span class="font-mono-code text-[11px] px-2 py-0.5 rounded-[6px] bg-[#0A0B0D] border border-[rgba(241,243,245,0.08)] text-[#8C93A3] inline-flex items-center gap-1.5 whitespace-nowrap">
    ${iconSvg('lock', 'w-3 h-3 shrink-0')}
    <span>Locked</span>
  </span>`;
}

/**
 * Renders the single-line primary CTA button (off-white surface with dark ink) for project cards.
 */
export function renderCardActionCta(
  proj: ProjectItem,
  isUnlocked: boolean,
  actionAttr: 'data-action' | 'data-grid-action',
  sizeClasses: string,
  includePriceWhenLocked: boolean
): string {
  const safeId = escapeHtml(proj.id);

  if (isUnlocked) {
    return `<button
      type="button"
      ${actionAttr}="download"
      data-project-id="${safeId}"
      class="btn-primary ${sizeClasses} text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
    >
      ${iconSvg('download', 'w-3.5 h-3.5 shrink-0')}
      <span>Download</span>
    </button>`;
  }

  const label = includePriceWhenLocked
    ? `Buy • <span class="tabular-nums">₹${escapeHtml(proj.priceInr)}</span>`
    : 'Buy archive';

  return `<button
    type="button"
    ${actionAttr}="buy"
    data-project-id="${safeId}"
    class="btn-primary ${sizeClasses} text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
  >
    <span>${label}</span>
  </button>`;
}
