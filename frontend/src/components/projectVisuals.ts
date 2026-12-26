import type { ProjectItem } from '../types/project';

/**
 * Maps each guide ID to its matching local brand logo in /assets/logos/.
 */
const PROJECT_LOGOS: Record<string, { src: string; alt: string; bg: string; accent: string; border: string }> = {
  // Paid Resources
  'gym-automation-kit': {
    src: '/assets/logos/gym-automation-kit.svg',
    alt: 'Gym Automation Complete Kit logo',
    bg: '#FDF1F4',
    accent: '#C92F58',
    border: 'rgba(234,75,113,0.32)',
  },
  'ai-reel-studio-blueprint': {
    src: '/assets/logos/ebook-blueprint.svg',
    alt: 'AI Reel Studio Blueprint Ebook logo',
    bg: '#F0F9FF',
    accent: '#0284C7',
    border: 'rgba(2,132,199,0.28)',
  },

  // Claude
  'claude-html5-game-crazygames': {
    src: '/assets/logos/gamepad.svg',
    alt: 'HTML5 Game logo',
    bg: '#F2EEFF',
    accent: '#6842FF',
    border: 'rgba(104,66,255,0.28)',
  },
  'claude-video-editor-repos': {
    src: '/assets/logos/claude-editor.svg',
    alt: 'Claude Video Editor logo',
    bg: '#FBF3EE',
    accent: '#B4532A',
    border: 'rgba(217,119,87,0.32)',
  },
  'nine-free-github-replacements': {
    src: '/assets/logos/github-stack.svg',
    alt: 'Open-Source Repo Stack logo',
    bg: '#F1F5F9',
    accent: '#0F172A',
    border: 'rgba(15,23,42,0.22)',
  },
  'clipip-official-links': {
    src: '/assets/logos/clipip.svg',
    alt: 'Clipip app logo',
    bg: '#F0F9FF',
    accent: '#0284C7',
    border: 'rgba(14,165,233,0.32)',
  },
  'claude-reel-studio-setup': {
    src: '/assets/logos/claude.svg',
    alt: 'Claude logo',
    bg: '#FBF3EE',
    accent: '#B4532A',
    border: 'rgba(217,119,87,0.28)',
  },
  'hyperframes-setup-guide': {
    src: '/assets/logos/hyperframes.svg',
    alt: 'HyperFrames logo',
    bg: '#EFF6FF',
    accent: '#2563EB',
    border: 'rgba(37,99,235,0.28)',
  },

  // GitHub & Open Source
  'freefall-skydive-setup': {
    src: '/assets/logos/freefall.svg',
    alt: 'Freefall Desktop Control icon',
    bg: '#F0FDFA',
    accent: '#0D9488',
    border: 'rgba(13,148,136,0.28)',
  },
  'gta6-clips-kitty-setup': {
    src: '/assets/logos/clipskitty.svg',
    alt: 'Clips Kitty icon',
    bg: '#FFF7ED',
    accent: '#EA580C',
    border: 'rgba(234,88,12,0.28)',
  },
  'site-forensic-audit-skill': {
    src: '/assets/logos/forensic.svg',
    alt: 'Site Forensic Audit icon',
    bg: '#EEF2FF',
    accent: '#4F46E5',
    border: 'rgba(79,70,229,0.28)',
  },
  'unslop-skill-setup': {
    src: '/assets/logos/unslop.svg',
    alt: 'Unslop UI icon',
    bg: '#FDF2F8',
    accent: '#DB2777',
    border: 'rgba(219,39,119,0.28)',
  },
  'nemotron-3-ultra-opencode': {
    src: '/assets/logos/nvidia.svg',
    alt: 'NVIDIA logo',
    bg: '#F1F7EC',
    accent: '#3F6A00',
    border: 'rgba(118,185,0,0.32)',
  },
  'openultron-setup-guide': {
    src: '/assets/logos/ollama.svg',
    alt: 'Ollama logo',
    bg: '#F2F4F3',
    accent: '#181717',
    border: 'rgba(24,23,23,0.18)',
  },
  'wacrm-setup-guide': {
    src: '/assets/logos/whatsapp.svg',
    alt: 'WhatsApp logo',
    bg: '#EEF9F2',
    accent: '#15803D',
    border: 'rgba(37,211,102,0.32)',
  },

  // Tools
  'chatgpt-past-paper-analyzer': {
    src: '/assets/logos/exampaper.svg',
    alt: 'Past-Paper Analyzer icon',
    bg: '#ECFDF5',
    accent: '#059669',
    border: 'rgba(5,150,105,0.28)',
  },
  'meta-muse-ai-setup': {
    src: '/assets/logos/meta.svg',
    alt: 'Meta logo',
    bg: '#EEF4FF',
    accent: '#0866FF',
    border: 'rgba(8,102,255,0.28)',
  },
  'n8n-gym-manager-automation': {
    src: '/assets/logos/n8n.svg',
    alt: 'n8n logo',
    bg: '#FDF1F4',
    accent: '#C92F58',
    border: 'rgba(234,75,113,0.32)',
  },
  'chatgpt-metricool-setup': {
    src: '/assets/logos/openai.svg',
    alt: 'ChatGPT / OpenAI logo',
    bg: '#F3F4F6',
    accent: '#111111',
    border: 'rgba(17,17,17,0.18)',
  },
  'cloudflare-3-free-rules': {
    src: '/assets/logos/cloudflare.svg',
    alt: 'Cloudflare logo',
    bg: '#FDF4EC',
    accent: '#C2590A',
    border: 'rgba(243,128,32,0.32)',
  },
  'free-ai-website-builder': {
    src: '/assets/logos/html5.svg',
    alt: 'HTML5 logo',
    bg: '#FDF2EE',
    accent: '#B93B1A',
    border: 'rgba(227,79,38,0.28)',
  },
  'gemini-argon-guide': {
    src: '/assets/logos/googlegemini.svg',
    alt: 'Google Gemini logo',
    bg: '#EEF4FD',
    accent: '#1D4ED8',
    border: 'rgba(66,133,244,0.28)',
  },
  'google-ai-plus-student-trial': {
    src: '/assets/logos/google-student.svg',
    alt: 'Google Student AI icon',
    bg: '#EFF6FF',
    accent: '#1A73E8',
    border: 'rgba(26,115,232,0.28)',
  },
  'smart-qr-restaurant-system': {
    src: '/assets/logos/qrcode.svg',
    alt: 'QR code icon',
    bg: '#EEF5F0',
    accent: '#08482D',
    border: 'rgba(8,72,45,0.24)',
  },

  // Editing
  'reel-editing-packages': {
    src: '/assets/logos/instagram.svg',
    alt: 'Instagram Reels logo',
    bg: '#FCF1F5',
    accent: '#BE185D',
    border: 'rgba(228,64,95,0.28)',
  },
};

