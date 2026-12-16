import {
  HIRES_HEIGHT,
  HIRES_PIXEL_SCALE,
  HIRES_WIDTH,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
} from './cabinData';
import {
  DEEP_FOREST_INTERACTABLES,
  DeepForestInteractId,
  DOCK_INTERACTABLES,
  DockInteractId,
  LAKE_ISLAND_INTERACTABLES,
  LakeIslandInteractId,
} from './dockData';
import {
  drawHiResCattailReed,
  drawHiResCloverCluster,
  drawHiResFernCluster,
  drawHiResGrassTuft,
  drawHiResMountainBoulder,
  drawHiResPineTree,
  drawHiResRedMapleTree,
  drawHiResRiverPebble,
  drawHiResShrubCluster,
  drawHiResStoneLantern,
  drawHiResWildflower,
  FlowerVariant,
  hBlob,
  HI_H,
  HI_W,
  hpx,
  hRect,
  resolveEnvWithProgress,
  withLogicalScale,
} from './mountainRenderer';
import {
  drawCourtyardWeatherAndTime,
  drawOutdoorRainPuddles,
  drawOutdoorSkyBirds,
  drawOutdoorSkyBirdShadows,
  drawPixelDairyCow,
  drawStreetLaneExitMarker,
  fillPixelBlob,
} from './nextAreaRenderer';
import {
  drawOutlinedRect,
  drawParticles,
  drawPlayer,
  drawPromptBubble,
  mixPhaseRgb,
  px,
  rgbStr,
} from './pixelRenderer';
import { drawCachedLayer, drawRadialGlowSprite } from './renderCache';
import {
  CabinState,
  DockBoatRepairPhase,
  EscortCowState,
  Particle,
  PlayerState,
  SuanniaoPetState,
} from './types';

// ---------------------------------------------------------------------------
// 1. Pixel-Art Pet "蒜鸟" (Suanniao) — Grounded in 宠物蒜鸟.png
// ---------------------------------------------------------------------------

export function drawSuanniaoPet(
  ctx: CanvasRenderingContext2D,
  xTile: number,
  yTile: number,
  timeSec: number,
  isMoving: boolean,
  happyUntil: number,
  dir: 'down' | 'up' | 'left' | 'right' = 'down'
) {
  const cx = Math.round(xTile * TILE_SIZE);
  const cy = Math.round(yTile * TILE_SIZE);
  const hop = isMoving
    ? Math.round(Math.abs(Math.sin(timeSec * 12)) * 2)
    : Math.round(Math.sin(timeSec * 2.8) * 0.5);
  const by = cy - hop;

  // Ground shadow
  fillPixelBlob(ctx, cx, cy, 6, 2, 'rgba(28, 16, 12, 0.28)');

  const OUTLINE = '#4A251D';
  const CLOVE_BASE = '#F4978E';
  const CLOVE_HI = '#F8AD9D';
  const CLOVE_SHADE = '#D97268';
  const HEAD_CREAM = '#FFF7E0';
  const HEAD_SHADE = '#F2DEC0';
  const SPROUT_DARK = '#4E8C33';
  const SPROUT_MID = '#75B84B';
  const SPROUT_HI = '#A8DB72';

  // Tiny orange feet
  const footL = isMoving && Math.floor(timeSec * 10) % 2 === 0 ? -1 : 0;
  const footR = isMoving && Math.floor(timeSec * 10) % 2 === 1 ? -1 : 0;
  px(ctx, cx - 3, cy - 2 + footL, 2, 2, '#E0821D');
  px(ctx, cx + 1, cy - 2 + footR, 2, 2, '#E0821D');

  // Rosy-pink scalloped garlic-clove body/wings
  fillPixelBlob(ctx, cx, by - 5, 7, 4, OUTLINE);
  fillPixelBlob(ctx, cx, by - 5, 6, 3, CLOVE_BASE);
  px(ctx, cx - 7, by - 6, 2, 4, OUTLINE);
  px(ctx, cx + 5, by - 6, 2, 4, OUTLINE);
  px(ctx, cx - 6, by - 6, 2, 3, CLOVE_HI);
  px(ctx, cx + 4, by - 6, 2, 3, CLOVE_HI);
  px(ctx, cx - 3, by - 4, 1, 2, CLOVE_SHADE);
  px(ctx, cx + 2, by - 4, 1, 2, CLOVE_SHADE);
  px(ctx, cx - 1, by - 3, 2, 1, CLOVE_HI);

  // Fluffy cream-white head
  fillPixelBlob(ctx, cx, by - 9, 5, 4, OUTLINE);
  fillPixelBlob(ctx, cx, by - 9, 4, 3, HEAD_CREAM);
  px(ctx, cx - 3, by - 7, 6, 1, HEAD_SHADE);

  // Top 3-leaf green garlic sprout
  px(ctx, cx - 1, by - 14, 2, 3, SPROUT_DARK);
  px(ctx, cx - 3, by - 13, 2, 2, SPROUT_MID);
  px(ctx, cx + 1, by - 13, 2, 2, SPROUT_MID);
  px(ctx, cx - 1, by - 14, 1, 2, SPROUT_HI);
  px(ctx, cx + 1, by - 13, 1, 1, SPROUT_HI);

  // Face details (hidden if facing up)
  if (dir !== 'up') {
    const faceShift = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    px(ctx, cx - 2 + faceShift, by - 9, 1, 1, '#2E160E');
    px(ctx, cx + 1 + faceShift, by - 9, 1, 1, '#2E160E');
    px(ctx, cx - 1 + faceShift, by - 8, 2, 1, '#F5A623');
    px(ctx, cx + faceShift, by - 8, 1, 1, '#FFD15C');
  }

  // Happy heart particles when recently petted
  if (happyUntil > Date.now()) {
    const floatY = Math.round(((Date.now() % 900) / 900) * 6);
    const hx = cx + 5;
    const hy = by - 15 - floatY;
    px(ctx, hx - 1, hy, 1, 1, '#FF5A7A');
    px(ctx, hx + 1, hy, 1, 1, '#FF5A7A');
    px(ctx, hx - 1, hy + 1, 3, 1, '#FF5A7A');
    px(ctx, hx, hy + 2, 1, 1, '#FF5A7A');
  }
}

export function drawSuanniaoInScene(
  ctx: CanvasRenderingContext2D,
  suanniao: SuanniaoPetState | undefined,
  scene: string,
  timeSec: number,
  isHires = false
) {
  if (!suanniao || !suanniao.adopted) return;
  const shouldDrawFollowing = suanniao.following;
  const shouldDrawHome = !suanniao.following && scene === 'tea_cabin_2f';
  if (!shouldDrawFollowing && !shouldDrawHome) return;

  const drawCall = () => {
    if (shouldDrawFollowing) {
      drawSuanniaoPet(
        ctx,
        suanniao.x,
        suanniao.y,
        timeSec,
        suanniao.isMoving,
        suanniao.happyUntil,
        suanniao.dir
      );
    } else {
      drawSuanniaoPet(ctx, 11.55, 4.35, timeSec, false, suanniao.happyUntil, 'down');
    }
  };

  if (isHires) {
    ctx.save();
    ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);
    drawCall();
    ctx.restore();
  } else {
    drawCall();
  }
}

export function drawEscortCowInScene(
  ctx: CanvasRenderingContext2D,
  escortCow: EscortCowState | undefined,
  timeSec: number,
  isHires = false
) {
  if (!escortCow) return;
  const drawCall = () => {
    drawPixelDairyCow(
      ctx,
      Math.round(escortCow.x * TILE_SIZE),
      Math.round(escortCow.y * TILE_SIZE),
      timeSec,
      escortCow.dir,
      true,
      escortCow.isMoving,
      escortCow.walkFrame
    );
  };
  if (isHires) {
    ctx.save();
    ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);
    drawCall();
    ctx.restore();
  } else {
    drawCall();
  }
}

// ---------------------------------------------------------------------------
// 2. NPC "教主" (Maritime Merchant from 海上之市)
// ---------------------------------------------------------------------------

