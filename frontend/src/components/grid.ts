import type { ProjectItem } from '../types/project';
import { escapeHtml, renderCardActionCta, renderLockStatusBadge } from './cardHelpers';
import { iconSvg } from './icons';
import { renderProjectSchematic } from './projectVisuals';

interface GridRenderOptions {
  projects: ProjectItem[];
  unlockedIds: Set<string>;
  spotlightEnabled: boolean;
  filterSummary?: string;
  onInspect: (projectId: string) => void;
  onBuy: (projectId: string) => void;
  onDownload: (projectId: string) => void;
}

function bindGridActions(container: HTMLElement, opts: GridRenderOptions): void {
  container.querySelectorAll<HTMLElement>('[data-grid-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.gridAction;
      const pid = btn.dataset.projectId!;
      if (action === 'inspect') opts.onInspect(pid);
      if (action === 'buy') opts.onBuy(pid);
      if (action === 'download') opts.onDownload(pid);
    });
  });
}

function renderSpotlightCard(proj: ProjectItem, isUnlocked: boolean): string {
  const safeId = escapeHtml(proj.id);
  const filesPreview = proj.files.slice(0, 3);

  return `
    <article class="catalog-card surface-card rounded-[16px] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
      <div class="lg:col-span-7 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="inline-flex items-center gap-2 font-mono-code text-xs text-secondary">
            <span class="status-dot-accent w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
            <span>Starter archive</span>
            <span class="text-muted tabular-nums">• ${escapeHtml(proj.version)} • ${escapeHtml(proj.size)}</span>
          </div>
          ${renderLockStatusBadge(isUnlocked)}
        </div>

        <div>
          <h3 class="text-xl sm:text-2xl font-medium tracking-[-0.015em] text-primary">${escapeHtml(proj.title)}</h3>
          <p class="text-sm text-secondary text-measure mt-2">${escapeHtml(proj.tagline)}</p>
        </div>

        <div class="flex flex-wrap gap-2">
          ${proj.tags
            .map(
              (tag) =>
                `<span class="tag-chip font-mono-code text-[11px] px-2.5 py-1 rounded-[6px]">${escapeHtml(tag)}</span>`
            )
            .join('')}
        </div>

        <div class="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-baseline gap-2">
            <span class="font-mono-code tabular-nums text-2xl font-medium text-primary">₹${escapeHtml(proj.priceInr)}</span>
            <span class="font-mono-code text-xs text-muted">INR</span>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              data-grid-action="inspect"
              data-project-id="${safeId}"
              class="btn-secondary h-11 sm:h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              ${iconSvg('folderTree', 'w-3.5 h-3.5 shrink-0')}
              <span>Inspect</span>
            </button>
            ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'h-11 sm:h-9 px-4', true)}
          </div>
        </div>
      </div>

      <div class="lg:col-span-5 space-y-3">
        <div class="h-32 rounded-[8px] surface-inset overflow-hidden flex items-center justify-center">
          ${renderProjectSchematic(proj.id)}
        </div>
        <div class="rounded-[8px] surface-inset px-3.5 py-2.5 font-mono-code text-xs space-y-1">
          <div class="flex items-center justify-between text-muted pb-1 border-b border-hairline">
            <span class="truncate">${escapeHtml(proj.filename)}</span>
            <span class="shrink-0 ml-2">Files</span>
          </div>
          ${filesPreview
            .map(
              (f, idx) => `
              <div class="flex items-center justify-between gap-2 text-secondary">
                <span class="truncate">${idx === filesPreview.length - 1 ? '└──' : '├──'} ${escapeHtml(f.path)}</span>
                <span class="text-muted tabular-nums shrink-0">${escapeHtml(f.size)}</span>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    </article>
  `;
}

export function renderProjectsGrid(
  spotlightWrap: HTMLElement,
  grid: HTMLElement,
  emptyBox: HTMLElement,
  countLabel: HTMLElement,
  opts: GridRenderOptions
): void {
  const { projects, unlockedIds, spotlightEnabled, filterSummary } = opts;

  countLabel.textContent = filterSummary
    ? `${projects.length} project${projects.length === 1 ? '' : 's'} in ${filterSummary}`
    : `${projects.length} project${projects.length === 1 ? '' : 's'}`;

  if (projects.length === 0) {
    spotlightWrap.innerHTML = '';
    spotlightWrap.classList.add('hidden');
    grid.innerHTML = '';
    emptyBox.classList.remove('hidden');
    return;
  }

  emptyBox.classList.add('hidden');

  let gridProjects = projects;
  if (spotlightEnabled && projects.length > 1 && projects.length % 3 === 1) {
    const featured = projects.find((p) => p.id === 'pizza-bite') ?? projects[0];
    gridProjects = projects.filter((p) => p.id !== featured.id);
    spotlightWrap.innerHTML = renderSpotlightCard(featured, unlockedIds.has(featured.id));
    spotlightWrap.classList.remove('hidden');
    bindGridActions(spotlightWrap, opts);
  } else {
    spotlightWrap.innerHTML = '';
    spotlightWrap.classList.add('hidden');
  }

  grid.innerHTML = gridProjects
    .map((proj) => {
      const isUnlocked = unlockedIds.has(proj.id);
      return `
        <article class="catalog-card surface-card rounded-[16px] p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="font-mono-code tabular-nums text-xs text-muted">${escapeHtml(proj.version)} • ${escapeHtml(proj.size)}</span>
              ${renderLockStatusBadge(isUnlocked)}
            </div>

            <div class="h-28 rounded-[8px] surface-inset mb-4 flex items-center justify-center overflow-hidden">
              ${renderProjectSchematic(proj.id)}
            </div>

            <div class="font-mono-code text-xs text-accent mb-1">${escapeHtml(proj.category)}</div>
            <h3 class="text-base font-medium text-primary leading-6">${escapeHtml(proj.title)}</h3>
            <p class="text-[13px] text-secondary text-measure mt-1.5">${escapeHtml(proj.tagline)}</p>

            <div class="mt-4 flex flex-wrap gap-1.5">
              ${proj.tags
                .map(
                  (tag) =>
                    `<span class="tag-chip font-mono-code text-[11px] px-2.5 py-0.5 rounded-[6px]">${escapeHtml(tag)}</span>`
                )
                .join('')}
            </div>
          </div>

          <div class="mt-6 pt-4 border-t border-hairline flex items-center justify-between gap-3">
            <div class="min-w-0">
              <span class="block font-mono-code text-[11px] text-muted whitespace-nowrap">INR</span>
              <span class="font-mono-code tabular-nums text-xl font-medium text-primary whitespace-nowrap">₹${escapeHtml(proj.priceInr)}</span>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-grid-action="inspect"
                data-project-id="${escapeHtml(proj.id)}"
                class="btn-secondary h-11 sm:h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                ${iconSvg('folderTree', 'w-3.5 h-3.5 shrink-0')}
                <span>Inspect</span>
              </button>

              ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'h-11 sm:h-9 px-3.5', false)}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  bindGridActions(grid, opts);
}