const FALLBACK_LOGO = {
  src: '/assets/logos/github.svg',
  alt: 'Resource logo',
  bg: '#EEF5F0',
  accent: '#08482D',
  border: 'rgba(8,72,45,0.2)',
};

function escapeAttr(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    if (ch === '&') return '&amp;';
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    if (ch === '"') return '&quot;';
    return '&#39;';
  });
}

export function getCardAccent(projectId: string): string {
  return (PROJECT_LOGOS[projectId] || FALLBACK_LOGO).accent;
}

export function getKeywordBadgeStyle(projectId: string): string {
  const logo = PROJECT_LOGOS[projectId] || FALLBACK_LOGO;
  return `background:${logo.bg};color:${logo.accent};border:1px solid ${logo.border};`;
}

export function renderProjectSchematic(projectId: string, project?: ProjectItem): string {
  const logo = PROJECT_LOGOS[projectId] || FALLBACK_LOGO;

  if (project?.previewImages && project.previewImages.length >= 3) {
    const [img1, img2, img3] = project.previewImages;
    return `
      <div
        class="relative w-full h-full flex items-center justify-center rounded-[12px] overflow-hidden"
        style="background:#EEF5F0;border:1.5px solid rgba(8,72,45,0.28);"
      >
        <span
          class="pointer-events-none absolute inset-0"
          style="background-image:radial-gradient(#08482D22 1px, transparent 1px);background-size:14px 14px;"
          aria-hidden="true"
        ></span>
        <span
          class="pointer-events-none absolute w-40 h-24 rounded-full blur-2xl opacity-30"
          style="background:#08482D;"
          aria-hidden="true"
        ></span>

        <div class="relative z-10 flex items-center justify-center h-full py-2.5">
          <img
            src="${escapeAttr(img1)}"
            alt="Preview 1"
            loading="lazy"
            decoding="async"
            class="h-[88px] sm:h-[94px] w-auto aspect-[9/16] object-cover rounded-[10px] border-2 border-white shadow-[0_10px_22px_-8px_rgba(16,20,16,0.35)] -rotate-12 -translate-x-5 translate-y-1 transition-transform duration-300 ease-out group-hover:-rotate-[15deg] group-hover:-translate-x-7"
          />
          <img
            src="${escapeAttr(img2)}"
            alt="Preview 2"
            loading="lazy"
            decoding="async"
            class="absolute z-20 h-[98px] sm:h-[104px] w-auto aspect-[9/16] object-cover rounded-[11px] border-2 border-white shadow-[0_14px_28px_-8px_rgba(16,20,16,0.42)] transition-transform duration-300 ease-out group-hover:scale-105"
          />
          <img
            src="${escapeAttr(img3)}"
            alt="Preview 3"
            loading="lazy"
            decoding="async"
            class="h-[88px] sm:h-[94px] w-auto aspect-[9/16] object-cover rounded-[10px] border-2 border-white shadow-[0_10px_22px_-8px_rgba(16,20,16,0.35)] rotate-12 translate-x-5 translate-y-1 transition-transform duration-300 ease-out group-hover:rotate-[15deg] group-hover:translate-x-7"
          />
        </div>
      </div>
    `;
  }

  return `
    <div
      class="relative w-full h-full flex items-center justify-center rounded-[12px] overflow-hidden"
      style="background:${logo.bg};border:1.5px solid ${logo.accent}55;"
    >
      <!-- Subtle dot-grid studio texture -->
      <span
        class="pointer-events-none absolute inset-0"
        style="background-image:radial-gradient(${logo.accent}22 1px, transparent 1px);background-size:14px 14px;"
        aria-hidden="true"
      ></span>

      <!-- Soft radial brand aura -->
      <span
        class="pointer-events-none absolute w-36 h-24 rounded-full blur-2xl opacity-35 transition-opacity duration-300 group-hover:opacity-55"
        style="background:${logo.accent};"
        aria-hidden="true"
      ></span>

      <!-- Subtle diagonal sheen sweep on hover -->
      <span
        class="card-sheen-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/55 to-transparent"
        aria-hidden="true"
      ></span>

      <!-- Stacked-sheet guide depth layers behind logo tile -->
      <span
        class="pointer-events-none absolute w-24 h-16 sm:w-28 sm:h-[72px] rounded-[16px] bg-white/55 border border-black/6 -rotate-6 -translate-x-2.5 translate-y-1 transition-transform duration-300 ease-out group-hover:-rotate-9 group-hover:-translate-x-3.5"
        aria-hidden="true"
      ></span>
      <span
        class="pointer-events-none absolute w-24 h-16 sm:w-28 sm:h-[72px] rounded-[16px] bg-white/70 border border-black/6 rotate-6 translate-x-2.5 translate-y-1 transition-transform duration-300 ease-out group-hover:rotate-9 group-hover:translate-x-3.5"
        aria-hidden="true"
      ></span>

      <!-- Centered logo tile -->
      <div class="relative z-10 w-24 h-16 sm:w-28 sm:h-[72px] rounded-[16px] bg-white shadow-[0_10px_24px_-10px_rgba(16,20,16,0.28)] border border-black/6 flex items-center justify-center shrink-0">
        <img
          src="${logo.src}"
          alt="${escapeAttr(logo.alt)}"
          width="48"
          height="48"
          loading="eager"
          decoding="async"
          class="w-11 h-11 sm:w-12 sm:h-12 object-contain transition-transform duration-200 ease-out group-hover:scale-105"
        />
      </div>
    </div>
  `;
}