function drawJiaozhuNpc(
  ctx: CanvasRenderingContext2D,
  xTile: number,
  yTile: number,
  timeSec: number
) {
  const cx = Math.round(xTile * TILE_SIZE);
  const cy = Math.round(yTile * TILE_SIZE);
  const breath = Math.sin(timeSec * 2.2) > 0.35 ? 1 : 0;

  fillPixelBlob(ctx, cx, cy - 1, 6, 2, 'rgba(18, 22, 28, 0.34)');

  // Boots
  px(ctx, cx - 3, cy - 3, 2, 3, '#2B1B12');
  px(ctx, cx + 1, cy - 3, 2, 3, '#2B1B12');

  // Rich maritime-teal silk merchant robe with gold sash & brocade trim
  drawOutlinedRect(ctx, cx - 5, cy - 14 - breath, 10, 11, '#1E5B6B', '#112933');
  px(ctx, cx - 4, cy - 13 - breath, 8, 2, '#2B7D91');
  px(ctx, cx - 4, cy - 9 - breath, 8, 2, '#D9A74A');
  px(ctx, cx - 1, cy - 9 - breath, 2, 4, '#F5CE6B');
  px(ctx, cx - 7, cy - 13 - breath, 2, 6, '#184A57');
  px(ctx, cx + 5, cy - 13 - breath, 2, 6, '#184A57');
  px(ctx, cx - 7, cy - 8 - breath, 2, 2, '#F2C7A5');
  px(ctx, cx + 5, cy - 8 - breath, 2, 2, '#F2C7A5');

  // Head, warm smile & maritime merchant cap
  drawOutlinedRect(ctx, cx - 4, cy - 22 - breath, 8, 8, '#F6CEAE', '#2E1A12');
  px(ctx, cx - 2, cy - 19 - breath, 1, 2, '#241610');
  px(ctx, cx + 1, cy - 19 - breath, 1, 2, '#241610');
  px(ctx, cx - 1, cy - 17 - breath, 2, 1, '#C97B63');
  px(ctx, cx - 5, cy - 24 - breath, 10, 3, '#173647');
  px(ctx, cx - 4, cy - 26 - breath, 8, 2, '#235169');
  px(ctx, cx - 1, cy - 24 - breath, 2, 1, '#F2C94C');
}

// ---------------------------------------------------------------------------
// 3. Dock Scene (船坞 — 512x384 HIRES Stardew Pixel Art)
// ---------------------------------------------------------------------------

function drawDockWaterAndShore(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);

  const waterDeep = rgbStr(
    mixPhaseRgb(light.weights, [30, 88, 128], [34, 98, 142], [44, 72, 114], [18, 38, 70])
  );
  const waterMid = rgbStr(
    mixPhaseRgb(light.weights, [52, 128, 172], [58, 138, 184], [82, 104, 142], [28, 58, 98])
  );
  const waterShallow = rgbStr(
    mixPhaseRgb(light.weights, [88, 168, 206], [94, 178, 218], [118, 134, 166], [44, 82, 126])
  );
  const foamCol = rgbStr(
    mixPhaseRgb(light.weights, [208, 240, 250], [224, 248, 255], [246, 208, 174], [126, 164, 214])
  );

  // 1. Harbor bay water layers
  hpx(ctx, 0, 0, HI_W, HI_H, waterDeep);
  hpx(ctx, 210, 86, 302, 298, waterMid);
  hpx(ctx, 218, 96, 86, 254, waterShallow);
  hpx(ctx, 0, 338, 226, 46, waterShallow);

  // Subtle animated wave crests & sunlit glints
  const shift = Math.floor(timeSec * 12) % 32;
  for (let wy = 110; wy < 368; wy += 24) {
    for (let wx = 232 + ((wy * 5) % 28); wx < 500; wx += 48) {
      const rx = wx + (shift % 12);
      if (rx < 504) {
        hpx(ctx, rx, wy, 10, 2, foamCol);
        hpx(ctx, rx + 3, wy - 1, 4, 1, '#FFFFFF');
      }
    }
  }
  // Distant harbor horizon mist band at far east
  hpx(ctx, 488, 92, 24, 292, 'rgba(220, 242, 252, 0.14)');

  // 2 & 3 & 4. Cached static west meadow shore, sandy beach, cobblestone road & granite seawall
  drawCachedLayer(
    ctx,
    'dock_shore_static',
    HI_W,
    HI_H,
    'v1',
    (offCtx) => {
      hpx(offCtx, 0, 0, 224, 336, '#4D7C39');
      for (const p of [
        { x: 46, y: 120, rx: 38, ry: 20 },
        { x: 162, y: 130, rx: 34, ry: 18 },
        { x: 54, y: 274, rx: 40, ry: 22 },
      ]) {
        hBlob(offCtx, p.x, p.y, p.rx, p.ry, '#5F9345');
        hBlob(offCtx, p.x - 2, p.y - 2, p.rx * 0.55, p.ry * 0.5, '#72AA53');
      }

      hpx(offCtx, 0, 304, 224, 42, '#D9BC8A');
      hpx(offCtx, 0, 326, 226, 20, '#C7A776');
      hpx(offCtx, 0, 338, 228, 8, '#A98A5D');
      hpx(offCtx, 204, 96, 22, 248, '#D9BC8A');
      hpx(offCtx, 214, 96, 12, 248, '#C7A776');
      hpx(offCtx, 222, 96, 6, 248, '#A98A5D');

      for (let sx = 8; sx < 208; sx += 24) {
        hBlob(offCtx, sx, 304 + (sx % 7), 14, 5, '#D9BC8A');
        hBlob(offCtx, sx + 10, 298, 10, 4, '#5A8D41');
      }
      for (let sy = 104; sy < 306; sy += 22) {
        hBlob(offCtx, 204 + (sy % 5), sy, 6, 12, '#D9BC8A');
      }

      for (const [pxX, pxY, pal] of [
        [32, 324, 0],
        [76, 332, 3],
        [168, 322, 2],
        [194, 316, 1],
        [212, 274, 3],
        [214, 152, 0],
      ] as const) {
        drawHiResRiverPebble(offCtx, pxX, pxY, 3, 2, pal, true);
      }
      hpx(offCtx, 56, 330, 5, 4, '#F5C4CE');
      hpx(offCtx, 57, 331, 3, 2, '#FFF2F5');
      hpx(offCtx, 184, 332, 4, 4, '#E86C4C');
      hpx(offCtx, 185, 331, 2, 6, '#E86C4C');
      hpx(offCtx, 183, 333, 6, 2, '#E86C4C');

      hpx(offCtx, 0, 140, 198, 146, '#503D2D');
      hpx(offCtx, 0, 146, 198, 134, '#7D5F43');
      hpx(offCtx, 0, 156, 198, 114, '#927254');
      hpx(offCtx, 0, 176, 192, 8, '#836447');
      hpx(offCtx, 0, 238, 192, 8, '#836447');
      for (let gx = 10; gx < 194; gx += 16) {
        hpx(offCtx, gx, 162 + ((gx * 7) % 92), 3, 2, '#6D523A');
        hpx(offCtx, gx + 7, 168 + ((gx * 11) % 86), 2, 1, '#B3916E');
      }

      const cobbleWidths = [24, 18, 28, 20, 22];
      for (let row = 0; row < 8; row++) {
        const sy = 152 + row * 16;
        const rowLimit = row >= 2 && row <= 5 ? 190 : 148;
        let sx = (row % 2) * 10;
        let idx = row * 3;
        while (sx < rowLimit) {
          const fw = cobbleWidths[idx % cobbleWidths.length];
          if (sx < 128 || (sx + row) % 2 === 0) {
            const sw = fw - 2;
            const fill =
              (idx + row) % 3 === 0 ? '#978E82' : (idx + row) % 3 === 1 ? '#877E72' : '#7D7469';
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
          sx += fw + (sx > 120 ? 8 : 2);
          idx++;
        }
      }
      drawHiResCloverCluster(offCtx, 94, 290);
      drawHiResCloverCluster(offCtx, 166, 138);

      // Stratified Northern Granite Seawall (y512: 0..96)
      hpx(offCtx, 0, 0, HI_W, 96, '#343740');
      hpx(offCtx, 0, 18, HI_W, 70, '#545864');
      for (let row = 0; row < 3; row++) {
        const ry = 42 + row * 16;
        const shift = (row % 2) * 18;
        for (let cx = -8 + shift; cx < HI_W; cx += 36) {
          const w = 32;
          hpx(offCtx, cx, ry, w, 14, (cx + row) % 3 === 0 ? '#727785' : '#646976');
          hpx(offCtx, cx + 2, ry, w - 6, 3, '#9BA0AF');
          hpx(offCtx, cx + 4, ry + 1, w - 12, 1, '#C2C7D4');
          hpx(offCtx, cx, ry + 11, w, 3, '#3E424C');
          if ((cx + row) % 4 === 0) {
            hpx(offCtx, cx + 8, ry + 9, 8, 3, '#4E7D3E');
          }
        }
      }
      for (const rx of [254, 344, 434]) {
        hpx(offCtx, rx, 76, 8, 8, '#2C303A');
        hpx(offCtx, rx + 2, 78, 4, 4, '#5A6170');
      }
      hpx(offCtx, 0, 0, HI_W, 38, '#2D582C');
      hpx(offCtx, 0, 6, HI_W, 26, '#467D3F');
      for (let vx = 10; vx < HI_W; vx += 28) {
        hBlob(offCtx, vx, 38, 12, 6, '#3D7137');
        if (vx % 56 === 10) {
          hpx(offCtx, vx + 2, 42, 4, 14, '#43793D');
          hpx(offCtx, vx + 3, 44, 2, 10, '#67A856');
        }
      }
    }
  );

  // Animated shoreline foam & swaying harbor flora
  const foamPulse = Math.round(Math.sin(timeSec * 2.4) * 2);
  hpx(ctx, 226 + foamPulse, 96, 3, 248, foamCol);
  hpx(ctx, 0, 344 + foamPulse, 226 + foamPulse, 3, foamCol);

  const flowerKinds: FlowerVariant[] = ['daisy', 'pink_campion', 'bluebell', 'buttercup'];
  for (const [fx, fy, idx] of [
    [28, 292, 0],
    [72, 290, 1],
    [164, 286, 2],
    [184, 136, 3],
    [36, 136, 0],
    [176, 108, 1],
  ] as const) {
    const sway = Math.sin(timeSec * 2.0 + fx * 0.05) > 0.5 ? 1 : 0;
    drawHiResWildflower(ctx, fx, fy, flowerKinds[idx % flowerKinds.length], sway);
  }
  for (const [gx, gy] of [
    [18, 284],
    [116, 288],
    [146, 134],
    [190, 260],
    [192, 160],
  ]) {
    const sway = Math.sin(timeSec * 1.9 + gx * 0.05) > 0.5 ? 1 : 0;
    drawHiResGrassTuft(ctx, gx, gy, sway, gx % 2 === 0);
  }
}

