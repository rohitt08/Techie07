import './styles/main.css';
import { CATEGORIES, FALLBACK_PROJECTS } from './data/catalog';
import { initThreeMascot } from './components/mascot3d';
import { render3DCarouselStage } from './components/carousel3d';
import { renderProjectsGrid } from './components/grid';
import { StorefrontModals } from './components/modals';
import { fetchServerCatalog } from './lib/api';
import { loadVaultEntries, upsertVaultEntry } from './lib/vaultStorage';
import type { ProjectCategory, ProjectItem, UnlockedVaultEntry } from './types/project';

function renderShell(): void {
  const root = document.getElementById('app');
  if (!root) return;

  root.innerHTML = `
    <!-- 1. TOP FLOATING NAVBAR -->
    <header class="sticky top-0 z-40 px-4 sm:px-8 pt-4 pb-2">
      <nav class="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <a href="#" id="brandResetLink" class="flex items-center gap-3 group focus:outline-none">
          <img
            src="/assets/techie07-logo.png"
            alt="Techie07 Logo"
            class="w-9 h-9 object-contain drop-shadow-[0_0_14px_rgba(200,255,0,0.35)] group-hover:scale-105 transition-transform"
          />
          <span class="font-condensed text-2xl tracking-wider text-[#F5F3EF]">
            TECHIE<span class="text-[#C8FF00]">07</span>
          </span>
        </a>

        <div class="hidden md:flex items-center gap-8 text-sm font-medium text-[#F5F3EF]/85">
          <a href="#projectsSection" class="hover:text-[#C8FF00] transition-colors">Projects</a>
          <a href="#stageSection" class="hover:text-[#C8FF00] transition-colors">3D Stage</a>
          <a href="#securitySection" class="hover:text-[#C8FF00] transition-colors">Security</a>
          <button type="button" id="navRecoverBtn" class="hover:text-[#C8FF00] transition-colors cursor-pointer">Recover</button>
        </div>

        <button
          type="button"
          id="navVaultBtn"
          class="ios-pill-glass rounded-full pl-4 pr-1.5 py-1.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#F5F3EF] cursor-pointer"
        >
          <span>Unlocked Vault</span>
          <span
            id="navVaultBadge"
            class="font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F5F3EF]/12 text-[#C8FF00]"
          >0</span>
          <span class="w-8 h-8 rounded-full bg-[#C8FF00] text-[#050606] flex items-center justify-center font-bold text-sm shadow-[0_0_16px_rgba(200,255,0,0.45)]">
            →
          </span>
        </button>
      </nav>
    </header>

    <!-- 2. ICONIC FULL-VIEWPORT HERO SECTION -->
    <main>
    <section class="relative min-h-[90vh] lg:min-h-[92vh] flex flex-col justify-between pt-4 sm:pt-6 pb-8 px-4 sm:px-8 overflow-hidden">
      <div class="hero-horizon-wrap">
        <div class="hero-backlight-halo"></div>
        <div class="horizon-dome-left"></div>
        <div class="horizon-dome-right"></div>
        <div class="horizon-dome-center"></div>
      </div>

      <div class="relative z-10 max-w-7xl mx-auto w-full text-center pt-1 sm:pt-3">
        <p class="font-mono-code text-[11px] sm:text-xs font-semibold uppercase tracking-[0.38em] text-[#F5F3EF]/90 mb-2 sm:mb-3">
          U N L O C K &nbsp; R E A D Y &nbsp; C O D E &nbsp; • &nbsp; T E C H I E 0 7
        </p>

        <h1 class="font-condensed hero-mega-title uppercase leading-none tracking-tight">
          <span class="text-[#F5F3EF]">PROJ</span><span class="text-[#C8FF00] drop-shadow-[0_0_32px_rgba(200,255,0,0.28)]">ECTS</span>
        </h1>
      </div>

      <div class="relative z-20 max-w-7xl mx-auto w-full flex-1 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 my-auto">
        <div class="lg:col-span-3 order-2 lg:order-1 flex justify-center lg:justify-start">
          <p class="max-w-[250px] text-center lg:text-left text-base sm:text-lg leading-snug font-medium text-[#F5F3EF]/90">
            Curated source <span class="text-[#C8FF00] font-semibold">projects</span>, <span class="text-[#C8FF00] font-semibold">templates</span>, and <span class="text-[#C8FF00] font-semibold">ready .zips</span> by Techie07 to ship fast.
          </p>
        </div>

        <div class="lg:col-span-6 order-1 lg:order-2 relative flex items-center justify-center -mt-10 sm:-mt-20 lg:-mt-28">
          <div id="mascotStageContainer" class="relative w-[300px] h-[320px] sm:w-[390px] sm:h-[410px] lg:w-[440px] lg:h-[450px] flex items-center justify-center">
            <canvas id="mascotCanvas" class="w-full h-full block"></canvas>

            <svg id="mascotSvgFallback" class="hidden w-full h-full drop-shadow-[0_24px_40px_rgba(0,0,0,0.85)]" viewBox="0 0 360 380" fill="none">
              <defs>
                <radialGradient id="frogSkin" cx="42%" cy="30%" r="68%">
                  <stop offset="0%" stop-color="#D9FF4D"/>
                  <stop offset="48%" stop-color="#76D615"/>
                  <stop offset="100%" stop-color="#1E4D05"/>
                </radialGradient>
                <radialGradient id="eyeDome" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#FFFFFF"/>
                  <stop offset="75%" stop-color="#E4DCD6"/>
                  <stop offset="100%" stop-color="#9A7E86"/>
                </radialGradient>
              </defs>
              <path d="M105 360 C105 255 128 215 180 215 C232 215 255 255 255 360 Z" fill="url(#frogSkin)"/>
              <ellipse cx="180" cy="175" rx="82" ry="62" fill="url(#frogSkin)"/>
              <circle cx="142" cy="118" r="34" fill="url(#frogSkin)"/>
              <circle cx="218" cy="118" r="34" fill="url(#frogSkin)"/>
              <circle cx="142" cy="118" r="26" fill="url(#eyeDome)"/>
              <circle cx="218" cy="118" r="26" fill="url(#eyeDome)"/>
              <circle cx="145" cy="116" r="14" fill="#13080C"/>
              <circle cx="215" cy="116" r="14" fill="#13080C"/>
              <circle cx="139" cy="109" r="5" fill="#FFFFFF"/>
              <circle cx="209" cy="109" r="5" fill="#FFFFFF"/>
              <path d="M136 184 Q180 202 224 184" stroke="#1E4D05" stroke-width="4" stroke-linecap="round" fill="none"/>
              <ellipse cx="170" cy="272" rx="16" ry="26" transform="rotate(-10 170 272)" fill="url(#frogSkin)" stroke="#2F6B09" stroke-width="2"/>
              <ellipse cx="190" cy="272" rx="16" ry="26" transform="rotate(10 190 272)" fill="url(#frogSkin)" stroke="#2F6B09" stroke-width="2"/>
            </svg>
          </div>
        </div>

        <div class="lg:col-span-3 order-3 flex flex-col items-center lg:items-end">
          <div class="space-y-4 w-full max-w-[250px]">
            <div class="flex items-center gap-3.5">
              <div class="flank-icon-box">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                  <polyline points="2 17 12 22 22 17"></polyline>
                  <polyline points="2 12 12 17 22 12"></polyline>
                </svg>
              </div>
              <div>
                <div class="text-sm font-bold text-[#F5F3EF]">Browse</div>
                <div class="text-xs text-[#F5F3EF]/60 leading-tight">Inspect live trees &amp; file sizes</div>
              </div>
            </div>

            <div class="flex items-center gap-3.5">
              <div class="flank-icon-box">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path>
                </svg>
              </div>
              <div>
                <div class="text-sm font-bold text-[#F5F3EF]">Pay UPI</div>
                <div class="text-xs text-[#F5F3EF]/60 leading-tight">Instant Razorpay HMAC check</div>
              </div>
            </div>

            <div class="flex items-center gap-3.5">
              <div class="flank-icon-box">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
              </div>
              <div>
                <div class="text-sm font-bold text-[#F5F3EF]">Unlock</div>
                <div class="text-xs text-[#F5F3EF]/60 leading-tight">15-min signed R2 .zip link</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="relative z-20 flex flex-wrap items-center justify-center gap-3.5 pt-4">
        <a href="#projectsSection" class="btn-neon-lime rounded-full px-7 py-3.5 text-sm inline-flex items-center gap-2.5 cursor-pointer">
          <span>Explore Projects</span>
          <span class="font-bold">→</span>
        </a>

        <button type="button" id="howItWorksOpenBtn" class="ios-pill-glass rounded-full px-7 py-3.5 text-sm font-semibold text-[#F5F3EF] cursor-pointer">
          How Unlock Works
        </button>
      </div>

      <div class="hero-bottom-vignette"></div>
    </section>

    <!-- 3. 3D INTERACTIVE COVERFLOW CAROUSEL STAGE -->
    <section id="stageSection" class="relative z-10 py-14 sm:py-20 px-4 sm:px-8 border-t border-[#F5F3EF]/[0.07]">
      <div class="max-w-7xl mx-auto">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span class="font-mono-code text-xs uppercase tracking-[0.25em] text-[#C8FF00]">
              // FEATURED TECHIE07 DROPS
            </span>
            <h2 class="font-condensed text-4xl sm:text-5xl uppercase tracking-tight text-[#F5F3EF] mt-1">
              3D ARCHIVE <span class="text-[#C8FF00]">STAGE</span>
            </h2>
          </div>
          <p class="text-xs sm:text-sm text-[#F5F3EF]/60 max-w-sm">
            Drag, use arrow keys, or click side cards to focus. Inspect any <code>.zip</code> directory tree before unlocking.
          </p>
        </div>

        <div id="stage3DViewport" class="stage-3d-viewport relative w-full overflow-visible">
          <div id="stage3DTrack" class="stage-3d-track"></div>
        </div>

        <div class="mt-4 flex items-center justify-center gap-4">
          <button type="button" id="carouselPrevBtn" aria-label="Previous Project" class="ios-pill-glass w-10 h-10 rounded-full flex items-center justify-center text-[#F5F3EF] cursor-pointer">←</button>
          <div id="carouselDots" class="ios-glass rounded-full px-3.5 py-2 flex items-center gap-2"></div>
          <button type="button" id="carouselNextBtn" aria-label="Next Project" class="ios-pill-glass w-10 h-10 rounded-full flex items-center justify-center text-[#F5F3EF] cursor-pointer">→</button>
        </div>
      </div>
    </section>

    <!-- 4. FILTERABLE PAY-TO-UNLOCK PROJECT GRID -->
    <section id="projectsSection" class="relative z-10 py-12 sm:py-16 px-4 sm:px-8">
      <div class="max-w-7xl mx-auto">
        <div class="ios-glass rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-9">
          <div id="categoryFilterBar" class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            ${CATEGORIES.map(
              (cat, i) => `
              <button
                type="button"
                data-cat="${cat}"
                class="filter-chip ${i === 0 ? 'active' : ''} px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                ${cat}
              </button>`
            ).join('')}
          </div>

          <div class="relative w-full lg:w-80 shrink-0">
            <svg class="w-4 h-4 text-[#F5F3EF]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              id="projectSearchInput"
              type="text"
              placeholder="Search projects, stacks, .zip..."
              class="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#050606]/75 border border-[#F5F3EF]/14 text-xs sm:text-sm text-[#F5F3EF] placeholder:text-[#F5F3EF]/40 focus:outline-none focus:border-[#C8FF00] transition"
            />
          </div>
        </div>

        <div class="flex items-center justify-between mb-6 px-1">
          <div class="flex items-center gap-2 font-mono-code text-xs text-[#F5F3EF]/75">
            <span class="w-2 h-2 rounded-full bg-[#C8FF00]"></span>
            <span id="gridCountLabel">SHOWING 06 VERIFIED .ZIP DROPS</span>
          </div>
          <span class="hidden sm:inline font-mono-code text-[11px] text-[#F5F3EF]/45">
            INR (₹) • INSTANT UPI / CARD UNLOCK
          </span>
        </div>

        <div id="projectsGrid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>

        <div id="emptyProjectsState" class="hidden ios-glass rounded-3xl p-12 text-center my-6">
          <p class="font-condensed text-2xl uppercase text-[#F5F3EF]">No matching .zip drops found</p>
          <p class="text-xs text-[#F5F3EF]/60 mt-1">Reset your filters to view all available Techie07 creator builds.</p>
          <button type="button" id="resetFiltersBtn" class="mt-4 btn-neon-lime px-6 py-2.5 rounded-full text-xs cursor-pointer">
            Reset Filters
          </button>
        </div>
      </div>
    </section>

    <!-- 5. ZERO-LEAK SECURITY ARCHITECTURE STRIP -->
    <section id="securitySection" class="relative z-10 py-14 px-4 sm:px-8 border-t border-[#F5F3EF]/[0.07]">
      <div class="max-w-7xl mx-auto ios-glass rounded-3xl p-6 sm:p-10">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          <div>
            <span class="font-mono-code text-xs text-[#C8FF00] uppercase tracking-widest">// ZERO-LEAK ARCHITECTURE</span>
            <h3 class="font-condensed text-3xl sm:text-4xl uppercase text-[#F5F3EF] mt-1">
              LOCKED UNTIL <span class="text-[#C8FF00]">VERIFIED</span>
            </h3>
            <p class="text-xs sm:text-sm text-[#F5F3EF]/65 mt-2 leading-relaxed">
              Every <code>.zip</code> resides inside a private Cloudflare R2 bucket. Pre-signed download URLs are minted only after server-side Razorpay HMAC-SHA256 verification.
            </p>
            <button type="button" id="securityRecoverBtn" class="mt-4 ios-pill-glass px-4 py-2 rounded-full font-mono-code text-[11px] text-[#C8FF00] cursor-pointer">
              Recover Order with Receipt Token →
            </button>
          </div>

          <div class="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="rounded-2xl p-4 bg-[#050606]/70 border border-[#F5F3EF]/10">
              <div class="font-mono-code text-xs font-bold text-[#C8FF00] mb-1">01. PRIVATE R2</div>
              <p class="text-xs text-[#F5F3EF]/70 leading-relaxed">Zero public URLs or static Drive links that can be scraped or leaked.</p>
            </div>
            <div class="rounded-2xl p-4 bg-[#050606]/70 border border-[#F5F3EF]/10">
              <div class="font-mono-code text-xs font-bold text-[#C8FF00] mb-1">02. HMAC-SHA256</div>
              <p class="text-xs text-[#F5F3EF]/70 leading-relaxed">Constant-time WebCrypto digest verification blocks client callback tampering.</p>
            </div>
            <div class="rounded-2xl p-4 bg-[#050606]/70 border border-[#F5F3EF]/10">
              <div class="font-mono-code text-xs font-bold text-[#C8FF00] mb-1">03. 15-MIN TTL</div>
              <p class="text-xs text-[#F5F3EF]/70 leading-relaxed">Signed R2 URLs expire in 900s; re-mint up to 5 times via receipt token.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
    </main>

    <footer class="relative z-10 border-t border-[#F5F3EF]/[0.07] py-8 px-4 sm:px-8">
      <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F5F3EF]/50">
        <div class="flex items-center gap-2.5">
          <img src="/assets/techie07-logo.png" alt="Techie07" class="w-5 h-5 object-contain" />
          <span class="font-condensed text-lg text-[#F5F3EF]">TECHIE<span class="text-[#C8FF00]">07</span></span>
          <span>•</span>
          <span>Creator Source Code Vault • Built for India UPI &amp; Cards</span>
        </div>
        <div class="font-mono-code text-[11px] text-[#C8FF00]/80">
          CLOUDFLARE R2 PRIVATE BUCKET • HMAC-SHA256 VERIFIED
        </div>
      </div>
    </footer>

    <!-- MODAL 1: LOCKED FILE TREE INSPECTOR -->
    <div id="treeInspectorModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div class="ios-glass-modal rounded-3xl max-w-2xl w-full overflow-hidden animate-modal">
        <div class="px-6 py-4 border-b border-[#F5F3EF]/12 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="font-mono-code text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#C8FF00]/15 border border-[#C8FF00]/35 text-[#C8FF00] shrink-0">
              FILE TREE INSPECTOR
            </span>
            <h3 id="inspModalTitle" class="font-condensed text-xl uppercase tracking-wide text-[#F5F3EF] truncate">Project Title</h3>
          </div>
          <button type="button" id="closeInspectorBtn" class="ios-pill-glass w-8 h-8 rounded-full flex items-center justify-center text-[#F5F3EF] shrink-0 cursor-pointer">✕</button>
        </div>

        <div class="p-6 max-h-[75vh] overflow-y-auto space-y-5">
          <div class="rounded-2xl p-3.5 bg-[#050606]/75 border border-[#F5F3EF]/12 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 text-xs text-[#F5F3EF]/85">
              <span class="text-[#C8FF00] font-bold">🔒</span>
              <span>Payload locked prior to payment. Inspect complete manifest &amp; file sizes below.</span>
            </div>
            <span id="inspModalSize" class="font-mono-code text-xs text-[#C8FF00] shrink-0">24.6 MB</span>
          </div>

          <div id="inspModalTags" class="flex flex-wrap gap-2"></div>

          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="font-mono-code text-[11px] uppercase tracking-wider text-[#F5F3EF]/55">INTERNAL ARCHIVE STRUCTURE</span>
              <span id="inspModalFilename" class="font-mono-code text-xs text-[#C8FF00]">project.zip</span>
            </div>
            <div id="inspModalTreeList" class="rounded-2xl bg-[#050606]/90 border border-[#F5F3EF]/12 p-4 font-mono-code text-xs space-y-2 overflow-x-auto"></div>
          </div>
        </div>

        <div class="px-6 py-4 border-t border-[#F5F3EF]/12 bg-[#050606]/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div class="flex items-baseline gap-2">
            <span id="inspModalPrice" class="font-mono-code text-2xl font-bold text-[#F5F3EF]">₹299</span>
            <span class="font-mono-code text-[11px] text-[#F5F3EF]/50">INR • INSTANT .ZIP UNLOCK</span>
          </div>
          <button type="button" id="inspModalCtaBtn" class="w-full sm:w-auto btn-neon-lime px-6 py-2.5 rounded-full text-xs sm:text-sm cursor-pointer">
            Buy &amp; Unlock
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 2: RAZORPAY INDIA CHECKOUT & REAL WORKER VERIFICATION -->
    <div id="checkoutModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div class="ios-glass-modal rounded-3xl max-w-md w-full overflow-hidden animate-modal">
        <div class="px-6 py-4 border-b border-[#F5F3EF]/12 flex items-start justify-between gap-3 bg-[#F5F3EF]/[0.03]">
          <div>
            <div class="flex items-center gap-2">
              <img src="/assets/techie07-logo.png" alt="Techie07" class="w-4 h-4 object-contain" />
              <span class="font-mono-code text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#C8FF00]/15 text-[#C8FF00] border border-[#C8FF00]/30">
                TECHIE07 • RAZORPAY CHECKOUT
              </span>
            </div>
            <h3 id="chkProjectTitle" class="font-bold text-base text-[#F5F3EF] mt-1.5">Project Name</h3>
            <p id="chkFileInfo" class="font-mono-code text-[11px] text-[#F5F3EF]/55 mt-0.5">archive.zip • 18.2 MB</p>
          </div>
          <div class="text-right shrink-0">
            <button type="button" id="closeCheckoutBtn" class="ios-pill-glass w-8 h-8 rounded-full inline-flex items-center justify-center text-[#F5F3EF] cursor-pointer">✕</button>
            <div id="chkAmountHeader" class="font-mono-code text-xl font-bold text-[#C8FF00] mt-1">₹299</div>
          </div>
        </div>

        <div id="chkStepPay" class="p-6 space-y-4">
          <div id="chkErrorBanner" class="hidden rounded-2xl p-3 bg-red-500/15 border border-red-400/40 text-xs text-red-200"></div>

          <div class="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#050606]/75 border border-[#F5F3EF]/12">
            <button type="button" id="tabBtn-upi" class="py-2 rounded-xl text-xs font-bold bg-[#C8FF00] text-[#050606] transition cursor-pointer">UPI / QR</button>
            <button type="button" id="tabBtn-card" class="py-2 rounded-xl text-xs font-semibold text-[#F5F3EF]/65 hover:text-[#F5F3EF] transition cursor-pointer">Cards</button>
            <button type="button" id="tabBtn-net" class="py-2 rounded-xl text-xs font-semibold text-[#F5F3EF]/65 hover:text-[#F5F3EF] transition cursor-pointer">Netbanking</button>
          </div>

          <div id="tabPanel-upi" class="space-y-3">
            <div class="rounded-2xl p-4 bg-[#050606]/80 border border-[#F5F3EF]/12 flex items-center gap-4">
              <div class="p-2 rounded-xl bg-[#F5F3EF] shrink-0">
                <svg class="w-18 h-18 text-[#050606]" viewBox="0 0 100 100" fill="currentColor">
                  <rect x="6" y="6" width="26" height="26" rx="3" fill="none" stroke="currentColor" stroke-width="5"/>
                  <rect x="13" y="13" width="12" height="12" rx="1"/>
                  <rect x="68" y="6" width="26" height="26" rx="3" fill="none" stroke="currentColor" stroke-width="5"/>
                  <rect x="75" y="13" width="12" height="12" rx="1"/>
                  <rect x="6" y="68" width="26" height="26" rx="3" fill="none" stroke="currentColor" stroke-width="5"/>
                  <rect x="13" y="75" width="12" height="12" rx="1"/>
                  <rect x="41" y="41" width="18" height="18" rx="4" fill="#050606"/>
                  <circle cx="50" cy="50" r="4.5" fill="#C8FF00"/>
                  <rect x="42" y="8" width="6" height="12"/>
                  <rect x="8" y="42" width="12" height="6"/>
                  <rect x="66" y="42" width="12" height="6"/>
                  <rect x="42" y="66" width="8" height="14"/>
                  <rect x="72" y="72" width="14" height="14"/>
                </svg>
              </div>
              <div class="space-y-1">
                <div class="flex flex-wrap gap-1.5">
                  <span class="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#F5F3EF]/10 text-[#F5F3EF]">GPay</span>
                  <span class="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#F5F3EF]/10 text-[#F5F3EF]">PhonePe</span>
                  <span class="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#F5F3EF]/10 text-[#F5F3EF]">Paytm</span>
                </div>
                <p class="text-xs font-semibold text-[#F5F3EF]">Instant UPI / Razorpay Order</p>
                <p class="text-[11px] text-[#F5F3EF]/55">Price verified server-side in INR.</p>
              </div>
            </div>
            <div>
              <label class="block font-mono-code text-[11px] text-[#F5F3EF]/60 mb-1">BUYER EMAIL (FOR RECEIPT REFERENCE)</label>
              <input id="chkBuyerEmail" type="email" placeholder="dev@techie07.in" class="w-full px-3.5 py-2.5 rounded-xl bg-[#050606]/85 border border-[#F5F3EF]/15 font-mono-code text-xs text-[#F5F3EF] focus:outline-none focus:border-[#C8FF00]" />
            </div>
          </div>

          <div id="tabPanel-card" class="hidden space-y-3">
            <div>
              <label class="block font-mono-code text-[11px] text-[#F5F3EF]/60 mb-1">CARD NETWORK</label>
              <div class="px-3.5 py-2.5 rounded-xl bg-[#050606]/85 border border-[#F5F3EF]/15 font-mono-code text-xs text-[#F5F3EF]/80">
                RuPay • Visa • Mastercard • Amex (Processed via Razorpay)
              </div>
            </div>
          </div>

          <div id="tabPanel-net" class="hidden grid grid-cols-2 gap-2 text-xs">
            <label class="flex items-center gap-2 p-3 rounded-xl bg-[#050606]/80 border border-[#C8FF00]/50 text-[#F5F3EF] cursor-pointer">
              <input type="radio" name="bankChoice" checked class="accent-[#C8FF00]" /> HDFC Bank
            </label>
            <label class="flex items-center gap-2 p-3 rounded-xl bg-[#050606]/80 border border-[#F5F3EF]/12 text-[#F5F3EF] cursor-pointer">
              <input type="radio" name="bankChoice" class="accent-[#C8FF00]" /> ICICI Bank
            </label>
            <label class="flex items-center gap-2 p-3 rounded-xl bg-[#050606]/80 border border-[#F5F3EF]/12 text-[#F5F3EF] cursor-pointer">
              <input type="radio" name="bankChoice" class="accent-[#C8FF00]" /> SBI Online
            </label>
            <label class="flex items-center gap-2 p-3 rounded-xl bg-[#050606]/80 border border-[#F5F3EF]/12 text-[#F5F3EF] cursor-pointer">
              <input type="radio" name="bankChoice" class="accent-[#C8FF00]" /> Axis Bank
            </label>
          </div>

          <button type="button" id="chkPaySubmitBtn" class="w-full btn-neon-lime py-3.5 px-5 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer">
            <span id="chkSubmitLabel">Pay ₹299 &amp; Unlock .ZIP →</span>
          </button>
        </div>

        <div id="chkStepVerify" class="hidden p-8 text-center space-y-4">
          <div class="w-14 h-14 rounded-full border-2 border-[#C8FF00]/25 border-t-[#C8FF00] mx-auto spin-loader"></div>
          <div>
            <p id="verifyHeadline" class="font-bold text-base text-[#F5F3EF]">Verifying HMAC-SHA256 Signature...</p>
            <p id="verifySubline" class="font-mono-code text-xs text-[#C8FF00] mt-1">Validating Razorpay payment_id &amp; order_id</p>
          </div>
          <div class="rounded-2xl bg-[#050606]/85 border border-[#F5F3EF]/12 p-3.5 font-mono-code text-[11px] text-left space-y-1 text-[#F5F3EF]/70">
            <div>ORDER_ID : <span id="verifyOrderTag" class="text-[#F5F3EF]">order_T07...</span></div>
            <div>BUCKET   : <span class="text-[#F5F3EF]">r2://techie07-private-archives</span></div>
            <div>TTL      : <span class="text-[#C8FF00]">900 SECONDS (15:00)</span></div>
          </div>
        </div>

        <div id="chkStepSuccess" class="hidden p-6 space-y-4">
          <div class="rounded-2xl p-4 bg-[#C8FF00]/12 border border-[#C8FF00]/40 space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="font-mono-code text-xs font-bold text-[#C8FF00]">● HMAC-SHA256 VERIFIED</span>
              <span class="font-mono-code text-[11px] text-[#F5F3EF]/75">UNLOCKED</span>
            </div>
            <p class="text-xs text-[#F5F3EF]/85 leading-relaxed">
              Your signed download URL is active and saved in your <strong>Unlocked Vault</strong>.
            </p>
          </div>

          <div class="rounded-2xl bg-[#050606]/85 border border-[#F5F3EF]/12 p-3.5 space-y-2">
            <div class="flex items-center justify-between font-mono-code text-xs">
              <span class="text-[#F5F3EF]/60">SIGNED URL EXPIRES IN:</span>
              <span id="signedCountdownText" class="font-bold text-[#C8FF00] bg-[#C8FF00]/15 px-2.5 py-0.5 rounded-full">15:00</span>
            </div>
            <div id="signedUrlDisplay" class="font-mono-code text-[11px] text-[#F5F3EF]/80 truncate bg-[#F5F3EF]/[0.04] px-3 py-2 rounded-xl border border-[#F5F3EF]/10"></div>
            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="font-mono-code text-[10px] text-[#F5F3EF]/55 truncate">
                RECOVERY TOKEN: <strong id="chkReceiptTokenText" class="text-[#F5F3EF]">t07_rcpt_...</strong>
              </span>
              <button type="button" id="copyReceiptTokenBtn" class="ios-pill-glass px-2.5 py-1 rounded-full font-mono-code text-[10px] text-[#C8FF00] shrink-0 cursor-pointer">
                Copy
              </button>
            </div>
          </div>

          <button type="button" id="downloadRealZipBtn" class="w-full btn-neon-lime py-3.5 px-5 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer">
            <span id="downloadRealZipLabel">Download .ZIP Archive ↓</span>
          </button>

          <div class="flex items-center justify-between gap-2">
            <button type="button" id="chkViewReceiptBtn" class="ios-pill-glass px-4 py-2 rounded-full font-mono-code text-[11px] text-[#F5F3EF] cursor-pointer">
              View Payment Receipt
            </button>
            <button type="button" id="chkContinueBrowsingBtn" class="py-1.5 font-mono-code text-[11px] text-[#F5F3EF]/55 hover:text-[#F5F3EF] cursor-pointer">
              CONTINUE BROWSING →
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL 3: HOW UNLOCK WORKS -->
    <div id="howItWorksModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div class="ios-glass-modal rounded-3xl max-w-lg w-full overflow-hidden animate-modal">
        <div class="px-6 py-4 border-b border-[#F5F3EF]/12 flex items-center justify-between">
          <span class="font-condensed text-2xl uppercase text-[#F5F3EF]">HOW PAY-TO-UNLOCK <span class="text-[#C8FF00]">WORKS</span></span>
          <button type="button" id="closeHowItWorksBtn" class="ios-pill-glass w-8 h-8 rounded-full flex items-center justify-center text-[#F5F3EF] cursor-pointer">✕</button>
        </div>
        <div class="p-6 space-y-4 text-xs sm:text-sm text-[#F5F3EF]/80">
          <div class="rounded-2xl p-4 bg-[#050606]/75 border border-[#F5F3EF]/10">
            <div class="font-mono-code text-xs font-bold text-[#C8FF00] mb-1">STEP 1 — INSPECT TREE FREE</div>
            <p>Verify the exact folder layout, <code>package.json</code> dependencies, and <code>.env.example</code> keys before paying.</p>
          </div>
          <div class="rounded-2xl p-4 bg-[#050606]/75 border border-[#F5F3EF]/10">
            <div class="font-mono-code text-xs font-bold text-[#C8FF00] mb-1">STEP 2 — INSTANT UPI / CARD CHECKOUT</div>
            <p>Pay in INR via GPay, PhonePe, Paytm, or Cards. Our Cloudflare Worker validates the Razorpay HMAC-SHA256 signature.</p>
          </div>
          <div class="rounded-2xl p-4 bg-[#050606]/75 border border-[#F5F3EF]/10">
            <div class="font-mono-code text-xs font-bold text-[#C8FF00] mb-1">STEP 3 — 15-MIN SIGNED .ZIP + RECOVERY TOKEN</div>
            <p>Download immediately via private R2 signed URL and save your <code>receipt_token</code> to re-mint links on any device (max 5 downloads).</p>
          </div>
          <button type="button" id="howItWorksDoneBtn" class="w-full btn-neon-lime py-3 rounded-full text-xs sm:text-sm cursor-pointer">
            Got It — Browse Projects →
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 4: CROSS-DEVICE RECEIPT TOKEN RECOVERY -->
    <div id="recoveryModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div class="ios-glass-modal rounded-3xl max-w-md w-full overflow-hidden animate-modal">
        <div class="px-6 py-4 border-b border-[#F5F3EF]/12 flex items-center justify-between">
          <span class="font-condensed text-2xl uppercase text-[#F5F3EF]">RECOVER <span class="text-[#C8FF00]">DOWNLOAD</span></span>
          <button type="button" id="closeRecoveryBtn" class="ios-pill-glass w-8 h-8 rounded-full flex items-center justify-center text-[#F5F3EF] cursor-pointer">✕</button>
        </div>
        <div class="p-6 space-y-4">
          <p class="text-xs text-[#F5F3EF]/75 leading-relaxed">
            Switched devices or cleared browser storage? Paste your Techie07 <code>receipt_token</code> to mint a fresh 15-minute signed R2 URL.
          </p>
          <div id="recoveryErrorMsg" class="hidden rounded-xl p-3 bg-red-500/15 border border-red-400/40 text-xs text-red-200"></div>
          <div>
            <label class="block font-mono-code text-[11px] text-[#F5F3EF]/60 mb-1.5">RECEIPT TOKEN</label>
            <input id="recoveryTokenInput" type="text" placeholder="t07_rcpt_..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#050606]/85 border border-[#F5F3EF]/15 font-mono-code text-xs text-[#F5F3EF] focus:outline-none focus:border-[#C8FF00]" />
          </div>
          <button type="button" id="recoverySubmitBtn" class="w-full btn-neon-lime py-3 rounded-full text-xs sm:text-sm cursor-pointer">
            Verify Token &amp; Mint 15-Min Link →
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 5: PRINTABLE NON-GST PAYMENT RECEIPT -->
    <div id="receiptModal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div class="ios-glass-modal rounded-3xl max-w-md w-full overflow-hidden animate-modal">
        <div class="px-6 py-4 border-b border-[#F5F3EF]/12 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <img src="/assets/techie07-logo.png" alt="Techie07" class="w-5 h-5 object-contain" />
            <span class="font-condensed text-xl uppercase text-[#F5F3EF]">TECHIE<span class="text-[#C8FF00]">07</span> RECEIPT</span>
          </div>
          <button type="button" id="closeReceiptBtn" class="ios-pill-glass w-8 h-8 rounded-full flex items-center justify-center text-[#F5F3EF] cursor-pointer">✕</button>
        </div>
        <div class="p-6 space-y-4 text-xs font-mono-code">
          <div class="rounded-2xl p-4 bg-[#050606]/85 border border-[#F5F3EF]/12 space-y-2.5">
            <div class="flex justify-between"><span class="text-[#F5F3EF]/55">SELLER</span><span class="text-[#F5F3EF]">Techie07 Digital (Non-GST)</span></div>
            <div class="flex justify-between"><span class="text-[#F5F3EF]/55">ORDER ID</span><span id="rcptOrderId" class="text-[#F5F3EF]">-</span></div>
            <div class="flex justify-between"><span class="text-[#F5F3EF]/55">PAYMENT ID</span><span id="rcptPaymentId" class="text-[#F5F3EF]">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-[#F5F3EF]/55">ARCHIVE</span><span id="rcptFilename" class="text-[#C8FF00] text-right truncate">-</span></div>
            <div class="flex justify-between gap-2"><span class="text-[#F5F3EF]/55">PROJECT</span><span id="rcptProjectTitle" class="text-[#F5F3EF] text-right">-</span></div>
            <div class="flex justify-between"><span class="text-[#F5F3EF]/55">PAID AT</span><span id="rcptDate" class="text-[#F5F3EF]">-</span></div>
            <div class="pt-2 border-t border-[#F5F3EF]/12 flex justify-between text-sm font-bold">
              <span class="text-[#F5F3EF]">TOTAL PAID</span>
              <span id="rcptAmount" class="text-[#C8FF00]">₹0.00 INR</span>
            </div>
          </div>
          <div class="rounded-xl p-3 bg-[#C8FF00]/10 border border-[#C8FF00]/30">
            <div class="text-[10px] text-[#C8FF00] mb-1">CROSS-DEVICE RECOVERY TOKEN</div>
            <div id="rcptToken" class="text-[11px] text-[#F5F3EF] break-all">-</div>
          </div>
          <button type="button" id="printReceiptBtn" class="w-full btn-neon-lime py-3 rounded-full text-xs cursor-pointer">
            Print / Save PDF Receipt
          </button>
        </div>
      </div>
    </div>

    <!-- SLIDE-OVER UNLOCKED VAULT DRAWER -->
    <div id="vaultDrawerBackdrop" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-xs">
      <aside id="vaultDrawerPanel" class="ios-glass-modal fixed top-3 right-3 bottom-3 w-[calc(100vw-24px)] max-w-md rounded-3xl flex flex-col overflow-hidden animate-modal">
        <div class="px-6 py-4 border-b border-[#F5F3EF]/12 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full bg-[#C8FF00]"></span>
            <h3 class="font-condensed text-2xl uppercase tracking-wide text-[#F5F3EF]">UNLOCKED VAULT</h3>
          </div>
          <button type="button" id="closeVaultDrawerBtn" class="ios-pill-glass w-8 h-8 rounded-full flex items-center justify-center text-[#F5F3EF] cursor-pointer">✕</button>
        </div>

        <div id="vaultDrawerBody" class="flex-1 p-5 overflow-y-auto space-y-3"></div>

        <div class="px-6 py-3.5 border-t border-[#F5F3EF]/12 font-mono-code text-[11px] text-[#F5F3EF]/55 flex items-center justify-between gap-2">
          <button type="button" id="vaultOpenRecoveryBtn" class="text-[#C8FF00] hover:underline cursor-pointer">
            + Recover via Token
          </button>
          <span>PRIVATE R2 VAULT</span>
        </div>
      </aside>
    </div>

    <!-- TOAST -->
    <div id="techieToast" class="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 hidden ios-glass rounded-full px-5 py-2.5 flex items-center gap-2.5 shadow-2xl animate-modal">
      <span class="w-2 h-2 rounded-full bg-[#C8FF00]"></span>
      <span id="techieToastMsg" class="font-mono-code text-xs text-[#F5F3EF]">Archive ready</span>
    </div>
  `;
}

