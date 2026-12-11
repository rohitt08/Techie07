import type { ProjectItem } from '../types/project';
import { renderCardActionCta, renderLockStatusBadge } from './cardHelpers';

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

  track.innerHTML = projects
    .map((proj, idx) => {
      const isUnlocked = unlockedIds.has(proj.id);

      let offset = idx - activeIdx;
      if (offset > total / 2) offset -= total;
      if (offset < -total / 2) offset += total;

      const abs = Math.abs(offset);
      let transform = '';
      let opacity = 1;
      const zIndex = 30 - abs * 5;
      let pointerEvents = 'auto';
      let borderColor = 'rgba(245, 243, 239, 0.14)';

      if (offset === 0) {
        transform = 'translate3d(0px, 0px, 120px) rotateY(0deg) scale(1)';
        borderColor = isUnlocked ? 'rgba(200, 255, 0, 0.65)' : 'rgba(200, 255, 0, 0.32)';
      } else if (offset === -1) {
        transform = 'translate3d(-260px, 8px, -65px) rotateY(28deg) scale(0.86)';
        opacity = 0.76;
      } else if (offset === 1) {
        transform = 'translate3d(260px, 8px, -65px) rotateY(-28deg) scale(0.86)';
        opacity = 0.76;
      } else if (offset === -2) {
        transform = 'translate3d(-445px, 16px, -195px) rotateY(42deg) scale(0.72)';
        opacity = 0.34;
      } else if (offset === 2) {
        transform = 'translate3d(445px, 16px, -195px) rotateY(-42deg) scale(0.72)';
        opacity = 0.34;
      } else {
        transform = `translate3d(${offset * 220}px, 24px, -280px) scale(0.6)`;
        opacity = 0;
        pointerEvents = 'none';
      }

      return `
        <div
          data-carousel-idx="${idx}"
          data-project-id="${proj.id}"
          style="transform: ${transform}; opacity: ${opacity}; z-index: ${zIndex}; pointer-events: ${pointerEvents}; border-color: ${borderColor};"
          class="carousel-3d-card ios-glass rounded-3xl p-5 cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="font-mono-code text-[11px] text-[#F5F3EF]/60">${proj.version} • ${proj.size}</span>
              ${renderLockStatusBadge(isUnlocked)}
            </div>

            <div class="h-28 rounded-2xl bg-[#050606]/80 border border-[#F5F3EF]/10 flex items-center justify-center mb-3.5 overflow-hidden">
              <svg class="w-full h-full" viewBox="0 0 320 112" fill="none">
                <circle cx="160" cy="56" r="42" stroke="rgba(200,255,0,0.22)" stroke-dasharray="4 4"/>
                <ellipse cx="160" cy="56" rx="108" ry="28" stroke="#C8FF00" stroke-opacity="0.55" stroke-width="1.2"/>
                <circle cx="160" cy="56" r="14" fill="rgba(200,255,0,0.16)" stroke="#C8FF00" stroke-width="1.5"/>
                <circle cx="248" cy="44" r="3.5" fill="#C8FF00"/>
                <circle cx="72" cy="68" r="3.5" fill="#F5F3EF"/>
              </svg>
            </div>

            <div class="font-mono-code text-[11px] text-[#C8FF00] mb-1">${proj.category}</div>
            <h3 class="font-bold text-base text-[#F5F3EF] leading-snug line-clamp-1">${proj.title}</h3>
            <p class="text-xs text-[#F5F3EF]/60 mt-1 line-clamp-2 leading-relaxed">${proj.tagline}</p>
          </div>

          <div class="mt-4 pt-3.5 border-t border-[#F5F3EF]/12 flex items-center justify-between gap-2">
            <button
              type="button"
              data-action="inspect"
              data-project-id="${proj.id}"
              class="ios-pill-glass px-3.5 py-2 rounded-full font-mono-code text-[11px] font-semibold text-[#F5F3EF] cursor-pointer"
            >
              Inspect Tree
            </button>
            ${renderCardActionCta(proj, isUnlocked, 'data-action', 'px-4 py-2', true)}
          </div>
        </div>
      `;
    })
    .join('');

  dotsWrap.innerHTML = projects
    .map(
      (_, i) => `
      <button
        type="button"
        data-dot-idx="${i}"
        aria-label="Slide ${i + 1}"
        class="h-2 rounded-full transition-all cursor-pointer ${
          i === activeIdx ? 'w-6 bg-[#C8FF00]' : 'w-2 bg-[#F5F3EF]/25 hover:bg-[#F5F3EF]/55'
        }"
      ></button>
    `
    )
    .join('');

  track.querySelectorAll<HTMLElement>('.carousel-3d-card').forEach((card) => {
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