function drawDockWorkshopShed(ctx: CanvasRenderingContext2D, timeSec: number) {
  // Boatyard workshop shed (collider x: 1.4..5.0, y: 2.9..4.35 -> x512: 45..160, y512: 93..139)
  hpx(ctx, 42, 134, 122, 10, 'rgba(18, 14, 10, 0.34)');

  // Dressed stone plinth & vertical cedar planks
  hRect(ctx, 46, 128, 114, 12, '#6E6960', '#2E2B27');
  hRect(ctx, 46, 74, 114, 56, '#8B522B', '#381B0C');
  for (let vx = 52; vx < 156; vx += 10) {
    hpx(ctx, vx, 76, 2, 52, '#693B1D');
    hpx(ctx, vx + 2, 78, 1, 48, '#A6663B');
  }

  // Latticed glowing boatyard window (left side)
  hRect(ctx, 56, 88, 28, 22, '#5A2E14', '#2A1308');
  hpx(ctx, 60, 92, 20, 14, '#FFE599');
  hpx(ctx, 62, 94, 6, 4, '#FFF8DA');
  hpx(ctx, 69, 92, 2, 14, '#4E2610');
  hpx(ctx, 60, 98, 20, 2, '#4E2610');

  // Open timber boatyard doorway & hanging workbench awning (right side)
  hRect(ctx, 100, 84, 34, 46, '#482410', '#2A1308');
  hpx(ctx, 104, 88, 26, 40, '#2B180E');
  // Hanging hand saw & mallet inside doorway
  hpx(ctx, 110, 94, 4, 14, '#A8B8C8');
  hpx(ctx, 110, 92, 4, 3, '#9E5E33');
  hpx(ctx, 120, 96, 8, 4, '#7D4722');
  hpx(ctx, 123, 100, 2, 10, '#C78A52');

  // Hand-split shingled roof with moss patches
  for (let ry = 0; ry < 30; ry++) {
    const expand = Math.min(12, Math.floor(ry * 0.45));
    const rx = 46 - expand;
    const rw = 114 + expand * 2;
    hpx(ctx, rx, 46 + ry, rw, 1, '#2B140C');
    if (ry >= 3 && ry < 27) {
      const course = Math.floor((ry - 3) / 5);
      const isSeam = (ry - 3) % 5 === 4;
      hpx(ctx, rx + 3, 46 + ry, rw - 6, 1, isSeam ? '#45261D' : course % 2 === 0 ? '#794B3A' : '#6A3F31');
    }
  }
  hpx(ctx, 34, 74, 138, 5, '#A86E47');
  hpx(ctx, 34, 74, 138, 2, '#C8895B');
  hpx(ctx, 72, 56, 14, 4, '#4F7B3B');
  hpx(ctx, 76, 54, 6, 2, '#6EA854');

  // Hanging lantern beside boatyard door
  const flicker = Math.sin(timeSec * 5.2) > 0 ? '#FFE885' : '#FFC44D';
  hRect(ctx, 140, 90, 10, 12, flicker, '#262222');
  hpx(ctx, 144, 94, 2, 4, '#FFFFFF');

  // Tung oil barrels & coiled rope (collider x: 5.1..6.2, y: 3.15..4.1 -> x512: 163..198, y512: 101..131)
  for (const bx of [165, 182]) {
    hRect(ctx, bx, 104, 16, 24, '#7A4723', '#2E1509');
    hpx(ctx, bx + 3, 106, 4, 20, '#A46436');
    hpx(ctx, bx, 109, 16, 2, '#3A3E48');
    hpx(ctx, bx, 119, 16, 2, '#3A3E48');
    hpx(ctx, bx + 2, 104, 12, 2, '#C78A52');
  }
  // Brass tap on front barrel & stacked spare hull planks
  hpx(ctx, 171, 116, 4, 3, '#E5B95C');
  hRect(ctx, 164, 126, 32, 7, '#B57441', '#3B1E0D');
  hpx(ctx, 166, 128, 28, 2, '#DCA068');
  // Coiled hemp mooring rope
  hBlob(ctx, 150, 136, 9, 5, '#4A3118');
  hBlob(ctx, 150, 135, 7, 4, '#C7A066');
  hpx(ctx, 146, 134, 8, 2, '#E6C68D');
}

