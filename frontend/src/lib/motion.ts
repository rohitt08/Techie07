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

  // 4. 3D Tilt + Water-Glass Glare on Project Cards
  document.querySelectorAll<HTMLElement>('.catalog-card').forEach((card) => {
    const rxTo = gsap.quickTo(card, 'rotationX', { duration: 0.35, ease: 'power3.out' });
    const ryTo = gsap.quickTo(card, 'rotationY', { duration: 0.35, ease: 'power3.out' });

    gsap.set(card, { transformPerspective: 900 });

    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      rxTo((0.5 - py) * 9);
      ryTo((px - 0.5) * 11);
      card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      card.style.setProperty('--glare-opacity', '1');
    });

    card.addEventListener('pointerleave', () => {
      rxTo(0);
      ryTo(0);
      card.style.setProperty('--glare-opacity', '0');
    });
  });

  // 5. Interactive Magnetic Dot-Grid in Hero
  const dotCanvas = document.getElementById('heroDotGrid') as HTMLCanvasElement | null;
  if (dotCanvas && heroSection) {
    const ctx = dotCanvas.getContext('2d');
    if (ctx) {
      let w = 0;
      let h = 0;
      let mx = -9999;
      let my = -9999;
      const gap = 28;
      const radius = 115;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = heroSection.clientWidth;
        h = heroSection.clientHeight;
        dotCanvas.width = Math.round(w * dpr);
        dotCanvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw();
      };

      const draw = () => {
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
            if (dist < radius && dist > 0.01) {
              const force = (1 - dist / radius);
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
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
          rafPending = false;
          draw();
        });
      };

      heroSection.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = heroSection.getBoundingClientRect();
        mx = e.clientX - rect.left;
        my = e.clientY - rect.top;
        scheduleDraw();
      });

      heroSection.addEventListener('pointerleave', () => {
        mx = -9999;
        my = -9999;
        scheduleDraw();
      });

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

  const props = {
    x: activeBtn.offsetLeft,
    y: activeBtn.offsetTop,
    width: activeBtn.offsetWidth,
    height: activeBtn.offsetHeight,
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
