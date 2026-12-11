import './styles/main.css';
import { CATEGORIES, FALLBACK_PROJECTS } from './data/catalog';
import { escapeHtml } from './components/cardHelpers';
import { render3DCarouselStage } from './components/carousel3d';
import { initHeroGlyphStage } from './components/glyphStage';
import { renderProjectsGrid } from './components/grid';
import { iconSvg } from './components/icons';
import { StorefrontModals } from './components/modals';
import { fetchServerCatalog } from './lib/api';
import { loadVaultEntries, upsertVaultEntry } from './lib/vaultStorage';
import type { ProjectCategory, ProjectItem, UnlockedVaultEntry } from './types/project';

function renderShell(): void {
  const root = document.getElementById('app');
  if (!root) return;

  root.innerHTML = `
    <!-- 1. TOP BAR -->
    <header class="site-header sticky top-0 z-40">
      <div class="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <a href="#" id="brandResetLink" class="inline-flex items-center gap-2.5 min-h-11 sm:min-h-9 focus:outline-none">
          <img
            src="/assets/techie07-logo.png"
            alt="Techie07"
            width="28"
            height="28"
            class="w-7 h-7 object-contain"
          />
          <span class="text-[17px] font-semibold tracking-[-0.015em] text-primary">Techie07</span>
        </a>

        <nav aria-label="Primary navigation" class="hidden md:flex items-center gap-7 text-sm text-secondary">
          <a href="#stageSection" class="hover:text-primary transition-opacity duration-200">Showcase</a>
          <a href="#projectsSection" class="hover:text-primary transition-opacity duration-200">Catalog</a>
          <a href="#securitySection" class="hover:text-primary transition-opacity duration-200">Delivery</a>
          <button type="button" id="navRecoverBtn" class="hover:text-primary transition-opacity duration-200 cursor-pointer">
            Recover
          </button>
        </nav>

        <div class="flex items-center gap-2">
          <button
            type="button"
            id="navVaultBtn"
            class="btn-secondary h-11 sm:h-9 px-3.5 inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer"
          >
            ${iconSvg('archive', 'w-4 h-4 text-secondary')}
            <span>Vault</span>
            <span
              id="navVaultBadge"
              class="font-mono-code tabular-nums text-xs text-muted pl-1.5 border-l border-hairline"
            >0</span>
          </button>

          <button
            type="button"
            id="mobileMenuBtn"
            aria-label="Toggle navigation menu"
            aria-expanded="false"
            class="md:hidden btn-secondary w-11 h-11 inline-flex items-center justify-center cursor-pointer"
          >
            ${iconSvg('menu', 'w-4 h-4')}
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Menu -->
      <div id="mobileNavDrawer" class="hidden md:hidden border-t border-hairline bg-[var(--surface-bg)] px-4 py-3 space-y-1">
        <a href="#stageSection" data-mobile-nav class="flex items-center h-11 px-3 rounded-[8px] text-sm text-secondary hover:text-primary">Showcase</a>
        <a href="#projectsSection" data-mobile-nav class="flex items-center h-11 px-3 rounded-[8px] text-sm text-secondary hover:text-primary">Catalog</a>
        <a href="#securitySection" data-mobile-nav class="flex items-center h-11 px-3 rounded-[8px] text-sm text-secondary hover:text-primary">Delivery</a>
        <button type="button" id="mobileRecoverBtn" class="w-full h-11 text-left px-3 rounded-[8px] text-sm text-secondary hover:text-primary cursor-pointer">
          Recover order
        </button>
      </div>
    </header>

    <main>
      <!-- 2. HERO SECTION -->
      <section class="relative overflow-x-clip border-b border-hairline">
        <div id="heroGlyphContainer" class="absolute inset-0 pointer-events-none hero-glyph-fade hidden sm:block" aria-hidden="true">
          <canvas id="heroGlyphCanvas" class="w-full h-full block"></canvas>
        </div>

        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div class="lg:col-span-6">
            <div class="inline-flex items-center gap-2 font-mono-code text-xs text-muted mb-4">
              <span class="status-dot-accent w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
              <span>Private R2 downloads • Razorpay INR</span>
            </div>

            <h1 class="text-[36px] sm:text-[48px] lg:text-[54px] font-medium leading-[1.08] tracking-[-0.025em] text-primary">
              Inspectable source archives
            </h1>

            <p class="mt-4 text-base sm:text-[18px] text-secondary text-measure">
              Browse complete project folder trees before you pay. Complete Razorpay UPI or card checkout to unlock lifetime .zip downloads.
            </p>

            <div class="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#projectsSection"
                class="btn-primary h-11 px-5 text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>Browse catalog</span>
                ${iconSvg('arrowRight', 'w-4 h-4')}
              </a>

              <button
                type="button"
                id="howItWorksOpenBtn"
                class="btn-secondary h-11 px-5 text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>How it works</span>
              </button>
            </div>
          </div>

          <!-- Live Interactive Product Preview -->
          <div class="lg:col-span-6">
            <div class="surface-panel rounded-[16px] overflow-hidden">
              <div class="surface-inset border-x-0 border-t-0 px-4 py-2.5 flex items-center justify-between gap-3">
                <div id="heroPreviewTabs" class="flex flex-wrap items-center gap-1"></div>
              </div>

              <div class="p-5 sm:p-6 space-y-4">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="min-w-0">
                    <h2 id="heroPreviewTitle" class="text-base font-medium text-primary leading-6">Archive Title</h2>
                    <p id="heroPreviewMeta" class="font-mono-code tabular-nums text-xs text-muted mt-0.5">v1.0 • 7.6 MB</p>
                  </div>
                  <span id="heroPreviewStatus" class="badge-locked font-mono-code text-[11px] px-2.5 py-0.5 rounded-[6px] inline-flex items-center gap-1.5 shrink-0">
                    ${iconSvg('lock', 'w-3 h-3')}
                    <span>Locked</span>
                  </span>
                </div>

                <div id="heroPreviewTree" class="rounded-[8px] surface-inset px-3.5 py-3 font-mono-code text-xs space-y-1.5"></div>

                <div class="rounded-[8px] surface-inset px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div class="flex items-center gap-2 font-mono-code text-xs text-secondary">
                    <span class="status-dot-live w-1.5 h-1.5 rounded-full shrink-0" aria-hidden="true"></span>
                    <span>Lifetime R2 access</span>
                  </div>

                  <div class="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      id="heroPreviewInspectBtn"
                      class="btn-secondary h-11 sm:h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      ${iconSvg('folderTree', 'w-3.5 h-3.5')}
                      <span>Inspect</span>
                    </button>
                    <button
                      type="button"
                      id="heroPreviewBuyBtn"
                      class="btn-primary h-11 sm:h-9 px-4 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <span>Buy • ₹1</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. INTERACTIVE ARCHIVE SHOWCASE -->
      <section id="stageSection" class="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-hairline overflow-x-clip">
        <div class="max-w-7xl mx-auto">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div class="font-mono-code text-xs text-muted">Showcase</div>
              <h2 class="text-2xl sm:text-3xl font-medium tracking-[-0.015em] text-primary mt-1">
                Inspect every project
              </h2>
            </div>
            <p class="text-sm text-secondary text-measure max-w-md">
              Drag, use arrow keys, or select a card to check dependencies and file structure before checkout.
            </p>
          </div>

          <div id="stage3DViewport" class="stage-viewport relative w-full">
            <div id="stage3DTrack" class="stage-track"></div>
          </div>

          <div class="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              id="carouselPrevBtn"
              aria-label="Previous project"
              class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer"
            >
              ${iconSvg('arrowLeft', 'w-4 h-4')}
            </button>
            <div id="carouselDots" class="surface-card rounded-[8px] px-2 py-1 flex items-center gap-1"></div>
            <button
              type="button"
              id="carouselNextBtn"
              aria-label="Next project"
              class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer"
            >
              ${iconSvg('arrowRight', 'w-4 h-4')}
            </button>
          </div>
        </div>
      </section>

      <!-- 4. FILTERABLE PROJECT CATALOG -->
      <section id="projectsSection" class="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div class="max-w-7xl mx-auto">
          <div class="surface-card rounded-[12px] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div id="categoryFilterBar" class="flex flex-wrap items-center gap-1.5">
              ${CATEGORIES.map(
                (cat, i) => `
                <button
                  type="button"
                  data-cat="${cat}"
                  class="filter-tab ${i === 0 ? 'active' : ''} h-11 sm:h-9 px-3.5 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer shrink-0"
                >
                  ${cat}
                </button>`
              ).join('')}
            </div>

            <div class="relative w-full lg:w-72 shrink-0">
              <span class="text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none inline-flex">
                ${iconSvg('search', 'w-4 h-4')}
              </span>
              <input
                id="projectSearchInput"
                type="text"
                aria-label="Search projects"
                placeholder="Search"
                class="field-input w-full h-11 sm:h-9 pl-9 pr-3 rounded-[8px] text-sm"
              />
            </div>
          </div>

          <div class="mt-6 mb-6 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 font-mono-code tabular-nums text-xs text-secondary">
              <span class="status-dot-accent w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
              <span id="gridCountLabel">7 projects</span>
            </div>
            <span class="font-mono-code text-xs text-muted">
              INR pricing • Razorpay UPI &amp; cards
            </span>
          </div>

          <div id="spotlightContainer" class="mb-6 lg:mb-8 hidden"></div>

          <div id="projectsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"></div>

          <div id="emptyProjectsState" class="hidden surface-card rounded-[16px] p-10 text-center my-6">
            <p class="text-lg font-medium text-primary">No matching projects</p>
            <p class="text-sm text-secondary text-measure mx-auto mt-1.5">Clear your filters to view all projects.</p>
            <button type="button" id="resetFiltersBtn" class="mt-5 btn-primary h-11 sm:h-9 px-4 text-xs cursor-pointer">
              Reset filters
            </button>
          </div>
        </div>
      </section>

      <!-- 5. PRIVATE DELIVERY ARCHITECTURE -->
      <section id="securitySection" class="relative pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8">
        <div class="max-w-7xl mx-auto surface-card rounded-[16px] p-6 sm:p-8">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start lg:items-center">
            <div class="lg:col-span-4 space-y-3">
              <div class="font-mono-code text-xs text-muted">Private delivery</div>
              <h2 class="text-2xl sm:text-3xl font-medium tracking-[-0.015em] text-primary">
                Locked until verified
              </h2>
              <p class="text-sm text-secondary text-measure">
                Every .zip stays in a private Cloudflare R2 bucket. Downloads open only after server-side Razorpay signature verification.
              </p>
              <div class="pt-1">
                <button
                  type="button"
                  id="securityRecoverBtn"
                  class="btn-secondary h-11 sm:h-9 px-4 text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  ${iconSvg('keyRound', 'w-4 h-4 text-secondary')}
                  <span>Recover with receipt token</span>
                </button>
              </div>
            </div>

            <div class="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6">
              <div class="rounded-[12px] p-5 surface-inset space-y-2.5">
                <div class="flex items-center gap-2.5 text-primary">
                  ${iconSvg('lock', 'w-4 h-4 text-accent')}
                  <span class="text-sm font-medium">Private R2 bucket</span>
                </div>
                <p class="text-xs text-secondary leading-[1.5]">No public URLs or static links exposed in client code.</p>
              </div>

              <div class="rounded-[12px] p-5 surface-inset space-y-2.5">
                <div class="flex items-center gap-2.5 text-primary">
                  ${iconSvg('shieldCheck', 'w-4 h-4 text-accent')}
                  <span class="text-sm font-medium">HMAC-SHA256 check</span>
                </div>
                <p class="text-xs text-secondary leading-[1.5]">Constant-time verification blocks tampered payment callbacks.</p>
              </div>

              <div class="rounded-[12px] p-5 surface-inset space-y-2.5">
                <div class="flex items-center gap-2.5 text-primary">
                  ${iconSvg('clock', 'w-4 h-4 text-accent')}
                  <span class="text-sm font-medium">Lifetime Vault access</span>
                </div>
                <p class="text-xs text-secondary leading-[1.5]">Unlocked builds stay open in your Vault and via receipt token.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="border-t border-hairline py-8 px-4 sm:px-6 lg:px-8">
      <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted">
        <div class="flex items-center gap-2.5">
          <img src="/assets/techie07-logo.png" alt="Techie07" width="20" height="20" class="w-5 h-5 object-contain" />
          <span class="text-sm font-medium text-primary">Techie07</span>
          <span>• Source archives for India UPI &amp; cards</span>
        </div>
        <div class="font-mono-code text-xs text-muted">
          Cloudflare R2 • Razorpay HMAC-SHA256
        </div>
      </div>
    </footer>

    <!-- MODAL 1: FILE TREE INSPECTOR -->
    <div id="treeInspectorModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-2xl w-full overflow-hidden animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-start justify-between gap-3">
          <div class="min-w-0 space-y-1">
            <div class="font-mono-code text-xs text-muted">Archive manifest</div>
            <h3 id="inspModalTitle" class="text-lg sm:text-xl font-medium text-primary leading-7">Project Title</h3>
          </div>
          <button type="button" id="closeInspectorBtn" aria-label="Close inspector" class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center shrink-0 cursor-pointer">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>

        <div class="p-5 sm:p-6 max-h-[70vh] overflow-y-auto space-y-5">
          <div class="rounded-[12px] p-3.5 surface-inset flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 text-xs text-secondary">
              ${iconSvg('lock', 'w-4 h-4 text-muted shrink-0')}
              <span>Archive locked until payment verifies.</span>
            </div>
            <span id="inspModalSize" class="font-mono-code tabular-nums text-xs text-primary shrink-0">v3.4 • 24.6 MB</span>
          </div>

          <div id="inspModalTags" class="flex flex-wrap gap-1.5"></div>

          <div>
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span class="text-xs font-medium text-secondary">Key files</span>
              <span id="inspModalFilename" class="font-mono-code text-xs text-muted break-all">project.zip</span>
            </div>
            <div id="inspModalTreeList" class="rounded-[12px] surface-inset p-4 font-mono-code text-xs overflow-x-auto"></div>
          </div>
        </div>

        <div class="px-5 py-4 border-t border-hairline surface-inset flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div class="flex items-baseline gap-2">
            <span id="inspModalPrice" class="font-mono-code tabular-nums text-xl font-medium text-primary">₹499</span>
            <span class="font-mono-code text-xs text-muted">INR</span>
          </div>
          <button type="button" id="inspModalCtaBtn" class="w-full sm:w-auto btn-primary h-11 sm:h-10 px-5 text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
            <span>Buy</span>
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 2: RAZORPAY CHECKOUT & WORKER VERIFICATION -->
    <div id="checkoutModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-md w-full overflow-hidden animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="inline-flex items-center gap-2 font-mono-code text-xs text-muted">
              <img src="/assets/techie07-logo.png" alt="Techie07" width="14" height="14" class="w-3.5 h-3.5 object-contain" />
              <span>Razorpay checkout</span>
            </div>
            <h3 id="chkProjectTitle" class="font-medium text-base text-primary mt-1 leading-6">Project Name</h3>
            <p id="chkFileInfo" class="font-mono-code tabular-nums text-xs text-muted mt-0.5 break-all">archive.zip • 18.2 MB</p>
          </div>
          <div class="text-right shrink-0 flex flex-col items-end gap-1.5">
            <button type="button" id="closeCheckoutBtn" aria-label="Close checkout" class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer">
              ${iconSvg('x', 'w-4 h-4')}
            </button>
            <div id="chkAmountHeader" class="font-mono-code tabular-nums text-lg font-medium text-primary">₹499</div>
          </div>
        </div>

        <div id="chkStepPay" class="p-5 sm:p-6 space-y-4">
          <div id="chkErrorBanner" class="hidden alert-error rounded-[8px] p-3 text-xs"></div>

          <div class="grid grid-cols-3 gap-1 p-1 rounded-[10px] surface-inset">
            <button type="button" id="tabBtn-upi" class="filter-tab active h-11 sm:h-9 text-xs cursor-pointer">UPI / QR</button>
            <button type="button" id="tabBtn-card" class="filter-tab h-11 sm:h-9 text-xs cursor-pointer">Cards</button>
            <button type="button" id="tabBtn-net" class="filter-tab h-11 sm:h-9 text-xs cursor-pointer">Netbanking</button>
          </div>

          <div id="tabPanel-upi" class="space-y-3">
            <div class="rounded-[12px] p-4 surface-inset space-y-1.5">
              <div class="flex flex-wrap gap-1.5">
                <span class="tag-chip font-mono-code text-[11px] px-2 py-0.5 rounded-[4px]">GPay</span>
                <span class="tag-chip font-mono-code text-[11px] px-2 py-0.5 rounded-[4px]">PhonePe</span>
                <span class="tag-chip font-mono-code text-[11px] px-2 py-0.5 rounded-[4px]">Paytm</span>
              </div>
              <p class="text-xs font-medium text-primary pt-1">UPI collect or QR via Razorpay</p>
              <p class="text-xs text-muted">Amount verified server-side in INR.</p>
            </div>
            <div>
              <label for="chkBuyerEmail" class="block text-xs text-secondary mb-1.5">Buyer email (optional receipt)</label>
              <input id="chkBuyerEmail" type="email" placeholder="name@domain.com" class="field-input w-full h-11 sm:h-10 px-3 rounded-[8px] font-mono-code text-xs" />
            </div>
          </div>

          <div id="tabPanel-card" class="hidden space-y-2">
            <div class="rounded-[12px] p-4 surface-inset text-xs text-secondary leading-[1.5]">
              RuPay, Visa, Mastercard, and Amex processed through Razorpay Checkout.
            </div>
          </div>

          <div id="tabPanel-net" class="hidden grid grid-cols-2 gap-2 text-xs">
            <label class="flex items-center gap-2 min-h-11 px-3 rounded-[8px] surface-inset text-primary cursor-pointer">
              <input type="radio" name="bankChoice" checked class="accent-[var(--accent)]" /> HDFC Bank
            </label>
            <label class="flex items-center gap-2 min-h-11 px-3 rounded-[8px] surface-inset text-primary cursor-pointer">
              <input type="radio" name="bankChoice" class="accent-[var(--accent)]" /> ICICI Bank
            </label>
            <label class="flex items-center gap-2 min-h-11 px-3 rounded-[8px] surface-inset text-primary cursor-pointer">
              <input type="radio" name="bankChoice" class="accent-[var(--accent)]" /> SBI Online
            </label>
            <label class="flex items-center gap-2 min-h-11 px-3 rounded-[8px] surface-inset text-primary cursor-pointer">
              <input type="radio" name="bankChoice" class="accent-[var(--accent)]" /> Axis Bank
            </label>
          </div>

          <button type="button" id="chkPaySubmitBtn" class="w-full btn-primary h-11 px-5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
            <span id="chkSubmitLabel">Pay ₹499 via Razorpay</span>
          </button>
        </div>

        <div id="chkStepVerify" class="hidden p-6 sm:p-8 text-center space-y-4">
          <div class="w-10 h-10 rounded-full border-2 border-hairline border-t-[var(--accent)] mx-auto spin-loader"></div>
          <div>
            <p id="verifyHeadline" class="font-medium text-base text-primary">Verifying payment</p>
            <p id="verifySubline" class="font-mono-code text-xs text-secondary mt-1">Checking order signature</p>
          </div>
          <div class="rounded-[12px] surface-inset p-3.5 font-mono-code text-xs text-left space-y-1 text-secondary">
            <div>Order  : <span id="verifyOrderTag" class="text-primary">Pending</span></div>
            <div>Bucket : <span class="text-primary">r2://techie07-private-archives</span></div>
            <div>Access : <span class="text-accent">Lifetime unlock</span></div>
          </div>
        </div>

        <div id="chkStepSuccess" class="hidden p-5 sm:p-6 space-y-4">
          <div class="rounded-[12px] p-4 badge-unlocked space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-mono-code text-xs font-medium text-primary inline-flex items-center gap-1.5">
                <span class="status-dot-live w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
                <span>Payment verified</span>
              </span>
              <span class="font-mono-code text-xs text-muted">Unlocked</span>
            </div>
            <p class="text-xs text-secondary leading-[1.5]">
              Archive unlocked and saved to your browser Vault.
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

    <!-- MODAL 3: HOW DELIVERY WORKS -->
    <div id="howItWorksModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-lg w-full overflow-hidden animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <span class="text-lg font-medium text-primary">How delivery works</span>
          <button type="button" id="closeHowItWorksBtn" aria-label="Close modal" class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>
        <div class="p-5 sm:p-6 space-y-3 text-xs sm:text-sm text-secondary">
          <div class="rounded-[12px] p-4 surface-inset space-y-1">
            <div class="font-mono-code text-xs text-primary">1. Inspect files</div>
            <p class="leading-[1.5]">Check folder layout, config files, and stack tags before starting checkout.</p>
          </div>
          <div class="rounded-[12px] p-4 surface-inset space-y-1">
            <div class="font-mono-code text-xs text-primary">2. Pay in INR</div>
            <p class="leading-[1.5]">Pay via GPay, PhonePe, Paytm, cards, or netbanking. Our Worker verifies the Razorpay signature.</p>
          </div>
          <div class="rounded-[12px] p-4 surface-inset space-y-1">
            <div class="font-mono-code text-xs text-primary">3. Download anytime</div>
            <p class="leading-[1.5]">Download directly from private Cloudflare R2 and keep your receipt token for lifetime access on any device.</p>
          </div>
          <div class="pt-2">
            <button type="button" id="howItWorksDoneBtn" class="w-full btn-primary h-11 sm:h-10 px-4 text-sm cursor-pointer">
              Done
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL 4: RECEIPT RECOVERY -->
    <div id="recoveryModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-md w-full overflow-hidden animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <span class="text-lg font-medium text-primary">Recover download</span>
          <button type="button" id="closeRecoveryBtn" aria-label="Close recovery modal" class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>
        <div class="p-5 sm:p-6 space-y-4">
          <p class="text-xs sm:text-sm text-secondary leading-[1.5]">
            Switched browsers or cleared storage? Paste your Techie07 receipt token to restore lifetime access.
          </p>
          <div id="recoveryErrorMsg" class="hidden alert-error rounded-[8px] p-3 text-xs"></div>
          <div>
            <label for="recoveryTokenInput" class="block text-xs text-secondary mb-1.5">Receipt token</label>
            <input id="recoveryTokenInput" type="text" placeholder="Paste receipt token" class="field-input w-full h-11 sm:h-10 px-3 rounded-[8px] font-mono-code text-xs" />
          </div>
          <button type="button" id="recoverySubmitBtn" class="w-full btn-primary h-11 sm:h-10 px-4 text-sm cursor-pointer">
            Restore access
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 5: PAYMENT RECEIPT -->
    <div id="receiptModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div class="surface-panel rounded-[16px] max-w-md w-full overflow-hidden animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <div class="flex items-center gap-2">
            <img src="/assets/techie07-logo.png" alt="Techie07" width="20" height="20" class="w-5 h-5 object-contain" />
            <span class="text-base font-medium text-primary">Payment receipt</span>
          </div>
          <button type="button" id="closeReceiptBtn" aria-label="Close receipt" class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>
        <div class="p-5 sm:p-6 space-y-4 text-xs font-mono-code">
          <div class="rounded-[12px] p-4 surface-inset space-y-2.5">
            <div class="flex justify-between gap-2"><span class="text-muted">Seller</span><span class="text-primary">Techie07 Digital (Non-GST)</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Order</span><span id="rcptOrderId" class="text-primary">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Payment</span><span id="rcptPaymentId" class="text-primary">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Archive</span><span id="rcptFilename" class="text-primary text-right truncate">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Project</span><span id="rcptProjectTitle" class="text-primary text-right">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-muted">Paid at</span><span id="rcptDate" class="text-primary tabular-nums">-</span></div>
            <div class="pt-2.5 border-t border-hairline flex justify-between text-sm font-medium">
              <span class="text-primary">Total paid</span>
              <span id="rcptAmount" class="text-accent tabular-nums">₹0.00 INR</span>
            </div>
          </div>
          <div class="rounded-[10px] p-3 surface-inset">
            <div class="text-[11px] text-muted mb-1">Recovery token</div>
            <div id="rcptToken" class="text-[11px] text-primary break-all">-</div>
          </div>
          <button type="button" id="printReceiptBtn" class="w-full btn-primary h-11 sm:h-10 px-4 text-xs inline-flex items-center justify-center gap-2 cursor-pointer">
            ${iconSvg('printer', 'w-4 h-4')}
            <span>Print or save PDF</span>
          </button>
        </div>
      </div>
    </div>

    <!-- SLIDE-OVER VAULT DRAWER -->
    <div id="vaultDrawerBackdrop" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-xs">
      <aside id="vaultDrawerPanel" class="surface-panel fixed inset-y-3 right-3 left-3 sm:left-auto sm:w-[420px] rounded-[16px] flex flex-col overflow-hidden animate-panel">
        <div class="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="status-dot-accent w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
            <h3 class="text-base font-medium text-primary">Unlocked Vault</h3>
          </div>
          <button type="button" id="closeVaultDrawerBtn" aria-label="Close vault drawer" class="btn-secondary w-11 h-11 sm:w-9 sm:h-9 inline-flex items-center justify-center cursor-pointer">
            ${iconSvg('x', 'w-4 h-4')}
          </button>
        </div>

        <div id="vaultDrawerBody" class="flex-1 p-5 overflow-y-auto space-y-3"></div>

        <div class="px-5 py-3.5 border-t border-hairline font-mono-code text-xs text-muted flex items-center justify-between gap-2">
          <button type="button" id="vaultOpenRecoveryBtn" class="min-h-11 sm:min-h-8 text-primary hover:underline cursor-pointer">
            Recover via token
          </button>
          <span>Private R2</span>
        </div>
      </aside>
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
  let activeCarouselIdx = 0;
  let activeHeroPreviewId = 'pizza-bite';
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
    badge.textContent = String(vaultEntries.length);
    badge.className =
      vaultEntries.length > 0
        ? 'font-mono-code tabular-nums text-xs text-accent pl-1.5 border-l border-hairline'
        : 'font-mono-code tabular-nums text-xs text-muted pl-1.5 border-l border-hairline';
  };

  const getUnlockedIdSet = () => new Set(vaultEntries.map((v) => v.projectId));

  const renderHeroPreview = () => {
    const tabsWrap = document.getElementById('heroPreviewTabs');
    const titleEl = document.getElementById('heroPreviewTitle');
    const metaEl = document.getElementById('heroPreviewMeta');
    const statusEl = document.getElementById('heroPreviewStatus');
    const treeEl = document.getElementById('heroPreviewTree');
    const inspectBtn = document.getElementById('heroPreviewInspectBtn') as HTMLButtonElement | null;
    const buyBtn = document.getElementById('heroPreviewBuyBtn') as HTMLButtonElement | null;

    if (!tabsWrap || !titleEl || !metaEl || !statusEl || !treeEl || !inspectBtn || !buyBtn) return;

    const featuredCandidates = ['pizza-bite', 'saas-razorpay-kit', 'cloudflare-upi-gate']
      .map((id) => projects.find((p) => p.id === id))
      .filter((p): p is ProjectItem => Boolean(p));

    const previewPool = featuredCandidates.length > 0 ? featuredCandidates : projects.slice(0, 3);
    const activeProj = previewPool.find((p) => p.id === activeHeroPreviewId) ?? previewPool[0];
    if (!activeProj) return;
    activeHeroPreviewId = activeProj.id;

    const isUnlocked = getUnlockedIdSet().has(activeProj.id);

    const previewShortNames: Record<string, string> = {
      'pizza-bite': 'Pizza Bite • ₹1',
      'saas-razorpay-kit': 'AI SaaS • ₹499',
      'cloudflare-upi-gate': 'CF Gate • ₹199',
    };

    tabsWrap.innerHTML = previewPool
      .map((p) => {
        const selected = p.id === activeProj.id;
        const tabLabel = previewShortNames[p.id] ?? p.title.split(' ').slice(0, 2).join(' ');
        return `
          <button
            type="button"
            data-hero-tab="${escapeHtml(p.id)}"
            class="min-h-11 sm:min-h-8 px-2.5 py-1 rounded-[6px] font-mono-code tabular-nums text-[11px] whitespace-nowrap transition-opacity duration-200 cursor-pointer ${
              selected ? 'tag-chip text-primary' : 'text-muted hover:text-primary'
            }"
          >
            ${escapeHtml(tabLabel)}
          </button>
        `;
      })
      .join('');

    tabsWrap.querySelectorAll<HTMLElement>('[data-hero-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeHeroPreviewId = btn.dataset.heroTab!;
        renderHeroPreview();
      });
    });

    titleEl.textContent = activeProj.title;
    metaEl.textContent = `${activeProj.filename} • ${activeProj.version} • ${activeProj.size}`;

    statusEl.innerHTML = isUnlocked
      ? `<span class="status-dot-live w-1.5 h-1.5 rounded-full" aria-hidden="true"></span><span>Unlocked</span>`
      : `${iconSvg('lock', 'w-3 h-3')}<span>Locked</span>`;
    statusEl.className = isUnlocked
      ? 'badge-unlocked font-mono-code text-[11px] px-2.5 py-0.5 rounded-[6px] inline-flex items-center gap-1.5 shrink-0'
      : 'badge-locked font-mono-code text-[11px] px-2.5 py-0.5 rounded-[6px] inline-flex items-center gap-1.5 shrink-0';

    const previewFiles = activeProj.files.slice(0, 4);
    treeEl.innerHTML = previewFiles
      .map((f, idx) => {
        const connector = idx === previewFiles.length - 1 ? '└──' : '├──';
        const lastSlash = f.path.lastIndexOf('/');
        const dirPart = lastSlash >= 0 ? f.path.slice(0, lastSlash + 1) : '';
        const basePart = lastSlash >= 0 ? f.path.slice(lastSlash + 1) : f.path;
        const escapedDir = dirPart ? escapeHtml(dirPart).split('/').join('/<wbr>') : '';
        return `
          <div class="flex items-start justify-between gap-3 py-0.5">
            <span class="text-muted break-words min-w-0 leading-5">
              ${connector} ${escapedDir}<span class="text-primary whitespace-nowrap">${escapeHtml(basePart)}</span>
            </span>
            <span class="text-muted tabular-nums shrink-0 leading-5">${escapeHtml(f.size)}</span>
          </div>
        `;
      })
      .join('');

    inspectBtn.onclick = () => modals.openTreeInspector(activeProj.id);
    if (isUnlocked) {
      buyBtn.innerHTML = `${iconSvg('download', 'w-3.5 h-3.5')}<span>Download</span>`;
      buyBtn.onclick = () => void modals.downloadProjectOrRemint(activeProj.id);
    } else {
      buyBtn.innerHTML = `<span>Buy • <span class="tabular-nums">₹${escapeHtml(activeProj.priceInr)}</span></span>`;
      buyBtn.onclick = () => modals.openCheckoutModal(activeProj.id);
    }
  };

  const renderViews = () => {
    const track = document.getElementById('stage3DTrack');
    const dots = document.getElementById('carouselDots');
    const spotlight = document.getElementById('spotlightContainer');
    const grid = document.getElementById('projectsGrid');
    const emptyBox = document.getElementById('emptyProjectsState');
    const countLabel = document.getElementById('gridCountLabel');
    const unlockedIds = getUnlockedIdSet();

    renderHeroPreview();

    if (track && dots) {
      render3DCarouselStage(track, dots, {
        projects,
        activeIdx: activeCarouselIdx,
        unlockedIds,
        onSelectIndex: (idx) => {
          activeCarouselIdx = idx;
          renderViews();
        },
        onInspect: (pid) => modals.openTreeInspector(pid),
        onBuy: (pid) => modals.openCheckoutModal(pid),
        onDownload: (pid) => void modals.downloadProjectOrRemint(pid),
      });
    }

    if (spotlight && grid && emptyBox && countLabel) {
      const kw = searchKeyword.trim().toLowerCase();
      const filtered = projects.filter((p) => {
        const matchCat = selectedCategory === 'All Drops' || p.category === selectedCategory;
        const matchKw =
          !kw ||
          p.title.toLowerCase().includes(kw) ||
          p.tagline.toLowerCase().includes(kw) ||
          p.filename.toLowerCase().includes(kw) ||
          p.tags.some((t) => t.toLowerCase().includes(kw));
        return matchCat && matchKw;
      });

      const isUnfiltered = selectedCategory === 'All Drops' && !kw;
      const filterParts: string[] = [];
      if (selectedCategory !== 'All Drops') filterParts.push(selectedCategory);
      if (kw) filterParts.push(`"${searchKeyword.trim()}"`);

      renderProjectsGrid(spotlight, grid, emptyBox, countLabel, {
        projects: filtered,
        unlockedIds,
        spotlightEnabled: isUnfiltered,
        filterSummary: filterParts.length > 0 ? filterParts.join(' + ') : undefined,
        onInspect: (pid) => modals.openTreeInspector(pid),
        onBuy: (pid) => modals.openCheckoutModal(pid),
        onDownload: (pid) => void modals.downloadProjectOrRemint(pid),
      });
    }

    updateVaultBadge();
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

  // Code-glyph backdrop in hero
  const glyphCanvas = document.getElementById('heroGlyphCanvas') as HTMLCanvasElement | null;
  const glyphContainer = document.getElementById('heroGlyphContainer');
  if (glyphCanvas && glyphContainer) {
    initHeroGlyphStage(glyphCanvas, glyphContainer);
  }

  // Mobile menu toggle
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNavDrawer = document.getElementById('mobileNavDrawer');
  const closeMobileMenu = () => {
    mobileNavDrawer?.classList.add('hidden');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
  };

  mobileMenuBtn?.addEventListener('click', () => {
    const isHidden = mobileNavDrawer?.classList.toggle('hidden');
    mobileMenuBtn.setAttribute('aria-expanded', String(!isHidden));
  });

  document.querySelectorAll('[data-mobile-nav]').forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
  });

  document.getElementById('mobileRecoverBtn')?.addEventListener('click', () => {
    closeMobileMenu();
    modals.openRecoveryModal();
  });

  // Carousel controls
  const rotateCarousel = (step: number) => {
    const len = projects.length;
    if (len === 0) return;
    activeCarouselIdx = (activeCarouselIdx + step + len) % len;
    renderViews();
  };

  document.getElementById('carouselPrevBtn')?.addEventListener('click', () => rotateCarousel(-1));
  document.getElementById('carouselNextBtn')?.addEventListener('click', () => rotateCarousel(1));

  const stage = document.getElementById('stage3DViewport');
  let dragStartX: number | null = null;
  stage?.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartX = e.clientX;
  });
  stage?.addEventListener('pointerup', (e) => {
    if (dragStartX === null) return;
    const delta = e.clientX - dragStartX;
    if (Math.abs(delta) > 40) rotateCarousel(delta < 0 ? 1 : -1);
    dragStartX = null;
  });

  window.addEventListener('keydown', (e) => {
    const anyModalOpen = ['treeInspectorModal', 'checkoutModal', 'howItWorksModal', 'recoveryModal', 'receiptModal'].some(
      (id) => !document.getElementById(id)?.classList.contains('hidden')
    );
    const vaultOpen = !document.getElementById('vaultDrawerBackdrop')?.classList.contains('hidden');
    if (anyModalOpen || vaultOpen || document.activeElement?.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') rotateCarousel(1);
    if (e.key === 'ArrowLeft') rotateCarousel(-1);
  });

  // Category & search filters
  const resetFilters = () => {
    selectedCategory = 'All Drops';
    searchKeyword = '';
    const searchInput = document.getElementById('projectSearchInput') as HTMLInputElement | null;
    if (searchInput) searchInput.value = '';
    document.querySelectorAll<HTMLElement>('#categoryFilterBar .filter-tab').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.cat === 'All Drops');
    });
    renderViews();
  };

  document.querySelectorAll<HTMLElement>('#categoryFilterBar .filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#categoryFilterBar .filter-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedCategory = (btn.dataset.cat as ProjectCategory) || 'All Drops';
      renderViews();
    });
  });

  document.getElementById('projectSearchInput')?.addEventListener('input', (e) => {
    searchKeyword = (e.target as HTMLInputElement).value;
    renderViews();
  });

  document.getElementById('resetFiltersBtn')?.addEventListener('click', resetFilters);
  document.getElementById('brandResetLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    resetFilters();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('navVaultBtn')?.addEventListener('click', () => modals.openVaultDrawer());
  document.getElementById('howItWorksOpenBtn')?.addEventListener('click', () => modals.openHowItWorks());
  document.getElementById('navRecoverBtn')?.addEventListener('click', () => modals.openRecoveryModal());
  document.getElementById('securityRecoverBtn')?.addEventListener('click', () => modals.openRecoveryModal());

  renderViews();

  // Sync canonical catalog prices & metadata from Cloudflare Worker
  fetchServerCatalog()
    .then((serverProjects) => {
      if (Array.isArray(serverProjects) && serverProjects.length > 0) {
        projects = serverProjects;
        renderViews();
      }
    })
    .catch(() => {
      // Static fallback catalog remains active if API is offline
    });
}

bootstrapApp();