function drawDockPier(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  lanternLit: boolean,
  fishingSpotHighlighted: boolean,
  isFishing: boolean
) {
  // Main pier deck (x: 6.2..13.8, y: 5.55..7.55 -> x512: 198..442, y512: 178..242)
  // Supporting barnacle-dotted pilings in water
  for (const pxX of [218, 274, 330, 386, 430]) {
    // North pilings
    hRect(ctx, pxX, 170, 10, 12, '#4E2B14', '#281308');
    // South pilings
    hRect(ctx, pxX, 240, 10, 22, '#4E2B14', '#281308');
    hpx(ctx, pxX + 2, 240, 4, 20, '#7D4722');
    hpx(ctx, pxX + 2, 254, 6, 3, '#4E7D3B'); // water moss/barnacles
    hpx(ctx, pxX - 2, 260, 14, 2, 'rgba(208, 240, 250, 0.55)'); // waterline ripple
  }

  // Pier shadow on water
  hpx(ctx, 202, 240, 240, 10, 'rgba(14, 26, 38, 0.40)');

  // Hand-grained cedar pier planks with iron rivets
  hpx(ctx, 198, 178, 244, 64, '#3B1E0E');
  for (let dx = 200; dx < 440; dx += 10) {
    const isTip = dx >= 406;
    const baseCol =
      isTip && fishingSpotHighlighted ? '#C88952' : dx % 20 === 0 ? '#A46537' : '#965A2E';
    hpx(ctx, dx, 180, 8, 60, baseCol);
    hpx(ctx, dx, 180, 8, 3, '#D1935B');
    hpx(ctx, dx + 3, 192, 1, 34, '#75411E'); // woodgrain
    hpx(ctx, dx + 3, 185, 2, 2, '#4A4952'); // iron nails
    hpx(ctx, dx + 3, 233, 2, 2, '#4A4952');
  }

  // Pier perimeter timber curbing & safety railings (leaving berth gap x512: 244..286 & tip open)
  for (const [rx, rw] of [
    [206, 38],
    [288, 118],
  ]) {
    hpx(ctx, rx, 174, rw, 6, '#3B1E0D');
    hpx(ctx, rx + 2, 175, rw - 4, 3, '#B87744');
    for (let pxX = rx + 6; pxX < rx + rw - 6; pxX += 18) {
      hpx(ctx, pxX, 172, 6, 10, '#6E3C1D');
      hpx(ctx, pxX + 1, 172, 3, 4, '#CF8D56');
    }
  }
  hpx(ctx, 206, 236, 200, 6, '#3B1E0D');
  hpx(ctx, 208, 237, 196, 3, '#B87744');
  for (let pxX = 212; pxX < 402; pxX += 22) {
    hpx(ctx, pxX, 234, 6, 10, '#6E3C1D');
    hpx(ctx, pxX + 1, 234, 3, 4, '#CF8D56');
  }

  // Heavy wooden mooring bollards with coiled rope
  for (const [bx, by] of [
    [244, 174],
    [286, 174],
    [406, 180],
    [406, 232],
  ]) {
    hRect(ctx, bx, by, 10, 12, '#6E3D1E', '#2B1409');
    hpx(ctx, bx + 2, by + 2, 6, 3, '#C4854E');
    hpx(ctx, bx + 1, by + 7, 8, 3, '#D1AA6F'); // rope wrap
  }

  // Fishing lantern post (collider x: 9.4..10.15, y: 5.35..6.0 -> cx512: 312, cy512: 184)
  const lx = 312;
  const ly = 184;
  hRect(ctx, lx - 6, ly - 8, 12, 8, '#7E786E', '#3A3631');
  hRect(ctx, lx - 4, ly - 48, 8, 42, '#7D4722', '#381C0C');
  hpx(ctx, lx - 2, ly - 46, 2, 38, '#A56334');
  hpx(ctx, lx - 4, ly - 48, 18, 4, '#5A3117');
  const flicker = Math.sin(timeSec * 5.8) > 0 ? '#FFE885' : '#FFC44D';
  hpx(ctx, lx + 10, ly - 44, 2, 4, '#262830');
  hRect(ctx, lx + 6, ly - 40, 10, 12, lanternLit ? flicker : '#9FC2D1', '#262222');
  if (lanternLit) {
    hpx(ctx, lx + 10, ly - 36, 2, 4, '#FFFFFF');
  }

  // Tackle crate, woven bamboo fishing creel & rod at pier tip (x512: 412..440, y512: 186..220)
  hRect(ctx, 412, 186, 14, 14, '#7A4723', '#381B0C');
  hpx(ctx, 414, 188, 10, 4, '#6DB0D4');
  // Bamboo creel basket
  hRect(ctx, 428, 188, 10, 10, '#C49456', '#4A3116');
  hpx(ctx, 430, 190, 6, 2, '#E6BA7A');
  if (!isFishing) {
    hpx(ctx, 426, 202, 18, 2, '#C99E5E');
    hpx(ctx, 444, 204, 2, 8, '#E8F3FA');
    hpx(ctx, 443, 212, 4, 4, '#E84C3D');
  } else {
    const bob = Math.round(Math.sin(timeSec * 6.5) * 2);
    ctx.save();
    ctx.strokeStyle = '#E8F4FF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(436, 202);
    ctx.lineTo(468, 214 + bob);
    ctx.stroke();
    ctx.restore();
    hpx(ctx, 466, 212 + bob, 4, 4, '#FF4D42');
    hpx(ctx, 466, 216 + bob, 4, 2, '#FFFDF7');
    hBlob(ctx, 468, 218 + bob, 6, 2, 'rgba(220, 246, 255, 0.5)');
  }
}

function drawDockBoat(
  ctx: CanvasRenderingContext2D,
  boatPhase: DockBoatRepairPhase,
  woodCount: number,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 2.2..5.6, y: 8.65..10.1 -> cx512: 125, cy512: 300
  const bx = 125;
  const by = 300 + (boatPhase === 'repaired' ? Math.round(Math.sin(timeSec * 2.2) * 2) : 0);

  if (boatPhase === 'repaired') {
    // Sleek finished wooden rowboat floating ready to sail!
    hBlob(ctx, bx, by + 6, 46, 13, 'rgba(18, 36, 52, 0.36)');
    hBlob(ctx, bx, by, 44, 12, '#3B1E0D');
    hBlob(ctx, bx, by - 2, 40, 10, highlighted ? '#C8844C' : '#9E5E31');
    hBlob(ctx, bx, by - 4, 32, 6, '#6C3D1D');
    // Curved hull ribs & bow/stern trim
    for (const rx of [-20, -8, 6, 18]) {
      hpx(ctx, bx + rx, by - 8, 2, 8, '#854B24');
    }
    // Benches & paired oars
    hRect(ctx, bx - 14, by - 9, 8, 12, '#D4985E', '#4E2912');
    hRect(ctx, bx + 6, by - 9, 8, 12, '#D4985E', '#4E2912');
    hpx(ctx, bx - 22, by + 2, 28, 3, '#E6C28A');
    // Mooring post & rope on shore
    hRect(ctx, bx - 52, by - 14, 8, 16, '#6E3D1E', '#33190B');
    hpx(ctx, bx - 46, by - 6, 10, 2, '#D1AA6F');
  } else {
    // Weathered damaged hull with broken ribs & progressive repair planks
    hBlob(ctx, bx, by + 5, 44, 12, 'rgba(20, 28, 32, 0.36)');
    hBlob(ctx, bx, by, 42, 11, '#4A2814');
    hBlob(ctx, bx, by - 2, 38, 9, highlighted ? '#8F562E' : '#704122');
    hBlob(ctx, bx + 12, by - 1, 10, 4, '#3D6B32'); // hull moss patch
    for (const rx of [-22, -10, 2, 14, 24]) {
      hpx(ctx, bx + rx, by - 9, 4, 10, '#B37846');
      hpx(ctx, bx + rx + 1, by - 9, 2, 8, '#D4985E');
    }
    if (woodCount >= 1) {
      hRect(ctx, bx - 26, by - 5, 22, 6, '#C78850', '#4A2814');
    }
    if (woodCount >= 2) {
      hRect(ctx, bx - 4, by - 5, 24, 6, '#C78850', '#4A2814');
    }
  }
}

function drawJiaozhuMerchantShip(ctx: CanvasRenderingContext2D, timeSec: number) {
  const bob = Math.round(Math.sin(timeSec * 1.8) * 2);
  const sx = 308;
  const sy = 140 + bob;

  // Deep hull shadow & water wake
  hBlob(ctx, sx, sy + 8, 58, 14, 'rgba(14, 28, 42, 0.40)');
  hBlob(ctx, sx - 44, sy + 12, 18, 3, 'rgba(208, 240, 250, 0.45)');

  // Carved mahogany & walnut merchant hull
  hBlob(ctx, sx, sy, 54, 12, '#2D170C');
  hBlob(ctx, sx, sy - 2, 50, 10, '#7A4220');
  hBlob(ctx, sx, sy - 4, 42, 7, '#582E15');
  // Gold filigree trim & brass portholes
  hpx(ctx, sx - 38, sy - 6, 76, 3, '#D9A74A');
  for (const pxX of [-24, -8, 8, 24]) {
    hRect(ctx, sx + pxX, sy - 2, 6, 5, '#8ED8F8', '#D9A74A');
  }
  // Deck cargo crates & porcelain tea jars
  hRect(ctx, sx - 28, sy - 14, 14, 10, '#9E6134', '#3B1E0D');
  hRect(ctx, sx + 14, sy - 12, 10, 8, '#4E828E', '#223D44');
  // Mast, rigging, cream-teal sail & crimson pennant
  hpx(ctx, sx - 2, sy - 54, 5, 50, '#4A2612');
  hpx(ctx, sx - 1, sy - 52, 2, 46, '#7D4722');
  hRect(ctx, sx - 26, sy - 46, 52, 30, '#EFE2C6', '#8C7458');
  hpx(ctx, sx - 24, sy - 34, 48, 5, '#2B6D7A');
  hpx(ctx, sx - 24, sy - 44, 48, 3, '#FFF8E8');
  // Crimson pennant fluttering
  const flutter = Math.sin(timeSec * 4.5) > 0 ? 1 : 0;
  hpx(ctx, sx + 2, sy - 56, 12, 5, '#D63B32');
  hpx(ctx, sx + 12, sy - 55 + flutter, 6, 3, '#F25C4D');
}