function bootstrapApp(): void {
  renderShell();

  let projects: ProjectItem[] = [...FALLBACK_PROJECTS];
  let vaultEntries: UnlockedVaultEntry[] = loadVaultEntries();
  let activeCarouselIdx = 0;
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
    if (vaultEntries.length > 0) {
      badge.className = 'font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#C8FF00] text-[#050606]';
    }
  };

  const getUnlockedIdSet = () => new Set(vaultEntries.map((v) => v.projectId));

  const renderViews = () => {
    const track = document.getElementById('stage3DTrack');
    const dots = document.getElementById('carouselDots');
    const grid = document.getElementById('projectsGrid');
    const emptyBox = document.getElementById('emptyProjectsState');
    const countLabel = document.getElementById('gridCountLabel');
    const unlockedIds = getUnlockedIdSet();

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

    if (grid && emptyBox && countLabel) {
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

      renderProjectsGrid(grid, emptyBox, countLabel, {
        projects: filtered,
        unlockedIds,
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

  // Mascot initialization
  const mascotCanvas = document.getElementById('mascotCanvas') as HTMLCanvasElement | null;
  const mascotFallback = document.getElementById('mascotSvgFallback') as SVGSVGElement | null;
  const mascotContainer = document.getElementById('mascotStageContainer');
  if (mascotCanvas && mascotFallback && mascotContainer) {
    initThreeMascot(mascotCanvas, mascotFallback, mascotContainer);
  }

  // Carousel controls
  const rotateCarousel = (step: number) => {
    const len = projects.length;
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
    document.querySelectorAll<HTMLElement>('#categoryFilterBar .filter-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.cat === 'All Drops');
    });
    renderViews();
  };

  document.querySelectorAll<HTMLElement>('#categoryFilterBar .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#categoryFilterBar .filter-chip').forEach((b) => b.classList.remove('active'));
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
