import type { ProjectItem } from '../types/project';
import { renderCardActionCta, renderLockStatusBadge } from './cardHelpers';

interface GridRenderOptions {
  projects: ProjectItem[];
  unlockedIds: Set<string>;
  onInspect: (projectId: string) => void;
  onBuy: (projectId: string) => void;
  onDownload: (projectId: string) => void;
}

export function renderProjectsGrid(
  grid: HTMLElement,
  emptyBox: HTMLElement,
  countLabel: HTMLElement,
  opts: GridRenderOptions
): void {
  const { projects, unlockedIds } = opts;

  countLabel.textContent = `SHOWING ${String(projects.length).padStart(2, '0')} VERIFIED .ZIP DROP${
    projects.length === 1 ? '' : 'S'
  }`;

  if (projects.length === 0) {
    grid.innerHTML = '';
    emptyBox.classList.remove('hidden');
    return;
  }

  emptyBox.classList.add('hidden');
  grid.innerHTML = projects
    .map((proj) => {
      const isUnlocked = unlockedIds.has(proj.id);
      return `
        <article class="archive-card ios-glass rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <span class="font-mono-code text-[11px] text-[#F5F3EF]/55">${proj.version} • ${proj.size}</span>
              ${renderLockStatusBadge(isUnlocked)}
            </div>

            <div class="h-32 rounded-2xl bg-[#050606]/80 border border-[#F5F3EF]/10 mb-4 flex items-center justify-center overflow-hidden">
              <svg class="w-full h-full" viewBox="0 0 340 128" fill="none">
                <rect x="34" y="22" width="272" height="84" rx="12" stroke="rgba(245,243,239,0.14)" fill="rgba(200,255,0,0.02)"/>
                <circle cx="84" cy="64" r="22" stroke="#C8FF00" stroke-width="1.4" fill="rgba(200,255,0,0.1)"/>
                <line x1="126" y1="50" x2="274" y2="50" stroke="rgba(245,243,239,0.35)" stroke-width="2" stroke-linecap="round"/>
                <line x1="126" y1="66" x2="242" y2="66" stroke="rgba(245,243,239,0.18)" stroke-width="2" stroke-linecap="round"/>
                <rect x="126" y="78" width="68" height="12" rx="6" fill="#C8FF00" fill-opacity="0.85"/>
              </svg>
            </div>

            <div class="font-mono-code text-[11px] text-[#C8FF00] mb-1">${proj.category}</div>
            <h3 class="text-lg font-bold text-[#F5F3EF] leading-snug">${proj.title}</h3>
            <p class="text-xs text-[#F5F3EF]/60 mt-1.5 leading-relaxed">${proj.tagline}</p>

            <div class="mt-4 flex flex-wrap gap-1.5">
              ${proj.tags
                .map(
                  (tag) =>
                    `<span class="font-mono-code text-[10px] px-2.5 py-1 rounded-full bg-[#F5F3EF]/[0.05] border border-[#F5F3EF]/12 text-[#F5F3EF]/80">${tag}</span>`
                )
                .join('')}
            </div>
          </div>

          <div class="mt-6 pt-4 border-t border-[#F5F3EF]/12 flex items-center justify-between gap-2">
            <div>
              <span class="block font-mono-code text-[10px] text-[#F5F3EF]/45">INR LICENSE</span>
              <span class="font-mono-code text-xl font-bold text-[#F5F3EF]">₹${proj.priceInr}</span>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                data-grid-action="inspect"
                data-project-id="${proj.id}"
                class="ios-pill-glass px-3.5 py-2.5 rounded-full font-mono-code text-[11px] font-semibold text-[#F5F3EF] cursor-pointer"
              >
                Inspect Tree
              </button>

              ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'px-4 py-2.5', false)}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll<HTMLElement>('[data-grid-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.gridAction;
      const pid = btn.dataset.projectId!;
      if (action === 'inspect') opts.onInspect(pid);
      if (action === 'buy') opts.onBuy(pid);
      if (action === 'download') opts.onDownload(pid);
    });
  });
}