function drawDriftBottle(ctx: CanvasRenderingContext2D, timeSec: number) {
  // interact: (6.45, 9.35) -> x512: 206, y512: 299
  const bx = 206;
  const by = 299 + Math.round(Math.sin(timeSec * 2.6) * 2);
  hpx(ctx, bx - 6, by + 4, 12, 2, '#9EE5FF');
  hRect(ctx, bx - 5, by - 3, 10, 7, '#72B8D4', '#2A5566');
  hpx(ctx, bx - 3, by - 2, 6, 4, '#DDF6FF');
  hpx(ctx, bx + 4, by - 4, 4, 4, '#9E6134'); // cork
  hpx(ctx, bx - 2, by - 1, 4, 2, '#FFF3D1'); // rolled letter inside
}

export interface DockRenderOptions {
  jiaozhuPresent: boolean;
  boatPhase: DockBoatRepairPhase;
  woodCount: number;
  lanternLit: boolean;
  bottleAvailable: boolean;
  isFishing: boolean;
  suanniao?: SuanniaoPetState;
}

export function renderDockScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: DockInteractId | null,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  options: DockRenderOptions
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  const light = resolveEnvWithProgress(env, timeSec);
  const isLit =
    options.lanternLit ||
    light.warmEveningFactor > 0.25 ||
    env.timeOfDay === 'sunset' ||
    env.timeOfDay === 'night';

  drawDockWaterAndShore(ctx, env, timeSec);
  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'street_east', player, env, timeSec);
    drawOutdoorSkyBirdShadows(ctx, 'street_east', env, timeSec);
    drawStreetLaneExitMarker(ctx, 'left', timeSec, nearTargetId === 'west_street_east');
  });

  if (options.jiaozhuPresent) {
    drawJiaozhuMerchantShip(ctx, timeSec);
  }
  drawDockPier(
    ctx,
    timeSec,
    isLit,
    nearTargetId === 'dock_fishing_spot',
    options.isFishing
  );
  if (options.bottleAvailable) {
    drawDriftBottle(ctx, timeSec);
  }

  const props: Array<{ y: number; draw: () => void }> = [
    { y: 42, draw: () => drawHiResPineTree(ctx, 18, 42, timeSec) },
    { y: 42, draw: () => drawHiResRedMapleTree(ctx, 96, 42, timeSec) },
    { y: 40, draw: () => drawHiResPineTree(ctx, 158, 40, timeSec) },
    { y: 42, draw: () => drawHiResPineTree(ctx, 224, 42, timeSec) },
    { y: 44, draw: () => drawHiResMountainBoulder(ctx, 64, 44, 6, 4, true) },
    { y: 46, draw: () => drawHiResMountainBoulder(ctx, 194, 46, 7, 4, true) },
    {
      y: 66,
      draw: () => drawDockWorkshopShed(ctx, timeSec),
    },
    {
      y: 148,
      draw: () =>
        drawDockBoat(
          ctx,
          options.boatPhase,
          options.woodCount,
          timeSec,
          nearTargetId === 'repair_boat'
        ),
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawPlayer(ctx, player, timeSec)),
    },
  ];

  if (options.jiaozhuPresent) {
    props.push({
      y: 5.55 * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawJiaozhuNpc(ctx, 8.15, 5.55, timeSec)),
    });
  }

  if (options.suanniao?.adopted && options.suanniao.following) {
    props.push({
      y: options.suanniao.y * TILE_SIZE,
      draw: () => drawSuanniaoInScene(ctx, options.suanniao, 'dock', timeSec, true),
    });
  }

  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, timeSec);
    drawParticles(ctx, particles);
    drawCourtyardWeatherAndTime(ctx, env, timeSec, 'street_east');
  });

  if (isLit) {
    drawRadialGlowSprite(
      ctx,
      322,
      148,
      86,
      [
        {
          offset: 0,
          r: 255,
          g: options.lanternLit ? 218 : 210,
          b: options.lanternLit ? 120 : 110,
          a: options.lanternLit ? 0.36 : 0.22,
        },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      1,
      4
    );
  }

  if (nearTargetId) {
    const spot = DOCK_INTERACTABLES.find((s) => s.id === nearTargetId);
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

// ---------------------------------------------------------------------------
// 4. Deep Forest Scene (深山林区 — 512x384 HIRES, west of mountain_valley)
// ---------------------------------------------------------------------------

function drawDeepForestTerrain(ctx: CanvasRenderingContext2D, timeSec: number) {
  drawCachedLayer(
    ctx,
    'deep_forest_terrain',
    HI_W,
    HI_H,
    'v2',
    (offCtx) => {
      // 1. Deep alpine forest floor with moss clearings & sunlit fern glades
      hpx(offCtx, 0, 0, HI_W, HI_H, '#38622C');
      for (const p of [
        { x: 96, y: 186, rx: 66, ry: 34 },
        { x: 280, y: 214, rx: 76, ry: 38 },
        { x: 176, y: 286, rx: 58, ry: 28 },
        { x: 394, y: 146, rx: 52, ry: 26 },
      ]) {
        hBlob(offCtx, p.x, p.y, p.rx, p.ry, '#4B7B39');
        hBlob(offCtx, p.x - 2, p.y - 2, p.rx * 0.56, p.ry * 0.52, '#5C8F44');
      }
      for (const p of [
        { x: 66, y: 262, rx: 46, ry: 24 },
        { x: 382, y: 296, rx: 52, ry: 26 },
      ]) {
        hBlob(offCtx, p.x, p.y, p.rx, p.ry, '#2D5223');
      }

      // 2. Stratified mossy north cliff ledge (y512: 0..102)
      hpx(offCtx, 0, 0, HI_W, 96, '#2F313A');
      hpx(offCtx, 0, 18, HI_W, 70, '#50535E');
      for (let row = 0; row < 3; row++) {
        const ry = 36 + row * 18;
        const shift = (row % 2) * 18;
        for (let cx = -8 + shift; cx < HI_W; cx += 34) {
          const w = 30;
          hpx(offCtx, cx, ry, w, 16, (cx + row) % 3 === 0 ? '#676B78' : '#5C606C');
          hpx(offCtx, cx + 2, ry, w - 6, 3, '#8E93A2');
          hpx(offCtx, cx, ry + 13, w, 3, '#3B3E48');
        }
      }
      hpx(offCtx, 0, 0, HI_W, 34, '#2B542B');
      hpx(offCtx, 0, 6, HI_W, 24, '#43793D');
      for (let vx = 8; vx < HI_W; vx += 26) {
        hBlob(offCtx, vx, 34, 10, 6, '#3B6F36');
        if (vx % 52 === 8) {
          hpx(offCtx, vx + 2, 38, 3, 14, '#3A6B33');
          hpx(offCtx, vx + 3, 40, 2, 10, '#62A150');
        }
      }

      // 3. Winding logging dirt trail connecting east_valley <-> clearing <-> west_tea_ruins
      hpx(offCtx, 0, 174, 210, 84, '#503D2D');
      hpx(offCtx, 0, 182, 210, 68, '#7D5F43');
      hpx(offCtx, 0, 192, 210, 48, '#927254');
      hpx(offCtx, 250, 166, 262, 98, '#503D2D');
      hpx(offCtx, 250, 174, 262, 82, '#7D5F43');
      hpx(offCtx, 250, 184, 262, 62, '#927254');
      hBlob(offCtx, 214, 214, 72, 44, '#503D2D');
      hBlob(offCtx, 214, 214, 64, 38, '#7D5F43');
      hBlob(offCtx, 210, 214, 48, 28, '#947456');
      hBlob(offCtx, 160, 186, 46, 28, '#7D5F43');
      hBlob(offCtx, 262, 172, 36, 24, '#7D5F43');

      hpx(offCtx, 4, 200, 186, 6, '#846548');
      hpx(offCtx, 4, 230, 186, 6, '#846548');
      hpx(offCtx, 262, 194, 246, 7, '#846548');
      hpx(offCtx, 262, 232, 246, 7, '#846548');
      for (const [fx, fy, w, h] of [
        [24, 208, 22, 12],
        [74, 202, 20, 12],
        [124, 212, 22, 12],
        [174, 206, 20, 11],
        [226, 204, 20, 12],
        [276, 212, 22, 12],
        [332, 198, 18, 11],
        [396, 214, 20, 12],
        [458, 202, 22, 12],
      ]) {
        hpx(offCtx, fx, fy, w, h, '#4A433B');
        hpx(offCtx, fx + 1, fy, w - 3, h - 2, '#8F877B');
        hpx(offCtx, fx + 2, fy + 1, w - 6, 2, '#C2BAB0');
        hpx(offCtx, fx + 2, fy + h - 4, 6, 2, '#538342');
      }
      for (const [pxX, pxY, pal] of [
        [54, 228, 1],
        [106, 196, 3],
        [152, 226, 2],
        [252, 234, 0],
        [314, 226, 2],
        [376, 194, 1],
        [438, 234, 3],
        [186, 218, 0],
      ] as const) {
        drawHiResRiverPebble(offCtx, pxX, pxY, 3, 2, pal, false);
      }

      // Fallen mossy nurse log with shelf mushrooms
      hRect(offCtx, 56, 276, 56, 14, '#5E341A', '#2B1408');
      hpx(offCtx, 58, 278, 52, 4, '#8A4F28');
      hpx(offCtx, 70, 275, 16, 4, '#4E7D3B');
      hpx(offCtx, 88, 274, 8, 4, '#E8C58E');
      hpx(offCtx, 98, 276, 6, 3, '#D9A74A');

      for (let row = 3; row < MAP_ROWS - 1; row++) {
        for (let col = 1; col < MAP_COLS - 1; col++) {
          const seed = row * 17 + col * 29;
          const gx = (col * TILE_SIZE + (seed % 11) + 2) * 2;
          const gy = (row * TILE_SIZE + ((seed * 3) % 11) + 2) * 2;
          if (gy > 162 && gy < 270) continue;
          if (seed % 5 !== 0 && seed % 7 !== 1 && seed % 3 !== 0 && seed % 4 === 2) {
            drawHiResCloverCluster(offCtx, gx, gy);
          }
        }
      }
    },
    { alpha: false }
  );

  // Swaying ferns, wildflowers & grass tufts
  const flowerKinds: FlowerVariant[] = ['bluebell', 'lavender', 'daisy', 'pink_campion'];
  for (let row = 3; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const seed = row * 17 + col * 29;
      const gx = (col * TILE_SIZE + (seed % 11) + 2) * 2;
      const gy = (row * TILE_SIZE + ((seed * 3) % 11) + 2) * 2;
      if (gy > 162 && gy < 270) continue;
      const sway = Math.sin(timeSec * 2.0 + col * 0.8 + row * 0.4) > 0.5 ? 1 : 0;
      if (seed % 5 === 0) {
        drawHiResFernCluster(ctx, gx, gy, sway);
      } else if (seed % 7 === 1) {
        drawHiResWildflower(ctx, gx, gy, flowerKinds[(row + col) % flowerKinds.length], sway);
      } else if (seed % 3 === 0) {
        drawHiResGrassTuft(ctx, gx, gy, sway, seed % 2 === 0);
      }
    }
  }
}

function drawHarvestablePineOrStump(
  ctx: CanvasRenderingContext2D,
  xTile: number,
  yTile: number,
  isChopped: boolean,
  highlighted: boolean,
  timeSec: number
) {
  const cx256 = xTile * TILE_SIZE;
  const cy256 = yTile * TILE_SIZE;
  const cx = Math.round(cx256 * 2);
  const cy = Math.round(cy256 * 2);

  if (isChopped) {
    hBlob(ctx, cx, cy + 2, 18, 6, 'rgba(20, 16, 12, 0.34)');
    hRect(ctx, cx - 12, cy - 14, 24, 14, '#7A4723', '#33190B');
    hpx(ctx, cx - 10, cy - 14, 20, 5, '#DFBA88');
    hpx(ctx, cx - 6, cy - 13, 12, 3, '#B37E49');
    hpx(ctx, cx - 3, cy - 12, 6, 1, '#7D4722');
    hpx(ctx, cx - 18, cy + 2, 6, 3, '#D5B07F');
    hpx(ctx, cx + 12, cy + 2, 6, 3, '#DFBA88');
    hpx(ctx, cx - 8, cy + 4, 4, 2, '#C99E6A');
  } else {
    drawHiResPineTree(ctx, cx256, cy256, timeSec);
    // Subtle lumberjack blaze mark on trunk
    hpx(ctx, cx - 4, cy - 14, 6, 4, '#DFBA88');
    if (highlighted) {
      hpx(ctx, cx - 14, cy - 2, 28, 3, '#FFE47D');
    }
  }
}

function drawDeepHardwoodLogNode(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Position: (2.8, 8.2) -> x512: 90, y512: 262
  const cx = 90;
  const cy = 262;
  const pulse = Math.sin(timeSec * 3.6) * 0.5 + 0.5;
  const glintY = Math.round(Math.sin(timeSec * 4.2) * 2);

  ctx.save();
  ctx.fillStyle = highlighted
    ? `rgba(255, 218, 118, ${(0.28 + pulse * 0.14).toFixed(3)})`
    : `rgba(244, 190, 92, ${(0.15 + pulse * 0.1).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 3, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  hBlob(ctx, cx, cy + 2, 16, 5, 'rgba(20, 18, 10, 0.36)');
  // Dense dark ironwood bark log
  hRect(ctx, cx - 14, cy - 9, 26, 10, '#6B381B', '#2A1208');
  hpx(ctx, cx - 12, cy - 8, 22, 3, '#9C562C');
  hpx(ctx, cx - 10, cy - 3, 18, 2, '#4A2410');
  // Exposed concentric amber heartwood end-grain
  hRect(ctx, cx + 6, cy - 9, 8, 10, '#DFB47A', '#2A1208');
  hpx(ctx, cx + 8, cy - 7, 4, 6, '#B87A40');
  hpx(ctx, cx + 9, cy - 5, 2, 2, '#78441D');
  // Moss tuft & golden amber shimmer
  hpx(ctx, cx - 10, cy - 10, 8, 3, '#528A3F');
  hpx(ctx, cx - 8, cy - 11, 4, 2, '#79B85B');
  const spark = Math.floor(timeSec * 3.0) % 2;
  hpx(ctx, cx - 12 + spark * 2, cy - 15 + glintY, 2, 2, '#FFF2A8');
  hpx(ctx, cx + 10 - spark, cy - 13 - glintY, 2, 2, '#FFE07D');
  if (highlighted) {
    hpx(ctx, cx - 14, cy + 4, 28, 2, '#FFE47D');
  }
}

export function renderDeepForestScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: DeepForestInteractId | null,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  choppedTreeIds: readonly string[],
  suanniao?: SuanniaoPetState,
  questClueActive = false,
  escortCow?: EscortCowState,
  deepHardwoodAvailable = false
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HIRES_WIDTH, HIRES_HEIGHT);

  drawDeepForestTerrain(ctx, timeSec);
  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'mountain_valley', player, env, timeSec);
    drawOutdoorSkyBirdShadows(ctx, 'mountain_valley', env, timeSec);
    drawStreetLaneExitMarker(ctx, 'left', timeSec, nearTargetId === 'west_tea_ruins');
    drawStreetLaneExitMarker(ctx, 'right', timeSec, nearTargetId === 'east_valley');
  });

  // Muddy cow hoofprints & chewed fern stems leading from east valley path to the mossy clearing
  if (questClueActive) {
    for (const [hx, hy] of [
      [472, 224],
      [436, 228],
      [404, 228],
      [364, 238],
      [322, 248],
      [278, 252],
      [238, 250],
    ]) {
      hpx(ctx, hx, hy, 4, 2, '#4A311B');
      hpx(ctx, hx + 4, hy + 2, 4, 2, '#4A311B');
    }
    if (nearTargetId === 'forest_tracks') {
      hBlob(ctx, 404, 228, 12, 5, 'rgba(255, 228, 125, 0.36)');
    }
    // Nibbled wild clover & chewed fern stems near forest_tracks
    hpx(ctx, 396, 222, 6, 3, '#6F9942');
    hpx(ctx, 406, 224, 5, 2, '#8FBF56');
  }

  const props: Array<{ y: number; draw: () => void }> = [
    { y: 46, draw: () => drawHiResPineTree(ctx, 22, 46, timeSec) },
    { y: 44, draw: () => drawHiResRedMapleTree(ctx, 62, 44, timeSec) },
    { y: 46, draw: () => drawHiResPineTree(ctx, 110, 46, timeSec) },
    { y: 44, draw: () => drawHiResPineTree(ctx, 164, 44, timeSec) },
    { y: 46, draw: () => drawHiResRedMapleTree(ctx, 216, 46, timeSec) },
    { y: 50, draw: () => drawHiResMountainBoulder(ctx, 86, 52, 7, 4, true) },
    { y: 50, draw: () => drawHiResMountainBoulder(ctx, 188, 52, 6, 4, true) },
    { y: 62, draw: () => drawHiResPineTree(ctx, 22, 62, timeSec) },
    {
      y: 5.2 * TILE_SIZE,
      draw: () =>
        drawHarvestablePineOrStump(
          ctx,
          4.1,
          5.2,
          choppedTreeIds.includes('pine_tree_1'),
          nearTargetId === 'pine_tree_1',
          timeSec
        ),
    },
    {
      y: 4.8 * TILE_SIZE,
      draw: () =>
        drawHarvestablePineOrStump(
          ctx,
          8.1,
          4.8,
          choppedTreeIds.includes('pine_tree_2'),
          nearTargetId === 'pine_tree_2',
          timeSec
        ),
    },
    {
      y: 7.4 * TILE_SIZE,
      draw: () =>
        drawHarvestablePineOrStump(
          ctx,
          11.3,
          7.4,
          choppedTreeIds.includes('pine_tree_3'),
          nearTargetId === 'pine_tree_3',
          timeSec
        ),
    },
    ...(deepHardwoodAvailable
      ? [
          {
            y: 8.2 * TILE_SIZE,
            draw: () => drawDeepHardwoodLogNode(ctx, timeSec, nearTargetId === 'deep_hardwood'),
          },
        ]
      : []),
    ...(questClueActive
      ? [
          {
            y: 7.9 * TILE_SIZE,
            draw: () =>
              withLogicalScale(ctx, () => {
                const cowCx = Math.round(6.4 * TILE_SIZE);
                const cowBy = Math.round(7.9 * TILE_SIZE);
                fillPixelBlob(ctx, cowCx + 8, cowBy - 1, 7, 2, '#5F9342');
                drawPixelDairyCow(ctx, cowCx, cowBy, timeSec, 'right', false);
                if (nearTargetId === 'missing_cow') {
                  const bob = Math.round(Math.sin(timeSec * 4.5));
                  hpx(ctx, cowCx + 6, cowBy - 25 + bob, 3, 2, '#FFE885');
                }
              }),
          },
        ]
      : []),
    ...(escortCow
      ? [
          {
            y: escortCow.y * TILE_SIZE,
            draw: () => drawEscortCowInScene(ctx, escortCow, timeSec, true),
          },
        ]
      : []),
    { y: 168, draw: () => drawHiResPineTree(ctx, 24, 168, timeSec) },
    { y: 174, draw: () => drawHiResRedMapleTree(ctx, 94, 174, timeSec) },
    { y: 174, draw: () => drawHiResPineTree(ctx, 168, 174, timeSec) },
    { y: 172, draw: () => drawHiResPineTree(ctx, 230, 172, timeSec) },
    {
      y: 176,
      draw: () => {
        for (const sx of [52, 132, 202]) {
          drawHiResShrubCluster(ctx, sx, 176, 10, 5, sx % 2 === 0);
        }
      },
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawPlayer(ctx, player, timeSec)),
    },
  ];

  if (suanniao?.adopted && suanniao.following) {
    props.push({
      y: suanniao.y * TILE_SIZE,
      draw: () => drawSuanniaoInScene(ctx, suanniao, 'deep_forest', timeSec, true),
    });
  }

  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, timeSec);
    drawParticles(ctx, particles);
    drawCourtyardWeatherAndTime(ctx, env, timeSec, 'mountain_valley');
  });

  if (nearTargetId) {
    const spot = DEEP_FOREST_INTERACTABLES.find((s) => s.id === nearTargetId);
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

// ---------------------------------------------------------------------------
// 5. Lake Island Scene (湖心岛 — 512x384 HIRES, reached via repaired boat)
// ---------------------------------------------------------------------------

function drawLakeIslandWaterAndMeadow(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const waterDeep = rgbStr(
    mixPhaseRgb(light.weights, [34, 96, 138], [38, 108, 152], [48, 78, 120], [20, 42, 74])
  );
  const waterMid = rgbStr(
    mixPhaseRgb(light.weights, [58, 138, 182], [64, 148, 194], [86, 108, 146], [30, 62, 104])
  );
  const foamCol = rgbStr(
    mixPhaseRgb(light.weights, [206, 240, 250], [220, 248, 255], [244, 206, 174], [128, 166, 216])
  );

  // 1. Tranquil lake water & animated glints
  hpx(ctx, 0, 0, HI_W, HI_H, waterDeep);
  hBlob(ctx, 256, 192, 232, 156, waterMid);
  const shift = Math.floor(timeSec * 10) % 28;
  for (let wy = 24; wy < 368; wy += 32) {
    for (let wx = 24 + ((wy * 3) % 36); wx < 488; wx += 56) {
      if (wx > 70 && wx < 442 && wy > 64 && wy < 320) continue;
      hpx(ctx, wx + (shift % 10), wy, 10, 2, foamCol);
    }
  }

  // Floating lotus pads & pink lotus blossoms on lake water
  for (const [lx, ly, hasFlower] of [
    [66, 98, true],
    [88, 114, false],
    [438, 112, true],
    [454, 134, false],
    [74, 296, false],
    [94, 314, true],
    [428, 286, true],
    [448, 268, false],
  ] as const) {
    hBlob(ctx, lx, ly, 9, 5, '#3E7A38');
    hBlob(ctx, lx - 1, ly - 1, 7, 4, '#569D4C');
    hpx(ctx, lx + 2, ly - 1, 4, 2, waterMid); // lily pad notch
    if (hasFlower) {
      hpx(ctx, lx - 3, ly - 4, 6, 4, '#F58EA8');
      hpx(ctx, lx - 1, ly - 5, 2, 4, '#FFE0EC');
      hpx(ctx, lx, ly - 3, 1, 1, '#FFE47D');
    }
  }

  // 2. Island sandy foam rim + cached sandy rim, grassy meadow, pebbles, flagstones & clover clusters
  hBlob(ctx, 256, 192, 204, 136, foamCol);
  drawCachedLayer(
    ctx,
    'lake_island_ground',
    HI_W,
    HI_H,
    'v1',
    (offCtx) => {
      hBlob(offCtx, 256, 192, 198, 130, '#D4B888');
      hBlob(offCtx, 256, 188, 188, 120, '#5A8D41');
      hBlob(offCtx, 256, 184, 144, 88, '#6DA34D');
      hBlob(offCtx, 256, 180, 96, 56, '#79B056');

      for (const [pxX, pxY, pal] of [
        [134, 306, 0],
        [184, 314, 2],
        [328, 314, 1],
        [378, 304, 3],
        [118, 92, 0],
        [392, 92, 2],
      ] as const) {
        drawHiResRiverPebble(offCtx, pxX, pxY, 3, 2, pal, true);
      }

      for (const [fx, fy, w, h] of [
        [244, 282, 24, 14],
        [246, 262, 20, 12],
        [242, 242, 26, 12],
        [246, 222, 22, 12],
        [244, 202, 24, 12],
        [246, 182, 22, 12],
        [280, 188, 20, 12],
        [306, 192, 22, 12],
        [334, 194, 20, 12],
      ]) {
        hpx(offCtx, fx, fy, w, h, '#4A433B');
        hpx(offCtx, fx + 1, fy, w - 3, h - 2, '#928A7E');
        hpx(offCtx, fx + 2, fy + 1, w - 6, 2, '#C7BFB2');
        hpx(offCtx, fx + 2, fy + h - 4, 6, 2, '#538342');
      }

      drawHiResCloverCluster(offCtx, 192, 148);
      drawHiResCloverCluster(offCtx, 326, 146);
    }
  );

  // Swaying cattail reeds, meadow wildflowers & ferns
  const reedSway = Math.sin(timeSec * 2.1) > 0.5 ? 1 : 0;
  drawHiResCattailReed(ctx, 84, 148, reedSway);
  drawHiResCattailReed(ctx, 428, 152, -reedSway);
  drawHiResCattailReed(ctx, 96, 266, reedSway);
  drawHiResCattailReed(ctx, 412, 268, -reedSway);

  for (const [fx, fy, v] of [
    [144, 168, 'daisy'],
    [176, 248, 'pink_campion'],
    [336, 246, 'buttercup'],
    [364, 146, 'lavender'],
    [206, 274, 'bluebell'],
    [304, 274, 'daisy'],
  ] as const) {
    const sway = Math.sin(timeSec * 2.0 + fx * 0.04) > 0.5 ? 1 : 0;
    drawHiResWildflower(ctx, fx, fy, v, sway);
  }
  drawHiResFernCluster(ctx, 134, 218, reedSway);
  drawHiResFernCluster(ctx, 382, 224, -reedSway);
}

function drawLakeIslandPavilion(ctx: CanvasRenderingContext2D, highlighted: boolean) {
  // Collider: (6.8, 3.5, 2.4, 1.5) -> x512: 218..294, y512: 112..160
  const cx = 256;
  const baseY = 160;

  hBlob(ctx, cx, baseY + 2, 50, 12, 'rgba(18, 22, 16, 0.32)');

  // Carved stone terrace plinth & steps
  hRect(ctx, cx - 44, baseY - 22, 88, 22, '#7C7770', '#383530');
  hpx(ctx, cx - 42, baseY - 20, 84, 4, '#B3ACA0');
  hRect(ctx, cx - 18, baseY - 4, 36, 8, '#8D867C', '#383530');
  hpx(ctx, cx - 16, baseY - 3, 32, 2, '#C2BBB0');

  // Interior stone tea table & celadon porcelain teapot + cups
  hRect(ctx, cx - 12, baseY - 36, 24, 14, '#9E978C', '#423E38');
  hpx(ctx, cx - 10, baseY - 35, 20, 3, '#D0C9BD');
  // Celadon teapot & two teacups
  hRect(ctx, cx - 4, baseY - 42, 8, 6, '#6EB09C', '#294D43');
  hpx(ctx, cx - 2, baseY - 43, 4, 1, '#A4DEC8');
  hpx(ctx, cx - 9, baseY - 39, 3, 3, '#E8F3EC');
  hpx(ctx, cx + 6, baseY - 39, 3, 3, '#E8F3EC');

  // Four crimson-lacquered pavilion pillars & wooden lattice railings
  for (const pxX of [cx - 38, cx - 16, cx + 10, cx + 32]) {
    hRect(ctx, pxX, baseY - 68, 6, 48, '#8C2824', '#38100E');
    hpx(ctx, pxX + 1, baseY - 66, 2, 44, '#B8403A');
  }
  hRect(ctx, cx - 34, baseY - 30, 18, 8, '#7A4723', '#361A0A');
  hRect(ctx, cx + 16, baseY - 30, 18, 8, '#7A4723', '#361A0A');

  // Double-tier upturned slate-tile flying eaves + golden roof finial
  const roofDark = highlighted ? '#4B5868' : '#353F4C';
  const roofMid = highlighted ? '#697A90' : '#4E5D70';
  const roofHi = '#8496AC';
  // Lower flying eave
  hpx(ctx, cx - 54, baseY - 78, 108, 14, '#20262E');
  hpx(ctx, cx - 52, baseY - 76, 104, 10, roofDark);
  hpx(ctx, cx - 46, baseY - 82, 92, 8, roofMid);
  hpx(ctx, cx - 56, baseY - 80, 6, 4, roofHi); // upturned left eave tip
  hpx(ctx, cx + 50, baseY - 80, 6, 4, roofHi); // upturned right eave tip
  // Upper tier roof
  hpx(ctx, cx - 36, baseY - 92, 72, 10, roofMid);
  hpx(ctx, cx - 24, baseY - 98, 48, 8, roofHi);
  hpx(ctx, cx - 4, baseY - 106, 8, 8, '#D9A74A'); // golden roof finial
  hpx(ctx, cx - 2, baseY - 108, 4, 3, '#FFE47D');
}

function drawLakeIslandMooredBoat(ctx: CanvasRenderingContext2D, timeSec: number, highlighted: boolean) {
  // South shore moored boat (interact: return_dock at 8.0, 9.5 -> cx512: 256, cy512: 326)
  const bx = 256;
  const by = 326 + Math.round(Math.sin(timeSec * 2.2) * 2);

  hBlob(ctx, bx, by + 5, 42, 11, 'rgba(18, 36, 52, 0.36)');
  hBlob(ctx, bx, by, 38, 10, '#3B1E0D');
  hBlob(ctx, bx, by - 2, 34, 8, highlighted ? '#C8844C' : '#9E5E31');
  hBlob(ctx, bx, by - 3, 26, 5, '#6C3D1D');
  hRect(ctx, bx - 12, by - 8, 7, 10, '#D4985E', '#4E2912');
  hRect(ctx, bx + 5, by - 8, 7, 10, '#D4985E', '#4E2912');
  hpx(ctx, bx - 18, by + 2, 24, 2, '#E6C28A');
  // Mooring post & rope
  hRect(ctx, bx - 44, by - 14, 8, 16, '#6E3D1E', '#33190B');
  hpx(ctx, bx - 38, by - 6, 10, 2, '#D1AA6F');
}

export function renderLakeIslandScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: LakeIslandInteractId | null,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  const light = resolveEnvWithProgress(env, timeSec);
  const isLit =
    light.warmEveningFactor > 0.25 ||
    env.timeOfDay === 'sunset' ||
    env.timeOfDay === 'night';

  drawLakeIslandWaterAndMeadow(ctx, env, timeSec);
  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'pasture', player, env, timeSec);
    drawOutdoorSkyBirdShadows(ctx, 'pasture', env, timeSec);
  });

  drawLakeIslandMooredBoat(ctx, timeSec, nearTargetId === 'return_dock');

  const props: Array<{ y: number; draw: () => void }> = [
    { y: 52, draw: () => drawHiResPineTree(ctx, 52, 52, timeSec) },
    { y: 56, draw: () => drawHiResRedMapleTree(ctx, 204, 56, timeSec) },
    { y: 64, draw: () => drawHiResMountainBoulder(ctx, 76, 66, 7, 4, true) },
    {
      y: 80,
      draw: () => drawLakeIslandPavilion(ctx, nearTargetId === 'island_pavilion'),
    },
    {
      y: 95,
      draw: () => drawHiResStoneLantern(ctx, 369, 190, timeSec),
    },
    {
      y: 120,
      draw: () => {
        drawHiResShrubCluster(ctx, 58, 120, 9, 4, true);
        drawHiResShrubCluster(ctx, 196, 122, 9, 4, true);
      },
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => withLogicalScale(ctx, () => drawPlayer(ctx, player, timeSec)),
    },
  ];

  if (suanniao?.adopted && suanniao.following) {
    props.push({
      y: suanniao.y * TILE_SIZE,
      draw: () => drawSuanniaoInScene(ctx, suanniao, 'lake_island', timeSec, true),
    });
  }

  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, timeSec);
    drawParticles(ctx, particles);
    drawCourtyardWeatherAndTime(ctx, env, timeSec, 'pasture');
  });

  if (isLit) {
    drawRadialGlowSprite(
      ctx,
      369,
      156,
      72,
      [
        { offset: 0, r: 255, g: 214, b: 114, a: 0.34 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      light.warmEveningFactor,
      4
    );
  }

  if (nearTargetId) {
    const spot = LAKE_ISLAND_INTERACTABLES.find((s) => s.id === nearTargetId);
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

export const MAP_BOUNDS_CHECK = { MAP_COLS, MAP_ROWS };
