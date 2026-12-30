import './styles/main.css';
import { CATEGORIES, FALLBACK_PROJECTS } from './data/catalog';
import { renderProjectsGrid } from './components/grid';
import { iconSvg } from './components/icons';
import { StorefrontModals } from './components/modals';
import { fetchServerCatalog, recoverServerDownload, triggerArchiveDownload } from './lib/api';
import { animateCardsWave, animateHeroWordSwap, initPlayfulMotion, syncCategoryPill } from './lib/motion';
import { loadVaultEntries, upsertVaultEntry } from './lib/vaultStorage';
import { initSiteStats, updateResourcesStat } from './lib/stats';
import type { ProjectCategory, ProjectItem, UnlockedVaultEntry } from './types/project';

function renderShell(): void {
  const root = document.getElementById('app');
  if (!root) return;

  root.innerHTML = `
    <!-- 1. SOFT MINT STUDIO TOP BAR -->
    <header class="relative z-40 pt-4 px-3 sm:px-6 lg:px-8">
      <div class="site-header max-w-[1400px] mx-auto h-14 px-2.5 min-[380px]:px-3.5 sm:px-6 rounded-full flex items-center justify-between gap-1.5 min-[380px]:gap-2 sm:gap-4 pointer-events-auto hero-enter-badge">
        <a href="#" id="brandResetLink" class="group inline-flex items-center gap-1.5 min-[380px]:gap-2.5 min-h-11 sm:min-h-9 focus:outline-none shrink-0">
          <span class="w-7 h-7 min-[380px]:w-8 min-[380px]:h-8 rounded-[9px] min-[380px]:rounded-[10px] bg-[#08482D] text-[#DAE7C7] shadow-[0_6px_16px_-6px_rgba(8,72,45,0.55)] border border-white/25 inline-flex items-center justify-center group-hover:scale-105 transition-transform duration-200 shrink-0">
            <svg class="w-3.5 h-3.5 min-[380px]:w-4 min-[380px]:h-4" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
            </svg>
          </span>
          <span class="font-brand text-[17px] min-[380px]:text-[20px] sm:text-[22px] leading-none text-primary">the_techie<span class="text-accent">07</span></span>
        </a>

        <nav aria-label="Primary navigation" class="flex items-center gap-1.5 min-[380px]:gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            id="navSearchBtn"
            aria-label="Search resources"
            title="Search (/)"
            class="btn-primary w-8 h-8 min-[380px]:w-9 min-[380px]:h-9 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <svg class="w-4 h-4 min-[380px]:w-[18px] min-[380px]:h-[18px] text-[#DAE7C7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7"/>
              <path d="m20 20-3.5-3.5"/>
            </svg>
          </button>

          <button
            type="button"
            id="navRecoverBtn"
            aria-label="Recover purchase"
            title="Recover purchase"
            class="btn-primary w-8 h-8 min-[380px]:w-9 min-[380px]:h-9 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <svg class="w-4 h-4 min-[380px]:w-[18px] min-[380px]:h-[18px] text-[#DAE7C7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          </button>

          <button
            type="button"
            id="navVaultBtn"
            aria-label="Open Downloads"
            title="Downloads"
            class="btn-primary h-8 min-[380px]:h-9 px-2.5 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <svg class="w-4 h-4 min-[380px]:w-[17px] min-[380px]:h-[17px] text-[#DAE7C7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/>
              <path d="M3 6h18"/>
              <path d="M12 10v6"/>
              <path d="m9.5 13.5 2.5 2.5 2.5-2.5"/>
            </svg>
            <span
              id="navVaultBadge"
              class="hidden min-w-[18px] h-[18px] px-1 rounded-full bg-[#DAE7C7] text-[#08482D] font-mono-code tabular-nums text-[10px] font-bold leading-none inline-flex items-center justify-center"
            >0</span>
          </button>
        </nav>
      </div>
    </header>

    <main class="relative z-10">
      <!-- 2. SOFT MINT STUDIO HERO -->
      <section class="relative overflow-x-clip px-4 sm:px-6 lg:px-8">
        <canvas id="heroDotGrid" class="pointer-events-none absolute inset-0 z-0 w-full h-full" aria-hidden="true"></canvas>
        <div class="relative z-10 max-w-[1400px] mx-auto pt-8 pb-10 sm:pt-16 sm:pb-14 text-center flex flex-col items-center">
          <div id="heroCharacterWrap" class="hero-enter-badge mb-5 relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-b from-[#DAE7C7] to-[#C8DBB1] border-2 border-white/80 shadow-[0_14px_32px_-12px_rgba(8,72,45,0.28)] overflow-hidden cursor-pointer select-none">
            <img
              src="/assets/techie07-new-character.webp"
              alt="Techie07 Creator Character"
              width="112"
              height="112"
              class="w-full h-full object-cover object-top scale-110 translate-y-1 pointer-events-none"
            />
          </div>
          <div class="w-full max-w-3xl min-w-0">
            <h1 class="hero-enter-line font-display text-[38px] sm:text-[52px] lg:text-[62px] font-bold leading-[1.04] tracking-[-0.035em] text-primary">
              Hey, <span id="heroWelcomeWord" class="text-accent tracking-[-0.022em] transition-opacity duration-200">coder</span>!
            </h1>

            <p class="hero-enter-sub mt-4 text-sm sm:text-[16px] text-secondary leading-[1.58] mx-auto max-w-[56ch]">
              Everything from my reels in one place.<br />Just search the keyword and grab it.
            </p>

            <div class="hero-enter-cta relative mt-8 inline-flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <a
                id="exploreResourcesBtn"
                href="#projectsSection"
                class="btn-primary h-10 sm:h-11 px-4 sm:px-5 text-[13px] sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                ${iconSvg('layers', 'w-4 h-4 shrink-0')}
                <span>Explore</span>
              </a>

              <a
                href="https://instagram.com/the_techie07"
                target="_blank"
                rel="noopener noreferrer"
                style="background: linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%);"
                class="h-10 sm:h-11 px-4 sm:px-5 rounded-full text-[13px] sm:text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(221,42,123,0.5)] hover:-translate-y-0.5 hover:opacity-95 active:scale-[0.97] transition-all duration-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <svg class="w-4 h-4 text-white shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
                <span>Follow</span>
              </a>
            </div>

            <div class="w-full flex justify-center mt-6">
              <div
                id="heroStatsBar"
                aria-label="Site statistics"
                class="hero-enter-cta surface-card inline-flex max-w-full items-center rounded-full px-1 py-1.5 min-[380px]:px-2.5 min-[380px]:py-2 sm:px-4 sm:py-2.5 divide-x divide-black/10"
              >
              <div class="flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2 px-1.5 min-[380px]:px-2.5 sm:px-3.5 whitespace-nowrap shrink-0">
                <span class="w-4 h-4 min-[380px]:w-6 min-[380px]:h-6 sm:w-7 sm:h-7 rounded-full bg-[#DAE7C7]/80 text-[#08482D] inline-flex items-center justify-center shrink-0">
                  ${iconSvg('layers', 'w-2.5 h-2.5 min-[380px]:w-3 min-[380px]:h-3 sm:w-3.5 sm:h-3.5')}
                </span>
                <b id="statResourcesCount" class="font-display tabular-nums text-[10.5px] min-[380px]:text-[12.5px] sm:text-[14px] font-bold tracking-[-0.02em] text-primary">0</b>
                <span id="statResourcesLabel" class="text-[9.5px] min-[380px]:text-[11px] sm:text-[12.5px] text-secondary font-medium">Resources</span>
              </div>

              <div class="flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2 px-1.5 min-[380px]:px-2.5 sm:px-3.5 whitespace-nowrap shrink-0">
                <span class="w-4 h-4 min-[380px]:w-6 min-[380px]:h-6 sm:w-7 sm:h-7 rounded-full bg-[#DAE7C7]/80 text-[#08482D] inline-flex items-center justify-center shrink-0">
                  <svg class="w-2.5 h-2.5 min-[380px]:w-3 min-[380px]:h-3 sm:w-3.5 sm:h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </span>
                <b id="statViewsCount" class="font-display tabular-nums text-[10.5px] min-[380px]:text-[12.5px] sm:text-[14px] font-bold tracking-[-0.02em] text-primary">0</b>
                <span id="statViewsLabel" class="text-[9.5px] min-[380px]:text-[11px] sm:text-[12.5px] text-secondary font-medium">Views</span>
              </div>

              <div class="flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2 px-1.5 min-[380px]:px-2.5 sm:px-3.5 whitespace-nowrap shrink-0">
                <span class="w-4 h-4 min-[380px]:w-6 min-[380px]:h-6 sm:w-7 sm:h-7 rounded-full bg-[#DAE7C7]/80 text-[#08482D] inline-flex items-center justify-center shrink-0">
                  <svg class="w-2.5 h-2.5 min-[380px]:w-3 min-[380px]:h-3 sm:w-3.5 sm:h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                  </svg>
                </span>
                <b id="statVisitsCount" class="font-display tabular-nums text-[10.5px] min-[380px]:text-[12.5px] sm:text-[14px] font-bold tracking-[-0.02em] text-primary">0</b>
                <span id="statVisitsLabel" class="text-[9.5px] min-[380px]:text-[11px] sm:text-[12.5px] text-secondary font-medium">Visits</span>
              </div>
            </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2.2. INTERACTIVE LAZY FLOAT POOL (WEBGL2) -->
      <section id="lazyPoolSection" class="relative px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div class="max-w-[1400px] mx-auto">
          <div class="surface-card rounded-[24px] p-2 sm:p-2.5">
            <div
              id="lazyFloatPoolCanvas"
              role="region"
              aria-label="A pool seen from above: an otter floats on a ring, a penguin swims laps, a bear naps on a lilo and a frog bobs"
              class="relative w-full aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/10] min-h-[240px] max-h-[70svh] sm:max-h-[540px] rounded-[18px] overflow-hidden bg-[#0d5a66]"
            ></div>
          </div>
        </div>
      </section>

      <!-- 3. RESOURCES CATALOG -->
      <section id="projectsSection" class="relative pt-14 pb-12 sm:pt-18 sm:pb-16 px-4 sm:px-6 lg:px-8">
        <div class="max-w-[1400px] mx-auto">
          <div class="flex flex-row items-center sm:items-end justify-between gap-4 mb-6 lg:mb-8">
            <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#08482D] text-[#F5F8EF] shadow-[0_8px_20px_-10px_rgba(8,72,45,0.48)]">
              ${iconSvg('layers', 'w-5 h-5 text-[#DAE7C7]')}
              <h2 class="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#F5F8EF]">
                Resources
              </h2>
            </div>
            <div class="font-mono-code tabular-nums text-xs text-muted" id="gridCountLabel">1 resource</div>
          </div>

          <div class="surface-card rounded-[20px] p-2.5 sm:p-3 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div id="categoryFilterBar" class="relative flex flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar max-w-full lg:flex-1 min-w-0 py-0.5 pr-1 lg:pr-0 snap-x snap-proximity">
              <span id="categoryActivePill" class="absolute top-0 left-0 rounded-full bg-[var(--accent)] pointer-events-none" aria-hidden="true"></span>
              ${CATEGORIES.map(
                (cat, i) => `
                <button
                  type="button"
                  data-cat="${cat}"
                  class="filter-tab relative z-10 ${i === 0 ? 'active' : ''} h-9 sm:h-10 px-3 sm:px-4 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer shrink-0 snap-start"
                >
                  ${cat}
                </button>`
              ).join('')}
            </div>

            <div class="relative w-full lg:w-72 shrink-0 mt-7 lg:mt-0">
              <img
                src="/assets/peeking-mascot.webp"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                class="pointer-events-none select-none absolute bottom-[calc(100%-1px)] right-8 sm:right-9 w-8 sm:w-9 h-auto z-20 drop-shadow-[0_4px_8px_rgba(8,72,45,0.16)]"
              />
              <span class="text-accent/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none inline-flex">
                ${iconSvg('search', 'w-4 h-4')}
              </span>
              <input
                id="projectSearchInput"
                type="text"
                aria-label="Search resources"
                placeholder="Search with keyword..."
                class="field-input w-full h-11 sm:h-10 pl-10 pr-9 rounded-full text-sm"
              />
              <button
                type="button"
                id="searchClearBtn"
                aria-label="Clear search"
                class="hidden absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/10 hover:bg-black/20 text-primary items-center justify-center cursor-pointer transition-colors"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
          </div>

          <div id="projectsGrid" class="grid grid-cols-1"></div>
          <div id="projectsDots" class="flex md:hidden items-center justify-center gap-1.5 mt-4"></div>
          <div id="pdfOpenTip" class="mt-5 flex justify-center">
            <p class="surface-inset border border-hairline rounded-full px-3.5 sm:px-4 py-1.5 text-[11px] sm:text-xs text-secondary inline-flex items-center gap-1.5 whitespace-nowrap">
              <svg class="w-3.5 h-3.5 text-[#08482D] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 16v-4"/>
                <path d="M12 8h.01"/>
              </svg>
              <span>PDF not opening? Tap <b class="font-semibold text-primary">&#8942;</b> &rarr; Open in browser</span>
            </p>
          </div>

          <div id="emptyProjectsState" class="hidden surface-card rounded-[16px] p-8 sm:p-10 text-center my-6">
            <p id="emptyProjectsTitle" class="text-lg font-semibold text-primary">No matching resources</p>
            <p id="emptyProjectsSub" class="text-sm text-secondary text-measure mx-auto mt-1.5">Clear your filters to see all available projects.</p>
            <div class="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" id="resetFiltersBtn" class="btn-primary h-11 sm:h-9 px-4 text-xs cursor-pointer">
                Reset filters
              </button>
              <a
                id="emptyInstaBtn"
                href="https://instagram.com/the_techie07"
                target="_blank"
                rel="noopener noreferrer"
                style="background: linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%);"
                class="hidden h-11 sm:h-9 px-4 rounded-full text-xs font-medium text-white shadow-sm hover:opacity-95 transition-opacity items-center gap-1.5"
              >
                Follow @the_techie07
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. CROSS-DEVICE TOKEN RECOVERY -->
      <section id="tokenRecoverySection" class="relative pt-8 pb-14 sm:pt-12 sm:pb-18 px-4 sm:px-6 lg:px-8">
        <div class="max-w-[1400px] mx-auto">
          <div class="flex flex-row items-center justify-between gap-4 mb-3.5">
            <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#08482D] text-[#F5F8EF] shadow-[0_8px_20px_-10px_rgba(8,72,45,0.48)]">
              <svg class="w-5 h-5 text-[#DAE7C7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
              <h2 class="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#F5F8EF]">
                Recover
              </h2>
            </div>
          </div>

          <div class="surface-card rounded-[20px] p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
            <div class="lg:col-span-7 space-y-3">
              <h3 class="font-display text-lg sm:text-2xl font-bold tracking-[-0.02em] text-primary">
                Restore on any device
              </h3>
              <p class="text-xs sm:text-sm text-secondary leading-relaxed max-w-[46ch]">
                Paste your <span class="font-mono-code text-accent text-[11px] sm:text-xs px-1.5 py-0.5 rounded bg-[#DAE7C7]/60">receipt token</span> to unlock any purchased resource anytime.
              </p>
              <div class="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2 pt-0.5">
                <div class="surface-inset rounded-[10px] p-2.5 text-center sm:text-left">
                  <div class="font-mono-code text-[10px] sm:text-[11px] text-accent font-medium">01. Copy token</div>
                  <div class="text-[11px] sm:text-xs text-secondary mt-0.5 leading-snug">From receipt</div>
                </div>
                <div class="surface-inset rounded-[10px] p-2.5 text-center sm:text-left">
                  <div class="font-mono-code text-[10px] sm:text-[11px] text-accent font-medium">02. Paste here</div>
                  <div class="text-[11px] sm:text-xs text-secondary mt-0.5 leading-snug">On any device</div>
                </div>
                <div class="surface-inset rounded-[10px] p-2.5 text-center sm:text-left">
                  <div class="font-mono-code text-[10px] sm:text-[11px] text-accent font-medium">03. Download</div>
                  <div class="text-[11px] sm:text-xs text-secondary mt-0.5 leading-snug">Get your .zip</div>
                </div>
              </div>
            </div>

            <form id="tokenRecoveryForm" class="lg:col-span-5 surface-inset rounded-[12px] p-4 sm:p-5 space-y-2.5">
              <label for="tokenRecoveryInput" class="sr-only">
                Receipt token
              </label>
              <input
                id="tokenRecoveryInput"
                type="text"
                placeholder="t07_rcpt_..."
                autocomplete="off"
                class="field-input w-full h-10 sm:h-11 px-4 rounded-full font-mono-code text-xs"
              />
              <div id="tokenRecoveryError" class="hidden alert-error rounded-[10px] px-3 py-2 text-xs"></div>
              <button
                type="submit"
                id="tokenRecoverySubmitBtn"
                class="group w-full btn-primary h-10 sm:h-11 px-5 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(8,72,45,0.45)] active:translate-y-0 active:scale-[0.96]"
              >
                <svg class="w-4 h-4 text-[#DAE7C7] transition-transform duration-200 group-hover:translate-y-0.5 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3v12"/>
                  <path d="m7 10 5 5 5-5"/>
                  <path d="M5 21h14"/>
                </svg>
                <span>Unlock</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      <!-- 5. STACK & QUICK FAQ -->
      <section id="faqSection" class="relative pt-2 pb-12 sm:pt-4 sm:pb-16 px-4 sm:px-6 lg:px-8">
        <div class="max-w-[1400px] mx-auto space-y-6">
          <div class="surface-card rounded-[20px] px-3 py-3.5 sm:px-7 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4">
            <span class="font-mono-code text-[10px] sm:text-[11px] uppercase tracking-wider text-muted shrink-0">Built with</span>
            <div class="w-full sm:w-auto flex flex-nowrap items-center justify-between sm:justify-end gap-2 min-[380px]:gap-3.5 sm:gap-7 overflow-x-auto no-scrollbar">
              <span class="inline-flex items-center gap-1 sm:gap-2 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-medium text-secondary whitespace-nowrap shrink-0">
                <img src="/assets/logos/claude.svg" alt="Claude" class="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0" loading="lazy" />
                <span>Claude</span>
              </span>
              <span class="inline-flex items-center gap-1 sm:gap-2 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-medium text-secondary whitespace-nowrap shrink-0">
                <img src="/assets/logos/n8n.svg" alt="n8n" class="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0" loading="lazy" />
                <span>n8n</span>
              </span>
              <span class="inline-flex items-center gap-1 sm:gap-2 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-medium text-secondary whitespace-nowrap shrink-0">
                <img src="/assets/logos/cloudflare.svg" alt="Cloudflare" class="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0" loading="lazy" />
                <span>Cloudflare</span>
              </span>
              <span class="inline-flex items-center gap-1 sm:gap-2 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-medium text-secondary whitespace-nowrap shrink-0">
                <img src="/assets/logos/openai.svg" alt="OpenAI" class="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0" loading="lazy" />
                <span>OpenAI</span>
              </span>
              <span class="inline-flex items-center gap-1 sm:gap-2 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-medium text-secondary whitespace-nowrap shrink-0">
                <img src="/assets/logos/github.svg" alt="GitHub" class="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0" loading="lazy" />
                <span>GitHub</span>
              </span>
            </div>
          </div>

          <div class="surface-card rounded-[20px] p-5 sm:p-7">
            <h3 class="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] text-primary mb-4">Quick FAQ</h3>
            <div class="divide-y divide-black/8">
              <details class="group py-3">
                <summary class="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-medium text-primary">
                  <span>How do I get my download after paying?</span>
                  <span class="text-accent font-mono-code text-base leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p class="text-xs sm:text-[13px] text-secondary leading-relaxed mt-2 pr-6">
                  Right away! As soon as Razorpay confirms your payment, your resource unlocks instantly and stays saved in your Downloads bag.
                </p>
              </details>
              <details class="group py-3">
                <summary class="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-medium text-primary">
                  <span>What if I switch phones or clear browser data?</span>
                  <span class="text-accent font-mono-code text-base leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p class="text-xs sm:text-[13px] text-secondary leading-relaxed mt-2 pr-6">
                  No worries! Just paste your receipt token (<code class="font-mono-code text-accent">t07_rcpt_...</code>) from your receipt into the Recover box above anytime to unlock your purchase on any phone or laptop.
                </p>
              </details>
              <details class="group py-3">
                <summary class="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-medium text-primary">
                  <span>Are PDF guides free to open on mobile?</span>
                  <span class="text-accent font-mono-code text-base leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p class="text-xs sm:text-[13px] text-secondary leading-relaxed mt-2 pr-6">
                  Yep! All the reel PDF guides are completely free (only full kits &amp; ebooks are paid). If a PDF doesn't open inside Instagram, just tap ⋮ and hit Open in browser.
                </p>
              </details>
              <details class="group py-3">
                <summary class="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-medium text-primary">
                  <span>Paid, but download didn't appear?</span>
                  <span class="text-accent font-mono-code text-base leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p class="text-xs sm:text-[13px] text-secondary leading-relaxed mt-2 pr-6">
                  Don't worry, your money is completely safe! First check the Downloads bag at the top, or paste your receipt token in Recover. Still stuck? Just DM <a href="https://ig.me/m/the_techie07" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline font-medium">@the_techie07</a> with your Razorpay payment ID and I'll sort it out right away.
                </p>
              </details>
              <details class="group py-3">
                <summary class="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-medium text-primary">
                  <span>Can I use these kits and ebooks on my phone?</span>
                  <span class="text-accent font-mono-code text-base leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p class="text-xs sm:text-[13px] text-secondary leading-relaxed mt-2 pr-6">
                  Yes! All PDFs, ebooks, and video packs open smoothly on any iPhone or Android phone. Only the coding and n8n automation setups need a laptop or PC to run.
                </p>
              </details>
              <details class="group py-3">
                <summary class="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-medium text-primary">
                  <span>Do I get future updates to a kit I buy?</span>
                  <span class="text-accent font-mono-code text-base leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <p class="text-xs sm:text-[13px] text-secondary leading-relaxed mt-2 pr-6">
                  Yes! Whenever I update a kit or add new files, your same receipt token automatically pulls the latest version for life at no extra cost.
                </p>
              </details>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="relative z-10 pt-4 pb-12 px-4 sm:px-6 lg:px-8">
      <div class="max-w-[1400px] mx-auto">
        <div class="surface-card rounded-[24px] p-6 sm:p-8 lg:p-10">
          <div class="grid grid-cols-2 md:grid-cols-12 gap-y-7 gap-x-4 md:gap-6">
            <!-- Brand -->
            <div class="col-span-2 md:col-span-5 space-y-3">
              <a href="#" class="inline-flex items-center gap-2.5 focus:outline-none">
                <span class="w-8 h-8 rounded-[10px] bg-[#08482D] text-[#DAE7C7] shadow-sm inline-flex items-center justify-center shrink-0">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                  </svg>
                </span>
                <span class="font-brand text-[21px] leading-none text-primary">the_techie<span class="text-accent">07</span></span>
              </a>
              <p class="text-xs sm:text-[13px] text-secondary leading-relaxed max-w-[38ch] text-justify">
                Everything from my Instagram reels in one place. Search the keyword and grab it.
              </p>
            </div>

            <!-- Navigate -->
            <div class="col-span-1 md:col-span-3 md:justify-self-center">
              <h3 class="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-muted mb-3">Navigate</h3>
              <ul class="space-y-2 text-xs sm:text-[13px] text-secondary">
                <li><a href="#projectsSection" class="hover:text-primary transition-colors">Resources</a></li>
                <li><a href="#tokenRecoverySection" class="hover:text-primary transition-colors">Recover purchase</a></li>
              </ul>
            </div>

            <!-- Connect -->
            <div class="col-span-1 md:col-span-4 md:justify-self-end">
              <h3 class="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-muted mb-3">Connect</h3>
              <div class="flex items-center gap-2.5">
                <a
                  href="mailto:rohitttworkinfo@gmail.com"
                  aria-label="Email rohitttworkinfo@gmail.com"
                  title="Email rohitttworkinfo@gmail.com"
                  class="w-10 h-10 rounded-[12px] bg-white border border-black/10 shadow-[0_6px_14px_-8px_rgba(16,20,16,0.22)] hover:-translate-y-0.5 active:scale-95 transition-all inline-flex items-center justify-center shrink-0"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22 6.5V18a2 2 0 0 1-2 2h-2V9.8l-6 4.4-6-4.4V20H4a2 2 0 0 1-2-2V6.5c0-.66.33-1.26.86-1.63a2 2 0 0 1 2.25.04L12 10l6.89-5.09a2 2 0 0 1 2.25-.04c.53.37.86.97.86 1.63Z"/>
                    <path fill="#EA4335" d="M18 9.8V20h-1V10.5l-5 3.7-5-3.7V20H6V9.8l6 4.4 6-4.4Z" opacity="0"/>
                    <path fill="#34A853" d="M18 9.8V20h2a2 2 0 0 0 2-2V6.5l-4 3.3Z"/>
                    <path fill="#FBBC05" d="M2 6.5V18a2 2 0 0 0 2 2h2V9.8L2 6.5Z"/>
                    <path fill="#EA4335" d="M20.86 4.87a2 2 0 0 0-2.25.04L12 10 5.39 4.91a2 2 0 0 0-2.25-.04L2 6.5l10 7.7 10-7.7-1.14-1.63Z"/>
                    <path fill="#C5221F" d="M2 6.5l4 3.3V5.1L4.86 4.87A2 2 0 0 0 2 6.5Z"/>
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/the_techie07/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram @the_techie07"
                  title="Instagram @the_techie07"
                  style="background: linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%);"
                  class="w-10 h-10 rounded-[12px] text-white shadow-[0_6px_14px_-8px_rgba(221,42,123,0.45)] hover:-translate-y-0.5 hover:opacity-95 active:scale-95 transition-all inline-flex items-center justify-center shrink-0"
                >
                  <svg class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div class="mt-7 pt-4 border-t border-hairline flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-muted">
            <p>&copy; 2026 Techie07. All rights reserved.</p>
            <div class="flex items-center gap-3 shrink-0">
              <button type="button" data-legal-tab="privacy" class="hover:text-primary transition-colors cursor-pointer">Privacy</button>
              <span aria-hidden="true">&middot;</span>
              <button type="button" data-legal-tab="terms" class="hover:text-primary transition-colors cursor-pointer">Terms</button>
              <span aria-hidden="true">&middot;</span>
              <button type="button" data-legal-tab="refunds" class="hover:text-primary transition-colors cursor-pointer">Refunds</button>
            </div>
          </div>
        </div>
      </div>
    </footer>

    <!-- MODAL 1: RAZORPAY CHECKOUT & WORKER VERIFICATION -->
    <div id="checkoutModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-md w-full max-h-[90dvh] overflow-y-auto animate-panel">
        <div class="px-5 py-4 border-b border-hairline space-y-1.5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="inline-flex items-center gap-1.5 font-mono-code text-xs text-muted">
                <svg class="w-3.5 h-3.5 text-[#08482D] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <span>Razorpay Checkout</span>
              </div>
              <h3 id="chkProjectTitle" class="font-medium text-base text-primary mt-1 leading-6 truncate">Project Name</h3>
            </div>
            <button type="button" id="chkCloseBtn" aria-label="Close checkout" class="btn-secondary w-8 h-8 inline-flex items-center justify-center cursor-pointer shrink-0">
              ${iconSvg('x', 'w-4 h-4')}
            </button>
          </div>
          <div class="flex items-center justify-between gap-3">
            <p id="chkFileInfo" class="font-mono-code tabular-nums text-xs text-muted break-all">archive.zip • 7.6 MB</p>
            <div id="chkAmountHeader" class="font-mono-code tabular-nums text-sm font-semibold text-[#08482D] bg-[#DAE7C7]/75 px-2.5 py-0.5 rounded-full shrink-0">₹1</div>
          </div>
        </div>

        <div id="chkStepPay" class="p-5 sm:p-6 space-y-4">
          <div id="chkErrorBanner" class="hidden alert-error rounded-[8px] p-3 text-xs"></div>

          <div class="grid grid-cols-3 gap-1 p-1 rounded-[10px] surface-inset">
            <button type="button" id="tabBtn-upi" class="filter-tab active h-11 sm:h-9 text-xs cursor-pointer">UPI</button>
            <button type="button" id="tabBtn-card" class="filter-tab h-11 sm:h-9 text-xs cursor-pointer">Cards</button>
            <button type="button" id="tabBtn-net" class="filter-tab h-11 sm:h-9 text-xs cursor-pointer">Netbanking</button>
          </div>

          <div id="tabPanel-upi" class="space-y-3">
            <div class="rounded-[12px] p-4 surface-inset">
              <div class="flex flex-wrap items-center justify-center gap-2">
                <span class="inline-flex items-center gap-1.5 bg-white/80 border border-black/10 px-2.5 py-1 rounded-[8px] text-[11px] font-medium text-primary">
                  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/>
                    <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6C4.8 19.7 8.1 22 12 22z"/>
                    <path fill="#FBBC05" d="M6.4 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H3.1C2.4 9 2 10.5 2 12s.4 3 1.1 4.4l3.3-2.6z"/>
                    <path fill="#EA4335" d="M12 6.1c1.5 0 2.8.5 3.8 1.5l2.8-2.8C17 3.2 14.7 2 12 2 8.1 2 4.8 4.3 3.1 7.6l3.3 2.6c.8-2.3 3-4.1 5.6-4.1z"/>
                  </svg>
                  <span>GPay</span>
                </span>
                <span class="inline-flex items-center gap-1.5 bg-white/80 border border-black/10 px-2.5 py-1 rounded-[8px] text-[11px] font-medium text-primary">
                  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="11" fill="#5F259F"/>
                    <path d="M14.8 7.5H9.4v2h4.1v4.7c0 1.2-.7 1.8-1.8 1.8-1 0-1.6-.6-1.6-1.7V11H8.2v3.5c0 2.2 1.4 3.5 3.5 3.5 1.1 0 2-.4 2.6-1.1V18h1.9V9.5h1.2v-2h-2.6z" fill="#FFFFFF"/>
                  </svg>
                  <span>PhonePe</span>
                </span>
                <span class="inline-flex items-center gap-1.5 bg-white/80 border border-black/10 px-2.5 py-1 rounded-[8px] text-[11px] font-medium text-primary">
                  <svg class="w-4 h-3.5 shrink-0" viewBox="0 0 28 20" aria-hidden="true">
                    <rect width="28" height="20" rx="4" fill="#002970"/>
                    <rect x="14" width="14" height="20" rx="4" fill="#00BAF2"/>
                    <rect x="12" width="4" height="20" fill="#00BAF2"/>
                    <path d="M5.5 6.5h4.2c1.6 0 2.6.9 2.6 2.3 0 1.4-1 2.3-2.6 2.3H7.5v2.4h-2V6.5zm2 3h1.9c.6 0 1-.3 1-.8s-.4-.8-1-.8H7.5v1.6z" fill="#FFFFFF"/>
                    <path d="M15.8 8.3h1.8v1c.4-.7 1-1.1 1.8-1.1.8 0 1.4.4 1.7 1.1.4-.7 1.1-1.1 1.9-1.1 1.3 0 2.1.9 2.1 2.3v3h-1.8v-2.7c0-.7-.3-1.1-.9-1.1-.6 0-1 .4-1 1.1v2.7h-1.8v-2.7c0-.7-.3-1.1-.9-1.1-.6 0-1 .4-1 1.1v2.7h-1.9V8.3z" fill="#FFFFFF"/>
                  </svg>
                  <span>Paytm</span>
                </span>
              </div>
            </div>
            <div>
              <label for="chkBuyerEmail" class="block text-xs text-secondary mb-1.5">Email (optional)</label>
              <input id="chkBuyerEmail" type="email" placeholder="name@gmail.com" class="field-input w-full h-11 sm:h-10 px-3 rounded-[8px] font-mono-code text-xs" />
            </div>
          </div>

          <div id="tabPanel-card" class="hidden space-y-2">
            <div class="rounded-[12px] p-4 surface-inset flex flex-wrap items-center justify-center gap-3">
              <div class="inline-flex items-center gap-1.5 bg-white/85 border border-black/10 px-3 py-1.5 rounded-[8px] text-xs font-bold tracking-tight text-[#1E3A8A]">
                <svg class="w-4 h-3.5 shrink-0" viewBox="0 0 24 16" aria-hidden="true">
                  <path fill="#F97316" d="M2 3h10l-4 10H2z"/>
                  <path fill="#16A34A" d="M12 3h10l-4 10h-6z"/>
                </svg>
                <span>RuPay</span>
              </div>
              <div class="inline-flex items-center gap-1.5 bg-white/85 border border-black/10 px-3 py-1.5 rounded-[8px] text-xs font-extrabold italic tracking-wider text-[#1A1F71]">
                <span>VISA</span>
              </div>
              <div class="inline-flex items-center gap-1.5 bg-white/85 border border-black/10 px-3 py-1.5 rounded-[8px] text-xs font-semibold text-[#101410]">
                <svg class="w-5 h-3.5 shrink-0" viewBox="0 0 28 18" aria-hidden="true">
                  <circle cx="10" cy="9" r="7" fill="#EB001B"/>
                  <circle cx="18" cy="9" r="7" fill="#F79E1B" fill-opacity="0.88"/>
                </svg>
                <span>Mastercard</span>
              </div>
            </div>
          </div>

          <div id="tabPanel-net" class="hidden grid grid-cols-2 gap-2 text-xs">
            <div class="flex items-center gap-2.5 min-h-11 px-3 rounded-[8px] surface-inset text-primary">
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="2" fill="#ED232A"/>
                <rect x="6" y="6" width="12" height="12" fill="#FFFFFF"/>
                <rect x="9" y="9" width="6" height="6" fill="#004C8F"/>
                <rect x="10.8" y="2" width="2.4" height="4" fill="#FFFFFF"/>
                <rect x="10.8" y="18" width="2.4" height="4" fill="#FFFFFF"/>
                <rect x="2" y="10.8" width="4" height="2.4" fill="#FFFFFF"/>
                <rect x="18" y="10.8" width="4" height="2.4" fill="#FFFFFF"/>
              </svg>
              <span>HDFC Bank</span>
            </div>
            <div class="flex items-center gap-2.5 min-h-11 px-3 rounded-[8px] surface-inset text-primary">
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" fill="#F37E20"/>
                <path d="M7 16c2.5-5 6-8 10-8-1.5 3.5-4.5 6.5-10 8z" fill="#B02A30"/>
                <circle cx="15.5" cy="8.5" r="2" fill="#FFFFFF"/>
              </svg>
              <span>ICICI Bank</span>
            </div>
            <div class="flex items-center gap-2.5 min-h-11 px-3 rounded-[8px] surface-inset text-primary">
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="#00A9E0"/>
                <circle cx="12" cy="10.2" r="3" fill="#FFFFFF"/>
                <rect x="10.8" y="12.5" width="2.4" height="9.5" fill="#FFFFFF"/>
              </svg>
              <span>SBI Online</span>
            </div>
            <div class="flex items-center gap-2.5 min-h-11 px-3 rounded-[8px] surface-inset text-primary">
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3L3 20h5.2l3.8-7.6L15.8 20H21L12 3z" fill="#97144D"/>
                <path d="M12 12.4L9.4 17.5h5.2L12 12.4z" fill="#FFFFFF"/>
              </svg>
              <span>Axis Bank</span>
            </div>
          </div>

          <div class="flex items-center justify-center gap-4 text-[11px] text-secondary">
            <span class="inline-flex items-center gap-1.5">
              <svg class="w-3.5 h-3.5 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>
              </svg>
              <span>Instant Unlock</span>
            </span>
            <span class="text-black/15" aria-hidden="true">·</span>
            <span class="inline-flex items-center gap-1.5">
              <svg class="w-3.5 h-3.5 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
              <span>Lifetime Access</span>
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <button type="button" id="chkPaySubmitBtn" class="w-full btn-primary h-11 px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
              <span id="chkSubmitLabel">Pay Now</span>
            </button>
            <button type="button" id="chkCancelBtn" class="w-full h-11 px-4 rounded-full text-sm font-medium bg-[#DC2626] text-white hover:bg-[#B91C1C] active:scale-[0.97] transition-all duration-200 inline-flex items-center justify-center cursor-pointer">
              <span>Cancel</span>
            </button>
          </div>
          <p class="text-[11px] text-muted text-center flex items-center justify-center gap-1.5">
            ${iconSvg('lock', 'w-3 h-3 text-accent shrink-0')}
            <span>Secured with Razorpay</span>
          </p>
        </div>

        <div id="chkStepVerify" class="hidden p-6 sm:p-8 text-center space-y-4">
          <div class="w-10 h-10 rounded-full border-2 border-hairline border-t-[var(--accent)] mx-auto spin-loader"></div>
          <div>
            <p id="verifyHeadline" class="font-medium text-base text-primary">Verifying payment</p>
            <p id="verifySubline" class="font-mono-code text-xs text-secondary mt-1">Checking order signature</p>
          </div>
          <div class="rounded-[12px] surface-inset p-3.5 font-mono-code text-xs text-left space-y-1 text-secondary">
            <div>Order  : <span id="verifyOrderTag" class="text-primary">Pending</span></div>
            <div>Access : <span class="text-accent">Lifetime unlock</span></div>
          </div>
        </div>

        <div id="chkStepSuccess" class="hidden p-5 sm:p-6 space-y-4">
          <div class="rounded-[12px] p-4 badge-unlocked space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-mono-code text-xs font-medium inline-flex items-center gap-1.5">
                <span class="status-dot-live w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
                <span>Payment verified</span>
              </span>
              <span class="font-mono-code text-xs">Unlocked</span>
            </div>
            <p class="text-xs text-secondary leading-[1.5]">
              Saved to Downloads for lifetime access.
            </p>
          </div>

          <div class="rounded-[12px] surface-inset p-4 space-y-2.5">
            <div class="flex items-center justify-between font-mono-code text-xs">
              <span class="text-muted">Access</span>
              <span class="font-medium text-accent">Lifetime unlocked</span>
            </div>
            <div id="signedUrlDisplay" class="font-mono-code text-[11px] text-secondary truncate surface-card px-3 py-2 rounded-[6px]"></div>
            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="font-mono-code text-[11px] text-muted truncate">
                Token: <strong id="chkReceiptTokenText" class="text-primary font-medium">...</strong>
              </span>
              <button type="button" id="copyReceiptTokenBtn" class="btn-secondary h-11 sm:h-8 px-3 text-[11px] inline-flex items-center gap-1 shrink-0 cursor-pointer">
                ${iconSvg('copy', 'w-3 h-3')}
                <span>Copy</span>
              </button>
            </div>
          </div>

          <button type="button" id="downloadRealZipBtn" class="w-full btn-primary h-11 px-5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
            ${iconSvg('download', 'w-4 h-4')}
            <span id="downloadRealZipLabel">Download .zip</span>
          </button>

          <div class="flex items-center justify-between gap-2">
            <button type="button" id="chkViewReceiptBtn" class="btn-secondary h-11 sm:h-9 px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer">
              ${iconSvg('receipt', 'w-3.5 h-3.5')}
              <span>Receipt</span>
            </button>
            <button type="button" id="chkContinueBrowsingBtn" class="min-h-11 sm:min-h-9 px-2 text-xs text-secondary hover:text-primary cursor-pointer">
              Done
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL 3: PAYMENT RECEIPT -->
    <div id="receiptModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-md w-full max-h-[90dvh] overflow-y-auto animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <div class="flex items-center gap-2">
            ${iconSvg('receipt', 'w-5 h-5 text-accent shrink-0')}
            <span class="text-base font-medium text-primary">Payment slip</span>
          </div>
          <button type="button" id="closeReceiptBtn" aria-label="Close receipt" class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>
        <div class="p-5 sm:p-6 space-y-4 text-xs font-mono-code">
          <div class="rounded-[12px] p-4 surface-inset space-y-2.5">
            <div class="flex justify-between gap-2"><span class="text-muted">Seller</span><span class="text-primary">the_techie07</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Order ID</span><span id="rcptOrderId" class="text-primary">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Payment ID</span><span id="rcptPaymentId" class="text-primary">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Project</span><span id="rcptProjectTitle" class="text-primary text-right">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Paid at</span><span id="rcptDate" class="text-primary tabular-nums">-</span></div>
            <div class="pt-2.5 border-t border-hairline flex justify-between text-sm font-medium">
              <span class="text-primary">Total paid</span>
              <span id="rcptAmount" class="font-sans font-semibold text-accent tabular-nums">₹0.00 INR</span>
            </div>
          </div>
          <div class="rounded-[10px] p-3 surface-inset flex items-center justify-center gap-2 text-xs text-secondary font-sans">
            <svg class="w-4 h-4 text-accent shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
            </svg>
            <span>Thanks for supporting the_techie07!</span>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <button type="button" id="printReceiptBtn" class="w-full btn-primary h-11 sm:h-10 px-4 text-xs inline-flex items-center justify-center gap-2 cursor-pointer">
              ${iconSvg('printer', 'w-4 h-4')}
              <span>Print</span>
            </button>
            <button type="button" id="rcptCopyTokenBtn" class="w-full btn-secondary h-11 sm:h-10 px-4 text-xs inline-flex items-center justify-center gap-2 cursor-pointer">
              ${iconSvg('copy', 'w-4 h-4')}
              <span>Copy token</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- SLIDE-OVER VAULT DRAWER -->
    <div id="vaultDrawerBackdrop" class="fixed inset-0 z-50 hidden bg-black/40 backdrop-blur-xs">
      <aside id="vaultDrawerPanel" class="surface-panel fixed top-20 right-4 w-[min(320px,calc(100vw-24px))] sm:w-[390px] max-h-[65dvh] rounded-[18px] flex flex-col overflow-hidden">
        <div class="px-4 py-3 border-b border-hairline flex items-center justify-between">
          <div class="flex items-center gap-2">
            ${iconSvg('archive', 'w-4 h-4 text-accent')}
            <h3 class="text-sm sm:text-base font-medium text-primary">Downloads</h3>
          </div>
          <button type="button" id="closeVaultDrawerBtn" aria-label="Close vault drawer" class="btn-secondary w-9 h-9 inline-flex items-center justify-center cursor-pointer">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>

        <div id="vaultDrawerBody" class="flex-1 p-3.5 sm:p-4 overflow-y-auto space-y-2.5"></div>

        <div class="px-4 py-2.5 border-t border-hairline text-center text-[11px] text-secondary">
          Unlocked builds stay ready anytime.
        </div>
      </aside>
    </div>

    <!-- LEGAL & POLICY MODAL -->
    <div id="legalModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-md w-full max-h-[85dvh] overflow-y-auto animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-center justify-between gap-3">
          <div class="inline-flex items-center gap-2">
            <span id="legalModalIcon" class="w-7 h-7 rounded-[8px] bg-[#DAE7C7]/75 text-[#08482D] inline-flex items-center justify-center shrink-0"></span>
            <h3 id="legalModalTitle" class="font-display font-semibold text-base text-primary">Privacy Policy</h3>
          </div>
          <button type="button" id="legalCloseBtn" aria-label="Close legal modal" class="btn-secondary w-8 h-8 inline-flex items-center justify-center cursor-pointer shrink-0">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>
        <div id="legalModalBody" class="p-5 text-xs sm:text-[13px] text-secondary leading-relaxed space-y-2.5"></div>
      </div>
    </div>

    <!-- TOAST -->
    <div id="techieToast" class="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 hidden surface-panel rounded-[8px] px-4 py-2.5 flex items-center gap-2 max-w-[calc(100vw-32px)] animate-panel">
      <span class="status-dot-live w-1.5 h-1.5 rounded-full shrink-0" aria-hidden="true"></span>
      <span id="techieToastMsg" class="font-mono-code text-xs text-primary truncate">Archive ready</span>
    </div>
  `;
}

