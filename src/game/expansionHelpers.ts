import { TILE_SIZE } from './cabinData';
import { drawSuanniaoInScene } from './dockRenderer';
import {
  HI_H,
  HI_W,
  hBlob,
  hpx,
  hRect,
  resolveEnvWithProgress,
  withLogicalScale,
} from './mountainRenderer';
import {
  drawParticles,
  drawPlayer,
  drawPromptBubble,
  mixPhaseNum,
  mixPhaseRgb,
  rgbaStr,
  rgbStr,
} from './pixelRenderer';
import { drawRadialGlowSprite } from './renderCache';
import { CabinState, Particle, PlayerState, SuanniaoPetState } from './types';

export interface GreenhousePotVisualState {
  wateredDay: number | null;
  harvestedDay: number | null;
}

export interface DepthSortableProp {
  y: number;
  draw: () => void;
}

export type ExpansionEnvState = Pick<CabinState, 'timeOfDay' | 'weather'> &
  Partial<Pick<CabinState, 'dayProgress' | 'dayCount' | 'season'>>;

/**
 * Renders Y-sorted foreground/midground props interleaved cleanly with Player and Pet 蒜鸟.
 * Every prop `y` uses logical 256×192 coordinates (same scale as `player.y * TILE_SIZE`).
 */
export function renderDepthSortedProps(
  ctx: CanvasRenderingContext2D,
  props: DepthSortableProp[],
  player: PlayerState,
  timeSec: number,
  sceneId: string,
  suanniao?: SuanniaoPetState
) {
  const list: DepthSortableProp[] = [
    ...props,
    {
      y: player.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawPlayer(ctx, player, timeSec)),
    },
  ];
  if (suanniao?.adopted && suanniao.following) {
    list.push({
      y: suanniao.y * TILE_SIZE,
      draw: () => drawSuanniaoInScene(ctx, suanniao, sceneId, timeSec, true),
    });
  }
  list.sort((a, b) => a.y - b.y);
  for (const item of list) {
    item.draw();
  }
}

export function renderExpansionParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[]
) {
  if (particles.length === 0) return;
  withLogicalScale(ctx, () => drawParticles(ctx, particles));
}

export function drawExpansionPromptAt(
  ctx: CanvasRenderingContext2D,
  logicalX: number,
  logicalY: number,
  timeSec: number
) {
  const clampedX = Math.max(16, Math.min(240, logicalX));
  const clampedY = Math.max(18, Math.min(178, logicalY));
  withLogicalScale(ctx, () => drawPromptBubble(ctx, clampedX, clampedY, timeSec));
}

/**
 * Stardew-style interior warm oak door frame + outdoor light spill + brass threshold plate.
 */
