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
    emptyBox.classList.remove('hidden');
    return;
  }

  emptyBox.classList.add('hidden');

  grid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8';
  grid.innerHTML = projects
    .map((proj) => {
      const isUnlocked = unlockedIds.has(proj.id);
      return `
        <article class="catalog-card surface-card rounded-[16px] p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="font-mono-code text-xs text-accent">${escapeHtml(proj.category)}</span>
              ${renderLockStatusBadge(isUnlocked)}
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

          <div class="mt-5 rounded-[12px] surface-inset px-4 py-3 flex items-center justify-between gap-3">
            <div class="leading-none">
              <span class="block font-mono-code text-[10px] text-muted mb-1">Price</span>
              <span class="tabular-nums text-xl font-semibold tracking-tight text-primary whitespace-nowrap">₹${escapeHtml(proj.priceInr)}</span>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'h-11 sm:h-10 px-7 min-w-[116px]', false)}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  bindGridActions(grid, opts);
}
