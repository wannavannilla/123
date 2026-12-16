import {
  HIRES_HEIGHT,
  HIRES_PIXEL_SCALE,
  HIRES_WIDTH,
  MAP_COLS,
  MAP_ROWS,
  MOUNTAIN_TRAIL_INTERACTABLES,
  MountainTrailInteractId,
  MOUNTAIN_VALLEY_INTERACTABLES,
  MountainValleyInteractId,
  TILE_SIZE,
  WANG_CABIN_INTERACTABLES,
  WangCabinInteractId,
} from './cabinData';
import {
  drawCourtyardWeatherAndTime,
  drawOutdoorRainPuddles,
  drawOutdoorSkyBirds,
  drawOutdoorSkyBirdShadows,
  drawStreetLaneExitMarker,
} from './nextAreaRenderer';
import {
  drawNpcPrompt,
  drawOutlinedRect,
  drawParticles,
  drawPlayer,
  drawPromptBubble,
  getSmoothLightingSnapshot,
  getWalkPose,
  mixPhaseNum,
  mixPhaseRgb,
  px,
  rgbaStr,
  rgbStr,
} from './pixelRenderer';
import {
  drawCachedLayer,
  drawRadialGlowSprite,
  getCachedLinearGradient,
} from './renderCache';
import { CabinState, MissingCowQuestPhase, NpcState, Particle, PlayerState } from './types';

export function resolveEnvWithProgress(
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number
) {
  const fallbackDp =
    env.timeOfDay === 'morning'
      ? 0.1
      : env.timeOfDay === 'afternoon'
      ? 0.35
      : env.timeOfDay === 'sunset'
      ? 0.62
      : 0.88;
  return getSmoothLightingSnapshot(
    {
      timeOfDay: env.timeOfDay,
      weather: env.weather,
      dayProgress: env.dayProgress ?? fallbackDp,
    },
    timeSec
  );
}

/**
 * Pixel sprite for NPC 王教练:
 * wavy parted brown hair, black rectangular glasses, bright crimson scarf,
 * and charcoal-black jacket with red sleeve cuffs.
 */
export function drawWangCoachNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcState,
  timeSec: number
) {
  const cx = Math.round(npc.x * TILE_SIZE);
  const cy = Math.round(npc.y * TILE_SIZE);
  const pose = getWalkPose(npc.walkFrame, npc.isMoving, timeSec, 1.4);

  const isSide = npc.dir === 'left' || npc.dir === 'right';
  const facingLeft = npc.dir === 'left';
  const dirSign = facingLeft ? -1 : 1;

  const shadowW = isSide ? (pose.stride !== 0 ? 11 : 9) : pose.bob ? 10 : 12;
  px(ctx, cx - Math.floor(shadowW / 2), cy - 2, shadowW, 4, 'rgba(34, 20, 12, 0.30)');

  const baseY = cy - 22;
  const legBaseY = baseY - pose.bob;
  const upperY = baseY - pose.bob - pose.breath;
  const bodyX = cx - 7;

  const HAIR = '#633524';
  const HAIR_LIGHT = '#844D38';
  const HAIR_DARK = '#3B1E13';
  const SKIN = '#F6CEAE';
  const SKIN_SHADE = '#D9A178';
  const GLASSES = '#17181E';
  const SCARF = '#D6282B';
  const SCARF_HI = '#F25049';
  const SCARF_DARK = '#9C181C';
  const COAT = '#242730';
  const COAT_HI = '#393E4D';
  const COAT_DARK = '#171920';
  const COAT_OUTLINE = '#111218';
  const CUFF_RED = '#C92528';
  const PANTS = '#1E2028';
  const PANTS_DARK = '#13151B';
  const BOOT_MAIN = '#261B1A';
  const BOOT_BACK = '#171010';
  const BOOT_LIGHT = '#4A3634';

  const blink = Math.floor(timeSec * 0.95) % 10 === 0 && (timeSec * 0.95) % 1 < 0.12;

  if (isSide) {
    const footCx = bodyX + 6;
    px(ctx, footCx - 1, legBaseY + 16, 4, 3, PANTS);
    if (!npc.isMoving) {
      px(ctx, footCx, cy - 3, 3, 3, BOOT_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), cy - 3, 1, 1, BOOT_LIGHT);
    } else if (pose.frame === 0) {
      px(ctx, footCx - dirSign, legBaseY + 18, 3, 3, BOOT_BACK);
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_MAIN);
    } else if (pose.frame === 1) {
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_MAIN);
    } else if (pose.frame === 2) {
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign, legBaseY + 18, 3, 3, BOOT_MAIN);
    } else {
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_MAIN);
    }

    // Far arm peeking on stride
    if (npc.isMoving && pose.frame === 1) {
      const farX = facingLeft ? bodyX + 2 : bodyX + 10;
      px(ctx, farX, upperY + 12, 3, 5, COAT_OUTLINE);
      px(ctx, farX + (facingLeft ? 1 : 0), upperY + 12, 2, 4, COAT_DARK);
      px(ctx, farX + (facingLeft ? 1 : 0), upperY + 15, 2, 1, CUFF_RED);
      px(ctx, farX + (facingLeft ? 0 : 2), upperY + 16, 1, 1, SKIN_SHADE);
    }

    // Charcoal coat torso
    drawOutlinedRect(ctx, bodyX + 4, upperY + 11, 7, 8, COAT, COAT_OUTLINE);
    px(ctx, bodyX + 5, upperY + 12, 5, 2, COAT_HI);
    px(ctx, bodyX + 5, upperY + 16, 5, 2, COAT_DARK);

    // Bright red knitted scarf wrapped at neck & trailing in front
    px(ctx, bodyX + 3, upperY + 10, 9, 3, SCARF_DARK);
    px(ctx, bodyX + 4, upperY + 10, 7, 2, SCARF);
    px(ctx, bodyX + 4, upperY + 10, 5, 1, SCARF_HI);
    px(ctx, bodyX + (facingLeft ? 4 : 9), upperY + 12, 2, 5, SCARF);
    px(ctx, bodyX + (facingLeft ? 4 : 9), upperY + 15, 2, 2, SCARF_DARK);

    // Near arm with crimson cuff
    const armOffsetX =
      !npc.isMoving ? 0 : pose.frame === 1 ? -dirSign * 2 : pose.frame === 3 ? dirSign * 2 : 0;
    const armY = upperY + 12 + (npc.isMoving && pose.frame === 3 ? 1 : 0);
    const armX = bodyX + 6 + armOffsetX;
    px(ctx, armX, armY, 3, 6, COAT_OUTLINE);
    px(ctx, armX + (facingLeft ? 1 : 0), armY, 2, 4, COAT);
    px(ctx, armX + (facingLeft ? 1 : 0), armY + 4, 2, 1, CUFF_RED);
    px(ctx, armX + (facingLeft ? 0 : 1), armY + 5, 2, 1, SKIN);
  } else {
    const isUp = npc.dir === 'up';
    let leftBootY = cy - 3;
    let rightBootY = cy - 3;
    let leftColor = BOOT_MAIN;
    let rightColor = BOOT_MAIN;

    if (npc.isMoving) {
      if (pose.frame === 0) {
        leftBootY = legBaseY + 19;
        rightBootY = legBaseY + 18;
        rightColor = BOOT_BACK;
      } else if (pose.frame === 1) {
        leftBootY = isUp ? legBaseY + 18 : legBaseY + 20;
        rightBootY = isUp ? legBaseY + 20 : legBaseY + 18;
        leftColor = isUp ? BOOT_BACK : BOOT_MAIN;
        rightColor = isUp ? BOOT_MAIN : BOOT_BACK;
      } else if (pose.frame === 2) {
        leftBootY = legBaseY + 18;
        rightBootY = legBaseY + 19;
        leftColor = BOOT_BACK;
      } else {
        leftBootY = isUp ? legBaseY + 20 : legBaseY + 18;
        rightBootY = isUp ? legBaseY + 18 : legBaseY + 20;
        leftColor = isUp ? BOOT_MAIN : BOOT_BACK;
        rightColor = isUp ? BOOT_BACK : BOOT_MAIN;
      }
    }

    // Trousers & hiking boots
    px(ctx, bodyX + 4, legBaseY + 16, 3, 3, PANTS);
    px(ctx, bodyX + 8, legBaseY + 16, 3, 3, PANTS_DARK);
    px(ctx, bodyX + 4, leftBootY, 3, 3, leftColor);
    px(ctx, bodyX + 8, rightBootY, 3, 3, rightColor);
    if (pose.frame === 1 && !isUp) {
      px(ctx, bodyX + 4, leftBootY, 2, 1, BOOT_LIGHT);
    } else if (pose.frame === 3 && !isUp) {
      px(ctx, bodyX + 9, rightBootY, 2, 1, BOOT_LIGHT);
    }

    // Charcoal-black jacket torso
    drawOutlinedRect(ctx, bodyX + 3, upperY + 11, 9, 8, COAT, COAT_OUTLINE);
    px(ctx, bodyX + 4, upperY + 12, 7, 2, COAT_HI);
    px(ctx, bodyX + 4, upperY + 16, 7, 2, COAT_DARK);

    // Sleeves with red sleeve cuffs
    const leftArmForward = npc.isMoving && pose.frame === 3;
    const leftArmBack = npc.isMoving && pose.frame === 1;
    const rightArmForward = npc.isMoving && pose.frame === 1;
    const rightArmBack = npc.isMoving && pose.frame === 3;

    const lArmY = upperY + 12 + (leftArmForward ? 1 : leftArmBack ? -1 : 0);
    const lArmH = leftArmBack ? 5 : 6;
    px(ctx, bodyX + 1, lArmY, 3, lArmH, COAT_OUTLINE);
    px(ctx, bodyX + 2, lArmY, 2, lArmH - 2, leftArmBack ? COAT_DARK : COAT);
    px(ctx, bodyX + 2, lArmY + lArmH - 2, 2, 1, CUFF_RED);
    px(ctx, bodyX + 2, lArmY + lArmH - 1, 1, 1, SKIN);

    const rArmY = upperY + 12 + (rightArmForward ? 1 : rightArmBack ? -1 : 0);
    const rArmH = rightArmBack ? 5 : 6;
    px(ctx, bodyX + 11, rArmY, 3, rArmH, COAT_OUTLINE);
    px(ctx, bodyX + 11, rArmY, 2, rArmH - 2, rightArmBack ? COAT_DARK : COAT);
    px(ctx, bodyX + 11, rArmY + rArmH - 2, 2, 1, CUFF_RED);
    px(ctx, bodyX + 12, rArmY + rArmH - 1, 1, 1, SKIN);

    // Cozy wrapped red scarf collar + front tails
    if (npc.dir === 'down') {
      px(ctx, bodyX + 3, upperY + 10, 9, 3, SCARF_DARK);
      px(ctx, bodyX + 4, upperY + 10, 7, 2, SCARF);
      px(ctx, bodyX + 5, upperY + 10, 5, 1, SCARF_HI);
      // Draped vertical scarf fold down chest
      px(ctx, bodyX + 7, upperY + 12, 3, 6, SCARF_DARK);
      px(ctx, bodyX + 8, upperY + 12, 2, 5, SCARF);
      px(ctx, bodyX + 8, upperY + 13, 1, 3, SCARF_HI);
    } else {
      // Scarf loop visible around nape
      px(ctx, bodyX + 3, upperY + 10, 9, 3, SCARF_DARK);
      px(ctx, bodyX + 4, upperY + 10, 7, 2, SCARF);
    }
  }

  // Head, Wavy Parted Brown Hair & Signature Black Glasses
  if (npc.dir === 'up') {
    px(ctx, bodyX + 2, upperY + 0, 11, 10, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 0, 9, 9, HAIR);
    px(ctx, bodyX + 4, upperY - 1, 7, 2, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 0, 7, 2, HAIR);
    px(ctx, bodyX + 4, upperY + 2, 3, 1, HAIR_LIGHT);
    px(ctx, bodyX + 8, upperY + 2, 3, 1, HAIR_LIGHT);
    px(ctx, bodyX + 5, upperY + 5, 5, 2, HAIR_LIGHT);
    px(ctx, bodyX + 4, upperY + 9, 7, 2, HAIR_DARK);
  } else if (npc.dir === 'left') {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 8, 7, SKIN, COAT_OUTLINE);
    px(ctx, bodyX + 4, upperY + 10, 4, 1, SKIN_SHADE);
    // Fluffy wavy brown crown
    px(ctx, bodyX + 2, upperY - 1, 10, 5, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 0, 8, 4, HAIR);
    px(ctx, bodyX + 4, upperY + 1, 4, 2, HAIR_LIGHT);
    px(ctx, bodyX + 8, upperY + 3, 4, 6, HAIR_DARK);
    px(ctx, bodyX + 8, upperY + 4, 3, 4, HAIR);
    px(ctx, bodyX + 3, upperY + 3, 3, 3, HAIR);
    // Side glasses frame + bridge
    px(ctx, bodyX + 3, upperY + 6, 4, 3, GLASSES);
    px(ctx, bodyX + 4, upperY + 7, 2, 1, blink ? SKIN_SHADE : '#4A2B1D');
    px(ctx, bodyX + 7, upperY + 7, 2, 1, GLASSES);
  } else if (npc.dir === 'right') {
    drawOutlinedRect(ctx, bodyX + 4, upperY + 4, 8, 7, SKIN, COAT_OUTLINE);
    px(ctx, bodyX + 7, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 3, upperY - 1, 10, 5, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 0, 8, 4, HAIR);
    px(ctx, bodyX + 7, upperY + 1, 4, 2, HAIR_LIGHT);
    px(ctx, bodyX + 3, upperY + 3, 4, 6, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 4, 3, 4, HAIR);
    px(ctx, bodyX + 9, upperY + 3, 3, 3, HAIR);
    // Side glasses frame + bridge
    px(ctx, bodyX + 8, upperY + 6, 4, 3, GLASSES);
    px(ctx, bodyX + 9, upperY + 7, 2, 1, blink ? SKIN_SHADE : '#4A2B1D');
    px(ctx, bodyX + 6, upperY + 7, 2, 1, GLASSES);
  } else {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 9, 7, SKIN, COAT_OUTLINE);
    px(ctx, bodyX + 5, upperY + 10, 5, 1, SKIN_SHADE);
    // Fluffy wavy parted brown hair silhouette matching reference portrait
    px(ctx, bodyX + 2, upperY - 1, 11, 4, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 0, 9, 4, HAIR);
    px(ctx, bodyX + 7, upperY + 0, 1, 2, HAIR_DARK); // center part line
    px(ctx, bodyX + 4, upperY + 1, 2, 1, HAIR_LIGHT);
    px(ctx, bodyX + 9, upperY + 1, 2, 1, HAIR_LIGHT);
    // Fluffy side curls framing temples
    px(ctx, bodyX + 1, upperY + 2, 3, 5, HAIR_DARK);
    px(ctx, bodyX + 2, upperY + 2, 2, 4, HAIR);
    px(ctx, bodyX + 11, upperY + 2, 3, 5, HAIR_DARK);
    px(ctx, bodyX + 11, upperY + 2, 2, 4, HAIR);
    // Wavy center-parted bangs dipping slightly on both sides
    px(ctx, bodyX + 4, upperY + 3, 2, 3, HAIR);
    px(ctx, bodyX + 9, upperY + 3, 2, 3, HAIR);
    // Black rectangular glasses frames + bridge + calm dark eyes
    px(ctx, bodyX + 3, upperY + 6, 4, 3, GLASSES);
    px(ctx, bodyX + 8, upperY + 6, 4, 3, GLASSES);
    px(ctx, bodyX + 7, upperY + 7, 1, 1, GLASSES);
    px(ctx, bodyX + 4, upperY + 7, 2, 1, blink ? SKIN : '#D8EBF8');
    px(ctx, bodyX + 9, upperY + 7, 2, 1, blink ? SKIN : '#D8EBF8');
    if (!blink) {
      px(ctx, bodyX + 5, upperY + 7, 1, 1, '#2B1B14');
      px(ctx, bodyX + 9, upperY + 7, 1, 1, '#2B1B14');
    }
  }
}

export const HI_SCALE = HIRES_PIXEL_SCALE; // 2
export const HI_W = HIRES_WIDTH; // 512
export const HI_H = HIRES_HEIGHT; // 384

export function hpx(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function hRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline: string
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  ctx.fillStyle = outline;
  ctx.fillRect(rx, ry, rw, rh);
  if (rw > 2 && rh > 2) {
    ctx.fillStyle = fill;
    ctx.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);
  }
}

export function hBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
) {
  ctx.fillStyle = color;
  const rxi = Math.max(1, Math.round(rx));
  const ryi = Math.max(1, Math.round(ry));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);
  for (let dy = -ryi; dy <= ryi; dy++) {
    const t = dy / (ryi + 0.35);
    const hw = Math.round(rxi * Math.sqrt(Math.max(0, 1 - t * t)));
    if (hw > 0) {
      ctx.fillRect(cxi - hw, cyi + dy, hw * 2, 1);
    }
  }
}

export function withLogicalScale(ctx: CanvasRenderingContext2D, drawFn: () => void) {
  ctx.save();
  ctx.scale(HI_SCALE, HI_SCALE);
  drawFn();
  ctx.restore();
}

const PEBBLE_PALETTES = [
  { rim: '#3D3B37', body: '#8D877D', hi: '#C2BCB1' }, // warm river limestone
  { rim: '#2C333C', body: '#6E7A89', hi: '#A7B4C4' }, // slate-blue granite
  { rim: '#483D32', body: '#A48D72', hi: '#D4BE9E' }, // ochre sandstone
  { rim: '#4A463E', body: '#B5AEA0', hi: '#E6E0D3' }, // cream quartz
  { rim: '#2F3D2A', body: '#667B5A', hi: '#93AB82' }, // mossy river stone
] as const;

export function drawHiResRiverPebble(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  rx: number,
  ry: number,
  palIdx: number,
  wet = false
) {
  const pal = PEBBLE_PALETTES[palIdx % PEBBLE_PALETTES.length];
  if (wet) {
    hBlob(ctx, hx, hy + 1, rx + 2, ry + 1, 'rgba(26, 44, 58, 0.36)');
  }
  hBlob(ctx, hx, hy + 1, rx + 1, ry + 1, pal.rim);
  hBlob(ctx, hx, hy, rx, ry, pal.body);
  hBlob(ctx, hx - 1, hy - 1, Math.max(1, rx - 1), Math.max(1, ry - 1), pal.hi);
  if (wet) {
    hpx(ctx, hx - Math.max(1, Math.floor(rx * 0.4)), hy - Math.max(1, ry - 1), Math.max(2, rx), 1, '#E6F7FF');
  }
}

export function drawHiResGrassTuft(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  sway: number,
  bright = false
) {
  const x = Math.round(hx);
  const y = Math.round(hy);
  const dark = bright ? '#3B6429' : '#315422';
  const mid = bright ? '#6BA147' : '#588C3B';
  const tip = bright ? '#9BD265' : '#80B851';
  hpx(ctx, x - 3, y + 1, 8, 2, dark);
  // 4 distinct tapered grass blades
  hpx(ctx, x - 3 + sway, y - 3, 1, 4, mid);
  hpx(ctx, x - 3 + sway, y - 4, 1, 2, tip);
  hpx(ctx, x - 1 + sway, y - 5, 2, 6, mid);
  hpx(ctx, x - 1 + sway, y - 6, 1, 2, tip);
  hpx(ctx, x + 2 + sway, y - 4, 1, 5, mid);
  hpx(ctx, x + 2 + sway, y - 5, 1, 2, tip);
  hpx(ctx, x + 4 + sway, y - 2, 1, 3, dark);
}

export type FlowerVariant = 'daisy' | 'pink_campion' | 'bluebell' | 'buttercup' | 'lavender';

export function drawHiResWildflower(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  variant: FlowerVariant,
  sway = 0
) {
  const x = Math.round(hx);
  const y = Math.round(hy);
  // Basal leaves & curved stem
  hpx(ctx, x - 3, y + 1, 7, 2, '#345B24');
  hpx(ctx, x - 2, y, 2, 2, '#548C3C');
  hpx(ctx, x + 1, y, 2, 2, '#548C3C');
  hpx(ctx, x + sway, y - 4, 1, 5, '#467A32');

  const bx = x + sway;
  const by = y - 5;
  if (variant === 'daisy') {
    hpx(ctx, bx - 2, by - 1, 5, 3, '#D8D2C0');
    hpx(ctx, bx - 2, by, 1, 1, '#FFFDF5');
    hpx(ctx, bx + 2, by, 1, 1, '#FFFDF5');
    hpx(ctx, bx, by - 2, 1, 1, '#FFFDF5');
    hpx(ctx, bx, by + 2, 1, 1, '#FFFDF5');
    hpx(ctx, bx, by, 1, 1, '#F5BD2E');
  } else if (variant === 'pink_campion') {
    hpx(ctx, bx - 2, by - 1, 5, 3, '#E06884');
    hpx(ctx, bx - 1, by - 2, 3, 1, '#FFA6BC');
    hpx(ctx, bx - 2, by, 1, 1, '#FFBFD0');
    hpx(ctx, bx + 2, by, 1, 1, '#FFBFD0');
    hpx(ctx, bx, by, 1, 1, '#FFF1A6');
  } else if (variant === 'bluebell') {
    hpx(ctx, bx - 1, by - 2, 3, 4, '#5B98E6');
    hpx(ctx, bx - 2, by + 1, 2, 2, '#86BDFF');
    hpx(ctx, bx + 1, by, 2, 2, '#86BDFF');
    hpx(ctx, bx, by - 2, 1, 2, '#BFE0FF');
  } else if (variant === 'buttercup') {
    hpx(ctx, bx - 2, by - 1, 5, 3, '#E8A824');
    hpx(ctx, bx - 1, by - 2, 3, 3, '#FFE05C');
    hpx(ctx, bx, by, 1, 1, '#FFF8BA');
  } else {
    // tall alpine lavender spike
    hpx(ctx, bx, y - 8, 1, 9, '#467A32');
    hpx(ctx, bx - 1, y - 9, 3, 2, '#A584E0');
    hpx(ctx, bx - 1, y - 6, 3, 2, '#C7A9FA');
    hpx(ctx, bx, y - 10, 1, 2, '#E2D0FF');
  }
}