function bootstrapApp(): void {
  renderShell();

  let projects: ProjectItem[] = [...FALLBACK_PROJECTS];
  let vaultEntries: UnlockedVaultEntry[] = loadVaultEntries();
  let selectedCategory: ProjectCategory = 'All Drops';
  let searchKeyword = '';
  let toastTimeout: number | null = null;

  const showToast = (msg: string) => {
    const toast = document.getElementById('techieToast');
    const toastMsg = document.getElementById('techieToastMsg');
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    toast.classList.remove('hidden');
    if (toastTimeout !== null) clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      toast.classList.add('hidden');
    }, 3200);
  };

  const updateVaultBadge = () => {
    const badge = document.getElementById('navVaultBadge');
    if (!badge) return;
    const count = vaultEntries.length;
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.className =
      count > 0
        ? 'min-w-[18px] h-[18px] px-1 rounded-full bg-[#DAE7C7] text-[#08482D] font-mono-code tabular-nums text-[10px] font-bold leading-none inline-flex items-center justify-center'
        : 'hidden';
  };

  const getUnlockedIdSet = () => new Set(vaultEntries.map((v) => v.projectId));

  const LATEST_IDS = [
    'freellmapi-antigravity',
    'openwa-otp-gateway',
    'public-apis-repo',
    'github-url-swaps',
    'chatgpt-secret-codes',
    'zai-ppt-maker',
    'gym-automation-kit',
    'ai-reel-studio-blueprint',
    'clipip-official-links',
    'nine-free-github-replacements',
    'claude-video-editor-repos',
    'n8n-gym-manager-automation',
    'meta-muse-ai-setup',
    'claude-html5-game-crazygames',
    'chatgpt-past-paper-analyzer',
    'nemotron-3-ultra-opencode',
    'freefall-skydive-setup',
    'chatgpt-metricool-setup',
    'openultron-setup-guide',
    'cloudflare-3-free-rules',
    'google-ai-plus-student-trial',
    'gemini-argon-guide',
    'unslop-skill-setup',
    'wacrm-setup-guide',
    'site-forensic-audit-skill',
    'smart-qr-restaurant-system',
    'free-ai-website-builder',
    'claude-reel-studio-setup',
    'gta6-clips-kitty-setup',
    'hyperframes-setup-guide',
  ];
  const latestRank = new Map(LATEST_IDS.map((id, idx) => [id, idx]));

  const renderViews = () => {
    const grid = document.getElementById('projectsGrid');
    const emptyBox = document.getElementById('emptyProjectsState');
    const countLabel = document.getElementById('gridCountLabel');
    const unlockedIds = getUnlockedIdSet();

    if (grid && emptyBox && countLabel) {
      const kw = searchKeyword.trim().toLowerCase();
      const filtered = projects
        .filter((p) => {
          const matchCat = selectedCategory === 'All Drops' || p.category === selectedCategory;
          const matchKw =
            !kw ||
            p.title.toLowerCase().includes(kw) ||
            p.tagline.toLowerCase().includes(kw) ||
            p.filename.toLowerCase().includes(kw) ||
            (p.keyword?.toLowerCase().includes(kw) ?? false) ||
            p.tags.some((t) => t.toLowerCase().includes(kw));
          return matchCat && matchKw;
        })
        .sort((a, b) => (latestRank.get(a.id) ?? 999) - (latestRank.get(b.id) ?? 999));

      const filterParts: string[] = [];
      if (selectedCategory !== 'All Drops') filterParts.push(selectedCategory);
      if (kw) filterParts.push(`"${searchKeyword.trim()}"`);

      renderProjectsGrid(grid, emptyBox, countLabel, {
        projects: kw
          ? [...filtered].sort((a, b) => {
              const aExact = a.keyword?.toUpperCase() === kw.toUpperCase() ? 1 : 0;
              const bExact = b.keyword?.toUpperCase() === kw.toUpperCase() ? 1 : 0;
              return bExact - aExact || (latestRank.get(a.id) ?? 999) - (latestRank.get(b.id) ?? 999);
            })
          : filtered,
        unlockedIds,
        filterSummary: filterParts.length > 0 ? filterParts.join(' + ') : undefined,
        searchKeyword: kw,
        onBuy: (pid) => modals.openCheckoutModal(pid),
        onDownload: (pid) => void modals.downloadProjectOrRemint(pid),
        onCopyLink: (pid) => {
          const shareUrl = `${window.location.origin}${window.location.pathname}#${encodeURIComponent(pid)}`;
          if (navigator.clipboard && window.isSecureContext) {
            void navigator.clipboard.writeText(shareUrl).then(
              () => showToast('Direct guide link copied!'),
              () => showToast(shareUrl)
            );
          } else {
            showToast(shareUrl);
          }
        },
      });

      const pdfOpenTip = document.getElementById('pdfOpenTip');
      if (pdfOpenTip) {
        pdfOpenTip.classList.toggle('hidden', !filtered.some((p) => Boolean(p.pdfUrl)));
      }

      const emptyTitle = document.getElementById('emptyProjectsTitle');
      const emptySub = document.getElementById('emptyProjectsSub');
      const emptyInstaBtn = document.getElementById('emptyInstaBtn');
      const isEmptyResourcesTab = selectedCategory === 'Ebooks' && !kw && filtered.length === 0;
      if (emptyTitle && emptySub && emptyInstaBtn) {
        if (isEmptyResourcesTab) {
          emptyTitle.textContent = 'New drop arriving soon';
          emptySub.textContent = 'Follow @the_techie07 on Instagram to get notified as soon as the next paid resource goes live.';
          emptyInstaBtn.classList.remove('hidden');
          emptyInstaBtn.classList.add('inline-flex');
        } else {
          emptyTitle.textContent = 'No matching resources';
          emptySub.textContent = 'Try one of our popular guides below or request it on Instagram.';
          emptyInstaBtn.classList.remove('hidden');
          emptyInstaBtn.classList.add('inline-flex');
        }
      }
    }

    updateVaultBadge();
    syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
    });
  }
  };

  const modals = new StorefrontModals(
    () => projects,
    () => vaultEntries,
    (entry) => {
      vaultEntries = upsertVaultEntry(entry);
      renderViews();
    },
    showToast
  );

  // Category & search filters
  const resetFilters = () => {
    selectedCategory = 'All Drops';
    searchKeyword = '';
    const searchInput = document.getElementById('projectSearchInput') as HTMLInputElement | null;
    if (searchInput) searchInput.value = '';
    document.querySelectorAll<HTMLElement>('#categoryFilterBar .filter-tab').forEach((chip) => {
      const isDefault = chip.dataset.cat === 'All Drops';
      chip.classList.toggle('active', isDefault);
      if (isDefault) syncCategoryPill(chip);
    });
    renderViews();
  };

  document.querySelectorAll<HTMLElement>('#categoryFilterBar .filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#categoryFilterBar .filter-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      syncCategoryPill(btn);
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      selectedCategory = (btn.dataset.cat as ProjectCategory) || 'All Drops';
      renderViews();
      animateCardsWave(document.getElementById('projectsGrid'));
    });
  });

  const searchInput = document.getElementById('projectSearchInput') as HTMLInputElement | null;
  const searchClearBtn = document.getElementById('searchClearBtn') as HTMLButtonElement | null;

  const syncSearchClearBtn = () => {
    if (!searchClearBtn) return;
    const hasQuery = Boolean(searchKeyword.trim());
    searchClearBtn.classList.toggle('hidden', !hasQuery);
    searchClearBtn.classList.toggle('inline-flex', hasQuery);
  };

  searchInput?.addEventListener('input', (e) => {
    searchKeyword = (e.target as HTMLInputElement).value;
    syncSearchClearBtn();
    renderViews();
  });

  searchClearBtn?.addEventListener('click', () => {
    searchKeyword = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    syncSearchClearBtn();
    renderViews();
  });

  // Update clear button when filters reset
  const originalReset = resetFilters;
  const resetWithClear = () => {
    originalReset();
    syncSearchClearBtn();
  };
  document.getElementById('resetFiltersBtn')?.addEventListener('click', resetWithClear);

  // Deep-link support: switch to item's category and scroll directly to #card-<id>
  let activeHighlightId: string | null = null;
  const focusHashCard = (): boolean => {
    const rawHash = decodeURIComponent(window.location.hash.replace(/^#/, '').trim());
    if (!rawHash || rawHash === 'projectsSection' || rawHash === 'tokenRecoverySection') return false;
    const id = rawHash.replace(/^card-/, '');
    const targetProject = projects.find((p) => p.id === id);
    if (!targetProject) return false;

    activeHighlightId = targetProject.id;

    // Clear search and switch directly to the resource's category tab
    searchKeyword = '';
    if (searchInput) searchInput.value = '';
    syncSearchClearBtn();
    selectedCategory = targetProject.category;

    const filterBtns = document.querySelectorAll<HTMLElement>('#categoryFilterBar .filter-tab');
    filterBtns.forEach((b) => b.classList.remove('active'));
    const targetBtn = Array.from(filterBtns).find((b) => b.dataset.cat === targetProject.category);
    if (targetBtn) {
      targetBtn.classList.add('active');
      syncCategoryPill(targetBtn);
      const bar = document.getElementById('categoryFilterBar');
      if (bar) {
        bar.scrollLeft = Math.max(0, targetBtn.offsetLeft - bar.clientWidth / 2 + targetBtn.clientWidth / 2);
      }
    }

    renderViews();

    window.setTimeout(() => {
      const sectionEl = document.getElementById('projectsSection');
      const gridEl = document.getElementById('projectsGrid');
      const cardEl = document.getElementById(`card-${targetProject.id}`);
      if (sectionEl) {
        const y = sectionEl.getBoundingClientRect().top + window.scrollY - 76;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
      if (cardEl) {
        if (gridEl && gridEl.scrollWidth > gridEl.clientWidth) {
          gridEl.scrollLeft = Math.max(
            0,
            cardEl.offsetLeft - gridEl.offsetLeft - (gridEl.clientWidth - cardEl.offsetWidth) / 2
          );
        }
        cardEl.classList.remove('card-target-highlight');
        void cardEl.offsetWidth;
        cardEl.classList.add('card-target-highlight');
      }
    }, 120);
    return true;
  };

  window.addEventListener('hashchange', () => {
    focusHashCard();
  });
  const handledInitialHash = focusHashCard();

  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      searchKeyword = '';
      searchInput.value = '';
      syncSearchClearBtn();
      renderViews();
      searchInput.blur();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      e.preventDefault();
      searchInput?.focus();
    }
  });

  document.getElementById('resetFiltersBtn')?.addEventListener('click', resetFilters);
  document.getElementById('brandResetLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    resetFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('exploreResourcesBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('projectsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.getElementById('navSearchBtn')?.addEventListener('click', () => {
    document.getElementById('projectsSection')?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => {
      searchInput?.focus({ preventScroll: true });
    }, 320);
  });

  const recoveryForm = document.getElementById('tokenRecoveryForm') as HTMLFormElement | null;
  const recoveryInput = document.getElementById('tokenRecoveryInput') as HTMLInputElement | null;
  const recoveryError = document.getElementById('tokenRecoveryError');
  const recoverySubmitBtn = document.getElementById('tokenRecoverySubmitBtn') as HTMLButtonElement | null;

  recoveryForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = recoveryInput?.value.trim() || '';
    if (!token) {
      if (recoveryError) {
        recoveryError.textContent = 'Enter your receipt token to recover your download.';
        recoveryError.classList.remove('hidden');
      }
      recoveryInput?.focus();
      return;
    }

    recoveryError?.classList.add('hidden');
    if (recoverySubmitBtn) {
      recoverySubmitBtn.disabled = true;
      recoverySubmitBtn.classList.add('opacity-70');
    }

    try {
      const recovered = await recoverServerDownload(token);
      vaultEntries = upsertVaultEntry(recovered);
      renderViews();
      triggerArchiveDownload(recovered.downloadUrl, recovered.filename || 'techie07-archive.zip');
      showToast(`${recovered.filename} restored & downloading`);
      if (recoveryInput) recoveryInput.value = '';
    } catch (err) {
      if (recoveryError) {
        recoveryError.textContent = err instanceof Error ? err.message : 'Unable to verify receipt token.';
        recoveryError.classList.remove('hidden');
      }
    } finally {
      if (recoverySubmitBtn) {
        recoverySubmitBtn.disabled = false;
        recoverySubmitBtn.classList.remove('opacity-70');
      }
    }
  });

  document.getElementById('navRecoverBtn')?.addEventListener('click', () => {
    document.getElementById('tokenRecoverySection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const siteHeaderEl = document.querySelector<HTMLElement>('.site-header');
  if (siteHeaderEl) {
    const syncHeaderGlass = () => {
      siteHeaderEl.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    syncHeaderGlass();
    window.addEventListener('scroll', syncHeaderGlass, { passive: true });
  }

  document.getElementById('navVaultBtn')?.addEventListener('click', () => modals.openVaultDrawer());

  const legalModal = document.getElementById('legalModal');
  const legalIcon = document.getElementById('legalModalIcon');
  const legalTitle = document.getElementById('legalModalTitle');
  const legalBody = document.getElementById('legalModalBody');
  const LEGAL_COPY: Record<string, { title: string; icon: string; body: string }> = {
    privacy: {
      title: 'Privacy Policy',
      icon: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>',
      body: '<p><strong class="text-primary font-semibold">Data &amp; Payments:</strong> We only collect the optional email you enter at checkout to assist with receipt recovery. All payments are processed securely by Razorpay - we never see or store your UPI ID, card number, or bank details.</p><p><strong class="text-primary font-semibold">Browser Storage:</strong> Unlocked download tokens (<code class="font-mono-code text-accent">t07_rcpt_...</code>) are saved locally in your browser for instant lifetime access, with no third-party ad tracking.</p><p><strong class="text-primary font-semibold">Third-Party Trademarks:</strong> All external product names and logos shown on this site belong to their respective owners and are used for educational reference only.</p>',
    },
    terms: {
      title: 'Terms of Use',
      icon: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
      body: '<p><strong class="text-primary font-semibold">License Scope:</strong> Every paid ebook, template, and video pack is licensed for your personal or single-creator business use. Free PDF guides are for personal learning.</p><p><strong class="text-primary font-semibold">Restrictions:</strong> Reselling, redistributing, re-uploading, or sharing paid files and private download links publicly is strictly prohibited.</p><p><strong class="text-primary font-semibold">Independent Resources:</strong> Guides and automation kits are independent educational materials and are not officially affiliated with or endorsed by third-party platforms.</p>',
    },
    refunds: {
      title: 'Refund Policy',
      icon: '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/></svg>',
      body: '<p><strong class="text-primary font-semibold">Digital Delivery:</strong> Because all ebooks, PDFs, and .zip kits unlock immediately upon payment confirmation, all purchases are final and non-refundable.</p><p><strong class="text-primary font-semibold">Missing Download?</strong> If your payment was deducted and the download did not appear, check your Downloads bag or paste your receipt token in Recover.</p><p><strong class="text-primary font-semibold">Direct Support:</strong> Still stuck? DM <a href="https://ig.me/m/the_techie07" target="_blank" rel="noopener noreferrer" class="text-accent underline font-medium">@the_techie07</a> or email <a href="mailto:rohitttworkinfo@gmail.com" class="text-accent underline font-medium">rohitttworkinfo@gmail.com</a> with your Razorpay payment ID for fast manual resolution.</p>',
    },
  };
  document.querySelectorAll<HTMLButtonElement>('[data-legal-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.legalTab || 'privacy';
      const entry = LEGAL_COPY[key] || LEGAL_COPY.privacy;
      if (legalIcon) legalIcon.innerHTML = entry.icon;
      if (legalTitle) legalTitle.textContent = entry.title;
      if (legalBody) legalBody.innerHTML = entry.body;
      legalModal?.classList.remove('hidden');
      legalModal?.classList.add('flex');
    });
  });
  const closeLegalModal = () => {
    legalModal?.classList.add('hidden');
    legalModal?.classList.remove('flex');
  };
  document.getElementById('legalCloseBtn')?.addEventListener('click', closeLegalModal);
  legalModal?.addEventListener('click', (e) => {
    if (e.target === legalModal) closeLegalModal();
  });

  const poolContainer = document.getElementById('lazyFloatPoolCanvas');
  if (poolContainer) {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const isSlowNet = Boolean(conn?.saveData) || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g';
    if (isSlowNet) {
      poolContainer.innerHTML =
        '<div class="absolute inset-0" style="background:radial-gradient(120% 90% at 40% 30%,#6fd3d6 0%,#2aa3b0 40%,#13707d 75%,#0d5a66 100%)"></div>';
    } else {
      let poolStarted = false;
      const startPool = () => {
        if (poolStarted) return;
        poolStarted = true;
        void import('./components/lazyFloatPool').then(({ initLazyFloatPool }) => {
          initLazyFloatPool(poolContainer, {
            resolution: window.innerWidth < 768 ? 256 : 512,
            interactive: true,
            touch: 'scroll',
            castSrc: '/assets/lazy-float-cast.webp',
          });
        });
      };

      if ('IntersectionObserver' in window) {
        const poolObserver = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              poolObserver.disconnect();
              startPool();
            }
          },
          { rootMargin: '220px 0px' }
        );
        poolObserver.observe(poolContainer);
      } else {
        globalThis.setTimeout(startPool, 120);
      }
    }
  }

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  if (!handledInitialHash) {
    renderViews();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  initSiteStats(projects.length);
  initPlayfulMotion();
  syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
    });
  }
  window.addEventListener('resize', () => {
    syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
    });
  }
  });
  window.addEventListener('orientationchange', () => {
    window.setTimeout(() => {
      syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      syncCategoryPill(document.querySelector<HTMLElement>('#categoryFilterBar .filter-tab.active'), true);
    });
  }
    }, 120);
  });

  const welcomeWordEl = document.getElementById('heroWelcomeWord');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (welcomeWordEl && !prefersReducedMotion) {
    const words = ['coder', 'designer', 'founder', 'editor', 'builder', 'creator'];
    let wordIdx = 0;
    window.setInterval(() => {
      wordIdx = (wordIdx + 1) % words.length;
      animateHeroWordSwap(welcomeWordEl, words[wordIdx]);
    }, 2400);
  }

  // Sync canonical catalog prices & metadata from Cloudflare Worker while keeping static PDF guides
  fetchServerCatalog()
    .then((serverProjects) => {
      if (Array.isArray(serverProjects) && serverProjects.length > 0) {
        const serverIds = new Set(serverProjects.map((p) => p.id));
        const staticGuides = FALLBACK_PROJECTS.filter((p) => (p.pdfUrl || p.externalUrl) && !serverIds.has(p.id));
        projects = [...serverProjects, ...staticGuides];
        updateResourcesStat(projects.length);
        renderViews();
        if (activeHighlightId) {
          const cardEl = document.getElementById(`card-${activeHighlightId}`);
          if (cardEl) {
            cardEl.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
            cardEl.classList.add('card-target-highlight');
          }
        }
      }
    })
    .catch(() => {
      // Static fallback catalog remains active if API is offline
    });
}

bootstrapApp();
