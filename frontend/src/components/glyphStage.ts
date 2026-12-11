/**
 * Lightweight code-glyph canvas backdrop depicting an isometric archive vault.
 * Rendered in monospace symbols (.:/<>{}=#) at 8fps when visible; static under reduced motion.
 */
export function initHeroGlyphStage(canvas: HTMLCanvasElement, container: HTMLElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chars = ' .:/<>{}=#';
  const cell = 10;

  let width = 0;
  let height = 0;
  let cols = 0;
  let rows = 0;
  let dpr = 1;
  let visible = true;
  let rafId = 0;

  interface GlyphCell {
    x: number;
    y: number;
    light: number;
    accent: boolean;
    seed: number;
  }

  let cells: GlyphCell[] = [];

  const atlas = document.createElement('canvas');
  const atlasCtx = atlas.getContext('2d');

  const rebuildScene = () => {
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.floor(rect.width);
    height = Math.floor(rect.height);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    cols = Math.max(12, Math.floor(width / cell));
    rows = Math.max(12, Math.floor(height / cell));

    // Pre-build white glyph atlas at cell size
    atlas.width = cell * chars.length;
    atlas.height = cell;
    if (atlasCtx) {
      atlasCtx.clearRect(0, 0, atlas.width, atlas.height);
      atlasCtx.font = `500 ${cell}px "JetBrains Mono", monospace`;
      atlasCtx.textAlign = 'center';
      atlasCtx.textBaseline = 'middle';
      atlasCtx.fillStyle = '#FFFFFF';
      [...chars].forEach((ch, idx) => {
        atlasCtx.fillText(ch, idx * cell + cell / 2, cell / 2 + 0.5);
      });
    }

    // Paint an offscreen isometric archive volume on the right half so glyphs derive from geometry
    const sampler = document.createElement('canvas');
    sampler.width = cols;
    sampler.height = rows;
    const sctx = sampler.getContext('2d', { willReadFrequently: true });
    if (!sctx) return;

    sctx.fillStyle = '#000000';
    sctx.fillRect(0, 0, cols, rows);

    const cx = cols * 0.7;
    const cy = rows * 0.44;
    const rx = Math.min(cols, rows) * 0.34;
    const ry = rx * 0.52;
    const h = rx * 0.95;

    // Subtle concentric grid field behind the archive prism
    sctx.strokeStyle = 'rgba(255,255,255,0.16)';
    sctx.lineWidth = 0.8;
    for (let ring = 1; ring <= 3; ring++) {
      sctx.beginPath();
      sctx.ellipse(cx, cy + h * 0.15, rx * (0.9 + ring * 0.32), ry * (0.9 + ring * 0.32), 0, 0, Math.PI * 2);
      sctx.stroke();
    }

    // Top face (lightest)
    sctx.fillStyle = 'rgba(255,255,255,0.68)';
    sctx.beginPath();
    sctx.moveTo(cx, cy - h * 0.52);
    sctx.lineTo(cx + rx, cy - h * 0.52 + ry);
    sctx.lineTo(cx, cy - h * 0.52 + ry * 2);
    sctx.lineTo(cx - rx, cy - h * 0.52 + ry);
    sctx.closePath();
    sctx.fill();

    // Left shaded face
    sctx.fillStyle = 'rgba(255,255,255,0.34)';
    sctx.beginPath();
    sctx.moveTo(cx - rx, cy - h * 0.52 + ry);
    sctx.lineTo(cx, cy - h * 0.52 + ry * 2);
    sctx.lineTo(cx, cy + h * 0.48 + ry * 2);
    sctx.lineTo(cx - rx, cy + h * 0.48 + ry);
    sctx.closePath();
    sctx.fill();

    // Right lit face with crisp vertical seam channel (echoing Techie07 emblem spine)
    sctx.fillStyle = 'rgba(255,255,255,0.52)';
    sctx.beginPath();
    sctx.moveTo(cx, cy - h * 0.52 + ry * 2);
    sctx.lineTo(cx + rx, cy - h * 0.52 + ry);
    sctx.lineTo(cx + rx, cy + h * 0.48 + ry);
    sctx.lineTo(cx, cy + h * 0.48 + ry * 2);
    sctx.closePath();
    sctx.fill();

    // Sealed vertical spine band down the right seam (marked accent = true via green channel)
    sctx.fillStyle = 'rgb(180,255,60)';
    sctx.beginPath();
    sctx.moveTo(cx + rx * 0.38, cy - h * 0.46 + ry * 1.62);
    sctx.lineTo(cx + rx * 0.56, cy - h * 0.46 + ry * 1.44);
    sctx.lineTo(cx + rx * 0.56, cy + h * 0.46 + ry * 1.44);
    sctx.lineTo(cx + rx * 0.38, cy + h * 0.46 + ry * 1.62);
    sctx.closePath();
    sctx.fill();

    const data = sctx.getImageData(0, 0, cols, rows).data;
    cells = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = (y * cols + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        if (light < 0.08) continue;
        const accent = g - b > 60 && r < 220;
        cells.push({
          x,
          y,
          light,
          accent,
          seed: Math.sin(x * 12.9898 + y * 78.233) * 43758.5453,
        });
      }
    }
  };

  const drawFrame = (step: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${cell}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const shimmer = !prefersReducedMotion && Math.sin(c.seed + step * 0.55) > 0.92 ? 1 : 0;
      const charIdx = Math.min(chars.length - 1, Math.max(1, Math.floor(c.light * (chars.length - 1)) + shimmer));
      const ch = chars[charIdx];
      if (c.accent) {
        ctx.fillStyle = shimmer ? 'rgba(52, 211, 153, 0.85)' : 'rgba(52, 211, 153, 0.48)';
      } else {
        const alpha = Math.min(0.42, 0.1 + c.light * 0.36);
        ctx.fillStyle = `rgba(163, 169, 184, ${alpha.toFixed(2)})`;
      }
      ctx.fillText(ch, c.x * cell + cell / 2, c.y * cell + cell / 2);
    }
  };

  rebuildScene();
  drawFrame(0);

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
    },
    { threshold: 0.02 }
  );
  observer.observe(canvas);

  const onResize = () => {
    rebuildScene();
    drawFrame(0);
  };
  window.addEventListener('resize', onResize);

  if (!prefersReducedMotion) {
    let last = 0;
    let step = 0;
    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (!visible || now - last < 125) return;
      last = now;
      drawFrame(++step);
    };
    rafId = requestAnimationFrame(loop);
  }

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    observer.disconnect();
    window.removeEventListener('resize', onResize);
  };
}
