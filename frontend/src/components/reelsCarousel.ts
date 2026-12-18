export interface ReelItem {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  url: string;
  accentLabel: string;
  videoUrl: string;
  posterUrl?: string;
}

export const TECHIE07_REELS: ReelItem[] = [
  {
    id: 'reel-1',
    title: 'Reel #1 • @the_techie07',
    subtitle: 'Watch on Instagram',
    duration: 'Reel',
    url: 'https://www.instagram.com/the_techie07/',
    accentLabel: 'Reel',
    videoUrl: '/reels/reel-1.mp4',
    posterUrl: '/reels/reel-1.webp',
  },
  {
    id: 'reel-2',
    title: 'Reel #2 • @the_techie07',
    subtitle: 'Watch on Instagram',
    duration: 'Reel',
    url: 'https://www.instagram.com/the_techie07/',
    accentLabel: 'Reel',
    videoUrl: '/reels/reel-2.mp4',
    posterUrl: '/reels/reel-2.webp',
  },
  {
    id: 'reel-4',
    title: 'Reel #4 • @the_techie07',
    subtitle: 'Watch on Instagram',
    duration: 'Reel',
    url: 'https://www.instagram.com/the_techie07/',
    accentLabel: 'Reel',
    videoUrl: '/reels/reel-4.mp4',
    posterUrl: '/reels/reel-4.webp',
  },
  {
    id: 'reel-5',
    title: 'Reel #5 • @the_techie07',
    subtitle: 'Watch on Instagram',
    duration: 'Reel',
    url: 'https://www.instagram.com/the_techie07/',
    accentLabel: 'Reel',
    videoUrl: '/reels/reel-5.mp4',
    posterUrl: '/reels/reel-5.webp',
  },
  {
    id: 'reel-6',
    title: 'Reel #6 • @the_techie07',
    subtitle: 'Watch on Instagram',
    duration: 'Reel',
    url: 'https://www.instagram.com/the_techie07/',
    accentLabel: 'Reel',
    videoUrl: '/reels/reel-6.mp4',
    posterUrl: '/reels/reel-6.webp',
  },
  {
    id: 'reel-7',
    title: 'Reel #7 • @the_techie07',
    subtitle: 'Watch on Instagram',
    duration: 'Reel',
    url: 'https://www.instagram.com/the_techie07/',
    accentLabel: 'Reel',
    videoUrl: '/reels/reel-7.mp4',
    posterUrl: '/reels/reel-7.webp',
  },
];

