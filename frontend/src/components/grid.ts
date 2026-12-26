import type { ProjectItem } from '../types/project';
import { escapeHtml, renderCardActionCta, renderLockStatusBadge } from './cardHelpers';
import { getCardAccent, getKeywordBadgeStyle, renderProjectSchematic } from './projectVisuals';

interface GridRenderOptions {
  projects: ProjectItem[];
  unlockedIds: Set<string>;
  filterSummary?: string;
  searchKeyword?: string;
  onBuy: (projectId: string) => void;
  onDownload: (projectId: string) => void;
  onCopyLink?: (projectId: string) => void;
}

const LINK_ICON_SVG = `<svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
</svg>`;

const CHECK_ICON_SVG = `<svg class="w-4 h-4 text-[#08482D]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M20 6 9 17l-5-5"/>
</svg>`;

function bindGridActions(container: HTMLElement, opts: GridRenderOptions): void {
  container.querySelectorAll<HTMLElement>('[data-grid-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.gridAction;
      const pid = btn.dataset.projectId!;
      if (action === 'buy') opts.onBuy(pid);
      if (action === 'download') opts.onDownload(pid);
      if (action === 'copy-link') {
        opts.onCopyLink?.(pid);
        btn.innerHTML = `${CHECK_ICON_SVG}<span class="copy-toast-pill" role="status">Copied</span>`;
        btn.classList.add('is-copied');
        btn.setAttribute('aria-label', 'Link copied');
        window.setTimeout(() => {
          btn.innerHTML = LINK_ICON_SVG;
          btn.classList.remove('is-copied');
          btn.setAttribute('aria-label', 'Copy direct link');
        }, 1500);
      }
      if (action === 'copy-keyword') {
        const kw = btn.dataset.keyword || '';
        if (!kw) return;
        const orig = btn.textContent || kw;
        if (navigator.clipboard && window.isSecureContext) {
          void navigator.clipboard.writeText(kw).catch(() => {});
        }
        btn.textContent = '✓ COPIED';
        window.setTimeout(() => {
          btn.textContent = orig;
        }, 1200);
      }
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
  const { projects, unlockedIds, filterSummary, searchKeyword } = opts;
  const kwUpper = (searchKeyword || '').trim().toUpperCase();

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
    'flex md:grid overflow-x-auto md:overflow-visible snap-x snap-mandatory md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8 no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0 scroll-px-4';
  grid.innerHTML = projects
    .map((proj) => {
      const isPaidResource = proj.category === 'Resources' || proj.priceInr > 0;
      const isUnlocked = unlockedIds.has(proj.id);
      const isKeywordMatch = Boolean(kwUpper && proj.keyword && proj.keyword.toUpperCase() === kwUpper);
      return `
        <article id="card-${escapeHtml(proj.id)}" style="--card-accent:${getCardAccent(proj.id)};" class="group catalog-card surface-card scroll-mt-24 rounded-[20px] p-5 sm:p-7 w-[84vw] max-w-[340px] md:w-auto md:max-w-none shrink-0 snap-center flex flex-col justify-between${isKeywordMatch ? ' ring-2 ring-[#08482D]/35' : ''}">
          <div>
            <div class="flex items-center justify-between gap-2 mb-4">
              <div class="flex items-center gap-2 min-w-0">
                <span class="font-mono-code text-xs text-accent truncate">${escapeHtml(proj.category)}</span>
                ${
                  isKeywordMatch
                    ? `<span class="font-mono-code text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#D1E0C1] text-[#08482D] border border-[#08482D]/25 whitespace-nowrap shrink-0">Match</span>`
                    : ''
                }
                ${
                  isPaidResource && !isUnlocked
                    ? `<span class="font-mono-code text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#08482D] border border-[#08482D]/20 whitespace-nowrap shrink-0">Launch price</span>`
                    : ''
                }
                ${
                  proj.category === 'Editing'
                    ? `<span class="font-mono-code text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#F3E8F8] text-[#6B2F8A] border border-[#6B2F8A]/20 whitespace-nowrap shrink-0">Service</span>`
                    : ''
                }
                ${
                  proj.isNew
                    ? `<span class="badge-new font-mono-code text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap shrink-0" aria-label="Latest guide">
                        <span class="badge-new-dot" aria-hidden="true"></span>
                        <span>NEW</span>
                      </span>`
                    : ''
                }
              </div>
              ${
                proj.keyword
                  ? `<button
                      type="button"
                      data-grid-action="copy-keyword"
                      data-project-id="${escapeHtml(proj.id)}"
                      data-keyword="${escapeHtml(proj.keyword)}"
                      title="Tap to copy keyword"
                      style="${getKeywordBadgeStyle(proj.id)}"
                      class="font-mono-code text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-[6px] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 active:scale-95 transition-all"
                    >${escapeHtml(proj.keyword)}</button>`
                  : renderLockStatusBadge(isUnlocked, isPaidResource)
              }
            </div>

            <div class="h-32 sm:h-[136px] rounded-[12px] mb-4 flex items-center justify-center overflow-hidden">
              ${renderProjectSchematic(proj.id, proj)}
            </div>

            <h3 class="font-display text-[17px] font-semibold tracking-[-0.015em] text-primary leading-[1.3]">${escapeHtml(proj.title)}</h3>
            <p class="text-[13px] text-secondary leading-[1.55] mt-1.5 line-clamp-2">${escapeHtml(proj.tagline)}</p>

            <div class="mt-4 flex flex-wrap gap-1.5">
              ${proj.tags
                .map(
                  (tag) =>
                    `<span class="font-mono-code text-[10.5px] font-medium text-secondary bg-white/75 border border-black/8 shadow-[0_1px_2px_rgba(16,20,16,0.04)] px-2.5 py-0.5 rounded-[7px]">${escapeHtml(tag)}</span>`
                )
                .join('')}
            </div>
          </div>

          ${
            isPaidResource
              ? `<div class="mt-5 rounded-[12px] surface-inset px-3 sm:px-4 py-3 flex items-center justify-between gap-2 sm:gap-3">
                  <div class="leading-none min-w-0">
                    <span class="block font-mono-code text-[10px] text-muted mb-1">Price</span>
                    <div class="flex items-baseline gap-1 sm:gap-1.5 flex-nowrap">
                      <span class="tabular-nums text-lg sm:text-xl font-semibold tracking-tight text-primary whitespace-nowrap">₹${escapeHtml(proj.priceInr)}</span>
                      ${
                        proj.originalPriceInr && proj.originalPriceInr > proj.priceInr
                          ? `<span class="tabular-nums text-[11px] sm:text-xs text-muted line-through whitespace-nowrap">₹${escapeHtml(proj.originalPriceInr)}</span>
                             <span class="font-mono-code text-[9.5px] sm:text-[10px] font-semibold text-[#08482D] whitespace-nowrap">(${Math.round((1 - proj.priceInr / proj.originalPriceInr) * 100)}% OFF)</span>`
                          : ''
                      }
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                      type="button"
                      data-grid-action="copy-link"
                      data-project-id="${escapeHtml(proj.id)}"
                      aria-label="Copy link to ${escapeHtml(proj.title)}"
                      title="Copy direct link"
                      class="btn-secondary w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      ${LINK_ICON_SVG}
                    </button>
                    ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'h-9 sm:h-10 px-3.5 sm:px-5 min-w-[72px] sm:min-w-[96px]', false)}
                  </div>
                </div>
                <p class="mt-2 text-center font-mono-code text-[10px] text-muted tracking-tight">Instant access · UPI / Cards · Lifetime token</p>`
              : `<div class="mt-5 flex items-center gap-2">
                  ${renderCardActionCta(proj, isUnlocked, 'data-grid-action', 'flex-1 h-11 sm:h-10 px-4', false)}
                  <button
                    type="button"
                    data-grid-action="copy-link"
                    data-project-id="${escapeHtml(proj.id)}"
                    aria-label="Copy link to ${escapeHtml(proj.title)}"
                    title="Copy direct link"
                    class="btn-secondary w-11 h-11 sm:w-10 sm:h-10 inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                    </svg>
                  </button>
                  ${
                    proj.category === 'Editing'
                      ? `<a
                          href="https://ig.me/m/the_techie07"
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Message @the_techie07 on Instagram DM"
                          title="DM @the_techie07"
                          style="background: linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%);"
                          class="w-11 h-11 sm:w-10 sm:h-10 rounded-full text-white shadow-[0_6px_14px_-6px_rgba(221,42,123,0.55)] hover:opacity-95 active:scale-[0.96] transition-all inline-flex items-center justify-center shrink-0"
                        >
                          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>
                          </svg>
                        </a>`
                      : proj.reelUrl
                        ? `<a
                            href="${escapeHtml(proj.reelUrl)}"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Watch reel for ${escapeHtml(proj.title)} on Instagram"
                            title="Watch Reel"
                            style="background: linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%);"
                            class="w-11 h-11 sm:w-10 sm:h-10 rounded-full text-white shadow-[0_6px_14px_-6px_rgba(221,42,123,0.55)] hover:opacity-95 active:scale-[0.96] transition-all inline-flex items-center justify-center shrink-0"
                          >
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <rect x="3" y="3" width="18" height="18" rx="5"/>
                              <path d="M3.5 8.5h17M9.5 3.5l2.5 5M15 3.5l2.5 5"/>
                              <path d="M10 12.2v4.6a.4.4 0 0 0 .6.35l3.9-2.3a.4.4 0 0 0 0-.7l-3.9-2.3a.4.4 0 0 0-.6.35Z" fill="currentColor" stroke="none"/>
                            </svg>
                          </a>`
                        : ''
                  }
                </div>`
          }
        </article>
      `;
    })
    .join('');

  bindGridActions(grid, opts);
  setupMobileCarouselDots(grid, projects.length);

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !grid.dataset.spotlightBound) {
    grid.dataset.spotlightBound = 'true';
    grid.addEventListener('pointermove', (e) => {
      const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('.catalog-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }, { passive: true });
  }
}