export function drawHiResCloverCluster(ctx: CanvasRenderingContext2D, hx: number, hy: number) {
  hpx(ctx, hx - 2, hy, 2, 2, '#4A8236');
  hpx(ctx, hx + 1, hy - 1, 2, 2, '#629F48');
  hpx(ctx, hx, hy + 2, 2, 2, '#4A8236');
  hpx(ctx, hx - 1, hy - 1, 1, 1, '#8CC765');
}

export function drawHiResFernCluster(ctx: CanvasRenderingContext2D, hx: number, hy: number, sway = 0) {
  const x = Math.round(hx);
  const y = Math.round(hy);
  hBlob(ctx, x, y + 1, 7, 3, 'rgba(20, 34, 16, 0.34)');
  // Radiating pinnate fern fronds
  hpx(ctx, x - 7 + sway, y - 2, 5, 2, '#2B5626');
  hpx(ctx, x - 6 + sway, y - 3, 4, 2, '#47843B');
  hpx(ctx, x + 2 + sway, y - 2, 5, 2, '#2B5626');
  hpx(ctx, x + 2 + sway, y - 3, 4, 2, '#47843B');
  hpx(ctx, x - 5 + sway, y - 6, 4, 3, '#3F7935');
  hpx(ctx, x + 1 + sway, y - 6, 4, 3, '#3F7935');
  hpx(ctx, x - 3 + sway, y - 8, 6, 4, '#5FA24D');
  hpx(ctx, x - 2 + sway, y - 9, 4, 2, '#86C86B');
  hpx(ctx, x, y - 7, 1, 6, '#35662B'); // central stem rib
}

export function drawHiResCattailReed(ctx: CanvasRenderingContext2D, hx: number, baseY: number, sway = 0) {
  const x = Math.round(hx);
  const y = Math.round(baseY);
  hpx(ctx, x - 4, y - 12, 2, 12, '#3D6E33');
  hpx(ctx, x - 5 + sway, y - 16, 1, 5, '#599648');
  hpx(ctx, x + 3, y - 10, 2, 10, '#49823C');
  hpx(ctx, x + 4 + sway, y - 14, 1, 5, '#68A852');
  // Tall flower stalk + velvety brown cattail spike
  hpx(ctx, x + sway, y - 24, 2, 24, '#4B7E3C');
  hpx(ctx, x + sway - 1, y - 20, 4, 8, '#5E361C');
  hpx(ctx, x + sway, y - 20, 2, 7, '#87522E');
  hpx(ctx, x + sway, y - 24, 1, 4, '#B5844A');
}

export function drawHiResMountainBoulder(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  rx = 7,
  ry = 5,
  mossy = true
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);
  const rrx = Math.round(rx * 2);
  const rry = Math.round(ry * 2);

  hBlob(ctx, cx, baseY + 2, rrx + 2, Math.max(3, rry - 2), 'rgba(20, 24, 16, 0.36)');
  hBlob(ctx, cx, baseY - rry + 2, rrx + 2, rry + 2, '#33363F');
  hBlob(ctx, cx, baseY - rry, rrx, rry, '#6D717E');
  hBlob(ctx, cx - 2, baseY - rry - 2, Math.max(4, rrx - 3), Math.max(3, rry - 3), '#8E93A2');
  hpx(ctx, cx - Math.floor(rrx * 0.55), baseY - rry * 2 + 2, Math.max(4, rrx), 2, '#B6BCCB');
  // Chiseled fracture cracks
  hpx(ctx, cx - 4, baseY - rry + 1, 5, 1, '#4C505B');
  hpx(ctx, cx + 1, baseY - rry + 2, 2, 3, '#4C505B');
  hpx(ctx, cx - 5, baseY - rry - 3, 2, 1, '#CBD1DF'); // quartz fleck

  if (mossy) {
    const mx = cx - Math.floor(rrx * 0.55);
    const my = baseY - rry - 3;
    hpx(ctx, mx, my, 8, 4, '#3D6B32');
    hpx(ctx, mx + 1, my - 1, 6, 3, '#589246');
    hpx(ctx, mx + 2, my - 2, 3, 2, '#7AB85F');
    // Tiny lichen specks
    hpx(ctx, cx + Math.floor(rrx * 0.25), baseY - rry - 1, 3, 2, '#8CA86B');
  }
}

export function drawHiResPineTree(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  cy256: number,
  timeSec = 0
) {
  const cx = Math.round(cx256 * 2);
  const cy = Math.round(cy256 * 2);
  const sway = Math.round(Math.sin(timeSec * 1.1 + cx256 * 0.08) * 1.1);

  hBlob(ctx, cx, cy + 1, 26, 8, 'rgba(18, 28, 16, 0.34)');
  // Fallen pine needle litter
  hpx(ctx, cx - 16, cy + 2, 4, 1, '#755331');
  hpx(ctx, cx + 12, cy + 3, 5, 1, '#664728');

  // Textured flared pine trunk
  hpx(ctx, cx - 10, cy - 6, 20, 7, '#341C10');
  hpx(ctx, cx - 8, cy - 22, 16, 20, '#341C10');
  hpx(ctx, cx - 6, cy - 20, 12, 18, '#6D3E22');
  hpx(ctx, cx - 6, cy - 20, 4, 17, '#8E5532');
  hpx(ctx, cx - 5, cy - 18, 1, 12, '#A86D44');
  hpx(ctx, cx + 2, cy - 19, 4, 17, '#4C2816');
  hpx(ctx, cx - 8, cy - 4, 4, 4, '#6D3E22');
  hpx(ctx, cx + 4, cy - 4, 4, 4, '#4C2816');
  // Root moss & grass
  hpx(ctx, cx - 10, cy - 2, 4, 2, '#53863C');
  hpx(ctx, cx + 6, cy - 2, 4, 2, '#436E31');

  const tiers = [
    { y: cy - 30, rx: 28, ry: 13, s: 0 },
    { y: cy - 46, rx: 24, ry: 12, s: 0 },
    { y: cy - 60, rx: 18, ry: 11, s: sway },
    { y: cy - 74, rx: 12, ry: 9, s: sway },
  ];

  for (const t of tiers) {
    const tx = cx + t.s;
    hBlob(ctx, tx, t.y + 2, t.rx + 2, t.ry + 2, '#17301C');
    // Drooping sculpted pine needle tips along lower contour
    for (let dx = -t.rx + 3; dx <= t.rx - 3; dx += 6) {
      hpx(ctx, tx + dx, t.y + t.ry - 1, 3, 4, '#17301C');
      hpx(ctx, tx + dx, t.y + t.ry - 2, 2, 3, '#254C2E');
    }
    hBlob(ctx, tx, t.y, t.rx, t.ry, '#295733');
    hBlob(ctx, tx - 2, t.y - 2, Math.max(4, t.rx - 5), Math.max(3, t.ry - 4), '#3B7542');
    hBlob(ctx, tx - 4, t.y - 4, Math.max(3, t.rx - 10), Math.max(2, t.ry - 6), '#55964F');
    // Crisp individual pixel pine needle highlights
    for (let nx = -t.rx + 6; nx < t.rx - 8; nx += 8) {
      hpx(ctx, tx + nx, t.y - 4 - (Math.abs(nx) % 3), 2, 1, '#79BD67');
    }
    hpx(ctx, tx - 3, t.y - t.ry + 3, 4, 2, '#86C971');
  }
  // Sharp tapered spruce top spire
  hpx(ctx, cx + sway - 2, cy - 88, 5, 6, '#17301C');
  hpx(ctx, cx + sway - 1, cy - 87, 3, 5, '#55964F');
  hpx(ctx, cx + sway, cy - 90, 2, 4, '#86C971');
}

export function drawHiResRedMapleTree(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  cy256: number,
  timeSec: number
) {
  const cx = Math.round(cx256 * 2);
  const cy = Math.round(cy256 * 2);
  const sway = Math.round(Math.sin(timeSec * 1.35 + cx256 * 0.09) * 1.5);

  hBlob(ctx, cx, cy + 2, 34, 10, 'rgba(24, 16, 14, 0.34)');
  // Fallen autumn maple leaves around roots
  hpx(ctx, cx - 22, cy + 2, 3, 2, '#C7352B');
  hpx(ctx, cx + 16, cy + 4, 4, 2, '#E65E3E');
  hpx(ctx, cx - 10, cy + 6, 3, 1, '#F29149');

  // Gnarled trunk with flared root buttresses & textured bark grooves
  hpx(ctx, cx - 14, cy - 6, 28, 8, '#361910');
  hpx(ctx, cx - 10, cy - 34, 20, 32, '#361910');
  hpx(ctx, cx - 8, cy - 32, 16, 30, '#6C3D25');
  hpx(ctx, cx - 12, cy - 4, 24, 4, '#6C3D25');
  hpx(ctx, cx - 8, cy - 30, 6, 26, '#8B5436');
  hpx(ctx, cx - 6, cy - 26, 2, 18, '#A96D48');
  hpx(ctx, cx + 2, cy - 30, 6, 28, '#4C2818');
  hpx(ctx, cx + 8, cy - 4, 4, 4, '#4C2818');
  // Root moss & forked upper branches
  hpx(ctx, cx - 12, cy - 4, 5, 3, '#4B783A');
  hpx(ctx, cx - 10, cy - 6, 3, 2, '#6BA150');
  hpx(ctx, cx - 16, cy - 40, 10, 8, '#4C2818');
  hpx(ctx, cx + 6, cy - 40, 10, 8, '#361910');

  const lobes = [
    { dx: -20, dy: -50, rx: 18, ry: 14 },
    { dx: 20, dy: -50, rx: 18, ry: 14 },
    { dx: -14, dy: -68, rx: 20, ry: 16 },
    { dx: 14, dy: -66, rx: 20, ry: 16 },
    { dx: 0, dy: -48, rx: 22, ry: 14 },
    { dx: 0, dy: -74, rx: 20, ry: 14 },
  ];

  for (const l of lobes) {
    hBlob(ctx, cx + l.dx + sway, cy + l.dy + 2, l.rx + 2, l.ry + 2, '#4A1013');
  }
  for (const l of lobes) {
    hBlob(ctx, cx + l.dx + sway, cy + l.dy + 2, l.rx, l.ry, '#72191A');
  }
  for (const l of lobes) {
    hBlob(ctx, cx + l.dx + sway - 2, cy + l.dy - 2, l.rx - 2, l.ry - 2, '#AE2923');
  }

  const sunlitPuffs = [
    { dx: -18, dy: -56, rx: 12, ry: 8 },
    { dx: -10, dy: -74, rx: 14, ry: 10 },
    { dx: 10, dy: -72, rx: 12, ry: 8 },
    { dx: -2, dy: -54, rx: 14, ry: 8 },
    { dx: 16, dy: -56, rx: 10, ry: 8 },
  ];
  for (const p of sunlitPuffs) {
    hBlob(ctx, cx + p.dx + sway, cy + p.dy, p.rx, p.ry, '#D4422D');
    hBlob(ctx, cx + p.dx + sway - 2, cy + p.dy - 2, Math.max(4, p.rx - 4), Math.max(3, p.ry - 3), '#EB683B');
  }
  // Crispy golden-amber maple leaf highlights
  for (const [lx, ly] of [
    [-25, -62],
    [-16, -80],
    [-6, -84],
    [6, -78],
    [-22, -50],
    [-6, -62],
    [12, -62],
    [-12, -68],
    [2, -70],
  ]) {
    hpx(ctx, cx + lx + sway, cy + ly, 4, 2, '#F49149');
    hpx(ctx, cx + lx + sway, cy + ly, 2, 1, '#FBC272');
  }
}

export function drawHiResShrubCluster(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  cy256: number,
  rx = 10,
  ry = 5,
  flower = false
) {
  const cx = Math.round(cx256 * 2);
  const cy = Math.round(cy256 * 2);
  const rrx = Math.round(rx * 2);
  const rry = Math.round(ry * 2);
  hBlob(ctx, cx, cy + 2, rrx + 2, rry + 2, '#1A321D');
  hBlob(ctx, cx, cy, rrx, rry, '#2E5630');
  hBlob(ctx, cx - 4, cy - 2, Math.max(4, rrx - 5), Math.max(3, rry - 3), '#467B41');
  hBlob(ctx, cx - 6, cy - 4, Math.max(2, rrx - 10), Math.max(2, rry - 5), '#65A153');
  if (flower) {
    drawHiResWildflower(ctx, cx - 7, cy - 3, 'pink_campion');
    drawHiResWildflower(ctx, cx + 6, cy - 2, 'daisy');
  }
}

export function drawHiResFenceRun(
  ctx: CanvasRenderingContext2D,
  startX256: number,
  endX256: number,
  yBase256: number
) {
  const startX = Math.round(startX256 * 2);
  const endX = Math.round(endX256 * 2);
  const yBase = Math.round(yBase256 * 2);
  const railW = endX - startX;

  hpx(ctx, startX, yBase + 12, railW, 7, 'rgba(20, 24, 16, 0.28)');
  for (const ry of [yBase - 6, yBase + 4]) {
    hpx(ctx, startX, ry, railW, 7, '#3B1E0E');
    hpx(ctx, startX, ry + 1, railW, 5, '#8F522B');
    hpx(ctx, startX, ry + 1, railW, 2, '#BD7746');
    hpx(ctx, startX, ry + 4, railW, 1, '#6C3B1C');
  }
  for (let fx = startX + 6; fx <= endX - 12; fx += 28) {
    hpx(ctx, fx, yBase - 16, 12, 31, '#3B1E0E');
    hpx(ctx, fx + 2, yBase - 18, 8, 2, '#3B1E0E');
    hpx(ctx, fx + 2, yBase - 14, 8, 27, '#7E4521');
    hpx(ctx, fx + 2, yBase - 14, 4, 25, '#A66236');
    hpx(ctx, fx + 2, yBase - 16, 8, 4, '#CF8B53');
    hpx(ctx, fx + 3, yBase - 16, 4, 2, '#EBB27C');
    // Iron nail heads
    hpx(ctx, fx + 4, yBase - 4, 3, 2, '#4A4952');
    hpx(ctx, fx + 4, yBase + 6, 3, 2, '#4A4952');
    // Moss at base
    hpx(ctx, fx + 2, yBase + 11, 5, 3, '#4E7D3B');
  }
}

