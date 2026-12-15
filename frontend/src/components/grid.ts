import type { ProjectItem } from '../types/project';
import { escapeHtml, renderCardActionCta, renderLockStatusBadge } from './cardHelpers';
import { renderProjectSchematic } from './projectVisuals';

interface GridRenderOptions {
  projects: ProjectItem[];
  unlockedIds: Set<string>;
  filterSummary?: string;
  onBuy: (projectId: string) => void;
  onDownload: (projectId: string) => void;
}

function bindGridActions(container: HTMLElement, opts: GridRenderOptions): void {
  container.querySelectorAll<HTMLElement>('[data-grid-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.gridAction;
      const pid = btn.dataset.projectId!;
      if (action === 'buy') opts.onBuy(pid);
      if (action === 'download') opts.onDownload(pid);
    });
  });
}

function setupMobileCarouselDots(grid: HTMLElement, count: number): void {
  const dotsWrap = document.getElementById('projectsDots');
  if (!dotsWrap) return;

  if (count <= 1) {
    dotsWrap.innerHTML = '';
    return;
  }

  dotsWrap.innerHTML = Array.from({ length: count })
    .map(
      (_, i) => `
      <button
        type="button"
        aria-label="Go to resource ${i + 1}"
        data-dot-idx="${i}"
        class="h-2 rounded-full transition-all duration-200 cursor-pointer ${
          i === 0 ? 'w-5 bg-[var(--accent)]' : 'w-2 bg-[var(--accent)]/25'
        }"
      ></button>`
    )
    .join('');

  const dotEls = Array.from(dotsWrap.querySelectorAll<HTMLButtonElement>('[data-dot-idx]'));
  const cardEls = Array.from(grid.querySelectorAll<HTMLElement>('.catalog-card'));

  const setActiveDot = (activeIdx: number) => {
    dotEls.forEach((dot, idx) => {
      if (idx === activeIdx) {
        dot.className = 'h-2 w-5 rounded-full transition-all duration-200 cursor-pointer bg-[var(--accent)]';
      } else {
        dot.className = 'h-2 w-2 rounded-full transition-all duration-200 cursor-pointer bg-[var(--accent)]/25';
      }
    });
  };

  dotEls.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      const target = cardEls[idx];
      if (!target) return;
      grid.scrollTo({
        left: target.offsetLeft - grid.offsetLeft,
        behavior: 'smooth',
      });
      setActiveDot(idx);
    });
  });

  let scrollRaf = 0;
  grid.onscroll = () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      const center = grid.scrollLeft + grid.clientWidth / 2;
      let closest = 0;
      let minDist = Infinity;
      cardEls.forEach((card, idx) => {
        const cardCenter = card.offsetLeft - grid.offsetLeft + card.offsetWidth / 2;
        const dist = Math.abs(cardCenter - center);
        if (dist < minDist) {
          minDist = dist;
          closest = idx;
        }
      });
      setActiveDot(closest);
    });
  };

  grid.scrollLeft = 0;
}

export function renderProjectsGrid(
  grid: HTMLElement,
  emptyBox: HTMLElement,
  countLabel: HTMLElement,
  opts: GridRenderOptions
): void {
  const { projects, unlockedIds, filterSummary } = opts;

  countLabel.textContent = filterSummary
    ? `${projects.length} resource${projects.length === 1 ? '' : 's'} in ${filterSummary}`
    : `${projects.length} resource${projects.length === 1 ? '' : 's'}`;

  if (projects.length === 0) {
    grid.innerHTML = '';
    const dotsWrap = document.getElementById('projectsDots');
    if (dotsWrap) dotsWrap.innerHTML = '';
    emptyBox.classList.remove('hidden');
    return;
  }

  emptyBox.classList.add('hidden');

  grid.className =
    'flex md:grid overflow-x-auto md:overflow-visible snap-x snap-mandatory md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8 no-scrollbar pb-1';
  grid.innerHTML = projects
    .map((proj) => {
      const isWebsite = proj.category === 'Website';
      const isUnlocked = unlockedIds.has(proj.id);
      return `
        <article class="catalog-card surface-card rounded-[16px] p-5 sm:p-7 w-[84vw] max-w-[340px] md:w-auto md:max-w-none shrink-0 snap-center flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="font-mono-code text-xs text-accent">${escapeHtml(proj.category)}</span>
              ${renderLockStatusBadge(isUnlocked, isWebsite)}
            </div>

            <div class="h-28 rounded-[8px] surface-inset mb-4 flex items-center justify-center overflow-hidden">
              ${renderProjectSchematic(proj.id)}
            </div>

            <h3 class="text-base font-medium text-primary leading-6">${escapeHtml(proj.title)}</h3>
            <p class="text-[13px] text-secondary leading-[1.5] mt-1.5">${escapeHtml(proj.tagline)}</p>

            <div class="mt-4 flex flex-wrap gap-1.5">
              ${proj.tags
                .map(
                  (tag) =>
                    `<span class="tag-chip font-mono-code text-[11px] px-2.5 py-0.5 rounded-[6px]">${escapeHtml(tag)}</span>`
                )
                .join('')}
            </div>
          </div>

          ${
            isWebsite
              ? `<div class="mt-5 rounded-[12px] surface-inset px-4 py-3 flex items-center justify-between gap-3">
                  <div class="leading-none">
                    <span class="block font-mono-code text-[10px] text-muted mb-1">Price</span>
                    <span class="tabular-nums text-xl font-semibold tracking-tight text-primary whitespace-nowrap">₹${escapeHtml(proj.priceInr)}</span>
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'h-11 sm:h-10 px-6 min-w-[112px]', false)}
                  </div>
                </div>`
              : `<div class="mt-5">
                  ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'w-full h-11 sm:h-10 px-6', false)}
                </div>`
          }
        </article>
      `;
    })
    .join('');

  bindGridActions(grid, opts);
  setupMobileCarouselDots(grid, projects.length);
}