export function initReelsCarousel(container: HTMLElement): void {
  const stage = container.querySelector<HTMLElement>('.reelmark-stage');
  if (!stage || stage.dataset.mounted === 'true') return;
  stage.dataset.mounted = 'true';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Repeat sequence for seamless infinite horizontal loop across wide screens
  const items = [...TECHIE07_REELS, ...TECHIE07_REELS, ...TECHIE07_REELS];

  stage.innerHTML = `
    <div class="reel-strip-track flex items-center gap-4 sm:gap-5 will-change-transform py-2">
      ${items
        .map(
          (reel, index) => `
          <a
            href="${reel.url}"
            target="_blank"
            rel="noopener noreferrer"
            data-reel-idx="${index}"
            aria-label="${reel.title} — Watch reel on Instagram"
            class="reel-strip-card relative shrink-0 w-[154px] h-[274px] sm:w-[186px] sm:h-[330px] rounded-[20px] overflow-hidden block focus:outline-none"
          >
            <video
              data-src="${reel.videoUrl}"
              ${reel.posterUrl ? `poster="${reel.posterUrl}"` : ''}
              muted
              loop
              playsinline
              preload="none"
              class="w-full h-full object-cover"
            ></video>
            <div class="absolute inset-x-0 bottom-0 p-3 flex items-center justify-between gap-2 bg-gradient-to-t from-[#101410]/45 via-[#101410]/10 to-transparent pointer-events-none">
              <span class="w-8 h-8 rounded-full bg-[#16A34A] text-white shadow-md border border-white/40 inline-flex items-center justify-center shrink-0" aria-hidden="true">
                <svg class="w-3.5 h-3.5 translate-x-[0.5px]" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M4.5 3.25v9.5l8-4.75-8-4.75z"/>
                </svg>
              </span>
              <span class="w-7 h-7 rounded-full text-white shadow-md border border-white/40 inline-flex items-center justify-center shrink-0" style="background: linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%);" aria-hidden="true">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </span>
            </div>
          </a>
        `
        )
        .join('')}
    </div>
  `;

  const track = stage.querySelector<HTMLElement>('.reel-strip-track');
  if (!track) return;
  const cards = Array.from(track.querySelectorAll<HTMLElement>('.reel-strip-card'));
  const videos = Array.from(track.querySelectorAll<HTMLVideoElement>('video'));

  let halfWidth = 0;
  let stageW = 0;
  let cardCenters: number[] = [];
  const measure = () => {
    stageW = stage.clientWidth || window.innerWidth;
    cardCenters = cards.map((c) => c.offsetLeft + c.offsetWidth / 2);
    const n = TECHIE07_REELS.length;
    halfWidth = cardCenters.length > n ? cardCenters[n] - cardCenters[0] : track.scrollWidth / 2;
  };

  let offsetX = 0;
  let dragVelocity = 0;
  let dragging = false;
  let hasDragged = false;
  let startX = 0;
  let prevX = 0;
  let prevT = 0;
  let hoverPaused = false;
  let isVisible = true;
  let rafId = 0;
  let lastT = performance.now();

  const wrapOffset = () => {
    if (halfWidth <= 0) return;
    while (offsetX <= -halfWidth) offsetX += halfWidth;
    while (offsetX > 0) offsetX -= halfWidth;
  };

  const step = (now: number) => {
    if (!isVisible) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    if (!dragging) {
      if (Math.abs(dragVelocity) > 2) {
        offsetX += dragVelocity * dt;
        dragVelocity *= Math.pow(0.05, dt);
      } else {
        dragVelocity = 0;
        if (!reduce && !hoverPaused) {
          offsetX -= 42 * dt;
        }
      }
    }

    wrapOffset();
    track.style.transform = `translate3d(${offsetX.toFixed(1)}px, 0, 0)`;

    if (!reduce && stageW > 0) {
      const centerX = stageW / 2;
      const span = Math.max(320, stageW * 0.55);
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const cardCenter = offsetX + (cardCenters[i] || 0);
        const signedD = Math.max(-1.25, Math.min(1.25, (cardCenter - centerX) / span));
        const rotY = -signedD * 14;
        card.style.transform = `perspective(1100px) rotateY(${rotY.toFixed(2)}deg)`;
      }
    }

    rafId = requestAnimationFrame(step);
  };

  stage.addEventListener('pointerdown', (e) => {
    dragging = true;
    hasDragged = false;
    startX = prevX = e.clientX;
    prevT = performance.now();
    dragVelocity = 0;
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    if (!hasDragged && Math.abs(e.clientX - startX) > 6) {
      hasDragged = true;
      stage.setPointerCapture(e.pointerId);
    }
    const now = performance.now();
    const dtMs = Math.max(4, now - prevT);
    const dx = e.clientX - prevX;
    offsetX += dx;
    dragVelocity = (dx / dtMs) * 1000;
    prevX = e.clientX;
    prevT = now;
  });

  const endDrag = () => {
    dragging = false;
  };

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  stage.addEventListener('click', (e) => {
    if (hasDragged) {
      e.preventDefault();
      e.stopPropagation();
    }
  });

  stage.addEventListener('pointerenter', () => {
    hoverPaused = true;
  });

  stage.addEventListener('pointerleave', () => {
    hoverPaused = false;
  });

  // Respect Save-Data / 2G connections by keeping crisp WebP posters only
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const skipVideoAutoplay =
    reduce || Boolean(conn?.saveData) || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g';

  const loadAndPlay = (v: HTMLVideoElement) => {
    if (skipVideoAutoplay) return;
    if (!v.getAttribute('src') && v.dataset.src) {
      v.setAttribute('src', v.dataset.src);
      v.preload = 'metadata';
    }
    if (v.paused) {
      void v.play().catch(() => {});
    }
  };

  // Load & play only videos that are actually inside (or near) the horizontal viewport
  let cardIo: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    cardIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target as HTMLVideoElement;
          if (entry.isIntersecting && isVisible) {
            loadAndPlay(v);
          } else {
            v.pause();
          }
        });
      },
      { root: stage, rootMargin: '0px 180px 0px 180px', threshold: 0.01 }
    );
    videos.forEach((v) => cardIo?.observe(v));
  } else {
    videos.forEach((v) => loadAndPlay(v));
  }

  // Pause all videos & rAF loop when the carousel section scrolls out of view
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (!isVisible) {
          videos.forEach((v) => v.pause());
        } else {
          videos.forEach((v) => {
            const r = v.getBoundingClientRect();
            if (r.right > -180 && r.left < window.innerWidth + 180) {
              loadAndPlay(v);
            }
          });
          if (!rafId) {
            lastT = performance.now();
            rafId = requestAnimationFrame(step);
          }
        }
      },
      { threshold: 0.05 }
    );
    io.observe(stage);
  }

  window.addEventListener('resize', measure);

  measure();
  rafId = requestAnimationFrame(step);
}