export function drawHiResStoneLantern(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
) {
  const pulse = Math.sin(timeSec * 5.2) * 0.5 + 0.5;
  ctx.save();
  ctx.fillStyle = `rgba(255, 200, 95, ${(0.12 + pulse * 0.08).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(cx, cy - 30, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  hBlob(ctx, cx, cy - 1, 14, 5, 'rgba(22, 24, 18, 0.35)');
  // Stepped pedestal base
  hRect(ctx, cx - 12, cy - 12, 24, 12, '#7C7A74', '#3C3A37');
  hpx(ctx, cx - 10, cy - 10, 20, 3, '#A6A299');
  // Carved column
  hRect(ctx, cx - 6, cy - 26, 12, 15, '#8B8982', '#3C3A37');
  hpx(ctx, cx - 4, cy - 24, 4, 11, '#ABA79E');
  // Firebox chamber + wooden lattice + animated ember core
  hRect(ctx, cx - 10, cy - 40, 20, 15, '#7A7770', '#3C3A37');
  hpx(ctx, cx - 5, cy - 37, 10, 9, '#2B1B12');
  hpx(ctx, cx - 3, cy - 35, 6, 6, pulse > 0.45 ? '#FFE57F' : '#FFB74D');
  hpx(ctx, cx - 1, cy - 34, 2, 4, '#FFF8D6');
  hpx(ctx, cx - 1, cy - 37, 1, 9, '#4D4942'); // stone lattice bar
  // Curved mossy stone roof + finial jewel
  hRect(ctx, cx - 15, cy - 46, 30, 7, '#6F6D66', '#3C3A37');
  hpx(ctx, cx - 13, cy - 45, 26, 2, '#9E9B92');
  hRect(ctx, cx - 10, cy - 50, 20, 5, '#8B8982', '#3C3A37');
  hRect(ctx, cx - 4, cy - 55, 8, 5, '#A6A299', '#3C3A37');
  // Moss cushions
  hpx(ctx, cx - 12, cy - 46, 8, 3, '#4E7B3D');
  hpx(ctx, cx - 10, cy - 47, 4, 2, '#6BA652');
}

function drawMountainTrailTerrain(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number,
  westCliffOpen: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);

  // Static layered meadow, cliff face, optional NW stairs, winding dirt trail, cobblestone apron & damp creek bed
  drawCachedLayer(
    ctx,
    'mountain_trail_base',
    HI_W,
    HI_H,
    westCliffOpen ? 'open' : 'closed',
    (offCtx) => {
      // --- 1. Multi-Layered Forest Meadow Base (512x384 native pixel art) ---
      hpx(offCtx, 0, 0, HI_W, HI_H, '#4C7A39');

      // Deep pine-needle & shaded moss clearings
      for (const p of [
        { x: 48, y: 244, rx: 48, ry: 26 },
        { x: 364, y: 272, rx: 60, ry: 30 },
        { x: 192, y: 304, rx: 52, ry: 24 },
        { x: 428, y: 116, rx: 44, ry: 22 },
      ]) {
        hBlob(offCtx, p.x, p.y, p.rx, p.ry, '#3D672E');
        hBlob(offCtx, p.x + 4, p.y + 2, p.rx * 0.62, p.ry * 0.58, '#335827');
      }
      // Sun-dappled clover & bright meadow patches
      for (const p of [
        { x: 116, y: 188, rx: 44, ry: 22 },
        { x: 328, y: 168, rx: 48, ry: 22 },
        { x: 436, y: 176, rx: 40, ry: 24 },
        { x: 168, y: 132, rx: 36, ry: 18 },
      ]) {
        hBlob(offCtx, p.x, p.y, p.rx, p.ry, '#5F9345');
        hBlob(offCtx, p.x - 2, p.y - 2, p.rx * 0.55, p.ry * 0.5, '#72AA53');
      }

      // --- 2. Stratified Northern Mountain Cliff Face (y512: 0..84) ---
      hpx(offCtx, 0, 0, HI_W, 80, '#2F313A');
      hpx(offCtx, 0, 12, HI_W, 60, '#50535E');
      for (let row = 0; row < 3; row++) {
        const ry = 20 + row * 18;
        const shift = (row % 2) * 18;
        for (let cx = -8 + shift; cx < HI_W; cx += 34) {
          const w = 30 - (row === 2 ? 4 : 0);
          hpx(offCtx, cx, ry, w, 16, (cx + row) % 3 === 0 ? '#676B78' : '#5C606C');
          hpx(offCtx, cx + 2, ry, Math.max(8, w - 6), 3, '#8E93A2');
          hpx(offCtx, cx + 4, ry + 1, Math.max(4, w - 12), 2, '#B2B7C6');
          hpx(offCtx, cx, ry + 13, w, 3, '#3B3E48');
          if ((cx * 3 + row) % 5 === 0) {
            hpx(offCtx, cx + 12, ry + 4, 2, 10, '#2D2F37');
          }
          if ((cx + row * 7) % 4 === 0) {
            hpx(offCtx, cx + 6, ry + 7, 3, 1, '#9BA0AF'); // rock grain glint
          }
        }
      }
      hpx(offCtx, 0, 76, HI_W, 8, 'rgba(20, 22, 26, 0.36)');
      hpx(offCtx, 0, 72, HI_W, 5, '#333640');

      // Mossy turf overhang & cliff ivy crowning cliff top (y512: 0..28)
      hpx(offCtx, 0, 0, HI_W, 22, '#2B542B');
      hpx(offCtx, 0, 4, HI_W, 14, '#43793D');
      for (let vx = 8; vx < HI_W; vx += 26) {
        hBlob(offCtx, vx, 22, 10, 6, '#3B6F36');
        hpx(offCtx, vx - 5, 19, 8, 3, '#63A353');
        if (vx % 52 === 8) {
          hpx(offCtx, vx + 2, 26, 3, 12, '#3A6B33');
          hpx(offCtx, vx + 3, 28, 2, 8, '#62A150');
          hpx(offCtx, vx + 1, 31, 2, 2, '#7AC066');
        }
      }

      // Static waterfall backing trough
      hpx(offCtx, 255, 20, 23, 58, '#374452');
      hpx(offCtx, 259, 20, 15, 58, '#4D95BD');
      hpx(offCtx, 263, 20, 7, 58, '#8ED8F8');

      if (westCliffOpen) {
        // Carved mossy granite staircase ascending NW to Mountain Valley (x512: 64..144, y512: 0..118)
        hpx(offCtx, 62, 0, 84, 120, '#463628');
        hpx(offCtx, 66, 0, 76, 120, '#6B523B');
        for (let wy = 4; wy < 106; wy += 16) {
          hRect(offCtx, 60, wy, 10, 14, '#7B766E', '#34322D');
          hpx(offCtx, 62, wy + 2, 6, 2, '#AEA89E');
          hpx(offCtx, 62, wy + 10, 4, 2, '#528041');
          hRect(offCtx, 138, wy, 10, 14, '#7B766E', '#34322D');
          hpx(offCtx, 140, wy + 2, 6, 2, '#AEA89E');
          hpx(offCtx, 140, wy + 10, 4, 2, '#528041');
        }
        for (let sy = 6; sy <= 98; sy += 18) {
          hRect(offCtx, 70, sy, 68, 14, '#8E887E', '#3D3934');
          hpx(offCtx, 73, sy + 2, 62, 3, '#C2BAB0');
          hpx(offCtx, 86, sy + 4, 34, 4, '#A0988C');
          hpx(offCtx, 102, sy + 6, 2, 5, '#59534B');
          hpx(offCtx, 73, sy + 9, 12, 3, '#528243');
          hpx(offCtx, 75, sy + 8, 6, 2, '#71AC59');
          hpx(offCtx, 124, sy + 9, 8, 3, '#528243');
        }
      }

      // --- 3. Winding Mountain Trail, Pebbled Dirt & East Cobblestone Apron (512x384) ---
      hpx(offCtx, 296, 160, 216, 112, '#503D2D');
      hpx(offCtx, 296, 166, 216, 100, '#7D5F43');
      hpx(offCtx, 296, 174, 216, 84, '#927254');
      hpx(offCtx, 304, 190, 204, 8, '#846548');
      hpx(offCtx, 304, 236, 204, 8, '#846548');
      hpx(offCtx, 324, 206, 172, 20, '#A18061');
      for (let gx = 308; gx < 504; gx += 14) {
        hpx(offCtx, gx, 182 + ((gx * 7) % 68), 3, 2, '#6E533B');
        hpx(offCtx, gx + 6, 190 + ((gx * 11) % 60), 2, 1, '#B3916E');
      }
      for (let tx = 304; tx < 500; tx += 22) {
        hBlob(offCtx, tx, 162 + (tx % 5), 7, 4, '#4C7A39');
        hBlob(offCtx, tx + 10, 268 - (tx % 5), 7, 4, '#4C7A39');
        drawHiResGrassTuft(offCtx, tx + 2, 162, 0, false);
      }

      const trailFlags = [24, 18, 28, 20, 22];
      for (let row = 0; row < 6; row++) {
        const sy = 166 + row * 16;
        const startX = row >= 1 && row <= 4 ? 392 : 436;
        let sx = startX + (row % 2) * 10;
        let idx = row * 3;
        while (sx < HI_W) {
          const fw = trailFlags[idx % trailFlags.length];
          if (sx > 424 || (sx + row) % 2 === 0) {
            const sw = fw - 2;
            const fill = (idx + row) % 3 === 0 ? '#978E82' : (idx + row) % 3 === 1 ? '#877E72' : '#7D7469';
            hpx(offCtx, sx, sy, sw + 1, 13, '#4F463D');
            hpx(offCtx, sx + 1, sy, sw - 2, 11, fill);
            hpx(offCtx, sx, sy + 1, sw, 9, fill);
            hpx(offCtx, sx + 2, sy, Math.max(4, sw - 6), 2, '#C7BFB2');
            hpx(offCtx, sx, sy + 2, 2, 5, '#B5ADA0');
            hpx(offCtx, sx + 2, sy + 10, sw - 3, 2, '#62594E');
            if ((idx + row) % 4 === 0 && sw >= 18) {
              hpx(offCtx, sx + 7, sy + 4, 4, 2, '#62594E');
              hpx(offCtx, sx + 11, sy + 6, 2, 1, '#62594E');
            }
            if ((idx + row) % 5 === 0) {
              hpx(offCtx, sx + 1, sy + 9, 5, 2, '#538440');
            }
          }
          sx += fw + (sx < 448 ? 10 : 2);
          idx++;
        }
      }

      // West clearing dirt road winding from bridge -> bend -> NW stairs
      hBlob(offCtx, 164, 216, 88, 44, '#503D2D');
      hBlob(offCtx, 164, 216, 82, 38, '#7D5F43');
      hBlob(offCtx, 160, 216, 66, 28, '#947456');
      hBlob(offCtx, 114, 158, 50, 44, '#503D2D');
      hBlob(offCtx, 114, 158, 44, 38, '#7D5F43');
      hBlob(offCtx, 112, 156, 34, 30, '#967658');

      for (const [fx, fy, w, h] of [
        [214, 206, 20, 12],
        [188, 222, 22, 12],
        [158, 206, 18, 10],
        [132, 186, 20, 12],
        [108, 162, 22, 12],
        [96, 134, 22, 12],
        [308, 212, 20, 12],
        [336, 204, 18, 10],
      ]) {
        hpx(offCtx, fx, fy, w, h, '#4A433B');
        hpx(offCtx, fx + 1, fy, w - 3, h - 2, '#8F877B');
        hpx(offCtx, fx + 2, fy + 1, w - 6, 2, '#C2BAB0');
        hpx(offCtx, fx + 2, fy + h - 4, 6, 2, '#538342');
        hpx(offCtx, fx + 6, fy + 5, 4, 1, '#686055');
      }

      for (const [pxX, pxY, pIdx] of [
        [352, 196, 0],
        [388, 240, 2],
        [428, 188, 1],
        [204, 232, 0],
        [144, 228, 3],
        [104, 192, 2],
        [372, 218, 1],
        [320, 246, 3],
        [176, 192, 0],
      ]) {
        drawHiResRiverPebble(offCtx, pxX, pxY, 3, 2, pIdx, false);
      }
      for (const [lx, ly, lc] of [
        [384, 180, '#D4422D'],
        [328, 242, '#E86A3B'],
        [176, 202, '#C7352B'],
        [120, 176, '#E86A3B'],
        [200, 118, '#D4422D'],
        [350, 288, '#C7352B'],
      ] as const) {
        hpx(offCtx, lx, ly + 1, 4, 2, 'rgba(28, 18, 10, 0.25)');
        hpx(offCtx, lx, ly, 4, 2, lc);
        hpx(offCtx, lx + 1, ly - 1, 2, 1, '#F59A5A');
      }

      // Damp sandy creek banks underneath dynamic water pass
      for (let wy = 76; wy < HI_H; wy++) {
        const curve = Math.round(Math.sin((wy - 80) * 0.0225) * 5);
        const bx = 240 + curve;
        hpx(offCtx, bx - 9, wy, 74, 1, '#3B5C2F');
        hpx(offCtx, bx - 6, wy, 68, 1, '#5D503F');
        hpx(offCtx, bx - 3, wy, 62, 1, '#4C4133');
      }
    },
    { alpha: false }
  );

  // Sparkling spring waterfall cascade streaks & splash mist
  const cascadeTick = Math.floor(timeSec * 12) % 6;
  for (let s = 0; s < 4; s++) {
    const wy = 22 + ((s * 14 + cascadeTick * 4) % 50);
    hpx(ctx, 262 + (s % 2) * 4, wy, 2, 7, '#E8FAFF');
    hpx(ctx, 267 - (s % 2) * 3, wy + 3, 1, 5, '#FFFFFF');
  }
  hBlob(ctx, 266, 77, 13, 4, '#A8E6FF');
  hpx(ctx, 256, 75, 20, 3, '#E8FAFF');

  // --- 4. Organic Curving Mountain Creek & Dense Stream-Side Pebbles (溪边鹅卵石) ---
  const waterDeep = rgbStr(
    mixPhaseRgb(light.weights, [38, 100, 140], [42, 112, 154], [52, 86, 128], [24, 52, 88])
  );
  const waterMid = rgbStr(
    mixPhaseRgb(light.weights, [68, 146, 188], [72, 156, 200], [98, 122, 156], [40, 78, 124])
  );
  const waterLight = rgbStr(
    mixPhaseRgb(light.weights, [104, 186, 222], [108, 194, 232], [134, 148, 178], [58, 104, 154])
  );
  const waterSpark = rgbStr(
    mixPhaseRgb(light.weights, [202, 242, 255], [220, 248, 255], [255, 212, 162], [134, 178, 228])
  );

  for (let wy = 76; wy < HI_H; wy++) {
    const curve = Math.round(Math.sin((wy - 80) * 0.0225) * 5);
    const bx = 240 + curve;
    hpx(ctx, bx, wy, 56, 1, waterDeep);
    hpx(ctx, bx + 6, wy, 44, 1, waterMid);
    hpx(ctx, bx + 14, wy, 24, 1, waterLight);
  }

  // Static river bank pebble shoals, boulders & static meadow clovers cached as transparent overlay
  drawCachedLayer(
    ctx,
    'mountain_trail_bank_flora',
    HI_W,
    HI_H,
    'v1',
    (offCtx) => {
      for (let wy = 84; wy < HI_H - 8; wy += 11) {
        if (wy > 176 && wy < 252) continue;
        const curve = Math.round(Math.sin((wy - 80) * 0.0225) * 5);
        const seed = Math.floor(wy * 0.7);
        drawHiResRiverPebble(
          offCtx,
          235 + curve + ((seed % 5) - 2),
          wy,
          seed % 2 === 0 ? 4 : 3,
          seed % 3 === 0 ? 3 : 2,
          seed % 5,
          wy % 22 === 7
        );
        if (seed % 2 === 0) {
          drawHiResRiverPebble(offCtx, 230 + curve, wy + 5, 2, 2, (seed + 2) % 5, false);
        }
        drawHiResRiverPebble(
          offCtx,
          298 + curve + ((seed % 3) - 1),
          wy + 3,
          seed % 3 === 0 ? 4 : 3,
          2,
          (seed + 1) % 5,
          wy % 22 === 18
        );
        if (seed % 3 !== 1) {
          drawHiResRiverPebble(offCtx, 304 + curve, wy - 2, 2, 2, (seed + 3) % 5, false);
        }
        if (wy % 33 === 10) {
          hBlob(offCtx, 246 + curve, wy, 3, 2, 'rgba(62, 92, 108, 0.48)');
        }
      }
      for (const [rx, ry] of [
        [250, 112],
        [280, 148],
        [252, 296],
        [278, 336],
      ]) {
        drawHiResRiverPebble(offCtx, rx + 5, ry + 3, 7, 5, 1, true);
      }
      for (let row = 3; row < MAP_ROWS - 1; row++) {
        for (let col = 1; col < MAP_COLS - 1; col++) {
          const seed = row * 19 + col * 27;
          const gx256 = col * TILE_SIZE + (seed % 11) + 2;
          const gy256 = row * TILE_SIZE + ((seed * 3) % 11) + 2;
          if (gx256 > 108 && gx256 < 158) continue;
          if (gy256 > 74 && gy256 < 144 && gx256 > 42) continue;
          if (gx256 > 28 && gx256 < 76 && gy256 < 92) continue;
          if (seed % 7 !== 0 && seed % 5 !== 1 && seed % 2 !== 0 && seed % 3 === 0) {
            drawHiResCloverCluster(offCtx, gx256 * 2, gy256 * 2);
          }
        }
      }
      for (const [fx, fy, v] of [
        [48, 224, 'daisy'],
        [128, 280, 'pink_campion'],
        [204, 276, 'buttercup'],
        [324, 132, 'daisy'],
        [392, 292, 'lavender'],
        [448, 124, 'buttercup'],
        [80, 292, 'bluebell'],
        [408, 280, 'pink_campion'],
        [212, 168, 'bluebell'],
        [364, 146, 'lavender'],
      ] as const) {
        drawHiResWildflower(offCtx, fx, fy, v);
      }
    }
  );

  // Animated stream current streaks & shimmering sparkles
  const flowShift = Math.floor(timeSec * 28) % 32;
  for (let wy = 84; wy < 380; wy += 24) {
    const sy = ((wy + flowShift) % 296) + 84;
    const curve = Math.round(Math.sin((sy - 80) * 0.0225) * 5);
    hpx(ctx, 252 + curve + ((wy * 3) % 10), sy, 2, 9, waterSpark);
    hpx(ctx, 274 + curve - ((wy * 2) % 8), sy + 9, 2, 7, waterSpark);
    hpx(ctx, 264 + curve + (wy % 5), sy + 4, 1, 4, '#FFFFFF');
  }
  // Emergent mossy river boulder foam wakes inside creek
  for (const [rx, ry] of [
    [250, 112],
    [280, 148],
    [252, 296],
    [278, 336],
  ]) {
    hpx(ctx, rx - 3, ry + 8, 16, 2, waterSpark);
  }
  // Cattail reeds along damp creek banks
  const reedSway = Math.sin(timeSec * 2.2) > 0.5 ? 1 : 0;
  drawHiResCattailReed(ctx, 232, 148, reedSway);
  drawHiResCattailReed(ctx, 298, 164, -reedSway);
  drawHiResCattailReed(ctx, 234, 286, reedSway);
  drawHiResCattailReed(ctx, 300, 306, reedSway);

  // --- 5. Swaying Mountain Flora: Grass Tufts, Ferns & Multi-Species Wildflowers ---
  const flowerKinds: FlowerVariant[] = ['daisy', 'pink_campion', 'bluebell', 'buttercup', 'lavender'];
  for (let row = 3; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const seed = row * 19 + col * 27;
      const gx256 = col * TILE_SIZE + (seed % 11) + 2;
      const gy256 = row * TILE_SIZE + ((seed * 3) % 11) + 2;
      if (gx256 > 108 && gx256 < 158) continue;
      if (gy256 > 74 && gy256 < 144 && gx256 > 42) continue;
      if (gx256 > 28 && gx256 < 76 && gy256 < 92) continue;

      const hx = gx256 * 2;
      const hy = gy256 * 2;
      const sway = Math.sin(timeSec * 2.0 + col * 0.8 + row * 0.4) > 0.5 ? 1 : 0;
      if (seed % 7 === 0) {
        drawHiResFernCluster(ctx, hx, hy, sway);
      } else if (seed % 5 === 1) {
        drawHiResWildflower(ctx, hx, hy, flowerKinds[(row + col) % flowerKinds.length], sway);
      } else if (seed % 2 === 0) {
        drawHiResGrassTuft(ctx, hx, hy, sway, seed % 4 === 0);
      }
    }
  }

  // Crisp upward chevron at NW trail entrance
  const pulse = Math.round(Math.sin(timeSec * 3.8) * 3);
  const ay = 36 - pulse;
  const outline = '#3B1E0D';
  hpx(ctx, 102, ay - 6, 4, 4, outline);
  hpx(ctx, 98, ay - 2, 12, 4, outline);
  hpx(ctx, 96, ay + 2, 16, 4, outline);
  hpx(ctx, 94, ay + 6, 20, 4, outline);
  hpx(ctx, 102, ay - 4, 4, 2, '#FFE47D');
  hpx(ctx, 100, ay - 2, 8, 2, '#FFE47D');
  hpx(ctx, 98, ay, 12, 4, '#FFE47D');
  hpx(ctx, 96, ay + 4, 16, 2, '#FFE47D');
}

function drawMountainTimberBridge(
  ctx: CanvasRenderingContext2D,
  highlighted: boolean,
  lit: boolean,
  timeSec: number
) {
  // Deep water shadow under arched span (x512: 234..302, y512: 180..250)
  hpx(ctx, 236, 242, 64, 10, 'rgba(14, 24, 38, 0.42)');

  // Dressed mossy stone bridge abutments
  for (const ax of [232, 292]) {
    hRect(ctx, ax, 186, 12, 58, '#847D74', '#383530');
    hpx(ctx, ax + 2, 188, 8, 4, '#C2BBB0');
    hpx(ctx, ax + 2, 208, 8, 2, '#58534C');
    hpx(ctx, ax + 2, 228, 8, 2, '#58534C');
    hpx(ctx, ax + 2, 237, 6, 4, '#50803C');
  }

  // Gently arched hand-grained cedar deck planks with iron nail rivets
  hpx(ctx, 240, 186, 56, 58, '#3B1E0E');
  for (let bx = 242; bx < 294; bx += 8) {
    const distFromCenter = Math.abs(bx + 3 - 268);
    const archLift = distFromCenter <= 10 ? -2 : 0;
    const plankCol = highlighted ? '#C88952' : bx % 16 === 2 ? '#AC6C3A' : '#9E6132';
    hpx(ctx, bx, 188 + archLift, 6, 52, plankCol);
    hpx(ctx, bx, 188 + archLift, 6, 3, '#DCA068');
    hpx(ctx, bx + 2, 198 + archLift, 1, 22, '#7D4822'); // woodgrain streak
    hpx(ctx, bx + 2, 194 + archLift, 2, 2, '#4C4A52'); // wrought iron nail
    hpx(ctx, bx + 2, 232 + archLift, 2, 2, '#4C4A52');
    hpx(ctx, bx + 6, 188 + archLift, 2, 52, '#562D14');
  }

  // North & south handrails + balusters + carved corner posts
  for (const ry of [180, 236]) {
    hpx(ctx, 236, ry, 64, 8, '#3B1E0D');
    hpx(ctx, 238, ry + 2, 60, 4, '#A56334');
    hpx(ctx, 238, ry + 2, 60, 2, '#DAA066');
    for (let pxX = 248; pxX <= 284; pxX += 12) {
      hpx(ctx, pxX, ry + 6, 4, 6, '#5C3117');
      hpx(ctx, pxX + 1, ry + 6, 1, 5, '#8A4F28');
    }
  }
  for (const [pxX, pyY] of [
    [234, 170],
    [292, 170],
    [234, 228],
    [292, 228],
  ]) {
    hRect(ctx, pxX, pyY, 10, 20, '#8E5228', '#3B1E0D');
    hpx(ctx, pxX + 2, pyY + 2, 6, 4, '#DFA066');
    hpx(ctx, pxX + 2, pyY - 2, 6, 2, '#68391B');
  }

  // Hanging wrought-iron bridge lantern on NW post
  const flicker = Math.sin(timeSec * 5.6) > 0 ? '#FFE885' : '#FFC44D';
  hpx(ctx, 238, 160, 8, 2, '#262932');
  hpx(ctx, 242, 162, 2, 2, '#262932');
  hRect(ctx, 236, 164, 10, 10, lit ? flicker : '#CDE2EE', '#262932');
  hpx(ctx, 238, 165, 6, 2, '#262932');
  if (lit) {
    hpx(ctx, 240, 168, 2, 4, '#FFFFFF');
  }
}

function drawMountainShrinePost(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  timeSec: number,
  highlighted: boolean
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);

  hBlob(ctx, cx + 12, baseY + 2, 32, 10, 'rgba(24, 28, 18, 0.25)');
  hBlob(ctx, cx + 10, baseY, 28, 8, '#7E786E');
  hpx(ctx, cx - 8, baseY - 2, 32, 4, '#ABA396');
  drawHiResRiverPebble(ctx, cx - 16, baseY + 1, 3, 2, 0, false);

  drawHiResStoneLantern(ctx, cx, baseY, timeSec);
  drawHiResWildflower(ctx, cx - 13, baseY - 2, 'pink_campion');

  // Roofed cedar trail directional signpost beside lantern
  hpx(ctx, cx + 28, baseY - 20, 4, 20, '#6F3E1E');
  hpx(ctx, cx + 29, baseY - 20, 2, 18, '#A16034');
  hRect(ctx, cx + 14, baseY - 34, 32, 16, highlighted ? '#F0BE76' : '#B87A44', '#381C0C');
  hpx(ctx, cx + 12, baseY - 38, 36, 6, '#3B1E0D');
  hpx(ctx, cx + 14, baseY - 36, 32, 2, '#8C4E27');
  // Red-painted directional glyph strokes matching dialogue
  hpx(ctx, cx + 18, baseY - 29, 6, 2, '#C83B32');
  hpx(ctx, cx + 26, baseY - 29, 4, 2, '#C83B32');
  hpx(ctx, cx + 34, baseY - 29, 8, 2, '#C83B32');
  hpx(ctx, cx + 20, baseY - 24, 20, 2, '#4A240E');
}

function drawRiversideOreNode(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Position: (9.75, 8.45) -> x512: 312, y512: 270
  const cx = 312;
  const cy = 270;
  const pulse = Math.sin(timeSec * 3.8) * 0.5 + 0.5;
  const glintY = Math.round(Math.sin(timeSec * 4.4) * 2);

  // Soft pulsing mineral aura on the damp pebbles
  ctx.save();
  ctx.fillStyle = highlighted
    ? `rgba(140, 224, 255, ${(0.28 + pulse * 0.14).toFixed(3)})`
    : `rgba(110, 198, 245, ${(0.14 + pulse * 0.1).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 3, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  hBlob(ctx, cx, cy + 2, 13, 5, 'rgba(18, 26, 36, 0.36)');
  // Raw dark ironstone base + faceted slate highlights
  hBlob(ctx, cx, cy - 5, 11, 8, '#1E2A38');
  hBlob(ctx, cx, cy - 6, 9, 6, '#485A70');
  hBlob(ctx, cx - 2, cy - 8, 6, 4, '#6E85A0');
  // Metallic river-iron crystal veins glinting inside the ore
  hpx(ctx, cx - 5, cy - 9, 4, 3, '#88D4FF');
  hpx(ctx, cx - 4, cy - 9, 2, 2, '#E8FAFF');
  hpx(ctx, cx + 2, cy - 7, 4, 4, '#5CBCEB');
  hpx(ctx, cx + 3, cy - 7, 2, 2, '#FFFFFF');
  hpx(ctx, cx - 1, cy - 4, 3, 2, '#F2C96B'); // subtle copper/pyrite fleck
  // Orbiting pixel sparkles
  const spark = Math.floor(timeSec * 3.2) % 2;
  hpx(ctx, cx - 9 + spark * 2, cy - 14 + glintY, 2, 2, '#FFF3B0');
  hpx(ctx, cx + 8 - spark, cy - 12 - glintY, 2, 2, '#BEEBFF');
  if (highlighted) {
    hpx(ctx, cx - 11, cy + 4, 22, 2, '#FFE47D');
  }
}

export function renderMountainTrailScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: MountainTrailInteractId | null,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>> = {
    timeOfDay: 'afternoon',
    weather: 'sunny',
    dayProgress: 0.35,
  },
  questActive = false,
  riversideOreAvailable = false
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);
  const light = resolveEnvWithProgress(env, timeSec);
  const isLit = light.warmEveningFactor > 0.25 || env.timeOfDay === 'sunset' || env.timeOfDay === 'night';

  drawMountainTrailTerrain(ctx, env, timeSec, true);
  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'mountain_trail', player, env, timeSec);
    drawOutdoorSkyBirdShadows(ctx, 'mountain_trail', env, timeSec);
    drawStreetLaneExitMarker(ctx, 'right', timeSec, nearTargetId === 'east_street');
  });

  // Subtle muddy cow hoofprints along western stream bank
  for (const [hx, hy] of [
    [196, 228],
    [180, 234],
    [160, 224],
    [144, 204],
    [124, 172],
  ]) {
    hpx(ctx, hx, hy, 3, 2, questActive ? '#462D18' : '#5E4630');
    hpx(ctx, hx + 4, hy + 2, 3, 2, questActive ? '#462D18' : '#5E4630');
  }

  drawMountainTimberBridge(ctx, nearTargetId === 'stream_bridge', isLit, timeSec);

  const props: Array<{ y: number; draw: () => void }> = [
    { y: 38, draw: () => drawHiResMountainBoulder(ctx, 162, 42, 8, 5, true) },
    { y: 40, draw: () => drawHiResPineTree(ctx, 18, 40, timeSec) },
    { y: 42, draw: () => drawHiResRedMapleTree(ctx, 94, 42, timeSec) },
    { y: 44, draw: () => drawHiResPineTree(ctx, 214, 44, timeSec) },
    { y: 48, draw: () => drawHiResPineTree(ctx, 240, 48, timeSec) },
    { y: 52, draw: () => drawHiResMountainBoulder(ctx, 232, 60, 6, 4, true) },
    {
      y: 66,
      draw: () =>
        drawMountainShrinePost(ctx, 182, 66, timeSec, nearTargetId === 'mountain_shrine'),
    },
    ...(riversideOreAvailable
      ? [
          {
            y: 8.45 * TILE_SIZE,
            draw: () => drawRiversideOreNode(ctx, timeSec, nearTargetId === 'riverside_ore'),
          },
        ]
      : []),
    { y: 150, draw: () => drawHiResMountainBoulder(ctx, 48, 152, 7, 4, true) },
    { y: 158, draw: () => drawHiResPineTree(ctx, 22, 158, timeSec) },
    { y: 162, draw: () => drawHiResRedMapleTree(ctx, 174, 162, timeSec) },
    { y: 168, draw: () => drawHiResPineTree(ctx, 228, 168, timeSec) },
    {
      y: 156,
      draw: () => {
        for (let bx = 18; bx < 108; bx += 22) {
          drawHiResShrubCluster(ctx, bx, 178, 10, 5, bx % 44 === 18);
        }
        for (let bx = 158; bx < 244; bx += 22) {
          drawHiResShrubCluster(ctx, bx, 178, 10, 5, bx % 44 === 158);
        }
      },
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawPlayer(ctx, player, timeSec)),
    },
  ];
  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, timeSec);
    drawParticles(ctx, particles);
    drawCourtyardWeatherAndTime(ctx, env, timeSec, 'mountain_trail');
  });

  if (isLit) {
    drawRadialGlowSprite(
      ctx,
      364,
      100,
      68,
      [
        { offset: 0, r: 255, g: 214, b: 114, a: 0.34 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      light.warmEveningFactor,
      4
    );
    drawRadialGlowSprite(
      ctx,
      241,
      169,
      48,
      [
        { offset: 0, r: 255, g: 220, b: 122, a: 0.28 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      light.warmEveningFactor,
      2
    );
  }

  if (nearTargetId) {
    const spot = MOUNTAIN_TRAIL_INTERACTABLES.find((s) => s.id === nearTargetId);
    if (spot) {
      withLogicalScale(ctx, () =>
        drawPromptBubble(
          ctx,
          spot.x * TILE_SIZE,
          spot.y * TILE_SIZE + spot.promptYOffset,
          timeSec
        )
      );
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * High-Res (512×384) Pixel Mountain Wooden Cabin Exterior (山谷木屋外观)
 * Fits cleanly inside cabin collider x256: 75..181 (x512: 150..362), y512: 0..168.
 */
function drawMountainWoodenCabinExterior(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number,
  doorHighlighted: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const winGlow = rgbStr(
    mixPhaseRgb(light.weights, [196, 232, 244], [186, 226, 242], [255, 198, 108], [255, 214, 118])
  );
  const winHi = rgbStr(
    mixPhaseRgb(light.weights, [238, 250, 255], [232, 248, 255], [255, 236, 184], [255, 244, 200])
  );
  const curtainCol = rgbStr(
    mixPhaseRgb(light.weights, [212, 108, 86], [218, 116, 92], [188, 82, 64], [156, 70, 56])
  );
  const warmGlow = light.warmEveningFactor;

  // Ground contact shadow under log cabin
  hpx(ctx, 146, 162, 220, 12, 'rgba(18, 14, 10, 0.36)');
  hpx(ctx, 152, 166, 208, 6, 'rgba(14, 10, 8, 0.24)');

  // --- 1. Notched Round Pine Log Walls & Dressed Fieldstone Plinth (x512: 156..356, y512: 76..168) ---
  hpx(ctx, 156, 76, 200, 90, '#2B1409');
  hpx(ctx, 160, 80, 192, 74, '#7A4220');

  // 4-tone rounded logs with chinking lines, 1px woodgrain striations, & saddle-notched corner growth rings
  for (let i = 0; i < 9; i++) {
    const ly = 82 + i * 8;
    hpx(ctx, 160, ly, 192, 2, '#BE7745'); // top lit log curvature
    hpx(ctx, 160, ly + 2, 192, 2, '#995A2F');
    hpx(ctx, 160, ly + 4, 192, 2, '#7A4220');
    hpx(ctx, 160, ly + 6, 192, 2, '#492310'); // mortar chinking seam
    // Fine 1px horizontal woodgrain striations & knots along log faces
    const grainX = 166 + ((i * 37) % 144);
    hpx(ctx, grainX, ly + 3, 14, 1, '#683619');
    hpx(ctx, grainX + 26, ly + 1, 10, 1, '#D38F5E');
    hpx(ctx, 162 + ((i * 53) % 168), ly + 2, 3, 2, '#5A2D14');

    // Protruding saddle-notched corner log ends with concentric annual growth rings!
    for (const endX of [150, 352]) {
      hpx(ctx, endX, ly, 10, 6, '#381A0C');
      hpx(ctx, endX + 2, ly + 1, 6, 4, '#DFB989');
      hpx(ctx, endX + 3, ly + 2, 4, 2, '#BA8550');
      hpx(ctx, endX + 4, ly + 2, 2, 2, '#7A4722'); // inner pith ring
    }
  }

  // Irregular dressed alpine fieldstone foundation plinth (y512: 154..168)
  hpx(ctx, 156, 154, 200, 14, '#45423D');
  const stoneWidths = [18, 14, 20, 16, 18, 14, 20, 16, 18, 14, 16, 16];
  let sx = 158;
  for (let idx = 0; idx < stoneWidths.length && sx < 352; idx++) {
    const sw = Math.min(stoneWidths[idx], 354 - sx);
    const sh = idx % 2 === 0 ? 10 : 8;
    const sy = idx % 2 === 0 ? 156 : 158;
    const fillCol = idx % 3 === 0 ? '#8C867B' : idx % 3 === 1 ? '#797369' : '#9A9387';
    hpx(ctx, sx, sy, sw - 2, sh, fillCol);
    hpx(ctx, sx, sy, sw - 4, 2, '#C2BBB0');
    hpx(ctx, sx + 1, sy + 2, sw - 5, 1, '#ABA498');
    hpx(ctx, sx, sy + sh - 2, sw - 2, 2, '#58534B');
    sx += sw;
  }
  // Base moss patches & small pebbles tucked along foundation
  hpx(ctx, 166, 162, 8, 4, '#4A7C3D');
  hpx(ctx, 168, 160, 4, 2, '#6BA855');
  hpx(ctx, 322, 162, 10, 4, '#4A7C3D');
  hpx(ctx, 324, 160, 6, 2, '#6BA855');
  drawHiResRiverPebble(ctx, 160, 167, 4, 2, 0, false);
  drawHiResRiverPebble(ctx, 344, 167, 4, 2, 1, false);

  // --- 2. Tapered River-Rock Hearth Chimney & Rising Smoke (x512: 164..194, y512: 4..72) ---
  hRect(ctx, 164, 44, 30, 32, '#6A655E', '#2F2C28');
  hRect(ctx, 168, 8, 22, 40, '#6A655E', '#2F2C28');
  for (let cy = 12; cy < 72; cy += 8) {
    const w = cy >= 44 ? 22 : 14;
    const ox = cy >= 44 ? 168 : 172;
    const split = cy % 16 === 4 ? 7 : 11;
    hpx(ctx, ox, cy, split, 6, '#8F897F');
    hpx(ctx, ox + split + 2, cy, Math.max(4, w - split - 2), 6, '#7C766D');
    hpx(ctx, ox, cy, split - 2, 2, '#BDB7AB');
  }
  hRect(ctx, 164, 6, 30, 6, '#878177', '#2F2C28');
  hpx(ctx, 166, 6, 26, 2, '#C7C1B5');
  hRect(ctx, 174, 2, 10, 4, '#A55A3B', '#3E1F13');
  // Soft drifting hearth smoke puffs
  for (let s = 0; s < 5; s++) {
    const ph = (timeSec * 0.55 + s * 0.2) % 1;
    const smokeX = Math.round(176 + Math.sin(timeSec * 1.9 + s * 1.3) * 4 + ph * 10);
    const smokeY = Math.round(2 - ph * 9);
    if (smokeY >= 0) {
      hBlob(
        ctx,
        smokeX,
        smokeY,
        ph > 0.5 ? 5 : 4,
        2,
        `rgba(238, 242, 248, ${(0.55 * (1 - ph)).toFixed(2)})`
      );
    }
  }

  // --- 2b. Climbing Alpine Ivy Vines up Chimney & Left Log Corner (藤蔓植物纹理) ---
  const drawIvyLeafCluster = (
    lx: number,
    ly: number,
    scale = 1,
    hasBlossom = false,
    blossomCol = '#F27C88'
  ) => {
    const s = scale;
    hpx(ctx, lx, ly, 4 * s, 3 * s, '#254B22');
    hpx(ctx, lx + 1, ly, 3 * s, 2 * s, '#437D36');
    hpx(ctx, lx + 1, ly + 1, 2 * s, 1 * s, '#6FB353');
    hpx(ctx, lx + 2, ly, 1, 1, '#98D46E');
    if (hasBlossom) {
      hpx(ctx, lx + 1, ly + 1, 2, 2, blossomCol);
      hpx(ctx, lx + 2, ly + 1, 1, 1, '#FFF4C8');
    }
  };

  // Woody climbing stem from mossy foundation up left log corner to roof eave & chimney shoulder
  hpx(ctx, 161, 86, 2, 74, '#2A421E');
  hpx(ctx, 162, 88, 1, 70, '#466830');
  hpx(ctx, 165, 22, 2, 54, '#2A421E');
  hpx(ctx, 166, 24, 1, 50, '#466830');
  for (const [vx, vy, bl, col] of [
    [157, 152, false, '#F27C88'],
    [162, 144, true, '#FFE084'],
    [156, 134, false, '#F27C88'],
    [162, 124, false, '#F27C88'],
    [157, 112, true, '#F27C88'],
    [161, 100, false, '#F27C88'],
    [158, 90, false, '#F27C88'],
    [166, 62, false, '#F27C88'],
    [162, 50, true, '#FFF4CF'],
    [167, 38, false, '#F27C88'],
    [164, 26, true, '#F27C88'],
    [172, 34, false, '#F27C88'],
    [178, 48, false, '#F27C88'],
  ] as const) {
    drawIvyLeafCluster(vx, vy, 1, bl, col);
  }

  // --- 3. Detailed Multi-Pane Wooden Windows, Mullion Ornaments, Shutters & Trailing Flower Boxes ---
  for (const wx of [172, 304]) {
    const paneSway = Math.round(Math.sin(timeSec * 2.1 + wx * 0.05) * 0.7);
    // Louvered sage-pine shutters with 1px beveled louvers, wood pegs & iron strap hinges
    hRect(ctx, wx - 8, 94, 8, 30, '#466B4A', '#203322');
    hRect(ctx, wx + 36, 94, 8, 30, '#466B4A', '#203322');
    for (let ly = 97; ly <= 119; ly += 3) {
      hpx(ctx, wx - 6, ly, 4, 1, '#2D4731');
      hpx(ctx, wx - 6, ly + 1, 4, 1, '#5D8B61');
      hpx(ctx, wx + 38, ly, 4, 1, '#2D4731');
      hpx(ctx, wx + 38, ly + 1, 4, 1, '#5D8B61');
    }
    hpx(ctx, wx - 2, 98, 2, 2, '#343742');
    hpx(ctx, wx - 2, 116, 2, 2, '#343742');
    hpx(ctx, wx + 36, 98, 2, 2, '#343742');
    hpx(ctx, wx + 36, 116, 2, 2, '#343742');

    // Molded oak window casing, carved corner rosettes & recessed glass panes
    hRect(ctx, wx, 92, 36, 32, '#5A2E14', '#291207');
    hpx(ctx, wx + 2, 93, 32, 2, '#9E5C30'); // beveled head trim
    hpx(ctx, wx + 3, 94, 30, 1, '#BE7745');
    hpx(ctx, wx + 2, 93, 2, 2, '#D9A74E'); // brass corner studs
    hpx(ctx, wx + 32, 93, 2, 2, '#D9A74E');
    hpx(ctx, wx + 4, 97, 28, 23, '#381B0C'); // interior shadow reveal
    hpx(ctx, wx + 5, 98, 26, 21, winGlow);

    // Tied-back interior linen curtains with stitched folds
    hpx(ctx, wx + 5, 98, 6, 9, curtainCol);
    hpx(ctx, wx + 7, 99, 2, 7, '#F08E7A');
    hpx(ctx, wx + 25, 98, 6, 9, curtainCol);
    hpx(ctx, wx + 27, 99, 2, 7, '#F08E7A');
    hpx(ctx, wx + 5, 105, 5, 1, '#F3D69E'); // curtain sash tie
    hpx(ctx, wx + 26, 105, 5, 1, '#F3D69E');

    // Diagonal glass sheen streaks across upper panes
    hpx(ctx, wx + 8, 100, 6, 5, winHi);
    hpx(ctx, wx + 16, 100, 5, 5, winHi);
    hpx(ctx, wx + 8, 111, 5, 5, winHi);

    // Scalloped cream lace header valance & carved top corner spandrel brackets (窗棂挂饰)
    for (let vx = wx + 5; vx < wx + 30; vx += 3) {
      hpx(ctx, vx, 98, 2, 2, '#F4E4C3');
      hpx(ctx, vx + 1, 99, 1, 2, '#DFC492');
    }
    hpx(ctx, wx + 5, 98, 3, 2, '#6A381A');
    hpx(ctx, wx + 28, 98, 3, 2, '#6A381A');

    // Swaying hanging ornaments suspended inside the upper glass panes (窗棂挂饰)
    // Left pane: amber crystal prism / brass chime
    hpx(ctx, wx + 9, 99, 1, 3, '#5C3A21');
    hpx(ctx, wx + 8 + paneSway, 102, 3, 4, '#F5C54E');
    hpx(ctx, wx + 9 + paneSway, 103, 1, 2, '#FFF9C8');
    // Center pane: miniature evergreen herb wreath with crimson bow
    hpx(ctx, wx + 17, 99, 1, 2, '#5C3A21');
    hpx(ctx, wx + 15 + paneSway, 101, 5, 5, '#35662E');
    hpx(ctx, wx + 16 + paneSway, 102, 3, 3, '#69AD52');
    hpx(ctx, wx + 17 + paneSway, 103, 1, 1, winGlow);
    hpx(ctx, wx + 17 + paneSway, 105, 2, 2, '#DE423C');
    // Right pane: tiny woven pine-charm / turquoise glass bead
    hpx(ctx, wx + 26, 99, 1, 3, '#5C3A21');
    hpx(ctx, wx + 25 + paneSway, 102, 3, 3, '#65C9DC');
    hpx(ctx, wx + 26 + paneSway, 102, 1, 2, '#DDF8FF');

    // Fine crisp 2×3 wooden lattice mullions/muntins with brass rosette pins (木屋窗棂细节)
    hpx(ctx, wx + 13, 98, 2, 21, '#4E2610');
    hpx(ctx, wx + 13, 98, 1, 21, '#8C4E27');
    hpx(ctx, wx + 21, 98, 2, 21, '#4E2610');
    hpx(ctx, wx + 21, 98, 1, 21, '#8C4E27');
    hpx(ctx, wx + 5, 108, 26, 2, '#4E2610');
    hpx(ctx, wx + 5, 108, 26, 1, '#8C4E27');
    hpx(ctx, wx + 13, 108, 2, 2, '#E5B454');
    hpx(ctx, wx + 21, 108, 2, 2, '#E5B454');

    // Deep carved window sill, support corbels & overflowing flower box with multi-petal blossoms
    hRect(ctx, wx - 2, 123, 40, 8, '#8A4E27', '#35180A');
    hpx(ctx, wx, 124, 36, 2, '#BC7746');
    hpx(ctx, wx + 1, 128, 34, 1, '#5A2E14');
    // Twin carved support corbels beneath window box
    hpx(ctx, wx + 3, 131, 4, 5, '#4A240F');
    hpx(ctx, wx + 4, 131, 2, 3, '#98592E');
    hpx(ctx, wx + 29, 131, 4, 5, '#4A240F');
    hpx(ctx, wx + 30, 131, 2, 3, '#98592E');

    // Dense hanging foliage & crisp pixel flowers
    hpx(ctx, wx + 2, 119, 10, 5, '#3E6E33');
    hpx(ctx, wx + 12, 117, 12, 7, '#589445');
    hpx(ctx, wx + 24, 119, 10, 5, '#3E6E33');
    hpx(ctx, wx + 6, 122, 6, 3, '#72B259'); // trailing ivy lip
    hpx(ctx, wx + 22, 122, 6, 3, '#72B259');

    // Lush 4-strand trailing ivy vines draping down over the window box onto cabin logs (藤蔓植物纹理)
    const boxSway = Math.round(Math.sin(timeSec * 2.4 + wx * 0.1) * 0.7);
    const vineStrands: ReadonlyArray<readonly [number, number, boolean, string]> = [
      [wx + 1, 12, false, '#F27C88'],
      [wx + 9, 17, true, '#FFE084'],
      [wx + 19, 14, true, '#F27C88'],
      [wx + 31, 16, false, '#FFF4D0'],
    ];
    for (const [vx, len, hasBud, budCol] of vineStrands) {
      hpx(ctx, vx + 1, 124, 1, len, '#244A20');
      for (let dy = 2; dy <= len; dy += 4) {
        const dxShift = ((dy / 4) % 2 === 0 ? -1 : 1) + (dy > 8 ? boxSway : 0);
        hpx(ctx, vx + dxShift, 124 + dy, 4, 3, '#2E5D28');
        hpx(ctx, vx + dxShift + 1, 124 + dy, 2, 2, '#539342');
        hpx(ctx, vx + dxShift + 1, 124 + dy, 1, 1, '#82C662');
      }
      if (hasBud) {
        hpx(ctx, vx + boxSway, 124 + len - 2, 2, 2, budCol);
        hpx(ctx, vx + boxSway, 124 + len - 2, 1, 1, '#FFF9DF');
      }
    }

    // Red geranium, golden marigold, & white daisy clusters
    hpx(ctx, wx + 4, 116, 5, 4, '#E84D4A');
    hpx(ctx, wx + 5, 117, 2, 2, '#FFE084');
    hpx(ctx, wx + 15, 115, 5, 4, '#FFCC3D');
    hpx(ctx, wx + 16, 116, 2, 2, '#FFF9D0');
    hpx(ctx, wx + 26, 116, 5, 4, '#E84D4A');
    hpx(ctx, wx + 27, 117, 2, 2, '#FFE084');
    hpx(ctx, wx + 11, 119, 3, 3, '#FFF8E2');
    hpx(ctx, wx + 22, 119, 3, 3, '#FFF8E2');
  }

  // --- 4. Iron-Hooped Rainwater Barrel & Right Log Corner Climbing Ivy (x512: 338..356) ---
  // Trailing ivy descending from right eave down log end-grains toward rainwater barrel
  hpx(ctx, 350, 86, 2, 48, '#2A421E');
  hpx(ctx, 351, 88, 1, 44, '#466830');
  for (const [vx, vy, bl, col] of [
    [346, 92, false, '#F27C88'],
    [350, 102, true, '#FFF4CF'],
    [346, 114, false, '#F27C88'],
    [350, 124, true, '#FFE084'],
    [347, 132, false, '#F27C88'],
  ] as const) {
    drawIvyLeafCluster(vx, vy, 1, bl, col);
  }

  hRect(ctx, 338, 142, 16, 22, '#7D4722', '#2E1509');
  hpx(ctx, 341, 144, 4, 18, '#A46436');
  hpx(ctx, 347, 144, 3, 18, '#69391A');
  hpx(ctx, 338, 146, 16, 2, '#3A3E48');
  hpx(ctx, 338, 156, 16, 2, '#3A3E48');
  hpx(ctx, 340, 142, 12, 2, '#5889A8');
  hpx(ctx, 342, 142, 5, 1, '#92C7E8'); // rainwater top gleam

  // --- 5. Covered Front Porch, Knee Braces, Climbing Post Vines, Balusters, Oak Door & Wreath (cx512 = 256) ---
  // Chamfered porch posts & diagonal timber knee braces
  hpx(ctx, 222, 84, 8, 82, '#36180B');
  hpx(ctx, 224, 86, 4, 78, '#93552B');
  hpx(ctx, 224, 86, 2, 76, '#B87242');
  hpx(ctx, 230, 86, 4, 4, '#6E3B1B');
  hpx(ctx, 230, 90, 2, 4, '#6E3B1B');

  hpx(ctx, 282, 84, 8, 82, '#36180B');
  hpx(ctx, 284, 86, 4, 78, '#93552B');
  hpx(ctx, 284, 86, 2, 76, '#B87242');
  hpx(ctx, 278, 86, 4, 4, '#6E3B1B');
  hpx(ctx, 280, 90, 2, 4, '#6E3B1B');

  // Twining climbing vines wrapping up both porch posts with blossoms
  for (const [vx, vy, bl, col] of [
    [221, 142, false, '#FFF4CF'],
    [225, 130, true, '#FFF4CF'],
    [221, 118, false, '#F27C88'],
    [225, 104, false, '#F27C88'],
    [222, 92, true, '#F27C88'],
    [285, 140, false, '#FFF4CF'],
    [281, 126, true, '#FFE084'],
    [285, 114, false, '#F27C88'],
    [281, 100, false, '#F27C88'],
    [285, 90, true, '#FFF4CF'],
  ] as const) {
    drawIvyLeafCluster(vx, vy, 1, bl, col);
  }
  // Hanging dried alpine herb & brass bell charm under left porch knee brace (balancing lantern)
  hpx(ctx, 232, 94, 1, 3, '#3E2212');
  hpx(ctx, 230, 97, 5, 6, '#508941');
  hpx(ctx, 231, 98, 3, 4, '#79BD5E');
  hpx(ctx, 231, 102, 3, 2, '#E5B454');

  // Oak plank doorway & molded door jamb (x512: 236..276, y512: 92..164)
  hpx(ctx, 236, 92, 40, 72, '#2A1308');
  hpx(ctx, 240, 96, 32, 66, doorHighlighted ? '#AD6B3B' : '#854B24');
  for (let dx = 246; dx <= 264; dx += 6) {
    hpx(ctx, dx, 98, 2, 62, '#592C13');
    hpx(ctx, dx + 2, 99, 1, 60, '#9E5E33');
  }
  // Latticed door peep window, wrought-iron strap hinges, brass handle & pinecone wreath
  hRect(ctx, 250, 102, 12, 10, winGlow, '#36190B');
  hpx(ctx, 252, 104, 3, 4, winHi);
  hpx(ctx, 255, 103, 2, 8, '#4E2610'); // tiny door window cross mullion
  hpx(ctx, 251, 106, 10, 1, '#4E2610');
  hpx(ctx, 240, 112, 10, 3, '#343742');
  hpx(ctx, 240, 142, 10, 3, '#343742');
  hpx(ctx, 266, 130, 4, 4, '#F2C94C');
  hpx(ctx, 267, 131, 1, 1, '#FFF3B0');
  // Evergreen pinecone wreath + crimson ribbon bow
  hpx(ctx, 250, 118, 12, 12, '#2D5929');
  hpx(ctx, 252, 120, 8, 8, '#4B8941');
  hpx(ctx, 254, 122, 4, 4, '#854B24');
  hpx(ctx, 254, 128, 4, 4, '#D92E2E');
  hpx(ctx, 253, 130, 2, 2, '#A81F1F');
  hpx(ctx, 257, 130, 2, 2, '#A81F1F');

  // Porch wooden plank deck + two-step stairs + flanking wooden balustrade rails
  hRect(ctx, 222, 160, 68, 10, '#9B5F32', '#381B0C');
  hpx(ctx, 224, 162, 64, 4, '#BE7D49');
  for (let pxX = 232; pxX <= 276; pxX += 12) {
    hpx(ctx, pxX, 162, 2, 6, '#6C3C1B');
  }
  hRect(ctx, 230, 168, 52, 8, '#8A5128', '#381B0C');
  hpx(ctx, 232, 170, 48, 2, '#AF703E');
  hpx(ctx, 228, 154, 4, 18, '#5A2E14');
  hpx(ctx, 280, 154, 4, 18, '#5A2E14');
  hpx(ctx, 222, 152, 8, 4, '#9E6134');
  hpx(ctx, 282, 152, 8, 4, '#9E6134');
  // Crimson woven welcome mat
  hpx(ctx, 244, 162, 24, 4, '#BE352E');
  hpx(ctx, 246, 162, 20, 2, '#E6685A');

  // Hanging wrought-iron bracket & faceted brass porch lantern right of door
  const flicker = Math.sin(timeSec * 5.8) > 0 ? '#FFE885' : '#FFC44D';
  hpx(ctx, 274, 96, 8, 2, '#262830');
  hpx(ctx, 276, 98, 2, 4, '#262830');
  hRect(ctx, 272, 102, 10, 12, warmGlow > 0.2 ? flicker : '#DFEEF6', '#262222');
  if (warmGlow > 0.2) {
    hpx(ctx, 276, 106, 2, 4, '#FFFFFF');
  }

  // --- 6. Hand-Split Staggered Cedar Shingle Roof & Timber Dormer (y512: 32..88) ---
  for (let ry = 0; ry < 52; ry++) {
    const expand = Math.min(36, Math.floor(ry * 0.72));
    const rx = 172 - expand;
    const rw = 168 + expand * 2;
    hpx(ctx, rx, 32 + ry, rw, 1, '#2B140C');
    if (ry >= 4 && ry < 48) {
      const course = Math.floor((ry - 4) / 6);
      const isSeam = (ry - 4) % 6 === 5;
      const isCourseHighlight = (ry - 4) % 6 === 0;
      const baseShingle = isSeam
        ? '#45261D'
        : isCourseHighlight
        ? '#8B5946'
        : course % 2 === 0
        ? '#794B3A'
        : '#6A3F31';
      hpx(ctx, rx + 4, 32 + ry, rw - 8, 1, baseShingle);
      if (!isSeam) {
        const shift = (course % 2) * 6;
        for (let tx = rx + 6 + shift; tx < rx + rw - 10; tx += 12) {
          hpx(ctx, tx, 32 + ry, 1, 1, '#4C2A21');
          if ((tx + course * 5) % 24 === 0 && !isCourseHighlight) {
            hpx(ctx, tx + 3, 32 + ry, 5, 1, '#92604C');
          }
        }
      }
    }
  }
  // Eave fascia bargeboard & exposed rafter tails
  hpx(ctx, 136, 80, 240, 6, '#A86E47');
  hpx(ctx, 136, 80, 240, 2, '#C8895B');
  hpx(ctx, 136, 84, 240, 4, '#28130B');
  for (let rx = 148; rx <= 360; rx += 14) {
    hpx(ctx, rx, 84, 4, 4, '#7C4828');
  }
  // Swaying hanging ivy tendrils draped gently beneath the eave fascia bargeboard
  const eaveSway = Math.round(Math.sin(timeSec * 1.8) * 0.7);
  for (const [ex, drop] of [
    [146, 10],
    [154, 7],
    [206, 9],
    [214, 6],
    [298, 8],
    [306, 11],
    [354, 9],
    [362, 6],
  ] as const) {
    hpx(ctx, ex, 84, 2, drop, '#264D22');
    hpx(ctx, ex - 1, 85, 4, 3, '#458038');
    hpx(ctx, ex + eaveSway, 84 + drop - 3, 3, 3, '#6AB051');
    hpx(ctx, ex + eaveSway + 1, 84 + drop - 2, 1, 1, '#96D36B');
  }
  // Cozy moss clusters nestled on cedar roof shingles
  hpx(ctx, 200, 46, 14, 4, '#4F7B3B');
  hpx(ctx, 204, 44, 6, 2, '#6EA854');
  hpx(ctx, 304, 60, 12, 4, '#477035');
  hpx(ctx, 308, 58, 6, 2, '#68A04E');

  // Central peaked timber gable dormer (cx512 = 256, y512: 30..80) + carved finial
  hpx(ctx, 254, 26, 4, 8, '#542B14');
  hpx(ctx, 254, 24, 4, 4, '#D8A262');
  for (let gy = 0; gy <= 42; gy++) {
    const hw = Math.min(42, gy + 4);
    hpx(ctx, 256 - hw, 34 + gy, hw * 2, 1, '#2B1409');
    if (gy >= 6 && hw > 6) {
      hpx(
        ctx,
        256 - hw + 6,
        34 + gy,
        (hw - 6) * 2,
        1,
        gy % 6 === 0 ? '#844C26' : '#A46539'
      );
    }
  }
  for (let gy = 0; gy <= 42; gy++) {
    const hw = Math.min(42, gy + 4);
    hpx(ctx, 256 - hw, 34 + gy, 6, 1, '#623217');
    hpx(ctx, 256 + hw - 6, 34 + gy, 6, 1, '#623217');
  }
  hpx(ctx, 218, 74, 76, 6, '#4E2712');
  // Spoked round attic window with crisp 1px crossbars, brass sun-charm & dormer ivy vine
  hRect(ctx, 247, 47, 18, 18, '#3B1D0D', '#241108');
  hpx(ctx, 249, 49, 14, 14, winGlow);
  hpx(ctx, 251, 51, 4, 4, winHi);
  hpx(ctx, 255, 49, 2, 14, '#5A2D15');
  hpx(ctx, 249, 55, 14, 2, '#5A2D15');
  hpx(ctx, 255, 55, 2, 2, '#E5B454');
  hpx(ctx, 255, 58, 2, 3, '#F4C95D');
  // Climbing ivy framing the left & upper-right gable dormer bargeboard
  for (const [dx, dy, bl, col] of [
    [222, 68, false, '#F27C88'],
    [228, 60, true, '#FFF4CF'],
    [235, 52, false, '#F27C88'],
    [243, 45, false, '#F27C88'],
    [264, 46, true, '#FFE084'],
    [274, 56, false, '#F27C88'],
    [282, 66, false, '#F27C88'],
  ] as const) {
    drawIvyLeafCluster(dx, dy, 1, bl, col);
  }

  if (warmGlow > 0.05) {
    drawRadialGlowSprite(
      ctx,
      256,
      164,
      72,
      [
        { offset: 0, r: 255, g: 214, b: 114, a: 0.34 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      warmGlow,
      4,
      0,
      -4
    );
  }
}

function drawMountainValleyBackgroundAndMeadow(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number,
  southHighlighted: boolean,
  hotspringHighlighted: boolean,
  questActive: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const skyTop = rgbStr(
    mixPhaseRgb(light.weights, [142, 186, 224], [116, 178, 232], [202, 118, 112], [22, 32, 68])
  );
  const skyBot = rgbStr(
    mixPhaseRgb(light.weights, [242, 214, 178], [182, 222, 246], [244, 166, 108], [40, 56, 98])
  );
  const ridgeFar = rgbStr(
    mixPhaseRgb(light.weights, [118, 134, 162], [108, 134, 164], [124, 96, 118], [32, 44, 76])
  );
  const ridgeFarSnow = rgbStr(
    mixPhaseRgb(light.weights, [238, 234, 244], [242, 248, 255], [246, 206, 188], [112, 130, 168])
  );
  const ridgeMid = rgbStr(
    mixPhaseRgb(light.weights, [74, 102, 114], [68, 104, 114], [86, 68, 90], [22, 33, 56])
  );
  const valleyMist = rgbStr(
    mixPhaseRgb(light.weights, [212, 224, 228], [186, 218, 232], [216, 172, 154], [34, 48, 78])
  );

  // --- 1. Alpine Sky Backdrop, Sculpted Clouds & Multi-Faceted Snow Peaks (y512: 0..84) ---
  ctx.fillStyle = getCachedLinearGradient(
    ctx,
    `mv_sky_${skyTop}_${skyBot}`,
    0,
    0,
    0,
    84,
    [
      [0, skyTop],
      [1, skyBot],
    ]
  );
  ctx.fillRect(0, 0, HI_W, 84);

  if (light.nightFactor < 0.6) {
    const cloudAlpha = ((1 - light.nightFactor) * 0.48).toFixed(2);
    const cloudCol = `rgba(255, 250, 242, ${cloudAlpha})`;
    const cloudHi = `rgba(255, 255, 255, ${cloudAlpha})`;
    const drift = (timeSec * 4.8) % (HI_W + 120);
    for (const [bx, by, bw] of [
      [68, 14, 44],
      [332, 18, 52],
      [452, 12, 36],
    ]) {
      const cx = Math.round((bx + drift) % (HI_W + 80)) - 40;
      hpx(ctx, cx, by, bw, 5, cloudCol);
      hpx(ctx, cx + 8, by - 4, bw - 16, 4, cloudCol);
      hpx(ctx, cx + 10, by - 4, bw - 22, 2, cloudHi);
    }
  }

  if (light.nightFactor > 0.25) {
    for (const [sx, sy, phase] of [
      [32, 14, 0.2],
      [88, 26, 1.4],
      [140, 10, 2.7],
      [376, 18, 0.9],
      [428, 30, 2.1],
      [484, 12, 3.3],
    ]) {
      const tw = 0.55 + 0.45 * Math.sin(timeSec * 3.1 + phase);
      ctx.fillStyle = `rgba(235, 244, 255, ${(light.nightFactor * tw).toFixed(2)})`;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  for (let x = 0; x < HI_W; x += 2) {
    const hFar = 28 + Math.round(Math.sin(x * 0.0225) * 14 + Math.cos(x * 0.0475) * 8);
    hpx(ctx, x, hFar, 2, 84 - hFar, ridgeFar);
    if (hFar < 34) {
      hpx(ctx, x, hFar, 2, 34 - hFar, ridgeFarSnow);
    }
    const hMid = 44 + Math.round(Math.sin(x * 0.03 + 1.4) * 10 + Math.cos(x * 0.06) * 6);
    hpx(ctx, x, hMid, 2, 84 - hMid, ridgeMid);
    if (x % 10 === 0) {
      hpx(ctx, x, hMid - 4, 3, 4, ridgeMid);
    }
  }
  hpx(
    ctx,
    0,
    70,
    HI_W,
    10,
    rgbaStr(mixPhaseRgb(light.weights, [225, 232, 238], [202, 226, 240], [230, 180, 156], [30, 44, 72]), 0.35)
  );

  // --- 2. High-Meadow Clearing, Winding Trail, Overlook & Flagstone Porch (Cached Static Terrain) ---
  drawCachedLayer(
    ctx,
    'mountain_valley_meadow_base',
    HI_W,
    HI_H,
    'v2',
    (offCtx) => {
      hpx(offCtx, 0, 76, HI_W, HI_H - 76, '#53853B');
      for (let ty = 80; ty < HI_H; ty += 10) {
        for (let tx = ty % 20 === 0 ? 4 : 14; tx < HI_W; tx += 22) {
          if (tx > 218 && tx < 294 && ty > 168) continue;
          if (tx > 406 && ty > 234) continue;
          hpx(offCtx, tx, ty, 3, 1, (tx + ty) % 3 === 0 ? '#5D9242' : '#4A7934');
        }
      }
      for (const p of [
        { x: 52, y: 160, rx: 44, ry: 28 },
        { x: 48, y: 292, rx: 52, ry: 30 },
        { x: 444, y: 152, rx: 48, ry: 28 },
        { x: 172, y: 348, rx: 52, ry: 22 },
        { x: 348, y: 344, rx: 48, ry: 22 },
      ]) {
        hBlob(offCtx, p.x, p.y, p.rx, p.ry, '#3D672E');
        hBlob(offCtx, p.x + 2, p.y + 2, p.rx * 0.58, p.ry * 0.52, '#335827');
      }
      for (const p of [
        { x: 116, y: 236, rx: 50, ry: 26 },
        { x: 348, y: 216, rx: 48, ry: 24 },
        { x: 192, y: 288, rx: 48, ry: 24 },
        { x: 324, y: 284, rx: 40, ry: 22 },
      ]) {
        hBlob(offCtx, p.x, p.y, p.rx, p.ry, '#649848');
        hBlob(offCtx, p.x - 2, p.y - 2, p.rx * 0.52, p.ry * 0.48, '#76AB55');
      }

      // Winding Packed-Earth Trail & Flagstone Porch Apron
      for (let py = 172; py < HI_H; py++) {
        const curve = Math.round(Math.sin((py - 176) * 0.025) * 6);
        const hw = 28 + (py > 328 ? 4 : 0);
        const cx = 256 + curve;
        hpx(offCtx, cx - hw, py, hw * 2, 1, '#584432');
        hpx(offCtx, cx - hw + 3, py, hw * 2 - 6, 1, '#85674B');
        hpx(offCtx, cx - hw + 9, py, hw * 2 - 18, 1, '#9B7B5C');
        hpx(offCtx, cx - 12, py, 4, 1, '#755940');
        hpx(offCtx, cx + 8, py, 4, 1, '#755940');
        if (py % 5 === 0) {
          hpx(offCtx, cx - 16 + ((py * 7) % 30), py, 2, 1, '#B39372');
        }
        if (py % 11 === 0) {
          hpx(offCtx, cx - hw - 2, py, 5, 3, '#609444');
          hpx(offCtx, cx + hw - 3, py + 3, 5, 3, '#609444');
        }
      }
      for (const [pxX, pyY, pal] of [
        [240, 228, 0],
        [272, 252, 2],
        [246, 296, 1],
        [268, 332, 3],
        [238, 356, 0],
        [276, 208, 2],
      ] as const) {
        drawHiResRiverPebble(offCtx, pxX, pyY, 3, 2, pal, false);
      }
      for (const [lx, ly] of [
        [228, 204],
        [278, 276],
        [232, 312],
        [270, 360],
      ]) {
        hpx(offCtx, lx, ly, 4, 2, '#D65238');
        hpx(offCtx, lx + 1, ly - 1, 2, 1, '#F29356');
      }

      hpx(offCtx, 210, 168, 92, 28, '#47433D');
      const porchSlabs: Array<[number, number, number, number, string]> = [
        [214, 170, 22, 10, '#8F897F'],
        [238, 170, 26, 12, '#9D968C'],
        [266, 170, 22, 10, '#888278'],
        [290, 170, 10, 10, '#7E786E'],
        [216, 182, 18, 10, '#7F796F'],
        [236, 184, 24, 10, '#948D82'],
        [262, 182, 26, 12, '#8B857B'],
      ];
      for (const [sx, sy, sw, sh, col] of porchSlabs) {
        hpx(offCtx, sx, sy, sw, sh, col);
        hpx(offCtx, sx, sy, sw - 2, 2, '#C2BBB0');
        hpx(offCtx, sx, sy + sh - 2, sw, 2, '#625D55');
      }
      hpx(offCtx, 212, 188, 6, 4, '#538440');
      hpx(offCtx, 290, 184, 6, 4, '#538440');

      // Stone stepping-stone path branching north-east (x: 410..462) toward Mountain Hot Spring
      for (const [hx, hy, hw, hh] of [
        [306, 178, 22, 11],
        [334, 174, 22, 11],
        [364, 170, 24, 12],
        [394, 166, 24, 12],
        [418, 154, 26, 12],
        [422, 138, 26, 12],
        [424, 122, 24, 12],
      ] as const) {
        hpx(offCtx, hx, hy, hw, hh, '#43413C');
        hpx(offCtx, hx + 1, hy, hw - 2, hh - 2, '#8D8880');
        hpx(offCtx, hx + 3, hy + 1, hw - 6, 2, '#BDB7AD');
        hpx(offCtx, hx + 2, hy + hh - 4, 6, 2, '#4F8245');
      }

      for (let row = 4; row < MAP_ROWS - 1; row++) {
        for (let col = 1; col < MAP_COLS - 1; col++) {
          const seed = row * 21 + col * 15;
          const gx256 = col * TILE_SIZE + (seed % 11) + 2;
          const gy256 = row * TILE_SIZE + ((seed * 3) % 11) + 2;
          if (gx256 > 102 && gx256 < 154 && gy256 > 76) continue;
          if (gx256 > 66 && gx256 < 192 && gy256 < 94) continue;
          if (gx256 > 198 && gy256 > 112) continue;
          if (seed % 5 !== 0 && seed % 3 !== 0 && seed % 4 === 1) {
            drawHiResCloverCluster(offCtx, gx256 * 2, gy256 * 2);
          }
        }
      }
      for (const [fx, fy, v] of [
        [84, 252, 'daisy'],
        [164, 304, 'buttercup'],
        [328, 292, 'pink_campion'],
        [388, 204, 'daisy'],
        [128, 276, 'bluebell'],
        [372, 276, 'lavender'],
        [184, 224, 'pink_campion'],
        [340, 240, 'buttercup'],
      ] as const) {
        drawHiResWildflower(offCtx, fx, fy, v);
      }
    }
  );

  // Misty distant valley backdrop (time-of-day reactive) + cached rocky overlook hills
  hpx(ctx, 408, 236, 104, 148, valleyMist);
  drawCachedLayer(
    ctx,
    'mountain_valley_overlook',
    HI_W,
    HI_H,
    'v1',
    (offCtx) => {
      for (let vx = 408; vx < 512; vx += 2) {
        const hillA = 272 + Math.round(Math.sin(vx * 0.045) * 8);
        hpx(offCtx, vx, hillA, 2, 384 - hillA, '#4E7A56');
        const hillB = 304 + Math.round(Math.cos(vx * 0.055) * 8);
        hpx(offCtx, vx, hillB, 2, 384 - hillB, '#3A6142');
        if (vx % 10 === 0) {
          hpx(offCtx, vx, hillB - 5, 3, 5, '#2E5236');
        }
      }
      for (let ry = 296; ry < 380; ry += 2) {
        const rx = 456 + Math.round(Math.sin(ry * 0.09) * 10);
        hpx(offCtx, rx, ry, 7, 2, '#6BA9C7');
        hpx(offCtx, rx + 2, ry, 2, 2, '#9AD0EA');
      }
      hpx(offCtx, 400, 236, 112, 22, '#4C4944');
      for (let cx = 404; cx < 508; cx += 14) {
        hpx(offCtx, cx, 240, 12, 14, cx % 28 === 12 ? '#757068' : '#635E57');
        hpx(offCtx, cx + 2, 240, 8, 3, '#A29A8E');
        hpx(offCtx, cx + 3, 248, 5, 2, '#4E4A44');
      }
      hpx(offCtx, 396, 232, 116, 8, '#649848');
      hpx(offCtx, 400, 234, 112, 4, '#7AB259');
    }
  );

  // --- 4. Swaying Alpine Meadow Flora: Grass Tufts, Ferns & Multi-Species Wildflowers ---
  const flowerKinds: FlowerVariant[] = ['daisy', 'pink_campion', 'bluebell', 'buttercup', 'lavender'];
  for (let row = 4; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const seed = row * 21 + col * 15;
      const gx256 = col * TILE_SIZE + (seed % 11) + 2;
      const gy256 = row * TILE_SIZE + ((seed * 3) % 11) + 2;
      if (gx256 > 102 && gx256 < 154 && gy256 > 76) continue;
      if (gx256 > 66 && gx256 < 192 && gy256 < 94) continue;
      if (gx256 > 198 && gy256 > 112) continue;
      const hx = gx256 * 2;
      const hy = gy256 * 2;
      const sway = Math.sin(timeSec * 2.0 + col * 0.7 + row * 0.5) > 0.55 ? 1 : 0;
      if (seed % 5 === 0) {
        drawHiResWildflower(ctx, hx, hy, flowerKinds[(row + col) % flowerKinds.length], sway);
      } else if (seed % 3 === 0) {
        drawHiResGrassTuft(ctx, hx, hy, sway, seed % 2 === 0);
      }
    }
  }
  for (const [fx, fy] of [
    [76, 208],
    [384, 208],
    [92, 312],
    [364, 324],
    [138, 224],
  ]) {
    const sway = Math.sin(timeSec * 1.8 + fx * 0.05) > 0.5 ? 1 : 0;
    drawHiResFernCluster(ctx, fx, fy, sway);
  }

  // Chewed alpine grass & stray cow hoofprints near overlook when Missing Cow quest is active
  if (questActive) {
    for (const [cx, cy] of [
      [356, 256],
      [376, 248],
      [392, 254],
    ]) {
      hpx(ctx, cx, cy, 8, 4, '#7D9E4A');
      hpx(ctx, cx + 2, cy - 2, 2, 2, '#A5C76A');
    }
  }

  // Crisp downward directional chevron at south trail exit (cx512 = 256)
  const pulse = Math.round(Math.sin(timeSec * 3.8) * 3);
  const ay = 360 + pulse;
  const arrowBg = southHighlighted ? '#FFE47D' : '#F4DFB6';
  const outline = '#3B1E0D';
  hpx(ctx, 246, ay - 6, 20, 4, outline);
  hpx(ctx, 248, ay - 2, 16, 4, outline);
  hpx(ctx, 250, ay + 2, 12, 4, outline);
  hpx(ctx, 254, ay + 6, 4, 4, outline);
  hpx(ctx, 248, ay - 4, 16, 2, arrowBg);
  hpx(ctx, 250, ay - 2, 12, 4, arrowBg);
  hpx(ctx, 252, ay + 2, 8, 2, arrowBg);
  hpx(ctx, 254, ay + 4, 4, 2, arrowBg);

  // Subtle warm mineral steam wisp & upward directional chevron at north-east hot spring path (cx512 = 436)
  const hsSteamY = 114 - (Math.floor(timeSec * 8) % 8);
  hpx(ctx, 430, hsSteamY, 10, 3, 'rgba(232, 250, 255, 0.45)');
  const hay = 132 - pulse;
  const hsBg = hotspringHighlighted ? '#FFE47D' : '#F4DFB6';
  hpx(ctx, 434, hay - 8, 4, 4, outline);
  hpx(ctx, 430, hay - 4, 12, 4, outline);
  hpx(ctx, 428, hay, 16, 4, outline);
  hpx(ctx, 426, hay + 4, 20, 4, outline);
  hpx(ctx, 434, hay - 6, 4, 2, hsBg);
  hpx(ctx, 432, hay - 4, 8, 2, hsBg);
  hpx(ctx, 430, hay - 2, 12, 4, hsBg);
  hpx(ctx, 428, hay + 2, 16, 2, hsBg);
}

function drawFirewoodAndChoppingStump(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  highlighted: boolean
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);

  hBlob(ctx, cx, baseY + 1, 28, 6, 'rgba(20, 16, 12, 0.34)');
  // Shingled lean-to woodshed rack
  hRect(ctx, cx - 26, baseY - 30, 32, 28, '#5E3318', '#2C1408');
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const lx = cx - 22 + col * 8;
      const ly = baseY - 22 + row * 8;
      hpx(ctx, lx, ly, 8, 6, highlighted ? '#EBD0A4' : '#D9B684');
      hpx(ctx, lx + 2, ly + 2, 4, 2, '#9E683B');
      hpx(ctx, lx + 3, ly + 2, 2, 1, '#6E4220'); // inner growth pith
      hpx(ctx, lx, ly + 6, 8, 2, '#59341B'); // dark bark seam
    }
  }
  // Sloped cedar shingle canopy
  hpx(ctx, cx - 28, baseY - 36, 36, 6, '#4B2814');
  hpx(ctx, cx - 26, baseY - 34, 32, 2, '#844D2E');

  // Ringed oak chopping stump & wedged woodcutter's axe
  hRect(ctx, cx + 10, baseY - 14, 16, 14, '#7F4926', '#33190B');
  hpx(ctx, cx + 12, baseY - 14, 12, 4, '#DFBA88');
  hpx(ctx, cx + 16, baseY - 13, 4, 2, '#B8844F');
  hpx(ctx, cx + 16, baseY - 20, 6, 6, '#9BA9B5');
  hpx(ctx, cx + 18, baseY - 20, 2, 4, '#DCE6EE');
  hpx(ctx, cx + 18, baseY - 32, 4, 14, '#B57B48');
  hpx(ctx, cx + 18, baseY - 32, 2, 12, '#D3975E');

  // Scattered split woodchips around chopping block
  hpx(ctx, cx + 4, baseY - 2, 4, 2, '#D5B07F');
  hpx(ctx, cx + 26, baseY - 4, 4, 2, '#DFBA88');
  hpx(ctx, cx + 8, baseY + 2, 4, 2, '#C99E6A');
}

function drawCabinSignAndLanternPost(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  lit: boolean,
  highlighted: boolean,
  timeSec: number
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);

  hBlob(ctx, cx, baseY + 1, 14, 5, 'rgba(20, 16, 12, 0.34)');
  hRect(ctx, cx - 6, baseY - 8, 12, 8, '#7E786E', '#3A3631');
  hpx(ctx, cx - 4, baseY - 6, 8, 2, '#ABA498');
  hRect(ctx, cx - 4, baseY - 50, 8, 44, '#7D4722', '#381C0C');
  hpx(ctx, cx - 2, baseY - 48, 2, 40, '#A56334');

  // Mini pitched shingle hood crowning the wooden signboard
  hpx(ctx, cx - 16, baseY - 36, 34, 4, '#3B1E0D');
  hpx(ctx, cx - 14, baseY - 38, 30, 2, '#794B3A');
  // Carved wooden signboard
  hRect(ctx, cx - 14, baseY - 32, 30, 14, highlighted ? '#F0BE76' : '#C4844A', '#381C0C');
  hpx(ctx, cx - 10, baseY - 28, 22, 2, '#FFF3D8');
  hpx(ctx, cx - 10, baseY - 24, 16, 2, '#E8CCA2');
  // Small side trail mailbox with red flag
  hRect(ctx, cx - 12, baseY - 16, 8, 8, '#566C80', '#232F3B');
  hpx(ctx, cx - 6, baseY - 18, 2, 4, '#D93B32');
  // Crossarm & faceted brass lantern
  hpx(ctx, cx - 4, baseY - 50, 18, 4, '#6A3A1B');
  const flicker = Math.sin(timeSec * 5.2) > 0 ? '#FFE885' : '#FFC44D';
  hpx(ctx, cx + 10, baseY - 46, 2, 4, '#2B2524');
  hRect(ctx, cx + 6, baseY - 42, 10, 12, lit ? flicker : '#D2E4EF', '#2B2524');
  if (lit) {
    hpx(ctx, cx + 10, baseY - 38, 2, 4, '#FFFFFF');
  }
}

export function renderMountainValleyScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: MountainValleyInteractId | null,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>> = {
    timeOfDay: 'afternoon',
    weather: 'sunny',
    dayProgress: 0.35,
  },
  questActive = false
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);
  const light = resolveEnvWithProgress(env, timeSec);
  const isLit = light.warmEveningFactor > 0.25 || env.timeOfDay === 'sunset' || env.timeOfDay === 'night';

  drawMountainValleyBackgroundAndMeadow(
    ctx,
    env,
    timeSec,
    nearTargetId === 'south_trail',
    nearTargetId === 'north_hotspring',
    questActive
  );
  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'mountain_valley', player, env, timeSec);
    drawOutdoorSkyBirdShadows(ctx, 'mountain_valley', env, timeSec);
    drawStreetLaneExitMarker(ctx, 'left', timeSec, nearTargetId === 'west_deep_forest');
  });

  // Stray cow hoofprints & glinting cowbell ribbon leading west toward Deep Forest when quest is active
  if (questActive) {
    for (const [hx, hy] of [
      [304, 256],
      [328, 248],
      [356, 244],
      [380, 250],
      [238, 246],
      [196, 242],
      [152, 238],
      [110, 230],
      [72, 224],
      [34, 220],
    ]) {
      hpx(ctx, hx, hy, 4, 2, '#4A311B');
      hpx(ctx, hx + 4, hy + 2, 4, 2, '#4A311B');
    }
    // Dropped red ribbon tassel & nibbled clover tuft at valley_tracks (cx512 = 144, cy512 = 236)
    const tx = 144;
    const ty = 236;
    if (nearTargetId === 'valley_tracks') {
      hBlob(ctx, tx, ty, 12, 5, 'rgba(255, 228, 125, 0.36)');
    }
    hpx(ctx, tx - 6, ty - 2, 6, 3, '#6F9942');
    hpx(ctx, tx + 2, ty - 3, 6, 3, '#D93B32');
    hpx(ctx, tx + 6, ty - 2, 3, 3, '#F2C85B');
    if (Math.sin(timeSec * 4.5) > 0.15) {
      hpx(ctx, tx + 7, ty - 4, 2, 2, '#FFF9D2');
    }
  }

  // Valley overlook fence on lower-right cliff edge
  drawHiResFenceRun(ctx, 196, 240, 122);

  const props: Array<{ y: number; draw: () => void }> = [
    { y: 54, draw: () => drawHiResPineTree(ctx, 22, 54, timeSec) },
    { y: 56, draw: () => drawHiResRedMapleTree(ctx, 54, 56, timeSec) },
    { y: 56, draw: () => drawHiResPineTree(ctx, 198, 54, timeSec) },
    { y: 58, draw: () => drawHiResMountainBoulder(ctx, 38, 58, 6, 4, true) },
    { y: 60, draw: () => drawHiResPineTree(ctx, 236, 58, timeSec) },
    { y: 56, draw: () => drawHiResMountainBoulder(ctx, 206, 56, 5, 3, true) },
    {
      y: 84,
      draw: () =>
        drawMountainWoodenCabinExterior(
          ctx,
          env,
          timeSec,
          nearTargetId === 'wang_cabin_door'
        ),
    },
    {
      y: 86,
      draw: () =>
        drawFirewoodAndChoppingStump(ctx, 64, 86, nearTargetId === 'firewood_pile'),
    },
    {
      y: 88,
      draw: () =>
        drawCabinSignAndLanternPost(
          ctx,
          188,
          88,
          isLit,
          nearTargetId === 'mail_lantern_post',
          timeSec
        ),
    },
    { y: 120, draw: () => drawHiResPineTree(ctx, 24, 120, timeSec) },
    { y: 162, draw: () => drawHiResRedMapleTree(ctx, 28, 162, timeSec) },
    { y: 166, draw: () => drawHiResPineTree(ctx, 236, 166, timeSec) },
    {
      y: 178,
      draw: () => {
        for (let bx = 18; bx < 104; bx += 22) {
          drawHiResShrubCluster(ctx, bx, 180, 10, 5, bx % 44 === 18);
        }
        for (let bx = 152; bx < 244; bx += 22) {
          drawHiResShrubCluster(ctx, bx, 180, 10, 5, bx % 44 === 152);
        }
      },
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawPlayer(ctx, player, timeSec)),
    },
  ];
  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, timeSec);
    drawParticles(ctx, particles);
    drawCourtyardWeatherAndTime(ctx, env, timeSec, 'mountain_valley');
  });

  if (isLit) {
    drawRadialGlowSprite(
      ctx,
      386,
      138,
      68,
      [
        { offset: 0, r: 255, g: 214, b: 114, a: 0.36 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      light.warmEveningFactor,
      4
    );
  }

  if (nearTargetId) {
    const spot = MOUNTAIN_VALLEY_INTERACTABLES.find((s) => s.id === nearTargetId);
    if (spot) {
      withLogicalScale(ctx, () =>
        drawPromptBubble(
          ctx,
          spot.x * TILE_SIZE,
          spot.y * TILE_SIZE + spot.promptYOffset,
          timeSec
        )
      );
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * High-Res (512×384) Mountain Wooden Cabin Interior (王教练木屋 · 室内)
 */
function drawWangCabinArchitecture(ctx: CanvasRenderingContext2D, timeSec: number) {
  drawCachedLayer(
    ctx,
    'wang_cabin_arch_v1',
    HI_W,
    HI_H,
    'v1',
    (offCtx) => {
      // 5-tone Stardew velvet-moss layering with lichen flecks & occasional woodland spore stalks (青苔层次)
      const drawMossPatch = (mx: number, my: number, w: number, h: number, seed = 0) => {
        hpx(offCtx, mx, my, w, h, '#193617');
        hpx(offCtx, mx + 1, my, Math.max(2, w - 2), Math.max(2, h - 1), '#2D5E26');
        hpx(offCtx, mx + 1 + (seed % 2), my, Math.max(2, Math.floor(w * 0.7)), Math.max(1, h - 2), '#4A8639');
        hpx(offCtx, mx + 2 + (seed % 2), my, Math.max(1, Math.floor(w * 0.48)), 2, '#76BA54');
        if (w >= 7) {
          hpx(offCtx, mx + 2 + ((seed * 3) % Math.max(2, w - 4)), my + 1, 2, 1, '#A6D48A');
        }
        if (seed % 3 === 0 && w >= 8) {
          hpx(offCtx, mx + Math.floor(w * 0.5), my - 2, 1, 2, '#64A64B');
          hpx(offCtx, mx + Math.floor(w * 0.5), my - 3, 1, 1, '#DFBA5C');
        }
      };

      // Cut-away outer log cabin shell & corner end-grain cross-sections
      hpx(offCtx, 0, 0, HI_W, HI_H, '#281309');
      for (let ly = 12; ly < 352; ly += 16) {
        hpx(offCtx, 6, ly, 20, 12, '#5A3117');
        hpx(offCtx, 8, ly + 2, 16, 8, '#8E532A');
        hpx(offCtx, 10, ly + 4, 10, 4, '#C4834F');
        hpx(offCtx, 12, ly + 5, 4, 2, '#7D4722');

        hpx(offCtx, HI_W - 26, ly, 20, 12, '#5A3117');
        hpx(offCtx, HI_W - 24, ly + 2, 16, 8, '#8E532A');
        hpx(offCtx, HI_W - 20, ly + 4, 10, 4, '#C4834F');
        hpx(offCtx, HI_W - 16, ly + 5, 4, 2, '#7D4722');

        if (ly === 28 || ly === 76 || ly === 140 || ly === 204 || ly === 268 || ly === 316) {
          drawMossPatch(6, ly + 8, 11, 5, ly);
          hpx(offCtx, 15, ly + 10, 4, 3, '#3F7633');
          hpx(offCtx, 11, ly + 12, 3, 2, '#64A64B');
        }
        if (ly === 44 || ly === 92 || ly === 156 || ly === 220 || ly === 284 || ly === 332) {
          drawMossPatch(HI_W - 18, ly + 8, 11, 5, ly + 1);
          hpx(offCtx, HI_W - 21, ly + 10, 4, 3, '#4A8639');
          hpx(offCtx, HI_W - 14, ly + 12, 3, 2, '#76BA54');
        }
      }
      // Bottom cut-away log wall framing south exit (y512: 348..384)
      hpx(offCtx, 28, 348, HI_W - 56, 32, '#482410');
      hpx(offCtx, 32, 352, HI_W - 64, 20, '#6E3D1F');
      hpx(offCtx, 32, 354, HI_W - 64, 4, '#9E5E33');
      for (const sx of [42, 94, 158, 210, 300, 356, 412, 456]) {
        drawMossPatch(sx, 349, 12, 5, sx);
        hpx(offCtx, sx + 2, 354, 6, 2, '#3D7032');
        hpx(offCtx, sx + 4, 356, 3, 2, '#76BA54');
        if (sx % 2 === 0) {
          hpx(offCtx, sx + 9, 352, 2, 3, '#A6D48A');
        }
      }

      // --- 1. North Log Wall, Molded Dado Rail & Cedar Wainscot Paneling (y512: 8..72) ---
      hpx(offCtx, 32, 8, HI_W - 64, 64, '#6E3E1F');
      for (let ly = 10; ly < 48; ly += 10) {
        hpx(offCtx, 32, ly, HI_W - 64, 2, '#A66537');
        hpx(offCtx, 32, ly + 2, HI_W - 64, 4, '#824B26');
        hpx(offCtx, 32, ly + 6, HI_W - 64, 2, '#6C3C1D');
        hpx(offCtx, 32, ly + 8, HI_W - 64, 2, '#482410');
        const gx = 48 + ((ly * 31) % 340);
        hpx(offCtx, gx, ly + 3, 18, 1, '#5F3217');
        hpx(offCtx, gx + 42, ly + 1, 14, 1, '#BF7A49');
      }
      hpx(offCtx, 32, 46, HI_W - 64, 4, '#B37342');
      hpx(offCtx, 32, 46, HI_W - 64, 1, '#D3935D');
      hpx(offCtx, 32, 50, HI_W - 64, 2, '#45220F');
      hpx(offCtx, 32, 52, HI_W - 64, 16, '#774321');
      for (let wx = 36; wx < HI_W - 36; wx += 10) {
        hpx(offCtx, wx, 52, 6, 16, wx % 20 === 16 ? '#874D28' : '#7C4623');
        hpx(offCtx, wx, 53, 1, 14, '#9B5E34');
        hpx(offCtx, wx + 6, 52, 2, 16, '#532B14');
      }
      hpx(offCtx, 32, 68, HI_W - 64, 4, '#3D1E0D');
      hpx(offCtx, 32, 68, HI_W - 64, 1, '#6C3C1D');
      hpx(offCtx, 32, 72, HI_W - 64, 4, 'rgba(20, 10, 5, 0.34)');
      hpx(offCtx, 32, 76, HI_W - 64, 2, 'rgba(20, 10, 5, 0.16)');
      for (const bx of [36, 152, 198, 304, 396, 460]) {
        drawMossPatch(bx, 68, 10, 5, bx);
      }

      // Corner & structural vertical timber pilasters + overhead ceiling ridge beam
      hpx(offCtx, 28, 8, 8, 340, '#5A3117');
      hpx(offCtx, 30, 10, 4, 336, '#8E532A');
      hpx(offCtx, HI_W - 36, 8, 8, 340, '#5A3117');
      hpx(offCtx, HI_W - 34, 10, 4, 336, '#8E532A');
      hpx(offCtx, 20, 0, HI_W - 40, 10, '#462310');
      hpx(offCtx, 24, 2, HI_W - 48, 4, '#864E29');
      hpx(offCtx, 32, 10, HI_W - 64, 2, 'rgba(18, 9, 4, 0.30)');
      for (const bx of [40, 192, 320, 468]) {
        hpx(offCtx, bx, 8, 6, 6, '#4A2611');
        hpx(offCtx, bx + 2, 8, 2, 4, '#9E5E33');
        drawMossPatch(bx - 1, 8, 5, 3, bx);
      }

      // Diagonal creeping vine runner along upper left & right log seams above art/clock
      hpx(offCtx, 106, 12, 26, 2, '#1F421B');
      hpx(offCtx, 112, 11, 5, 3, '#4A893C');
      hpx(offCtx, 122, 13, 5, 3, '#69AF52');
      hpx(offCtx, 386, 12, 24, 2, '#1F421B');
      hpx(offCtx, 392, 11, 5, 3, '#4A893C');
      hpx(offCtx, 402, 13, 4, 3, '#7BC065');

      // --- 2. Cozy Non-Blocking Wall Decor ---
      hpx(offCtx, 136, 24, 6, 2, '#3D2212');
      hpx(offCtx, 138, 26, 2, 8, '#5B3E26');
      hpx(offCtx, 134, 32, 10, 12, '#588242');
      hpx(offCtx, 136, 34, 6, 8, '#74A455');
      hpx(offCtx, 136, 42, 2, 4, '#D95B4A');
      hRect(offCtx, 146, 26, 6, 16, '#343844', '#16181E');
      hpx(offCtx, 144, 38, 10, 8, '#2A2D36');
      hpx(offCtx, 146, 40, 6, 4, '#434857');

      hRect(offCtx, 164, 18, 32, 24, '#A6693A', '#3B1E0D');
      hpx(offCtx, 166, 19, 28, 1, '#D2925B');
      hpx(offCtx, 168, 22, 24, 16, '#7DB2D9');
      hpx(offCtx, 170, 28, 20, 10, '#4A6E7A');
      hpx(offCtx, 176, 24, 8, 8, '#E8F2F8');
      hpx(offCtx, 178, 24, 4, 4, '#FFFFFF');
      hpx(offCtx, 168, 34, 24, 4, '#4C7E40');

      hRect(offCtx, 316, 20, 28, 22, '#EBD9B5', '#5C4024');
      hpx(offCtx, 320, 24, 10, 6, '#689858');
      hpx(offCtx, 328, 30, 12, 4, '#5D8FB4');
      hpx(offCtx, 322, 32, 2, 2, '#D6282B');
      hpx(offCtx, 336, 24, 2, 2, '#D6282B');

      hRect(offCtx, 360, 20, 22, 22, '#7D4824', '#2E160A');
      hpx(offCtx, 364, 24, 14, 14, '#F5E9CE');
      hpx(offCtx, 370, 25, 2, 1, '#6E4C2E');
      hpx(offCtx, 370, 36, 2, 1, '#6E4C2E');
      hpx(offCtx, 370, 26, 2, 6, '#2B1B14');

      // --- 3. Hand-Scraped Wide-Plank Spruce Floor (y512: 74..348) ---
      hpx(offCtx, 32, 74, HI_W - 64, 274, '#965E33');
      const plankTones = ['#9E6437', '#925A2F', '#A56A3B', '#985F33'];
      for (let row = 0; row * 16 + 74 < 348; row++) {
        const fy = 74 + row * 16;
        const h = Math.min(16, 348 - fy);
        hpx(offCtx, 32, fy, HI_W - 64, h, plankTones[row % plankTones.length]);
        hpx(offCtx, 32, fy, HI_W - 64, 2, '#6F3F1E');
        if (h > 4) {
          hpx(offCtx, 32, fy + 2, HI_W - 64, 2, '#B87948');
        }
        if (h > 10) {
          hpx(offCtx, 44 + ((row * 29) % 140), fy + 8, 28, 1, '#844F27');
          hpx(offCtx, 220 + ((row * 43) % 160), fy + 11, 24, 1, '#AC7040');
        }
        const stagger = (row * 34) % 68;
        for (let fx = 32 + stagger; fx < HI_W - 40; fx += 68) {
          hpx(offCtx, fx, fy + 2, 2, Math.max(2, h - 2), '#70401E');
          if (h > 10) {
            hpx(offCtx, fx + 4, fy + 5, 2, 2, '#583015');
            hpx(offCtx, fx + 4, fy + 11, 2, 2, '#583015');
          }
        }
      }
      for (const [kx, ky] of [
        [132, 130],
        [304, 178],
        [196, 242],
        [396, 290],
        [272, 314],
      ]) {
        hpx(offCtx, kx, ky, 6, 4, '#6B3D1C');
        hpx(offCtx, kx + 2, ky + 1, 2, 2, '#522C12');
      }
      for (const [pmx, pmy] of [
        [52, 120],
        [142, 326],
        [372, 326],
        [452, 200],
      ] as const) {
        hpx(offCtx, pmx, pmy, 6, 2, '#3D6E31');
        hpx(offCtx, pmx + 1, pmy, 3, 1, '#68A84E');
      }
      hpx(offCtx, 32, 74, 8, 274, 'rgba(20, 10, 5, 0.24)');
      hpx(offCtx, 40, 74, 4, 274, 'rgba(20, 10, 5, 0.12)');
      hpx(offCtx, HI_W - 40, 74, 8, 274, 'rgba(20, 10, 5, 0.24)');
      hpx(offCtx, HI_W - 44, 74, 4, 274, 'rgba(20, 10, 5, 0.12)');
      hpx(offCtx, 32, 340, HI_W - 64, 8, 'rgba(20, 10, 5, 0.22)');

      for (const [mx, my] of [
        [34, 136],
        [34, 212],
        [470, 148],
        [470, 226],
        [470, 304],
      ] as const) {
        drawMossPatch(mx, my, 8, 4, mx + my);
      }
      for (const [cx, flip] of [
        [36, 1],
        [460, -1],
      ] as const) {
        drawMossPatch(cx, 338, 16, 8, cx);
        hRect(offCtx, cx + 2, 330, 12, 10, '#8A4F2B', '#36190B');
        hpx(offCtx, cx + 1, 329, 14, 2, '#B57042');
        hpx(offCtx, cx + 3, 321, 10, 9, '#2D5E28');
        hpx(offCtx, cx + 4 + flip, 318, 7, 7, '#4F9442');
        hpx(offCtx, cx + 6 + flip, 319, 3, 4, '#83CA63');
        hpx(offCtx, cx + 1, 326, 4, 4, '#5EA54C');
        hpx(offCtx, cx + 11, 326, 4, 4, '#5EA54C');
      }

      // --- 4. Woven Alpine Kilim Rug (x512: 168..344, y512: 148..260) ---
      hpx(offCtx, 168, 150, 176, 112, 'rgba(24, 12, 8, 0.22)');
      hRect(offCtx, 168, 148, 176, 112, '#9E2C29', '#4A1512');
      hpx(offCtx, 174, 154, 164, 100, '#C24239');
      hpx(offCtx, 180, 160, 152, 88, '#E7D0A4');
      for (let rx = 184; rx <= 324; rx += 12) {
        hpx(offCtx, rx, 162, 4, 2, '#8C322A');
        hpx(offCtx, rx + 2, 161, 2, 4, '#8C322A');
        hpx(offCtx, rx, 244, 4, 2, '#8C322A');
        hpx(offCtx, rx + 2, 243, 2, 4, '#8C322A');
      }
      hpx(offCtx, 186, 166, 140, 76, '#395A52');
      hpx(offCtx, 190, 170, 132, 68, '#446A60');
      for (let d = 0; d < 22; d++) {
        hpx(offCtx, 256 - d * 2, 182 + d, d * 4, 1, '#F3E1C4');
        hpx(offCtx, 256 - d * 2, 224 - d, d * 4, 1, '#F3E1C4');
      }
      for (let d = 0; d < 14; d++) {
        hpx(offCtx, 256 - d * 2, 190 + d, d * 4, 1, '#C44539');
        hpx(offCtx, 256 - d * 2, 216 - d, d * 4, 1, '#C44539');
      }
      for (let d = 0; d < 8; d++) {
        hpx(offCtx, 256 - d * 2, 196 + d, d * 4, 1, '#E6B966');
        hpx(offCtx, 256 - d * 2, 210 - d, d * 4, 1, '#E6B966');
      }
      for (let fy = 152; fy < 256; fy += 4) {
        hpx(offCtx, 164, fy, 4, 2, '#EFE2C6');
        hpx(offCtx, 344, fy, 4, 2, '#EFE2C6');
      }
    },
    { alpha: false }
  );

  // Dynamic ticking clock hand + gently swaying meandering ivy vines
  const tickSec = Math.floor(timeSec) % 2 === 0;
  hpx(ctx, 370, 30, tickSec ? 6 : 4, 2, '#A62828');

  const beamSway = Math.round(Math.sin(timeSec * 1.6) * 0.6);
  const drawInteriorVineTrail = (
    vx: number,
    vy: number,
    drop: number,
    blossom: boolean,
    blossomCol = '#FFF3CB',
    driftDir = 1
  ) => {
    let curX = vx;
    for (let dy = 0; dy < drop; dy += 2) {
      if (dy % 6 === 4) {
        curX += dy % 12 === 4 ? driftDir : -driftDir;
      }
      const swayShift = dy > 8 ? beamSway : 0;
      hpx(ctx, curX + swayShift, vy + dy, 1, 2, '#1C3C18');
      if (dy % 4 === 0) {
        const leafSide = (dy / 4) % 2 === 0 ? -2 : 1;
        hpx(ctx, curX + leafSide + swayShift, vy + dy, 4, 3, '#224A1E');
        hpx(ctx, curX + leafSide + swayShift + 1, vy + dy, 3, 2, '#438136');
        hpx(ctx, curX + leafSide + swayShift + 1, vy + dy, 2, 1, '#71B954');
        hpx(ctx, curX + leafSide + swayShift + 2, vy + dy, 1, 1, '#98DB6F');
      }
      if (dy === 6 || dy === 14) {
        const tx = curX + (dy === 6 ? -driftDir * 2 : driftDir * 2) + swayShift;
        hpx(ctx, tx, vy + dy + 1, 2, 1, '#4A893C');
        hpx(ctx, tx + (dy === 6 ? -1 : 2), vy + dy + 2, 1, 1, '#79BE5B');
      }
    }
    if (blossom) {
      hpx(ctx, curX + beamSway, vy + drop - 2, 2, 2, blossomCol);
      hpx(ctx, curX + beamSway, vy + drop - 2, 1, 1, '#FFF9DF');
    }
  };
  for (const [vx, vy, drop, bl, col, dir] of [
    [44, 8, 16, true, '#FFF3CB', 1],
    [54, 8, 12, false, '#FFF3CB', -1],
    [66, 8, 14, true, '#F27C88', 1],
    [78, 8, 10, false, '#FFF3CB', -1],
    [114, 10, 11, true, '#FFE084', 1],
    [126, 10, 8, false, '#FFF3CB', -1],
    [198, 8, 14, true, '#FFF3CB', 1],
    [206, 8, 10, false, '#FFF3CB', -1],
    [214, 8, 13, true, '#FFE084', 1],
    [298, 8, 12, true, '#FFE084', -1],
    [306, 8, 15, false, '#FFF3CB', 1],
    [314, 8, 10, true, '#F27C88', -1],
    [390, 10, 11, true, '#FFF3CB', 1],
    [408, 8, 12, false, '#FFF3CB', -1],
    [422, 8, 16, true, '#FFF3CB', 1],
    [438, 8, 13, true, '#F27C88', -1],
    [454, 8, 11, false, '#FFF3CB', 1],
    [32, 16, 24, false, '#FFF3CB', 1],
    [36, 38, 18, true, '#FFF3CB', -1],
    [31, 112, 18, true, '#FFE084', 1],
    [32, 174, 20, false, '#FFF3CB', 1],
    [34, 278, 36, true, '#FFF3CB', 1],
    [474, 16, 24, true, '#FFF3CB', -1],
    [470, 40, 18, false, '#FFF3CB', 1],
    [474, 116, 20, true, '#F27C88', -1],
    [472, 188, 18, false, '#FFF3CB', -1],
    [474, 260, 22, true, '#FFE084', -1],
    [470, 286, 32, true, '#FFF3CB', -1],
  ] as const) {
    drawInteriorVineTrail(vx, vy, drop, bl, col, dir);
  }
}

function drawWangCabinMountainWindow(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number,
  highlighted: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const skyTop = rgbStr(
    mixPhaseRgb(light.weights, [142, 188, 224], [116, 178, 234], [206, 120, 112], [20, 32, 66])
  );
  const skyBot = rgbStr(
    mixPhaseRgb(light.weights, [238, 212, 180], [182, 222, 246], [244, 168, 110], [34, 52, 94])
  );
  const peakCol = rgbStr(
    mixPhaseRgb(light.weights, [96, 122, 152], [86, 122, 156], [116, 78, 96], [36, 52, 88])
  );
  const snowCol = rgbStr(
    mixPhaseRgb(light.weights, [238, 236, 244], [244, 250, 255], [246, 208, 190], [112, 130, 168])
  );
  const treeCol = rgbStr(
    mixPhaseRgb(light.weights, [58, 92, 64], [54, 96, 62], [68, 56, 64], [20, 34, 42])
  );

  // Turned wooden curtain rod with brass rings, finials & twining ivy garland (y512: 12..18)
  hpx(ctx, 216, 14, 80, 4, '#5A2E14');
  hpx(ctx, 218, 14, 76, 1, '#9E5E33');
  hpx(ctx, 214, 13, 4, 5, '#D9A74E');
  hpx(ctx, 294, 13, 4, 5, '#D9A74E');
  for (const ringX of [228, 234, 276, 282]) {
    hpx(ctx, ringX, 13, 2, 5, '#D9A74E');
  }
  // Twining leafy vine along curtain rod connecting left wall to hanging right basket
  hpx(ctx, 222, 13, 66, 2, '#244A20');
  for (let rx = 224; rx <= 284; rx += 10) {
    hpx(ctx, rx, 11, 5, 3, '#3E7734');
    hpx(ctx, rx + 1, 12, 3, 2, '#6AB352');
    hpx(ctx, rx + 4, 15, 4, 3, '#4E8D3E');
    if (rx === 244 || rx === 264) {
      hpx(ctx, rx + 2, 11, 2, 2, '#FFF3CB');
    }
  }

  // Outer molded timber casing (cx512 = 256, x512: 220..292, y512: 18..64)
  hRect(ctx, 220, 18, 72, 46, highlighted ? '#B87644' : '#7D4824', '#33190B');
  hpx(ctx, 222, 19, 68, 2, '#AC6C3A'); // upper mitered molding highlight
  hpx(ctx, 222, 19, 2, 2, '#E5B454'); // carved brass frame corner rivets
  hpx(ctx, 288, 19, 2, 2, '#E5B454');
  hpx(ctx, 224, 22, 64, 38, '#3B1D0D'); // recessed frame rabbet
  ctx.fillStyle = getCachedLinearGradient(
    ctx,
    `wc_win_${skyTop}_${skyBot}`,
    0,
    24,
    0,
    58,
    [
      [0, skyTop],
      [1, skyBot],
    ]
  );
  ctx.fillRect(226, 24, 60, 34);

  // Layered snow-dusted mountain ridges & alpine pine tops outside glass
  for (let pxX = 0; pxX < 60; pxX += 2) {
    const hFar = 14 + Math.round(Math.sin(pxX * 0.12) * 6 + (pxX > 20 && pxX < 40 ? 6 : 0));
    hpx(ctx, 226 + pxX, 58 - hFar, 2, hFar, peakCol);
    if (hFar >= 18) {
      hpx(ctx, 226 + pxX, 58 - hFar, 2, 4, snowCol);
    }
    const hPine = 6 + ((pxX * 3) % 6);
    hpx(ctx, 226 + pxX, 58 - hPine, 2, hPine, treeCol);
  }
  if (light.nightFactor > 0.3) {
    hpx(ctx, 240, 30, 2, 2, '#FFF6D0');
    hpx(ctx, 272, 28, 2, 2, '#FFF6D0');
    hpx(ctx, 250, 28, 1, 1, '#E8F2FF');
  }
  if (env.weather === 'rainy') {
    for (let r = 0; r < 6; r++) {
      const rx = 232 + ((r * 13 + Math.floor(timeSec * 24)) % 48);
      const ry = 26 + ((r * 9 + Math.floor(timeSec * 44)) % 26);
      hpx(ctx, rx, ry, 1, 4, 'rgba(210, 236, 255, 0.68)');
    }
  }

  // Diagonal subtle window glass sheen
  hpx(ctx, 236, 27, 4, 8, 'rgba(255, 255, 255, 0.16)');
  hpx(ctx, 254, 27, 4, 8, 'rgba(255, 255, 255, 0.16)');
  hpx(ctx, 272, 27, 4, 8, 'rgba(255, 255, 255, 0.16)');

  // Fine crisp 3×2 lattice wooden mullions/muntins + carved corner fretwork brackets (木屋窗棂细节)
  // Scalloped cream crochet valance lace tucked under top window transom
  hpx(ctx, 232, 23, 48, 1, '#B68B56');
  for (let vx = 233; vx < 278; vx += 4) {
    hpx(ctx, vx, 24, 3, 2, '#F7EAD0');
    hpx(ctx, vx + 1, 24, 1, 1, '#DFC492');
    hpx(ctx, vx + 1, 26, 2, 1, '#E8D2A6');
  }
  // Carved timber arch spandrel brackets inside upper pane corners of all 3 lights
  for (const bx of [226, 248, 268]) {
    hpx(ctx, bx, 24, 4, 2, '#5C3116');
    hpx(ctx, bx, 26, 2, 2, '#5C3116');
  }
  for (const bx of [241, 261, 282]) {
    hpx(ctx, bx, 24, 4, 2, '#5C3116');
    hpx(ctx, bx + 2, 26, 2, 2, '#5C3116');
  }

  // Swaying hanging ornaments suspended inside the 3 upper window panes (精致像素窗棂挂饰)
  const chimeSway = Math.round(Math.sin(timeSec * 2.1) * 0.8);
  const prismSway = Math.round(Math.sin(timeSec * 2.4 + 1.1) * 0.8);
  // Left upper pane: brass alpine bell & dangling cream feather chime
  hpx(ctx, 238, 25, 1, 3, '#4A2B14');
  hpx(ctx, 236 + chimeSway, 28, 5, 2, '#8F5A2B');
  hpx(ctx, 237 + chimeSway, 29, 3, 4, '#E5B454');
  hpx(ctx, 236 + chimeSway, 32, 5, 1, '#F2C94C');
  hpx(ctx, 238 + chimeSway, 30, 1, 2, '#FFF7CC');
  hpx(ctx, 238 + chimeSway, 33, 1, 4, '#F5E7C8');
  hpx(ctx, 239 + chimeSway, 35, 1, 2, '#D98C45');

  // Center upper pane: lush dried herb, pinecone & crimson-berry wreath with double ribbon tails
  hpx(ctx, 256, 25, 1, 2, '#4A2B14');
  hpx(ctx, 252 + chimeSway, 27, 9, 8, '#265322');
  hpx(ctx, 253 + chimeSway, 28, 7, 6, '#589D45');
  hpx(ctx, 254 + chimeSway, 29, 5, 4, '#7CC45E');
  hpx(ctx, 255 + chimeSway, 29, 3, 3, skyTop); // open wreath center showing mountain sky
  hpx(ctx, 253 + chimeSway, 28, 1, 1, '#FFE084'); // dried marigold
  hpx(ctx, 259 + chimeSway, 30, 1, 1, '#E24642'); // rosehip berry
  hpx(ctx, 254 + chimeSway, 33, 5, 2, '#D92E2E'); // crimson ribbon bow
  hpx(ctx, 254 + chimeSway, 35, 2, 2, '#A61E1C');
  hpx(ctx, 257 + chimeSway, 35, 2, 2, '#A61E1C');

  // Right upper pane: faceted stained-glass diamond sun-catcher prism & crystal drop
  hpx(ctx, 273, 25, 1, 3, '#4A2B14');
  hpx(ctx, 271 + prismSway, 28, 5, 5, '#D9A74E'); // brass diamond bezel
  hpx(ctx, 272 + prismSway, 28, 3, 2, '#6CE0F4');
  hpx(ctx, 272 + prismSway, 30, 2, 2, '#7CE08A');
  hpx(ctx, 274 + prismSway, 30, 1, 2, '#FFE46E');
  hpx(ctx, 273 + prismSway, 29, 1, 1, '#FFFFFF');
  hpx(ctx, 273 + prismSway, 33, 1, 4, '#6CE0F4');
  hpx(ctx, 273 + prismSway, 36, 1, 1, '#FFFFFF');

  // Two vertical mullions (x512=245, 265) + 1 horizontal crossbar (y512=40) with sunlit bevels & brass rosettes
  hpx(ctx, 245, 24, 3, 34, '#4B2711');
  hpx(ctx, 245, 24, 1, 34, '#9E5E33');
  hpx(ctx, 265, 24, 3, 34, '#4B2711');
  hpx(ctx, 265, 24, 1, 34, '#9E5E33');
  hpx(ctx, 226, 40, 60, 3, '#4B2711');
  hpx(ctx, 226, 40, 60, 1, '#9E5E33');
  hpx(ctx, 245, 40, 3, 3, '#E5B454');
  hpx(ctx, 246, 41, 1, 1, '#FFF4C2');
  hpx(ctx, 265, 40, 3, 3, '#E5B454');
  hpx(ctx, 266, 41, 1, 1, '#FFF4C2');

  // Tied-back crimson plaid linen curtains framing inside edges of window + brass tie-back pins
  for (const [cx, foldDir] of [
    [226, 1],
    [278, -1],
  ] as const) {
    hpx(ctx, cx, 22, 8, 36, '#B8332E');
    hpx(ctx, cx + (foldDir > 0 ? 2 : 1), 24, 2, 32, '#D9574A');
    hpx(ctx, cx + (foldDir > 0 ? 5 : 4), 24, 2, 32, '#96221F');
    hpx(ctx, cx, 42, 8, 2, '#F2D29B'); // brass/linen curtain sash tie
    hpx(ctx, cx + (foldDir > 0 ? 6 : 0), 42, 2, 2, '#D9A74E');
  }

  // Deep oak window sill with mossy patina, terracotta pothos planter, mossy terrarium & brass compass
  hRect(ctx, 216, 62, 80, 6, '#A26336', '#3B1E0D');
  hpx(ctx, 220, 62, 72, 2, '#CE8B57');
  hpx(ctx, 232, 65, 6, 2, '#4E8D3E'); // subtle moss fleck on aged oak sill
  hpx(ctx, 262, 66, 8, 2, '#3D7032');
  // Left terracotta pot & overflowing cascading pothos vines draping onto cedar wainscot
  hpx(ctx, 220, 56, 10, 7, '#B55B3D');
  hpx(ctx, 219, 55, 12, 2, '#D67C5B'); // pot rim
  hpx(ctx, 221, 58, 8, 4, '#8A3B23');
  hpx(ctx, 220, 61, 4, 2, '#539342'); // mossy base glaze on clay pot
  hpx(ctx, 221, 49, 8, 7, '#35682D');
  hpx(ctx, 223, 47, 5, 6, '#5AA048');
  hpx(ctx, 224, 48, 2, 3, '#88CD64');
  // Cascading vine strands with curled tendrils over sill onto wall wainscot
  hpx(ctx, 219, 56, 2, 23, '#264E22');
  hpx(ctx, 217, 59, 4, 3, '#4A883D');
  hpx(ctx, 220, 64, 4, 3, '#69AF52');
  hpx(ctx, 217, 69, 4, 3, '#4A883D');
  hpx(ctx, 215, 71, 2, 1, '#7BC065'); // tiny vine tendril curl
  hpx(ctx, 219, 75, 4, 3, '#88CD64');
  hpx(ctx, 226, 59, 2, 18, '#264E22');
  hpx(ctx, 225, 63, 4, 3, '#5AA048');
  hpx(ctx, 228, 66, 2, 1, '#88CD64');
  hpx(ctx, 226, 69, 3, 3, '#7BC065');
  hpx(ctx, 227, 74, 2, 2, '#FFF3CB'); // tiny white blossom tip

  // Hanging woven cedar basket planter from right curtain rod finial with trailing ivy (藤蔓植物纹理)
  hpx(ctx, 294, 18, 1, 7, '#5C3A21');
  hpx(ctx, 290, 25, 9, 5, '#9E6134');
  hpx(ctx, 291, 26, 7, 2, '#C4834F');
  hpx(ctx, 289, 21, 11, 5, '#35682D');
  hpx(ctx, 291, 20, 7, 4, '#5AA048');
  hpx(ctx, 293, 21, 2, 2, '#FFF3CB');
  hpx(ctx, 291, 29, 2, 21, '#264E22');
  hpx(ctx, 295, 29, 2, 26, '#264E22');
  hpx(ctx, 289, 34, 4, 3, '#4A883D');
  hpx(ctx, 294, 38, 4, 3, '#69AF52');
  hpx(ctx, 290, 44, 3, 3, '#88CD64');
  hpx(ctx, 295, 48, 4, 3, '#4A883D');
  hpx(ctx, 298, 50, 2, 1, '#8BD068');
  hpx(ctx, 296, 53, 2, 2, '#F2889B');

  // Climbing top-left frame ivy sprig descending from curtain rod finial
  hpx(ctx, 216, 16, 2, 24, '#264E22');
  hpx(ctx, 214, 20, 4, 3, '#4A883D');
  hpx(ctx, 218, 25, 4, 3, '#69AF52');
  hpx(ctx, 215, 31, 4, 3, '#5AA048');
  hpx(ctx, 217, 37, 3, 3, '#88CD64');
  hpx(ctx, 223, 18, 4, 3, '#5AA048');

  // Miniature mossy glass terrarium jar & brass compass on right window sill
  hRect(ctx, 270, 54, 8, 9, '#C8EAF5', '#4B6775');
  hpx(ctx, 271, 53, 6, 2, '#8F582C'); // cork stopper
  hpx(ctx, 271, 59, 6, 3, '#3F7633'); // moss cushion inside jar
  hpx(ctx, 272, 57, 4, 3, '#72B957'); // tiny fern sprout
  hpx(ctx, 280, 59, 6, 4, '#D9A74E');
  hpx(ctx, 282, 60, 2, 2, '#FFF5C4');

  // Stardew-style sunlit/moonlit shaft with 3-pane mullion shadow stripes & twinkling dust motes (像素光影)
  ctx.save();
  const beamShift = light.windowBeamShiftX * 2;
  const beamLen = light.windowBeamLength * 2;
  const paneCols: ReadonlyArray<readonly [number, number]> = [
    [228, 244],
    [248, 264],
    [268, 284],
  ];
  for (const [x0, x1] of paneCols) {
    ctx.fillStyle = rgbaStr(light.windowBeamRgb, light.windowBeamAlpha * 0.92);
    ctx.beginPath();
    ctx.moveTo(x0, 68);
    ctx.lineTo(x1, 68);
    ctx.lineTo(x1 + beamShift, 68 + beamLen);
    ctx.lineTo(x0 + beamShift, 68 + beamLen);
    ctx.closePath();
    ctx.fill();
  }
  // Crisp horizontal mid-transom shadow bar dividing upper & lower window pane light pools
  if (light.windowBeamAlpha > 0.06 && beamLen > 40) {
    const midY = 68 + Math.round(beamLen * 0.48);
    const midShift = Math.round(beamShift * 0.48);
    ctx.fillStyle = rgbaStr(light.windowBeamRgb, light.windowBeamAlpha * 0.38);
    ctx.fillRect(228 + midShift, midY, 56, 4);
  }
  if (light.windowBeamAlpha > 0.08) {
    // Stepped pixel plank highlights where window sunlight hits spruce floorboards
    ctx.fillStyle = rgbaStr(light.windowBeamRgb, Math.min(0.45, light.windowBeamAlpha * 1.4));
    for (let sy = 80; sy < 68 + beamLen - 8; sy += 16) {
      const frac = (sy - 68) / Math.max(1, beamLen);
      const sx = Math.round(234 + beamShift * frac);
      ctx.fillRect(sx, sy, 10, 2);
      ctx.fillRect(sx + 20, sy, 12, 2);
      ctx.fillRect(sx + 40, sy, 10, 2);
    }
    // Floating pixel dust motes sparkling softly inside the beam
    ctx.fillStyle = rgbaStr(light.windowBeamRgb, Math.min(0.68, light.windowBeamAlpha * 2.4));
    for (let m = 0; m < 8; m++) {
      const mx = Math.round(
        234 + m * 7 + light.windowBeamShiftX * 0.7 + Math.sin(timeSec * 1.4 + m * 1.7) * 4
      );
      const my = Math.round(
        78 + ((timeSec * 10 + m * 18) % Math.max(24, beamLen - 14))
      );
      ctx.fillRect(mx, my, 2, 2);
    }
  }
  ctx.restore();
}

function drawWangCabinWoodstove(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  timeSec: number,
  highlighted: boolean
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);

  // Dressed fieldstone hearth pad on floor with mossy mortar seams (cx-36..cx+36, baseY-26..baseY+4)
  hRect(ctx, cx - 36, baseY - 26, 72, 30, '#6B665E', '#33302B');
  for (let hx = cx - 32; hx < cx + 32; hx += 16) {
    hpx(ctx, hx, baseY - 22, 14, 10, hx % 32 === 0 ? '#8E887E' : '#807A70');
    hpx(ctx, hx, baseY - 10, 14, 10, hx % 32 === 0 ? '#7D776E' : '#8B857B');
    hpx(ctx, hx, baseY - 22, 12, 2, '#B7B0A4');
    hpx(ctx, hx, baseY - 10, 12, 2, '#ABA498');
  }
  // Damp hearth stone moss tufts tucked along outer stone seams
  hpx(ctx, cx - 34, baseY - 12, 6, 4, '#365D28');
  hpx(ctx, cx - 33, baseY - 12, 4, 2, '#69AD52');
  hpx(ctx, cx + 26, baseY - 24, 6, 3, '#365D28');
  hpx(ctx, cx + 27, baseY - 24, 3, 2, '#7CC45E');
  // Low brass hearth fender curb
  hpx(ctx, cx - 32, baseY, 64, 2, '#C99642');
  hpx(ctx, cx - 30, baseY - 1, 60, 1, '#F2C96B');

  // Cast-iron stovepipe with riveted collar rising into ceiling
  hpx(ctx, cx - 6, 0, 12, baseY - 44, '#22242B');
  hpx(ctx, cx - 4, 0, 4, baseY - 44, '#414652');
  hpx(ctx, cx - 8, 16, 16, 4, '#343844');

  // Upright wrought-iron poker & brush stand
  hpx(ctx, cx - 30, baseY - 40, 2, 28, '#363A46');
  hpx(ctx, cx - 32, baseY - 42, 6, 2, '#C99642');

  // Cast-iron stove body & arched ember firebox
  hRect(ctx, cx - 22, baseY - 48, 44, 36, highlighted ? '#454956' : '#2C2F38', '#14161B');
  hpx(ctx, cx - 26, baseY - 50, 52, 6, '#444957');
  hpx(ctx, cx - 22, baseY - 50, 44, 2, '#6E7588');
  const flickerA = Math.sin(timeSec * 8.5) > 0;
  const flickerB = Math.cos(timeSec * 11.2) > 0;
  hpx(ctx, cx - 12, baseY - 34, 24, 16, '#1B1412');
  hpx(ctx, cx - 10, baseY - 30, 20, 10, flickerA ? '#FF7524' : '#DF4C16');
  hpx(ctx, cx - 6, baseY - 32, 12, 8, flickerB ? '#FFE470' : '#FFC648');
  hpx(ctx, cx - 4, baseY - 34, 3, 16, '#2A2C34');
  hpx(ctx, cx + 2, baseY - 34, 3, 16, '#2A2C34');

  // Simmering blue-enamel kettle with curved bail handle & steam puffs
  hRect(ctx, cx + 4, baseY - 60, 16, 10, '#3E6F8E', '#1D374A');
  hpx(ctx, cx + 6, baseY - 62, 12, 2, '#A4D4EE');
  hpx(ctx, cx + 18, baseY - 58, 4, 4, '#3E6F8E');
  hpx(ctx, cx + 8, baseY - 66, 8, 4, '#2B4C63');
  const steamOffset = Math.round((timeSec * 16) % 10);
  hpx(ctx, cx + 12, baseY - 68 - steamOffset, 2, 4, 'rgba(245, 248, 255, 0.72)');

  // Woven birch-log & kindling basket beside stove (with subtle lichen & moss flecks on bark)
  hRect(ctx, cx + 24, baseY - 18, 18, 16, '#7A4723', '#331A0B');
  hpx(ctx, cx + 26, baseY - 14, 14, 2, '#9E6134');
  hpx(ctx, cx + 26, baseY - 24, 6, 8, '#EFE7D6');
  hpx(ctx, cx + 34, baseY - 22, 6, 6, '#E3D5BE');
  hpx(ctx, cx + 28, baseY - 22, 2, 2, '#5A3A22');
  hpx(ctx, cx + 35, baseY - 21, 3, 2, '#5B9847');
}

function drawWangCabinMapDesk(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  timeSec: number,
  highlighted: boolean
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);

  hpx(ctx, cx - 38, baseY - 4, 76, 8, 'rgba(22, 12, 8, 0.30)');
  // Turned oak legs & right-side filing drawer bank with brass pulls
  hpx(ctx, cx - 34, baseY - 22, 8, 22, '#5A3117');
  hpx(ctx, cx + 26, baseY - 22, 8, 22, '#5A3117');
  hRect(ctx, cx + 14, baseY - 22, 20, 18, '#754120', '#381B0C');
  hpx(ctx, cx + 22, baseY - 18, 4, 2, '#E5B95C');
  hpx(ctx, cx + 22, baseY - 10, 4, 2, '#E5B95C');

  hRect(ctx, cx - 36, baseY - 40, 72, 22, highlighted ? '#BD7B47' : '#9B5F32', '#3B1E0D');
  hpx(ctx, cx - 32, baseY - 38, 64, 6, highlighted ? '#D6955D' : '#B57441');

  // Detailed mountain valley topographic map + red route pins + pocket compass
  hRect(ctx, cx - 26, baseY - 38, 36, 18, '#F3E3C2', '#6E5032');
  hpx(ctx, cx - 22, baseY - 34, 12, 4, '#629354');
  hpx(ctx, cx - 10, baseY - 30, 14, 2, '#5386AE');
  hpx(ctx, cx - 18, baseY - 28, 2, 2, '#D82E2E');
  hpx(ctx, cx + 2, baseY - 34, 2, 2, '#D82E2E');
  hpx(ctx, cx + 6, baseY - 28, 4, 4, '#D9A74E');

  // Hurricane oil lamp with brass font, glass chimney & warm flame + red ceramic camp mug
  const pulse = Math.sin(timeSec * 5.4) > 0 ? '#FFE985' : '#FFC44D';
  hRect(ctx, cx + 16, baseY - 42, 10, 6, '#C98A3A', '#3B1E0D');
  hRect(ctx, cx + 18, baseY - 52, 6, 10, '#DDF0FA', '#4D5C6E');
  hpx(ctx, cx + 20, baseY - 50, 2, 6, pulse);
  hRect(ctx, cx - 32, baseY - 32, 6, 8, '#C83B38', '#421814');
  hpx(ctx, cx - 31, baseY - 31, 4, 1, '#F29A8C');

  // Spindle-back cushioned oak desk stool
  hRect(ctx, cx - 8, baseY - 8, 16, 10, '#8E5329', '#3B1E0D');
  hpx(ctx, cx - 6, baseY - 8, 12, 4, '#B9473A');
}

function drawWangCabinGearRack(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  highlighted: boolean
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);

  // Tall wooden pegboard panel & top gear shelf
  hRect(ctx, cx - 26, baseY - 52, 52, 22, '#6C3D1E', '#361A0A');
  hRect(ctx, cx - 28, baseY - 54, 56, 10, highlighted ? '#BD7B47' : '#9B5F32', '#3B1E0D');
  // Red-striped thermos, binoculars & strapped sage sleeping mat
  hRect(ctx, cx - 22, baseY - 66, 8, 12, '#C82B2E', '#3D1516');
  hpx(ctx, cx - 20, baseY - 68, 4, 2, '#D8DCE2');
  hpx(ctx, cx - 20, baseY - 60, 4, 2, '#F2E5C6');
  hRect(ctx, cx - 6, baseY - 62, 12, 8, '#2A2D36', '#14161C');
  hRect(ctx, cx + 12, baseY - 64, 12, 10, '#4A6E4E', '#233626');
  hpx(ctx, cx + 16, baseY - 64, 2, 10, '#7A4723');
  // Small potted trailing alpine ivy tucked beside binoculars on top gear shelf
  hpx(ctx, cx + 5, baseY - 60, 6, 6, '#B55B3D');
  hpx(ctx, cx + 4, baseY - 64, 7, 5, '#468236');
  hpx(ctx, cx + 6, baseY - 65, 4, 3, '#7BC065');
  hpx(ctx, cx + 8, baseY - 56, 2, 10, '#264E22');
  hpx(ctx, cx + 7, baseY - 51, 4, 3, '#589D45');
  hpx(ctx, cx + 9, baseY - 47, 3, 2, '#8BD068');

  // Coiled hemp climbing rope, canvas field satchel & ash walking staff
  hRect(ctx, cx - 22, baseY - 40, 14, 16, '#C7A066', '#5A3E1B');
  hpx(ctx, cx - 18, baseY - 36, 6, 8, '#6C3D1E');
  hRect(ctx, cx - 2, baseY - 38, 12, 14, '#647C4E', '#2A3820');
  hpx(ctx, cx, baseY - 34, 8, 2, '#4A5D38');
  hpx(ctx, cx + 16, baseY - 44, 4, 40, '#6B3B1B');
  hpx(ctx, cx + 12, baseY - 46, 8, 4, '#9A5B30');

  // Slatted cedar boot tray & sturdy laced hiking boots (with subtle valley moss along boot tray)
  hRect(ctx, cx - 22, baseY - 6, 30, 6, '#734221', '#381B0C');
  hpx(ctx, cx - 23, baseY - 3, 4, 3, '#3D7032');
  hpx(ctx, cx + 6, baseY - 3, 4, 3, '#589D45');
  hRect(ctx, cx - 18, baseY - 14, 10, 10, '#4A2B1B', '#22120B');
  hpx(ctx, cx - 16, baseY - 12, 4, 2, '#8C5B3E');
  hRect(ctx, cx - 6, baseY - 14, 10, 10, '#4A2B1B', '#22120B');
  hpx(ctx, cx - 4, baseY - 12, 4, 2, '#8C5B3E');
}

function drawWangCabinBed(
  ctx: CanvasRenderingContext2D,
  cx256: number,
  baseY256: number,
  highlighted: boolean
) {
  const cx = Math.round(cx256 * 2);
  const baseY = Math.round(baseY256 * 2);

  // Flat braided bedside oval rug (walkable decorative floor layer)
  hBlob(ctx, cx + 44, baseY - 24, 10, 16, '#4F6C56');
  hBlob(ctx, cx + 44, baseY - 24, 6, 10, '#C44539');
  hBlob(ctx, cx + 44, baseY - 24, 2, 4, '#E5C68D');

  hpx(ctx, cx - 30, baseY - 4, 60, 10, 'rgba(20, 12, 8, 0.30)');
  // Hand-hewn log bed frame & four carved corner bedposts
  hRect(ctx, cx - 28, baseY - 60, 56, 60, highlighted ? '#A86738' : '#854B24', '#381B0C');
  hpx(ctx, cx - 30, baseY - 64, 6, 10, '#6B3A1B');
  hpx(ctx, cx + 24, baseY - 64, 6, 10, '#6B3A1B');
  hpx(ctx, cx - 28, baseY - 64, 4, 4, '#C7854F');
  hpx(ctx, cx + 24, baseY - 64, 4, 4, '#C7854F');
  hpx(ctx, cx - 24, baseY - 58, 48, 8, '#B57442');

  // Plump stitched cream feather pillow
  hRect(ctx, cx - 20, baseY - 50, 40, 12, '#F4EAD5', '#8C7458');
  hpx(ctx, cx - 16, baseY - 48, 32, 4, '#FFF9EB');

  // Warm crimson-and-cream tartan wool quilt + woven footboard fringe
  hRect(ctx, cx - 24, baseY - 36, 48, 32, '#B82E2E', '#4F1414');
  hpx(ctx, cx - 24, baseY - 36, 48, 6, '#E8ECEF');
  hpx(ctx, cx - 20, baseY - 26, 40, 4, '#8F1E1E');
  hpx(ctx, cx - 20, baseY - 18, 40, 2, '#E6C68D');
  hpx(ctx, cx - 8, baseY - 30, 4, 24, '#8F1E1E');
  hpx(ctx, cx + 8, baseY - 30, 4, 24, '#8F1E1E');
  hpx(ctx, cx - 24, baseY - 6, 48, 2, '#E8D5B0');
}

function drawWangCabinSouthDoor(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number,
  highlighted: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const outdoorCol = rgbStr(light.doorOpenOutdoorRgb);
  // Woven crimson & ochre runner welcome rug (x512: 226..286, y512: 332..350)
  hRect(ctx, 226, 332, 60, 18, '#A63A32', '#4D1A15');
  hpx(ctx, 232, 336, 48, 10, '#D87454');
  hpx(ctx, 240, 338, 32, 6, '#E8C58E');
  // Heavy oak door jamb, plank sill & outdoor light bleed
  hpx(ctx, 234, 348, 44, 36, '#3B1E0D');
  hpx(ctx, 238, 352, 36, 26, highlighted ? '#B57342' : '#8D5128');
  for (let dx = 244; dx <= 268; dx += 8) {
    hpx(ctx, dx, 354, 2, 22, '#5A2D14');
  }
  // Creeping mountain ivy & lush emerald moss framing the south doorway jamb (青苔与藤蔓)
  for (const [mx, my, w] of [
    [228, 349, 8],
    [276, 349, 8],
    [230, 366, 6],
    [276, 366, 6],
  ] as const) {
    hpx(ctx, mx, my, w, 4, '#274E21');
    hpx(ctx, mx + 1, my, w - 2, 2, '#539441');
    hpx(ctx, mx + 2, my, Math.max(2, w - 4), 1, '#8BD068');
  }
  hpx(ctx, 233, 353, 3, 14, '#244A20');
  hpx(ctx, 231, 356, 4, 3, '#5AA048');
  hpx(ctx, 234, 362, 3, 3, '#7BC065');
  hpx(ctx, 276, 354, 3, 12, '#244A20');
  hpx(ctx, 275, 357, 4, 3, '#5AA048');
  hpx(ctx, 277, 363, 3, 2, '#FFF3CB');
  hpx(ctx, 238, 376, 36, 4, outdoorCol);
}

export function renderWangCabinScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  wangNpc: NpcState,
  env: CabinState,
  particles: Particle[],
  nearTargetId: WangCabinInteractId | null,
  nearWangNpc: boolean,
  timeSec: number
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);
  const light = resolveEnvWithProgress(env, timeSec);

  drawWangCabinArchitecture(ctx, timeSec);
  drawWangCabinMountainWindow(ctx, env, timeSec, nearTargetId === 'mountain_window');
  drawWangCabinSouthDoor(ctx, env, timeSec, nearTargetId === 'south_door');

  const props: Array<{ y: number; draw: () => void }> = [
    {
      y: 46,
      draw: () =>
        drawWangCabinGearRack(ctx, 220, 46, nearTargetId === 'gear_rack'),
    },
    {
      y: 49,
      draw: () =>
        drawWangCabinWoodstove(ctx, 47, 49, timeSec, nearTargetId === 'woodstove'),
    },
    {
      y: 78,
      draw: () =>
        drawWangCabinMapDesk(ctx, 186, 78, timeSec, nearTargetId === 'map_desk'),
    },
    {
      y: 150,
      draw: () =>
        drawWangCabinBed(ctx, 39, 150, nearTargetId === 'bunk_bed'),
    },
    {
      y: wangNpc.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawWangCoachNpc(ctx, wangNpc, timeSec)),
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawPlayer(ctx, player, timeSec)),
    },
  ];
  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  withLogicalScale(ctx, () => drawParticles(ctx, particles));

  // Smooth interior time-of-day shading + Stardew stepped pixel hearth/lamp light pools (像素光影)
  const duskDim = mixPhaseNum(light.weights, 0.04, 0.0, 0.16, 0.42);
  if (duskDim > 0.01) {
    ctx.save();
    ctx.fillStyle = rgbaStr(
      mixPhaseRgb(light.weights, [255, 240, 210], [255, 255, 255], [140, 74, 52], [14, 22, 54]),
      duskDim
    );
    ctx.fillRect(0, 0, HI_W, HI_H);
    ctx.restore();
  }

  // Cozy woodstove & hurricane oil-lamp radial glow + stepped pixel-art light rings & floor glints
  ctx.save();
  const stoveGlowAlpha = 0.15 + 0.25 * light.warmEveningFactor;
  drawRadialGlowSprite(
    ctx,
    94,
    88,
    Math.round(132 + light.warmEveningFactor * 44),
    [
      { offset: 0, r: 255, g: 186, b: 94, a: 1 },
      { offset: 0.55, r: 255, g: 134, b: 52, a: 0.45 },
      { offset: 1, r: 255, g: 110, b: 40, a: 0 },
    ],
    stoveGlowAlpha,
    6,
    0,
    -10
  );

  const lampAlpha = 0.13 + 0.24 * light.warmEveningFactor;
  drawRadialGlowSprite(
    ctx,
    392,
    112,
    Math.round(104 + light.warmEveningFactor * 32),
    [
      { offset: 0, r: 255, g: 218, b: 122, a: 1 },
      { offset: 1, r: 255, g: 180, b: 76, a: 0 },
    ],
    lampAlpha,
    4
  );

  // Stardew-style crisp 2px-aligned stepped pixel light pools & warm furniture rim glints
  const firePulse = Math.sin(timeSec * 6.4) > 0 ? 1 : 0;
  const ringAlpha = (0.09 + 0.16 * light.warmEveningFactor).toFixed(3);
  hBlob(ctx, 94, 96, 46 + firePulse * 4, 26 + firePulse * 2, `rgba(255, 174, 74, ${ringAlpha})`);
  hBlob(ctx, 94, 98, 26 + firePulse * 2, 14, `rgba(255, 218, 118, ${ringAlpha})`);
  hBlob(ctx, 392, 114, 32, 20, `rgba(255, 224, 130, ${ringAlpha})`);
  hBlob(ctx, 392, 114, 16, 10, `rgba(255, 242, 174, ${ringAlpha})`);

  // Warm hearth amber specular glints on nearby floorboards & bedpost edges at dusk/night
  if (light.warmEveningFactor > 0.15) {
    const rimA = (0.28 * light.warmEveningFactor).toFixed(3);
    hpx(ctx, 74, 108, 18, 2, `rgba(255, 198, 102, ${rimA})`);
    hpx(ctx, 116, 124, 14, 2, `rgba(255, 178, 86, ${rimA})`);
    hpx(ctx, 104, 240, 2, 18, `rgba(255, 186, 94, ${rimA})`); // bedpost firelight rim
    hpx(ctx, 344, 142, 12, 2, `rgba(255, 220, 128, ${rimA})`); // map desk rim
  }
  // Subtle moonlit silver-blue rim glint on mountain window sill & crystal prism at night
  if (light.nightFactor > 0.25) {
    const moonA = (0.26 * light.nightFactor).toFixed(3);
    hpx(ctx, 224, 62, 64, 2, `rgba(176, 212, 255, ${moonA})`);
    hpx(ctx, 272, 28, 3, 4, `rgba(186, 238, 255, ${moonA})`);
  }
  ctx.restore();

  if (nearWangNpc) {
    withLogicalScale(ctx, () => drawNpcPrompt(ctx, wangNpc, timeSec));
  } else if (nearTargetId) {
    const spot = WANG_CABIN_INTERACTABLES.find((s) => s.id === nearTargetId);
    if (spot) {
      withLogicalScale(ctx, () =>
        drawPromptBubble(
          ctx,
          spot.x * TILE_SIZE,
          spot.y * TILE_SIZE + spot.promptYOffset,
          timeSec
        )
      );
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export function getQuestHighlightState(phase: MissingCowQuestPhase): boolean {
  return phase === 'given' || phase === 'clue_found';
}

export function isCowMissingFromPasture(phase: MissingCowQuestPhase): boolean {
  return phase === 'given' || phase === 'clue_found' || phase === 'cow_escorting';
}
