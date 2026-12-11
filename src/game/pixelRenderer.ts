import {
  CABIN_DOOR,
  getGameClockInfo,
  MAP_COLS,
  MAP_ROWS,
  TEA_CABIN_BACK_DOOR,
  TEA_CABIN_2F_BED,
  TEA_CABIN_2F_BED_RUG,
  TEA_CABIN_2F_CAT,
  TEA_CABIN_2F_CAT_TREE,
  TEA_CABIN_2F_CLOTHES_RACK,
  TEA_CABIN_2F_CURTAIN,
  TEA_CABIN_2F_DRESSING_RUG,
  TEA_CABIN_2F_FLOOR_LAMP,
  TEA_CABIN_2F_MIRROR,
  TEA_CABIN_2F_NIGHTSTAND,
  TEA_CABIN_2F_NOTEBOOK,
  TEA_CABIN_2F_READING_NOOK,
  TEA_CABIN_2F_WARDROBE,
  TEA_CABIN_CLOCK,
  TEA_CABIN_FIREPLACE,
  TEA_CABIN_GRAMOPHONE,
  TEA_CABIN_PLANTS,
  TEA_CABIN_SCREEN,
  TEA_CABIN_SHELF,
  TEA_CABIN_STAIRS,
  TEA_CABIN_TEA_SET,
  TEA_CABIN_WINDOW,
  TeaCabinPlantId,
  TeaCabinPlantItem,
  TILE_SIZE,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './cabinData';
import { drawCachedLayer, drawRadialGlowSprite } from './renderCache';
import {
  CabinState,
  CatPose,
  NpcState,
  OutfitId,
  Particle,
  PlayerState,
  SeasonType,
  TeaCabinTrackId,
} from './types';

export function px(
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

export function drawOutlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#422211'
) {
  px(ctx, x, y, w, h, outline);
  if (w > 2 && h > 2) {
    px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  }
}

export type RGB = readonly [number, number, number];

export function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

export function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function rgbStr(rgb: RGB): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

export function rgbaStr(rgb: RGB, alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp01(alpha).toFixed(3)})`;
}

export interface PhaseWeights {
  morning: number;
  afternoon: number;
  sunset: number;
  night: number;
}

export function mixPhaseRgb(
  weights: PhaseWeights,
  morning: RGB,
  afternoon: RGB,
  sunset: RGB,
  night: RGB
): RGB {
  return [
    Math.round(
      morning[0] * weights.morning +
        afternoon[0] * weights.afternoon +
        sunset[0] * weights.sunset +
        night[0] * weights.night
    ),
    Math.round(
      morning[1] * weights.morning +
        afternoon[1] * weights.afternoon +
        sunset[1] * weights.sunset +
        night[1] * weights.night
    ),
    Math.round(
      morning[2] * weights.morning +
        afternoon[2] * weights.afternoon +
        sunset[2] * weights.sunset +
        night[2] * weights.night
    ),
  ];
}

export function mixPhaseNum(
  weights: PhaseWeights,
  morning: number,
  afternoon: number,
  sunset: number,
  night: number
): number {
  return (
    morning * weights.morning +
    afternoon * weights.afternoon +
    sunset * weights.sunset +
    night * weights.night
  );
}

export interface SmoothLightingSnapshot {
  dp: number;
  weights: PhaseWeights;
  rainMix: number;
  nightFactor: number;
  warmEveningFactor: number;
  windowBeamRgb: RGB;
  windowBeamAlpha: number;
  windowBeamShiftX: number;
  windowBeamLength: number;
  windowSillRimRgb: RGB;
  windowSillRimAlpha: number;
  doorSpillRgb: RGB;
  doorSpillAlpha: number;
  doorOpenOutdoorRgb: RGB;
  doorLanternWarmth: number;
  fireplaceBoost: number;
  fireplaceNightReach: number;
}

let smoothedDayProgress = -1;
let smoothedRainMix = 0;
let lastLightFrameSec = -1;
let cachedLightSnapshot: SmoothLightingSnapshot | null = null;

function computePhaseWeights(dp: number): PhaseWeights {
  const norm = ((dp % 1) + 1) % 1;
  // Smooth dawn crossfade wrapping around midnight [0.95..1.00] -> [0.00..0.06]
  if (norm >= 0.95 || norm < 0.06) {
    const dawnT = smoothstep01(0, 0.11, norm >= 0.95 ? norm - 0.95 : norm + 0.05);
    return { morning: dawnT, afternoon: 0, sunset: 0, night: 1 - dawnT };
  }
  if (norm < 0.18) {
    return { morning: 1, afternoon: 0, sunset: 0, night: 0 };
  }
  if (norm < 0.30) {
    const t = smoothstep01(0.18, 0.30, norm);
    return { morning: 1 - t, afternoon: t, sunset: 0, night: 0 };
  }
  if (norm < 0.50) {
    return { morning: 0, afternoon: 1, sunset: 0, night: 0 };
  }
  if (norm < 0.61) {
    const t = smoothstep01(0.50, 0.61, norm);
    return { morning: 0, afternoon: 1 - t, sunset: t, night: 0 };
  }
  if (norm < 0.72) {
    return { morning: 0, afternoon: 0, sunset: 1, night: 0 };
  }
  if (norm < 0.84) {
    const t = smoothstep01(0.72, 0.84, norm);
    return { morning: 0, afternoon: 0, sunset: 1 - t, night: t };
  }
  return { morning: 0, afternoon: 0, sunset: 0, night: 1 };
}

export function getSmoothLightingSnapshot(
  cabin: Pick<CabinState, 'dayProgress' | 'timeOfDay' | 'weather'>,
  timeSec: number
): SmoothLightingSnapshot {
  if (cachedLightSnapshot && timeSec === lastLightFrameSec) {
    return cachedLightSnapshot;
  }

  const targetDp =
    typeof cabin.dayProgress === 'number'
      ? ((cabin.dayProgress % 1) + 1) % 1
      : cabin.timeOfDay === 'morning'
      ? 0.1
      : cabin.timeOfDay === 'afternoon'
      ? 0.35
      : cabin.timeOfDay === 'sunset'
      ? 0.62
      : 0.88;
  const targetRain = cabin.weather === 'rainy' ? 1 : 0;

  if (smoothedDayProgress < 0 || lastLightFrameSec < 0 || Math.abs(timeSec - lastLightFrameSec) > 1.5) {
    smoothedDayProgress = targetDp;
    smoothedRainMix = targetRain;
  } else {
    const dt = Math.max(0.001, timeSec - lastLightFrameSec);
    const follow = 1 - Math.exp(-dt * 2.8);
    // Shortest circular delta on [0, 1) so manual T jumps glide smoothly forward
    const signedDelta = ((targetDp - smoothedDayProgress + 1.5) % 1) - 0.5;
    smoothedDayProgress = ((smoothedDayProgress + signedDelta * follow) % 1 + 1) % 1;
    if (Math.abs(signedDelta) < 0.0005) {
      smoothedDayProgress = targetDp;
    }
    smoothedRainMix = lerpNum(smoothedRainMix, targetRain, 1 - Math.exp(-dt * 3.4));
  }

  lastLightFrameSec = timeSec;
  const weights = computePhaseWeights(smoothedDayProgress);
  const rainMix = smoothedRainMix;

  const sunnyWindowRgb = mixPhaseRgb(
    weights,
    [255, 246, 200], // crisp dawn gold
    [255, 236, 165], // warm afternoon sunlit gold
    [255, 152, 78],  // rich tangerine-amber sunset
    [148, 188, 255]  // cool silver-indigo moonlight
  );
  const rainyWindowRgb = mixPhaseRgb(
    weights,
    [182, 212, 242],
    [168, 202, 238],
    [196, 146, 146],
    [116, 148, 212]
  );
  const windowBeamRgb = lerpRgb(sunnyWindowRgb, rainyWindowRgb, rainMix);

  const sunnyWindowAlpha = mixPhaseNum(weights, 0.22, 0.26, 0.25, 0.16);
  const rainyWindowAlpha = mixPhaseNum(weights, 0.14, 0.14, 0.13, 0.11);
  const windowBeamAlpha = lerpNum(sunnyWindowAlpha, rainyWindowAlpha, rainMix);

  const windowBeamShiftX = mixPhaseNum(weights, -4, 0, 7, 3);
  const windowBeamLength = mixPhaseNum(weights, 80, 75, 92, 81);

  const windowSillRimRgb = lerpRgb(
    mixPhaseRgb(weights, [255, 244, 198], [255, 234, 166], [255, 162, 90], [164, 202, 255]),
    [175, 208, 242],
    rainMix * 0.65
  );
  const windowSillRimAlpha = lerpNum(
    mixPhaseNum(weights, 0.42, 0.48, 0.46, 0.34),
    0.24,
    rainMix
  );

  const doorSpillRgb = lerpRgb(
    mixPhaseRgb(
      weights,
      [255, 242, 196],
      [255, 238, 178],
      [255, 160, 88],
      [136, 174, 246]
    ),
    [164, 198, 238],
    rainMix * 0.72
  );
  const doorSpillAlpha = lerpNum(
    mixPhaseNum(weights, 0.24, 0.28, 0.27, 0.18),
    0.16,
    rainMix
  );
  const doorOpenOutdoorRgb = lerpRgb(
    mixPhaseRgb(
      weights,
      [246, 242, 214],
      [255, 248, 216],
      [255, 190, 122],
      [96, 124, 186]
    ),
    [176, 202, 224],
    rainMix * 0.7
  );
  const doorLanternWarmth = clamp01(weights.sunset * 0.45 + weights.night);

  const nightFactor = clamp01(weights.night + weights.sunset * 0.35);
  const warmEveningFactor = clamp01(weights.sunset + weights.night);
  const fireplaceBoost = mixPhaseNum(weights, 0.78, 0.75, 1.24, 1.88);
  const fireplaceNightReach = clamp01(weights.sunset * 0.45 + weights.night);

  cachedLightSnapshot = {
    dp: smoothedDayProgress,
    weights,
    rainMix,
    nightFactor,
    warmEveningFactor,
    windowBeamRgb,
    windowBeamAlpha,
    windowBeamShiftX,
    windowBeamLength,
    windowSillRimRgb,
    windowSillRimAlpha,
    doorSpillRgb,
    doorSpillAlpha,
    doorOpenOutdoorRgb,
    doorLanternWarmth,
    fireplaceBoost,
    fireplaceNightReach,
  };
  return cachedLightSnapshot;
}

export type WindowSeason = SeasonType;

export function resolveWindowSeason(
  dayCount: number,
  now: Date = new Date(),
  explicitSeason?: SeasonType
): SeasonType {
  if (explicitSeason) return explicitSeason;
  const month = now.getMonth() + 1;
  if (dayCount <= 1) {
    if (month >= 3 && month <= 5) return 'spring';
    if (month >= 6 && month <= 8) return 'summer';
    if (month >= 9 && month <= 11) return 'autumn';
    return 'winter';
  }
  const normalizedDay = Math.max(1, Math.floor(dayCount || 1));
  const cycleDay = ((normalizedDay - 1) % 28) + 1;
  if (cycleDay >= 1 && cycleDay <= 7) return 'spring';
  if (cycleDay >= 8 && cycleDay <= 14) return 'summer';
  if (cycleDay >= 15 && cycleDay <= 21) return 'autumn';
  return 'winter';
}

function drawFloorAndWallsRaw(ctx: CanvasRenderingContext2D) {
  // Base warm honey-oak wood plank floor across playable room
  const plankColors = ['#E5A869', '#DC9B5A', '#E9B276', '#D49050'];
  for (let row = 2; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const tx = col * TILE_SIZE;
      const ty = row * TILE_SIZE;
      for (let p = 0; p < 4; p++) {
        const pyPos = ty + p * 4;
        const cIdx = (row * 3 + col * 5 + p) % plankColors.length;
        px(ctx, tx, pyPos, TILE_SIZE, 4, plankColors[cIdx]);
        px(ctx, tx, pyPos + 3, TILE_SIZE, 1, '#B36E38');
        const jointX = tx + ((col * 7 + p * 5 + row * 3) % 12) + 2;
        px(ctx, jointX, pyPos, 1, 3, '#A6612C');
        if ((col + p) % 2 === 0) {
          px(ctx, jointX - 2, pyPos + 1, 1, 1, '#985525');
        }
      }
    }
  }

  // Floor contact shadow along north wall
  px(ctx, 16, 36, (MAP_COLS - 2) * 16, 3, 'rgba(66, 34, 17, 0.22)');

  // North Wall (rows 0..2.25 -> y: 0..36)
  for (let col = 1; col < MAP_COLS - 1; col++) {
    const wx = col * TILE_SIZE;
    px(ctx, wx, 4, 16, 20, col % 2 === 0 ? '#CE8648' : '#C67E41');
    for (let sx = 0; sx < 16; sx += 4) {
      px(ctx, wx + sx, 4, 1, 20, '#A5612D');
    }
  }
  // Top ceiling log beam
  px(ctx, 0, 0, VIRTUAL_WIDTH, 5, '#592F17');
  px(ctx, 12, 1, VIRTUAL_WIDTH - 24, 2, '#8A4E25');
  px(ctx, 0, 4, VIRTUAL_WIDTH, 1, '#3B1D0D');

  // Wainscoting lower wall panel (y: 24..36)
  px(ctx, 16, 24, VIRTUAL_WIDTH - 32, 2, '#7D421E');
  px(ctx, 16, 25, VIRTUAL_WIDTH - 32, 1, '#E8C594');
  px(ctx, 16, 26, VIRTUAL_WIDTH - 32, 9, '#B7723B');
  for (let wx = 16; wx < VIRTUAL_WIDTH - 16; wx += 8) {
    px(ctx, wx, 26, 1, 9, '#915225');
    px(ctx, wx + 2, 27, 5, 7, '#C58047');
  }
  // Baseboard trim
  px(ctx, 16, 34, VIRTUAL_WIDTH - 32, 2, '#6A3617');
  px(ctx, 16, 36, VIRTUAL_WIDTH - 32, 1, '#3B1D0D');

  // Left & Right timber side walls
  for (let y = 0; y < VIRTUAL_HEIGHT; y += 16) {
    px(ctx, 0, y, 16, 16, '#4C2712');
    px(ctx, 2, y, 11, 16, '#7C431E');
    px(ctx, 4, y + 1, 7, 14, '#945429');
    px(ctx, 13, y, 2, 16, '#5E3016');
    px(ctx, 15, y, 1, 16, '#3B1D0D');

    px(ctx, VIRTUAL_WIDTH - 16, y, 16, 16, '#4C2712');
    px(ctx, VIRTUAL_WIDTH - 13, y, 11, 16, '#7C431E');
    px(ctx, VIRTUAL_WIDTH - 11, y + 1, 7, 14, '#945429');
    px(ctx, VIRTUAL_WIDTH - 15, y, 2, 16, '#5E3016');
    px(ctx, VIRTUAL_WIDTH - 16, y, 1, 16, '#3B1D0D');
  }

  // South front wall border (y: 174..192)
  px(ctx, 0, 174, VIRTUAL_WIDTH, 18, '#4C2712');
  px(ctx, 12, 175, VIRTUAL_WIDTH - 24, 15, '#7C431E');
  px(ctx, 16, 176, VIRTUAL_WIDTH - 32, 12, '#96562B');
  px(ctx, 16, 174, VIRTUAL_WIDTH - 32, 1, '#3B1D0D');
}

function drawFloorAndWalls(ctx: CanvasRenderingContext2D) {
  drawCachedLayer(
    ctx,
    'indoor_floor_and_walls',
    VIRTUAL_WIDTH,
    VIRTUAL_HEIGHT,
    'v1',
    drawFloorAndWallsRaw,
    { alpha: false }
  );
}

type WalkFrameIndex = 0 | 1 | 2 | 3;

interface WalkPose {
  frame: WalkFrameIndex;
  bob: number; // 0 on stride contact, 1 on passing lift
  stride: -1 | 0 | 1; // -1: left/near leg forward, 0: passing, +1: right/far leg forward
  breath: number; // 0 or 1 subtle idle breathing
  hairSway: number; // -1, 0, or 1 secondary hair/cloth follow-through
}

export function getWalkPose(
  walkFrame: number,
  isMoving: boolean,
  timeSec: number,
  breathSpeed = 1.5
): WalkPose {
  if (!isMoving) {
    const breath = Math.floor(timeSec * breathSpeed) % 2 === 1 ? 1 : 0;
    const hairSway = Math.floor(timeSec * 0.9) % 4 === 2 ? 1 : 0;
    return {
      frame: 0,
      bob: 0,
      stride: 0,
      breath,
      hairSway,
    };
  }

  const frame = (Math.floor(Math.abs(walkFrame) / 3) % 4) as WalkFrameIndex;
  const stride: -1 | 0 | 1 = frame === 1 ? -1 : frame === 3 ? 1 : 0;
  const bob = frame === 0 || frame === 2 ? 1 : 0;
  const hairSway = frame === 1 ? 1 : frame === 3 ? -1 : 0;

  return {
    frame,
    bob,
    stride,
    breath: 0,
    hairSway,
  };
}

function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcState,
  timeSec: number
) {
  const cx = Math.round(npc.x * TILE_SIZE);
  const cy = Math.round(npc.y * TILE_SIZE);
  const pose = getWalkPose(npc.walkFrame, npc.isMoving, timeSec, 1.45);

  const isSide = npc.dir === 'left' || npc.dir === 'right';
  const facingLeft = npc.dir === 'left';
  const dirSign = facingLeft ? -1 : 1;

  // Dynamic soft ground shadow
  const shadowW = isSide ? (pose.stride !== 0 ? 11 : 9) : pose.bob ? 10 : 12;
  px(ctx, cx - Math.floor(shadowW / 2), cy - 2, shadowW, 4, 'rgba(54, 28, 12, 0.28)');

  const baseY = cy - 22;
  const legBaseY = baseY - pose.bob;
  const upperY = baseY - pose.bob - pose.breath;
  const bodyX = cx - 7;

  const HAIR = '#261B1D';
  const HAIR_LIGHT = '#433134';
  const HAIR_DARK = '#160E10';
  const SKIN = '#FFD0A4';
  const SKIN_SHADE = '#E3A474';
  const ROBE = '#961F24';
  const ROBE_HIGHLIGHT = '#B52C30';
  const ROBE_DARK = '#661216';
  const ROBE_OUTLINE = '#291012';
  const SILVER = '#DDE2E8';
  const SILVER_DIM = '#A2AAB8';
  const TIE_RED = '#D93030';
  const BOOT_MAIN = '#261B1E';
  const BOOT_BACK = '#171012';
  const BOOT_LIGHT = '#453237';

  const blink = Math.floor(timeSec * 1.1) % 8 === 0 && (timeSec * 1.1) % 1 < 0.14;

  // Back hair layer behind shoulders for front view (with subtle stride sway)
  if (npc.dir === 'down') {
    const sway = npc.isMoving ? pose.hairSway : 0;
    px(ctx, bodyX + 1, upperY + 5, 13, 12, HAIR_DARK);
    px(ctx, bodyX + 2, upperY + 5, 11, 11, HAIR);
    px(ctx, bodyX + 2 + sway, upperY + 15, 2, 3, HAIR_DARK);
    px(ctx, bodyX + 11 + sway, upperY + 15, 2, 3, HAIR_DARK);
  }

  if (isSide) {
    // 4-frame side profile boots & lower stride
    const footCx = bodyX + 6;
    if (!npc.isMoving) {
      px(ctx, footCx, cy - 3, 3, 3, BOOT_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), cy - 3, 1, 1, BOOT_LIGHT);
    } else if (pose.frame === 0) {
      px(ctx, footCx - dirSign, legBaseY + 18, 3, 3, BOOT_BACK);
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), legBaseY + 19, 1, 1, BOOT_LIGHT);
    } else if (pose.frame === 1) {
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_MAIN);
      px(
        ctx,
        footCx + dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 19,
        1,
        1,
        BOOT_LIGHT
      );
    } else if (pose.frame === 2) {
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign, legBaseY + 18, 3, 3, BOOT_MAIN);
    } else {
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_MAIN);
      px(
        ctx,
        footCx - dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 18,
        1,
        1,
        BOOT_LIGHT
      );
    }

    // Far sleeve peeking forward when near arm swings back
    if (npc.isMoving && pose.frame === 1) {
      const farX = facingLeft ? bodyX + 2 : bodyX + 10;
      px(ctx, farX, upperY + 12, 3, 5, ROBE_OUTLINE);
      px(ctx, farX + (facingLeft ? 1 : 0), upperY + 12, 2, 4, ROBE_DARK);
      px(ctx, farX + (facingLeft ? 0 : 2), upperY + 16, 1, 1, SKIN_SHADE);
    }

    // Side profile crimson robe torso & flowing hem slit
    drawOutlinedRect(ctx, bodyX + 4, upperY + 11, 7, 9, ROBE, ROBE_OUTLINE);
    px(ctx, bodyX + 5, upperY + 12, 5, 2, ROBE_HIGHLIGHT);
    px(ctx, bodyX + 5, upperY + 17, 5, 2, ROBE_DARK);
    if (pose.stride !== 0) {
      // Dynamic hem billow on wide stride
      px(ctx, bodyX + 7 - dirSign, upperY + 18, 2, 2, ROBE_DARK);
      px(ctx, facingLeft ? bodyX + 3 : bodyX + 11, upperY + 16, 1, 3, ROBE_DARK);
    }

    // Silver side sash accent
    const sx = facingLeft ? bodyX + 5 : bodyX + 9;
    px(ctx, sx, upperY + 12, 1, 2, SILVER);
    px(ctx, sx, upperY + 15, 1, 2, SILVER_DIM);

    // Swinging near crimson sleeve + silver cuff + hand
    const armOffsetX =
      !npc.isMoving ? 0 : pose.frame === 1 ? -dirSign * 2 : pose.frame === 3 ? dirSign * 2 : 0;
    const armY = upperY + 12 + (npc.isMoving && pose.frame === 3 ? 1 : 0);
    const armX = bodyX + 6 + armOffsetX;
    px(ctx, armX, armY, 3, 6, ROBE_OUTLINE);
    px(ctx, armX + (facingLeft ? 1 : 0), armY, 2, 5, ROBE);
    px(ctx, armX + (facingLeft ? 1 : 0), armY + 4, 2, 1, SILVER_DIM);
    px(ctx, armX + (facingLeft ? 0 : 1), armY + 5, 2, 1, SKIN);
  } else {
    // Front / Back 4-frame boot stride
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

    px(ctx, bodyX + 4, leftBootY, 3, 3, leftColor);
    px(ctx, bodyX + 8, rightBootY, 3, 3, rightColor);
    if (pose.frame === 1 && !isUp) {
      px(ctx, bodyX + 4, leftBootY, 2, 1, BOOT_LIGHT);
    } else if (pose.frame === 3 && !isUp) {
      px(ctx, bodyX + 9, rightBootY, 2, 1, BOOT_LIGHT);
    }

    // Crimson robes torso & flowing lower hem
    const hemShift = npc.isMoving ? pose.stride : 0;
    drawOutlinedRect(ctx, bodyX + 3, upperY + 11, 9, 9, ROBE, ROBE_OUTLINE);
    px(ctx, bodyX + 4, upperY + 12, 7, 2, ROBE_HIGHLIGHT);
    px(ctx, bodyX + 4, upperY + 17, 7, 2, ROBE_DARK);
    if (hemShift !== 0) {
      px(ctx, bodyX + 6 + hemShift, upperY + 17, 3, 2, ROBE);
    }

    // Flowing crimson sleeves with opposite arm swing
    const leftArmForward = npc.isMoving && pose.frame === 3;
    const leftArmBack = npc.isMoving && pose.frame === 1;
    const rightArmForward = npc.isMoving && pose.frame === 1;
    const rightArmBack = npc.isMoving && pose.frame === 3;

    const lArmY = upperY + 12 + (leftArmForward ? 1 : leftArmBack ? -1 : 0);
    const lArmH = leftArmBack ? 5 : 6;
    px(ctx, bodyX + 1, lArmY, 3, lArmH, ROBE_OUTLINE);
    px(ctx, bodyX + 2, lArmY, 2, lArmH - 1, leftArmBack ? ROBE_DARK : ROBE);
    if (leftArmForward) {
      px(ctx, bodyX + 2, lArmY + lArmH - 1, 1, 1, SKIN);
    }

    const rArmY = upperY + 12 + (rightArmForward ? 1 : rightArmBack ? -1 : 0);
    const rArmH = rightArmBack ? 5 : 6;
    px(ctx, bodyX + 11, rArmY, 3, rArmH, ROBE_OUTLINE);
    px(ctx, bodyX + 11, rArmY, 2, rArmH - 1, rightArmBack ? ROBE_DARK : ROBE);
    if (rightArmForward) {
      px(ctx, bodyX + 12, rArmY + rArmH - 1, 1, 1, SKIN);
    }

    if (npc.dir === 'down') {
      // Dark inner collar, silver ornamental necklace, and diagonal silver sash
      px(ctx, bodyX + 6, upperY + 11, 3, 3, '#241719');
      px(ctx, bodyX + 5, upperY + 11, 1, 2, SILVER);
      px(ctx, bodyX + 9, upperY + 11, 1, 2, SILVER);
      px(ctx, bodyX + 6, upperY + 13, 3, 1, SILVER);
      px(ctx, bodyX + 7, upperY + 14, 1, 2, SILVER_DIM);
      px(ctx, bodyX + 5, upperY + 13, 1, 2, SILVER_DIM);
      px(ctx, bodyX + 9, upperY + 13, 1, 2, SILVER_DIM);
      // Diagonal silver robe trim
      px(ctx, bodyX + 9, upperY + 15, 1, 1, SILVER_DIM);
      px(ctx, bodyX + 8, upperY + 16, 1, 1, SILVER);
      px(ctx, bodyX + 7, upperY + 17, 1, 1, SILVER_DIM);
    }
  }

  // Head & Face (hair locks follow stride inertia gently)
  const lockSway = npc.isMoving ? pose.hairSway : 0;
  const trailShift = npc.isMoving && pose.stride !== 0 ? -dirSign : 0;

  if (npc.dir === 'up') {
    px(ctx, bodyX + 2, upperY + 1, 11, 9, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 1, 9, 3, HAIR);
    px(ctx, bodyX + 4, upperY + 0, 7, 2, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 2, HAIR);
    px(ctx, bodyX + 5, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 2, upperY + 6, 11, 11, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 6, 9, 10, HAIR);
    px(ctx, bodyX + 3 + lockSway, upperY + 15, 9, 2, HAIR_DARK);
    px(ctx, bodyX + 5, upperY + 8, 1, 6, HAIR_LIGHT);
    px(ctx, bodyX + 9, upperY + 7, 1, 7, HAIR_LIGHT);
    px(ctx, bodyX + 3 + lockSway, upperY + 13, 2, 2, TIE_RED);
  } else if (npc.dir === 'left') {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 8, 7, SKIN, ROBE_OUTLINE);
    px(ctx, bodyX + 4, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 3, upperY + 0, 8, 4, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 5, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 8 + trailShift, upperY + 4, 5, 13, HAIR_DARK);
    px(ctx, bodyX + 8 + trailShift, upperY + 4, 4, 12, HAIR);
    px(ctx, bodyX + 3, upperY + 3, 2, 3, HAIR);
    px(ctx, bodyX + 7, upperY + 5, 2, 5, HAIR);
    px(ctx, bodyX + 4, upperY + 6, 2, 1, HAIR_DARK);
    if (!blink) {
      px(ctx, bodyX + 4, upperY + 7, 2, 2, '#7D1E16');
      px(ctx, bodyX + 4, upperY + 8, 1, 1, '#D94B30');
    }
  } else if (npc.dir === 'right') {
    drawOutlinedRect(ctx, bodyX + 4, upperY + 4, 8, 7, SKIN, ROBE_OUTLINE);
    px(ctx, bodyX + 7, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 4, upperY + 0, 8, 4, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 6, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 2 + trailShift, upperY + 4, 5, 13, HAIR_DARK);
    px(ctx, bodyX + 3 + trailShift, upperY + 4, 4, 12, HAIR);
    px(ctx, bodyX + 7, upperY + 5, 1, 1, '#181215');
    px(ctx, bodyX + 8, upperY + 6, 1, 1, '#181215');
    px(ctx, bodyX + 9, upperY + 7, 2, 2, '#181215');
    px(ctx, bodyX + 6, upperY + 5, 2, 11, HAIR);
    px(ctx, bodyX + 6, upperY + 12, 2, 2, TIE_RED);
  } else {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 9, 7, SKIN, ROBE_OUTLINE);
    px(ctx, bodyX + 5, upperY + 10, 5, 1, SKIN_SHADE);
    px(ctx, bodyX + 3, upperY + 0, 9, 3, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 5, upperY + 1, 2, 1, HAIR_LIGHT);
    px(ctx, bodyX + 9, upperY + 2, 2, 1, HAIR_LIGHT);
    px(ctx, bodyX + 2, upperY + 2, 3, 4, HAIR);
    px(ctx, bodyX + 10, upperY + 2, 3, 4, HAIR);
    px(ctx, bodyX + 2, upperY + 6, 2, 11, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 6, 1, 10, HAIR);
    px(ctx, bodyX + 2, upperY + 12, 2, 2, TIE_RED);
    px(ctx, bodyX + 11, upperY + 6, 2, 10, HAIR_DARK);
    px(ctx, bodyX + 11, upperY + 6, 1, 9, HAIR);
    px(ctx, bodyX + 4, upperY + 7, 3, 2, '#181215');
    px(ctx, bodyX + 7, upperY + 6, 1, 1, '#181215');
    px(ctx, bodyX + 8, upperY + 5, 1, 1, '#181215');
    px(ctx, bodyX + 8, upperY + 6, 3, 1, HAIR_DARK);
    if (!blink) {
      px(ctx, bodyX + 9, upperY + 7, 2, 2, '#7D1E16');
      px(ctx, bodyX + 9, upperY + 8, 1, 1, '#E05338');
    }
  }
}

export interface TeaCabinCheganRenderState {
  npc: NpcState;
  visible: boolean;
  opacity: number;
  doorOpenProgress: number;
  nearNpc: boolean;
}

export function drawCheganNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcState,
  timeSec: number,
  opacity = 1
) {
  if (opacity <= 0.01) return;
  const cx = Math.round(npc.x * TILE_SIZE);
  const cy = Math.round(npc.y * TILE_SIZE);
  const pose = getWalkPose(npc.walkFrame, npc.isMoving, timeSec, 1.45);

  const isSide = npc.dir === 'left' || npc.dir === 'right';
  const facingLeft = npc.dir === 'left';
  const dirSign = facingLeft ? -1 : 1;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));

  // Soft floor shadow
  const shadowW = isSide ? (pose.stride !== 0 ? 11 : 9) : pose.bob ? 10 : 12;
  px(ctx, cx - Math.floor(shadowW / 2), cy - 2, shadowW, 4, 'rgba(42, 24, 14, 0.28)');

  const baseY = cy - 22;
  const legBaseY = baseY - pose.bob;
  const upperY = baseY - pose.bob - pose.breath;
  const bodyX = cx - 7;

  const HAIR = '#1D1B22';
  const HAIR_LIGHT = '#3C3947';
  const HAIR_DARK = '#110F15';
  const SKIN = '#FFD0A4';
  const SKIN_SHADE = '#E3A474';
  const COAT = '#2E4558';
  const COAT_HIGHLIGHT = '#426079';
  const COAT_DARK = '#1E2F3D';
  const COAT_OUTLINE = '#151E28';
  const INNER = '#E6D8BE';
  const INNER_SHADE = '#BFA986';
  const CLASP = '#99632B';
  const CLASP_LIGHT = '#C98C45';
  const PANTS = '#242630';
  const PANTS_DARK = '#161820';
  const BOOT_MAIN = '#261B1E';
  const BOOT_BACK = '#171012';
  const BOOT_LIGHT = '#453237';

  const blink = Math.floor(timeSec * 1.05) % 9 === 0 && (timeSec * 1.05) % 1 < 0.14;

  if (isSide) {
    // Side trousers & boots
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
      px(ctx, footCx + dirSign * 2 + (facingLeft ? 0 : 2), legBaseY + 19, 1, 1, BOOT_LIGHT);
    } else if (pose.frame === 2) {
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign, legBaseY + 18, 3, 3, BOOT_MAIN);
    } else {
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_MAIN);
      px(ctx, footCx - dirSign * 2 + (facingLeft ? 0 : 2), legBaseY + 18, 1, 1, BOOT_LIGHT);
    }

    // Far arm peeking on backswing
    if (npc.isMoving && pose.frame === 1) {
      const farX = facingLeft ? bodyX + 2 : bodyX + 10;
      px(ctx, farX, upperY + 12, 3, 5, COAT_OUTLINE);
      px(ctx, farX + (facingLeft ? 1 : 0), upperY + 12, 2, 4, COAT_DARK);
      px(ctx, farX + (facingLeft ? 0 : 2), upperY + 16, 1, 1, SKIN_SHADE);
    }

    // Slate-indigo stand-collar coat torso (side view)
    drawOutlinedRect(ctx, bodyX + 4, upperY + 11, 7, 8, COAT, COAT_OUTLINE);
    px(ctx, bodyX + 5, upperY + 12, 5, 2, COAT_HIGHLIGHT);
    px(ctx, bodyX + 5, upperY + 16, 5, 2, COAT_DARK);
    // Stand collar accent
    px(ctx, bodyX + (facingLeft ? 4 : 8), upperY + 10, 2, 2, COAT);
    px(ctx, bodyX + (facingLeft ? 4 : 9), upperY + 10, 1, 1, INNER);

    // Near sleeve & hand
    const armOffsetX =
      !npc.isMoving ? 0 : pose.frame === 1 ? -dirSign * 2 : pose.frame === 3 ? dirSign * 2 : 0;
    const armY = upperY + 12 + (npc.isMoving && pose.frame === 3 ? 1 : 0);
    const armX = bodyX + 6 + armOffsetX;
    px(ctx, armX, armY, 3, 6, COAT_OUTLINE);
    px(ctx, armX + (facingLeft ? 1 : 0), armY, 2, 5, COAT);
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

    // Charcoal trousers above boots
    px(ctx, bodyX + 4, legBaseY + 16, 3, 3, PANTS);
    px(ctx, bodyX + 8, legBaseY + 16, 3, 3, PANTS_DARK);
    px(ctx, bodyX + 4, leftBootY, 3, 3, leftColor);
    px(ctx, bodyX + 8, rightBootY, 3, 3, rightColor);
    if (pose.frame === 1 && !isUp) {
      px(ctx, bodyX + 4, leftBootY, 2, 1, BOOT_LIGHT);
    } else if (pose.frame === 3 && !isUp) {
      px(ctx, bodyX + 9, rightBootY, 2, 1, BOOT_LIGHT);
    }

    // Slate-indigo coat torso
    drawOutlinedRect(ctx, bodyX + 3, upperY + 11, 9, 8, COAT, COAT_OUTLINE);
    px(ctx, bodyX + 4, upperY + 12, 7, 2, COAT_HIGHLIGHT);
    px(ctx, bodyX + 4, upperY + 16, 7, 2, COAT_DARK);

    // Sleeves with opposite arm swing
    const leftArmForward = npc.isMoving && pose.frame === 3;
    const leftArmBack = npc.isMoving && pose.frame === 1;
    const rightArmForward = npc.isMoving && pose.frame === 1;
    const rightArmBack = npc.isMoving && pose.frame === 3;

    const lArmY = upperY + 12 + (leftArmForward ? 1 : leftArmBack ? -1 : 0);
    const lArmH = leftArmBack ? 5 : 6;
    px(ctx, bodyX + 1, lArmY, 3, lArmH, COAT_OUTLINE);
    px(ctx, bodyX + 2, lArmY, 2, lArmH - 1, leftArmBack ? COAT_DARK : COAT);
    px(ctx, bodyX + 2, lArmY + lArmH - 1, 1, 1, SKIN);

    const rArmY = upperY + 12 + (rightArmForward ? 1 : rightArmBack ? -1 : 0);
    const rArmH = rightArmBack ? 5 : 6;
    px(ctx, bodyX + 11, rArmY, 3, rArmH, COAT_OUTLINE);
    px(ctx, bodyX + 11, rArmY, 2, rArmH - 1, rightArmBack ? COAT_DARK : COAT);
    px(ctx, bodyX + 12, rArmY + rArmH - 1, 1, 1, SKIN);

    if (npc.dir === 'down') {
      // Oatmeal stand-collar lining + center placket + bronze frog-button clasp
      px(ctx, bodyX + 6, upperY + 11, 3, 2, INNER);
      px(ctx, bodyX + 7, upperY + 11, 1, 2, INNER_SHADE);
      px(ctx, bodyX + 5, upperY + 11, 1, 2, COAT_HIGHLIGHT);
      px(ctx, bodyX + 9, upperY + 11, 1, 2, COAT_HIGHLIGHT);
      px(ctx, bodyX + 7, upperY + 14, 1, 4, COAT_DARK);
      px(ctx, bodyX + 6, upperY + 13, 3, 1, CLASP);
      px(ctx, bodyX + 7, upperY + 13, 1, 1, CLASP_LIGHT);
    }
  }

  // Head & Short Layered Ink-Black Hair (matching chegan_portrait.png)
  if (npc.dir === 'up') {
    px(ctx, bodyX + 2, upperY + 1, 11, 9, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 1, 9, 8, HAIR);
    px(ctx, bodyX + 4, upperY + 0, 7, 2, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 2, HAIR);
    px(ctx, bodyX + 5, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 6, upperY + 5, 3, 2, HAIR_LIGHT);
    // Clean short nape taper
    px(ctx, bodyX + 4, upperY + 9, 7, 2, HAIR_DARK);
    px(ctx, bodyX + 5, upperY + 10, 5, 1, SKIN_SHADE);
  } else if (npc.dir === 'left') {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 8, 7, SKIN, COAT_OUTLINE);
    px(ctx, bodyX + 4, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 3, upperY + 0, 9, 4, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 5, upperY + 2, 4, 1, HAIR_LIGHT);
    // Short back hair & sideburns
    px(ctx, bodyX + 8, upperY + 3, 4, 7, HAIR_DARK);
    px(ctx, bodyX + 8, upperY + 4, 3, 5, HAIR);
    px(ctx, bodyX + 3, upperY + 3, 3, 3, HAIR);
    px(ctx, bodyX + 4, upperY + 6, 2, 1, HAIR_DARK);
    if (!blink) {
      px(ctx, bodyX + 4, upperY + 7, 2, 2, '#4A2310');
      px(ctx, bodyX + 4, upperY + 8, 1, 1, '#8C471E');
    }
  } else if (npc.dir === 'right') {
    drawOutlinedRect(ctx, bodyX + 4, upperY + 4, 8, 7, SKIN, COAT_OUTLINE);
    px(ctx, bodyX + 7, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 3, upperY + 0, 9, 4, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 6, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 3, upperY + 3, 4, 7, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 4, 3, 5, HAIR);
    px(ctx, bodyX + 9, upperY + 3, 3, 3, HAIR);
    px(ctx, bodyX + 9, upperY + 6, 2, 1, HAIR_DARK);
    if (!blink) {
      px(ctx, bodyX + 9, upperY + 7, 2, 2, '#4A2310');
      px(ctx, bodyX + 10, upperY + 8, 1, 1, '#8C471E');
    }
  } else {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 9, 7, SKIN, COAT_OUTLINE);
    px(ctx, bodyX + 5, upperY + 10, 5, 1, SKIN_SHADE);
    // Hair crown & neat parted bangs
    px(ctx, bodyX + 3, upperY + 0, 9, 3, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 5, upperY + 1, 2, 1, HAIR_LIGHT);
    px(ctx, bodyX + 9, upperY + 2, 2, 1, HAIR_LIGHT);
    // Side locks framing face cleanly (short hair)
    px(ctx, bodyX + 2, upperY + 2, 3, 5, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 2, 2, 4, HAIR);
    px(ctx, bodyX + 10, upperY + 2, 3, 5, HAIR_DARK);
    px(ctx, bodyX + 10, upperY + 2, 2, 4, HAIR);
    // Soft parted fringe locks
    px(ctx, bodyX + 4, upperY + 4, 2, 2, HAIR);
    px(ctx, bodyX + 6, upperY + 4, 1, 2, HAIR_DARK);
    px(ctx, bodyX + 9, upperY + 4, 2, 2, HAIR);
    // Brows
    px(ctx, bodyX + 4, upperY + 6, 2, 1, HAIR_DARK);
    px(ctx, bodyX + 9, upperY + 6, 2, 1, HAIR_DARK);
    if (!blink) {
      // Both warm dark-amber eyes visible
      px(ctx, bodyX + 4, upperY + 7, 2, 2, '#4A2310');
      px(ctx, bodyX + 5, upperY + 8, 1, 1, '#8C471E');
      px(ctx, bodyX + 9, upperY + 7, 2, 2, '#4A2310');
      px(ctx, bodyX + 9, upperY + 8, 1, 1, '#8C471E');
    }
  }

  ctx.restore();
}

export function drawNaibaNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcState,
  timeSec: number,
  opacity = 1
) {
  if (opacity <= 0.01) return;
  const cx = Math.round(npc.x * TILE_SIZE);
  const cy = Math.round(npc.y * TILE_SIZE);
  const pose = getWalkPose(npc.walkFrame, npc.isMoving, timeSec, 1.45);

  const isSide = npc.dir === 'left' || npc.dir === 'right';
  const facingLeft = npc.dir === 'left';
  const dirSign = facingLeft ? -1 : 1;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));

  // Soft floor shadow
  const shadowW = isSide ? (pose.stride !== 0 ? 11 : 9) : pose.bob ? 10 : 12;
  px(ctx, cx - Math.floor(shadowW / 2), cy - 2, shadowW, 4, 'rgba(42, 24, 14, 0.28)');

  const baseY = cy - 22;
  const legBaseY = baseY - pose.bob;
  const upperY = baseY - pose.bob - pose.breath;
  const bodyX = cx - 7;

  // Palette matching /assets/aistudio/image_f3293e6e.png
  const OUTLINE = '#2A160D';
  const STRAW = '#E2B466';
  const STRAW_LIGHT = '#F5D692';
  const STRAW_DARK = '#B57F38';
  const HAT_BAND = '#2C262B';
  const HAIR = '#4E2A19';
  const HAIR_LIGHT = '#75442C';
  const HAIR_DARK = '#2B140B';
  const SKIN = '#F8C496';
  const SKIN_SHADE = '#D69464';
  const SHIRT = '#F5F0E6';
  const SHIRT_SHADE = '#D2C9BA';
  const VEST = '#6E3E20';
  const VEST_LIGHT = '#8E542E';
  const VEST_DARK = '#4A2611';
  const TOGGLE = '#C98F47';
  const PANTS = '#36322D';
  const PANTS_DARK = '#23201D';
  const BOOT_MAIN = '#4B2D19';
  const BOOT_BACK = '#311C0E';
  const BOOT_LIGHT = '#73482B';

  const blink = Math.floor(timeSec * 1.1) % 8 === 0 && (timeSec * 1.1) % 1 < 0.14;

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
      px(ctx, footCx + dirSign * 2 + (facingLeft ? 0 : 2), legBaseY + 19, 1, 1, BOOT_LIGHT);
    } else if (pose.frame === 2) {
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign, legBaseY + 18, 3, 3, BOOT_MAIN);
    } else {
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_MAIN);
      px(ctx, footCx - dirSign * 2 + (facingLeft ? 0 : 2), legBaseY + 18, 1, 1, BOOT_LIGHT);
    }

    if (npc.isMoving && pose.frame === 1) {
      const farX = facingLeft ? bodyX + 2 : bodyX + 10;
      px(ctx, farX, upperY + 12, 3, 5, OUTLINE);
      px(ctx, farX + (facingLeft ? 1 : 0), upperY + 12, 2, 4, SHIRT_SHADE);
      px(ctx, farX + (facingLeft ? 0 : 2), upperY + 16, 1, 1, SKIN_SHADE);
    }

    // White shirt + brown vest torso (side view)
    drawOutlinedRect(ctx, bodyX + 4, upperY + 11, 7, 8, VEST, OUTLINE);
    px(ctx, bodyX + 5, upperY + 12, 5, 2, VEST_LIGHT);
    px(ctx, bodyX + 5, upperY + 16, 5, 2, VEST_DARK);
    px(ctx, bodyX + (facingLeft ? 4 : 8), upperY + 11, 2, 2, SHIRT);

    const armOffsetX =
      !npc.isMoving ? 0 : pose.frame === 1 ? -dirSign * 2 : pose.frame === 3 ? dirSign * 2 : 0;
    const armY = upperY + 12 + (npc.isMoving && pose.frame === 3 ? 1 : 0);
    const armX = bodyX + 6 + armOffsetX;
    px(ctx, armX, armY, 3, 6, OUTLINE);
    px(ctx, armX + (facingLeft ? 1 : 0), armY, 2, 5, SHIRT);
    px(ctx, armX + (facingLeft ? 1 : 0), armY + 3, 2, 2, SHIRT_SHADE);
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

    px(ctx, bodyX + 4, legBaseY + 16, 3, 3, PANTS);
    px(ctx, bodyX + 8, legBaseY + 16, 3, 3, PANTS_DARK);
    px(ctx, bodyX + 4, leftBootY, 3, 3, leftColor);
    px(ctx, bodyX + 8, rightBootY, 3, 3, rightColor);

    // White shirt base & brown farm vest
    drawOutlinedRect(ctx, bodyX + 3, upperY + 11, 9, 8, VEST, OUTLINE);
    px(ctx, bodyX + 4, upperY + 12, 7, 2, VEST_LIGHT);
    px(ctx, bodyX + 4, upperY + 16, 7, 2, VEST_DARK);

    // White shirt sleeves
    const leftArmForward = npc.isMoving && pose.frame === 3;
    const leftArmBack = npc.isMoving && pose.frame === 1;
    const rightArmForward = npc.isMoving && pose.frame === 1;
    const rightArmBack = npc.isMoving && pose.frame === 3;

    const lArmY = upperY + 12 + (leftArmForward ? 1 : leftArmBack ? -1 : 0);
    const lArmH = leftArmBack ? 5 : 6;
    px(ctx, bodyX + 1, lArmY, 3, lArmH, OUTLINE);
    px(ctx, bodyX + 2, lArmY, 2, lArmH - 1, leftArmBack ? SHIRT_SHADE : SHIRT);
    px(ctx, bodyX + 2, lArmY + lArmH - 1, 1, 1, SKIN);

    const rArmY = upperY + 12 + (rightArmForward ? 1 : rightArmBack ? -1 : 0);
    const rArmH = rightArmBack ? 5 : 6;
    px(ctx, bodyX + 11, rArmY, 3, rArmH, OUTLINE);
    px(ctx, bodyX + 11, rArmY, 2, rArmH - 1, rightArmBack ? SHIRT_SHADE : SHIRT);
    px(ctx, bodyX + 12, rArmY + rArmH - 1, 1, 1, SKIN);

    if (npc.dir === 'down') {
      // Open-collar white shirt V + wooden toggle clasp on brown vest
      px(ctx, bodyX + 6, upperY + 11, 3, 3, SHIRT);
      px(ctx, bodyX + 7, upperY + 11, 1, 1, SKIN);
      px(ctx, bodyX + 7, upperY + 14, 1, 4, VEST_DARK);
      px(ctx, bodyX + 6, upperY + 15, 3, 1, TOGGLE);
    }
  }

  // Head, tousled brown hair, glasses & signature straw hat
  if (npc.dir === 'up') {
    px(ctx, bodyX + 3, upperY + 4, 9, 7, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 5, 7, 5, HAIR);
    px(ctx, bodyX + 5, upperY + 10, 5, 1, SKIN_SHADE);
  } else if (npc.dir === 'left') {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 8, 7, SKIN, OUTLINE);
    px(ctx, bodyX + 4, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 7, upperY + 4, 4, 6, HAIR_DARK);
    px(ctx, bodyX + 8, upperY + 4, 3, 5, HAIR);
    px(ctx, bodyX + 3, upperY + 4, 4, 2, HAIR);
    if (!blink) {
      px(ctx, bodyX + 4, upperY + 7, 2, 2, '#3D2212');
    }
    // Glasses temple & lens rim
    px(ctx, bodyX + 3, upperY + 7, 4, 1, '#1A1518');
    px(ctx, bodyX + 6, upperY + 7, 3, 1, '#2E282B');
  } else if (npc.dir === 'right') {
    drawOutlinedRect(ctx, bodyX + 4, upperY + 4, 8, 7, SKIN, OUTLINE);
    px(ctx, bodyX + 7, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 4, upperY + 4, 4, 6, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 4, 3, 5, HAIR);
    px(ctx, bodyX + 8, upperY + 4, 4, 2, HAIR);
    if (!blink) {
      px(ctx, bodyX + 9, upperY + 7, 2, 2, '#3D2212');
    }
    px(ctx, bodyX + 8, upperY + 7, 4, 1, '#1A1518');
    px(ctx, bodyX + 6, upperY + 7, 3, 1, '#2E282B');
  } else {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 9, 7, SKIN, OUTLINE);
    px(ctx, bodyX + 5, upperY + 10, 5, 1, SKIN_SHADE);
    // Tousled brown bangs & side locks peeking under hat brim
    px(ctx, bodyX + 2, upperY + 4, 2, 4, HAIR_DARK);
    px(ctx, bodyX + 11, upperY + 4, 2, 4, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 4, 9, 2, HAIR);
    px(ctx, bodyX + 5, upperY + 5, 2, 1, HAIR_LIGHT);
    px(ctx, bodyX + 8, upperY + 5, 2, 1, HAIR_DARK);
    // Eyes & black rectangular glasses
    if (!blink) {
      px(ctx, bodyX + 4, upperY + 7, 2, 2, '#3D2212');
      px(ctx, bodyX + 9, upperY + 7, 2, 2, '#3D2212');
    }
    // Glasses bridge & thin dark rims
    px(ctx, bodyX + 3, upperY + 6, 3, 1, '#1A1518');
    px(ctx, bodyX + 9, upperY + 6, 3, 1, '#1A1518');
    px(ctx, bodyX + 6, upperY + 7, 3, 1, '#1A1518');
    px(ctx, bodyX + 3, upperY + 8, 3, 1, '#2C2428');
    px(ctx, bodyX + 9, upperY + 8, 3, 1, '#2C2428');
  }

  // Signature wide-brimmed straw hat with dark ribbon band
  px(ctx, bodyX + 3, upperY - 2, 9, 4, OUTLINE);
  px(ctx, bodyX + 4, upperY - 1, 7, 3, STRAW);
  px(ctx, bodyX + 5, upperY - 1, 4, 1, STRAW_LIGHT);
  px(ctx, bodyX + 4, upperY + 1, 7, 1, HAT_BAND);
  // Wide straw brim
  px(ctx, bodyX + 0, upperY + 2, 15, 2, OUTLINE);
  px(ctx, bodyX + 1, upperY + 2, 13, 1, STRAW);
  px(ctx, bodyX + 2, upperY + 2, 9, 1, STRAW_LIGHT);
  px(ctx, bodyX + 1, upperY + 3, 13, 1, STRAW_DARK);

  ctx.restore();
}

function drawSilkFan(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number
) {
  // Wooden handle
  px(ctx, fx + 2, fy + 4, 1, 3, '#965A22');
  px(ctx, fx + 2, fy + 6, 1, 1, '#5E3412');
  // Circular rim + warm-grey silk body
  px(ctx, fx + 1, fy + 0, 3, 5, '#785436');
  px(ctx, fx + 0, fy + 1, 5, 3, '#785436');
  px(ctx, fx + 1, fy + 1, 3, 3, '#B8AFA5');
  // Floral embroidery (cream blossom + sage leaf)
  px(ctx, fx + 1, fy + 1, 1, 1, '#FFF8E8');
  px(ctx, fx + 2, fy + 2, 1, 1, '#E8BE5A');
  px(ctx, fx + 3, fy + 2, 1, 1, '#FFF8E8');
  px(ctx, fx + 1, fy + 3, 1, 1, '#6D8C63');
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  timeSec: number,
  hopY = 0
) {
  const cx = Math.round(player.x * TILE_SIZE);
  const cy = Math.round(player.y * TILE_SIZE);
  const pose = getWalkPose(player.walkFrame, player.isMoving, timeSec, 1.55);

  const isSide = player.dir === 'left' || player.dir === 'right';
  const facingLeft = player.dir === 'left';
  const dirSign = facingLeft ? -1 : 1;

  // Dynamic soft ground shadow (narrow slightly when startled into the air)
  const shadowW =
    hopY > 1 ? 8 : isSide ? (pose.stride !== 0 ? 10 : 8) : pose.bob ? 9 : 11;
  px(ctx, cx - Math.floor(shadowW / 2), cy - 2, shadowW, 4, 'rgba(54, 28, 12, 0.28)');

  const baseY = cy - 21 - hopY;
  const legBaseY = baseY - pose.bob;
  const upperY = baseY - pose.bob - pose.breath;
  const bodyX = cx - 7;

  const outfitPalettes: Record<
    OutfitId,
    {
      bow: string;
      bowLight: string;
      bowDark: string;
      dress: string;
      dressLight: string;
      dressDark: string;
      shoeTrim: string;
    }
  > = {
    teal: {
      bow: '#146973',
      bowLight: '#208892',
      bowDark: '#0B434A',
      dress: '#0E5861',
      dressLight: '#1A7680',
      dressDark: '#083940',
      shoeTrim: '#1A7680',
    },
    crimson: {
      bow: '#9C242B',
      bowLight: '#C94248',
      bowDark: '#611318',
      dress: '#8F2127',
      dressLight: '#BA3A3F',
      dressDark: '#591217',
      shoeTrim: '#D9A74A',
    },
    ivory: {
      bow: '#6E8C72',
      bowLight: '#90B394',
      bowDark: '#455C48',
      dress: '#D8CEB8',
      dressLight: '#EFE8D8',
      dressDark: '#AA9D84',
      shoeTrim: '#6E8C72',
    },
    indigo: {
      bow: '#3C547D',
      bowLight: '#5A79AB',
      bowDark: '#23324D',
      dress: '#2E4366',
      dressLight: '#476594',
      dressDark: '#1D2B42',
      shoeTrim: '#C99B49',
    },
  };
  const pal = outfitPalettes[player.outfitId ?? 'teal'];

  const HAIR = '#2F1D21';
  const HAIR_LIGHT = '#4E3338';
  const HAIR_DARK = '#1A0E11';
  const BOW = pal.bow;
  const BOW_LIGHT = pal.bowLight;
  const BOW_DARK = pal.bowDark;
  const DRESS = pal.dress;
  const DRESS_LIGHT = pal.dressLight;
  const DRESS_DARK = pal.dressDark;
  const OUTLINE = '#1E1114';
  const SKIN = '#FFD2A6';
  const SKIN_SHADE = '#E3A474';
  const SILVER = '#DCE2E8';
  const SILVER_DIM = '#9BA6B2';
  const SHOE_MAIN = '#26171A';
  const SHOE_BACK = '#170D10';
  const SHOE_TRIM = pal.shoeTrim;

  const blink = Math.floor(timeSec * 1.4) % 7 === 0 && (timeSec * 1.4) % 1 < 0.14;
  const lockSway = player.isMoving ? pose.hairSway : 0;
  const trailShift = player.isMoving && pose.stride !== 0 ? -dirSign : 0;

  if (isSide) {
    // True 4-frame side profile locomotion
    const footCx = bodyX + 6;
    if (!player.isMoving) {
      px(ctx, footCx, cy - 3, 3, 3, SHOE_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), cy - 3, 1, 1, SHOE_TRIM);
    } else if (pose.frame === 0) {
      px(ctx, footCx - dirSign, legBaseY + 17, 3, 3, SHOE_BACK);
      px(ctx, footCx, legBaseY + 18, 3, 3, SHOE_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), legBaseY + 18, 1, 1, SHOE_TRIM);
    } else if (pose.frame === 1) {
      px(ctx, footCx - dirSign * 2, legBaseY + 17, 3, 3, SHOE_BACK);
      px(ctx, footCx + dirSign * 2, legBaseY + 18, 3, 3, SHOE_MAIN);
      px(
        ctx,
        footCx + dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 18,
        1,
        1,
        SHOE_TRIM
      );
    } else if (pose.frame === 2) {
      px(ctx, footCx, legBaseY + 18, 3, 3, SHOE_BACK);
      px(ctx, footCx + dirSign, legBaseY + 17, 3, 3, SHOE_MAIN);
    } else {
      px(ctx, footCx + dirSign * 2, legBaseY + 18, 3, 3, SHOE_BACK);
      px(ctx, footCx - dirSign * 2, legBaseY + 17, 3, 3, SHOE_MAIN);
      px(
        ctx,
        footCx - dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 17,
        1,
        1,
        SHOE_TRIM
      );
    }

    // Far bare arm peeking forward on stride A (frame 1)
    if (player.isMoving && pose.frame === 1) {
      const farArmX = facingLeft ? bodyX + 3 : bodyX + 10;
      px(ctx, farArmX, upperY + 11, 2, 5, SKIN_SHADE);
    }

    // When facing right, hold fan subtly on far (left) hand in front edge
    if (!facingLeft && player.hatOn) {
      const fanBob = player.isMoving && pose.frame === 1 ? -1 : 0;
      drawSilkFan(ctx, bodyX + 10, upperY + 11 + fanBob);
    }

    // Side-profile sleeveless teal cheongsam / qipao
    drawOutlinedRect(ctx, bodyX + 4, upperY + 10, 7, 9, DRESS, OUTLINE);
    // Mandarin stand collar & cap sleeve highlight
    px(ctx, bodyX + 5, upperY + 10, 5, 1, DRESS_LIGHT);
    px(ctx, facingLeft ? bodyX + 5 : bodyX + 9, upperY + 10, 1, 2, DRESS_LIGHT);
    px(ctx, bodyX + 5, upperY + 16, 5, 2, DRESS_DARK);
    if (pose.stride !== 0) {
      px(ctx, bodyX + 7 - dirSign, upperY + 17, 2, 2, DRESS_DARK);
    }
    // Delicate silver necklace hint on chest side
    const neckX = facingLeft ? bodyX + 5 : bodyX + 9;
    px(ctx, neckX, upperY + 11, 1, 2, SILVER);
    px(ctx, neckX, upperY + 13, 1, 1, SILVER_DIM);

    // Near bare arm swinging cleanly along side
    const armOffsetX =
      !player.isMoving ? 0 : pose.frame === 1 ? -dirSign * 2 : pose.frame === 3 ? dirSign * 2 : 0;
    const armY = upperY + 11 + (player.isMoving && pose.frame === 3 ? 1 : 0);
    const armX = bodyX + 6 + armOffsetX;
    px(ctx, armX, armY, 2, 1, DRESS_LIGHT); // cap sleeve edge
    px(ctx, armX, armY + 1, 2, 5, SKIN);
    px(ctx, armX + (facingLeft ? 1 : 0), armY + 2, 1, 3, SKIN_SHADE);

    // When facing left, near (left) hand holds the round floral silk fan prominently
    if (facingLeft && player.hatOn) {
      drawSilkFan(ctx, armX - 3, armY + 1);
    }

    // Side-profile head, wispy bangs, amber eye, teal ribbon bow & cascading wavy curls
    if (facingLeft) {
      drawOutlinedRect(ctx, bodyX + 3, upperY + 3, 8, 7, SKIN, OUTLINE);
      px(ctx, bodyX + 4, upperY + 9, 4, 1, SKIN_SHADE);
      // Voluminous crown & forehead bangs
      px(ctx, bodyX + 3, upperY + 0, 8, 4, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
      px(ctx, bodyX + 5, upperY + 1, 4, 1, HAIR_LIGHT);
      px(ctx, bodyX + 3, upperY + 3, 2, 2, HAIR);
      // Back wavy curls trailing subtly on stride
      px(ctx, bodyX + 8 + trailShift, upperY + 3, 5, 11, HAIR_DARK);
      px(ctx, bodyX + 8 + trailShift, upperY + 4, 4, 9, HAIR);
      px(ctx, bodyX + 9 + trailShift, upperY + 6, 2, 5, HAIR_LIGHT);
      // Amber-brown eye & warm blush
      if (!blink) {
        px(ctx, bodyX + 4, upperY + 6, 2, 2, '#4A200E');
        px(ctx, bodyX + 4, upperY + 7, 1, 1, '#B86E24');
      }
      px(ctx, bodyX + 4, upperY + 8, 1, 1, '#F59B8C');
    } else {
      drawOutlinedRect(ctx, bodyX + 4, upperY + 3, 8, 7, SKIN, OUTLINE);
      px(ctx, bodyX + 7, upperY + 9, 4, 1, SKIN_SHADE);
      // Voluminous crown & forehead bangs
      px(ctx, bodyX + 4, upperY + 0, 8, 4, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
      px(ctx, bodyX + 6, upperY + 1, 4, 1, HAIR_LIGHT);
      px(ctx, bodyX + 10, upperY + 3, 2, 2, HAIR);
      // Teal ribbon bow on her right side (visible in right profile)
      px(ctx, bodyX + 3 + trailShift, upperY + 5, 2, 3, BOW_DARK);
      px(ctx, bodyX + 4 + trailShift, upperY + 5, 1, 2, BOW_LIGHT);
      // Cascading wavy side ponytail over right shoulder
      px(ctx, bodyX + 2 + trailShift, upperY + 4, 5, 12, HAIR_DARK);
      px(ctx, bodyX + 3 + trailShift, upperY + 4, 4, 11, HAIR);
      px(ctx, bodyX + 4 + trailShift, upperY + 7, 2, 5, HAIR_LIGHT);
      px(ctx, bodyX + 5 + trailShift, upperY + 7, 2, 7, HAIR);
      // Amber-brown eye & warm blush
      if (!blink) {
        px(ctx, bodyX + 9, upperY + 6, 2, 2, '#4A200E');
        px(ctx, bodyX + 10, upperY + 7, 1, 1, '#B86E24');
      }
      px(ctx, bodyX + 10, upperY + 8, 1, 1, '#F59B8C');
    }
  } else {
    // Front / Back 4-frame stride
    const isUp = player.dir === 'up';
    let leftShoeY = cy - 3;
    let rightShoeY = cy - 3;
    let leftColor = SHOE_MAIN;
    let rightColor = SHOE_MAIN;

    if (player.isMoving) {
      if (pose.frame === 0) {
        leftShoeY = legBaseY + 18;
        rightShoeY = legBaseY + 17;
        rightColor = SHOE_BACK;
      } else if (pose.frame === 1) {
        leftShoeY = isUp ? legBaseY + 17 : legBaseY + 19;
        rightShoeY = isUp ? legBaseY + 19 : legBaseY + 17;
        leftColor = isUp ? SHOE_BACK : SHOE_MAIN;
        rightColor = isUp ? SHOE_MAIN : SHOE_BACK;
      } else if (pose.frame === 2) {
        leftShoeY = legBaseY + 17;
        rightShoeY = legBaseY + 18;
        leftColor = SHOE_BACK;
      } else {
        leftShoeY = isUp ? legBaseY + 19 : legBaseY + 17;
        rightShoeY = isUp ? legBaseY + 17 : legBaseY + 19;
        leftColor = isUp ? SHOE_MAIN : SHOE_BACK;
        rightColor = isUp ? SHOE_BACK : SHOE_MAIN;
      }
    }

    // Back hair / side ponytail layer behind shoulders in front view
    if (!isUp) {
      px(ctx, bodyX + 2, upperY + 5, 11, 6, HAIR_DARK);
      px(ctx, bodyX + 3, upperY + 5, 9, 5, HAIR);
    }

    // Shoes
    px(ctx, bodyX + 4, leftShoeY, 3, 3, leftColor);
    px(ctx, bodyX + 8, rightShoeY, 3, 3, rightColor);
    if (pose.frame === 1 && !isUp) {
      px(ctx, bodyX + 4, leftShoeY, 2, 1, SHOE_TRIM);
    } else if (pose.frame === 3 && !isUp) {
      px(ctx, bodyX + 9, rightShoeY, 2, 1, SHOE_TRIM);
    }

    // Sleeveless deep teal cheongsam / qipao torso & skirt
    const hemShift = player.isMoving ? pose.stride : 0;
    drawOutlinedRect(ctx, bodyX + 4, upperY + 10, 7, 9, DRESS, OUTLINE);
    px(ctx, bodyX + 5, upperY + 11, 5, 2, DRESS_LIGHT);
    px(ctx, bodyX + 5, upperY + 16, 5, 2, DRESS_DARK);
    if (hemShift !== 0) {
      px(ctx, bodyX + 6 + hemShift, upperY + 16, 3, 2, DRESS);
    }
    // Mandarin stand collar & cap shoulders
    px(ctx, bodyX + 6, upperY + 9, 3, 2, DRESS_DARK);
    px(ctx, bodyX + 6, upperY + 10, 3, 1, DRESS_LIGHT);
    px(ctx, bodyX + 3, upperY + 10, 2, 2, DRESS);
    px(ctx, bodyX + 10, upperY + 10, 2, 2, DRESS);

    if (!isUp) {
      // Silver ring pendant necklace on chest
      px(ctx, bodyX + 6, upperY + 11, 1, 1, SILVER);
      px(ctx, bodyX + 8, upperY + 11, 1, 1, SILVER);
      px(ctx, bodyX + 7, upperY + 12, 1, 2, SILVER);
      px(ctx, bodyX + 7, upperY + 13, 1, 1, SILVER_DIM);
    }

    // Bare arms with 4-frame opposite swing
    const leftArmForward = player.isMoving && pose.frame === 3;
    const leftArmBack = player.isMoving && pose.frame === 1;
    const rightArmForward = player.isMoving && pose.frame === 1;
    const rightArmBack = player.isMoving && pose.frame === 3;

    const lArmY = upperY + 11 + (leftArmForward ? 1 : leftArmBack ? -1 : 0);
    const lArmH = leftArmBack ? 4 : 5;
    px(ctx, bodyX + 2, lArmY, 2, lArmH, leftArmBack ? SKIN_SHADE : SKIN);

    const rArmY = upperY + 11 + (rightArmForward ? 1 : rightArmBack ? -1 : 0);
    const rArmH = rightArmBack ? 4 : 5;
    px(ctx, bodyX + 11, rArmY, 2, rArmH, rightArmBack ? SKIN_SHADE : SKIN);

    // Round floral silk fan held in her left hand (viewer's right)
    if (player.hatOn) {
      drawSilkFan(ctx, bodyX + 10, rArmY);
    }

    // Head, bangs, bow & cascading wavy ponytail
    if (isUp) {
      // Back of head: full wavy espresso hair gathered to right shoulder with teal bow
      px(ctx, bodyX + 3, upperY + 0, 9, 10, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 9, HAIR);
      px(ctx, bodyX + 5, upperY + 2, 4, 2, HAIR_LIGHT);
      px(ctx, bodyX + 3, upperY + 7, 9, 4, HAIR);
      // Teal ribbon bow on right side of back hair
      px(ctx, bodyX + 10, upperY + 5, 3, 3, BOW_DARK);
      px(ctx, bodyX + 10, upperY + 6, 2, 2, BOW_LIGHT);
      px(ctx, bodyX + 11, upperY + 7, 1, 1, BOW);
      // Cascading wavy curls over right shoulder
      px(ctx, bodyX + 9 + lockSway, upperY + 8, 4, 8, HAIR_DARK);
      px(ctx, bodyX + 10 + lockSway, upperY + 8, 3, 7, HAIR);
      px(ctx, bodyX + 10 + lockSway, upperY + 10, 2, 3, HAIR_LIGHT);
    } else {
      // Front face & wavy bangs
      drawOutlinedRect(ctx, bodyX + 3, upperY + 3, 9, 7, SKIN, OUTLINE);
      px(ctx, bodyX + 5, upperY + 9, 5, 1, SKIN_SHADE);
      // Voluminous wavy hair crown & wispy bangs
      px(ctx, bodyX + 3, upperY + 0, 9, 4, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
      px(ctx, bodyX + 5, upperY + 1, 2, 1, HAIR_LIGHT);
      px(ctx, bodyX + 8, upperY + 2, 2, 1, HAIR_LIGHT);
      px(ctx, bodyX + 3, upperY + 3, 2, 2, HAIR);
      px(ctx, bodyX + 6, upperY + 3, 2, 1, HAIR);
      px(ctx, bodyX + 10, upperY + 3, 2, 2, HAIR);
      // Teal ribbon bow at side behind her right ear (viewer's left)
      px(ctx, bodyX + 1, upperY + 4, 2, 4, BOW_DARK);
      px(ctx, bodyX + 1, upperY + 5, 2, 2, BOW_LIGHT);
      // Cascading wavy side ponytail over her right shoulder (viewer's left)
      px(ctx, bodyX + 1 + lockSway, upperY + 7, 3, 9, HAIR_DARK);
      px(ctx, bodyX + 2 + lockSway, upperY + 7, 2, 8, HAIR);
      px(ctx, bodyX + 2 + lockSway, upperY + 9, 1, 4, HAIR_LIGHT);
      // Subtle wispy curl on viewer's right cheek
      px(ctx, bodyX + 11, upperY + 5, 1, 4, HAIR_DARK);
      // Warm amber-brown eyes & soft blush
      if (!blink) {
        px(ctx, bodyX + 5, upperY + 6, 1, 2, '#4A200E');
        px(ctx, bodyX + 5, upperY + 7, 1, 1, '#B86E24');
        px(ctx, bodyX + 9, upperY + 6, 1, 2, '#4A200E');
        px(ctx, bodyX + 9, upperY + 7, 1, 1, '#B86E24');
      }
      px(ctx, bodyX + 4, upperY + 8, 1, 1, '#F59B8C');
      px(ctx, bodyX + 10, upperY + 8, 1, 1, '#F59B8C');
    }
  }
}

export function drawPromptBubble(
  ctx: CanvasRenderingContext2D,
  pxX: number,
  baseY: number,
  timeSec: number
) {
  const bob = Math.round(Math.sin(timeSec * 5) * 1.5);
  const x = Math.round(pxX);
  const y = Math.round(baseY + bob);

  drawOutlinedRect(ctx, x - 7, y - 5, 14, 10, '#FFF5DC', '#4D260E');
  px(ctx, x - 1, y + 5, 2, 2, '#4D260E');
  px(ctx, x - 1, y + 4, 2, 1, '#FFF5DC');
  // Pixel 'E' letter inside
  px(ctx, x - 2, y - 3, 4, 1, '#5C2C12');
  px(ctx, x - 2, y - 2, 1, 5, '#5C2C12');
  px(ctx, x - 1, y - 1, 2, 1, '#5C2C12');
  px(ctx, x - 2, y + 2, 4, 1, '#5C2C12');
}

export function drawNpcPrompt(ctx: CanvasRenderingContext2D, npc: NpcState, timeSec: number) {
  drawPromptBubble(ctx, npc.x * TILE_SIZE, npc.y * TILE_SIZE - 28, timeSec);
}

function drawSouthExitDoorMat(
  ctx: CanvasRenderingContext2D,
  appearProgress: number,
  timeSec: number,
  cabin?: CabinState
) {
  if (appearProgress <= 0.01) return;
  const cx = Math.round(CABIN_DOOR.x * TILE_SIZE); // 128
  const light = cabin ? getSmoothLightingSnapshot(cabin, timeSec) : null;
  const spillRgb: RGB = light ? light.doorSpillRgb : [255, 232, 178];
  const baseSpill = light ? light.doorSpillAlpha : 0.22;
  const shiftX = light ? Math.round(light.windowBeamShiftX * 0.45) : 0;
  const lanternWarmth = light ? light.doorLanternWarmth : 0;

  ctx.save();
  ctx.globalAlpha = Math.min(1, appearProgress);

  // Smoothly interpolated dynamic outdoor light spill cone on oak floorboards
  const pulse = 0.94 + Math.sin(timeSec * 2.4) * 0.06;
  const spillAlpha = baseSpill * pulse * appearProgress;
  const beamGrad = ctx.createLinearGradient(cx, 174, cx + shiftX, 152);
  beamGrad.addColorStop(0, rgbaStr(spillRgb, spillAlpha));
  beamGrad.addColorStop(0.65, rgbaStr(spillRgb, spillAlpha * 0.42));
  beamGrad.addColorStop(1, rgbaStr(spillRgb, 0));
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 11, 174);
  ctx.lineTo(cx + 11, 174);
  ctx.lineTo(cx + 16 + shiftX, 152);
  ctx.lineTo(cx - 16 + shiftX, 152);
  ctx.closePath();
  ctx.fill();

  // Warm paper-lantern bounce along right threshold at dusk/night
  if (lanternWarmth > 0.04) {
    drawRadialGlowSprite(
      ctx,
      cx + 8,
      168,
      18,
      [
        { offset: 0, r: 255, g: 198, b: 108, a: 0.22 },
        { offset: 1, r: 255, g: 180, b: 84, a: 0 },
      ],
      lanternWarmth * appearProgress,
      1,
      1,
      6
    );
  }

  // Soft jamb shadow brackets cast inward across floor edges
  const jambShadowAlpha = (0.14 + (light ? (1 - light.nightFactor) * 0.12 : 0.06)) * appearProgress;
  px(ctx, cx - 16, 165, 3, 9, `rgba(42, 20, 10, ${jambShadowAlpha.toFixed(3)})`);
  px(ctx, cx + 13, 165, 3, 9, `rgba(42, 20, 10, ${jambShadowAlpha.toFixed(3)})`);

  // Woven Stardew doormat at threshold (x: 115..141, y: 165..173)
  drawOutlinedRect(ctx, cx - 13, 165, 26, 8, '#A9493C', '#4D2318');
  px(ctx, cx - 11, 167, 22, 4, '#C8644B');
  px(ctx, cx - 9, 168, 18, 2, '#DF8B5E');
  // Subtle mat fringe ticks
  for (let fx = cx - 10; fx <= cx + 8; fx += 4) {
    px(ctx, fx, 166, 2, 1, '#7D2F26');
    px(ctx, fx, 171, 2, 1, '#7D2F26');
  }
  // Subtle light sheen across woven doormat top edge
  ctx.fillStyle = rgbaStr(spillRgb, spillAlpha * 0.55);
  ctx.fillRect(cx - 10, 166, 20, 5);

  ctx.restore();
}

function drawSouthExitDoorFrame(
  ctx: CanvasRenderingContext2D,
  appearProgress: number,
  timeSec: number,
  showExitArrow = true,
  doorOpenProgress = 0,
  cabin?: CabinState
) {
  if (appearProgress <= 0.01) return;
  const cx = Math.round(CABIN_DOOR.x * TILE_SIZE); // 128
  const light = cabin ? getSmoothLightingSnapshot(cabin, timeSec) : null;
  const spillRgb: RGB = light ? light.doorSpillRgb : [255, 240, 196];
  const openOutdoorRgb: RGB = light ? light.doorOpenOutdoorRgb : [222, 232, 224];
  const lanternWarmth = light ? light.doorLanternWarmth : 0;

  ctx.save();
  ctx.globalAlpha = Math.min(1, appearProgress);

  // Carved timber threshold & doorframe cutting through south wall (y: 173..191)
  px(ctx, cx - 15, 173, 30, 19, '#3B1D0D');
  // Outer carved jambs & lintel
  px(ctx, cx - 14, 173, 28, 3, '#D19152');
  px(ctx, cx - 13, 174, 26, 1, '#F2C78D');
  // Dynamic rim tint on top lintel bevel from ambient outdoor/lantern light
  ctx.fillStyle = rgbaStr(spillRgb, 0.34);
  ctx.fillRect(cx - 12, 174, 24, 1);

  px(ctx, cx - 14, 175, 3, 16, '#8F4E24');
  px(ctx, cx + 11, 175, 3, 16, '#8F4E24');

  // Door inner recess / outdoor sky-matched light when swung open
  px(ctx, cx - 11, 176, 22, 15, '#592B14');
  if (doorOpenProgress > 0.02) {
    const openAlpha = Math.min(1, doorOpenProgress);
    ctx.fillStyle = rgbaStr(openOutdoorRgb, 0.9 * openAlpha);
    ctx.fillRect(cx - 10, 177, 20, 13);
    ctx.fillStyle = rgbaStr(spillRgb, 0.42 * openAlpha);
    ctx.fillRect(cx - 13, 160, 26, 17);
  }

  // Wooden door leaf pivoting open toward the left jamb
  const leafW = Math.max(4, Math.round(20 * (1 - doorOpenProgress * 0.8)));
  px(ctx, cx - 10, 177, leafW, 13, '#7C401D');
  if (leafW >= 6) {
    px(ctx, cx - 6, 177, 1, 13, '#4B220F');
  }
  if (leafW >= 12) {
    px(ctx, cx - 1, 177, 2, 13, '#4B220F');
  }
  if (leafW >= 17) {
    px(ctx, cx + 5, 177, 1, 13, '#4B220F');
    px(ctx, cx + 2, 178, 2, 11, '#9A542B');
  }
  px(ctx, cx - 9, 178, Math.min(2, leafW - 2), 11, '#9A542B');

  // Dynamic outdoor light seeping along top threshold crack & bottom sill seam
  const glow = 0.62 + Math.sin(timeSec * 3.1) * 0.16;
  ctx.fillStyle = rgbaStr(spillRgb, glow);
  ctx.fillRect(cx - 10, 176, 20, 1);
  ctx.fillStyle = rgbaStr(spillRgb, glow * 0.55);
  ctx.fillRect(cx - 10, 190, 20, 1);
  // Vertical seam light along right door latch edge
  if (doorOpenProgress < 0.15) {
    const seamRgb = lanternWarmth > 0.1 ? lerpRgb(spillRgb, [255, 202, 116], lanternWarmth * 0.55) : spillRgb;
    ctx.fillStyle = rgbaStr(seamRgb, glow * 0.42);
    ctx.fillRect(cx + 9, 177, 1, 13);
  }

  // Brass doorknob & keyhole plate (tracks door leaf edge + catches light glint)
  const knobX = cx - 10 + leafW - 3;
  px(ctx, knobX, 182, 2, 3, '#3B1D0D');
  px(ctx, knobX, 182, 2, 2, '#F2C94C');
  px(ctx, knobX, 182, 1, 1, '#FFF3B0');

  // Subtle downward exit arrow on stone doorstep when ready
  if (showExitArrow && appearProgress > 0.85) {
    const stepBob = Math.floor(timeSec * 2.5) % 2;
    px(ctx, cx - 1, 186 + stepBob, 2, 2, '#F6DFB0');
    px(ctx, cx - 2, 187 + stepBob, 4, 1, '#F6DFB0');
  }

  ctx.restore();
}

function drawTeaCabinBackDoor(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  doorUnlocked = true,
  nearBackDoor = false
) {
  const cy = TEA_CABIN_BACK_DOOR.cy; // 88
  const top = cy - 17; // 71
  const light = getSmoothLightingSnapshot(cabin, timeSec);
  const spillRgb: RGB = light.doorSpillRgb;
  const spillAlpha = light.doorSpillAlpha * (0.94 + Math.sin(timeSec * 2.3) * 0.06);

  // Subtle sunlit backyard spill cone onto honey-oak floorboards (x: 16..35)
  const beamGrad = ctx.createLinearGradient(16, cy, 36, cy);
  beamGrad.addColorStop(0, rgbaStr(spillRgb, spillAlpha));
  beamGrad.addColorStop(0.65, rgbaStr(spillRgb, spillAlpha * 0.4));
  beamGrad.addColorStop(1, rgbaStr(spillRgb, 0));
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(16, cy - 11);
  ctx.lineTo(16, cy + 11);
  ctx.lineTo(36, cy + 15);
  ctx.lineTo(36, cy - 15);
  ctx.closePath();
  ctx.fill();

  // Woven bamboo courtyard threshold mat (x: 16..24, y: 78..98)
  drawOutlinedRect(ctx, 16, cy - 10, 8, 20, '#9E7840', '#4A3114');
  px(ctx, 17, cy - 8, 6, 16, '#C49A56');
  for (let my = cy - 6; my <= cy + 6; my += 4) {
    px(ctx, 17, my, 6, 1, '#855E2A');
  }
  ctx.fillStyle = rgbaStr(spillRgb, spillAlpha * 0.5);
  ctx.fillRect(17, cy - 8, 6, 16);

  // Carved oak doorway frame inset along west timber wall (x: 1..16, y: 71..105)
  px(ctx, 1, top, 15, 34, '#3B1D0D');
  px(ctx, 2, top + 1, 13, 3, '#C88146'); // top lintel beam
  px(ctx, 2, top + 1, 13, 1, '#ECC288');
  px(ctx, 2, top + 31, 13, 2, '#7D421E'); // lower threshold sill

  // Door leaf & side jambs
  px(ctx, 3, top + 4, 11, 27, '#592B14');
  px(ctx, 4, top + 5, 9, 25, nearBackDoor ? '#9E5A2E' : '#7C401D');
  px(ctx, 5, top + 6, 2, 23, '#9A542B');
  // Upper backyard lattice transom pane glowing with garden daylight
  px(ctx, 5, top + 7, 7, 9, '#3B1D0D');
  ctx.fillStyle = rgbaStr(light.doorOpenOutdoorRgb, 0.85);
  ctx.fillRect(6, top + 8, 5, 7);
  px(ctx, 8, top + 8, 1, 7, '#5E3016');
  px(ctx, 6, top + 11, 5, 1, '#5E3016');

  // Vertical threshold sunlight seam & brass latch
  const glow = 0.58 + Math.sin(timeSec * 3.0) * 0.15;
  ctx.fillStyle = rgbaStr(spillRgb, glow);
  ctx.fillRect(13, top + 5, 1, 25);
  px(ctx, 11, cy, 2, 3, '#3B1D0D');
  px(ctx, 11, cy, 2, 2, '#F2C94C');
  px(ctx, 11, cy, 1, 1, '#FFF3B0');

  // Subtle leftward exit chevron on bamboo threshold mat when unlocked
  if (doorUnlocked) {
    const stepBob = Math.floor(timeSec * 2.5) % 2;
    const arrowCol = nearBackDoor ? '#FFE47D' : '#F6DFB0';
    px(ctx, 19 - stepBob, cy - 1, 2, 2, arrowCol);
    px(ctx, 18 - stepBob, cy - 2, 1, 4, arrowCol);
  }
}

function drawPlayerShockEmote(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  shockTimeLeft: number
) {
  if (shockTimeLeft <= 0) return;

  const total = 1.35;
  const elapsed = Math.max(0, total - shockTimeLeft);
  const popOffset = elapsed < 0.16 ? Math.round(Math.sin((elapsed / 0.16) * Math.PI) * 3) : 0;
  const jitterX = elapsed < 0.3 ? (Math.floor(elapsed * 45) % 2 === 0 ? 1 : -1) : 0;
  const fadeAlpha = shockTimeLeft < 0.18 ? Math.max(0, shockTimeLeft / 0.18) : 1;

  const pxX = Math.round(player.x * TILE_SIZE) + jitterX;
  const pxY = Math.round(player.y * TILE_SIZE - 30 - popOffset);

  ctx.save();
  ctx.globalAlpha = fadeAlpha;

  // Speech bubble with crisp dark outline
  drawOutlinedRect(ctx, pxX - 6, pxY - 7, 12, 12, '#FFF7E4', '#4D260E');
  px(ctx, pxX - 1, pxY + 5, 2, 2, '#4D260E');
  px(ctx, pxX - 1, pxY + 4, 2, 1, '#FFF7E4');

  // Bold crimson-red '!' exclamation mark inside bubble
  px(ctx, pxX - 1, pxY - 5, 2, 5, '#D92020');
  px(ctx, pxX - 1, pxY - 5, 1, 2, '#FF6B5E');
  px(ctx, pxX - 1, pxY + 1, 2, 2, '#D92020');

  // Radiating comic shock ticks around bubble during initial burst
  if (elapsed < 0.55) {
    const spread = Math.round(Math.min(3, elapsed * 10));
    px(ctx, pxX - 9 - spread, pxY - 6 - spread, 2, 2, '#FF4D42');
    px(ctx, pxX + 7 + spread, pxY - 6 - spread, 2, 2, '#FF4D42');
    px(ctx, pxX - 10 - spread, pxY - 1, 2, 1, '#FFE066');
    px(ctx, pxX + 8 + spread, pxY - 1, 2, 1, '#FFE066');
  }

  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    const rx = Math.round(p.x);
    const ry = Math.round(p.y);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'heart') {
      const fill = p.color || '#F46A84';
      px(ctx, rx - 2, ry - 1, 2, 2, fill);
      px(ctx, rx + 1, ry - 1, 2, 2, fill);
      px(ctx, rx - 1, ry, 3, 2, fill);
      px(ctx, rx, ry + 2, 1, 1, fill);
    } else if (p.kind === 'note') {
      const fill = p.color || '#FFE58F';
      px(ctx, rx, ry - 2, 1, 3, fill);
      px(ctx, rx + 1, ry - 2, 2, 1, fill);
      px(ctx, rx - 1, ry + 1, 2, 1, fill);
    } else if (p.kind === 'zzz') {
      const fill = p.color || '#FFF5D8';
      px(ctx, rx - 1, ry - 1, 3, 1, fill);
      px(ctx, rx, ry, 1, 1, fill);
      px(ctx, rx - 1, ry + 1, 3, 1, fill);
    } else {
      px(ctx, rx, ry, 2, 1, p.color || '#E6C295');
    }
    ctx.restore();
  }
}

const FOG_SCALE = 2;
const FOG_W = VIRTUAL_WIDTH / FOG_SCALE; // 128
const FOG_H = VIRTUAL_HEIGHT / FOG_SCALE; // 96

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

// 5-tier slate-silver pixel mist palette (RGBA packed for little-endian Uint32Array? Use byte writes for endian safety)
const FOG_PALETTE: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0, 0, 0], // 0: clear
  [192, 197, 208, 170], // 1: pale silver crest
  [152, 158, 170, 212], // 2: cool mist
  [114, 120, 132, 236], // 3: slate-gray fog
  [84, 89, 102, 248], // 4: deep ash shadow
  [60, 64, 76, 255], // 5: dense outer veil
];

let fogCanvas: HTMLCanvasElement | null = null;
let fogCtx: CanvasRenderingContext2D | null = null;
let fogImgData: ImageData | null = null;

function ensureFogBuffer() {
  if (typeof document === 'undefined') return null;
  if (!fogCanvas) {
    fogCanvas = document.createElement('canvas');
    fogCanvas.width = FOG_W;
    fogCanvas.height = FOG_H;
    fogCtx = fogCanvas.getContext('2d');
    if (fogCtx) {
      fogImgData = fogCtx.createImageData(FOG_W, FOG_H);
    }
  }
  if (!fogCanvas || !fogCtx || !fogImgData) return null;
  return { canvas: fogCanvas, ctx: fogCtx, imgData: fogImgData };
}

function drawGrayFogOverlay(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  fogIntensity: number,
  timeSec: number
) {
  if (fogIntensity <= 0.01) return;

  const buf = ensureFogBuffer();
  if (!buf) return;

  const cx = (player.x * TILE_SIZE) / FOG_SCALE;
  const cy = (player.y * TILE_SIZE - 9) / FOG_SCALE;

  const clearR = 8.2 + (1 - fogIntensity) * 46;
  const band = 12.5 + (1 - fogIntensity) * 14;
  const drift1 = timeSec * 5.0;
  const drift2 = timeSec * 2.4;

  const data = buf.imgData.data;

  for (let gy = 0; gy < FOG_H; gy++) {
    const dy = (gy - cy) * 1.12;
    const dySq = dy * dy;
    const bayerRow = (gy & 3) * 4;
    const sinY = Math.sin((gy + drift2 * 0.4) * 0.17);
    const cosY = Math.cos((gy - drift2 * 0.55) * 0.21);

    for (let gx = 0; gx < FOG_W; gx++) {
      const dx = gx - cx;
      const dist = Math.sqrt(dx * dx + dySq);

      // Multi-octave pixel mist curl field
      const waveA =
        Math.sin((gx - drift1) * 0.115 + sinY * 1.35) +
        Math.cos((gx - drift1 * 0.65) * 0.08 + cosY * 1.1);
      const waveB = Math.sin(gx * 0.22 + drift1 * 0.85 + gy * 0.14) * 0.45;
      const mistNoise = (waveA + waveB) * 0.22;

      const rawRadial = (dist - clearR + mistNoise * 3.6) / band;
      const radial = rawRadial <= 0 ? 0 : rawRadial >= 1 ? 1 : rawRadial;

      const idx = (gy * FOG_W + gx) * 4;
      if (radial <= 0) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
        continue;
      }

      const mask = radial * fogIntensity;
      // Add subtle drifting silver crests across dense outer fog
      const toneFloat = Math.max(0, mask * 4.75 + mistNoise * 0.95);
      const baseTone = Math.floor(toneFloat);
      const frac = toneFloat - baseTone;
      const threshold = (BAYER_4X4[bayerRow + (gx & 3)] + 0.5) / 16;

      let tone = baseTone + (frac > threshold ? 1 : 0);
      if (tone > 5) tone = 5;

      const col = FOG_PALETTE[tone];
      data[idx] = col[0];
      data[idx + 1] = col[1];
      data[idx + 2] = col[2];
      data[idx + 3] = col[3];
    }
  }

  buf.ctx.putImageData(buf.imgData, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf.canvas, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  ctx.restore();
}

export interface CabinDoorRenderState {
  unlocked: boolean;
  appearProgress: number;
  nearDoor: boolean;
}

export function renderCabinScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  npc: NpcState,
  cabin: CabinState,
  particles: Particle[],
  canTalkToNpc: boolean,
  timeSec: number,
  fogIntensity = 0,
  playerShockTimeLeft = 0,
  doorState: CabinDoorRenderState = { unlocked: false, appearProgress: 0, nearDoor: false }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawFloorAndWalls(ctx);

  if (doorState.unlocked) {
    drawSouthExitDoorMat(ctx, doorState.appearProgress, timeSec);
  }

  const shockElapsed = playerShockTimeLeft > 0 ? Math.max(0, 1.35 - playerShockTimeLeft) : 0;
  const hopY =
    playerShockTimeLeft > 0 && shockElapsed < 0.24
      ? Math.round(Math.sin((shockElapsed / 0.24) * Math.PI) * 4)
      : 0;

  // Y-sort NPC and Player so walking behind or in front of the NPC overlaps naturally
  if (player.y < npc.y) {
    drawPlayer(ctx, player, timeSec, hopY);
    drawNpc(ctx, npc, timeSec);
  } else {
    drawNpc(ctx, npc, timeSec);
    drawPlayer(ctx, player, timeSec, hopY);
  }

  if (doorState.unlocked) {
    drawSouthExitDoorFrame(ctx, doorState.appearProgress, timeSec);
  }

  drawParticles(ctx, particles);

  drawCabinAmbientLight(ctx, cabin, timeSec, {
    fogIntensity,
    doorUnlocked: doorState.unlocked,
  });

  drawGrayFogOverlay(ctx, player, fogIntensity, timeSec);

  // Brief comic flash when shocked
  if (playerShockTimeLeft > 0 && shockElapsed < 0.15) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 250, 240, ${(0.34 * (1 - shockElapsed / 0.15)).toFixed(3)})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.restore();
  }

  if (playerShockTimeLeft > 0) {
    drawPlayerShockEmote(ctx, player, playerShockTimeLeft);
  }

  if (canTalkToNpc && fogIntensity < 0.35) {
    drawNpcPrompt(ctx, npc, timeSec);
  }

  if (doorState.unlocked && doorState.nearDoor && doorState.appearProgress > 0.75) {
    drawPromptBubble(ctx, CABIN_DOOR.x * TILE_SIZE, 158, timeSec);
  }
}

function drawWindowFloorLight(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  cx = Math.round(TEA_CABIN_WINDOW.x * TILE_SIZE),
  curtainProgress = 0,
  timeSec = 0
) {
  const light = getSmoothLightingSnapshot(cabin, timeSec);
  const openBoost = cabin.windowOpen ? 1.25 : 1.0;
  const sunnyBoost = cabin.weather === 'sunny' ? 1.28 : 1.0;
  const curtainDim = Math.max(0.14, 1 - curtainProgress * 0.86);

  const beamRgb = light.windowBeamRgb;
  const finalAlpha = Math.min(0.42, light.windowBeamAlpha * openBoost * sunnyBoost) * curtainDim;
  const shiftX = Math.round(light.windowBeamShiftX);
  const beamBottomY = Math.round(light.windowBeamLength);

  ctx.save();
  // Subtle light streak washing down the lower wainscoting right beneath the window sill
  ctx.fillStyle = rgbaStr(beamRgb, finalAlpha * 0.52);
  ctx.fillRect(cx - 20, 27, 40, 9);

  // Soft outer penumbra glow on floorboards
  const outerGrad = ctx.createLinearGradient(cx, 37, cx + shiftX, beamBottomY + 8);
  outerGrad.addColorStop(0, rgbaStr(beamRgb, finalAlpha * 0.34));
  outerGrad.addColorStop(0.7, rgbaStr(beamRgb, finalAlpha * 0.14));
  outerGrad.addColorStop(1, rgbaStr(beamRgb, 0));
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 23, 37);
  ctx.lineTo(cx + 23, 37);
  ctx.lineTo(cx + 34 + shiftX, beamBottomY + 6);
  ctx.lineTo(cx - 34 + shiftX, beamBottomY + 6);
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createLinearGradient(cx, 37, cx + shiftX, beamBottomY + 2);
  grad.addColorStop(0, rgbaStr(beamRgb, finalAlpha));
  grad.addColorStop(0.65, rgbaStr(beamRgb, finalAlpha * 0.55));
  grad.addColorStop(1, rgbaStr(beamRgb, 0));
  ctx.fillStyle = grad;

  if (cabin.windowOpen) {
    ctx.beginPath();
    ctx.moveTo(cx - 20, 37);
    ctx.lineTo(cx + 20, 37);
    ctx.lineTo(cx + 29 + shiftX, beamBottomY);
    ctx.lineTo(cx - 29 + shiftX, beamBottomY);
    ctx.closePath();
    ctx.fill();
  } else {
    // Twin pane sunbeams separated by the central meeting stile
    ctx.beginPath();
    ctx.moveTo(cx - 19, 37);
    ctx.lineTo(cx - 2, 37);
    ctx.lineTo(cx - 2 + Math.round(shiftX * 0.8), beamBottomY - 4);
    ctx.lineTo(cx - 26 + shiftX, beamBottomY - 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + 2, 37);
    ctx.lineTo(cx + 19, 37);
    ctx.lineTo(cx + 26 + shiftX, beamBottomY - 4);
    ctx.lineTo(cx + 2 + Math.round(shiftX * 0.8), beamBottomY - 4);
    ctx.closePath();
    ctx.fill();

    // Dynamic horizontal casement crossbar (muntin) shadow bar across the floor patch
    const shadowY = Math.round(lerpNum(52, 60, light.weights.sunset * 0.9 + light.weights.morning * 0.4));
    ctx.fillStyle = `rgba(68, 34, 16, ${(0.12 * curtainDim * (1 - light.rainMix * 0.5)).toFixed(3)})`;
    ctx.fillRect(cx - 21 + Math.round(shiftX * 0.4), shadowY, 42, 2);
  }

  // Sunny indoor dust motes dancing inside the sunlit / moonlit floor patch
  if (cabin.weather === 'sunny' && curtainDim > 0.25) {
    const moteAlpha = lerpNum(0.62, 0.36, light.nightFactor) * curtainDim;
    const moteRgb = mixPhaseRgb(
      light.weights,
      [255, 250, 212],
      [255, 246, 192],
      [255, 206, 134],
      [210, 232, 255]
    );
    for (let i = 0; i < 6; i++) {
      const mx = Math.round(cx - 16 + Math.round(shiftX * 0.4) + ((i * 9 + timeSec * (3 + (i % 2))) % 32));
      const my = Math.round(42 + ((i * 11 + Math.sin(timeSec * 1.4 + i) * 5) % 30));
      const pulse = 0.45 + 0.55 * Math.sin(timeSec * 3.1 + i * 1.7);
      ctx.fillStyle = rgbaStr(moteRgb, moteAlpha * pulse);
      ctx.fillRect(mx, my, 1, 1);
    }
  }

  // Rainy open-window damp floor reflection sheen & tiny splash puddles on floorboards
  if (cabin.weather === 'rainy' && cabin.windowOpen && curtainDim > 0.25) {
    const sheenAlpha = lerpNum(0.28, 0.22, light.nightFactor);
    ctx.fillStyle = `rgba(145, 192, 235, ${(sheenAlpha * curtainDim).toFixed(2)})`;
    ctx.fillRect(cx - 14, 41, 11, 4);
    ctx.fillRect(cx + 2, 43, 12, 4);
    ctx.fillRect(cx - 8, 48, 15, 3);
    const ripPhase = (timeSec * 2.4) % 1;
    if (ripPhase < 0.5) {
      const rr = Math.round(ripPhase * 6);
      ctx.fillStyle = `rgba(218, 242, 255, ${(0.48 * (1 - ripPhase * 2)).toFixed(2)})`;
      ctx.fillRect(cx - 5 - rr, 45, Math.max(1, rr * 2), 1);
    }
  }
  ctx.restore();
}

function drawDoubleCasementWindow(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  nearWindow: boolean,
  cx = Math.round(TEA_CABIN_WINDOW.x * TILE_SIZE)
) {
  const light = getSmoothLightingSnapshot(cabin, timeSec);
  const w = light.weights;
  const rainMix = light.rainMix;
  const frameX = cx - 24; // 40
  const frameY = 6;
  const frameW = 48; // x: 40..88
  const frameH = 19; // y: 6..25
  const glassX = cx - 20; // 44
  const glassY = 8;
  const glassW = 40; // x: 44..84
  const glassH = 16; // y: 8..24

  // Wall drop shadow behind frame and sill (deepens slightly in bright daytime)
  const sillShadowAlpha = lerpNum(0.36, 0.22, light.nightFactor);
  px(ctx, frameX - 2, 27, frameW + 4, 2, `rgba(59, 29, 13, ${sillShadowAlpha.toFixed(2)})`);
  px(ctx, frameX + frameW, 7, 2, 20, `rgba(59, 29, 13, ${(sillShadowAlpha * 0.72).toFixed(2)})`);

  // Outer carved cedar frame
  drawOutlinedRect(ctx, frameX, frameY, frameW, frameH, '#8B4921', '#3B1D0D');
  // Inner warm oak jamb bevels
  px(ctx, frameX + 1, frameY + 1, frameW - 2, 1, '#C88146');
  px(ctx, frameX + 1, frameY + 1, 2, frameH - 2, '#A76030');
  px(ctx, frameX + frameW - 3, frameY + 1, 2, frameH - 2, '#A76030');
  px(ctx, frameX + 3, frameY + 1, 1, frameH - 2, '#3B1D0D');
  px(ctx, frameX + frameW - 4, frameY + 1, 1, frameH - 2, '#3B1D0D');

  // Top stepped cornice header molding (x: 38..90, y: 4..8)
  px(ctx, frameX - 2, 4, frameW + 4, 4, '#3B1D0D');
  px(ctx, frameX - 1, 5, frameW + 2, 2, '#A76030');
  px(ctx, frameX - 1, 5, frameW + 2, 1, '#E6B778');
  px(ctx, frameX + 1, 7, frameW - 2, 1, '#6E3718');
  // Subtle wood dowel pegs at header corners
  px(ctx, frameX + 1, 5, 1, 1, '#5A2C12');
  px(ctx, frameX + frameW - 2, 5, 1, 1, '#5A2C12');

  // Thick projecting window sill resting along dado rail (x: 38..90, y: 24..28)
  px(ctx, frameX - 2, 24, frameW + 4, 4, '#3B1D0D');
  px(ctx, frameX - 1, 24, frameW + 2, 1, '#ECC288');
  px(ctx, frameX - 1, 25, frameW + 2, 1, '#C88146');
  px(ctx, frameX, 26, frameW, 1, '#82431E');

  // Dynamic light rim catching the inner jambs & projecting oak window sill
  ctx.fillStyle = rgbaStr(light.windowSillRimRgb, light.windowSillRimAlpha);
  ctx.fillRect(frameX + 3, 24, frameW - 6, 1);
  ctx.fillStyle = rgbaStr(light.windowSillRimRgb, light.windowSillRimAlpha * 0.55);
  ctx.fillRect(frameX + 2, glassY, 1, glassH);
  ctx.fillRect(frameX + frameW - 3, glassY, 1, glassH);

  // --- Outdoor Time & Weather Viewport (x: 44..84, y: 8..24) ---
  ctx.save();
  ctx.beginPath();
  ctx.rect(glassX, glassY, glassW, glassH);
  ctx.clip();

  // 1. Smoothly interpolated sky bands across morning -> afternoon -> sunset -> night & weather
  const sunnySky: [RGB, RGB, RGB, RGB] = [
    mixPhaseRgb(w, [100, 166, 222], [59, 143, 217], [77, 56, 115], [12, 19, 46]),
    mixPhaseRgb(w, [138, 194, 236], [95, 174, 235], [163, 75, 84], [21, 33, 74]),
    mixPhaseRgb(w, [188, 224, 247], [144, 202, 245], [223, 123, 72], [31, 48, 99]),
    mixPhaseRgb(w, [249, 223, 176], [198, 232, 252], [247, 190, 107], [45, 66, 122]),
  ];
  const rainySky: [RGB, RGB, RGB, RGB] = [
    mixPhaseRgb(w, [102, 123, 148], [80, 107, 138], [69, 59, 94], [9, 16, 36]),
    mixPhaseRgb(w, [124, 147, 172], [103, 132, 163], [107, 82, 110], [18, 28, 56]),
    mixPhaseRgb(w, [150, 172, 192], [128, 156, 185], [146, 103, 116], [26, 41, 76]),
    mixPhaseRgb(w, [176, 194, 209], [153, 179, 204], [176, 127, 124], [36, 53, 94]),
  ];
  const skyBand0 = lerpRgb(sunnySky[0], rainySky[0], rainMix);
  for (let i = 0; i < 4; i++) {
    const col = lerpRgb(sunnySky[i], rainySky[i], rainMix);
    px(ctx, glassX, glassY + i * 4, glassW, 4, rgbStr(col));
  }

  // 2. Smooth Sun, Sunset Sun, Crescent Moon & Twinkling Stars
  const dp = light.dp;
  const clearFactor = clamp01(1 - rainMix);
  if (w.night > 0.04) {
    const stars = [
      { x: glassX + 5, y: glassY + 2, s: 2.4 },
      { x: glassX + 12, y: glassY + 5, s: 1.9 },
      { x: glassX + 17, y: glassY + 2, s: 3.1 },
      { x: glassX + 24, y: glassY + 4, s: 2.2 },
      { x: glassX + 35, y: glassY + 6, s: 2.8 },
    ];
    for (let i = 0; i < stars.length; i++) {
      const tw = 0.45 + 0.55 * Math.sin(timeSec * stars[i].s + i * 1.7);
      const starVis = w.night * lerpNum(0.95, 0.25, rainMix);
      if (starVis > 0.05) {
        ctx.fillStyle = `rgba(255, 250, 214, ${(tw * starVis).toFixed(2)})`;
        ctx.fillRect(stars[i].x, stars[i].y, 1, 1);
      }
    }
    if (clearFactor > 0.08) {
      const nt = dp >= 0.78 ? clamp01((dp - 0.78) / 0.22) : 0;
      const moonX = Math.round(cx + 12 - nt * 22);
      const moonY = Math.round(glassY + 6 - Math.sin(nt * Math.PI) * 4);
      const moonAlpha = w.night * clearFactor;
      ctx.fillStyle = `rgba(255, 249, 214, ${moonAlpha.toFixed(2)})`;
      ctx.fillRect(moonX, moonY, 3, 4);
      ctx.fillRect(moonX - 1, moonY + 1, 1, 2);
      ctx.fillStyle = rgbaStr(skyBand0, moonAlpha);
      ctx.fillRect(moonX + 1, moonY, 2, 3);
    }
  }

  const dayVis = (1 - w.night) * clearFactor;
  if (dayVis > 0.05) {
    const sunColor = mixPhaseRgb(
      w,
      [255, 247, 200],
      [255, 223, 109],
      [255, 155, 75],
      [255, 140, 68]
    );
    const sunCore = mixPhaseRgb(
      w,
      [255, 252, 228],
      [255, 249, 207],
      [255, 224, 132],
      [255, 200, 110]
    );
    const sunX = Math.round(mixPhaseNum(w, cx + 11, cx + 1, cx - 9, cx - 12));
    const sunY = Math.round(mixPhaseNum(w, glassY + 7, glassY + 2, glassY + 8, glassY + 12));
    ctx.fillStyle = rgbaStr(sunColor, 0.34 * dayVis);
    ctx.fillRect(sunX - 1, sunY - 1, 5, 5);
    ctx.fillStyle = rgbaStr(sunColor, dayVis);
    ctx.fillRect(sunX, sunY, 3, 3);
    ctx.fillStyle = rgbaStr(sunCore, dayVis);
    ctx.fillRect(sunX + 1, sunY, 2, 2);
  }

  // 3. Drifting layered pixel clouds (smooth color blend)
  const cloudSpeed = cabin.weather === 'breezy' ? 2.8 : cabin.weather === 'rainy' ? 2.1 : 1.05;
  const cloudColorTop = rgbStr(
    lerpRgb(
      mixPhaseRgb(w, [255, 255, 255], [255, 255, 255], [255, 224, 181], [52, 74, 126]),
      mixPhaseRgb(w, [137, 157, 179], [137, 157, 179], [148, 124, 138], [38, 56, 94]),
      rainMix
    )
  );
  const cloudColorBottom = rgbStr(
    lerpRgb(
      mixPhaseRgb(w, [215, 232, 246], [215, 232, 246], [200, 123, 114], [34, 50, 90]),
      mixPhaseRgb(w, [93, 113, 136], [93, 113, 136], [108, 86, 102], [26, 39, 69]),
      rainMix
    )
  );

  const drawCloud = (baseX: number, y: number, wPx: number) => {
    const ox = glassX + Math.round(((baseX + timeSec * cloudSpeed) % (glassW + 20)) - 12);
    px(ctx, ox + 2, y, wPx - 4, 1, cloudColorTop);
    px(ctx, ox + 1, y + 1, wPx - 2, 1, cloudColorTop);
    px(ctx, ox, y + 2, wPx, 1, cloudColorBottom);
  };
  drawCloud(6, glassY + 2, 10);
  drawCloud(28, glassY + 4, 12);
  if (cabin.weather === 'rainy') {
    drawCloud(16, glassY + 1, 14);
  }

  // 4. Distant rolling mountain ridge & tree crowns (smooth color blend)
  const hillFar = rgbStr(
    lerpRgb(
      mixPhaseRgb(w, [102, 156, 125], [102, 156, 125], [92, 67, 102], [23, 38, 74]),
      mixPhaseRgb(w, [74, 104, 110], [74, 104, 110], [74, 72, 92], [17, 27, 51]),
      rainMix
    )
  );
  const hillNear = rgbStr(
    lerpRgb(
      mixPhaseRgb(w, [66, 122, 84], [66, 122, 84], [59, 42, 71], [15, 27, 54]),
      mixPhaseRgb(w, [53, 80, 82], [53, 80, 82], [50, 48, 64], [11, 18, 36]),
      rainMix
    )
  );

  // Stepped ridge silhouette across bottom of viewport
  const ridgeHeights = [10, 10, 11, 11, 12, 12, 11, 11, 10, 11, 12, 13, 13, 12, 11, 10, 10, 11, 11, 12];
  for (let i = 0; i < ridgeHeights.length; i++) {
    const ry = glassY + ridgeHeights[i];
    px(ctx, glassX + i * 2, ry, 2, glassY + glassH - ry, hillFar);
  }

  // Swaying foreground treetops along horizon
  const swayAmp = cabin.weather === 'breezy' ? 1 : cabin.weather === 'rainy' ? 0.6 : 0;
  for (let tx = 0; tx < glassW; tx += 5) {
    const treeH = 3 + ((tx * 7) % 3);
    const sway = swayAmp > 0 ? Math.round(Math.sin(timeSec * 3.6 + tx * 0.4) * swayAmp) : 0;
    const baseY = glassY + glassH - treeH;
    px(ctx, glassX + tx + sway, baseY + 1, 4, treeH - 1, hillNear);
    px(ctx, glassX + tx + 1 + sway, baseY, 2, 1, hillNear);
  }
  px(ctx, glassX, glassY + glassH - 2, glassW, 2, hillNear);

  // Distant warm valley lantern spark fading smoothly in at dusk/night
  if (light.nightFactor > 0.15) {
    const lanternGlow = (0.65 + 0.35 * Math.sin(timeSec * 4.2)) * light.nightFactor;
    ctx.fillStyle = `rgba(255, 214, 102, ${lanternGlow.toFixed(2)})`;
    ctx.fillRect(glassX + 10, glassY + glassH - 3, 1, 1);
  }

  // 5. Seasonal outdoor backdrop particles (Spring blossoms / Summer fireflies / Autumn maple leaves / Winter snow)
  const season = resolveWindowSeason(cabin.dayCount, new Date(), cabin.season);
  const windSpeed = cabin.weather === 'breezy' ? 1.55 : cabin.weather === 'rainy' ? 0.85 : 1.0;
  const fallSpeed = cabin.weather === 'rainy' ? 1.35 : 1.0;
  const dimMix = light.nightFactor * 0.42;

  if (season === 'spring') {
    const springPalette: ReadonlyArray<RGB> = [
      [249, 198, 211], // blush sakura
      [242, 153, 178], // rose petal
      [255, 229, 238], // pale blossom highlight
      [245, 174, 196], // mid petal pink
    ];
    for (let i = 0; i < 8; i++) {
      const seed = i * 1.93;
      const driftX = (timeSec * (5.2 + (i % 3) * 1.4) * windSpeed + i * 6.3 + Math.sin(timeSec * 1.9 + seed) * 2.2) % (glassW + 6);
      const dropY = (timeSec * (3.2 + (i % 4) * 0.7) * fallSpeed + i * 3.1) % (glassH + 4);
      const pxPos = glassX + Math.round(driftX) - 2;
      const pyPos = glassY + Math.round(dropY) - 2;
      const baseRgb = springPalette[i % springPalette.length];
      const col = rgbStr(lerpRgb(baseRgb, [186, 148, 176], dimMix));
      const flip = Math.floor(timeSec * 3.2 + i) % 3;
      if (flip === 0) {
        px(ctx, pxPos, pyPos, 2, 1, col);
      } else if (flip === 1) {
        px(ctx, pxPos, pyPos, 1, 1, col);
        px(ctx, pxPos + 1, pyPos + 1, 1, 1, col);
      } else {
        px(ctx, pxPos, pyPos, 1, 2, col);
      }
    }
  } else if (season === 'summer') {
    if (light.nightFactor > 0.25 && cabin.weather !== 'rainy') {
      for (let i = 0; i < 7; i++) {
        const fx =
          glassX +
          2 +
          Math.round(((i * 5.7 + Math.sin(timeSec * 1.1 + i * 1.6) * 4 + timeSec * 1.4) % (glassW - 4)));
        const fy =
          glassY +
          5 +
          Math.round(((i * 3.1 + Math.cos(timeSec * 1.4 + i * 2.1) * 2.5) % (glassH - 6)));
        const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * 3.1 + i * 1.9), 1.5);
        ctx.fillStyle = `rgba(220, 255, 136, ${(pulse * 0.32).toFixed(2)})`;
        ctx.fillRect(fx - 1, fy - 1, 3, 3);
        ctx.fillStyle = `rgba(248, 255, 198, ${(pulse * 0.92).toFixed(2)})`;
        ctx.fillRect(fx, fy, 1, 1);
      }
    }
  } else if (season === 'autumn') {
    const autumnPalette: ReadonlyArray<RGB> = [
      [217, 78, 52],  // crimson maple
      [232, 130, 46], // burnt amber
      [242, 190, 66], // ginkgo gold
      [181, 84, 42],  // russet oak
    ];
    for (let i = 0; i < 10; i++) {
      const seed = i * 2.17;
      const sway = Math.sin(timeSec * 2.3 + seed) * 2.8;
      const driftX = (timeSec * (4.1 + (i % 3) * 1.1) * windSpeed + i * 5.9 + sway + glassW + 6) % (glassW + 6);
      const dropY = (timeSec * (3.8 + (i % 3) * 0.9) * fallSpeed + i * 2.9) % (glassH + 4);
      const pxPos = glassX + Math.round(driftX) - 2;
      const pyPos = glassY + Math.round(dropY) - 2;
      const baseRgb = autumnPalette[i % autumnPalette.length];
      const col = rgbStr(lerpRgb(baseRgb, [152, 92, 68], dimMix));
      const tumble = Math.floor(timeSec * 2.8 + i) % 4;
      if (tumble === 0) {
        px(ctx, pxPos, pyPos, 2, 1, col);
        px(ctx, pxPos + 1, pyPos + 1, 1, 1, col);
      } else if (tumble === 1) {
        px(ctx, pxPos, pyPos, 1, 2, col);
      } else if (tumble === 2) {
        px(ctx, pxPos, pyPos + 1, 2, 1, col);
        px(ctx, pxPos + 1, pyPos, 1, 1, col);
      } else {
        px(ctx, pxPos, pyPos, 2, 1, col);
      }
    }
  } else if (season === 'winter') {
    for (let i = 0; i < 9; i++) {
      const sway = Math.sin(timeSec * 1.8 + i * 1.5) * 2;
      const fx = glassX + Math.round((timeSec * 2.5 * windSpeed + i * 4.8 + sway + glassW) % glassW);
      const fy = glassY + Math.round((timeSec * 4.2 + i * 2.3) % glassH);
      ctx.fillStyle = `rgba(235, 246, 255, ${(0.72 - dimMix * 0.25).toFixed(2)})`;
      ctx.fillRect(fx, fy, 1, 1);
    }
  }

  // 6. Weather particle animations inside the window view
  if (cabin.weather === 'breezy') {
    const petalCol = rgbStr(
      mixPhaseRgb(w, [244, 197, 206], [255, 244, 194], [255, 216, 174], [214, 236, 255])
    );
    for (let i = 0; i < 4; i++) {
      const pxPos = glassX + Math.round(((timeSec * 11 + i * 11.5) % (glassW + 8)) - 4);
      const pyPos =
        glassY + 2 + Math.round(((timeSec * 4.5 + i * 4.2 + Math.sin(timeSec * 2 + i) * 2) % 12));
      const windDotColor =
        season === 'autumn'
          ? i % 2 === 0
            ? '#F2BE42'
            : '#D94E34'
          : season === 'winter'
          ? '#EAF6FF'
          : season === 'summer'
          ? i % 2 === 0
            ? '#DCFF88'
            : '#FFE993'
          : i % 2 === 0
          ? petalCol
          : '#FFF4C2';
      px(ctx, pxPos, pyPos, 1, 1, windDotColor);
    }
  } else if (cabin.weather === 'rainy') {
    ctx.fillStyle = rgbaStr(
      lerpRgb([220, 240, 255], [155, 192, 240], light.nightFactor),
      lerpNum(0.72, 0.55, light.nightFactor)
    );
    for (let i = 0; i < 12; i++) {
      const rx = glassX + ((i * 7 + Math.floor(timeSec * 18)) % glassW);
      const ry = glassY + ((i * 5 + Math.floor(timeSec * 36)) % glassH);
      ctx.fillRect(rx, ry, 1, 3);
      ctx.fillRect(rx - 1, ry + 2, 1, 2);
    }
  }

  ctx.restore();

  // --- Double Casement Window Doors (双开窗扇) ---
  if (!cabin.windowOpen) {
    // Left casement sash (x: 44..63, y: 8..23)
    px(ctx, glassX, glassY, 1, glassH, '#7A3E1D');
    px(ctx, glassX, glassY, 20, 1, '#7A3E1D');
    px(ctx, glassX, glassY + glassH - 1, 20, 1, '#5E2D13');
    px(ctx, cx - 2, glassY, 2, glassH, '#8B4921');
    px(ctx, cx - 2, glassY + 1, 1, glassH - 2, '#C88146');

    // Right casement sash (x: 64..83, y: 8..23)
    px(ctx, glassX + glassW - 1, glassY, 1, glassH, '#7A3E1D');
    px(ctx, cx, glassY, 20, 1, '#7A3E1D');
    px(ctx, cx, glassY + glassH - 1, 20, 1, '#5E2D13');
    px(ctx, cx, glassY, 2, glassH, '#8B4921');
    px(ctx, cx + 1, glassY + 1, 1, glassH - 2, '#C88146');

    // Crisp dark vertical center seam between the two hinged doors
    px(ctx, cx - 1, glassY, 2, glassH, '#3B1D0D');

    // Slim cottage horizontal muntin crossbars (y = 15)
    px(ctx, glassX + 1, glassY + 7, 17, 1, '#6E381A');
    px(ctx, cx + 2, glassY + 7, 17, 1, '#6E381A');

    // Diagonal glass specular glint streaks (or rainy glass water streaks)
    if (cabin.weather === 'rainy') {
      ctx.fillStyle = rgbaStr(lerpRgb([210, 236, 255], [160, 198, 245], light.nightFactor), 0.45);
      for (let i = 0; i < 6; i++) {
        const sx = glassX + 3 + ((i * 6) % (glassW - 6));
        const sy = glassY + 1 + ((i * 5 + Math.floor(timeSec * 12)) % (glassH - 4));
        ctx.fillRect(sx, sy, 1, 3);
      }
    } else {
      const glintRgb = mixPhaseRgb(
        w,
        [255, 252, 224],
        [255, 255, 255],
        [255, 214, 152],
        [198, 228, 255]
      );
      ctx.fillStyle = rgbaStr(glintRgb, cabin.weather === 'sunny' ? 0.36 : 0.25);
      ctx.fillRect(glassX + 3, glassY + 2, 2, 1);
      ctx.fillRect(glassX + 2, glassY + 3, 2, 1);
      ctx.fillRect(glassX + 2, glassY + 4, 1, 1);
      ctx.fillRect(glassX + 4, glassY + 10, 2, 1);
      ctx.fillRect(glassX + 3, glassY + 11, 2, 1);

      ctx.fillRect(cx + 4, glassY + 2, 2, 1);
      ctx.fillRect(cx + 3, glassY + 3, 2, 1);
      ctx.fillRect(cx + 3, glassY + 4, 1, 1);
      ctx.fillRect(cx + 5, glassY + 10, 2, 1);
      ctx.fillRect(cx + 4, glassY + 11, 2, 1);
    }

    // Central twin brass casement latches
    px(ctx, cx - 2, glassY + 6, 4, 3, '#3B1D0D');
    px(ctx, cx - 2, glassY + 6, 1, 3, '#D89F34');
    px(ctx, cx + 1, glassY + 6, 1, 3, '#D89F34');
    px(ctx, cx - 2, glassY + 6, 1, 1, '#FFF5B8');
    px(ctx, cx + 1, glassY + 6, 1, 1, '#FFF5B8');
  } else {
    // Open state: two hinged casement doors swung outward to left & right sides
    const openGlassTint = rgbaStr(lerpRgb(skyBand0, light.windowBeamRgb, 0.55), 0.48);
    // Left open wing (x: 36..44, y: 7..25)
    px(ctx, frameX - 4, frameY + 1, 8, frameH - 1, '#3B1D0D');
    px(ctx, frameX - 3, frameY + 2, 6, frameH - 3, '#9A5628');
    px(ctx, frameX - 3, frameY + 2, 1, frameH - 3, '#D59352');
    ctx.fillStyle = openGlassTint;
    ctx.fillRect(frameX - 2, frameY + 3, 4, 5);
    ctx.fillRect(frameX - 2, frameY + 10, 4, 6);
    px(ctx, frameX - 2, frameY + 9, 4, 1, '#7A3E1D');
    // Swung-open brass handle on outer edge
    px(ctx, frameX - 4, frameY + 9, 1, 2, '#F2C94C');

    // Right open wing (x: 84..92, y: 7..25)
    px(ctx, frameX + frameW - 4, frameY + 1, 8, frameH - 1, '#3B1D0D');
    px(ctx, frameX + frameW - 3, frameY + 2, 6, frameH - 3, '#9A5628');
    px(ctx, frameX + frameW + 2, frameY + 2, 1, frameH - 3, '#D59352');
    ctx.fillStyle = openGlassTint;
    ctx.fillRect(frameX + frameW - 2, frameY + 3, 4, 5);
    ctx.fillRect(frameX + frameW - 2, frameY + 10, 4, 6);
    px(ctx, frameX + frameW - 2, frameY + 9, 4, 1, '#7A3E1D');
    // Swung-open brass handle on outer edge
    px(ctx, frameX + frameW + 3, frameY + 9, 1, 2, '#F2C94C');
  }

  // Outer brass barrel hinges on jambs
  px(ctx, frameX + 2, glassY + 2, 2, 2, '#523314');
  px(ctx, frameX + 2, glassY + 2, 1, 1, '#FCE068');
  px(ctx, frameX + 2, glassY + 12, 2, 2, '#523314');
  px(ctx, frameX + 2, glassY + 12, 1, 1, '#FCE068');

  px(ctx, frameX + frameW - 4, glassY + 2, 2, 2, '#523314');
  px(ctx, frameX + frameW - 3, glassY + 2, 1, 1, '#FCE068');
  px(ctx, frameX + frameW - 4, glassY + 12, 2, 2, '#523314');
  px(ctx, frameX + frameW - 3, glassY + 12, 1, 1, '#FCE068');

  if (nearWindow) {
    drawPromptBubble(ctx, cx, 33, timeSec);
  }
}

function drawStardew2FWindowCurtains(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  curtainProgress: number, // 0 = tied open, 1 = drawn closed
  nearCurtain: boolean,
  cx = 128
) {
  const innerLeft = cx - 25; // 103
  const innerRight = cx + 25; // 153
  const drapeTop = 4;
  const drapeH = 29; // y: 4..33 (clears y: 35 floor line)
  const panelW = Math.round(8 + curtainProgress * 17); // 8px open -> 25px closed
  const breezeActive = cabin.windowOpen || cabin.weather === 'breezy';
  const sway = breezeActive ? Math.round(Math.sin(timeSec * 2.7) * 0.7) : 0;

  // 1. Turned walnut & brass curtain rod above window header (y: 2..4)
  px(ctx, cx - 27, 2, 54, 3, '#3B1D0D');
  px(ctx, cx - 26, 3, 52, 1, '#D8A23C');
  px(ctx, cx - 24, 3, 48, 1, '#FCE068');
  // Brass ball finials at both ends
  px(ctx, cx - 28, 2, 2, 3, '#3B1D0D');
  px(ctx, cx - 28, 2, 2, 2, '#E5B94C');
  px(ctx, cx - 28, 2, 1, 1, '#FFF5B8');
  px(ctx, cx + 26, 2, 2, 3, '#3B1D0D');
  px(ctx, cx + 26, 2, 2, 2, '#E5B94C');
  px(ctx, cx + 26, 2, 1, 1, '#FFF5B8');

  // Subtle wall shadow cast beneath curtain panels
  px(ctx, innerLeft, drapeTop + drapeH, panelW, 2, 'rgba(46, 18, 8, 0.22)');
  px(ctx, innerRight - panelW, drapeTop + drapeH, panelW, 2, 'rgba(46, 18, 8, 0.22)');

  // When night & room lamp lit behind drawn curtains, warm cream fabric glows subtly warmer
  const isWarmLit = cabin.timeOfDay !== 'night' || cabin.lampOn;
  const baseTone = isWarmLit ? '#EFE4CA' : '#CFC5B2';
  const hiTone = isWarmLit ? '#FFF9EC' : '#E5DDD0';
  const midTone = isWarmLit ? '#DFCEAC' : '#B8AE9B';
  const shadowTone = isWarmLit ? '#C1AB84' : '#968D7C';

  const drawPanel = (xStart: number, pw: number, isLeft: boolean) => {
    const tiePinch = curtainProgress < 0.45 ? Math.round((1 - curtainProgress / 0.45) * 2) : 0;

    for (let dy = 0; dy < drapeH; dy++) {
      const y = drapeTop + dy;
      // Hourglass cinch around tie-back band (dy: 12..17) when gathered open
      const inPinch = dy >= 11 && dy <= 18;
      const pinchAmt =
        tiePinch > 0 && inPinch
          ? dy >= 13 && dy <= 16
            ? tiePinch
            : Math.max(0, tiePinch - 1)
          : 0;
      const hemSway = dy >= drapeH - 5 ? sway : 0;
      const rowW = Math.max(4, pw - pinchAmt);
      const rowX = isLeft
        ? xStart + (dy >= drapeH - 5 && curtainProgress < 0.5 ? hemSway : 0)
        : xStart + (pw - rowW) + (dy >= drapeH - 5 && curtainProgress < 0.5 ? hemSway : 0);

      // Crisp dark outline
      px(ctx, rowX, y, rowW, 1, '#3E281C');
      if (rowW <= 2) continue;
      // Main linen body
      px(ctx, rowX + 1, y, rowW - 2, 1, baseTone);

      // Vertical pleated folds
      for (let ox = 2; ox < rowW - 2; ox += 3) {
        px(ctx, rowX + ox, y, 1, 1, ox % 6 === 2 ? shadowTone : midTone);
        if (ox + 1 < rowW - 1) {
          px(ctx, rowX + ox + 1, y, 1, 1, hiTone);
        }
      }

      // Sage-celadon inner border piping matching the bed quilt
      const innerTrimX = isLeft ? rowX + rowW - 2 : rowX + 1;
      px(ctx, innerTrimX, y, 1, 1, '#5A8261');

      // Decorative woven sage & gold hem along bottom 4 rows
      if (dy === drapeH - 5) {
        px(ctx, rowX + 1, y, rowW - 2, 1, '#DFB154');
      } else if (dy >= drapeH - 4 && dy <= drapeH - 2) {
        px(ctx, rowX + 1, y, rowW - 2, 1, dy === drapeH - 4 ? '#628F6B' : '#4C7354');
      } else if (dy === drapeH - 1) {
        px(ctx, rowX, y, rowW, 1, '#3E281C');
      }
    }

    // Golden cord tie-back & tassel when gathered open
    if (curtainProgress < 0.55) {
      const tieY = drapeTop + 14;
      const tieX = isLeft ? xStart + 1 : xStart + pw - Math.max(4, pw - tiePinch);
      const tieW = Math.max(2, pw - tiePinch - 2);
      px(ctx, tieX, tieY, tieW, 1, '#E5B94C');
      px(ctx, isLeft ? xStart + 1 : xStart + pw - 3, tieY + 1, 2, 2, '#FFF3B0');
    }

    // Brass curtain rings along top edge
    for (let rx = xStart + 1; rx <= xStart + pw - 2; rx += 3) {
      px(ctx, rx, drapeTop - 1, 1, 2, '#F2C94C');
    }
  };

  drawPanel(innerLeft, panelW, true);
  drawPanel(innerRight - panelW, panelW, false);

  if (nearCurtain) {
    drawPromptBubble(ctx, cx, 33, timeSec);
  }
}

function drawStardewUpstairsStaircase(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearStairs: boolean
) {
  // Front-left carved oak staircase ascending to 2F (x: 17..51, y: 112..173)
  // Soft floor contact shadows
  px(ctx, 17, 114, 36, 59, 'rgba(54, 24, 10, 0.22)');
  px(ctx, 50, 117, 3, 55, 'rgba(54, 24, 10, 0.24)');

  // Outer timber casing & upper stairwell alcove leading up into 2F ceiling
  drawOutlinedRect(ctx, 17, 112, 32, 16, '#4A2411', '#3B1D0D');
  px(ctx, 18, 113, 30, 3, '#A76030');
  px(ctx, 18, 113, 30, 1, '#ECC288');
  // Recessed deep upper stairwell shadow
  px(ctx, 20, 116, 26, 12, '#2B1308');
  px(ctx, 21, 117, 24, 5, '#1D0C05');
  // Warm subtle sconce glow inside stairwell mouth
  const sconceGlow = 0.14 + Math.sin(timeSec * 3.8) * 0.03;
  ctx.fillStyle = `rgba(255, 210, 122, ${sconceGlow.toFixed(3)})`;
  ctx.fillRect(20, 117, 16, 10);
  // Tiny brass wall bracket lantern on inner left cheek
  px(ctx, 20, 119, 2, 3, '#523314');
  px(ctx, 21, 120, 2, 2, '#FFE47D');

  // Left inner stair skirt along timber wall
  px(ctx, 17, 126, 3, 31, '#5E2E14');
  px(ctx, 18, 126, 1, 31, '#9A5628');

  // 6 ascending carved oak steps (y: 126..156, 5px pitch each)
  const treadColors = ['#BC753B', '#C78044', '#D18B4D', '#DA9657', '#E09F60', '#E5A869'];
  for (let i = 0; i < 6; i++) {
    const sy = 126 + i * 5;
    // Step tread surface
    px(ctx, 20, sy, 26, 3, treadColors[i]);
    // Bullnose sunlit step lip
    px(ctx, 20, sy + 2, 26, 1, i >= 3 ? '#F2C68D' : '#DBA164');
    // Step plank grain ticks
    px(ctx, 22 + ((i * 5) % 4), sy + 1, 2, 1, '#A6612C');
    px(ctx, 41 + (i % 2), sy + 1, 2, 1, '#A6612C');
    // Vertical shadowed riser face
    px(ctx, 20, sy + 3, 26, 2, '#6A3617');
    px(ctx, 20, sy + 4, 26, 1, '#47210D');

    // Woven terracotta Stardew stair runner carpet down the center (x: 26..40)
    px(ctx, 26, sy, 14, 3, '#9E3A30');
    px(ctx, 27, sy, 12, 3, '#C45947');
    px(ctx, 28, sy, 1, 3, '#E8B178');
    px(ctx, 37, sy, 1, 3, '#E8B178');
    // Runner shadow on riser
    px(ctx, 26, sy + 3, 14, 2, '#63221C');
    // Brass stair rod tucked neatly into step crease
    px(ctx, 25, sy, 16, 1, '#E2B23E');
    px(ctx, 26, sy, 4, 1, '#FFF3B0');
    px(ctx, 36, sy, 3, 1, '#FFF3B0');
  }

  // Open right-facing bottom entry landing platform (y: 156..172, x: 17..52)
  px(ctx, 17, 156, 35, 17, '#3B1D0D');
  px(ctx, 18, 157, 33, 13, '#E5A869');
  // Oak landing plank grooves
  px(ctx, 18, 161, 33, 1, '#B36E38');
  px(ctx, 18, 166, 33, 1, '#B36E38');
  px(ctx, 21, 159, 1, 2, '#A6612C');
  px(ctx, 44, 163, 1, 3, '#A6612C');
  // Welcoming right-edge bullnose step & front riser trim
  px(ctx, 50, 157, 1, 13, '#F4CC96');
  px(ctx, 51, 157, 1, 14, '#7D421E');
  px(ctx, 18, 170, 33, 2, '#7D421E');
  px(ctx, 18, 171, 33, 1, '#542912');

  // Runner carpet ending neatly on bottom landing with cream fringe
  px(ctx, 26, 157, 14, 9, '#9E3A30');
  px(ctx, 27, 157, 12, 8, '#C45947');
  px(ctx, 28, 157, 1, 8, '#E8B178');
  px(ctx, 37, 157, 1, 8, '#E8B178');
  for (let fx = 27; fx <= 38; fx += 2) {
    px(ctx, fx, 166, 1, 2, '#F4DFB8');
  }

  // Right-side turned oak balustrade & sloped handrail (x: 45..51, y: 112..161)
  // Upper corner post
  drawOutlinedRect(ctx, 45, 112, 6, 15, '#8B4921', '#3B1D0D');
  px(ctx, 46, 113, 2, 13, '#C88146');
  px(ctx, 46, 112, 4, 2, '#ECC288');

  // Sloped stringer & balusters connecting top post (y=114) to bottom newel post (y=151)
  for (let s = 0; s < 5; s++) {
    const bx = 46;
    const by = 123 + s * 6;
    px(ctx, bx, by, 4, 7, '#3B1D0D');
    px(ctx, bx + 1, by + 1, 2, 5, '#9A5628');
    px(ctx, bx + 1, by + 1, 1, 4, '#D59352');
  }
  // Continuous handrail spine
  px(ctx, 45, 120, 5, 34, '#3B1D0D');
  px(ctx, 46, 121, 3, 32, '#A76030');
  px(ctx, 46, 121, 1, 32, '#ECC288');

  // Bottom turned newel post with brass collar & carved finial ball
  drawOutlinedRect(ctx, 45, 149, 7, 13, '#8B4921', '#3B1D0D');
  px(ctx, 46, 150, 2, 11, '#C88146');
  px(ctx, 46, 148, 5, 2, '#3B1D0D');
  px(ctx, 47, 148, 3, 1, '#ECC288');
  px(ctx, 46, 151, 5, 1, '#E8B740'); // brass collar

  // Subtle glowing step glint when standing beside stairs
  if (nearStairs) {
    const arrowBob = Math.floor(timeSec * 3) % 2;
    px(ctx, 54 + arrowBob, 162, 2, 3, '#FFF3B8');
    px(ctx, 53 + arrowBob, 163, 1, 1, '#FFF3B8');
    drawPromptBubble(ctx, TEA_CABIN_STAIRS.x * TILE_SIZE + 14, 140, timeSec);
  }
}

function drawStardewDownstairsStairwell(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearStairs: boolean
) {
  // Front-left descending stairwell on 2F (x: 17..52, y: 112..173)
  px(ctx, 17, 114, 36, 59, 'rgba(54, 24, 10, 0.22)');

  // Stairwell recess cut into 2F floorboards (x: 19..46, y: 118..158)
  px(ctx, 18, 117, 29, 43, '#3B1D0D');
  // Warm bounce light coming up from 1F stairwell
  const warmSteps = ['#34180B', '#4B2411', '#693419', '#8A4923', '#AD6333', '#CC7F46'];
  for (let i = 0; i < 6; i++) {
    const sy = 120 + i * 6;
    px(ctx, 20, sy, 25, 4, warmSteps[i]);
    px(ctx, 20, sy + 3, 25, 1, i >= 3 ? '#E09F60' : '#7C421E');
    px(ctx, 20, sy + 4, 25, 2, '#2B1308');
    // Runner carpet descending into the warm glow
    const rugCols = ['#5E211C', '#782B24', '#94362C', '#AD4336', '#BC5141', '#C45947'];
    px(ctx, 26, sy, 13, 4, rugCols[i]);
    px(ctx, 27, sy, 1, 4, '#B5804D');
    px(ctx, 37, sy, 1, 4, '#B5804D');
  }

  // Open right-facing landing at bottom (y: 156..172)
  px(ctx, 17, 156, 35, 17, '#3B1D0D');
  px(ctx, 18, 157, 33, 13, '#E5A869');
  px(ctx, 18, 161, 33, 1, '#B36E38');
  px(ctx, 18, 166, 33, 1, '#B36E38');
  px(ctx, 50, 157, 1, 13, '#F4CC96');
  px(ctx, 51, 157, 1, 14, '#7D421E');
  px(ctx, 18, 170, 33, 2, '#7D421E');

  // Runner carpet ending cleanly on 2F landing
  px(ctx, 26, 157, 13, 9, '#9E3A30');
  px(ctx, 27, 157, 11, 8, '#C45947');
  px(ctx, 28, 157, 1, 8, '#E8B178');
  px(ctx, 36, 157, 1, 8, '#E8B178');
  for (let fx = 27; fx <= 37; fx += 2) {
    px(ctx, fx, 166, 1, 2, '#F4DFB8');
  }

  // Protective 3-sided Stardew oak balustrade around stairwell opening
  // North horizontal rail (x: 17..50, y: 111..120)
  px(ctx, 17, 111, 33, 8, '#3B1D0D');
  px(ctx, 18, 112, 31, 3, '#A76030');
  px(ctx, 18, 112, 31, 1, '#ECC288');
  for (let bx = 22; bx <= 42; bx += 5) {
    px(ctx, bx, 115, 2, 4, '#8B4921');
  }
  // Right vertical balustrade (x: 45..51, y: 114..161)
  px(ctx, 45, 114, 5, 38, '#3B1D0D');
  px(ctx, 46, 115, 3, 36, '#A76030');
  px(ctx, 46, 115, 1, 36, '#ECC288');
  // Corner & bottom turned newel posts
  drawOutlinedRect(ctx, 45, 111, 6, 10, '#8B4921', '#3B1D0D');
  px(ctx, 46, 111, 4, 2, '#ECC288');
  drawOutlinedRect(ctx, 45, 149, 7, 13, '#8B4921', '#3B1D0D');
  px(ctx, 46, 150, 2, 11, '#C88146');
  px(ctx, 47, 148, 3, 1, '#ECC288');
  px(ctx, 46, 151, 5, 1, '#E8B740');

  if (nearStairs) {
    drawPromptBubble(ctx, TEA_CABIN_STAIRS.x * TILE_SIZE + 14, 140, timeSec);
  }
}

let hearthRugCanvas: HTMLCanvasElement | null = null;

function ensureHearthRugCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (hearthRugCanvas) return hearthRugCanvas;

  const w = 88;
  const h = 56;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const rctx = off.getContext('2d');
  if (!rctx) return null;
  rctx.imageSmoothingEnabled = false;

  const cx = 44;
  const cy = 27;
  const rx = 41;
  const ry = 24.5;

  // 1. Soft woven contact shadow shifted 1px down
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - (cy + 1);
      const d = Math.hypot(dx / (rx + 1.2), dy / (ry + 1.0));
      if (d <= 1.0) {
        px(rctx, x, y, 1, 1, 'rgba(54, 24, 10, 0.22)');
      }
    }
  }

  // 2. Main circular/2.5D-foreshortened woven rug & retro pixel pattern rings
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx / rx, dy / ry);
      const angle = Math.atan2(dy / ry, dx / rx);
      const weave = (x + y) % 2 === 0;

      // Subtle fringe tassels along left, right & front-bottom edge
      if (d > 1.0 && d <= 1.07 && dy > -6) {
        const seg = Math.round(((angle + Math.PI) / (Math.PI * 2)) * 40);
        if (seg % 2 === 0) {
          px(rctx, x, y, 1, 1, weave ? '#F2DFBA' : '#D4B686');
        }
        continue;
      }

      if (d > 1.0) continue;

      if (d > 0.95) {
        // Dark espresso-burgundy Stardew outline
        px(rctx, x, y, 1, 1, '#4A1E17');
      } else if (d > 0.83) {
        // Cream & ochre braided scalloped outer border
        const braidStep = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 32);
        if (d > 0.88 && d < 0.92 && braidStep % 2 === 0) {
          px(rctx, x, y, 1, 1, braidStep % 4 === 0 ? '#C98332' : '#9E3830');
        } else {
          px(rctx, x, y, 1, 1, weave ? '#EBD6AF' : '#DCC090');
        }
      } else if (d > 0.79) {
        // Inner warm espresso stitching ring
        px(rctx, x, y, 1, 1, '#5D241C');
      } else if (d > 0.54) {
        // Heritage terracotta-crimson woven field
        const weft = (x * 3 + y) % 5 === 0;
        px(rctx, x, y, 1, 1, weft ? '#95322A' : weave ? '#B8473D' : '#A63A32');
      } else if (d > 0.505) {
        // Outer golden-thread piping
        px(rctx, x, y, 1, 1, '#DCA444');
      } else if (d > 0.42) {
        // Retro olive-sage band with cream cross-stitch dots
        const dotStep = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 24);
        if (d > 0.445 && d < 0.48 && dotStep % 2 === 0) {
          px(rctx, x, y, 1, 1, '#EFE0BE');
        } else {
          px(rctx, x, y, 1, 1, weave ? '#70864D' : '#5E723F');
        }
      } else if (d > 0.385) {
        // Inner golden-thread piping
        px(rctx, x, y, 1, 1, '#E2B24E');
      } else {
        // Warm oatmeal-ivory center medallion
        px(rctx, x, y, 1, 1, weave ? '#F2DFBA' : '#E7CFA4');
      }
    }
  }

  // 3. Eight retro cross-stitch floral/diamond motifs around the crimson ring
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const fx = Math.round(cx + Math.cos(a) * rx * 0.67);
    const fy = Math.round(cy + Math.sin(a) * ry * 0.67);
    px(rctx, fx, fy - 1, 1, 3, '#F2C96B');
    px(rctx, fx - 2, fy, 5, 1, '#F2C96B');
    px(rctx, fx - 1, fy, 3, 1, '#FFF1C7');
    px(rctx, fx, fy, 1, 1, '#688244');
  }

  // 4. Center retro 8-point Stardew pixel star / compass rose medallion
  // Outer sage corner tips
  for (const [sx, sy] of [
    [-5, -3],
    [5, -3],
    [-5, 3],
    [5, 3],
  ]) {
    px(rctx, cx + sx, cy + sy, 1, 1, '#5E7540');
  }
  // Golden diagonal petals
  px(rctx, cx - 3, cy - 2, 2, 1, '#D89C3C');
  px(rctx, cx + 2, cy - 2, 2, 1, '#D89C3C');
  px(rctx, cx - 3, cy + 2, 2, 1, '#D89C3C');
  px(rctx, cx + 2, cy + 2, 2, 1, '#D89C3C');
  // Crimson cardinal diamond arms
  px(rctx, cx - 1, cy - 5, 3, 11, '#A83B32');
  px(rctx, cx - 8, cy - 1, 17, 3, '#A83B32');
  px(rctx, cx - 5, cy - 2, 11, 5, '#B8473D');
  px(rctx, cx - 3, cy - 3, 7, 7, '#A83B32');
  // Bright cream & gold inner star highlight
  px(rctx, cx, cy - 3, 1, 7, '#E8BA62');
  px(rctx, cx - 4, cy, 9, 1, '#E8BA62');
  px(rctx, cx - 1, cy - 1, 3, 3, '#D89C3C');
  px(rctx, cx, cy, 1, 1, '#FFF5D6');

  hearthRugCanvas = off;
  return hearthRugCanvas;
}

function drawStardewHearthRug(ctx: CanvasRenderingContext2D) {
  const rug = ensureHearthRugCanvas();
  if (!rug) return;
  // Centered beneath fireplace (cx=179) & wrapping around corner clock (cx=225)
  ctx.drawImage(rug, 196 - 44, 63 - 27);
}

function drawFireplaceFloorGlow(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number
) {
  if (!cabin.fireplaceLit) return;
  const light = getSmoothLightingSnapshot(cabin, timeSec);
  const cx = TEA_CABIN_FIREPLACE.cx;
  const cy = TEA_CABIN_FIREPLACE.baseY - 2;
  const flicker = 0.92 + Math.sin(timeSec * 7.2) * 0.05 + Math.cos(timeSec * 11.5) * 0.03;
  const radius = Math.round(42 + light.fireplaceNightReach * 30);
  const alpha = Math.min(0.48, 0.20 * flicker * light.fireplaceBoost);

  drawRadialGlowSprite(
    ctx,
    cx,
    cy + 14,
    radius,
    [
      { offset: 0, r: 255, g: 206, b: 108, a: 1 },
      { offset: 0.45, r: 255, g: 138, b: 52, a: 0.6 },
      { offset: 0.8, r: 255, g: 98, b: 32, a: 0.22 },
      { offset: 1, r: 255, g: 96, b: 32, a: 0 },
    ],
    alpha,
    4,
    0,
    -14
  );
}

function drawStardewMoonDisplayShelf(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearShelf: boolean
) {
  const cx = TEA_CABIN_SHELF.cx; // 123
  const baseY = TEA_CABIN_SHELF.baseY; // 44
  const circCy = baseY - 21.5; // 22.5
  const rx = 19.5;
  const ry = 16.5;

  // Floor & right-side wall contact shadows
  px(ctx, cx - 18, baseY - 2, 36, 4, 'rgba(54, 24, 10, 0.28)');
  px(ctx, cx + 19, 14, 2, 26, 'rgba(42, 18, 8, 0.20)');

  // 1. Subtle recessed ambient backdrop & interior compartments inside moon circle
  for (let dy = -17; dy <= 16; dy++) {
    for (let dx = -20; dx <= 20; dx++) {
      const d = Math.hypot(dx / rx, dy / ry);
      if (d < 0.87) {
        px(ctx, cx + dx, Math.round(circCy + dy), 1, 1, 'rgba(46, 22, 10, 0.22)');
      }
    }
  }

  // 2. Stepped Bogu interior shelves (dark underside + warm rosewood top highlight)
  const drawShelfBar = (x: number, y: number, w: number) => {
    px(ctx, x, y, w, 2, '#2D140A');
    px(ctx, x, y, w, 1, '#AE6439');
  };
  const drawShelfPost = (x: number, y: number, h: number) => {
    px(ctx, x, y, 2, h, '#2D140A');
    px(ctx, x, y, 1, h, '#874626');
  };

  // Upper half stepped geometry
  drawShelfPost(cx - 11, 12, 5);
  drawShelfPost(cx + 10, 12, 5);
  drawShelfPost(cx - 6, 9, 8);
  drawShelfPost(cx + 5, 9, 8);
  drawShelfBar(cx - 11, 11, 5);
  drawShelfBar(cx + 6, 11, 5);
  drawShelfBar(cx - 6, 15, 12);
  drawShelfBar(cx - 15, 16, 10);
  drawShelfBar(cx + 5, 16, 10);

  // Main horizontal central bar
  drawShelfBar(cx - 17, 22, 34);

  // Lower half stepped geometry
  drawShelfPost(cx - 10, 24, 8);
  drawShelfPost(cx + 9, 24, 8);
  drawShelfPost(cx - 6, 29, 9);
  drawShelfPost(cx + 5, 29, 9);
  drawShelfBar(cx - 6, 29, 12);
  drawShelfBar(cx - 14, 31, 8);
  drawShelfBar(cx + 6, 31, 8);

  // Central vertical divider spine spanning top to bottom
  px(ctx, cx - 1, 8, 2, 29, '#2D140A');
  px(ctx, cx, 8, 1, 29, '#94502D');

  // 3. Curated Pixel-Art Tea Ware displayed across the stepped niches
  // Top-center left niche: celadon lidded tea caddy
  px(ctx, cx - 5, 12, 3, 3, '#4E8780');
  px(ctx, cx - 4, 11, 2, 1, '#9FD9CE');
  px(ctx, cx - 5, 13, 1, 2, '#7BB8AF');

  // Top-center right niche: crimson-glaze clay tea jar
  px(ctx, cx + 2, 12, 3, 3, '#963129');
  px(ctx, cx + 2, 12, 2, 2, '#CF584C');
  px(ctx, cx + 3, 11, 1, 1, '#E89B74');

  // Upper-left shelf (above y=16): pair of ivory porcelain tasting cups
  px(ctx, cx - 10, 14, 2, 2, '#EAE2D0');
  px(ctx, cx - 7, 14, 2, 2, '#FFF9EB');

  // Upper-right shelf (above y=16): small dark clay tea canister
  px(ctx, cx + 7, 13, 3, 3, '#543526');
  px(ctx, cx + 7, 13, 2, 1, '#916044');

  // Main middle shelf far-left: Yixing purple-clay teapot (紫砂壶)
  px(ctx, cx - 15, 19, 4, 3, '#7C3222');
  px(ctx, cx - 14, 19, 2, 2, '#B3533C');
  px(ctx, cx - 14, 18, 2, 1, '#D17456'); // lid knob
  px(ctx, cx - 16, 20, 1, 1, '#9E4632'); // spout
  px(ctx, cx - 11, 20, 1, 1, '#5E2418'); // handle

  // Main middle shelf inner-left: cream porcelain gaiwan (盖碗) & saucer
  px(ctx, cx - 8, 21, 5, 1, '#B39F82');
  px(ctx, cx - 7, 19, 3, 2, '#F7F0DF');
  px(ctx, cx - 6, 18, 2, 1, '#FFFFFF');

  // Main middle shelf inner-right: twin jade celadon teacups (青瓷对杯)
  px(ctx, cx + 2, 20, 2, 2, '#5F9974');
  px(ctx, cx + 2, 20, 1, 1, '#9ED6B2');
  px(ctx, cx + 5, 20, 2, 2, '#5F9974');
  px(ctx, cx + 5, 20, 1, 1, '#9ED6B2');

  // Main middle shelf far-right: slate stoneware tea pitcher (公道杯) & cup
  px(ctx, cx + 10, 18, 3, 4, '#465159');
  px(ctx, cx + 10, 19, 2, 2, '#788894');
  px(ctx, cx + 14, 20, 2, 2, '#D9C08C');

  // Lower-left outer bay (above y=31): bamboo tea tray & tiny cup
  px(ctx, cx - 13, 30, 5, 1, '#B0743B');
  px(ctx, cx - 12, 28, 2, 2, '#F4EAD2');

  // Lower-left inner alcove (above y=29): warm ochre chawan tea bowl
  px(ctx, cx - 5, 27, 3, 2, '#B87639');
  px(ctx, cx - 4, 27, 2, 1, '#E6B373');

  // Lower-right inner alcove (above y=29): blue-and-white porcelain tea vase
  px(ctx, cx + 2, 25, 3, 4, '#E6EDF2');
  px(ctx, cx + 2, 26, 3, 1, '#3B66A8');
  px(ctx, cx + 3, 28, 2, 1, '#4D7DC2');

  // Lower-right outer bay (above y=31): glazed terracotta kyusu teapot
  px(ctx, cx + 7, 29, 3, 2, '#A6462E');
  px(ctx, cx + 8, 28, 2, 1, '#DB6C4B');
  px(ctx, cx + 10, 29, 1, 1, '#7C3222');

  // Bottom deck left & right (resting on plinth top y=37): stacked porcelain teacups & tea caddy
  px(ctx, cx - 9, 35, 3, 2, '#E8DFCC');
  px(ctx, cx - 8, 34, 2, 1, '#FFFDF7');
  px(ctx, cx - 5, 35, 3, 2, '#5E8A6E');
  px(ctx, cx + 3, 34, 3, 3, '#7C4326');
  px(ctx, cx + 3, 34, 2, 1, '#B8744B');
  px(ctx, cx + 7, 35, 3, 2, '#F2E7CF');

  // 4. Sculpted circular outer double-bevel rosewood frame
  for (let dy = -17; dy <= 16; dy++) {
    for (let dx = -20; dx <= 20; dx++) {
      const pyPos = Math.round(circCy + dy);
      if (pyPos > 37) continue; // bottom arc transitions cleanly into drawer plinth
      const d = Math.hypot(dx / rx, dy / ry);
      if (d >= 0.87 && d <= 1.0) {
        if (d >= 0.945 || d <= 0.895) {
          px(ctx, cx + dx, pyPos, 1, 1, '#2D140A');
        } else {
          const light = dx + dy < -5 ? '#BA6E3E' : dx + dy > 8 ? '#522613' : '#7D4023';
          px(ctx, cx + dx, pyPos, 1, 1, light);
        }
      }
    }
  }

  // 5. Carved openwork corner spandrels (角花牙板) bridging outer curve to plinth
  // Left spandrel
  px(ctx, cx - 16, 33, 4, 4, '#2D140A');
  px(ctx, cx - 15, 34, 2, 2, '#7D4023');
  px(ctx, cx - 15, 35, 1, 1, '#4A2111');
  // Right spandrel
  px(ctx, cx + 12, 33, 4, 4, '#2D140A');
  px(ctx, cx + 13, 34, 2, 2, '#7D4023');
  px(ctx, cx + 14, 35, 1, 1, '#4A2111');

  // 6. Low 4-drawer walnut plinth cabinet & carved bracket feet (y: 37..44)
  // Top plinth ledge
  px(ctx, cx - 17, 37, 34, 2, '#2D140A');
  px(ctx, cx - 16, 37, 32, 1, '#B3693D');
  // Cabinet body
  drawOutlinedRect(ctx, cx - 16, 38, 32, 5, '#6E361E', '#2D140A');
  // Four recessed drawer fronts with brass ring pulls
  const drawerXs = [cx - 14, cx - 7, cx + 1, cx + 8];
  for (const dxPos of drawerXs) {
    px(ctx, dxPos, 39, 6, 3, '#4A2111');
    px(ctx, dxPos, 39, 6, 2, '#874626');
    px(ctx, dxPos + 2, 40, 2, 1, '#E2B23E'); // brass pull
  }
  // Short carved cabinet feet
  px(ctx, cx - 15, 43, 3, 1, '#2D140A');
  px(ctx, cx - 1, 43, 2, 1, '#2D140A');
  px(ctx, cx + 12, 43, 3, 1, '#2D140A');

  if (nearShelf) {
    drawPromptBubble(ctx, cx, 11, timeSec);
  }
}

function drawStardewFireplace(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  nearFireplace: boolean
) {
  const cx = TEA_CABIN_FIREPLACE.cx; // 179
  const baseY = TEA_CABIN_FIREPLACE.baseY; // 45

  // Soft hearth contact shadow on floorboards
  px(ctx, cx - 25, baseY - 2, 50, 4, 'rgba(54, 24, 10, 0.28)');
  px(ctx, cx + 21, 18, 2, 24, 'rgba(42, 18, 8, 0.22)');

  // Chimney breast rising seamlessly into ceiling log beam (x: cx-12..cx+12, y: 4..18)
  drawOutlinedRect(ctx, cx - 12, 4, 24, 15, '#7C6B60', '#3B1D0D');
  px(ctx, cx - 11, 5, 22, 13, '#8F7C6F');
  // Individual shaded chimney stones
  const chimneyStones = [
    { x: cx - 10, y: 6, w: 9, h: 4, c: '#A39082', hi: '#C2B1A3' },
    { x: cx + 0, y: 6, w: 10, h: 4, c: '#8B786B', hi: '#B09F91' },
    { x: cx - 10, y: 11, w: 6, h: 5, c: '#887568', hi: '#AC9B8D' },
    { x: cx - 3, y: 11, w: 8, h: 5, c: '#A89587', hi: '#C8B8AA' },
    { x: cx + 6, y: 11, w: 4, h: 5, c: '#7D6A5E', hi: '#9C8A7D' },
  ];
  for (const s of chimneyStones) {
    px(ctx, s.x, s.y, s.w, s.h, s.c);
    px(ctx, s.x, s.y, s.w - 1, 1, s.hi);
    px(ctx, s.x, s.y + s.h - 1, s.w, 1, '#58473E');
  }

  // Main masonry surround body (x: cx-19..cx+19, y: 21..41)
  drawOutlinedRect(ctx, cx - 19, 21, 38, 20, '#5E4B41', '#3B1D0D');
  px(ctx, cx - 18, 22, 36, 18, '#7A675B');

  // Hand-placed Stardew river-stone & warm terracotta-brick surround blocks
  const surroundStones = [
    // Left pillar stones
    { x: cx - 18, y: 22, w: 8, h: 4, c: '#A69385', hi: '#C7B7A8' },
    { x: cx - 18, y: 27, w: 5, h: 4, c: '#9C5C42', hi: '#BD7758' },
    { x: cx - 12, y: 27, w: 4, h: 4, c: '#8F7D70', hi: '#B4A294' },
    { x: cx - 18, y: 32, w: 7, h: 4, c: '#998779', hi: '#BDAC9E' },
    { x: cx - 18, y: 37, w: 8, h: 3, c: '#867367', hi: '#A89689' },
    // Right pillar stones
    { x: cx + 10, y: 22, w: 8, h: 4, c: '#948275', hi: '#B7A698' },
    { x: cx + 8, y: 27, w: 4, h: 4, c: '#9C5C42', hi: '#BC7557' },
    { x: cx + 13, y: 27, w: 5, h: 4, c: '#A39183', hi: '#C2B2A4' },
    { x: cx + 11, y: 32, w: 7, h: 4, c: '#8D7B6E', hi: '#B09E90' },
    { x: cx + 10, y: 37, w: 8, h: 3, c: '#9C5C42', hi: '#BC7557' },
    // Arch lintel stones above firebox
    { x: cx - 9, y: 22, w: 6, h: 3, c: '#9B5A40', hi: '#BC7658' },
    { x: cx - 2, y: 22, w: 6, h: 3, c: '#AC998B', hi: '#CCC0B2' },
    { x: cx + 5, y: 22, w: 5, h: 3, c: '#8C7A6D', hi: '#AF9D90' },
  ];
  for (const s of surroundStones) {
    px(ctx, s.x, s.y, s.w, s.h, s.c);
    px(ctx, s.x, s.y, s.w - 1, 1, s.hi);
    px(ctx, s.x, s.y + s.h, s.w, 1, '#4A3830');
  }

  // Extended flagstone hearth apron on floor (x: cx-23..cx+23, y: 40..45)
  drawOutlinedRect(ctx, cx - 23, 40, 46, 5, '#736155', '#3B1D0D');
  px(ctx, cx - 22, 41, 14, 2, '#B09E90');
  px(ctx, cx - 7, 41, 15, 2, '#9E8C7E');
  px(ctx, cx + 9, 41, 13, 2, '#A89688');
  px(ctx, cx - 22, 41, 44, 1, '#CFC0B2');
  // Flagstone joints & beveled front stone lip
  px(ctx, cx - 8, 41, 1, 3, '#4E3D34');
  px(ctx, cx + 8, 41, 1, 3, '#4E3D34');
  px(ctx, cx - 22, 43, 44, 1, '#635147');

  const light = getSmoothLightingSnapshot(cabin, timeSec);
  const nightReach = light.fireplaceNightReach;
  const fireIntensity = light.fireplaceBoost;

  // Arched recessed soot firebox (x: cx-9..cx+9, y: 26..40)
  px(ctx, cx - 9, 26, 18, 14, '#24140D');
  px(ctx, cx - 8, 25, 16, 1, '#24140D');
  px(ctx, cx - 7, 26, 14, 13, '#170B06');
  // Subtle brick fireback inner texture
  px(ctx, cx - 6, 27, 12, 8, cabin.fireplaceLit ? '#4E2212' : '#261814');
  if (cabin.fireplaceLit) {
    const wallGlow = Math.min(0.56, (0.24 + Math.sin(timeSec * 8) * 0.06) * (0.88 + nightReach * 0.72));
    ctx.fillStyle = `rgba(255, 148, 56, ${wallGlow.toFixed(3)})`;
    ctx.fillRect(cx - 6, 27, 12, 10);

    // Warm firelight bounce along the inner stone arch & hearth flagstone apron at dusk/night
    if (nightReach > 0.05) {
      const bounceAlpha = 0.26 * nightReach * (0.94 + Math.sin(timeSec * 9.2) * 0.06);
      ctx.fillStyle = `rgba(255, 168, 76, ${bounceAlpha.toFixed(3)})`;
      ctx.fillRect(cx - 12, 23, 24, 3);
      ctx.fillRect(cx - 12, 26, 3, 14);
      ctx.fillRect(cx + 9, 26, 3, 14);
      ctx.fillRect(cx - 16, 41, 32, 3);
    }
  }

  // Wrought-iron fireplace grate & split oak firewood logs
  px(ctx, cx - 7, 38, 14, 2, '#2B221E');
  px(ctx, cx - 5, 39, 1, 1, '#4C3E38');
  px(ctx, cx + 4, 39, 1, 1, '#4C3E38');
  // Crossed logs
  px(ctx, cx - 6, 35, 11, 3, '#5C2C14');
  px(ctx, cx - 5, 35, 9, 1, '#9A5628');
  px(ctx, cx - 4, 34, 10, 2, '#4A220E');
  px(ctx, cx - 2, 34, 7, 1, '#854520');
  // Glowing log ends
  px(ctx, cx - 6, 36, 2, 1, cabin.fireplaceLit ? '#FF6A1A' : '#5E534D');
  px(ctx, cx + 4, 35, 2, 1, cabin.fireplaceLit ? '#FF8F2E' : '#5E534D');

  if (cabin.fireplaceLit) {
    // Glowing coal bed & animated multi-layer Stardew flames (taller & brighter at night)
    px(ctx, cx - 5, 37, 10, 1, '#D93B18');
    px(ctx, cx - 3, 37, 6, 1, '#FFB73B');

    const f1 = Math.round(Math.sin(timeSec * 10.5) * 1.2);
    const f2 = Math.round(Math.cos(timeSec * 13.0) * 1.1);
    const f3 = Math.round(Math.sin(timeSec * 8.5 + 1.4) * 1.0);
    const nightHeightBoost = nightReach > 0.4 ? 1 : 0;

    // Outer crimson-orange flame tongues
    px(ctx, cx - 5, 32 + (f1 > 0 ? 0 : 1) - nightHeightBoost, 3, 5 + nightHeightBoost, '#E84418');
    px(ctx, cx - 2, 29 + f2 - nightHeightBoost, 5, 8 + nightHeightBoost, '#F25B1D');
    px(ctx, cx + 2, 31 + f3 - nightHeightBoost, 3, 6 + nightHeightBoost, '#E84418');

    // Mid amber flames
    px(ctx, cx - 4, 33 + f1, 2, 3, '#FF9E2C');
    px(ctx, cx - 1, 31 + f2 - nightHeightBoost, 3, 5 + nightHeightBoost, '#FFA834');
    px(ctx, cx + 2, 33 + f3, 2, 3, '#FF9E2C');

    // Bright yellow-cream inner core
    px(ctx, cx - 1, 33 + (f2 > 0 ? 1 : 0), 2, 3 + nightHeightBoost, '#FFE76B');
    px(ctx, cx, 33, 1, 3, '#FFF9D4');

    // Dancing sparks above flame (extra bright spark at night)
    const sparkY = 27 + ((Math.floor(timeSec * 5) + 1) % 3);
    px(ctx, cx + f1, sparkY, 1, 1, '#FFE47D');
    if (fireIntensity > 1.25) {
      const sparkY2 = 26 + ((Math.floor(timeSec * 6.5) + 2) % 3);
      px(ctx, cx - 2 + f3, sparkY2, 1, 1, '#FFF6C8');
    }
  } else {
    // Cool ash specks on unlit logs
    px(ctx, cx - 3, 37, 2, 1, '#6E6660');
    px(ctx, cx + 1, 37, 3, 1, '#58514C');
  }

  // Carved solid oak mantelpiece beam (x: cx-22..cx+22, y: 17..22)
  drawOutlinedRect(ctx, cx - 22, 17, 44, 5, '#8B4921', '#3B1D0D');
  px(ctx, cx - 21, 18, 42, 1, '#ECC288');
  px(ctx, cx - 21, 19, 42, 1, '#B6703B');
  px(ctx, cx - 21, 20, 42, 1, '#683315');

  // Cozy Stardew mantel ornaments sitting on top of the wooden shelf
  // 1) Left brass candlestick & warm taper candle
  px(ctx, cx - 17, 15, 4, 2, '#523314');
  px(ctx, cx - 16, 15, 2, 2, '#E2B23E');
  px(ctx, cx - 16, 12, 2, 3, '#FFF6DE');
  if (cabin.fireplaceLit) {
    const cFlick = Math.floor(timeSec * 6) % 2;
    if (nightReach > 0.1) {
      drawRadialGlowSprite(
        ctx,
        cx - 15,
        11,
        11,
        [
          { offset: 0, r: 255, g: 224, b: 132, a: 0.42 },
          { offset: 1, r: 255, g: 180, b: 72, a: 0 },
        ],
        nightReach,
        1
      );
    }
    px(ctx, cx - 16, 10 + cFlick, 2, 2, '#FFAE34');
    px(ctx, cx - 15, 10, 1, 1, '#FFF8C8');
  }

  // 2) Center tiny framed alpine painting resting on mantel
  drawOutlinedRect(ctx, cx - 4, 11, 8, 7, '#D89F34', '#3B1D0D');
  px(ctx, cx - 3, 12, 6, 3, '#89C5EB');
  px(ctx, cx - 3, 14, 6, 3, '#579644');
  px(ctx, cx - 1, 13, 3, 2, '#737F94');

  // 3) Right miniature terracotta potted succulent / fern
  px(ctx, cx + 12, 14, 5, 3, '#3B1D0D');
  px(ctx, cx + 13, 14, 3, 3, '#B85B3B');
  px(ctx, cx + 13, 14, 3, 1, '#DA7F57');
  px(ctx, cx + 12, 12, 5, 2, '#4B8E3C');
  px(ctx, cx + 13, 11, 3, 2, '#78C257');
  px(ctx, cx + 14, 11, 1, 1, '#A5E376');

  if (nearFireplace) {
    drawPromptBubble(ctx, cx, 14, timeSec);
  }
}

function drawStardewCornerClock(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  nearClock: boolean,
  chimeTimer: number
) {
  const cx = TEA_CABIN_CLOCK.cx; // 225
  const baseY = TEA_CABIN_CLOCK.baseY; // 43
  const clockInfo = getGameClockInfo(cabin.dayProgress);
  const chimeWave = chimeTimer > 0 ? Math.sin(timeSec * 22) * Math.min(1, chimeTimer / 0.8) : 0;
  const chimeShake = Math.round(chimeWave * 0.65);

  // Soft floor contact shadow & wall drop shadow
  px(ctx, cx - 10, baseY - 2, 21, 4, 'rgba(54, 24, 10, 0.28)');
  px(ctx, cx + 8, 17, 2, 25, 'rgba(42, 18, 8, 0.24)');

  // Carved walnut bun feet (y: 41..43)
  px(ctx, cx - 9, baseY - 2, 4, 2, '#3B1D0D');
  px(ctx, cx - 8, baseY - 2, 2, 1, '#7A3E1D');
  px(ctx, cx + 5, baseY - 2, 4, 2, '#3B1D0D');
  px(ctx, cx + 6, baseY - 2, 2, 1, '#7A3E1D');

  // Stepped pedestal plinth base (y: 37..41)
  drawOutlinedRect(ctx, cx - 10, 37, 20, 5, '#7A3E1D', '#3B1D0D');
  px(ctx, cx - 9, 37, 18, 1, '#D59352');
  px(ctx, cx - 9, 38, 2, 3, '#A76030');
  // Brass corner studs on plinth
  px(ctx, cx - 9, 40, 1, 1, '#E2B23E');
  px(ctx, cx + 8, 40, 1, 1, '#E2B23E');

  // Walnut clock cabinet body (y: 15..37)
  drawOutlinedRect(ctx, cx - 8 + chimeShake, 15, 16, 22, '#8B4921', '#3B1D0D');
  px(ctx, cx - 7 + chimeShake, 16, 2, 20, '#C88146');
  px(ctx, cx + 5 + chimeShake, 16, 2, 20, '#622F14');

  // Arched crown hood & turned brass spire finial (y: 9..15)
  px(ctx, cx - 7 + chimeShake, 14, 14, 2, '#3B1D0D');
  px(ctx, cx - 6 + chimeShake, 14, 12, 1, '#C88146');
  px(ctx, cx - 5 + chimeShake, 13, 10, 1, '#3B1D0D');
  px(ctx, cx - 4 + chimeShake, 13, 8, 1, '#ECC288');
  px(ctx, cx - 3 + chimeShake, 12, 6, 1, '#3B1D0D');
  px(ctx, cx - 2 + chimeShake, 12, 4, 1, '#A76030');
  // Brass finial at crown peak
  px(ctx, cx - 1 + chimeShake, 10, 2, 2, '#D89F34');
  px(ctx, cx + chimeShake, 9, 1, 2, '#FFF5B8');

  // Lower recessed glass pendulum chamber (y: 28..35)
  drawOutlinedRect(ctx, cx - 4 + chimeShake, 28, 8, 7, '#220F07', '#3B1D0D');
  px(ctx, cx - 3 + chimeShake, 28, 6, 1, '#D89F34');
  // Swinging brass pendulum
  const swingAmp = chimeTimer > 0 ? 1.8 : 1.3;
  const pendDx = Math.round(Math.sin(timeSec * Math.PI) * swingAmp);
  px(ctx, cx + chimeShake, 29, 1, 2, '#C98C2B');
  px(ctx, cx + chimeShake + Math.round(pendDx * 0.5), 31, 1, 1, '#C98C2B');
  px(ctx, cx - 1 + chimeShake + pendDx, 32, 2, 2, '#E8B740');
  px(ctx, cx - 1 + chimeShake + pendDx, 32, 1, 1, '#FFF5B8');

  // Burnished brass dial bezel & cream enamel face (centered at cx, dialCy=21)
  const dialCx = cx + chimeShake;
  const dialCy = 21;
  px(ctx, dialCx - 5, dialCy - 5, 11, 11, '#523314');
  px(ctx, dialCx - 4, dialCy - 6, 9, 13, '#523314');
  px(ctx, dialCx - 6, dialCy - 4, 13, 9, '#523314');

  px(ctx, dialCx - 4, dialCy - 5, 9, 11, '#D89F34');
  px(ctx, dialCx - 5, dialCy - 4, 11, 9, '#D89F34');
  px(ctx, dialCx - 4, dialCy - 5, 3, 1, '#FCE068');
  px(ctx, dialCx - 5, dialCy - 3, 1, 2, '#FCE068');

  // Enamel dial face
  px(ctx, dialCx - 3, dialCy - 4, 7, 9, '#F3E3BD');
  px(ctx, dialCx - 4, dialCy - 3, 9, 7, '#F3E3BD');
  px(ctx, dialCx - 3, dialCy - 3, 7, 6, '#FFF9E8');
  px(ctx, dialCx - 3, dialCy + 3, 7, 1, '#DEC492');

  // Crisp cardinal tick marks (12, 3, 6, 9)
  px(ctx, dialCx, dialCy - 4, 1, 1, '#4D2812');
  px(ctx, dialCx, dialCy + 4, 1, 1, '#4D2812');
  px(ctx, dialCx - 4, dialCy, 1, 1, '#4D2812');
  px(ctx, dialCx + 4, dialCy, 1, 1, '#4D2812');

  // Dynamic pixel hour & minute hands driven by dayProgress
  const plotHand = (angle: number, length: number, color: string) => {
    const steps = Math.ceil(length * 2);
    for (let s = 1; s <= steps; s++) {
      const r = (s / steps) * length;
      const hx = Math.round(dialCx + Math.cos(angle) * r);
      const hy = Math.round(dialCy + Math.sin(angle) * r);
      px(ctx, hx, hy, 1, 1, color);
    }
  };
  plotHand(clockInfo.minuteAngle, 3.6, '#7E291B');
  plotHand(clockInfo.hourAngle, 2.3, '#2E1609');
  // Center brass pivot pin
  px(ctx, dialCx, dialCy, 1, 1, '#E2B23E');

  // Subtle midnight chime golden halo & pixel musical note
  if (chimeTimer > 0) {
    const pulse = Math.min(1, chimeTimer / 1.4);
    ctx.fillStyle = `rgba(255, 228, 125, ${(0.28 * pulse).toFixed(3)})`;
    ctx.fillRect(dialCx - 7, dialCy - 7, 15, 15);
    const noteY = Math.round(7 - (2.4 - chimeTimer) * 3.5);
    const noteX = cx + Math.round(Math.sin(timeSec * 5) * 2);
    if (noteY >= 1) {
      px(ctx, noteX, noteY, 2, 2, '#FFF5B8');
      px(ctx, noteX + 1, Math.max(0, noteY - 3), 1, 4, '#FCE068');
      px(ctx, noteX + 2, Math.max(0, noteY - 3), 2, 1, '#FCE068');
    }
  }

  if (nearClock) {
    drawPromptBubble(ctx, cx - 14, 18, timeSec);
  }
}

function drawStardewChineseScreen(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearScreen = false
) {
  const cx = TEA_CABIN_SCREEN.cx; // 128
  const baseY = TEA_CABIN_SCREEN.baseY; // 128

  // 4-panel folding screen: 4 panels of 12px each + 1px overlap/hinge = 50px total width
  const panelW = 12;
  const panelH = 38;
  const totalW = 50;
  const startX = cx - Math.floor(totalW / 2); // 103

  // Soft floor shadow under the folding screen
  ctx.fillStyle = 'rgba(20, 10, 6, 0.30)';
  ctx.fillRect(startX + 1, baseY - 2, totalW - 2, 4);
  ctx.fillStyle = 'rgba(20, 10, 6, 0.16)';
  ctx.fillRect(startX - 1, baseY - 1, totalW + 2, 3);

  // Subtle zigzag fold offsets for 2.5D perspective: outer panels slightly higher/angled
  const panelOffsets = [
    { dx: 0, dy: -1 },
    { dx: 12, dy: 0 },
    { dx: 25, dy: 0 },
    { dx: 38, dy: -1 },
  ];

  // Draw each of the 4 rosewood panels
  for (let i = 0; i < 4; i++) {
    const pxX = startX + panelOffsets[i].dx;
    const pyY = baseY - panelH - 4 + panelOffsets[i].dy;

    // Outer dark pixel outline (Stardew style)
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(pxX, pyY, panelW, panelH);

    // Rosewood frame body
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(pxX + 1, pyY + 1, panelW - 2, panelH - 2);

    // Warm mahogany top/left highlight
    ctx.fillStyle = '#8b4931';
    ctx.fillRect(pxX + 1, pyY + 1, panelW - 3, 1);
    ctx.fillRect(pxX + 1, pyY + 1, 1, panelH - 3);

    // Inner mid-tone wood bevel
    ctx.fillStyle = '#723a25';
    ctx.fillRect(pxX + 2, pyY + 2, panelW - 4, 1);

    // Carved bottom apron & twin legs
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(pxX + 1, pyY + panelH, 3, 4);
    ctx.fillRect(pxX + panelW - 4, pyY + panelH, 3, 4);
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(pxX + 2, pyY + panelH, 1, 3);
    ctx.fillRect(pxX + panelW - 3, pyY + panelH, 1, 3);
    // Brass foot caps
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(pxX + 2, pyY + panelH + 2, 1, 1);
    ctx.fillRect(pxX + panelW - 3, pyY + panelH + 2, 1, 1);

    // Carved fretwork cutout in lower wood rail
    ctx.fillStyle = '#3b1c12';
    ctx.fillRect(pxX + 3, pyY + panelH - 4, panelW - 6, 2);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(pxX + 4, pyY + panelH - 4, 1, 1);
    ctx.fillRect(pxX + panelW - 5, pyY + panelH - 4, 1, 1);

    // Silk / rice-paper inner panel
    const silkX = pxX + 2;
    const silkY = pyY + 3;
    const silkW = panelW - 4; // 8px
    const silkH = panelH - 9; // 29px

    // Aged brocade border
    ctx.fillStyle = '#c89b54';
    ctx.fillRect(silkX, silkY, silkW, silkH);

    // Warm ivory silk surface
    ctx.fillStyle = '#f2e4c6';
    ctx.fillRect(silkX + 1, silkY + 1, silkW - 2, silkH - 2);

    // Subtle vertical silk sheen
    ctx.fillStyle = '#f8eed8';
    ctx.fillRect(silkX + 2, silkY + 2, 2, silkH - 4);

    // --- Continuous Classical Chinese Landscape & Plum Blossom Painting ---
    if (i === 0) {
      // Panel 1 (Left): Bamboo shoots, mist, and red artist seal
      ctx.fillStyle = '#9aa8aa'; // distant mist
      ctx.fillRect(silkX + 1, silkY + 9, 6, 2);
      ctx.fillStyle = '#4c7c44'; // bamboo stalks
      ctx.fillRect(silkX + 2, silkY + 14, 1, 12);
      ctx.fillRect(silkX + 4, silkY + 16, 1, 10);
      ctx.fillStyle = '#6ca358'; // bamboo leaves
      ctx.fillRect(silkX + 1, silkY + 14, 2, 1);
      ctx.fillRect(silkX + 3, silkY + 15, 3, 1);
      ctx.fillRect(silkX + 4, silkY + 18, 2, 1);
      // Red artist seal stamp (朱文印章)
      ctx.fillStyle = '#c83e37';
      ctx.fillRect(silkX + 2, silkY + silkH - 4, 2, 2);
    } else if (i === 1) {
      // Panel 2 (Center-Left): Ink-wash mountain peak & plum branch tip
      ctx.fillStyle = '#8b9aa0';
      ctx.fillRect(silkX + 1, silkY + 8, 6, 4);
      ctx.fillStyle = '#687a82';
      ctx.fillRect(silkX + 2, silkY + 6, 4, 3);
      ctx.fillRect(silkX + 3, silkY + 5, 2, 2);
      // Extending plum twig
      ctx.fillStyle = '#4a3228';
      ctx.fillRect(silkX + 4, silkY + 14, 3, 1);
      ctx.fillRect(silkX + 2, silkY + 15, 3, 1);
      // Plum blossoms
      ctx.fillStyle = '#d94e5a';
      ctx.fillRect(silkX + 2, silkY + 13, 2, 2);
      ctx.fillStyle = '#f5a3ab';
      ctx.fillRect(silkX + 2, silkY + 13, 1, 1);
      ctx.fillStyle = '#d94e5a';
      ctx.fillRect(silkX + 5, silkY + 12, 1, 2);
    } else if (i === 2) {
      // Panel 3 (Center-Right): Main mountain & gnarled plum trunk
      ctx.fillStyle = '#7f9096';
      ctx.fillRect(silkX + 1, silkY + 7, 6, 5);
      ctx.fillStyle = '#5e7078';
      ctx.fillRect(silkX + 1, silkY + 5, 3, 3);
      // Gnarled plum branch
      ctx.fillStyle = '#4a3228';
      ctx.fillRect(silkX + 1, silkY + 13, 4, 1);
      ctx.fillRect(silkX + 3, silkY + 12, 4, 2);
      ctx.fillRect(silkX + 5, silkY + 10, 2, 3);
      // Blossoms
      ctx.fillStyle = '#d94e5a';
      ctx.fillRect(silkX + 2, silkY + 11, 2, 2);
      ctx.fillRect(silkX + 4, silkY + 9, 2, 2);
      ctx.fillStyle = '#fff0f2';
      ctx.fillRect(silkX + 4, silkY + 9, 1, 1);
    } else {
      // Panel 4 (Right): Pine/plum base & tranquil rock
      ctx.fillStyle = '#4a3228';
      ctx.fillRect(silkX + 1, silkY + 11, 2, 4);
      ctx.fillRect(silkX + 2, silkY + 14, 3, 11);
      ctx.fillStyle = '#3b6e4c'; // pine needles
      ctx.fillRect(silkX + 1, silkY + 8, 5, 2);
      ctx.fillStyle = '#589462';
      ctx.fillRect(silkX + 2, silkY + 7, 3, 1);
      // Scholar's rock at base
      ctx.fillStyle = '#7a8488';
      ctx.fillRect(silkX + 1, silkY + 23, 5, 3);
      ctx.fillStyle = '#5a6368';
      ctx.fillRect(silkX + 2, silkY + 22, 3, 2);
    }
  }

  // Brass hinges connecting adjacent panels
  const hingeXs = [startX + 11, startX + 24, startX + 37];
  const hingeY1 = baseY - panelH + 4;
  const hingeY2 = baseY - 12;
  ctx.fillStyle = '#e8b84b';
  for (const hx of hingeXs) {
    ctx.fillRect(hx, hingeY1, 2, 2);
    ctx.fillRect(hx, hingeY2, 2, 2);
  }

  if (nearScreen) {
    drawPromptBubble(ctx, cx, baseY - panelH - 12, timeSec);
  }
}

function drawStardewWoodenChair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  facing: 'down' | 'left' | 'right',
  timeSec = 0,
  nearChair = false
) {
  // Soft floor shadow
  ctx.fillStyle = 'rgba(20, 10, 6, 0.28)';
  ctx.fillRect(cx - 5, baseY - 2, 10, 3);

  if (facing === 'down') {
    // Master's armchair (主人椅 / 太师椅): wider, taller carved backrest, armrests & crimson cushion
    ctx.fillStyle = 'rgba(20, 10, 6, 0.30)';
    ctx.fillRect(cx - 6, baseY - 2, 12, 3);

    // Tall carved backrest with flared crown rail (搭脑)
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 6, baseY - 20, 12, 13);
    ctx.fillRect(cx - 7, baseY - 19, 14, 2);
    ctx.fillStyle = '#683422';
    ctx.fillRect(cx - 5, baseY - 19, 10, 11);
    ctx.fillStyle = '#8b4931';
    ctx.fillRect(cx - 6, baseY - 19, 12, 1);
    // Gold/brass medallion inlay on backrest
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(cx - 1, baseY - 16, 2, 2);
    // Carved vertical splats
    ctx.fillStyle = '#4a2417';
    ctx.fillRect(cx - 3, baseY - 16, 1, 7);
    ctx.fillRect(cx + 2, baseY - 16, 1, 7);

    // Seat frame
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 6, baseY - 9, 12, 6);
    ctx.fillStyle = '#7a3f29';
    ctx.fillRect(cx - 5, baseY - 8, 10, 4);

    // Plush crimson brocade cushion with gold trim
    ctx.fillStyle = '#a83232';
    ctx.fillRect(cx - 4, baseY - 9, 8, 3);
    ctx.fillStyle = '#c94a4a';
    ctx.fillRect(cx - 3, baseY - 9, 6, 2);
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(cx - 4, baseY - 7, 8, 1);

    // Curved wooden armrests on both sides
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 7, baseY - 12, 2, 6);
    ctx.fillRect(cx + 5, baseY - 12, 2, 6);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(cx - 6, baseY - 12, 1, 4);
    ctx.fillRect(cx + 5, baseY - 12, 1, 4);

    // Front legs with brass foot caps
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 6, baseY - 4, 2, 4);
    ctx.fillRect(cx + 4, baseY - 4, 2, 4);
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(cx - 5, baseY - 4, 1, 3);
    ctx.fillRect(cx + 4, baseY - 4, 1, 3);
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(cx - 5, baseY - 1, 1, 1);
    ctx.fillRect(cx + 4, baseY - 1, 1, 1);

    if (nearChair) {
      drawPromptBubble(ctx, cx, baseY - 26, timeSec);
    }
  } else {
    // Side-facing chair ('right' or 'left')
    const backX = facing === 'right' ? cx - 5 : cx + 2;
    const frontX = facing === 'right' ? cx + 3 : cx - 5;

    // Backrest post
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(backX, baseY - 16, 3, 16);
    ctx.fillStyle = '#723a25';
    ctx.fillRect(backX + 1, baseY - 15, 1, 14);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(backX + 1, baseY - 15, 1, 2);

    // Seat
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 5, baseY - 8, 10, 4);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(cx - 4, baseY - 7, 8, 2);
    ctx.fillStyle = '#b86c49';
    ctx.fillRect(cx - 4, baseY - 7, 8, 1);

    // Front leg & stretcher
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(frontX, baseY - 5, 2, 5);
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(frontX + (facing === 'right' ? 0 : 1), baseY - 5, 1, 4);
    ctx.fillStyle = '#3d1e14';
    ctx.fillRect(cx - 3, baseY - 3, 6, 1);
  }
}

function drawStardewTeaTable(
  ctx: CanvasRenderingContext2D,
  timeSec = 0,
  nearTable = false
) {
  const { cx, baseY } = TEA_CABIN_TEA_SET.table; // 204, 146
  const w = 28;
  const h = 15;
  const left = cx - Math.floor(w / 2); // 190
  const top = baseY - h - 4; // 127

  // Soft floor contact shadow
  ctx.fillStyle = 'rgba(20, 10, 6, 0.30)';
  ctx.fillRect(left + 1, baseY - 2, w - 2, 4);

  // Four carved mahogany legs
  ctx.fillStyle = '#2d1610';
  ctx.fillRect(left + 1, baseY - 7, 3, 7);
  ctx.fillRect(left + w - 4, baseY - 7, 3, 7);
  ctx.fillStyle = '#562c1e';
  ctx.fillRect(left + 2, baseY - 7, 1, 6);
  ctx.fillRect(left + w - 3, baseY - 7, 1, 6);

  // Table apron
  ctx.fillStyle = '#2d1610';
  ctx.fillRect(left + 2, baseY - 9, w - 4, 4);
  ctx.fillStyle = '#562c1e';
  ctx.fillRect(left + 3, baseY - 8, w - 6, 2);

  // Tabletop outer outline
  ctx.fillStyle = '#2d1610';
  ctx.fillRect(left, top, w, 11);

  // Mahogany tabletop surface
  ctx.fillStyle = '#7a3f29';
  ctx.fillRect(left + 1, top + 1, w - 2, 9);
  // Top bevel highlight
  ctx.fillStyle = '#9c5638';
  ctx.fillRect(left + 1, top + 1, w - 2, 2);
  ctx.fillStyle = '#b46948';
  ctx.fillRect(left + 2, top + 1, w - 4, 1);

  // Woven silk-linen tea runner with gold brocade border (x: cx-11..cx+11, y: top+2..top+8)
  px(ctx, cx - 11, top + 2, 22, 7, '#c7a46c');
  px(ctx, cx - 10, top + 2, 20, 6, '#e6d3ad');
  px(ctx, cx - 9, top + 3, 18, 5, '#f2e4c4');
  // Delicate fringe accents on runner edges
  px(ctx, cx - 11, top + 3, 1, 1, '#9c7846');
  px(ctx, cx - 11, top + 6, 1, 1, '#9c7846');
  px(ctx, cx + 10, top + 3, 1, 1, '#9c7846');
  px(ctx, cx + 10, top + 6, 1, 1, '#9c7846');

  // Slotted bamboo gongfu tea tray (竹制茶盘) on center-left
  px(ctx, cx - 7, top + 2, 13, 6, '#5c3318');
  px(ctx, cx - 6, top + 3, 11, 4, '#c28844');
  px(ctx, cx - 5, top + 3, 9, 4, '#dba358');
  // Bamboo slat grooves
  px(ctx, cx - 4, top + 4, 7, 1, '#99622a');
  px(ctx, cx - 4, top + 6, 7, 1, '#99622a');

  // Small celadon tea canister (青釉茶叶罐) on far-left corner of table
  px(ctx, cx - 11, top + 1, 3, 4, '#2a4239');
  px(ctx, cx - 10, top + 2, 2, 2, '#5a8f7a');
  px(ctx, cx - 10, top + 1, 2, 1, '#d8b467'); // brass lid

  // Sculpted Yixing purple-clay teapot (紫砂西施壶) on tea tray
  px(ctx, cx - 6, top + 1, 5, 5, '#3b1912');
  px(ctx, cx - 5, top + 2, 3, 3, '#96422e');
  px(ctx, cx - 5, top + 2, 2, 2, '#bf5e43');
  px(ctx, cx - 4, top + 1, 2, 1, '#de8262'); // domed lid highlight
  px(ctx, cx - 7, top + 3, 1, 1, '#ad4d36'); // teapot spout
  px(ctx, cx - 1, top + 3, 1, 2, '#5c2418'); // ear handle

  // Celadon fairness pitcher / gongdaobei (青瓷公道杯) holding amber tea
  px(ctx, cx + 1, top + 1, 4, 4, '#2c4a46');
  px(ctx, cx + 2, top + 2, 2, 3, '#7bb0a6');
  px(ctx, cx + 2, top + 1, 2, 1, '#bde6de'); // rim gleam
  px(ctx, cx + 2, top + 3, 2, 1, '#d99838'); // amber oolong tea inside

  // Three delicate white-jade porcelain tasting cups (品茗对杯) on right side
  const cups = [
    { x: cx + 6, y: top + 2 },
    { x: cx + 9, y: top + 3 },
    { x: cx + 6, y: top + 5 },
  ];
  for (const cup of cups) {
    px(ctx, cup.x, cup.y + 1, 3, 2, '#735a40'); // wooden cup coaster shadow
    px(ctx, cup.x, cup.y, 3, 2, '#fffcf2'); // porcelain rim
    px(ctx, cup.x + 1, cup.y, 1, 1, '#cf882b'); // warm amber tea
    px(ctx, cup.x, cup.y + 2, 3, 1, '#cfc3ab'); // cup base shade
  }

  // Subtle rising aromatic tea steam wisps above teapot & cups
  const s1 = Math.floor(timeSec * 2.2) % 3;
  const s2 = Math.floor(timeSec * 2.2 + 1.3) % 3;
  ctx.fillStyle = 'rgba(255, 250, 238, 0.48)';
  ctx.fillRect(cx - 4 + (s1 === 1 ? 1 : 0), top - 1 - s1, 1, 1);
  ctx.fillRect(cx + 7 + (s2 === 2 ? -1 : 0), top - s2, 1, 1);

  if (nearTable) {
    drawPromptBubble(ctx, cx, top - 8, timeSec);
  }
}

function drawStardewTeaPlant(
  ctx: CanvasRenderingContext2D,
  plant: TeaCabinPlantItem,
  cabin: CabinState,
  timeSec: number,
  nearPlant: boolean
) {
  const { cx, baseY, id } = plant;
  const breezeActive = cabin.windowOpen || cabin.weather === 'breezy';
  const sway = breezeActive
    ? Math.round(Math.sin(timeSec * 2.4 + cx * 0.15) * 0.7)
    : 0;

  if (id === 'bamboo') {
    // Soft floor contact shadow
    ctx.fillStyle = 'rgba(20, 10, 6, 0.28)';
    ctx.fillRect(cx - 5, baseY - 2, 10, 3);

    // Carved rosewood stand
    px(ctx, cx - 4, baseY - 3, 8, 3, '#2D1610');
    px(ctx, cx - 3, baseY - 3, 6, 2, '#6E3820');
    px(ctx, cx - 4, baseY - 1, 2, 1, '#4A2416');
    px(ctx, cx + 2, baseY - 1, 2, 1, '#4A2416');

    // Tall blue-and-white porcelain pot (青花瓷高盆)
    drawOutlinedRect(ctx, cx - 4, baseY - 12, 8, 10, '#E3EBF2', '#262F42');
    px(ctx, cx + 1, baseY - 11, 2, 8, '#B8C7D9');
    px(ctx, cx - 5, baseY - 13, 10, 2, '#262F42');
    px(ctx, cx - 4, baseY - 13, 8, 1, '#F7FAFC');
    // Cobalt-blue classical scroll pattern
    px(ctx, cx - 3, baseY - 10, 2, 1, '#3B66A8');
    px(ctx, cx + 0, baseY - 10, 2, 1, '#3B66A8');
    px(ctx, cx - 2, baseY - 8, 3, 1, '#4D7DC2');
    px(ctx, cx - 3, baseY - 6, 5, 1, '#3B66A8');
    // Soil surface
    px(ctx, cx - 3, baseY - 12, 6, 1, '#3D2618');

    // Three slender jade bamboo culms with pale node rings
    // Left culm
    px(ctx, cx - 2, baseY - 26, 1, 14, '#366933');
    px(ctx, cx - 2, baseY - 22, 1, 1, '#A6D97C');
    px(ctx, cx - 2, baseY - 17, 1, 1, '#A6D97C');
    // Center tall culm
    px(ctx, cx, baseY - 31, 2, 19, '#2B4D2B');
    px(ctx, cx, baseY - 31, 1, 19, '#55964B');
    px(ctx, cx, baseY - 27, 2, 1, '#B4E687');
    px(ctx, cx, baseY - 21, 2, 1, '#B4E687');
    px(ctx, cx, baseY - 16, 2, 1, '#A6D97C');
    // Right culm
    px(ctx, cx + 2, baseY - 24, 1, 12, '#437A3D');
    px(ctx, cx + 2, baseY - 20, 1, 1, '#A6D97C');
    px(ctx, cx + 2, baseY - 15, 1, 1, '#A6D97C');

    // Delicate tiered bamboo leaf clusters
    // Upper crown spray
    px(ctx, cx - 3 + sway, baseY - 33, 3, 1, '#4D8C46');
    px(ctx, cx + 1 + sway, baseY - 33, 3, 1, '#71B55B');
    px(ctx, cx - 2 + sway, baseY - 32, 5, 1, '#63A350');
    px(ctx, cx - 5 + sway, baseY - 29, 3, 1, '#3C7338');
    px(ctx, cx - 4 + sway, baseY - 28, 3, 1, '#79BD62');
    px(ctx, cx + 2 + sway, baseY - 29, 3, 1, '#4B8744');
    px(ctx, cx + 3 + sway, baseY - 28, 2, 1, '#84C96B');
    // Mid-level side leaves
    px(ctx, cx - 5 + sway, baseY - 24, 3, 1, '#326330');
    px(ctx, cx - 4 + sway, baseY - 23, 2, 1, '#58994E');
    px(ctx, cx + 3 + sway, baseY - 23, 3, 1, '#458040');
    px(ctx, cx + 4 + sway, baseY - 22, 2, 1, '#74B85E');
    px(ctx, cx - 4, baseY - 19, 2, 1, '#458040');
    px(ctx, cx + 3, baseY - 18, 2, 1, '#3A6E36');

    if (nearPlant) {
      drawPromptBubble(ctx, cx - 2, baseY - 39, timeSec);
    }
  } else if (id === 'camellia') {
    // Soft floor contact shadow
    ctx.fillStyle = 'rgba(20, 10, 6, 0.30)';
    ctx.fillRect(cx - 6, baseY - 2, 12, 3);

    // Yixing purple-clay hexagonal pot (紫砂六方盆)
    px(ctx, cx - 4, baseY - 1, 2, 1, '#4A1F17');
    px(ctx, cx + 2, baseY - 1, 2, 1, '#4A1F17');
    drawOutlinedRect(ctx, cx - 5, baseY - 7, 10, 6, '#8E4433', '#2D1610');
    px(ctx, cx - 4, baseY - 6, 3, 4, '#B55D45');
    px(ctx, cx + 2, baseY - 6, 2, 4, '#682D21');
    // Flared pot lip
    px(ctx, cx - 6, baseY - 8, 12, 2, '#2D1610');
    px(ctx, cx - 5, baseY - 8, 10, 1, '#CA7458');
    // Dark soil
    px(ctx, cx - 4, baseY - 8, 8, 1, '#361D12');

    // Woody bonsai trunk
    px(ctx, cx - 1, baseY - 12, 2, 4, '#5E3420');
    px(ctx, cx, baseY - 12, 1, 3, '#824C30');

    // Lush glossy evergreen camellia foliage dome
    px(ctx, cx - 6, baseY - 17, 12, 7, '#193D22');
    px(ctx, cx - 5, baseY - 20, 10, 9, '#193D22');
    px(ctx, cx - 3, baseY - 21, 6, 2, '#193D22');

    px(ctx, cx - 5, baseY - 17, 10, 6, '#2A5E32');
    px(ctx, cx - 4, baseY - 19, 8, 7, '#2E6637');
    px(ctx, cx - 2, baseY - 20, 5, 2, '#438544');
    // Sunlit leaf highlights
    px(ctx, cx - 5, baseY - 16, 3, 2, '#4B8F48');
    px(ctx, cx - 3, baseY - 19, 3, 2, '#5CA355');
    px(ctx, cx + 2, baseY - 17, 3, 2, '#438544');
    px(ctx, cx - 1, baseY - 14, 3, 2, '#4B8F48');

    // Three double-petaled crimson camellia blossoms
    const drawCamelliaBloom = (bx: number, by: number) => {
      px(ctx, bx - 1, by - 1, 3, 3, '#A62432');
      px(ctx, bx - 1, by, 3, 2, '#D93D4C');
      px(ctx, bx, by - 1, 2, 1, '#F78891');
      px(ctx, bx, by, 1, 1, '#F5CE56');
    };
    drawCamelliaBloom(cx - 4 + sway, baseY - 15);
    drawCamelliaBloom(cx + sway, baseY - 19);
    drawCamelliaBloom(cx + 3 + sway, baseY - 14);

    if (nearPlant) {
      drawPromptBubble(ctx, cx, baseY - 27, timeSec);
    }
  } else {
    // Low matte celadon-stoneware shallow basin (素烧浅盆 · 素心春兰)
    ctx.fillStyle = 'rgba(20, 10, 6, 0.28)';
    ctx.fillRect(cx - 7, baseY - 2, 14, 3);

    drawOutlinedRect(ctx, cx - 6, baseY - 5, 12, 5, '#7F8578', '#282A24');
    px(ctx, cx - 5, baseY - 4, 4, 3, '#9BA294');
    px(ctx, cx + 2, baseY - 4, 3, 3, '#5B6155');
    // Shallow basin rim & mossy soil mound
    px(ctx, cx - 7, baseY - 6, 14, 2, '#282A24');
    px(ctx, cx - 6, baseY - 6, 12, 1, '#B3BAA9');
    px(ctx, cx - 4, baseY - 6, 8, 1, '#425C36');
    px(ctx, cx - 2, baseY - 7, 4, 1, '#587846');

    // Graceful arching ribbon orchid blades
    // Left sweeping leaves
    px(ctx, cx - 2, baseY - 12, 2, 5, '#265432');
    px(ctx, cx - 4, baseY - 14, 2, 3, '#3D7A47');
    px(ctx, cx - 6, baseY - 13, 2, 2, '#5DA35B');
    px(ctx, cx - 7, baseY - 11, 2, 1, '#79BF70');
    px(ctx, cx - 5, baseY - 9, 3, 2, '#356E3F');
    // Right sweeping leaves
    px(ctx, cx + 1, baseY - 13, 2, 6, '#265432');
    px(ctx, cx + 3, baseY - 14, 2, 3, '#3D7A47');
    px(ctx, cx + 5, baseY - 12, 2, 2, '#5DA35B');
    px(ctx, cx + 6, baseY - 10, 1, 1, '#79BF70');
    px(ctx, cx + 3, baseY - 9, 3, 2, '#356E3F');
    // Center upright leaf
    px(ctx, cx - 1, baseY - 15, 2, 8, '#357342');
    px(ctx, cx - 1, baseY - 15, 1, 6, '#5DA35B');

    // Slender orchid flower spike & pale cream-jade blooms
    px(ctx, cx + 1 + sway, baseY - 18, 1, 11, '#5D914E');
    // Lower orchid blossom
    px(ctx, cx + 1 + sway, baseY - 15, 3, 2, '#E8ECD5');
    px(ctx, cx + 2 + sway, baseY - 15, 1, 1, '#C9687B');
    // Upper orchid blossom
    px(ctx, cx + sway, baseY - 19, 3, 2, '#FFFDF5');
    px(ctx, cx + 1 + sway, baseY - 18, 1, 1, '#C9687B');
    px(ctx, cx + 1 + sway, baseY - 20, 1, 1, '#F2F5E1');

    if (nearPlant) {
      drawPromptBubble(ctx, cx, baseY - 26, timeSec);
    }
  }
}

interface CabinAmbientOptions {
  windowCx?: number;
  curtainProgress?: number;
  fogIntensity?: number;
  doorUnlocked?: boolean;
  fireplaceLit?: boolean;
}

function drawCabinAmbientLight(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec = 0,
  opts: CabinAmbientOptions = {}
) {
  const {
    windowCx,
    curtainProgress = 0,
    fogIntensity = 0,
    doorUnlocked = false,
    fireplaceLit = false,
  } = opts;
  const light = getSmoothLightingSnapshot(cabin, timeSec);
  const w = light.weights;
  const rainMix = light.rainMix;
  const curtainDim = Math.max(0.18, 1 - curtainProgress * 0.82);
  const fogDim = Math.max(0.15, 1 - fogIntensity * 0.85);

  ctx.save();
  // Smoothly interpolated full-room ambient tint across morning -> afternoon -> sunset -> night
  const ambientTopRgb = mixPhaseRgb(
    w,
    [255, 248, 215],
    [255, 240, 185],
    [255, 148, 66],
    [18, 26, 64]
  );
  const ambientBottomRgb = mixPhaseRgb(
    w,
    [210, 235, 255],
    [255, 220, 160],
    [165, 62, 42],
    [10, 14, 38]
  );
  const ambientTopAlpha = mixPhaseNum(w, 0.12, 0.08, 0.24, 0.48);
  const ambientBottomAlpha = mixPhaseNum(w, 0.04, 0.02, 0.22, 0.62);

  const ambientGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  ambientGrad.addColorStop(0, rgbaStr(ambientTopRgb, ambientTopAlpha));
  ambientGrad.addColorStop(1, rgbaStr(ambientBottomRgb, ambientBottomAlpha));
  ctx.fillStyle = ambientGrad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  // Smooth rainy cool overcast wash (fades smoothly into night)
  if (rainMix > 0.02 && light.nightFactor < 0.95) {
    ctx.fillStyle = rgbaStr([68, 100, 142], 0.16 * rainMix * (1 - light.nightFactor));
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  // Smooth window halo & volumetric diagonal light shaft (sunlight -> sunset rays -> silver moonlight)
  if (windowCx !== undefined) {
    const pulse = 0.92 + Math.sin(timeSec * 1.45) * 0.08;
    const openMult = cabin.windowOpen ? 1.2 : 1.0;
    const weatherMult = cabin.weather === 'sunny' ? 1.0 : lerpNum(0.75, 0.56, rainMix);
    const strength = curtainDim * openMult * weatherMult * pulse;

    const [br, bg, bb] = light.windowBeamRgb;
    drawRadialGlowSprite(
      ctx,
      windowCx,
      26,
      86,
      [
        { offset: 0, r: br, g: bg, b: bb, a: 0.34 },
        { offset: 0.5, r: br, g: bg, b: bb, a: 0.14 },
        { offset: 1, r: br, g: bg, b: bb, a: 0 },
      ],
      strength * mixPhaseNum(w, 1, 1, 1.03, 0.72),
      4,
      0,
      -8
    );

    // Volumetric light shaft streaming into the cabin from the window
    if (curtainDim > 0.22) {
      const shaftAlpha =
        mixPhaseNum(w, 0.072, 0.078, 0.085, 0.048) *
        strength *
        (1 - rainMix * 0.65);
      const sx = light.windowBeamShiftX;
      ctx.fillStyle = rgbaStr(light.windowBeamRgb, shaftAlpha);
      ctx.beginPath();
      ctx.moveTo(windowCx - 18, 12);
      ctx.lineTo(windowCx + 18, 12);
      ctx.lineTo(windowCx + 40 + sx * 1.6, 122);
      ctx.lineTo(windowCx - 30 + sx * 1.3, 122);
      ctx.closePath();
      ctx.fill();
    }
  } else if (cabin.weather === 'sunny') {
    const haloCx = doorUnlocked ? 128 : 96;
    const haloCy = doorUnlocked ? 170 : 28;
    const pulse = 0.92 + Math.sin(timeSec * 1.45) * 0.08;
    const strength = fogDim * pulse;
    const [br, bg, bb] = light.windowBeamRgb;
    drawRadialGlowSprite(
      ctx,
      haloCx,
      haloCy + 14,
      88,
      [
        { offset: 0, r: br, g: bg, b: bb, a: 0.3 },
        { offset: 0.5, r: br, g: bg, b: bb, a: 0.12 },
        { offset: 1, r: br, g: bg, b: bb, a: 0 },
      ],
      strength,
      4,
      0,
      -14
    );

    if (light.nightFactor < 0.7 && fogDim > 0.3) {
      for (let i = 0; i < 6; i++) {
        const mx = Math.round(48 + ((i * 31 + timeSec * 4) % 160));
        const my = Math.round(48 + ((i * 23 + Math.sin(timeSec * 1.2 + i) * 6) % 90));
        ctx.fillStyle = rgbaStr(light.windowBeamRgb, 0.28 * fogDim * (1 - light.nightFactor));
        ctx.fillRect(mx, my, 1, 1);
      }
    }
  }

  // Smooth doorway threshold light accent on 1F south door (evening lantern + outdoor light)
  if (doorUnlocked) {
    const doorGlowAlpha = lerpNum(0.11, 0.16, light.doorLanternWarmth);
    const doorColor = lerpRgb(
      light.doorSpillRgb,
      [255, 204, 120],
      light.doorLanternWarmth * 0.55
    );
    drawRadialGlowSprite(
      ctx,
      128,
      170,
      34,
      [
        { offset: 0, r: doorColor[0], g: doorColor[1], b: doorColor[2], a: 1 },
        { offset: 1, r: doorColor[0], g: doorColor[1], b: doorColor[2], a: 0 },
      ],
      doorGlowAlpha,
      3,
      0,
      8
    );

    if (rainMix > 0.1) {
      ctx.fillStyle = `rgba(155, 198, 238, ${(0.2 * rainMix).toFixed(3)})`;
      ctx.fillRect(118, 166, 20, 4);
      ctx.fillRect(121, 161, 14, 3);
    }
  }

  // Automatic nighttime Fireplace illumination bloom (cuts smoothly through night darkness)
  if (fireplaceLit) {
    const fCx = TEA_CABIN_FIREPLACE.cx;
    const fCy = 36;
    const flicker = 0.93 + Math.sin(timeSec * 6.8) * 0.04 + Math.cos(timeSec * 10.9) * 0.03;
    const nightReach = light.fireplaceNightReach;
    const coreAlpha = (0.07 + nightReach * 0.36) * flicker;
    const wideRatio = (0.03 + nightReach * 0.22) / Math.max(0.07, 0.07 + nightReach * 0.36);
    const bloomRadius = Math.round((52 + nightReach * 64) / 4) * 4;

    // Wide warm hearth light bathing the tea house interior at night
    drawRadialGlowSprite(
      ctx,
      fCx - 4,
      fCy + 14,
      bloomRadius,
      [
        { offset: 0, r: 255, g: 214, b: 126, a: 1 },
        { offset: 0.35, r: 255, g: 152, b: 62, a: wideRatio },
        { offset: 0.75, r: 242, g: 102, b: 34, a: wideRatio * 0.42 },
        { offset: 1, r: 255, g: 96, b: 32, a: 0 },
      ],
      coreAlpha,
      4,
      4,
      -14
    );

    // Subtle mantel candle warm gleam at night
    if (nightReach > 0.1) {
      drawRadialGlowSprite(
        ctx,
        fCx - 15,
        11,
        18,
        [
          { offset: 0, r: 255, g: 228, b: 142, a: 0.28 },
          { offset: 1, r: 255, g: 184, b: 80, a: 0 },
        ],
        nightReach * flicker,
        1
      );
    }
  }

  if (cabin.weather === 'breezy') {
    // Gentle drifting indoor air ribbons & light pollen/dust motes
    const wBoost = cabin.windowOpen ? 1.35 : 0.7;
    const startX = windowCx !== undefined ? windowCx - 30 : 32;
    for (let i = 0; i < 3; i++) {
      const wy = 42 + i * 26;
      const wx = Math.round(((startX + timeSec * (22 + i * 5) + i * 48) % (VIRTUAL_WIDTH + 30)) - 20);
      ctx.fillStyle = `rgba(235, 248, 255, ${(0.12 * wBoost * fogDim * curtainDim).toFixed(3)})`;
      ctx.fillRect(wx, wy, 14, 1);
      ctx.fillRect(wx + 4, wy + 1, 8, 1);
    }
  }

  ctx.restore();
}

function drawStardewGramophone(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearGramophone: boolean,
  trackId: TeaCabinTrackId = 'guzheng'
) {
  const cx = TEA_CABIN_GRAMOPHONE.cx; // 229
  const baseY = TEA_CABIN_GRAMOPHONE.baseY; // 102
  const left = cx - 8; // 221

  // Soft floor & right wall contact shadow
  px(ctx, left - 1, baseY - 2, 18, 4, 'rgba(54, 24, 10, 0.28)');
  px(ctx, left + 16, baseY - 16, 2, 15, 'rgba(42, 18, 8, 0.18)');

  // Carved walnut record cabinet stand (y: baseY-14 .. baseY)
  px(ctx, left + 1, baseY - 2, 3, 2, '#3B1D0D');
  px(ctx, left + 12, baseY - 2, 3, 2, '#3B1D0D');
  drawOutlinedRect(ctx, left, baseY - 14, 16, 13, '#7C3E1E', '#3B1D0D');
  px(ctx, left + 1, baseY - 13, 14, 1, '#C88146');
  // Recessed record-storage shelf slot showing colorful vinyl spines
  px(ctx, left + 2, baseY - 11, 12, 4, '#2E140A');
  px(ctx, left + 3, baseY - 10, 2, 3, '#A83832');
  px(ctx, left + 5, baseY - 10, 2, 3, '#3B66A8');
  px(ctx, left + 7, baseY - 10, 2, 3, '#D89F34');
  px(ctx, left + 9, baseY - 10, 2, 3, '#5E8A6E');
  // Lower cabinet door with brass knob
  drawOutlinedRect(ctx, left + 2, baseY - 6, 12, 4, '#6A3319', '#3B1D0D');
  px(ctx, cx - 1, baseY - 5, 2, 1, '#E5B94C');

  // Gramophone mahogany plinth box (y: baseY-18 .. baseY-14)
  drawOutlinedRect(ctx, left + 1, baseY - 18, 14, 5, '#8B4921', '#3B1D0D');
  px(ctx, left + 2, baseY - 17, 12, 1, '#DF9D5E');

  // Spinning black vinyl record on turntable deck
  const spinPhase = Math.floor(timeSec * 6) % 4;
  px(ctx, cx - 5, baseY - 19, 10, 2, '#1B1921');
  const labelColor =
    trackId === 'pixel_pastoral'
      ? '#4EA85B'
      : trackId === 'pixel_musicbox'
      ? '#5C8FD6'
      : trackId === 'pixel_lofi'
      ? '#D9863B'
      : '#C8423B';
  px(ctx, cx - 2, baseY - 19, 4, 1, labelColor);
  px(ctx, cx, baseY - 19, 1, 1, '#FFF3B0');
  // Animated specular glint rotating across vinyl
  const glintX = cx - 4 + spinPhase * 2;
  px(ctx, glintX, baseY - 19, 1, 1, '#8C92A4');

  // Brass tonearm & needle resting on record
  px(ctx, cx + 3, baseY - 21, 2, 3, '#B88324');
  px(ctx, cx + 1, baseY - 20, 3, 1, '#E5B94C');

  // Curved brass horn bracket & flared morning-glory bell horn (facing left into room)
  px(ctx, cx + 2, baseY - 24, 3, 4, '#8F631B');
  px(ctx, cx + 3, baseY - 24, 2, 3, '#E2B23E');
  // Horn neck & bell
  px(ctx, cx - 2, baseY - 27, 6, 4, '#3B1D0D');
  px(ctx, cx - 1, baseY - 26, 4, 2, '#D89F34');
  // Flared brass bell opening
  px(ctx, cx - 7, baseY - 31, 6, 9, '#3B1D0D');
  px(ctx, cx - 6, baseY - 30, 5, 7, '#C88E28');
  px(ctx, cx - 6, baseY - 29, 4, 5, '#E8B844');
  px(ctx, cx - 5, baseY - 29, 2, 2, '#FFF2A8');
  // Dark horn interior throat
  px(ctx, cx - 6, baseY - 28, 2, 3, '#522E10');

  // Gentle floating pixel musical note bobbing above the horn
  const noteCycle = (timeSec * 0.9) % 1;
  const noteY = Math.round(baseY - 32 - noteCycle * 7);
  const noteX = cx - 6 + Math.round(Math.sin(timeSec * 3.2) * 1.5);
  const noteColor =
    trackId === 'pixel_pastoral'
      ? '#98E88A'
      : trackId === 'pixel_musicbox'
      ? '#9FD4FF'
      : trackId === 'pixel_lofi'
      ? '#FFB878'
      : '#FFE58F';
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, 1 - noteCycle * 0.75);
  px(ctx, noteX, noteY, 2, 2, noteColor);
  px(ctx, noteX + 1, noteY - 3, 1, 3, noteColor);
  px(ctx, noteX + 2, noteY - 3, 2, 1, noteColor);
  ctx.restore();

  if (nearGramophone) {
    drawPromptBubble(ctx, cx - 2, baseY - 37, timeSec);
  }
}

export function renderTeaCabinScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  cabin: CabinState,
  particles: Particle[],
  timeSec: number,
  nearWindow = false,
  nearStairs = false,
  nearClock = false,
  clockChimeTimer = 0,
  nearFireplace = false,
  nearScreen = false,
  nearTeaTable = false,
  nearMasterChair = false,
  nearPlantId: TeaCabinPlantId | null = null,
  nearShelf = false,
  chegan?: TeaCabinCheganRenderState,
  nearDoor = false,
  doorUnlocked = false,
  nearGramophone = false,
  teaTrack: TeaCabinTrackId = 'guzheng',
  nearBackDoor = false
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawFloorAndWalls(ctx);
  drawStardewHearthRug(ctx);
  drawWindowFloorLight(ctx, cabin, Math.round(TEA_CABIN_WINDOW.x * TILE_SIZE), 0, timeSec);
  drawFireplaceFloorGlow(ctx, cabin, timeSec);
  drawDoubleCasementWindow(ctx, cabin, timeSec, nearWindow);
  drawSouthExitDoorMat(ctx, 1, timeSec, cabin);
  drawTeaCabinBackDoor(ctx, cabin, timeSec, doorUnlocked, nearBackDoor);

  const depthDrawables: Array<{ y: number; draw: () => void }> = [
    {
      y: 2.69,
      draw: () => drawStardewCornerClock(ctx, cabin, timeSec, nearClock, clockChimeTimer),
    },
    {
      y: TEA_CABIN_SHELF.sortY,
      draw: () => drawStardewMoonDisplayShelf(ctx, timeSec, nearShelf),
    },
    {
      y: 2.81,
      draw: () => drawStardewFireplace(ctx, cabin, timeSec, nearFireplace),
    },
    {
      y: TEA_CABIN_GRAMOPHONE.sortY,
      draw: () => drawStardewGramophone(ctx, timeSec, nearGramophone, teaTrack),
    },
    {
      y: 7.15,
      draw: () => drawStardewUpstairsStaircase(ctx, timeSec, nearStairs),
    },
    {
      y: TEA_CABIN_SCREEN.sortY,
      draw: () => drawStardewChineseScreen(ctx, timeSec, nearScreen),
    },
    {
      y: TEA_CABIN_TEA_SET.chairTop.sortY,
      draw: () =>
        drawStardewWoodenChair(
          ctx,
          TEA_CABIN_TEA_SET.chairTop.cx,
          TEA_CABIN_TEA_SET.chairTop.baseY,
          'down',
          timeSec,
          nearMasterChair
        ),
    },
    {
      y: TEA_CABIN_TEA_SET.chairLeft.sortY,
      draw: () =>
        drawStardewWoodenChair(
          ctx,
          TEA_CABIN_TEA_SET.chairLeft.cx,
          TEA_CABIN_TEA_SET.chairLeft.baseY,
          'right'
        ),
    },
    {
      y: TEA_CABIN_TEA_SET.table.sortY,
      draw: () => drawStardewTeaTable(ctx, timeSec, nearTeaTable),
    },
    {
      y: TEA_CABIN_TEA_SET.chairRight.sortY,
      draw: () =>
        drawStardewWoodenChair(
          ctx,
          TEA_CABIN_TEA_SET.chairRight.cx,
          TEA_CABIN_TEA_SET.chairRight.baseY,
          'left'
        ),
    },
    ...TEA_CABIN_PLANTS.map((plant) => ({
      y: plant.sortY,
      draw: () => drawStardewTeaPlant(ctx, plant, cabin, timeSec, nearPlantId === plant.id),
    })),
    {
      y: player.y,
      draw: () => drawPlayer(ctx, player, timeSec, 0),
    },
  ];
  if (chegan?.visible && chegan.opacity > 0.01) {
    depthDrawables.push({
      y: chegan.npc.y,
      draw: () => drawCheganNpc(ctx, chegan.npc, timeSec, chegan.opacity),
    });
  }
  depthDrawables.sort((a, b) => a.y - b.y);
  for (const item of depthDrawables) {
    item.draw();
  }

  drawSouthExitDoorFrame(ctx, 1, timeSec, doorUnlocked, chegan?.doorOpenProgress ?? 0, cabin);
  if (chegan?.visible && chegan.nearNpc) {
    drawNpcPrompt(ctx, chegan.npc, timeSec);
  }
  drawParticles(ctx, particles);
  drawCabinAmbientLight(ctx, cabin, timeSec, {
    windowCx: Math.round(TEA_CABIN_WINDOW.x * TILE_SIZE),
    doorUnlocked: true,
    fireplaceLit: cabin.fireplaceLit,
  });
  if (doorUnlocked && nearDoor) {
    drawPromptBubble(ctx, CABIN_DOOR.x * TILE_SIZE, 162, timeSec);
  }
  if (doorUnlocked && nearBackDoor) {
    drawPromptBubble(ctx, 22, TEA_CABIN_BACK_DOOR.cy - 22, timeSec);
  }
}

function drawStardewReadingNookMat(ctx: CanvasRenderingContext2D) {
  const mx = TEA_CABIN_2F_READING_NOOK.matX; // 188
  const my = TEA_CABIN_2F_READING_NOOK.matY; // 48
  const mw = TEA_CABIN_2F_READING_NOOK.matW; // 48
  const mh = TEA_CABIN_2F_READING_NOOK.matH; // 28

  // Soft woven floor mat shadow & linen base
  px(ctx, mx - 1, my + 1, mw + 2, mh + 1, 'rgba(54, 24, 10, 0.18)');
  drawOutlinedRect(ctx, mx, my, mw, mh, '#E6D2AE', '#6B3D1D');
  px(ctx, mx + 2, my + 2, mw - 4, mh - 4, '#EFE0C2');

  // Woven inner border stripes (warm muted sage & amber tea-house palette)
  px(ctx, mx + 3, my + 3, mw - 6, 2, '#6A835C');
  px(ctx, mx + 3, my + mh - 5, mw - 6, 2, '#6A835C');
  px(ctx, mx + 3, my + 3, 2, mh - 6, '#B86A3B');
  px(ctx, mx + mw - 5, my + 3, 2, mh - 6, '#B86A3B');

  // Subtle woven diamond flecks across the mat
  for (let row = my + 7; row <= my + mh - 8; row += 5) {
    for (let col = mx + 8; col <= mx + mw - 10; col += 8) {
      px(ctx, col, row, 2, 1, '#D6BA8E');
      px(ctx, col + 4, row + 2, 2, 1, '#D6BA8E');
    }
  }

  // Left & right braided linen fringes
  for (let fy = my + 2; fy < my + mh - 2; fy += 3) {
    px(ctx, mx - 2, fy, 2, 1, '#DFC89E');
    px(ctx, mx + mw, fy, 2, 1, '#DFC89E');
  }

  // Cozy plump tufted floor cushion (坐垫/软垫) resting on the right half of the mat
  const cushX = mx + 21;
  const cushY = my + 7;
  px(ctx, cushX + 1, cushY + 13, 18, 3, 'rgba(48, 20, 8, 0.24)');
  px(ctx, cushX + 2, cushY, 16, 14, '#3B190C');
  px(ctx, cushX, cushY + 2, 20, 10, '#3B190C');
  px(ctx, cushX + 1, cushY + 2, 18, 10, '#9E3D2E');
  px(ctx, cushX + 3, cushY + 1, 14, 12, '#B64937');
  px(ctx, cushX + 4, cushY + 2, 12, 4, '#D36A53'); // warm top plump highlight
  // Cushion piping & central button tuft dimple
  px(ctx, cushX + 3, cushY + 11, 14, 1, '#75291D');
  px(ctx, cushX + 9, cushY + 6, 3, 2, '#6A2319');
  px(ctx, cushX + 10, cushY + 5, 1, 1, '#E6B86C');

  // Small neat stack of ancient thread-bound books beside the cushion
  const bx = mx + 7;
  const by = my + 10;
  px(ctx, bx - 1, by + 8, 12, 2, 'rgba(48, 20, 8, 0.24)');
  // Bottom indigo ancient tome
  drawOutlinedRect(ctx, bx, by + 4, 10, 5, '#3E5775', '#2A140B');
  px(ctx, bx + 1, by + 5, 8, 1, '#5F80A8');
  px(ctx, bx + 2, by + 6, 1, 2, '#E9DFC4'); // thread-stitch binding
  // Top slanted ochre/cream ancient book
  drawOutlinedRect(ctx, bx + 1, by, 9, 5, '#C49A56', '#2A140B');
  px(ctx, bx + 2, by + 1, 7, 1, '#E8C988');
  px(ctx, bx + 3, by + 2, 4, 2, '#F4E8C8');
}

function drawStardewReadingBookshelf(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearReadingNook: boolean
) {
  const cx = TEA_CABIN_2F_READING_NOOK.cx; // 220
  const baseY = TEA_CABIN_2F_READING_NOOK.baseY; // 45
  const left = cx - 16; // 204
  const top = baseY - 32; // 13

  // Wall & floor contact shadow
  px(ctx, left - 1, baseY - 1, 34, 3, 'rgba(48, 20, 8, 0.28)');
  px(ctx, left + 32, top + 2, 2, 30, 'rgba(42, 18, 8, 0.18)');

  // Simple warm oak bookcase frame
  drawOutlinedRect(ctx, left, top, 32, 31, '#7D421F', '#3A190A');
  px(ctx, left + 1, top + 1, 30, 2, '#C78046'); // top sunlit plank
  px(ctx, left + 1, top + 28, 30, 2, '#5E2E14'); // lower plinth trim
  px(ctx, left + 2, baseY - 2, 4, 2, '#3A190A');
  px(ctx, left + 26, baseY - 2, 4, 2, '#3A190A');

  // Dark recessed interior shelves (3 tidy rows)
  const shelfYs = [top + 4, top + 12, top + 20];
  for (const sy of shelfYs) {
    px(ctx, left + 2, sy, 28, 6, '#33160A');
    px(ctx, left + 2, sy + 6, 28, 2, '#4A2110');
    px(ctx, left + 2, sy + 6, 28, 1, '#AE6838');
  }

  // Row 1 books (ancient scrolls & tall volumes)
  px(ctx, left + 4, top + 5, 3, 5, '#3D5978');
  px(ctx, left + 7, top + 6, 2, 4, '#8F382F');
  px(ctx, left + 9, top + 5, 3, 5, '#C49547');
  px(ctx, left + 12, top + 6, 2, 4, '#4F774B');
  // Horizontal ancient scroll & stacked books on right side of row 1
  px(ctx, left + 18, top + 8, 10, 2, '#DFC896');
  px(ctx, left + 19, top + 6, 8, 2, '#6A4C38');

  // Row 2 books
  px(ctx, left + 3, top + 13, 3, 5, '#7A352D');
  px(ctx, left + 6, top + 14, 3, 4, '#D2B47C');
  px(ctx, left + 10, top + 13, 2, 5, '#415E7D');
  px(ctx, left + 12, top + 13, 3, 5, '#597D4F');
  px(ctx, left + 16, top + 14, 2, 4, '#9B6532');
  px(ctx, left + 22, top + 13, 3, 5, '#3A516B');
  px(ctx, left + 25, top + 14, 3, 4, '#A44637');

  // Row 3 books (chunkier ancient folios)
  px(ctx, left + 4, top + 21, 4, 5, '#5C3C2A');
  px(ctx, left + 8, top + 22, 3, 4, '#C89E54');
  px(ctx, left + 11, top + 21, 3, 5, '#4A6E4E');
  px(ctx, left + 17, top + 23, 9, 3, '#3D5675');
  px(ctx, left + 18, top + 21, 7, 2, '#DFD2B0');

  // Small stack of ancient books & warm brass reading candle on top of the bookcase
  drawOutlinedRect(ctx, left + 4, top - 3, 9, 4, '#5A7654', '#2A140B');
  px(ctx, left + 5, top - 2, 7, 1, '#84A47A');
  px(ctx, left + 23, top - 3, 3, 3, '#FFF0CA');
  px(ctx, left + 22, top - 1, 5, 2, '#B67B35');
  const flicker = Math.sin(timeSec * 8) > 0 ? 1 : 0;
  px(ctx, left + 24, top - 5 - flicker, 1, 2, '#FFE885');

  if (nearReadingNook) {
    drawPromptBubble(ctx, cx, top - 10, timeSec);
  }
}

function drawStardewOpenNotebook(ctx: CanvasRenderingContext2D) {
  const cx = TEA_CABIN_2F_NOTEBOOK.cx; // 45
  const baseY = TEA_CABIN_2F_NOTEBOOK.baseY; // 82
  const left = cx - 8; // 37
  const top = baseY - 10; // 72

  // Soft floor contact shadow beneath open journal
  px(ctx, left - 1, baseY - 2, 18, 3, 'rgba(48, 20, 8, 0.25)');

  // Mahogany leather outer cover framing open pages
  drawOutlinedRect(ctx, left, top, 16, 10, '#6E381E', '#2E1409');
  px(ctx, left + 1, top + 1, 14, 1, '#9E5832');

  // Left & right ivory parchment pages spread open
  px(ctx, left + 1, top + 1, 6, 7, '#FFF4DC');
  px(ctx, left + 6, top + 1, 1, 7, '#EAD2AA'); // subtle page-curve shade toward spine
  px(ctx, left + 9, top + 1, 6, 7, '#FFF9EA');
  px(ctx, left + 9, top + 1, 1, 7, '#E0C69B');
  // Bottom crisp page thickness edge
  px(ctx, left + 1, top + 8, 6, 1, '#D5B98D');
  px(ctx, left + 9, top + 8, 6, 1, '#D5B98D');

  // Center bound spine crease
  px(ctx, cx - 1, top + 1, 2, 8, '#875C38');
  px(ctx, cx - 1, top, 2, 1, '#3A190A');
  px(ctx, cx - 1, top + 9, 2, 1, '#3A190A');

  // Graceful tiny calligraphy ink lines & small vermilion seal mark
  px(ctx, left + 2, top + 2, 4, 1, '#583A27');
  px(ctx, left + 2, top + 4, 3, 1, '#75523A');
  px(ctx, left + 2, top + 6, 4, 1, '#583A27');
  px(ctx, left + 10, top + 2, 4, 1, '#583A27');
  px(ctx, left + 10, top + 4, 4, 1, '#75523A');
  px(ctx, left + 10, top + 6, 2, 1, '#583A27');
  px(ctx, left + 13, top + 6, 1, 1, '#B63E34');

  // Crimson silk bookmark ribbon peeking from bottom spine
  px(ctx, cx - 1, baseY - 1, 1, 3, '#A83832');
  px(ctx, cx - 1, baseY + 1, 1, 1, '#D85E52');

  // Tiny resting bamboo/brass dip pen at bottom-right page edge
  px(ctx, left + 13, top + 8, 4, 1, '#D6A03B');
  px(ctx, left + 16, top + 7, 1, 1, '#2D1A10');
}

function drawStardewDressingRug(ctx: CanvasRenderingContext2D) {
  const { x, y, w, h } = TEA_CABIN_2F_DRESSING_RUG; // 148, 112, 90, 60

  // Soft floor contact shadow & warm woven cream border
  px(ctx, x - 1, y + 1, w + 2, h + 1, 'rgba(48, 20, 8, 0.16)');
  drawOutlinedRect(ctx, x, y, w, h, '#E9D7B6', '#5E3219');
  px(ctx, x + 2, y + 2, w - 4, h - 4, '#F1E4C8');

  // Deep plum-burgundy woven inner field with golden-ochre piping
  px(ctx, x + 4, y + 4, w - 8, h - 8, '#D29B44');
  px(ctx, x + 5, y + 5, w - 10, h - 10, '#8A3835');
  px(ctx, x + 6, y + 6, w - 12, h - 12, '#99433E');

  // Subtle woven diamond trellis texture across rug body
  for (let ry = y + 9; ry <= y + h - 10; ry += 6) {
    for (let rx = x + 9; rx <= x + w - 12; rx += 10) {
      px(ctx, rx, ry, 2, 1, '#7D2E2C');
      px(ctx, rx + 5, ry + 3, 2, 1, '#B35B4D');
    }
  }

  // Four corner golden-sage floral medallions
  for (const [mx, my] of [
    [x + 8, y + 8],
    [x + w - 12, y + 8],
    [x + 8, y + h - 12],
    [x + w - 12, y + h - 12],
  ]) {
    px(ctx, mx, my + 1, 4, 2, '#E5B756');
    px(ctx, mx + 1, my, 2, 4, '#E5B756');
    px(ctx, mx + 1, my + 1, 2, 2, '#6A8759');
  }

  // Braided cream side fringes along left & right edges
  for (let fy = y + 3; fy < y + h - 3; fy += 3) {
    px(ctx, x - 2, fy, 2, 1, '#DFC89E');
    px(ctx, x + w, fy, 2, 1, '#DFC89E');
  }

  // Cozy embroidered indoor slippers resting neatly near bottom-center of rug
  const sx = x + 28;
  const sy = y + h - 9;
  px(ctx, sx, sy, 3, 4, '#3B190C');
  px(ctx, sx + 1, sy, 2, 3, '#D8A24A');
  px(ctx, sx + 1, sy + 1, 1, 1, '#FFF3D4');
  px(ctx, sx + 5, sy, 3, 4, '#3B190C');
  px(ctx, sx + 5, sy, 2, 3, '#D8A24A');
  px(ctx, sx + 6, sy + 1, 1, 1, '#FFF3D4');
}

function drawStardewClothesRack(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  fanHanging: boolean,
  nearRack: boolean
) {
  const cx = TEA_CABIN_2F_CLOTHES_RACK.cx; // 158
  const baseY = TEA_CABIN_2F_CLOTHES_RACK.baseY; // 118
  const topY = baseY - 33; // 85

  // Floor contact shadow
  px(ctx, cx - 10, baseY - 2, 20, 4, 'rgba(46, 18, 8, 0.28)');

  // Splayed carved walnut legs & lower shoe rack shelf
  px(ctx, cx - 9, baseY - 4, 3, 4, '#3B190C');
  px(ctx, cx + 6, baseY - 4, 3, 4, '#3B190C');
  px(ctx, cx - 8, baseY - 4, 2, 3, '#7C4221');
  px(ctx, cx + 6, baseY - 4, 2, 3, '#7C4221');

  // Vertical side uprights
  px(ctx, cx - 8, topY + 2, 2, 28, '#3B190C');
  px(ctx, cx + 6, topY + 2, 2, 28, '#3B190C');
  px(ctx, cx - 7, topY + 2, 1, 27, '#9C572E');
  px(ctx, cx + 6, topY + 2, 1, 27, '#7D421F');

  // Lower slatted shoe shelf & two neat pairs of shoes
  drawOutlinedRect(ctx, cx - 8, baseY - 7, 16, 3, '#8B4921', '#3B190C');
  px(ctx, cx - 7, baseY - 7, 14, 1, '#C47E44');
  // Pair 1 (brown leather ankle boots)
  px(ctx, cx - 6, baseY - 9, 2, 2, '#4A2512');
  px(ctx, cx - 3, baseY - 9, 2, 2, '#4A2512');
  // Pair 2 (cream-teal cloth shoes)
  px(ctx, cx + 1, baseY - 9, 2, 2, '#1E6F78');
  px(ctx, cx + 4, baseY - 9, 2, 2, '#1E6F78');

  // Top hanging rail & turned brass end finials
  px(ctx, cx - 10, topY + 2, 20, 2, '#3B190C');
  px(ctx, cx - 9, topY + 2, 18, 1, '#D29A45');
  px(ctx, cx - 10, topY + 1, 2, 2, '#E5B952');
  px(ctx, cx + 8, topY + 1, 2, 2, '#E5B952');

  // Three wooden hangers & hanging garments
  // 1) Cream linen cape/cloak on left
  px(ctx, cx - 6, topY + 4, 3, 1, '#B3733E'); // hanger
  drawOutlinedRect(ctx, cx - 7, topY + 5, 5, 16, '#E8DEC3', '#422618');
  px(ctx, cx - 6, topY + 6, 2, 13, '#F6EFE0');
  px(ctx, cx - 5, topY + 6, 1, 5, '#CBB896');

  // 2) Warm crimson embroidered short tunic in center
  px(ctx, cx - 1, topY + 4, 3, 1, '#B3733E');
  drawOutlinedRect(ctx, cx - 2, topY + 5, 5, 13, '#9E3134', '#3D1517');
  px(ctx, cx - 1, topY + 6, 2, 10, '#C7494B');
  px(ctx, cx - 1, topY + 11, 3, 1, '#E6B756'); // golden sash

  // 3) Pale sage-jade flowing silk shawl on right
  px(ctx, cx + 3, topY + 4, 3, 1, '#B3733E');
  drawOutlinedRect(ctx, cx + 3, topY + 5, 4, 15, '#5E8A6E', '#253D2D');
  px(ctx, cx + 4, topY + 6, 1, 12, '#85B595');

  // Side peg woven bamboo hat / linen satchel on right post
  px(ctx, cx + 8, topY + 6, 3, 4, '#C9984C');
  px(ctx, cx + 9, topY + 7, 2, 2, '#E8C57B');

  // When protagonist hung up her silk fan, show it suspended neatly on left peg!
  if (fanHanging) {
    px(ctx, cx - 10, topY + 5, 1, 2, '#E5B952');
    drawSilkFan(ctx, cx - 11, topY + 7);
  }

  if (nearRack) {
    drawPromptBubble(ctx, cx, topY - 7, timeSec);
  }
}

function drawStardewWardrobe(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  outfitId: OutfitId,
  nearWardrobe: boolean
) {
  const cx = TEA_CABIN_2F_WARDROBE.cx; // 187
  const baseY = TEA_CABIN_2F_WARDROBE.baseY; // 116
  const left = cx - 14; // 173
  const top = baseY - 37; // 79

  // Floor & right-side contact shadows
  px(ctx, left - 1, baseY - 2, 30, 4, 'rgba(46, 18, 8, 0.30)');
  px(ctx, left + 28, top + 3, 2, 34, 'rgba(38, 16, 8, 0.22)');

  // Carved walnut feet
  px(ctx, left + 1, baseY - 2, 4, 2, '#2D140A');
  px(ctx, left + 23, baseY - 2, 4, 2, '#2D140A');

  // Main rosewood cabinet frame
  drawOutlinedRect(ctx, left, top + 2, 28, 34, '#6E341D', '#2D140A');
  // Stepped top crown cornice
  drawOutlinedRect(ctx, left - 1, top, 30, 4, '#8A4726', '#2D140A');
  px(ctx, left, top + 1, 28, 1, '#CA824A');

  // Twin recessed carved cabinet doors (y: top+5 .. top+25)
  drawOutlinedRect(ctx, left + 2, top + 5, 11, 21, '#552513', '#2D140A');
  drawOutlinedRect(ctx, left + 15, top + 5, 11, 21, '#552513', '#2D140A');
  px(ctx, left + 3, top + 6, 9, 19, '#7D3E23');
  px(ctx, left + 16, top + 6, 9, 19, '#7D3E23');
  // Subtle wood highlight bevels on doors
  px(ctx, left + 3, top + 6, 1, 18, '#A55B37');
  px(ctx, left + 16, top + 6, 1, 18, '#A55B37');
  // Inner recessed panel borders
  px(ctx, left + 5, top + 8, 5, 15, '#662F18');
  px(ctx, left + 18, top + 8, 5, 15, '#662F18');

  // Center circular brass Chinese lock escutcheon & twin ring pulls
  px(ctx, cx - 2, top + 14, 4, 4, '#D6A13C');
  px(ctx, cx - 1, top + 15, 2, 2, '#FFE88A');
  px(ctx, cx - 3, top + 15, 1, 2, '#8F631B');
  px(ctx, cx + 2, top + 15, 1, 2, '#8F631B');

  // Bottom storage drawer with twin brass bail pulls
  drawOutlinedRect(ctx, left + 2, top + 27, 24, 6, '#5A2815', '#2D140A');
  px(ctx, left + 3, top + 28, 22, 4, '#854326');
  px(ctx, left + 3, top + 28, 22, 1, '#AC5F3B');
  px(ctx, left + 7, top + 30, 3, 1, '#E5B94C');
  px(ctx, left + 18, top + 30, 3, 1, '#E5B94C');

  // Ornaments atop wardrobe: celadon incense jar + folded silk bundle reflecting current outfit
  const clothAccent =
    outfitId === 'crimson'
      ? '#C7494B'
      : outfitId === 'ivory'
      ? '#EFE6D2'
      : outfitId === 'indigo'
      ? '#4B6B9E'
      : '#1D7C87';
  drawOutlinedRect(ctx, left + 3, top - 3, 9, 4, clothAccent, '#2D140A');
  px(ctx, left + 4, top - 2, 7, 1, '#FFF6E0');
  // Tiny blue-and-white porcelain vase on top right
  drawOutlinedRect(ctx, left + 20, top - 4, 4, 5, '#E8EFF4', '#283347');
  px(ctx, left + 21, top - 2, 2, 1, '#3D6BB0');

  if (nearWardrobe) {
    drawPromptBubble(ctx, cx, top - 10, timeSec);
  }
}

function drawStardewChevalMirror(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  player: PlayerState,
  nearMirror: boolean,
  mirrorGlintTimer: number
) {
  const cx = TEA_CABIN_2F_MIRROR.cx; // 160
  const baseY = TEA_CABIN_2F_MIRROR.baseY; // 156
  const topY = baseY - 32; // 124

  // Floor contact shadow
  px(ctx, cx - 7, baseY - 2, 14, 3, 'rgba(46, 18, 8, 0.28)');

  // Walnut trestle stand feet & side posts
  px(ctx, cx - 6, baseY - 3, 3, 3, '#3B190C');
  px(ctx, cx + 3, baseY - 3, 3, 3, '#3B190C');
  px(ctx, cx - 6, baseY - 17, 2, 15, '#3B190C');
  px(ctx, cx + 4, baseY - 17, 2, 15, '#3B190C');
  px(ctx, cx - 5, baseY - 16, 1, 14, '#8A4826');
  px(ctx, cx + 4, baseY - 16, 1, 14, '#6A3319');
  // Brass swivel pins
  px(ctx, cx - 6, baseY - 16, 1, 2, '#E5B94C');
  px(ctx, cx + 5, baseY - 16, 1, 2, '#E5B94C');

  // Arched carved walnut mirror frame
  px(ctx, cx - 4, topY, 8, 1, '#3B190C');
  drawOutlinedRect(ctx, cx - 5, topY + 1, 10, 26, '#7C3E20', '#3B190C');
  px(ctx, cx - 4, topY + 2, 8, 1, '#C47D44');

  // Silvered glass surface
  px(ctx, cx - 3, topY + 3, 6, 22, '#B6CFD9');
  px(ctx, cx - 3, topY + 3, 5, 18, '#CDE2EB');
  // Diagonal specular mirror reflection sheen
  px(ctx, cx - 2, topY + 5, 2, 1, '#F5FCFF');
  px(ctx, cx - 1, topY + 6, 2, 2, '#F5FCFF');
  px(ctx, cx, topY + 8, 2, 1, '#F5FCFF');
  px(ctx, cx - 2, topY + 15, 2, 1, '#E6F5FA');
  px(ctx, cx - 1, topY + 16, 2, 1, '#E6F5FA');

  // Subtle silhouette tint reflected in mirror when player stands nearby
  if (nearMirror) {
    const reflectColor =
      player.outfitId === 'crimson'
        ? '#B83A3E'
        : player.outfitId === 'ivory'
        ? '#F2EBDC'
        : player.outfitId === 'indigo'
        ? '#39527D'
        : '#187580';
    px(ctx, cx - 1, topY + 10, 2, 3, '#2F1D21'); // hair reflection
    px(ctx, cx - 1, topY + 13, 2, 2, '#FFD2A6'); // face reflection
    px(ctx, cx - 2, topY + 15, 4, 6, reflectColor); // dress reflection
  }

  // Sparkle glint animation when admiring reflection
  if (mirrorGlintTimer > 0) {
    const phase = Math.floor(timeSec * 12) % 2;
    px(ctx, cx + 1 - phase * 2, topY + 5 + phase * 3, 2, 1, '#FFFFFF');
    px(ctx, cx + 1 - phase * 2, topY + 4 + phase * 3, 1, 3, '#FFF6B8');
  }

  if (nearMirror) {
    drawPromptBubble(ctx, cx + 2, topY - 6, timeSec);
  }
}

function drawStardewCurtainBoothInterior(
  ctx: CanvasRenderingContext2D,
  timeSec: number
) {
  const { x, topY, baseY, w } = TEA_CABIN_2F_CURTAIN; // 205, 118, 156, 33

  // Warm interior floor rug/mat inside changing alcove (x: 209..235, y: 137..155)
  px(ctx, x + 4, topY + 19, w - 7, baseY - (topY + 19), '#6B341E');
  px(ctx, x + 5, topY + 20, w - 9, baseY - (topY + 21), '#DFCCA8');
  px(ctx, x + 7, topY + 22, w - 13, baseY - (topY + 25), '#9E4641');
  px(ctx, x + 8, topY + 23, w - 15, baseY - (topY + 27), '#B35750');

  // Back timber partition wall behind changing booth (y: 122..137)
  drawOutlinedRect(ctx, x + 2, topY + 4, w - 3, 14, '#7A3E20', '#3B190C');
  px(ctx, x + 3, topY + 5, w - 5, 2, '#B66F3E');
  px(ctx, x + 3, topY + 14, w - 5, 3, '#5C2C15');

  // Wooden garment pegs on back wall with hanging cream towel & soft sash
  px(ctx, x + 7, topY + 8, 2, 1, '#E5B94C');
  drawOutlinedRect(ctx, x + 6, topY + 9, 5, 6, '#F2E7CF', '#4A2B18');
  px(ctx, x + 7, topY + 12, 3, 1, '#D8A24A');

  // Warm brass wall sconce inside right side of changing booth casting cozy glow
  px(ctx, x + w - 9, topY + 7, 3, 4, '#5E3818');
  px(ctx, x + w - 8, topY + 7, 2, 3, '#FFE084');
  const flicker = 0.14 + Math.sin(timeSec * 4.5) * 0.025;
  ctx.fillStyle = `rgba(255, 212, 130, ${flicker.toFixed(3)})`;
  ctx.fillRect(x + 6, topY + 6, w - 10, 26);

  // Dainty cloth slippers tucked neatly inside booth floor
  px(ctx, x + w - 11, baseY - 7, 2, 3, '#3B190C');
  px(ctx, x + w - 8, baseY - 7, 2, 3, '#3B190C');
  px(ctx, x + w - 11, baseY - 7, 2, 2, '#E9D2A8');
  px(ctx, x + w - 8, baseY - 7, 2, 2, '#E9D2A8');
}

function drawStardewCurtainBoothFront(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  curtainProgress: number, // 0 = fully open, 1 = fully closed
  nearCurtain: boolean,
  breezeActive: boolean
) {
  const { x, topY, baseY, w } = TEA_CABIN_2F_CURTAIN; // 205, 118, 156, 33
  const frameH = baseY - topY; // 38
  const innerLeft = x + 3; // 208
  const innerRight = x + w - 3; // 235
  const spanW = innerRight - innerLeft; // 27
  const drapeTop = topY + 5; // 123
  const drapeH = baseY - drapeTop - 1; // 32

  // Left & right carved wooden frame posts
  px(ctx, x, baseY - 2, 4, 3, 'rgba(46, 18, 8, 0.25)');
  drawOutlinedRect(ctx, x, topY + 2, 3, frameH - 2, '#7D4020', '#3B190C');
  px(ctx, x + 1, topY + 3, 1, frameH - 4, '#BA7240');

  drawOutlinedRect(ctx, x + w - 3, topY + 2, 3, frameH - 2, '#7D4020', '#3B190C');
  px(ctx, x + w - 2, topY + 3, 1, frameH - 4, '#BA7240');

  // Subtle floor shadow under closed curtain hem
  if (curtainProgress > 0.15) {
    ctx.fillStyle = `rgba(46, 18, 8, ${(0.22 * curtainProgress).toFixed(2)})`;
    ctx.fillRect(innerLeft, baseY - 2, spanW, 3);
  }

  // Animated left & right pleated curtains
  const leftW = Math.round(5 + curtainProgress * 9); // 5px open -> 14px closed
  const rightW = Math.round(5 + curtainProgress * 9); // 5px open -> 14px closed
  const sway = breezeActive && curtainProgress > 0.25 ? Math.round(Math.sin(timeSec * 2.6) * 0.6) : 0;

  const drawDrapePanel = (pxStart: number, pw: number, isLeft: boolean) => {
    px(ctx, pxStart, drapeTop, pw, drapeH, '#3E1C16'); // crisp outline
    if (pw <= 2) return;
    px(ctx, pxStart + 1, drapeTop + 1, pw - 2, drapeH - 2, '#E9DAC0');

    // Vertical fabric pleat folds
    for (let ox = 2; ox < pw - 2; ox += 3) {
      px(ctx, pxStart + ox, drapeTop + 1, 1, drapeH - 4, '#C6AE87');
      if (ox + 1 < pw - 1) {
        px(ctx, pxStart + ox + 1, drapeTop + 1, 1, drapeH - 4, '#F7EFE0');
      }
    }

    // Inner vertical plum-burgundy brocade trim & gold piping
    const innerTrimX = isLeft ? pxStart + pw - 2 : pxStart + 1;
    px(ctx, innerTrimX, drapeTop + 1, 1, drapeH - 2, '#8F3234');
    // Bottom decorative crimson & gold hem
    px(ctx, pxStart + 1, drapeTop + drapeH - 4, pw - 2, 3, '#8F3234');
    px(ctx, pxStart + 1, drapeTop + drapeH - 5, pw - 2, 1, '#DFB154');

    // Golden tie-back cord accent when gathered open
    if (curtainProgress < 0.65) {
      const tieX = isLeft ? pxStart + 1 : pxStart + pw - 3;
      px(ctx, tieX, drapeTop + Math.floor(drapeH * 0.56), 2, 2, '#E5B94C');
    }
  };

  drawDrapePanel(innerLeft, leftW + (curtainProgress > 0.6 ? sway : 0), true);
  drawDrapePanel(innerRight - rightW + (curtainProgress > 0.6 ? sway : 0), rightW, false);

  // Brass rings along top rod above curtains
  for (let rx = innerLeft + 1; rx <= innerLeft + leftW - 1; rx += 3) {
    px(ctx, rx, topY + 4, 1, 2, '#F2C94C');
  }
  for (let rx = innerRight - rightW; rx <= innerRight - 2; rx += 3) {
    px(ctx, rx, topY + 4, 1, 2, '#F2C94C');
  }

  // Carved wooden valance cornice & brass curtain rod spanning top
  drawOutlinedRect(ctx, x - 1, topY, w + 2, 5, '#8A4726', '#3B190C');
  px(ctx, x, topY + 1, w, 1, '#D38B50');
  // Brass rod bar underneath cornice
  px(ctx, x + 1, topY + 4, w - 2, 1, '#D8A23C');
  px(ctx, x - 1, topY + 3, 2, 2, '#F2C94C');
  px(ctx, x + w - 1, topY + 3, 2, 2, '#F2C94C');

  if (nearCurtain) {
    drawPromptBubble(ctx, Math.round(x + w / 2), topY - 7, timeSec);
  }
}

function drawStardewBedRug(ctx: CanvasRenderingContext2D) {
  const { x, y, w, h } = TEA_CABIN_2F_BED_RUG; // 161, 38, 76, 37

  // Soft floor contact shadow & braided ivory outer frame
  px(ctx, x - 1, y + 1, w + 2, h + 1, 'rgba(48, 20, 8, 0.16)');
  drawOutlinedRect(ctx, x, y, w, h, '#EBD8B4', '#5A2F17');
  px(ctx, x + 2, y + 2, w - 4, h - 4, '#F4E6C9');

  // Warm terracotta border piping & sage-moss woven center field
  px(ctx, x + 3, y + 3, w - 6, h - 6, '#B54B3C');
  px(ctx, x + 5, y + 5, w - 10, h - 10, '#D6A246');
  px(ctx, x + 6, y + 6, w - 12, h - 12, '#5F774B');
  px(ctx, x + 7, y + 7, w - 14, h - 14, '#6C8755');

  // Delicate Stardew cross-stitch diamonds across the sage center
  for (let ry = y + 9; ry <= y + h - 10; ry += 5) {
    for (let rx = x + 9; rx <= x + w - 12; rx += 8) {
      px(ctx, rx, ry, 2, 1, '#E8D5A8');
      px(ctx, rx + 4, ry + 2, 2, 1, '#50663E');
    }
  }

  // Braided cream fringes along left & bottom edges
  for (let fy = y + 2; fy < y + h - 2; fy += 3) {
    px(ctx, x - 2, fy, 2, 1, '#E2CA9E');
  }
  for (let fx = x + 3; fx < x + w - 3; fx += 4) {
    px(ctx, fx, y + h, 2, 1, '#E2CA9E');
  }
}

function drawStardewBedLampGlow(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number
) {
  if (!cabin.lampOn) return;
  const light = getSmoothLightingSnapshot(cabin, timeSec);
  const cx = TEA_CABIN_2F_FLOOR_LAMP.cx;
  const cy = 22;
  const shimmer = 0.94 + Math.sin(timeSec * 3.4) * 0.04;
  const timeMult = mixPhaseNum(light.weights, 0.85, 0.85, 1.24, 1.62);
  const alpha = Math.min(0.46, 0.24 * shimmer * timeMult);

  drawRadialGlowSprite(
    ctx,
    cx + 10,
    cy + 24,
    54,
    [
      { offset: 0, r: 255, g: 224, b: 138, a: 1 },
      { offset: 0.5, r: 255, g: 184, b: 88, a: 0.45 },
      { offset: 1, r: 255, g: 150, b: 60, a: 0 },
    ],
    alpha,
    4,
    -10,
    -16
  );
}

function drawStardewFloorLamp(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  nearLamp: boolean
) {
  const cx = TEA_CABIN_2F_FLOOR_LAMP.cx; // 167
  const baseY = TEA_CABIN_2F_FLOOR_LAMP.baseY; // 46
  const lit = cabin.lampOn;

  // Floor contact shadow & turned rosewood stepped base
  px(ctx, cx - 5, baseY - 2, 10, 3, 'rgba(46, 18, 8, 0.28)');
  px(ctx, cx - 5, baseY - 3, 10, 3, '#3B190C');
  px(ctx, cx - 4, baseY - 3, 8, 2, '#7C3E20');
  px(ctx, cx - 3, baseY - 4, 6, 2, '#B66F3E');
  px(ctx, cx - 1, baseY - 5, 2, 2, '#D8A23C'); // brass collar at base

  // Slender turned walnut upright stem (y: 22..41)
  px(ctx, cx - 1, 22, 3, 20, '#3B190C');
  px(ctx, cx, 22, 1, 19, '#9C572E');
  // Mid-shaft decorative brass ring
  px(ctx, cx - 1, 31, 3, 2, '#E5B94C');

  // Brass spire finial above lampshade
  px(ctx, cx, 10, 1, 2, '#FFE88A');
  px(ctx, cx - 1, 11, 3, 1, '#D8A23C');

  // Flared pleated fabric lampshade (y: 12..22)
  const shadeOutline = lit ? '#6B3D1A' : '#3B190C';
  const shadeBody = lit ? '#FFF1C4' : '#CFC0A3';
  const shadeHi = lit ? '#FFFDF0' : '#E3D7BD';
  const shadePleat = lit ? '#F2CE74' : '#AA997B';
  const shadeRim = lit ? '#E8A83E' : '#8C7A5E';

  px(ctx, cx - 4, 12, 9, 2, shadeOutline);
  px(ctx, cx - 5, 14, 11, 4, shadeOutline);
  px(ctx, cx - 6, 18, 13, 5, shadeOutline);

  px(ctx, cx - 3, 13, 7, 2, shadeBody);
  px(ctx, cx - 4, 15, 9, 3, shadeBody);
  px(ctx, cx - 5, 18, 11, 4, shadeBody);

  // Pleat shading & sunlit cream glow
  px(ctx, cx - 3, 14, 2, 7, shadeHi);
  px(ctx, cx - 1, 14, 1, 7, shadePleat);
  px(ctx, cx + 2, 15, 1, 6, shadePleat);
  px(ctx, cx - 5, 21, 11, 1, shadeRim);

  // Scalloped golden fringe dots along bottom of lampshade
  for (let fx = cx - 4; fx <= cx + 4; fx += 2) {
    px(ctx, fx, 22, 1, 1, lit ? '#FFE88A' : '#B59B6A');
  }

  // Subtle warm bulb peek underneath when lit
  if (lit) {
    px(ctx, cx - 1, 22, 3, 1, '#FFF8D4');
  }

  if (nearLamp) {
    drawPromptBubble(ctx, cx, 6, timeSec);
  }
}

function drawStardewNightstand(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearNightstand: boolean
) {
  const cx = TEA_CABIN_2F_NIGHTSTAND.cx; // 182
  const baseY = TEA_CABIN_2F_NIGHTSTAND.baseY; // 46
  const left = cx - 7; // 175
  const top = baseY - 18; // 28

  // Floor contact shadow
  px(ctx, left - 1, baseY - 2, 16, 3, 'rgba(46, 18, 8, 0.28)');

  // Short walnut corner feet
  px(ctx, left + 1, baseY - 2, 3, 2, '#3B190C');
  px(ctx, left + 10, baseY - 2, 3, 2, '#3B190C');

  // Nightstand cabinet body & beveled overhanging oak tabletop
  drawOutlinedRect(ctx, left + 1, top + 2, 12, 15, '#783C1E', '#3B190C');
  drawOutlinedRect(ctx, left, top, 14, 4, '#9B542C', '#3B190C');
  px(ctx, left + 1, top + 1, 12, 1, '#DF9D5E');

  // Upper pull-out drawer with round brass knob
  drawOutlinedRect(ctx, left + 2, top + 4, 10, 5, '#8C4924', '#3B190C');
  px(ctx, left + 3, top + 5, 8, 1, '#BA7240');
  px(ctx, cx - 1, top + 6, 2, 1, '#F2C94C');

  // Open lower bedside book cubby holding stacked bedtime books
  px(ctx, left + 2, top + 10, 10, 5, '#33160A');
  px(ctx, left + 3, top + 12, 7, 2, '#3E5B7D');
  px(ctx, left + 4, top + 10, 6, 2, '#D1A762');

  // Bedside ornaments atop nightstand:
  // 1) Dainty celadon teacup & saucer (left)
  px(ctx, left + 2, top - 1, 4, 1, '#84B5A7');
  px(ctx, left + 3, top - 3, 3, 2, '#64998A');
  px(ctx, left + 4, top - 3, 1, 1, '#DFF5ED');
  // Subtle steam wisp
  const wisp = Math.floor(timeSec * 2) % 2;
  ctx.fillStyle = 'rgba(255, 250, 236, 0.52)';
  ctx.fillRect(left + 4, top - 5 - wisp, 1, 1);

  // 2) Small brass-framed bedside clock / trinket (right)
  drawOutlinedRect(ctx, left + 8, top - 4, 4, 4, '#F5E7C4', '#5A3616');
  px(ctx, left + 9, top - 3, 2, 2, '#FFF9E8');
  px(ctx, left + 10, top - 3, 1, 1, '#6E361E');

  if (nearNightstand) {
    drawPromptBubble(ctx, cx, top - 10, timeSec);
  }
}

function drawStardewBedroomBed(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearBed: boolean,
  isSleepingInBed = false,
  outfitId: OutfitId = 'teal',
  isSickInBed = false
) {
  const cx = TEA_CABIN_2F_BED.cx; // 214
  const baseY = TEA_CABIN_2F_BED.baseY; // 65
  const w = TEA_CABIN_2F_BED.w; // 44
  const left = cx - Math.floor(w / 2); // 192
  const topY = TEA_CABIN_2F_BED.topY; // 16

  // Floor & side contact shadows
  px(ctx, left - 2, topY + 6, 3, baseY - topY - 5, 'rgba(46, 18, 8, 0.18)');
  px(ctx, left + 1, baseY - 2, w - 2, 4, 'rgba(46, 18, 8, 0.30)');

  // --- 1. Carved Walnut Headboard & Corner Posts (y: 13..29) ---
  // Left & right corner headboard posts + brass acorn finials
  px(ctx, left + 1, topY - 3, 2, 3, '#E5B94C');
  px(ctx, left + 1, topY - 3, 1, 1, '#FFF3B0');
  px(ctx, left + w - 3, topY - 3, 2, 3, '#E5B94C');
  px(ctx, left + w - 3, topY - 3, 1, 1, '#FFF3B0');

  drawOutlinedRect(ctx, left, topY - 1, 5, 16, '#7C4020', '#38180A');
  px(ctx, left + 1, topY, 2, 13, '#B56E3D');
  drawOutlinedRect(ctx, left + w - 5, topY - 1, 5, 16, '#7C4020', '#38180A');
  px(ctx, left + w - 4, topY, 2, 13, '#B56E3D');

  // Arched paneled wooden headboard center
  drawOutlinedRect(ctx, left + 4, topY + 1, w - 8, 13, '#6B3419', '#38180A');
  px(ctx, left + 6, topY, w - 12, 2, '#96512B');
  px(ctx, left + 7, topY + 1, w - 14, 1, '#D38B50');
  // Recessed carved wood panels & center gold-leaf medallion
  px(ctx, left + 7, topY + 4, 12, 7, '#542611');
  px(ctx, left + 8, topY + 5, 10, 5, '#7D3E20');
  px(ctx, left + w - 19, topY + 4, 12, 7, '#542611');
  px(ctx, left + w - 18, topY + 5, 10, 5, '#7D3E20');
  px(ctx, cx - 1, topY + 5, 2, 3, '#DFB154');

  // --- 2. Outer Bed Frame Side Rails & Mattress Base ---
  drawOutlinedRect(ctx, left + 1, topY + 11, w - 2, baseY - (topY + 11) - 4, '#5A2B14', '#38180A');
  px(ctx, left + 2, topY + 12, 2, baseY - (topY + 12) - 6, '#96512B');
  px(ctx, left + w - 4, topY + 12, 2, baseY - (topY + 12) - 6, '#7C4020');

  // --- 3. Twin Plump Cream-Linen Pillows (y: 25..33) ---
  const drawPillow = (pxPos: number, pw: number) => {
    drawOutlinedRect(ctx, pxPos, topY + 9, pw, 8, '#EDE0C2', '#5A3A28');
    px(ctx, pxPos + 1, topY + 10, pw - 2, 4, '#FFFDF5');
    px(ctx, pxPos + 2, topY + 14, pw - 4, 2, '#D9C7A1');
    // Center soft dimple & sage piped trim
    px(ctx, pxPos + Math.floor(pw / 2) - 1, topY + 12, 2, 1, '#CEBA93');
    px(ctx, pxPos + 1, topY + 10, 1, 6, '#7A9C74');
  };
  drawPillow(left + 5, 15);
  drawPillow(left + 23, 15);

  const sleepBreath = isSleepingInBed && Math.sin(timeSec * 2.1) > 0.25 ? 1 : 0;
  if (isSleepingInBed) {
    const bowColors: Record<OutfitId, string> = {
      teal: '#208892',
      crimson: '#C94248',
      ivory: '#90B394',
      indigo: '#5A79AB',
    };
    const hx = left + 7;
    const hy = topY + 8;
    // Soft shadow under sleeping head on left pillow
    px(ctx, hx + 1, hy + 7, 10, 2, '#C7B48E');
    // Chestnut hair halo & bangs resting on pillow
    px(ctx, hx, hy, 11, 6, '#1A0E11');
    px(ctx, hx + 1, hy + 1, 9, 4, '#2F1D21');
    px(ctx, hx + 3, hy + 1, 5, 1, '#4E3338');
    // Cozy sleeping face & peaceful closed eyes (or feverish unwell expression + cooling towel when sick)
    drawOutlinedRect(
      ctx,
      hx + 2,
      hy + 3,
      7,
      5,
      isSickInBed ? '#F5C4AE' : '#FFD2A6',
      '#1E1114'
    );
    px(ctx, hx + 3, hy + 2, 5, 2, '#2F1D21');
    if (isSickInBed) {
      // Pinched dizzy eyes & wet cooling towel across forehead
      px(ctx, hx + 3, hy + 5, 2, 1, '#4A200E');
      px(ctx, hx + 6, hy + 5, 2, 1, '#4A200E');
      px(ctx, hx + 3, hy + 6, 2, 1, '#E67A70');
      px(ctx, hx + 6, hy + 6, 2, 1, '#E67A70');
      px(ctx, hx + 2, hy + 2, 7, 2, '#CBEAF8');
      px(ctx, hx + 3, hy + 2, 5, 1, '#FFFFFF');
      const sweatShift = Math.floor(timeSec * 3.2) % 2;
      px(ctx, hx + 9, hy + 4 + sweatShift, 1, 2, '#9AD8F5');
    } else {
      px(ctx, hx + 3, hy + 5, 2, 1, '#4A200E');
      px(ctx, hx + 6, hy + 5, 2, 1, '#4A200E');
      px(ctx, hx + 3, hy + 6, 1, 1, '#F59B8C');
      px(ctx, hx + 7, hy + 6, 1, 1, '#F59B8C');
    }
    // Ribbon bow tucked beside her hair on the pillow
    px(ctx, hx + 9, hy + 2, 2, 2, bowColors[outfitId]);
  }

  // --- 4. Crisp Turned-Down Ivory Top Sheet Cuff (y: 32..36) ---
  px(ctx, left + 3, topY + 16, w - 6, 5, '#FFF8E8');
  px(ctx, left + 3, topY + 16, w - 6, 1, '#E6D6B3');
  px(ctx, left + 3, topY + 20, w - 6, 1, '#CBB890');
  // Subtle embroidered sage leaf ticks on sheet cuff
  for (let sx = left + 6; sx <= left + w - 8; sx += 5) {
    px(ctx, sx, topY + 18, 2, 1, '#789E72');
  }

  // --- 5. Plush Sage-Celadon Quilted Comforter (y: 36..58) ---
  const quiltTop = topY + 21; // 37
  const quiltH = 22;
  drawOutlinedRect(ctx, left + 2, quiltTop, w - 4, quiltH, '#517A5A', '#2B4230');
  px(ctx, left + 3, quiltTop + 1, w - 6, quiltH - 4, '#628F6B');
  // Puffy vertical & quilted top highlights (with gentle breathing rise when sleeping)
  px(ctx, left + 5, quiltTop + 2 - sleepBreath, isSleepingInBed ? 16 : w - 10, 4 + sleepBreath, '#79A880');
  if (isSleepingInBed) {
    px(ctx, left + 7, quiltTop + 3 - sleepBreath, 12, 3, '#8DBA92');
    px(ctx, left + 21, quiltTop + 2, w - 26, 4, '#79A880');
  }
  px(ctx, left + 5, quiltTop + 8, w - 10, 3, '#6F9E77');
  // Subtle diamond quilt stitch dots
  for (let qy = quiltTop + 3; qy < quiltTop + quiltH - 8; qy += 4) {
    for (let qx = left + 6; qx < left + w - 7; qx += 6) {
      px(ctx, qx, qy, 1, 1, '#98C49B');
      px(ctx, qx + 3, qy + 2, 1, 1, '#3E6146');
    }
  }
  // Shaded blanket side tuck
  px(ctx, left + 3, quiltTop + 1, 2, quiltH - 2, '#3C5E44');
  px(ctx, left + w - 5, quiltTop + 1, 2, quiltH - 2, '#3C5E44');

  // --- 6. Folded Terracotta-Crimson Throw Blanket Across Foot (y: 49..58) ---
  const throwY = topY + 34; // 50
  drawOutlinedRect(ctx, left + 2, throwY, w - 4, 9, '#A33B36', '#4A1816');
  px(ctx, left + 3, throwY + 1, w - 6, 3, '#C7524A');
  px(ctx, left + 3, throwY + 2, w - 6, 1, '#DE7166');
  // Woven golden border stripe along throw blanket
  px(ctx, left + 3, throwY + 6, w - 6, 1, '#E5B756');
  // Delicate cream fringe along bottom edge of throw
  for (let tx = left + 4; tx <= left + w - 6; tx += 3) {
    px(ctx, tx, throwY + 8, 1, 1, '#F2E4C2');
  }

  // --- 7. Carved Walnut Footboard & Turned Bed Legs (y: 57..65) ---
  drawOutlinedRect(ctx, left, baseY - 8, w, 6, '#7C4020', '#38180A');
  px(ctx, left + 1, baseY - 7, w - 2, 1, '#C98249');
  px(ctx, left + 5, baseY - 5, w - 10, 2, '#592913');
  // Footboard corner posts + brass finials
  drawOutlinedRect(ctx, left, baseY - 10, 5, 10, '#7C4020', '#38180A');
  px(ctx, left + 1, baseY - 9, 2, 7, '#B56E3D');
  px(ctx, left + 1, baseY - 11, 2, 2, '#E5B94C');

  drawOutlinedRect(ctx, left + w - 5, baseY - 10, 5, 10, '#7C4020', '#38180A');
  px(ctx, left + w - 4, baseY - 9, 2, 7, '#B56E3D');
  px(ctx, left + w - 3, baseY - 11, 2, 2, '#E5B94C');

  // Dark gap beneath bed frame between sturdy legs
  px(ctx, left + 5, baseY - 2, w - 10, 2, '#2B1308');

  if ((nearBed && !isSleepingInBed) || (isSleepingInBed && isSickInBed)) {
    drawPromptBubble(ctx, cx, topY - 8, timeSec);
  }
}

function drawStardewCatTree(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  catPlayingOnTree: boolean,
  pomPomBoostTimer: number,
  nearCatTree: boolean
) {
  const cx = TEA_CABIN_2F_CAT_TREE.cx; // 75
  const baseY = TEA_CABIN_2F_CAT_TREE.baseY; // 48
  const outline = '#3A190A';

  // Soft floor contact shadow
  px(ctx, cx - 13, baseY - 2, 26, 4, 'rgba(46, 18, 8, 0.28)');

  // Sturdy oak baseboard plinth (y: 43..48)
  drawOutlinedRect(ctx, cx - 12, baseY - 5, 24, 5, '#8D4B22', outline);
  px(ctx, cx - 11, baseY - 4, 22, 1, '#C67E45');
  px(ctx, cx - 11, baseY - 2, 22, 1, '#6A3416');
  // Tiny brass paw badge centered on baseboard
  px(ctx, cx - 1, baseY - 3, 2, 1, '#E2B44B');

  // Left tall sisal scratching post (y: 22..43)
  px(ctx, cx - 8, baseY - 26, 4, 21, outline);
  for (let sy = baseY - 25; sy < baseY - 5; sy += 2) {
    px(ctx, cx - 7, sy, 2, 1, '#E9CF96');
    px(ctx, cx - 7, sy + 1, 2, 1, '#B58B49');
  }
  px(ctx, cx - 6, baseY - 25, 1, 20, '#8B642D'); // right cylinder shading

  // Right shorter sisal support post (y: 29..43)
  px(ctx, cx + 4, baseY - 19, 4, 14, outline);
  for (let sy = baseY - 18; sy < baseY - 5; sy += 2) {
    px(ctx, cx + 5, sy, 2, 1, '#E9CF96');
    px(ctx, cx + 5, sy + 1, 2, 1, '#B58B49');
  }

  // Mid-left plush stepping perch (y: 32..36)
  drawOutlinedRect(ctx, cx - 13, baseY - 15, 12, 3, '#8D4B22', outline);
  px(ctx, cx - 12, baseY - 14, 10, 1, '#C67E45');
  px(ctx, cx - 12, baseY - 16, 10, 2, outline);
  px(ctx, cx - 11, baseY - 16, 8, 2, '#F3E5C7');
  px(ctx, cx - 11, baseY - 16, 8, 1, '#FFF8E6');

  // Mid-right cozy wooden cat cubby condo with arched cat-ear doorway (y: 23..33)
  drawOutlinedRect(ctx, cx - 1, baseY - 24, 12, 10, '#9C5528', outline);
  px(ctx, cx, baseY - 23, 10, 1, '#D38B51');
  px(ctx, cx, baseY - 16, 10, 1, '#6E3616');
  // Recessed dark cat-ear doorway
  px(ctx, cx + 2, baseY - 21, 6, 6, '#291107');
  px(ctx, cx + 2, baseY - 22, 1, 1, '#291107');
  px(ctx, cx + 7, baseY - 22, 1, 1, '#291107');
  // Cozy terracotta blanket edge peeking inside doorway
  px(ctx, cx + 3, baseY - 16, 4, 1, '#C7584A');

  // Top crown lookout perch with sage-cream plush cushion (y: 18..23)
  drawOutlinedRect(ctx, cx - 11, baseY - 28, 15, 3, '#8D4B22', outline);
  px(ctx, cx - 10, baseY - 27, 13, 1, '#C67E45');
  drawOutlinedRect(ctx, cx - 10, baseY - 30, 13, 3, '#EFE2C3', outline);
  px(ctx, cx - 9, baseY - 29, 11, 1, '#FFF8E8');
  px(ctx, cx - 9, baseY - 28, 11, 1, '#79946A');

  // Curved wooden toy arm & dangling coral pom-pom ball
  px(ctx, cx + 3, baseY - 32, 3, 2, outline);
  px(ctx, cx + 5, baseY - 34, 5, 2, outline);
  px(ctx, cx + 4, baseY - 32, 2, 1, '#C67E45');
  px(ctx, cx + 6, baseY - 33, 3, 1, '#D7955B');

  const isActiveSwing = catPlayingOnTree || pomPomBoostTimer > 0;
  const swingDx = isActiveSwing
    ? Math.round(Math.sin(timeSec * 14) * 2.2)
    : Math.round(Math.sin(timeSec * 2.1) * 0.8);
  const pxBall = cx + 9 + swingDx;
  const pyBall = baseY - 26 - Math.abs(swingDx);
  // String cord
  px(ctx, cx + 9 + Math.round(swingDx * 0.4), baseY - 32, 1, 3, '#D8C094');
  px(ctx, cx + 9 + Math.round(swingDx * 0.75), baseY - 29, 1, 3, '#D8C094');
  // Plump coral pom-pom
  px(ctx, pxBall - 1, pyBall - 1, 3, 3, outline);
  px(ctx, pxBall - 1, pyBall, 3, 2, '#F07F7B');
  px(ctx, pxBall, pyBall - 1, 2, 2, '#F07F7B');
  px(ctx, pxBall, pyBall, 1, 1, '#FFD5CE');

  if (nearCatTree) {
    drawPromptBubble(ctx, cx, baseY - 39, timeSec);
  }
}

function drawStardewReadingCat(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  pose: CatPose,
  poseProgress: number,
  happy: boolean,
  nearCat: boolean,
  playerX: number
) {
  const cx = TEA_CABIN_2F_CAT.cx; // 68
  const baseY = TEA_CABIN_2F_CAT.baseY; // 64
  const treeCx = TEA_CABIN_2F_CAT_TREE.cx; // 75
  const treeBaseY = TEA_CABIN_2F_CAT_TREE.baseY; // 48
  const outline = '#2E140B';
  const fur = '#DC7F32';
  const furLight = '#F4AE5B';
  const furDark = '#B3581B';
  const stripe = '#8F4112';
  const cream = '#FFF4DC';
  const creamShade = '#DFCAA6';
  const pink = '#EE8B97';
  const collar = '#C23B32';
  const bell = '#F6D65A';

  const lookDx =
    nearCat && Math.abs(playerX * TILE_SIZE - cx) > 8
      ? playerX * TILE_SIZE < cx
        ? -1
        : 1
      : 0;
  const earTwitch = Math.sin(timeSec * 3.1) > 0.91 || happy ? 1 : 0;
  const blink = !happy && timeSec % 3.6 > 3.44;
  let promptAnchorX: number = cx;
  let promptAnchorY: number = baseY - 19;

  if (pose === 'climbing') {
    const midPerchX = treeCx - 7; // 68
    const midPerchY = treeBaseY - 16; // 32
    const topPerchX = treeCx - 4; // 71
    const topPerchY = treeBaseY - 29; // 19

    if (poseProgress < 0.06) {
      // Phase 0: Quick pounce-ready crouch on the reading mat
      const crouch = poseProgress > 0.02 ? 1 : 0;
      px(ctx, cx - 6, baseY - 2, 12, 3, 'rgba(46, 18, 8, 0.25)');
      px(ctx, cx + 4, baseY - 5, 4, 3, outline);
      px(ctx, cx + 5, baseY - 4, 2, 1, fur);
      px(ctx, cx - 5, baseY - 7 + crouch, 10, 6 - crouch, outline);
      px(ctx, cx - 4, baseY - 6 + crouch, 8, 4 - crouch, fur);
      px(ctx, cx - 3, baseY - 3, 2, 2, cream);
      px(ctx, cx + 1, baseY - 3, 2, 2, cream);
      const hy = baseY - 12 + crouch;
      px(ctx, cx - 4, hy - 2, 3, 3, outline);
      px(ctx, cx + 1, hy - 2, 3, 3, outline);
      px(ctx, cx - 3, hy - 1, 2, 2, fur);
      px(ctx, cx + 1, hy - 1, 2, 2, fur);
      px(ctx, cx - 4, hy, 8, 6, outline);
      px(ctx, cx - 3, hy, 6, 5, fur);
      px(ctx, cx - 2, hy + 2, 2, 2, '#58A852');
      px(ctx, cx + 1, hy + 2, 2, 2, '#58A852');
      promptAnchorY = hy - 4;
    } else if (poseProgress < 0.22 || poseProgress >= 0.88) {
      // Phase 1 / Phase 4: Parabolic leap between reading mat and cat tree!
      const isJumpUp = poseProgress < 0.22;
      const t = isJumpUp
        ? (poseProgress - 0.06) / 0.16
        : (poseProgress - 0.88) / 0.12;
      const startX = isJumpUp ? cx : topPerchX;
      const startY = isJumpUp ? baseY : topPerchY;
      const endX = isJumpUp ? midPerchX : cx;
      const endY = isJumpUp ? midPerchY : baseY;
      const arcHeight = isJumpUp ? 11 : 10;

      const jx = Math.round(startX + (endX - startX) * t);
      const jy = Math.round(startY + (endY - startY) * t - Math.sin(t * Math.PI) * arcHeight);

      // Floor shadow tracking horizontally during jump
      const shadowY = Math.round(baseY - 2 - (isJumpUp ? t : 1 - t) * 8);
      px(ctx, jx - 4, shadowY, 8, 2, 'rgba(46, 18, 8, 0.18)');

      // Trailing tail
      px(ctx, jx + (isJumpUp ? -6 : 4), jy - 3, 4, 3, outline);
      px(ctx, jx + (isJumpUp ? -5 : 5), jy - 2, 2, 1, fur);

      // Stretched mid-air body
      px(ctx, jx - 5, jy - 8, 10, 6, outline);
      px(ctx, jx - 4, jy - 7, 8, 4, fur);
      px(ctx, jx - 3, jy - 7, 6, 1, furLight);
      px(ctx, jx - 2, jy - 5, 4, 2, cream);
      // Outstretched leaping paws
      px(ctx, jx - 6, jy - 4, 3, 2, cream);
      px(ctx, jx + 3, jy - 3, 3, 2, cream);

      // Perked alert head
      const hx = jx + (isJumpUp ? 1 : -1);
      const hy = jy - 13;
      px(ctx, hx - 4, hy - 2, 3, 3, outline);
      px(ctx, hx + 1, hy - 2, 3, 3, outline);
      px(ctx, hx - 3, hy - 1, 2, 2, fur);
      px(ctx, hx + 1, hy - 1, 2, 2, fur);
      px(ctx, hx - 4, hy, 8, 6, outline);
      px(ctx, hx - 3, hy, 6, 5, fur);
      px(ctx, hx - 2, hy + 3, 5, 2, cream);
      px(ctx, hx - 2, hy + 2, 1, 1, '#58A852');
      px(ctx, hx + 1, hy + 2, 1, 1, '#58A852');
      promptAnchorX = jx;
      promptAnchorY = hy - 4;
    } else if (poseProgress < 0.36) {
      // Phase 2: Clinging & scrambling up the tall sisal post!
      const t = (poseProgress - 0.22) / 0.14;
      const climbX = treeCx - 6;
      const climbY = Math.round(midPerchY + (topPerchY - midPerchY) * t);
      const stepPhase = Math.sin(timeSec * 22) > 0 ? 1 : 0;

      // Vertical clinging body
      px(ctx, climbX - 4, climbY - 9, 8, 9, outline);
      px(ctx, climbX - 3, climbY - 8, 6, 7, fur);
      px(ctx, climbX - 3, climbY - 7, 2, 5, furLight);
      px(ctx, climbX, climbY - 6, 2, 1, stripe);
      // Alternating climbing paws gripping sisal rope
      px(ctx, climbX - 4, climbY - 9 - stepPhase, 2, 2, cream);
      px(ctx, climbX + 2, climbY - 8 + stepPhase, 2, 2, cream);
      px(ctx, climbX - 3, climbY - 2 + stepPhase, 2, 2, cream);
      px(ctx, climbX + 1, climbY - 1 - stepPhase, 2, 2, cream);
      // Tail curved out behind
      px(ctx, climbX - 6, climbY - 3, 3, 2, outline);
      px(ctx, climbX - 5, climbY - 2, 2, 1, fur);

      // Head looking eagerly upward
      const hy = climbY - 14;
      px(ctx, climbX - 4, hy - 2, 3, 3, outline);
      px(ctx, climbX + 1, hy - 2, 3, 3, outline);
      px(ctx, climbX - 3, hy - 1, 2, 2, fur);
      px(ctx, climbX + 1, hy - 1, 2, 2, fur);
      px(ctx, climbX - 4, hy, 8, 6, outline);
      px(ctx, climbX - 3, hy, 6, 5, fur);
      px(ctx, climbX - 2, hy + 2, 1, 1, '#58A852');
      px(ctx, climbX + 1, hy + 2, 1, 1, '#58A852');
      promptAnchorX = climbX;
      promptAnchorY = hy - 4;
    } else {
      // Phase 3 (0.36..0.88): Perched proudly on top cushion, swatting at the dangling pom-pom!
      const px0 = topPerchX;
      const py0 = topPerchY;
      const swatCycle = (timeSec * 2.2) % 1;
      const isSwatting = poseProgress < 0.82 && swatCycle < 0.42;
      const tailWag = Math.round(Math.sin(timeSec * 5.2) * 1.1);

      // Happy waving tail hanging off left edge of top perch
      px(ctx, px0 - 6, py0 - 4, 4, 3, outline);
      px(ctx, px0 - 7 + tailWag, py0 - 8, 3, 5, outline);
      px(ctx, px0 - 5, py0 - 3, 2, 1, furDark);
      px(ctx, px0 - 6 + tailWag, py0 - 7, 1, 4, fur);
      px(ctx, px0 - 6 + tailWag, py0 - 8, 1, 1, cream);

      // Sitting body on top cushion facing slightly right toward pom-pom
      px(ctx, px0 - 4, py0 - 8, 8, 8, outline);
      px(ctx, px0 - 3, py0 - 7, 6, 6, fur);
      px(ctx, px0 - 3, py0 - 7, 2, 4, furLight);
      px(ctx, px0 - 1, py0 - 7, 3, 4, cream);
      px(ctx, px0 - 2, py0 - 8, 5, 1, collar);
      px(ctx, px0 + 1, py0 - 8, 1, 2, bell);

      // Left paw planted; right paw raised to swat the pom-pom!
      px(ctx, px0 - 3, py0 - 2, 2, 2, cream);
      if (isSwatting) {
        const reach = swatCycle < 0.2 ? 2 : 1;
        px(ctx, px0 + 3, py0 - 8 - reach, 4, 3, outline);
        px(ctx, px0 + 3, py0 - 7 - reach, 3, 1, cream);
        px(ctx, px0 + 5, py0 - 7 - reach, 1, 1, pink);
      } else {
        px(ctx, px0 + 1, py0 - 2, 2, 2, cream);
      }

      // Perky head watching the swinging pom-pom (or looking down near end)
      const hx = px0;
      const hy = py0 - 14;
      px(ctx, hx - 4, hy - 3 + earTwitch, 3, 4, outline);
      px(ctx, hx + 1, hy - 3, 3, 4, outline);
      px(ctx, hx - 3, hy - 2 + earTwitch, 2, 3, fur);
      px(ctx, hx + 1, hy - 2, 2, 3, fur);
      px(ctx, hx - 3, hy - 1 + earTwitch, 1, 2, pink);
      px(ctx, hx + 2, hy - 1, 1, 2, pink);

      px(ctx, hx - 4, hy, 9, 6, outline);
      px(ctx, hx - 3, hy, 7, 5, fur);
      px(ctx, hx - 2, hy, 5, 1, furLight);
      px(ctx, hx - 1, hy, 2, 1, stripe);
      px(ctx, hx - 2, hy + 3, 5, 2, cream);
      px(ctx, hx + 2, hy + 3, 1, 1, pink);
      if (happy) {
        px(ctx, hx - 2, hy + 2, 2, 1, outline);
        px(ctx, hx + 1, hy + 2, 2, 1, outline);
      } else {
        px(ctx, hx - 1, hy + 2, 2, 2, outline);
        px(ctx, hx - 1, hy + 2, 1, 1, '#58A852');
        px(ctx, hx + 2, hy + 2, 2, 2, outline);
        px(ctx, hx + 2, hy + 2, 1, 1, '#58A852');
      }
      promptAnchorX = px0;
      promptAnchorY = hy - 3;
    }
  } else if (pose === 'stretching') {
    // Classic feline front-bow stretch: extended cream forepaws, dipped chest, arched high rump & tail
    const stretchAmt =
      poseProgress < 0.22
        ? poseProgress / 0.22
        : poseProgress < 0.78
        ? 1
        : Math.max(0, (1 - poseProgress) / 0.22);
    const dip = Math.round(stretchAmt * 3);
    const ext = Math.round(stretchAmt * 4);
    const rumpLift = Math.round(stretchAmt * 2);
    const quiver = stretchAmt > 0.85 && Math.sin(timeSec * 22) > 0.6 ? 1 : 0;

    // Ground shadow
    px(ctx, cx - 8 - ext, baseY - 2, 17 + ext, 3, 'rgba(46, 18, 8, 0.25)');

    // High raised curling tail at hindquarters
    const tailSway = Math.round(Math.sin(timeSec * 5.2) * 0.8);
    const tx = cx + 6 + tailSway;
    const ty = baseY - 12 - rumpLift;
    px(ctx, tx - 1, ty - 5, 3, 6, outline);
    px(ctx, tx, ty - 6, 3, 3, outline);
    px(ctx, tx, ty - 4, 1, 5, fur);
    px(ctx, tx + 1, ty - 5, 1, 2, furLight);
    px(ctx, tx + 1, ty - 6, 1, 1, cream);

    // Hindquarters & back legs planted neatly on the floor
    px(ctx, cx + 1, baseY - 10 - rumpLift, 6, 9 + rumpLift, outline);
    px(ctx, cx + 2, baseY - 9 - rumpLift, 4, 8 + rumpLift, fur);
    px(ctx, cx + 2, baseY - 9 - rumpLift, 3, 2, furLight);
    px(ctx, cx + 4, baseY - 7 - rumpLift, 2, 2, stripe);
    px(ctx, cx + 2, baseY - 2, 2, 1, cream);
    px(ctx, cx + 4, baseY - 2, 2, 1, cream);

    // Sloping mid-back connecting lifted rump to lowered shoulders
    const midY = baseY - 8 + Math.round(dip * 0.45) - Math.round(rumpLift * 0.4);
    px(ctx, cx - 3, midY, 6, 6, outline);
    px(ctx, cx - 2, midY + 1, 5, 4, fur);
    px(ctx, cx - 2, midY + 1, 4, 1, furLight);
    px(ctx, cx, midY + 2, 1, 2, stripe);

    // Extended creamy forelegs reaching forward along the floor
    const pawLeft = cx - 7 - ext;
    px(ctx, pawLeft, baseY - 3, 6 + ext, 3, outline);
    px(ctx, pawLeft + 1, baseY - 2, 5 + ext, 1, cream);
    px(ctx, pawLeft + 1, baseY - 2, 1, 1, '#FFEAD0');

    // Lowered chest & crimson collar
    const headY = baseY - 12 + dip + quiver;
    px(ctx, cx - 5, headY + 4, 6, 4, outline);
    px(ctx, cx - 4, headY + 4, 4, 3, cream);
    px(ctx, cx - 4, headY + 4, 4, 1, collar);
    px(ctx, cx - 2, headY + 5, 1, 1, bell);

    // Lowered head with blissful squinted eyes & perked ears
    const hx = cx - 3 - Math.round(ext * 0.25);
    px(ctx, hx - 4, headY - 3, 3, 3, outline);
    px(ctx, hx + 1, headY - 3, 3, 3, outline);
    px(ctx, hx - 3, headY - 2, 2, 2, fur);
    px(ctx, hx + 1, headY - 2, 2, 2, fur);
    px(ctx, hx - 3, headY - 1, 1, 1, pink);
    px(ctx, hx + 2, headY - 1, 1, 1, pink);

    px(ctx, hx - 4, headY, 8, 6, outline);
    px(ctx, hx - 3, headY, 6, 5, fur);
    px(ctx, hx - 3, headY, 5, 1, furLight);
    px(ctx, hx - 1, headY + 1, 2, 1, stripe);
    px(ctx, hx - 3, headY + 3, 6, 2, cream);
    px(ctx, hx, headY + 3, 1, 1, pink);
    // Happy stretch squint eyes ^ ^
    px(ctx, hx - 2, headY + 2, 2, 1, outline);
    px(ctx, hx + 1, headY + 2, 2, 1, outline);
    promptAnchorY = Math.min(headY - 4, ty - 7);
  } else if (pose === 'loafing') {
    // Cozy tucked bread-loaf napping pose with gentle rhythmic breathing
    const breath = Math.sin(timeSec * 2.1) > 0.35 ? 1 : 0;
    px(ctx, cx - 8, baseY - 2, 16, 3, 'rgba(46, 18, 8, 0.26)');

    // Wrapped tail tucked snugly on right hip
    px(ctx, cx + 4, baseY - 5, 5, 4, outline);
    px(ctx, cx + 5, baseY - 4, 3, 2, furDark);
    px(ctx, cx + 6, baseY - 3, 2, 1, cream);

    // Plump oval loaf body
    px(ctx, cx - 7, baseY - 8 - breath, 14, 7 + breath, outline);
    px(ctx, cx - 6, baseY - 9 - breath, 12, 7 + breath, outline);
    px(ctx, cx - 6, baseY - 8 - breath, 12, 6 + breath, fur);
    px(ctx, cx - 4, baseY - 8 - breath, 8, 2, furLight);
    px(ctx, cx, baseY - 7 - breath, 2, 3, stripe);
    px(ctx, cx + 3, baseY - 7 - breath, 2, 2, stripe);
    // Tucked cream chest under chin
    px(ctx, cx - 6, baseY - 4, 5, 2, cream);
    px(ctx, cx - 5, baseY - 3, 4, 1, creamShade);

    // Sleepy head nestled forward-left
    const hx = cx - 3;
    const hy = baseY - 12 - breath;
    px(ctx, hx - 4, hy - 2 + earTwitch, 3, 3, outline);
    px(ctx, hx + 1, hy - 2, 3, 3, outline);
    px(ctx, hx - 3, hy - 1 + earTwitch, 2, 2, fur);
    px(ctx, hx + 1, hy - 1, 2, 2, fur);
    px(ctx, hx - 3, hy + earTwitch, 1, 1, pink);
    px(ctx, hx + 2, hy, 1, 1, pink);

    px(ctx, hx - 4, hy + 1, 9, 6, outline);
    px(ctx, hx - 3, hy + 1, 7, 5, fur);
    px(ctx, hx - 2, hy + 1, 5, 1, furLight);
    px(ctx, hx - 3, hy + 4, 6, 2, cream);
    px(ctx, hx, hy + 4, 1, 1, pink);
    // Collar bell peeking at chest
    px(ctx, hx - 1, hy + 6, 3, 1, collar);
    px(ctx, hx, hy + 6, 1, 1, bell);

    // Peaceful sleeping crescent eyes (or happy squint when petted)
    px(ctx, hx - 2, hy + 3, 2, 1, outline);
    px(ctx, hx + 1, hy + 3, 2, 1, outline);
    promptAnchorY = hy - 3;
  } else {
    // Upright 'sitting' or 'grooming' pose
    const isGrooming = pose === 'grooming';
    const tailWag = Math.round(Math.sin(timeSec * (happy ? 5.2 : 2.6)) * 1.1);

    // Ground shadow
    px(ctx, cx - 6, baseY - 2, 12, 3, 'rgba(46, 18, 8, 0.25)');

    // Curving striped tail on right side
    px(ctx, cx + 4, baseY - 4, 4, 3, outline);
    px(ctx, cx + 6 + tailWag, baseY - 8, 3, 5, outline);
    px(ctx, cx + 5, baseY - 3, 2, 1, furDark);
    px(ctx, cx + 7 + tailWag, baseY - 7, 1, 4, fur);
    px(ctx, cx + 7 + tailWag, baseY - 8, 1, 2, cream);

    // Plump sitting torso
    px(ctx, cx - 4, baseY - 9, 8, 8, outline);
    px(ctx, cx - 5, baseY - 7, 10, 6, outline);
    px(ctx, cx - 4, baseY - 8, 8, 6, fur);
    px(ctx, cx - 3, baseY - 9, 6, 7, fur);
    px(ctx, cx - 4, baseY - 8, 2, 4, furLight);
    px(ctx, cx + 2, baseY - 7, 2, 4, furDark);
    px(ctx, cx + 3, baseY - 6, 1, 2, stripe);

    // Cream chest bib & belly
    px(ctx, cx - 2, baseY - 8, 4, 5, cream);
    px(ctx, cx - 2, baseY - 4, 4, 1, creamShade);

    // Front paws
    if (isGrooming) {
      const lickLift = Math.sin(timeSec * 7.5) > 0 ? 1 : 0;
      // Right paw planted neatly
      px(ctx, cx + 1, baseY - 3, 2, 2, cream);
      px(ctx, cx + 1, baseY - 2, 2, 1, creamShade);
      // Left paw lifted toward muzzle to groom whiskers
      px(ctx, cx - 5, baseY - 12 - lickLift, 3, 3, outline);
      px(ctx, cx - 4, baseY - 11 - lickLift, 2, 2, cream);
      px(ctx, cx - 4, baseY - 11 - lickLift, 1, 1, pink);
    } else {
      px(ctx, cx - 3, baseY - 3, 2, 2, cream);
      px(ctx, cx - 3, baseY - 2, 2, 1, creamShade);
      px(ctx, cx + 1, baseY - 3, 2, 2, cream);
      px(ctx, cx + 1, baseY - 2, 2, 1, creamShade);
    }

    // Crimson collar & golden bell
    px(ctx, cx - 3, baseY - 9, 6, 1, collar);
    px(ctx, cx, baseY - 9, 1, 2, bell);

    // Head (slightly tilted when grooming)
    const hx = cx + (isGrooming ? 1 : 0);
    const hy = baseY - 16;

    // Ears
    px(ctx, hx - 5, hy - 3 + earTwitch, 3, 4, outline);
    px(ctx, hx + 2, hy - 3, 3, 4, outline);
    px(ctx, hx - 4, hy - 2 + earTwitch, 2, 3, fur);
    px(ctx, hx + 2, hy - 2, 2, 3, fur);
    px(ctx, hx - 4, hy - 1 + earTwitch, 1, 2, pink);
    px(ctx, hx + 3, hy - 1, 1, 2, pink);

    // Head outline & ginger fill
    px(ctx, hx - 5, hy, 10, 6, outline);
    px(ctx, hx - 4, hy - 1, 8, 8, outline);
    px(ctx, hx - 4, hy, 8, 6, fur);
    px(ctx, hx - 3, hy, 6, 1, furLight);
    // Forehead tabby mark
    px(ctx, hx - 1, hy, 2, 1, stripe);
    px(ctx, hx, hy + 1, 1, 1, stripe);
    // Cream cheeks & muzzle
    px(ctx, hx - 3, hy + 4, 6, 2, cream);
    px(ctx, hx + lookDx, hy + 4, 1, 1, pink);

    // Eyes
    if (happy || isGrooming || blink) {
      px(ctx, hx - 3, hy + 2, 2, 1, outline);
      px(ctx, hx + 1, hy + 2, 2, 1, outline);
    } else {
      px(ctx, hx - 3 + lookDx, hy + 2, 2, 2, outline);
      px(ctx, hx - 3 + lookDx, hy + 2, 1, 1, '#58A852');
      px(ctx, hx - 2 + lookDx, hy + 2, 1, 1, '#FFFDF0');
      px(ctx, hx + 1 + lookDx, hy + 2, 2, 2, outline);
      px(ctx, hx + 1 + lookDx, hy + 2, 1, 1, '#58A852');
      px(ctx, hx + 2 + lookDx, hy + 2, 1, 1, '#FFFDF0');
    }
    promptAnchorY = hy - 4;
  }

  if (nearCat) {
    drawPromptBubble(ctx, promptAnchorX, Math.max(2, promptAnchorY - 6), timeSec);
  }
}

export function renderTeaCabin2FScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  cabin: CabinState,
  particles: Particle[],
  timeSec: number,
  nearStairs = false,
  nearReadingNook = false,
  nearClothesRack = false,
  nearWardrobe = false,
  nearMirror = false,
  nearCurtain = false,
  dressingCurtainProgress = 0,
  mirrorGlintTimer = 0,
  nearFloorLamp = false,
  nearNightstand = false,
  nearBed = false,
  catPose: CatPose = 'sitting',
  catPoseProgress = 0,
  nearCat = false,
  nearCatTree = false,
  pomPomBoostTimer = 0,
  isSleepingInBed = false,
  windowCurtainProgress = 0,
  nearWindowCurtain = false,
  nearNotebook = false,
  isSickInBed = false
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawFloorAndWalls(ctx);

  // Subtle 2F loft timber wall beams flanking the centered attic casement window
  for (const bx of [93, 156]) {
    px(ctx, bx, 4, 6, 32, '#4A2411');
    px(ctx, bx + 1, 5, 4, 30, '#8B4921');
    px(ctx, bx + 1, 5, 2, 29, '#B6703B');
  }

  // Centered 2F double-casement window + pleated linen window curtains
  drawWindowFloorLight(ctx, cabin, 128, windowCurtainProgress, timeSec);
  drawDoubleCasementWindow(ctx, cabin, timeSec, false, 128);
  drawStardew2FWindowCurtains(ctx, cabin, timeSec, windowCurtainProgress, nearWindowCurtain, 128);

  // Flat woven reading mat, plump cushion, stacked books & open journal in top-left corner
  drawStardewReadingNookMat(ctx);
  drawStardewOpenNotebook(ctx);

  // Flat woven bedside rug & warm floor-lamp glow in top-right corner
  drawStardewBedRug(ctx);
  drawStardewBedLampGlow(ctx, cabin, timeSec);

  // Flat woven dressing area rug & indoor slippers in bottom-right corner
  drawStardewDressingRug(ctx);

  const breezeActive = cabin.windowOpen || cabin.weather === 'breezy';
  const catHappy = timeSec < cabin.catHappyUntil;
  const catPlayingOnTree =
    catPose === 'climbing' && catPoseProgress >= 0.36 && catPoseProgress <= 0.82;
  const catSortY =
    catPose === 'climbing' && catPoseProgress > 0.06 && catPoseProgress < 0.94
      ? TEA_CABIN_2F_CAT_TREE.sortY + 0.04
      : TEA_CABIN_2F_CAT.sortY;

  const depthItems: Array<{ y: number; draw: () => void }> = [
    {
      y: TEA_CABIN_2F_READING_NOOK.sortY,
      draw: () => drawStardewReadingBookshelf(ctx, timeSec, nearReadingNook),
    },
    {
      y: TEA_CABIN_2F_CAT_TREE.sortY,
      draw: () =>
        drawStardewCatTree(ctx, timeSec, catPlayingOnTree, pomPomBoostTimer, nearCatTree),
    },
    {
      y: catSortY,
      draw: () =>
        drawStardewReadingCat(
          ctx,
          timeSec,
          catPose,
          catPoseProgress,
          catHappy,
          nearCat,
          player.x
        ),
    },
    {
      y: TEA_CABIN_2F_FLOOR_LAMP.sortY,
      draw: () => drawStardewFloorLamp(ctx, cabin, timeSec, nearFloorLamp),
    },
    {
      y: TEA_CABIN_2F_NIGHTSTAND.sortY,
      draw: () => drawStardewNightstand(ctx, timeSec, nearNightstand),
    },
    {
      y: TEA_CABIN_2F_BED.sortY,
      draw: () =>
        drawStardewBedroomBed(
          ctx,
          timeSec,
          nearBed,
          isSleepingInBed,
          player.outfitId ?? 'teal',
          isSickInBed
        ),
    },
    {
      y: TEA_CABIN_2F_WARDROBE.sortY,
      draw: () => drawStardewWardrobe(ctx, timeSec, player.outfitId ?? 'teal', nearWardrobe),
    },
    {
      y: TEA_CABIN_2F_CLOTHES_RACK.sortY,
      draw: () => drawStardewClothesRack(ctx, timeSec, !player.hatOn, nearClothesRack),
    },
    {
      y: TEA_CABIN_2F_CURTAIN.interiorSortY,
      draw: () => drawStardewCurtainBoothInterior(ctx, timeSec),
    },
    {
      y: TEA_CABIN_2F_MIRROR.sortY,
      draw: () =>
        drawStardewChevalMirror(ctx, timeSec, player, nearMirror, mirrorGlintTimer),
    },
    {
      y: TEA_CABIN_2F_CURTAIN.sortY,
      draw: () =>
        drawStardewCurtainBoothFront(
          ctx,
          timeSec,
          dressingCurtainProgress,
          nearCurtain,
          breezeActive
        ),
    },
    {
      y: 7.15,
      draw: () => drawStardewDownstairsStairwell(ctx, timeSec, nearStairs),
    },
    ...(!isSleepingInBed
      ? [
          {
            y: player.y,
            draw: () => drawPlayer(ctx, player, timeSec, 0),
          },
        ]
      : []),
  ];
  depthItems.sort((a, b) => a.y - b.y);
  for (const item of depthItems) {
    item.draw();
  }

  if (nearNotebook) {
    drawPromptBubble(ctx, TEA_CABIN_2F_NOTEBOOK.cx, TEA_CABIN_2F_NOTEBOOK.baseY - 14, timeSec);
  }

  drawParticles(ctx, particles);
  drawCabinAmbientLight(ctx, cabin, timeSec, {
    windowCx: 128,
    curtainProgress: windowCurtainProgress,
  });

  if (cabin.sleepFade > 0.01) {
    ctx.fillStyle = `rgba(12, 8, 18, ${Math.min(0.85, cabin.sleepFade).toFixed(3)})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
}
