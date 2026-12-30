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
 * Renders a Locked / Unlocked status badge using CSS token classes.
 */
export function renderLockStatusBadge(isUnlocked: boolean, isPaidResource = true): string {
  if (!isPaidResource) {
    return '';
  }
  if (isUnlocked) {
    return `<span class="badge-unlocked font-mono-code text-[11px] font-medium px-2.5 py-0.5 rounded-[6px] inline-flex items-center gap-1.5 whitespace-nowrap">
      <span class="status-dot-live w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
      <span>Unlocked</span>
    </span>`;
  }
  return `<span class="badge-locked font-mono-code text-[11px] px-2.5 py-0.5 rounded-[6px] inline-flex items-center gap-1.5 whitespace-nowrap">
    ${iconSvg('lock', 'w-3 h-3 shrink-0')}
    <span>Locked</span>
  </span>`;
}

/**
 * Renders the single-line primary CTA button with >=44px mobile touch target.
 */
export function renderCardActionCta(
  proj: ProjectItem,
  isUnlocked: boolean,
  actionAttr: 'data-action' | 'data-grid-action',
  sizeClasses: string,
  includePriceWhenLocked: boolean
): string {
  const safeId = escapeHtml(proj.id);

  const isFree = proj.priceInr === 0;
  if (isFree && proj.pdfUrl) {
    return `<a
      href="${escapeHtml(proj.pdfUrl)}"
      target="_blank"
      rel="noopener"
      data-track-view="1"
      data-project-id="${safeId}"
      class="btn-primary ${sizeClasses} text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer no-underline"
    >
      ${iconSvg('download', 'w-3.5 h-3.5 shrink-0')}
      <span>Open PDF</span>
    </a>`;
  }

  if (isFree && proj.externalUrl) {
    return `<a
      href="${escapeHtml(proj.externalUrl)}"
      target="_blank"
      rel="noopener noreferrer"
      data-track-view="1"
      data-project-id="${safeId}"
      class="btn-primary ${sizeClasses} text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer no-underline"
    >
      ${iconSvg('external', 'w-3.5 h-3.5 shrink-0')}
      <span>${escapeHtml(proj.ctaLabel || 'Open Link')}</span>
    </a>`;
  }

  if (isUnlocked || isFree) {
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
    : 'Buy';

  return `<button
    type="button"
    ${actionAttr}="buy"
    data-project-id="${safeId}"
    class="btn-primary ${sizeClasses} text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
  >
    <span>${label}</span>
  </button>`;
}
