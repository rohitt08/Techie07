import type { ProjectItem } from '../types/project';
import { escapeHtml, renderCardActionCta, renderLockStatusBadge } from './cardHelpers';
import { iconSvg } from './icons';
import { renderProjectSchematic } from './projectVisuals';

interface CarouselRenderOptions {
  projects: ProjectItem[];
  activeIdx: number;
  unlockedIds: Set<string>;
  onSelectIndex: (idx: number) => void;
  onInspect: (projectId: string) => void;
  onBuy: (projectId: string) => void;
  onDownload: (projectId: string) => void;
}

export function render3DCarouselStage(
  track: HTMLElement,
  dotsWrap: HTMLElement,
  opts: CarouselRenderOptions
): void {
  const { projects, activeIdx, unlockedIds } = opts;
  const total = projects.length;
  if (total === 0) return;

  track.innerHTML = projects
    .map((proj, idx) => {
      const isUnlocked = unlockedIds.has(proj.id);

      let offset = idx - activeIdx;
      if (offset > total / 2) offset -= total;
      if (offset < -total / 2) offset += total;

      const abs = Math.abs(offset);
      const isActive = offset === 0;
      let transform = '';
      let opacity = 1;
      const zIndex = 30 - abs * 5;
      let pointerEvents = 'auto';
      let borderColor = 'var(--hairline)';
      let bgColor = 'var(--surface-card)';

      if (offset === 0) {
        transform = 'translate3d(-50%, -50%, 100px) rotateY(0deg) scale(1)';
        borderColor = isUnlocked ? 'rgba(76, 195, 138, 0.45)' : 'var(--hairline-strong)';
        bgColor = 'var(--surface-card-active)';
      } else if (offset === -1) {
        transform = 'translate3d(calc(-50% - 268px), calc(-50% + 6px), -60px) rotateY(22deg) scale(0.88)';
        opacity = 0.84;
      } else if (offset === 1) {
        transform = 'translate3d(calc(-50% + 268px), calc(-50% + 6px), -60px) rotateY(-22deg) scale(0.88)';
        opacity = 0.84;
      } else if (offset === -2) {
        transform = 'translate3d(calc(-50% - 456px), calc(-50% + 12px), -180px) rotateY(34deg) scale(0.76)';
        opacity = 0.45;
      } else if (offset === 2) {
        transform = 'translate3d(calc(-50% + 456px), calc(-50% + 12px), -180px) rotateY(-34deg) scale(0.76)';
        opacity = 0.45;
      } else {
        transform = `translate3d(calc(-50% + ${offset * 210}px), calc(-50% + 16px), -260px) scale(0.65)`;
        opacity = 0;
        pointerEvents = 'none';
      }

      const mobileVisibilityClass = isActive ? 'flex' : 'hidden sm:flex';

      return `
        <div
          data-carousel-idx="${idx}"
          data-project-id="${escapeHtml(proj.id)}"
          aria-hidden="${abs > 2 ? 'true' : 'false'}"
          style="transform: ${transform}; opacity: ${opacity}; z-index: ${zIndex}; pointer-events: ${pointerEvents}; border-color: ${borderColor}; background-color: ${bgColor};"
          class="stage-card rounded-[16px] p-6 cursor-pointer flex-col justify-between ${mobileVisibilityClass}"
        >
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="font-mono-code tabular-nums text-xs text-muted">${escapeHtml(proj.version)} • ${escapeHtml(proj.size)}</span>
              ${renderLockStatusBadge(isUnlocked)}
            </div>

            <div class="h-28 rounded-[8px] surface-inset flex items-center justify-center mb-4 overflow-hidden">
              ${renderProjectSchematic(proj.id)}
            </div>

            <div class="font-mono-code text-xs text-accent mb-1">${escapeHtml(proj.category)}</div>
            <h3 class="font-medium text-base text-primary leading-6 min-h-[3rem] line-clamp-2">${escapeHtml(proj.title)}</h3>
            <p class="text-[13px] text-secondary mt-1.5 leading-5 line-clamp-2">${escapeHtml(proj.tagline)}</p>
          </div>

          <div class="mt-4 pt-4 border-t border-hairline flex items-center justify-between gap-2">
            <button
              type="button"
              data-action="inspect"
              data-project-id="${escapeHtml(proj.id)}"
              class="btn-secondary h-11 sm:h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              ${iconSvg('folderTree', 'w-3.5 h-3.5 shrink-0')}
              <span>Inspect</span>
            </button>
            ${renderCardActionCta(proj, isUnlocked, 'data-action', 'h-11 sm:h-9 px-4', true)}
          </div>
        </div>
      `;
    })
    .join('');

  dotsWrap.innerHTML = projects
    .map(
      (proj, i) => `
      <button
        type="button"
        data-dot-idx="${i}"
        aria-label="Show ${escapeHtml(proj.title)}"
        aria-pressed="${i === activeIdx ? 'true' : 'false'}"
        class="h-11 sm:h-6 px-1.5 inline-flex items-center justify-center cursor-pointer transition-opacity duration-200"
      >
        <span class="h-1.5 rounded-full ${
          i === activeIdx ? 'w-6 status-dot-accent opacity-100' : 'w-2 bg-white/25 opacity-70 hover:opacity-100'
        }"></span>
      </button>
    `
    )
    .join('');

  track.querySelectorAll<HTMLElement>('.stage-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const actionBtn = target.closest<HTMLElement>('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const action = actionBtn.dataset.action;
        const pid = actionBtn.dataset.projectId!;
        if (action === 'inspect') opts.onInspect(pid);
        if (action === 'buy') opts.onBuy(pid);
        if (action === 'download') opts.onDownload(pid);
        return;
      }

      const idx = Number(card.dataset.carouselIdx);
      const pid = card.dataset.projectId!;
      if (idx !== activeIdx) {
        opts.onSelectIndex(idx);
      } else {
        opts.onInspect(pid);
      }
    });
  });

  dotsWrap.querySelectorAll<HTMLElement>('[data-dot-idx]').forEach((dot) => {
    dot.addEventListener('click', () => {
      opts.onSelectIndex(Number(dot.dataset.dotIdx));
    });
  });
}