export function drawIndoorSouthThreshold(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number,
  highlighted: boolean,
  matStyle: 'moss' | 'crimson' | 'terracotta',
  doorStyle: 'iron_glass' | 'mahogany' | 'bakery_oak'
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const outdoorCol = rgbStr(light.doorOpenOutdoorRgb);

  // Mat above door threshold (x512: 222..290, y512: 332..352)
  hpx(ctx, 222, 334, 68, 18, 'rgba(20, 12, 8, 0.22)');
  if (matStyle === 'moss') {
    hRect(ctx, 222, 332, 68, 18, '#5E8A45', '#2B451D');
    hpx(ctx, 226, 335, 60, 12, '#75A856');
    hpx(ctx, 234, 338, 44, 6, '#C8DF96');
    hpx(ctx, 238, 340, 6, 2, '#E85A71');
    hpx(ctx, 268, 340, 6, 2, '#E85A71');
  } else if (matStyle === 'crimson') {
    hRect(ctx, 222, 332, 68, 18, '#962E2A', '#4A1412');
    hpx(ctx, 226, 335, 60, 12, '#B84239');
    hpx(ctx, 232, 337, 48, 8, '#E6C27D');
    hpx(ctx, 238, 339, 36, 4, '#5E2421');
    for (let fy = 334; fy < 349; fy += 4) {
      hpx(ctx, 219, fy, 3, 2, '#EFE2C6');
      hpx(ctx, 290, fy, 3, 2, '#EFE2C6');
    }
  } else {
    hRect(ctx, 222, 332, 68, 18, '#C87846', '#5A2E14');
    hpx(ctx, 226, 335, 60, 12, '#DF965F');
    hpx(ctx, 234, 338, 44, 6, '#F5DEC0');
    hpx(ctx, 240, 340, 32, 2, '#9E4B28');
  }

  // Cut-away south wall doorway casing
  const frameDark = doorStyle === 'iron_glass' ? '#1E2D24' : '#33190B';
  const doorFill =
    doorStyle === 'iron_glass'
      ? highlighted
        ? '#4F705D'
        : '#375243'
      : doorStyle === 'mahogany'
      ? highlighted
        ? '#A86238'
        : '#7D4122'
      : highlighted
      ? '#C27D49'
      : '#9B5D30';

  hpx(ctx, 228, 349, 56, 35, frameDark);
  hpx(ctx, 232, 352, 48, 28, doorFill);
  if (doorStyle === 'iron_glass') {
    // Glass-paned conservatory French door leaves + wrought-iron muntins + brass knobs
    hpx(ctx, 238, 355, 16, 16, outdoorCol);
    hpx(ctx, 258, 355, 16, 16, outdoorCol);
    hpx(ctx, 240, 356, 4, 13, 'rgba(255,255,255,0.28)');
    hpx(ctx, 260, 356, 4, 13, 'rgba(255,255,255,0.28)');
    hpx(ctx, 238, 362, 16, 2, frameDark);
    hpx(ctx, 258, 362, 16, 2, frameDark);
    hpx(ctx, 255, 353, 2, 24, '#24362C');
    hpx(ctx, 250, 365, 3, 3, '#F2C94C');
    hpx(ctx, 259, 365, 3, 3, '#F2C94C');
  } else {
    // Plank seams, brass hinge bolts, and bright exit threshold bar
    for (let dx = 240; dx <= 270; dx += 8) {
      hpx(ctx, dx, 354, 2, 22, frameDark);
    }
    hpx(ctx, 234, 355, 44, 2, 'rgba(255,220,170,0.22)');
    hpx(ctx, 268, 362, 4, 4, '#E8B84B');
  }
  // Warm outdoor light threshold & directional brass chevron
  hpx(ctx, 234, 376, 44, 5, outdoorCol);
  hpx(ctx, 252, 371, 8, 2, '#FFE07D');
  hpx(ctx, 254, 373, 4, 2, '#FFE07D');
}

export interface WarmLightSource {
  x: number;
  y: number;
  radius: number;
  r: number;
  g: number;
  b: number;
  baseAlpha: number;
  eveningBoost: number;
  rings?: number;
}

/**
 * Applies smooth time-of-day interior shading and warm lantern/oven light pools.
 */
export function drawIndoorAmbientLighting(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number,
  lights: readonly WarmLightSource[],
  dayTintAlpha = 0.03
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const duskDim = mixPhaseNum(light.weights, dayTintAlpha, 0.0, 0.16, 0.40);
  if (duskDim > 0.01) {
    ctx.save();
    ctx.fillStyle = rgbaStr(
      mixPhaseRgb(
        light.weights,
        [255, 244, 218],
        [255, 255, 255],
        [156, 82, 54],
        [16, 24, 58]
      ),
      duskDim
    );
    ctx.fillRect(0, 0, HI_W, HI_H);
    ctx.restore();
  }

  for (const src of lights) {
    const alpha = src.baseAlpha + src.eveningBoost * light.warmEveningFactor;
    if (alpha <= 0.01) continue;
    drawRadialGlowSprite(
      ctx,
      src.x,
      src.y,
      src.radius,
      [
        { offset: 0, r: src.r, g: src.g, b: src.b, a: 1 },
        { offset: 0.55, r: src.r, g: Math.max(80, src.g - 45), b: Math.max(30, src.b - 45), a: 0.42 },
        { offset: 1, r: src.r, g: Math.max(60, src.g - 70), b: Math.max(20, src.b - 60), a: 0 },
      ],
      alpha,
      src.rings ?? 5
    );
  }
}

/**
 * Crisp Stardew wooden bench/table shadow helper.
 */
export function drawFloorDropShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  hpx(ctx, x, y, w, h, 'rgba(22, 14, 10, 0.24)');
  hpx(ctx, x + 2, y + h, Math.max(0, w - 4), 2, 'rgba(22, 14, 10, 0.12)');
}

/**
 * Helper to draw a crisp pixel circle/oval shadow under pots or statues.
 */
export function drawSoftPixelShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
) {
  hBlob(ctx, cx, cy, rx, ry, 'rgba(20, 14, 10, 0.28)');
}
