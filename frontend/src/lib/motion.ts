import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Initializes playful, 60fps GSAP micro-interactions and scroll reveals.
 * Respects prefers-reduced-motion and uses transform/opacity only.
 */
export function initPlayfulMotion(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const heroSection = document.getElementById('heroDotGrid')?.closest('section');

  // Top 2.5px scroll-progress hairline bar
  if (!document.getElementById('scrollProgressBar')) {
    const progressBar = document.createElement('div');
    progressBar.id = 'scrollProgressBar';
    progressBar.setAttribute('aria-hidden', 'true');
    progressBar.style.cssText =
      'position:fixed;top:0;left:0;right:0;height:2.5px;z-index:60;pointer-events:none;background:linear-gradient(90deg,#08482D 0%,#15803D 100%);transform-origin:left center;transform:scaleX(0);will-change:transform;';
    document.body.appendChild(progressBar);

    gsap.to(progressBar, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        start: 0,
        end: 'max',
        scrub: 0.15,
      },
    });
  }

  // Subtle navbar scroll depth once scrolled past 40px
  const siteHeader = document.querySelector<HTMLElement>('.site-header');
  if (siteHeader) {
    ScrollTrigger.create({
      start: 40,
      onEnter: () => {
        gsap.to(siteHeader, {
          scale: 0.985,
          boxShadow:
            'inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -1px 1px rgba(8,72,45,0.12), 0 18px 36px -14px rgba(8,72,45,0.22)',
          duration: 0.28,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      },
      onLeaveBack: () => {
        gsap.to(siteHeader, {
          scale: 1,
          boxShadow:
            'inset 0 1.5px 1px rgba(255,255,255,0.88), inset 0 -1px 1px rgba(8,72,45,0.08), 0 12px 32px -12px rgba(8,72,45,0.14)',
          duration: 0.28,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      },
    });
  }

  // Section heading pills subtle pop-in (Resources & Recover)
  ['#projectsSection h2', '#tokenRecoverySection h2'].forEach((sel) => {
    const heading = document.querySelector<HTMLElement>(sel);
    const pill = heading?.parentElement;
    if (!pill) return;
    gsap.fromTo(
      pill,
      { opacity: 0, y: 12, scale: 0.96 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.45,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: pill,
          start: 'top 90%',
          once: true,
        },
      }
    );
  });

  // Subtle hero scroll parallax (character portrait & handwritten note)
  if (heroSection) {
    const heroChar = document.getElementById('heroCharacterWrap');
    const heroNote = heroSection.querySelector<HTMLElement>('.doodle-note');
    if (heroChar) {
      gsap.to(heroChar, {
        y: 28,
        scale: 0.94,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.4,
        },
      });
    }
    if (heroNote) {
      gsap.to(heroNote, {
        y: -14,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.4,
        },
      });
    }
  }

  // Animated stat count-up on #heroStatsBar
  ['statResourcesCount', 'statViewsCount', 'statVisitsCount'].forEach((id, idx) => {
    const el = document.getElementById(id);
    if (!el) return;
    const target = Number((el.textContent || '0').replace(/[^0-9]/g, ''));
    if (!Number.isFinite(target) || target <= 0) return;
    const counter = { val: 0 };
    gsap.to(counter, {
      val: target,
      duration: 0.9,
      delay: 0.25 + idx * 0.08,
      ease: 'power2.out',
      onUpdate: () => {
        el.textContent = Math.round(counter.val).toLocaleString('en-IN');
      },
      onComplete: () => {
        el.textContent = target.toLocaleString('en-IN');
      },
    });
  });

  // 0. Interactive Hero Character subtle mouse follow & playful click bounce
  const charWrap = document.getElementById('heroCharacterWrap');
  if (charWrap && heroSection) {
    gsap.set(charWrap, { transformPerspective: 600 });
    const rxTo = gsap.quickTo(charWrap, 'rotationX', { duration: 0.4, ease: 'power3.out' });
    const ryTo = gsap.quickTo(charWrap, 'rotationY', { duration: 0.4, ease: 'power3.out' });

    heroSection.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = heroSection.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rxTo(-ny * 18);
      ryTo(nx * 22);
    });

    heroSection.addEventListener('pointerleave', () => {
      rxTo(0);
      ryTo(0);
    });

    charWrap.addEventListener('click', () => {
      gsap.fromTo(
        charWrap,
        { scale: 0.9, y: 4 },
        { scale: 1, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.4)', clearProps: 'scale,y' }
      );
    });
  }

  // 1. Token Recovery 3-step cards playful stagger
  const recoverySteps = document.querySelectorAll<HTMLElement>('#tokenRecoverySection .surface-inset');
  if (recoverySteps.length > 0) {
    gsap.from(recoverySteps, {
      y: 22,
      opacity: 0,
      duration: 0.65,
      stagger: 0.09,
      ease: 'back.out(1.3)',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '#tokenRecoverySection',
        start: 'top 95%',
        once: true,
      },
    });
  }

  // 3. Resources section header & filter bar reveal
  const projectsSection = document.getElementById('projectsSection');
  if (projectsSection) {
    gsap.from('#projectsSection .catalog-card', {
      y: 26,
      opacity: 0,
      scale: 0.97,
      duration: 0.6,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '#projectsGrid',
        start: 'top 95%',
        once: true,
      },
    });
  }

  // 5. Interactive Magnetic Dot-Grid in Hero (mouse + touch finger + gentle mobile wave)
  const dotCanvas = document.getElementById('heroDotGrid') as HTMLCanvasElement | null;
  if (dotCanvas && heroSection) {
    const ctx = dotCanvas.getContext('2d');
    if (ctx) {
      let w = 0;
      let h = 0;
      let mx = -9999;
      let my = -9999;
      let waveTime = 0;
      let heroVisible = true;
      let touchRaf = 0;
      const gap = 28;
      const radius = 115;
      const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = heroSection.clientWidth;
        h = heroSection.clientHeight;
        dotCanvas.width = Math.round(w * dpr);
        dotCanvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw(waveTime);
      };

      const draw = (t = 0) => {
        ctx.clearRect(0, 0, w, h);
        for (let y = gap / 2; y < h; y += gap) {
          for (let x = gap / 2; x < w; x += gap) {
            const dx = x - mx;
            const dy = y - my;
            const dist = Math.hypot(dx, dy);
            let px = x;
            let py = y;
            let r = 1.35;
            let alpha = 0.14;

            if (isTouchDevice) {
              const wave = Math.sin(x * 0.018 + t * 1.6) * Math.cos(y * 0.018 + t * 1.2);
              px += wave * 3.5;
              py += Math.cos(x * 0.015 - t * 1.4) * 3.5;
              r += Math.max(0, wave) * 0.6;
              alpha += Math.max(0, wave) * 0.1;
            }

            if (dist < radius && dist > 0.01) {
              const force = 1 - dist / radius;
              px += (dx / dist) * force * 14;
              py += (dy / dist) * force * 14;
              r += force * 1.4;
              alpha += force * 0.28;
            }
            ctx.fillStyle = `rgba(8, 72, 45, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };

      let rafPending = false;
      const scheduleDraw = () => {
        if (rafPending || isTouchDevice) return;
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          draw(waveTime);
        });
      };

      if (isTouchDevice) {
        let lastFrame = 0;
        const tickWave = (now: number) => {
          if (!heroVisible) {
            touchRaf = 0;
            return;
          }
          if (now - lastFrame >= 32) {
            lastFrame = now;
            waveTime = now / 1000;
            draw(waveTime);
          }
          touchRaf = requestAnimationFrame(tickWave);
        };

        if ('IntersectionObserver' in window) {
          const io = new IntersectionObserver(
            (entries) => {
              heroVisible = entries[0]?.isIntersecting ?? true;
              if (heroVisible && !touchRaf) {
                touchRaf = requestAnimationFrame(tickWave);
              }
            },
            { threshold: 0.05 }
          );
          io.observe(heroSection);
        }
        touchRaf = requestAnimationFrame(tickWave);
      }

      const updatePointer = (clientX: number, clientY: number) => {
        const rect = heroSection.getBoundingClientRect();
        mx = clientX - rect.left;
        my = clientY - rect.top;
        scheduleDraw();
      };

      heroSection.addEventListener('pointerdown', (e) => {
        updatePointer(e.clientX, e.clientY);
      });

      heroSection.addEventListener('pointermove', (e) => {
        updatePointer(e.clientX, e.clientY);
      });

      const resetPointer = () => {
        mx = -9999;
        my = -9999;
        scheduleDraw();
      };

      heroSection.addEventListener('pointerup', resetPointer);
      heroSection.addEventListener('pointercancel', resetPointer);
      heroSection.addEventListener('pointerleave', resetPointer);

      window.addEventListener('resize', resize);
      resize();
    }
  }
}

/**
 * Animates the hero role word with a playful GSAP pop.
 */
export function animateHeroWordSwap(el: HTMLElement, nextWord: string): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = nextWord;
    return;
  }
  gsap.to(el, {
    y: -10,
    opacity: 0,
    duration: 0.18,
    ease: 'power2.in',
    onComplete: () => {
      el.textContent = nextWord;
      gsap.fromTo(
        el,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42, ease: 'back.out(1.7)', clearProps: 'transform' }
      );
    },
  });
}

/**
 * Slides the #categoryActivePill smoothly behind the selected category tab.
 */
export function syncCategoryPill(activeBtn: HTMLElement | null, immediate = false): void {
  const pill = document.getElementById('categoryActivePill');
  if (!pill || !activeBtn) return;

  const bar = pill.parentElement;
  const x = Math.round(activeBtn.offsetLeft);
  const y = Math.round(activeBtn.offsetTop);
  const width = Math.round(activeBtn.getBoundingClientRect().width || activeBtn.offsetWidth);
  const height = Math.round(activeBtn.getBoundingClientRect().height || activeBtn.offsetHeight);

  const props = {
    x: bar ? Math.max(0, x) : x,
    y,
    width,
    height,
  };

  if (immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.set(pill, props);
    return;
  }

  gsap.to(pill, {
    ...props,
    duration: 0.36,
    ease: 'power3.out',
    overwrite: 'auto',
  });
}

/**
 * Soft staggered entrance wave when switching resource categories.
 */
export function animateCardsWave(grid: HTMLElement | null): void {
  if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('.catalog-card'));
  if (cards.length === 0) return;

  gsap.fromTo(
    cards,
    { opacity: 0, y: 14 },
    {
      opacity: 1,
      y: 0,
      duration: 0.34,
      stagger: 0.035,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      overwrite: 'auto',
    }
  );
}
