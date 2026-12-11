import type { ProjectItem } from '../types/project';

/**
 * Renders the LOCKED / UNLOCKED status pill shared across the 3D Stage and Project Grid.
 */
export function renderLockStatusBadge(isUnlocked: boolean): string {
  if (isUnlocked) {
    return `<span class="font-mono-code text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#C8FF00] text-[#050606]">UNLOCKED</span>`;
  }
  return `<span class="font-mono-code text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F5F3EF]/[0.08] border border-[#F5F3EF]/14 text-[#F5F3EF]/85">LOCKED .ZIP</span>`;
}

/**
 * Renders the primary Buy & Unlock / Download .ZIP pill CTA for project cards.
 */
export function renderCardActionCta(
  proj: ProjectItem,
  isUnlocked: boolean,
  actionAttr: 'data-action' | 'data-grid-action',
  paddingClasses: string,
  includePriceWhenLocked: boolean
): string {
  if (isUnlocked) {
    return `<button
      type="button"
      ${actionAttr}="download"
      data-project-id="${proj.id}"
      class="btn-neon-lime ${paddingClasses} rounded-full text-xs cursor-pointer"
    >
      Download .ZIP ↓
    </button>`;
  }

  const label = includePriceWhenLocked ? `Buy &amp; Unlock ₹${proj.priceInr}` : 'Buy &amp; Unlock';
  return `<button
    type="button"
    ${actionAttr}="buy"
    data-project-id="${proj.id}"
    class="btn-neon-lime ${paddingClasses} rounded-full text-xs cursor-pointer"
  >
    ${label}
  </button>`;
}
