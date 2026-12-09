/**
 * Shared offscreen Canvas2D layer caching, radial glow sprite baking, and gradient reuse
 * to eliminate per-frame static geometry redraws and gradient/string allocations.
 */

export interface CachedLayerEntry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  signature: string;
}

const layerCache = new Map<string, CachedLayerEntry>();

export interface CachedLayerOptions {
  alpha?: boolean;
}

/**
 * Renders `drawFn` into a persistent offscreen canvas whenever `width`, `height`, or
 * `signature` changes, then blits it to `targetCtx` in a single `drawImage` call.
 */
export function drawCachedLayer(
  targetCtx: CanvasRenderingContext2D,
  key: string,
  width: number,
  height: number,
  signature: string,
  drawFn: (offCtx: CanvasRenderingContext2D) => void,
  options: CachedLayerOptions = {}
): void {
  if (typeof document === 'undefined') {
    drawFn(targetCtx);
    return;
  }

  const alpha = options.alpha ?? true;
  let entry = layerCache.get(key);
  if (!entry || entry.width !== width || entry.height !== height || entry.signature !== signature) {
    if (!entry) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const offCtx = canvas.getContext('2d', { alpha });
      if (!offCtx) {
        drawFn(targetCtx);
        return;
      }
      entry = { canvas, ctx: offCtx, width, height, signature };
      layerCache.set(key, entry);
    } else {
      if (entry.width !== width || entry.height !== height) {
        entry.canvas.width = width;
        entry.canvas.height = height;
        entry.width = width;
        entry.height = height;
      }
      entry.signature = signature;
      if (alpha) {
        entry.ctx.clearRect(0, 0, width, height);
      }
    }

    entry.ctx.setTransform(1, 0, 0, 1, 0, 0);
    entry.ctx.imageSmoothingEnabled = false;
    drawFn(entry.ctx);
  }

  targetCtx.drawImage(entry.canvas, 0, 0);
}

/**
 * Returns or builds a reusable offscreen layer canvas without immediately blitting it,
 * allowing callers to position or scale it flexibly (e.g., camera transforms).
 */
export function getCachedLayerCanvas(
  key: string,
  width: number,
  height: number,
  signature: string,
  drawFn: (offCtx: CanvasRenderingContext2D) => void,
  options: CachedLayerOptions = {}
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const alpha = options.alpha ?? true;
  let entry = layerCache.get(key);
  if (!entry || entry.width !== width || entry.height !== height || entry.signature !== signature) {
    if (!entry) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const offCtx = canvas.getContext('2d', { alpha });
      if (!offCtx) {
        return null;
      }
      entry = { canvas, ctx: offCtx, width, height, signature };
      layerCache.set(key, entry);
    } else {
      if (entry.width !== width || entry.height !== height) {
        entry.canvas.width = width;
        entry.canvas.height = height;
        entry.width = width;
        entry.height = height;
      }
      entry.signature = signature;
      if (alpha) {
        entry.ctx.clearRect(0, 0, width, height);
      }
    }

    entry.ctx.setTransform(1, 0, 0, 1, 0, 0);
    entry.ctx.imageSmoothingEnabled = false;
    drawFn(entry.ctx);
  }

  return entry.canvas;
}

export interface RadialGlowStop {
  offset: number;
  r: number;
  g: number;
  b: number;
  a: number;
}

const MAX_GLOW_SPRITES = 72;
const glowSpriteCache = new Map<string, HTMLCanvasElement>();

function quantizeChannel(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v / 4) * 4));
}

function quantizeAlpha(a: number): number {
  return Math.max(0, Math.min(1, Math.round(a * 100) / 100));
}

/**
 * Draws a pre-baked offscreen radial glow sprite centered at `(cx, cy)` with outer `radius`
 * and optional dynamic `globalAlpha` multiplier (`alphaScale`), avoiding per-frame
 * `ctx.createRadialGradient(...)` allocations and string formatting.
 */
export function drawRadialGlowSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  stops: readonly RadialGlowStop[],
  alphaScale = 1,
  innerRadius = 0,
  offsetX = 0,
  offsetY = 0
): void {
  if (alphaScale <= 0.004 || outerRadius <= 0) return;

  if (typeof document === 'undefined') {
    const r = Math.max(1, Math.round(outerRadius));
    const grad = ctx.createRadialGradient(
      cx + offsetX,
      cy + offsetY,
      innerRadius,
      cx,
      cy,
      r
    );
    for (const s of stops) {
      grad.addColorStop(
        s.offset,
        `rgba(${Math.round(s.r)}, ${Math.round(s.g)}, ${Math.round(s.b)}, ${(s.a * alphaScale).toFixed(3)})`
      );
    }
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    return;
  }

  const r = Math.max(2, Math.round(outerRadius));
  const ir = Math.max(0, Math.round(innerRadius));
  const ox = Math.round(offsetX);
  const oy = Math.round(offsetY);

  let key = `${r}|${ir}|${ox}|${oy}`;
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    key += `|${s.offset}:${quantizeChannel(s.r)},${quantizeChannel(s.g)},${quantizeChannel(s.b)},${quantizeAlpha(s.a)}`;
  }

  let sprite = glowSpriteCache.get(key);
  if (!sprite) {
    if (glowSpriteCache.size >= MAX_GLOW_SPRITES) {
      const oldestKey = glowSpriteCache.keys().next().value;
      if (oldestKey !== undefined) {
        glowSpriteCache.delete(oldestKey);
      }
    }
    const size = r * 2;
    sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const sCtx = sprite.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(r + ox, r + oy, ir, r, r, r);
      for (let i = 0; i < stops.length; i++) {
        const s = stops[i];
        grad.addColorStop(
          s.offset,
          `rgba(${quantizeChannel(s.r)}, ${quantizeChannel(s.g)}, ${quantizeChannel(s.b)}, ${quantizeAlpha(s.a)})`
        );
      }
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, size, size);
    }
    glowSpriteCache.set(key, sprite);
  }

  const prevAlpha = ctx.globalAlpha;
  if (alphaScale < 0.999) {
    ctx.globalAlpha = prevAlpha * alphaScale;
  }
  ctx.drawImage(sprite, Math.round(cx - r), Math.round(cy - r));
  if (alphaScale < 0.999) {
    ctx.globalAlpha = prevAlpha;
  }
}

const linearGradCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();

/**
 * Reuses `CanvasGradient` instances per context and signature key so full-screen time-of-day
 * and sky gradients do not get reallocated every frame.
 */
export function getCachedLinearGradient(
  ctx: CanvasRenderingContext2D,
  key: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: readonly [number, string][]
): CanvasGradient {
  let map = linearGradCache.get(ctx);
  if (!map) {
    map = new Map<string, CanvasGradient>();
    linearGradCache.set(ctx, map);
  }
  let grad = map.get(key);
  if (!grad) {
    if (map.size >= 40) {
      const oldest = map.keys().next().value;
      if (oldest !== undefined) {
        map.delete(oldest);
      }
    }
    grad = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    map.set(key, grad);
  }
  return grad;
}
