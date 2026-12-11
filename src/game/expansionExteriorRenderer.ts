import {
  ANCIENT_TEA_RUINS_INTERACTABLES,
  AncientTeaRuinsInteractId,
  LIGHTHOUSE_ISLAND_INTERACTABLES,
  LighthouseIslandInteractId,
  MOUNTAIN_HOTSPRING_INTERACTABLES,
  MountainHotspringInteractId,
  SEA_MARKET_INTERACTABLES,
  SeaMarketInteractId,
  TEA_YARD_INTERACTABLES,
  TeaYardInteractId,
} from './expansionData';
import {
  DepthSortableProp,
  drawExpansionPromptAt,
  drawFloorDropShadow,
  drawSoftPixelShadow,
  ExpansionEnvState,
  renderDepthSortedProps,
  renderExpansionParticles,
} from './expansionHelpers';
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
  drawStreetLaneExitMarker,
} from './nextAreaRenderer';
import { mixPhaseNum, mixPhaseRgb, rgbaStr, rgbStr } from './pixelRenderer';
import { drawCachedLayer, drawRadialGlowSprite } from './renderCache';
import { Particle, PlayerState, SuanniaoPetState } from './types';

// ============================================================================
// 4. Misty Lighthouse Island (迷雾灯塔岛 — 512x384 HIRES)
// ============================================================================

function drawLighthouseWaterAndTerrain(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const isRainy = env.weather === 'rainy';

  const seaAbyss = rgbStr(
    mixPhaseRgb(light.weights, [26, 74, 114], [30, 84, 128], [40, 56, 98], [14, 28, 56])
  );
  const seaDeep = rgbStr(
    mixPhaseRgb(light.weights, [36, 98, 142], [42, 112, 160], [58, 78, 122], [18, 40, 74])
  );
  const seaMid = rgbStr(
    mixPhaseRgb(light.weights, [56, 134, 180], [64, 150, 198], [92, 106, 146], [28, 60, 102])
  );
  const seaShallow = rgbStr(
    mixPhaseRgb(light.weights, [86, 170, 208], [96, 184, 222], [122, 136, 168], [42, 82, 126])
  );
  const foamCol = rgbStr(
    mixPhaseRgb(light.weights, [216, 244, 252], [232, 250, 255], [248, 214, 182], [136, 172, 218])
  );
  const crestHi = rgbStr(
    mixPhaseRgb(light.weights, [242, 252, 255], [255, 255, 255], [255, 232, 196], [176, 208, 245])
  );
  const skyShimmerCol = rgbaStr(
    mixPhaseRgb(light.weights, [255, 238, 188], [255, 250, 218], [255, 178, 108], [194, 220, 255]),
    isRainy ? 0.14 : 0.42
  );

  // 1. Multi-layered dynamic open ocean & coastal depth bands
  hpx(ctx, 0, 0, HI_W, HI_H, seaAbyss);
  hpx(ctx, 0, 28, HI_W, HI_H - 28, seaDeep);
  hBlob(ctx, 256, 200, 236, 168, seaMid);
  hBlob(ctx, 256, 198, 212, 150, seaShallow);

  // Undulating deep-swell bands drifting smoothly across open water
  for (let sy = 12; sy < HI_H; sy += 24) {
    const swellShift = Math.round(Math.sin(timeSec * 1.35 + sy * 0.14) * 14);
    const bandAlpha = 0.08 + 0.04 * Math.sin(timeSec * 1.1 + sy * 0.2);
    ctx.fillStyle = `rgba(176, 228, 248, ${bandAlpha.toFixed(3)})`;
    ctx.fillRect(10 + swellShift, sy, 130, 5);
    ctx.fillRect(370 - swellShift, sy + 10, 130, 5);
  }

  // Subtle submerged dark reef & gently swaying kelp fronds under turquoise shallows
  hBlob(ctx, 112, 284, 34, 16, 'rgba(18, 52, 66, 0.28)');
  hBlob(ctx, 398, 148, 30, 14, 'rgba(18, 52, 66, 0.28)');
  hBlob(ctx, 360, 298, 38, 16, 'rgba(18, 52, 66, 0.26)');
  for (const [kx, ky] of [
    [98, 284],
    [114, 288],
    [392, 146],
    [408, 152],
    [352, 296],
    [368, 302],
  ] as const) {
    const kelpSway = Math.round(Math.sin(timeSec * 2.3 + kx * 0.09) * 2);
    hpx(ctx, kx, ky - 4, 3, 10, 'rgba(26, 84, 72, 0.42)');
    hpx(ctx, kx + kelpSway, ky - 10, 3, 7, 'rgba(38, 108, 86, 0.45)');
  }

  // Distant misty sea skerries on northern horizon with animated surf lines
  const skerryAlpha = mixPhaseNum(light.weights, 0.44, 0.38, 0.48, 0.62);
  ctx.fillStyle = `rgba(28, 52, 72, ${skerryAlpha.toFixed(2)})`;
  ctx.fillRect(24, 14, 34, 16);
  ctx.fillRect(32, 6, 18, 10);
  ctx.fillRect(434, 16, 42, 18);
  ctx.fillRect(444, 8, 22, 10);
  const distantSurf = Math.round(Math.sin(timeSec * 2.1) * 1);
  hpx(ctx, 20, 30 + distantSurf, 42, 2, foamCol);
  hpx(ctx, 430, 34 - distantSurf, 50, 2, foamCol);

  // Animated sun / sunset / moon shimmer column across eastern open water
  for (let sy = 44; sy < 356; sy += 9) {
    if (sy > 84 && sy < 326) continue;
    const wobble = Math.round(Math.sin(timeSec * 3.2 + sy * 0.22) * 8);
    const barW = 14 + Math.round((Math.sin(timeSec * 4.4 + sy * 0.35) + 1) * 9);
    hpx(ctx, 382 + wobble, sy, barW, 2, skyShimmerCol);
  }
  for (let sy = 100; sy < 330; sy += 11) {
    const wobble = Math.round(Math.sin(timeSec * 3.0 + sy * 0.24) * 5);
    const barW = 10 + Math.round((Math.cos(timeSec * 4.0 + sy * 0.31) + 1) * 6);
    hpx(ctx, 456 + wobble, sy, barW, 2, skyShimmerCol);
  }

  // Dynamic rotating lighthouse beacon glints skimming over the open ocean waves
  const beamAngle = timeSec * 0.85;
  for (const dirSign of [1, -1] as const) {
    const a = beamAngle + (dirSign === -1 ? Math.PI : 0);
    for (let step = 135; step <= 235; step += 24) {
      const gx = Math.round(256 + Math.cos(a) * step);
      const gy = Math.round(38 + Math.sin(a) * (step * 0.44));
      if (gx < 10 || gx > HI_W - 22 || gy < 8 || gy > HI_H - 12) continue;
      if (gx > 68 && gx < 438 && gy > 60 && gy < 330) continue;
      const shimmer = Math.round(Math.sin(timeSec * 6 + step) * 2);
      hpx(ctx, gx - 6 + shimmer, gy, 12, 2, 'rgba(255, 240, 162, 0.56)');
      hpx(ctx, gx - 3 - shimmer, gy + 3, 6, 1, 'rgba(255, 252, 214, 0.45)');
    }
  }

  // Dual-parallax rolling pixel wave crests & sparkling caustic glints across sea border
  for (let wy = 14; wy < 372; wy += 18) {
    const rowDir = wy % 36 === 14 ? 1 : -1;
    const rowShift = Math.floor(timeSec * (rowDir > 0 ? 13 : 9)) % 48;
    for (let wx = 12 + ((wy * 7) % 36); wx < 498; wx += 48) {
      const pxX = wx + (rowDir > 0 ? rowShift % 16 : -(rowShift % 14));
      if (pxX > 66 && pxX < 442 && wy > 58 && wy < 334) continue;
      if (pxX < 6 || pxX > HI_W - 22) continue;
      const crestPhase = Math.sin(timeSec * 2.6 + wx * 0.08 + wy * 0.11);
      if (crestPhase > -0.35) {
        const wLen = crestPhase > 0.45 ? 16 : 11;
        hpx(ctx, pxX, wy, wLen, 2, foamCol);
        hpx(ctx, pxX + 2, wy + 2, Math.max(4, wLen - 6), 1, 'rgba(20, 56, 86, 0.32)');
        if (!isRainy && crestPhase > 0.68) {
          hpx(ctx, pxX + Math.floor(wLen / 2) - 1, wy - 1, 3, 2, crestHi);
        }
      }
    }
  }

  // Animated cliff sea-spray mist puffs along western basalt rocks & shimmering pier water shadow
  for (let s = 0; s < 4; s++) {
    const sprayLife = (timeSec * 0.9 + s * 0.25) % 1;
    const sx = 60 - Math.round(sprayLife * 10);
    const sy = 142 + s * 10 - Math.round(sprayLife * 6);
    ctx.fillStyle = `rgba(235, 250, 255, ${(0.55 * (1 - sprayLife)).toFixed(2)})`;
    ctx.fillRect(sx, sy, 6, 4);
  }
  for (let py = 244; py < 270; py += 5) {
    const wob = Math.round(Math.sin(timeSec * 3.8 + py * 0.35) * 3);
    hpx(ctx, 370 + wob, py, 64, 2, 'rgba(18, 42, 62, 0.24)');
  }

  // Animated raindrop concentric rings on sea surface during rainy weather
  if (isRainy) {
    for (let r = 0; r < 6; r++) {
      const cyc = (timeSec * 1.4 + r * 0.37) % 1;
      const rx = r < 3 ? 28 + r * 20 : 458 + (r - 3) * 16;
      const ry = 74 + ((r * 59) % 240);
      const rad = Math.round(3 + cyc * 9);
      ctx.strokeStyle = `rgba(218, 242, 255, ${(0.5 * (1 - cyc)).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rad, Math.max(2, Math.round(rad * 0.45)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 2. Three-stage breathing coastal surf & wet-tide wash around island contour
  const tideCycle = Math.sin(timeSec * 1.9);
  const surfOuter = Math.round(tideCycle * 2.0);
  const surfInner = Math.round(Math.sin(timeSec * 1.9 - 0.8) * 1.5);
  hBlob(ctx, 256, 198, 200 + surfOuter, 144 + surfOuter, 'rgba(220, 246, 255, 0.28)');
  hBlob(ctx, 256, 196, 195 + surfInner, 140 + surfInner, foamCol);
  // Lacy south-cove surf waves washing gently up the golden beach
  for (let sx = 176; sx <= 336; sx += 26) {
    const waveY = 334 + Math.round(Math.sin(timeSec * 2.4 + sx * 0.06) * 2);
    hpx(ctx, sx, waveY, 16, 2, crestHi);
  }

  // 3. Cached Island Rock Rim, Sandy Cove, Coastal Meadow, Flagstones, Spiral Steps & Cove Boardwalk
  drawCachedLayer(
    ctx,
    'lighthouse_island_static',
    HI_W,
    HI_H,
    'v3',
    (offCtx) => {
      // Stratified basalt rock island rim (wet dark skirt -> dry slate -> sunlit ledge)
      hBlob(offCtx, 256, 196, 191, 136, '#2D3538');
      hBlob(offCtx, 256, 195, 188, 133, '#444E52');
      hBlob(offCtx, 256, 192, 184, 129, '#626D72');
      hBlob(offCtx, 256, 190, 179, 124, '#7E8A8F');

      // Craggy basalt boulder notches & miniature turquoise tide-pools on coastal shelf
      for (const [rx, ry, rw, rh] of [
        [82, 172, 18, 12],
        [406, 146, 20, 12],
        [98, 258, 22, 12],
        [394, 272, 22, 14],
        [154, 88, 24, 12],
        [342, 86, 24, 12],
      ] as const) {
        hRect(offCtx, rx, ry, rw, rh, '#5A656A', '#2D3538');
        hpx(offCtx, rx + 2, ry + 1, rw - 6, 3, '#97A3A8');
      }
      // Coastal tide-pool glints on lower basalt shelves
      hBlob(offCtx, 108, 260, 8, 4, '#3D89A8');
      hpx(offCtx, 105, 259, 4, 1, '#98DCF2');
      hBlob(offCtx, 404, 148, 7, 3, '#3D89A8');
      hpx(offCtx, 401, 147, 3, 1, '#98DCF2');

      // Golden sandy southern beach cove with wet-sand shoreline gradient (y: 274..338)
      hBlob(offCtx, 256, 306, 118, 34, '#AF9263');
      hBlob(offCtx, 256, 301, 106, 29, '#CFB684');
      hBlob(offCtx, 256, 295, 92, 24, '#E7D2A4');
      hBlob(offCtx, 256, 290, 74, 16, '#F2E1BA');
      // Tide-washed starfish, scallop shells & driftwood log on sandy cove
      hpx(offCtx, 178, 314, 5, 4, '#E86C52');
      hpx(offCtx, 180, 312, 1, 8, '#E86C52');
      hpx(offCtx, 176, 315, 9, 2, '#E86C52');
      hpx(offCtx, 318, 310, 5, 4, '#FFF2DA');
      hpx(offCtx, 319, 311, 3, 2, '#F0B6C2');
      hpx(offCtx, 206, 326, 4, 3, '#F4CBD6');
      hRect(offCtx, 316, 294, 24, 6, '#9B7650', '#4A341F'); // bleached driftwood
      hpx(offCtx, 318, 295, 18, 2, '#C9A87D');

      // Wind-swept multi-layered Stardew coastal meadow plateau
      hBlob(offCtx, 256, 183, 174, 117, '#3E6E37');
      hBlob(offCtx, 256, 181, 171, 114, '#4E8444');
      hBlob(offCtx, 256, 178, 152, 98, '#5E9850');
      hBlob(offCtx, 256, 172, 116, 74, '#6DA95A');
      hBlob(offCtx, 256, 166, 74, 46, '#7CB866');

      // Hand-pixelated grass blade edges & organic turf mottling
      for (let gx = 104; gx <= 406; gx += 18) {
        const gyTop = 76 + Math.round(Math.abs(gx - 256) * 0.22);
        const gyBot = 278 - Math.round(Math.abs(gx - 256) * 0.16);
        hpx(offCtx, gx, gyTop, 4, 4, '#4E8444');
        hpx(offCtx, gx + 1, gyTop - 2, 2, 3, '#6DA95A');
        if (gx < 180 || gx > 332) {
          hpx(offCtx, gx, gyBot, 4, 4, '#4E8444');
          hpx(offCtx, gx + 1, gyBot + 3, 2, 2, '#3E6E37');
        }
      }
      for (const [mx, my, col] of [
        [146, 188, '#538B47'],
        [334, 146, '#538B47'],
        [182, 244, '#79B664'],
        [324, 248, '#79B664'],
        [296, 118, '#538B47'],
        [140, 224, '#79B664'],
      ] as const) {
        hBlob(offCtx, mx, my, 18, 9, col);
      }

      // Dressed granite & slate flagstone plaza + south cove walkway + east pier path + west cliff path
      const flagstones: ReadonlyArray<readonly [number, number, number, number, number]> = [
        // Lighthouse front plaza (y: 138..172)
        [214, 140, 26, 14, 0],
        [242, 140, 28, 14, 1],
        [272, 140, 26, 14, 2],
        [218, 156, 24, 14, 2],
        [244, 156, 26, 14, 0],
        [272, 156, 22, 14, 1],
        // Main south stone avenue to cove boardwalk
        [240, 174, 30, 15, 1],
        [242, 192, 26, 15, 0],
        [238, 210, 32, 15, 2],
        [242, 228, 26, 15, 1],
        [240, 246, 30, 15, 0],
        [243, 264, 26, 15, 2],
        [240, 282, 30, 15, 1],
        [243, 300, 26, 14, 0],
        // East stone path branching to bay fishing pier
        [276, 208, 26, 15, 0],
        [305, 210, 28, 15, 2],
        [336, 212, 26, 15, 1],
        // West stone path curving past spiral steps to sea cliff overlook
        [182, 146, 28, 14, 1],
        [154, 140, 26, 14, 0],
        [136, 128, 22, 14, 2],
      ];
      for (const [sx, sy, sw, sh, tone] of flagstones) {
        const bodyCol = tone === 0 ? '#909BA0' : tone === 1 ? '#838E93' : '#9BA6AB';
        // Drop shadow & mortar bed
        hpx(offCtx, sx + 1, sy + 1, sw, sh, '#3D464A');
        // Chamfered stone slab body (cut corners for Stardew organic feel)
        hpx(offCtx, sx + 1, sy, sw - 2, sh - 2, bodyCol);
        hpx(offCtx, sx, sy + 1, sw, sh - 4, bodyCol);
        // Sunlit top bevel & side catchlight
        hpx(offCtx, sx + 2, sy, sw - 5, 2, '#CFD8DC');
        hpx(offCtx, sx, sy + 2, 2, sh - 6, '#B8C3C8');
        // Bottom bevel & weathered stone crack / moss speck
        hpx(offCtx, sx + 2, sy + sh - 4, sw - 4, 2, '#5C666B');
        if ((sx + sy) % 3 === 0) {
          hpx(offCtx, sx + 6, sy + 5, 5, 1, '#5C666B');
          hpx(offCtx, sx + 10, sy + 6, 3, 1, '#5C666B');
        }
        if ((sx + tone) % 2 === 0) {
          hpx(offCtx, sx + 2, sy + sh - 5, 6, 2, '#4E8444');
        }
      }

      // Southern Cove Weathered Driftwood Boardwalk leading straight down to moored boat (x: 236..276, y: 314..338)
      hpx(offCtx, 236, 314, 40, 25, '#3E2311');
      hpx(offCtx, 239, 315, 4, 23, '#61381C'); // left under-beam
      hpx(offCtx, 269, 315, 4, 23, '#61381C'); // right under-beam
      for (let py = 315; py <= 333; py += 6) {
        const plankCol = py % 12 === 3 ? '#B67D4B' : '#A46D3E';
        hpx(offCtx, 237, py, 38, 5, plankCol);
        hpx(offCtx, 237, py, 38, 1, '#DDA46B');
        hpx(offCtx, 240, py + 2, 2, 1, '#4A311D'); // iron nail left
        hpx(offCtx, 270, py + 2, 2, 1, '#4A311D'); // iron nail right
      }

      // Detailed Curved Spiral Stone Steps wrapping west side of tower plinth (x: 168..214, y: 112..168)
      // Curved ashlar cheek-wall & mossy stepped plinth
      hRect(offCtx, 168, 114, 46, 54, '#6A7478', '#30373B');
      hpx(offCtx, 170, 116, 42, 4, '#9DA8AD');
      // 7 stepped curved stone treads ascending around the tower base
      for (let i = 0; i < 7; i++) {
        const sy = 120 + i * 6;
        const inset = Math.max(0, 3 - Math.floor(i / 2));
        hpx(offCtx, 173 + inset, sy, 36 - inset, 5, '#4A5257');
        hpx(offCtx, 173 + inset, sy, 35 - inset, 4, i % 2 === 0 ? '#A8B3B8' : '#9AA5AA');
        hpx(offCtx, 174 + inset, sy, 32 - inset, 1, '#DCE5E8');
        if (i % 3 === 1) {
          hpx(offCtx, 174 + inset, sy + 3, 5, 2, '#4E8444'); // moss on corner tread
        }
      }
      // Wrought-iron safety posts & sagging chain along stair edge
      for (const py of [112, 134, 156]) {
        hpx(offCtx, 166, py, 5, 12, '#242A2E');
        hpx(offCtx, 167, py, 2, 3, '#72808A'); // iron cap glint
      }
      hpx(offCtx, 168, 122, 2, 12, '#465056');
      hpx(offCtx, 169, 130, 2, 6, '#5D6870');
      hpx(offCtx, 168, 144, 2, 12, '#465056');
      hpx(offCtx, 169, 150, 2, 6, '#5D6870');
      // Small carved stone bollard beside stair landing
      hRect(offCtx, 162, 158, 10, 10, '#7E888D', '#2D3438');
      hpx(offCtx, 164, 160, 6, 4, '#FFE588');

      // Coastal pebbles & clover patches scattered organically
      for (const [px, py, pal] of [
        [168, 294, 0],
        [336, 296, 2],
        [124, 212, 1],
        [350, 138, 3],
        [172, 92, 0],
        [292, 266, 2],
        [218, 286, 1],
      ] as const) {
        drawHiResRiverPebble(offCtx, px, py, 3, 2, pal, false);
      }
      drawHiResCloverCluster(offCtx, 152, 232);
      drawHiResCloverCluster(offCtx, 314, 152);
      drawHiResCloverCluster(offCtx, 206, 256);
      drawHiResCloverCluster(offCtx, 292, 182);
    }
  );

  // Swaying coastal wildflowers, sea-grass tufts, shrubs & ferns
  const flowerList: ReadonlyArray<readonly [number, number, FlowerVariant]> = [
    [138, 198, 'pink_campion'],
    [156, 266, 'bluebell'],
    [328, 254, 'daisy'],
    [336, 120, 'buttercup'],
    [194, 92, 'lavender'],
    [310, 182, 'pink_campion'],
    [298, 122, 'bluebell'],
    [196, 280, 'daisy'],
  ];
  for (const [fx, fy, v] of flowerList) {
    const sway = Math.sin(timeSec * 2.4 + fx * 0.05) > 0.4 ? 1 : 0;
    drawHiResWildflower(ctx, fx, fy, v, sway);
  }
  for (const [gx, gy, br] of [
    [118, 246, true],
    [146, 172, false],
    [314, 268, true],
    [346, 166, false],
    [206, 192, true],
    [292, 248, false],
    [164, 108, true],
  ] as const) {
    const sway = Math.sin(timeSec * 2.6 + gx * 0.04) > 0.35 ? 1 : 0;
    drawHiResGrassTuft(ctx, gx, gy, sway, br);
  }
  const fSway = Math.sin(timeSec * 2.2) > 0.4 ? 1 : 0;
  drawHiResFernCluster(ctx, 118, 176, fSway);
  drawHiResFernCluster(ctx, 336, 102, -fSway);
  drawHiResShrubCluster(ctx, 163, 56, 8, 4, true);
}

function drawLighthouseSeaCliff(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 2.2..4.2 (70..134), y: 2.5..5.0 (80..160)
  const edgeCol = highlighted ? '#FFE169' : '#2C3237';
  hBlob(ctx, 102, 161, 38, 10, 'rgba(16, 22, 28, 0.38)');

  // Craggy stratified basalt bluff with weathered stone fissures
  hRect(ctx, 70, 82, 64, 78, '#5E686E', edgeCol);
  hpx(ctx, 72, 100, 60, 14, '#707B82');
  hpx(ctx, 74, 118, 56, 16, '#50585E');
  hpx(ctx, 72, 138, 60, 18, '#41494E');
  // Sunlit cliff ridge steps & vertical rock cracks
  hpx(ctx, 74, 100, 52, 3, '#97A3AA');
  hpx(ctx, 84, 116, 40, 2, '#869299');
  hpx(ctx, 90, 106, 2, 24, '#363D42');
  hpx(ctx, 114, 122, 2, 28, '#363D42');

  // Lush coastal meadow turf overhanging cliff crest + hanging sea-ivy vines
  hpx(ctx, 72, 82, 60, 18, '#4E8444');
  hpx(ctx, 76, 82, 52, 8, '#72B05D');
  hpx(ctx, 82, 96, 6, 12, '#3F7238');
  hpx(ctx, 84, 98, 2, 8, '#629E52');
  hpx(ctx, 112, 95, 5, 10, '#3F7238');

  // Weathered timber cliffside overlook fence & resting bench
  hpx(ctx, 74, 76, 54, 4, '#7D4E2B');
  hpx(ctx, 76, 76, 50, 2, '#B67A4A');
  for (const pxX of [75, 92, 109, 124]) {
    hpx(ctx, pxX, 74, 4, 12, '#593318');
    hpx(ctx, pxX + 1, 74, 2, 4, '#A46A3C');
  }
  hRect(ctx, 88, 86, 26, 9, '#9C6236', '#3A1E0C');
  hpx(ctx, 90, 87, 22, 3, '#C78A52');

  // Wind-sculpted coastal pine rising behind west cliff crest
  drawHiResPineTree(ctx, 48, 54, timeSec);

  // Two animated perched white seagulls (bobbing gently in sea breeze)
  const gullBob1 = Math.sin(timeSec * 2.8) > 0.45 ? 1 : 0;
  const gullBob2 = Math.sin(timeSec * 2.5 + 1.6) > 0.5 ? 1 : 0;
  hpx(ctx, 118, 72 + gullBob1, 8, 5, '#E4EAF0');
  hpx(ctx, 120, 71 + gullBob1, 5, 4, '#FFFFFF');
  hpx(ctx, 126, 72 + gullBob1, 3, 2, '#F2B838');
  hpx(ctx, 78, 70 + gullBob2, 7, 4, '#E4EAF0');
  hpx(ctx, 79, 69 + gullBob2, 4, 3, '#FFFFFF');
  hpx(ctx, 76, 70 + gullBob2, 2, 2, '#F2B838');
}

function drawLighthouseTower(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  isLit: boolean,
  highlighted: boolean
) {
  // Collider: x: 6.6..9.4 (211..301), y: 2.0..4.4 (64..141)
  const cx = 256;
  const baseY = 141;
  const outlineCol = highlighted ? '#FFE169' : '#2C3237';

  // Ground drop shadow
  hBlob(ctx, cx + 4, baseY + 2, 49, 12, 'rgba(14, 20, 26, 0.40)');

  // 1. Heavy dressed granite octagonal base plinth (y: 111..141)
  hRect(ctx, cx - 44, baseY - 30, 88, 30, '#727B80', outlineCol);
  hpx(ctx, cx - 42, baseY - 28, 84, 4, '#A8B2B8'); // top plinth coping bevel
  // Stepped corner stone buttresses (left/right)
  hRect(ctx, cx - 44, baseY - 24, 12, 24, '#818B90', '#384044');
  hRect(ctx, cx + 32, baseY - 24, 12, 24, '#5E666B', '#384044');
  // Dressed masonry block seams across base plinth
  for (let by = baseY - 23; by < baseY - 4; by += 6) {
    const shift = (((by - (baseY - 23)) / 6) % 2) * 8;
    for (let bx = cx - 30 + shift; bx < cx + 28; bx += 16) {
      hpx(ctx, bx, by, 13, 4, (bx + by) % 5 === 0 ? '#8B959A' : '#7C868B');
      hpx(ctx, bx + 1, by, 10, 1, '#B3BDC2');
    }
  }
  // Lush coastal ivy creeping up left plinth corner & granite sill
  hpx(ctx, cx - 41, baseY - 26, 7, 17, '#467D3E');
  hpx(ctx, cx - 39, baseY - 24, 4, 11, '#6BA858');
  hpx(ctx, cx - 34, baseY - 11, 6, 7, '#538C48');

  // Recessed arched keeper's oak door + keystone arch + brass lantern & flowerpot
  hRect(ctx, cx - 15, baseY - 26, 30, 26, '#4B5358', '#262C30');
  hpx(ctx, cx - 4, baseY - 28, 8, 4, '#AEB7BC'); // granite arch keystone
  hRect(ctx, cx - 11, baseY - 22, 22, 22, '#7A4320', '#2E1609');
  for (let dx = cx - 6; dx <= cx + 6; dx += 6) {
    hpx(ctx, dx, baseY - 20, 1, 18, '#4E2912'); // vertical oak plank seams
  }
  hpx(ctx, cx - 9, baseY - 19, 18, 3, '#A86638');
  hpx(ctx, cx - 9, baseY - 14, 7, 2, '#2B3036'); // wrought-iron strap hinge
  hpx(ctx, cx - 9, baseY - 7, 7, 2, '#2B3036');
  hpx(ctx, cx + 6, baseY - 11, 3, 3, '#F2C14E'); // brass ring handle
  // Small doorway porch lantern + red geranium flower box beside plinth door
  const doorGlow = isLit ? '#FFE57F' : '#AFCBD9';
  hRect(ctx, cx + 16, baseY - 20, 6, 8, doorGlow, '#242A2E');
  hRect(ctx, cx - 28, baseY - 9, 11, 9, '#9C5C32', '#3B1E0D');
  hpx(ctx, cx - 27, baseY - 13, 9, 4, '#568E49');
  hpx(ctx, cx - 26, baseY - 14, 3, 3, '#E84D4A');
  hpx(ctx, cx - 21, baseY - 13, 3, 3, '#F06A66');

  // 2. Tapering cylindrical whitewashed & crimson-striped masonry tower shaft (y: 59..111)
  hRect(ctx, cx - 34, baseY - 56, 68, 28, '#EDE8DB', outlineCol);
  hRect(ctx, cx - 30, baseY - 82, 60, 28, '#EDE8DB', outlineCol);

  // Cylindrical 4-tone shading across lower & upper shaft
  hpx(ctx, cx - 32, baseY - 54, 16, 24, '#FFFDF7');
  hpx(ctx, cx + 16, baseY - 54, 16, 24, '#C4BEB0');
  hpx(ctx, cx - 28, baseY - 80, 14, 26, '#FFFDF7');
  hpx(ctx, cx + 14, baseY - 80, 14, 26, '#C4BEB0');

  // Bold crimson lighthouse stripes with cylindrical highlights & subtle masonry flecks
  hpx(ctx, cx - 32, baseY - 45, 64, 11, '#BA362F');
  hpx(ctx, cx - 32, baseY - 45, 16, 11, '#DE544B');
  hpx(ctx, cx + 16, baseY - 45, 16, 11, '#8F2620');
  hpx(ctx, cx - 28, baseY - 72, 56, 12, '#BA362F');
  hpx(ctx, cx - 28, baseY - 72, 14, 12, '#DE544B');
  hpx(ctx, cx + 14, baseY - 72, 14, 12, '#8F2620');

  // Subtle horizontal brick/plaster texture lines
  for (const ty of [baseY - 52, baseY - 37, baseY - 78, baseY - 62]) {
    hpx(ctx, cx - 18, ty, 10, 1, 'rgba(80, 68, 58, 0.22)');
    hpx(ctx, cx + 4, ty + 2, 12, 1, 'rgba(80, 68, 58, 0.22)');
  }

  // Two brass-rimmed round porthole windows (glowing warm gold when lit)
  const portGlass = isLit ? '#FFE078' : '#7BC2E3';
  for (const py of [baseY - 43, baseY - 69]) {
    hBlob(ctx, cx, py, 6, 6, '#6E4C1B');
    hBlob(ctx, cx, py, 5, 5, '#D9A74A');
    hBlob(ctx, cx, py, 3, 3, portGlass);
    hpx(ctx, cx - 1, py - 1, 2, 2, '#FFFCE8');
  }

  // Vertical cast-iron maintenance ladder climbing up right side of shaft
  hpx(ctx, cx + 21, baseY - 79, 2, 48, '#343C42');
  hpx(ctx, cx + 27, baseY - 79, 2, 48, '#343C42');
  for (let ry = baseY - 77; ry < baseY - 33; ry += 6) {
    hpx(ctx, cx + 22, ry, 6, 1, '#58646E');
  }

  // 3. Stepped granite corbels & wrought-iron circular gallery catwalk (y: 42..59)
  for (let bx = cx - 34; bx <= cx + 28; bx += 12) {
    hpx(ctx, bx, baseY - 85, 6, 5, '#6C757A');
    hpx(ctx, bx + 1, baseY - 85, 4, 2, '#AAB3B8');
  }
  hRect(ctx, cx - 39, baseY - 90, 78, 7, '#2E363D', '#161A1E');
  hpx(ctx, cx - 37, baseY - 89, 74, 2, '#56626C');
  for (let rx = cx - 35; rx <= cx + 35; rx += 8) {
    hpx(ctx, rx, baseY - 98, 2, 8, '#23292E');
  }
  hpx(ctx, cx - 37, baseY - 99, 74, 2, '#6A7782'); // catwalk top handrail

  // 4. Glass Fresnel lantern room + animated rotating lens prism & dual beacon beams (y: 28..51)
  hRect(ctx, cx - 24, baseY - 113, 48, 23, '#293238', '#15191D');
  hpx(ctx, cx - 20, baseY - 111, 40, 19, isLit ? '#FFE57A' : '#BCE2F2');
  // Bright interior Fresnel lens optics sliding subtly with beacon rotation
  const lensShift = Math.round(Math.cos(timeSec * 0.85) * 8);
  hpx(ctx, cx - 6 + lensShift, baseY - 109, 12, 15, '#FFF7BA');
  hpx(ctx, cx - 3 + lensShift, baseY - 107, 6, 11, '#FFFFFF');
  // Crisp iron window mullions
  for (const mx of [cx - 10, cx, cx + 10]) {
    hpx(ctx, mx - 1, baseY - 111, 2, 19, '#293238');
  }
  hpx(ctx, cx - 20, baseY - 102, 40, 2, '#293238');

  // Sweeping dual-cone volumetric beacon light beams
  const beamCoreAlpha = isLit ? 0.24 + Math.sin(timeSec * 2.2) * 0.05 : 0.09;
  const beamAngle = timeSec * 0.85;
  ctx.save();
  for (const dirSign of [1, -1] as const) {
    const a = beamAngle + (dirSign === -1 ? Math.PI : 0);
    ctx.fillStyle = `rgba(255, 236, 148, ${beamCoreAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 102);
    ctx.lineTo(cx + Math.cos(a - 0.16) * 260, baseY - 102 + Math.sin(a - 0.16) * 105);
    ctx.lineTo(cx + Math.cos(a + 0.16) * 260, baseY - 102 + Math.sin(a + 0.16) * 105);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 5. Ribbed red-copper cupola dome, brass finial & weathervane (y: 6..28 — framed inside viewport)
  hRect(ctx, cx - 27, baseY - 117, 54, 6, '#9E2B25', '#421210');
  hpx(ctx, cx - 23, baseY - 122, 46, 5, '#C23D36');
  hpx(ctx, cx - 17, baseY - 125, 34, 4, '#D9534B');
  hpx(ctx, cx - 9, baseY - 128, 18, 3, '#EC7068');
  // Brass spire & oscillating wind vane
  hpx(ctx, cx - 2, baseY - 135, 4, 7, '#E8BA4E');
  hpx(ctx, cx - 4, baseY - 132, 8, 2, '#F7D774');
  const vaneOffset = Math.sin(timeSec * 1.8) > 0 ? 1 : -1;
  hpx(ctx, cx - 5 + vaneOffset * 2, baseY - 136, 10, 2, '#D9A74A');
}

function drawLighthouseBayPier(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  isLit: boolean,
  highlighted: boolean
) {
  // Collider: x: 11.4..13.8 (365..442), y: 6.2..8.2 (198..262)
  const edgeCol = highlighted ? '#FFE169' : '#3A200E';

  // Barnacle-encrusted timber pilings standing in shimmering bay water
  for (const pxX of [370, 400, 430]) {
    hRect(ctx, pxX, 236, 9, 28, '#543018', '#261308');
    hpx(ctx, pxX + 2, 238, 3, 24, '#7D4B28');
    hpx(ctx, pxX + 1, 253, 7, 4, '#4B7D3E'); // tide moss & barnacles
    const lapShift = Math.round(Math.sin(timeSec * 2.8 + pxX) * 1.5);
    hpx(ctx, pxX - 3 + lapShift, 261, 15, 2, 'rgba(218, 246, 255, 0.72)');
  }

  // Pier shadow over shallow bay water
  hpx(ctx, 366, 242, 76, 8, 'rgba(12, 26, 40, 0.36)');

  // Weathered silvered-oak pier deck with staggered woodgrain planks & iron nails
  hRect(ctx, 364, 198, 78, 46, '#875530', edgeCol);
  for (let py = 201; py < 241; py += 7) {
    const col = py % 14 === 5 ? '#AE7345' : '#9E663B';
    hpx(ctx, 366, py, 74, 5, col);
    hpx(ctx, 366, py, 74, 1, '#D59C68');
    hpx(ctx, 370, py + 2, 2, 1, '#3D2618'); // iron rivet left
    hpx(ctx, 434, py + 2, 2, 1, '#3D2618'); // iron rivet right
    hpx(ctx, 396 + (py % 5) * 4, py + 2, 1, 3, '#6B3F1F'); // plank join seam
  }

  // Timber curbing & mooring bollards with coiled rope
  hpx(ctx, 364, 196, 76, 4, '#593318');
  hpx(ctx, 366, 197, 72, 2, '#B57B4A');
  hRect(ctx, 428, 195, 10, 12, '#693B1E', '#291408');
  hpx(ctx, 429, 201, 8, 3, '#D6AF74');

  // Wooden tackle crate with brass clasp & galvanized bait bucket with silver fish tail
  hRect(ctx, 369, 203, 19, 16, '#BA7F4B', '#4A2811');
  hpx(ctx, 371, 205, 15, 4, '#D9A16C');
  hpx(ctx, 377, 211, 4, 3, '#E8BA4E');
  hRect(ctx, 392, 208, 12, 12, '#6C808C', '#2B363D');
  hpx(ctx, 394, 209, 8, 3, '#9EB2BF');
  hpx(ctx, 397, 205, 4, 4, '#DCE6EE'); // fish tail peeking out

  // Leaning bamboo fishing rod extending over bay water + bobbing float & concentric ripples
  hpx(ctx, 422, 182, 3, 28, '#5E381E');
  hpx(ctx, 425, 182, 22, 2, '#DEC58F');
  hpx(ctx, 446, 184, 1, 26, 'rgba(235, 248, 255, 0.80)');
  const bobY = 210 + Math.round(Math.sin(timeSec * 3.2) * 1.5);
  hpx(ctx, 445, bobY, 3, 3, '#E84A4A');
  hpx(ctx, 445, bobY + 3, 3, 1, '#FFFFFF');
  const ringR = 4 + Math.round(((timeSec * 2) % 1) * 5);
  ctx.strokeStyle = 'rgba(220, 246, 255, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(446, bobY + 4, ringR, Math.max(2, Math.round(ringR * 0.45)), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Pier storm lantern post
  hpx(ctx, 411, 174, 4, 30, '#4F2D17');
  hpx(ctx, 411, 174, 10, 3, '#693B1E');
  const lGlow = isLit
    ? Math.sin(timeSec * 5.2) > 0
      ? '#FFE885'
      : '#FFC852'
    : '#B8D8E6';
  hRect(ctx, 412, 177, 10, 11, lGlow, '#2D1D10');
  if (isLit) {
    hpx(ctx, 416, 181, 2, 4, '#FFFFFF');
  }
}

function drawLighthouseMooredBoat(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  isLit: boolean,
  highlighted: boolean
) {
  const bx = 256;
  const by = 352 + Math.round(Math.sin(timeSec * 2.2) * 2);

  // Shimmering wake ripples & hull shadow in cove shallows
  const wakePulse = Math.round(Math.sin(timeSec * 2.4) * 2);
  ctx.strokeStyle = 'rgba(224, 248, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(bx, by + 2, 42 + wakePulse, 12, 0, 0, Math.PI * 2);
  ctx.stroke();

  hBlob(ctx, bx, by + 5, 40, 10, 'rgba(14, 30, 48, 0.36)');
  hBlob(ctx, bx, by, 38, 10, highlighted ? '#FFE169' : '#361B0C');
  hBlob(ctx, bx, by - 1, 35, 8, highlighted ? '#D69458' : '#A46436');
  hBlob(ctx, bx, by - 2, 30, 6, '#C4814D'); // sunlit hull rim strake
  hBlob(ctx, bx, by - 3, 25, 5, '#683B1C'); // dark recessed interior bilge
  // Two cedar rowing benches & tucked wooden oars
  hRect(ctx, bx - 13, by - 7, 7, 9, '#DAA066', '#4E2912');
  hRect(ctx, bx + 6, by - 7, 7, 9, '#DAA066', '#4E2912');
  hpx(ctx, bx - 22, by - 4, 18, 2, '#E6C28A');
  hpx(ctx, bx + 6, by - 1, 18, 2, '#E6C28A');
  // Small brass bow lantern at boat prow
  hRect(ctx, bx + 26, by - 6, 5, 6, isLit ? '#FFE57A' : '#B5D6E3', '#2D1D10');

  // Mooring post on sandy cove boardwalk + slack hemp rope
  hRect(ctx, bx - 44, 326, 9, 16, '#6E3D1E', '#2F160A');
  hpx(ctx, bx - 42, 327, 5, 3, '#BA7D4B');
  hpx(ctx, bx - 37, 336, 14, 2, '#D8B376');
  hpx(ctx, bx - 25, 338, 8, 2, '#C7A064');
}

export function renderLighthouseIslandScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  highlightedSpot: LighthouseIslandInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  const light = resolveEnvWithProgress(env, time);
  const isLit =
    light.warmEveningFactor > 0.25 ||
    env.timeOfDay === 'sunset' ||
    env.timeOfDay === 'night';

  drawLighthouseWaterAndTerrain(ctx, env, time);
  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'pasture', player, env, time);
    drawOutdoorSkyBirdShadows(ctx, 'pasture', env, time);
  });

  const props: DepthSortableProp[] = [
    {
      y: 70.5,
      draw: () =>
        drawLighthouseTower(
          ctx,
          time,
          isLit,
          highlightedSpot === 'lighthouse_tower'
        ),
    },
    {
      y: 80,
      draw: () =>
        drawLighthouseSeaCliff(ctx, time, highlightedSpot === 'sea_cliff'),
    },
    {
      y: 131,
      draw: () =>
        drawLighthouseBayPier(
          ctx,
          time,
          isLit,
          highlightedSpot === 'bay_fishing_spot'
        ),
    },
    {
      y: 179,
      draw: () =>
        drawLighthouseMooredBoat(
          ctx,
          time,
          isLit,
          highlightedSpot === 'return_lake_island'
        ),
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'lighthouse_island', suanniao);

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, time);
  });
  renderExpansionParticles(ctx, particles);
  withLogicalScale(ctx, () => {
    drawCourtyardWeatherAndTime(ctx, env, time, 'pasture');
  });

  // Layered drifting coastal sea mist ribbons across northern horizon & cliff flanks
  const mistA = Math.round((time * 13) % 512);
  const mistB = Math.round((time * 8 + 210) % 512);
  ctx.fillStyle = 'rgba(228, 244, 250, 0.12)';
  ctx.fillRect(mistA - 512, 24, 240, 18);
  ctx.fillRect(mistA, 24, 240, 18);
  ctx.fillStyle = 'rgba(220, 240, 248, 0.08)';
  ctx.fillRect(mistB - 512, 52, 280, 14);
  ctx.fillRect(mistB, 52, 280, 14);

  if (isLit) {
    drawRadialGlowSprite(
      ctx,
      256,
      38,
      104,
      [
        { offset: 0, r: 255, g: 228, b: 130, a: 0.42 },
        { offset: 1, r: 255, g: 192, b: 84, a: 0 },
      ],
      light.warmEveningFactor,
      4
    );
    drawRadialGlowSprite(
      ctx,
      416,
      180,
      58,
      [
        { offset: 0, r: 255, g: 214, b: 114, a: 0.34 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      light.warmEveningFactor,
      3
    );
  }

  if (highlightedSpot) {
    const anchors: Record<LighthouseIslandInteractId, [number, number]> = {
      return_lake_island: [128, 160],
      lighthouse_tower: [128, 18],
      spiral_steps: [95, 56],
      sea_cliff: [51, 36],
      bay_fishing_spot: [204, 86],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = LIGHTHOUSE_ISLAND_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ============================================================================
// 5. Ancient Tea Garden Ruins (古茶园遗迹 — 512x384 HIRES)
// ============================================================================

function drawAncientTeaRuinsTerrain(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const waterDeep = rgbStr(
    mixPhaseRgb(light.weights, [36, 104, 118], [42, 118, 134], [62, 82, 106], [18, 42, 62])
  );
  const waterHi = rgbStr(
    mixPhaseRgb(light.weights, [118, 198, 212], [134, 214, 226], [176, 164, 158], [64, 112, 142])
  );

  drawCachedLayer(
    ctx,
    'ancient_tea_ruins_static',
    HI_W,
    HI_H,
    'v3',
    (offCtx) => {
      // 1. Variegated mossy forest floor, ancient tea-terrace contours & dappled glades
      hpx(offCtx, 0, 0, HI_W, HI_H, '#355F32');
      for (const gl of [
        { x: 148, y: 184, rx: 94, ry: 54, c: '#44763E' },
        { x: 326, y: 212, rx: 98, ry: 56, c: '#497F43' },
        { x: 256, y: 152, rx: 74, ry: 38, c: '#548E4B' },
        { x: 244, y: 266, rx: 66, ry: 34, c: '#4D8446' },
        { x: 86, y: 294, rx: 56, ry: 30, c: '#2E522B' },
      ]) {
        hBlob(offCtx, gl.x, gl.y, gl.rx, gl.ry, gl.c);
      }

      // Subtle terraced old tea-garden soil ridges & mossy earthen steps
      for (const [tx, ty, tw] of [
        [78, 116, 120],
        [312, 124, 126],
        [72, 224, 112],
        [298, 286, 134],
      ] as const) {
        hpx(offCtx, tx, ty, tw, 6, '#2B4E29');
        hpx(offCtx, tx + 2, ty - 2, tw - 4, 4, '#59924F');
      }

      // 2. Stratified Northern Mossy Cliff & Ruined Stone Balustrade (y: 0..70)
      hpx(offCtx, 0, 0, HI_W, 68, '#3B433E');
      hpx(offCtx, 0, 26, HI_W, 34, '#4E5751');
      hpx(offCtx, 0, 56, HI_W, 14, '#2A302C');
      // Overhanging turf edge & hanging vines along top cliff crest
      hpx(offCtx, 0, 0, HI_W, 28, '#3E6E38');
      hpx(offCtx, 0, 4, HI_W, 18, '#538C48');
      for (let gx = 10; gx < HI_W; gx += 16) {
        hpx(offCtx, gx, 24, 6, 6, '#3E6E38');
        if (gx % 48 === 10) {
          hpx(offCtx, gx + 1, 28, 3, 16, '#467D3E');
          hpx(offCtx, gx + 2, 30, 2, 10, '#6BA858');
        }
      }
      // Carved ruined stone balustrade pillars & weathered coping along cliff base
      for (let rx = 12; rx < HI_W; rx += 32) {
        if (rx > 326 && rx < 448) continue; // opening for northern mountain spring pool
        hRect(offCtx, rx, 32, 26, 30, '#626B64', '#2C322E');
        hpx(offCtx, rx + 2, 34, 22, 3, '#8F9991');
        hpx(offCtx, rx + 2, 31, 22, 4, '#4E8444'); // moss cap
        if (rx % 64 === 12) {
          hpx(offCtx, rx + 6, 42, 14, 12, '#4A524C'); // carved recessed stone niche
        }
      }

      // North-east carved stone mountain spring basin (inside north collider x: 340..446, y: 38..72)
      hRect(offCtx, 338, 38, 108, 34, '#5E6862', '#2B312E');
      hpx(offCtx, 342, 40, 100, 3, '#8D9890');
      // Bamboo water spout (惊鹿/引泉竹筒) mounted in cliff stone wall
      hRect(offCtx, 354, 28, 18, 7, '#6D8C46', '#2D421C');
      hpx(offCtx, 356, 29, 14, 2, '#96BA62');

      // 3. West Ancient Ruined Stone Temple Wall & Broken Pillar Arch (x: 0..46)
      hpx(offCtx, 0, 0, 44, HI_H, '#38403B');
      for (let wy = 44; wy < 332; wy += 48) {
        hRect(offCtx, 6, wy, 32, 36, '#656E67', '#2A302C');
        hpx(offCtx, 8, wy + 2, 28, 3, '#96A098');
        hpx(offCtx, 8, wy, 28, 5, '#4E8444');
        // Weathered block joints
        hpx(offCtx, 18, wy + 10, 2, 22, '#414944');
      }
      // Fallen broken stone column drum & mossy rubble beside west wall
      hBlob(offCtx, 28, 274, 12, 7, '#7A827B');
      hpx(offCtx, 20, 271, 16, 3, '#A4ACA5');
      hpx(offCtx, 22, 269, 8, 3, '#4E8444');

      // 4. Ceremonial Stele Plaza & Winding Ancient Slate Flagstones
      const flagstones: ReadonlyArray<readonly [number, number, number, number, number]> = [
        // Stele ceremonial apron (y: 138..172)
        [206, 140, 28, 14, 0],
        [236, 140, 38, 15, 1],
        [276, 140, 28, 14, 2],
        [212, 156, 28, 14, 2],
        [242, 156, 28, 14, 0],
        [272, 156, 28, 14, 1],
        // Center trunk path leading east toward Deep Forest
        [242, 174, 28, 16, 1],
        [244, 194, 30, 18, 0],
        [278, 198, 28, 18, 2],
        [310, 202, 28, 18, 1],
        [342, 204, 26, 18, 0],
        [412, 206, 28, 18, 2],
        [444, 202, 28, 18, 1],
        [476, 206, 28, 18, 0],
        // Branch paths to North & South Ancient Tea Trees
        [212, 202, 28, 16, 2],
        [182, 206, 26, 16, 0],
        [162, 184, 26, 16, 1],
        [176, 228, 26, 16, 2],
        [186, 250, 26, 16, 0],
      ];
      for (const [sx, sy, sw, sh, tone] of flagstones) {
        const bodyCol = tone === 0 ? '#8E8B7F' : tone === 1 ? '#807E72' : '#9B988B';
        hpx(offCtx, sx + 1, sy + 1, sw, sh, '#383B35');
        hpx(offCtx, sx + 1, sy, sw - 2, sh - 2, bodyCol);
        hpx(offCtx, sx, sy + 1, sw, sh - 4, bodyCol);
        hpx(offCtx, sx + 2, sy, sw - 5, 2, '#C2BFB2');
        hpx(offCtx, sx, sy + 2, 2, sh - 6, '#ACA99C');
        hpx(offCtx, sx + 2, sy + sh - 4, sw - 4, 2, '#5A594F');
        if ((sx + sy) % 3 === 0) {
          hpx(offCtx, sx + 7, sy + 5, 5, 1, '#5A594F');
          hpx(offCtx, sx + 11, sy + 6, 3, 1, '#5A594F');
        }
        if ((sx + tone) % 2 === 0) {
          hpx(offCtx, sx + 2, sy + sh - 5, 6, 2, '#4E8444');
        }
      }

      // Shallow mossy spring runoff channel (x: 368..392, y: 72..338) spanned by cedar footbridge
      hpx(offCtx, 370, 72, 20, 266, '#2F564E');
      hpx(offCtx, 373, 72, 14, 266, '#43898E');
      // Walkable weathered cedar plank footbridge along eastern flagstone trail (x: 356..404, y: 194..228)
      hpx(offCtx, 356, 194, 48, 34, '#3A2110');
      hpx(offCtx, 358, 196, 44, 3, '#61381C');
      hpx(offCtx, 358, 223, 44, 3, '#61381C');
      for (let pxX = 358; pxX < 400; pxX += 8) {
        const pCol = pxX % 16 === 6 ? '#A66F40' : '#946136';
        hpx(offCtx, pxX, 197, 6, 28, pCol);
        hpx(offCtx, pxX, 197, 6, 2, '#D49B66');
        hpx(offCtx, pxX + 2, 200, 2, 1, '#3D2515');
        hpx(offCtx, pxX + 2, 220, 2, 1, '#3D2515');
      }
      // Low carved wooden bridge curb rails
      hRect(offCtx, 356, 192, 48, 5, '#734422', '#2E170A');
      hRect(offCtx, 356, 225, 48, 5, '#734422', '#2E170A');

      // 5. Southern Bamboo Grove Floor Bed (y: 336..384)
      hpx(offCtx, 0, 336, HI_W, 48, '#203D21');
      hpx(offCtx, 0, 332, HI_W, 8, '#2C542C');

      // Fallen tea blossoms, autumn maple leaves, pebbles & clover clusters
      for (const [lx, ly, col] of [
        [154, 158, '#FFF9E8'],
        [136, 264, '#FFF9E8'],
        [296, 174, '#D44D3A'],
        [332, 246, '#E87442'],
        [198, 290, '#FFF9E8'],
      ] as const) {
        hpx(offCtx, lx, ly, 3, 2, col);
      }
      for (const [px, py, pal] of [
        [228, 166, 0],
        [308, 192, 2],
        [424, 234, 1],
        [182, 154, 3],
        [290, 250, 0],
      ] as const) {
        drawHiResRiverPebble(offCtx, px, py, 3, 2, pal, false);
      }
      drawHiResCloverCluster(offCtx, 212, 262);
      drawHiResCloverCluster(offCtx, 336, 154);
      drawHiResCloverCluster(offCtx, 424, 262);
      drawHiResCloverCluster(offCtx, 154, 128);
    },
    { alpha: false }
  );

  // Dynamic Northern Stone Spring Basin Water + Falling Stream Jet + Rill Ripples
  hpx(ctx, 342, 42, 100, 26, waterDeep);
  hpx(ctx, 346, 46, 92, 18, waterHi);
  // Falling spout stream & animated concentric basin splash
  hpx(ctx, 370, 32, 4, 16, '#B8F2FF');
  const splashW = 10 + Math.round((Math.sin(timeSec * 6.0) + 1) * 3);
  hpx(ctx, 372 - Math.floor(splashW / 2), 48, splashW, 2, '#E8FCFF');
  // Floating lotus pad & pond ripples
  hBlob(ctx, 412, 54, 7, 4, '#4C9148');
  hpx(ctx, 410, 52, 3, 2, '#F7BED0');
  const rillShift = Math.floor(timeSec * 16) % 24;
  for (let ry = 82; ry < 328; ry += 22) {
    if (ry > 188 && ry < 232) continue; // under cedar plank footbridge
    const sy = ry + (rillShift % 10);
    hpx(ctx, 376 + (ry % 3), sy, 8, 2, 'rgba(218, 248, 255, 0.65)');
  }
  drawHiResCattailReed(ctx, 348, 70, Math.sin(timeSec * 2.1) > 0.3 ? 1 : 0);
  drawHiResCattailReed(ctx, 434, 72, Math.sin(timeSec * 2.3 + 1) > 0.3 ? 1 : 0);

  // Swaying ferns, alpine wildflowers & grass tufts
  const fSway = Math.sin(timeSec * 2.0) > 0.45 ? 1 : 0;
  for (const [fx, fy] of [
    [76, 108],
    [194, 106],
    [332, 118],
    [426, 146],
    [88, 232],
    [226, 298],
    [346, 294],
  ] as const) {
    drawHiResFernCluster(ctx, fx, fy, fSway);
  }
  const flowers: ReadonlyArray<readonly [number, number, FlowerVariant]> = [
    [176, 116, 'bluebell'],
    [324, 134, 'daisy'],
    [416, 174, 'lavender'],
    [282, 278, 'pink_campion'],
    [206, 306, 'buttercup'],
    [164, 242, 'bluebell'],
  ];
  for (const [fx, fy, v] of flowers) {
    const sw = Math.sin(timeSec * 2.1 + fx * 0.04) > 0.4 ? 1 : 0;
    drawHiResWildflower(ctx, fx, fy, v, sw);
  }
  for (const [gx, gy] of [
    [144, 112],
    [306, 102],
    [420, 272],
    [264, 314],
    [94, 268],
  ] as const) {
    drawHiResGrassTuft(ctx, gx, gy, fSway, true);
  }
}

function drawRuinsSouthBambooGrove(ctx: CanvasRenderingContext2D, timeSec: number) {
  // Multi-layered Stardew bamboo thicket along southern collider (y: 332..384)
  for (let bx = 14; bx < HI_W - 10; bx += 20) {
    const sway = Math.round(Math.sin(timeSec * 1.7 + bx * 0.07) * 1.5);
    const stalkH = 44 + ((bx * 3) % 14);
    const topY = HI_H - stalkH;
    // Back shadow culm
    hpx(ctx, bx + 8, topY + 6, 4, stalkH, '#2B4E24');
    // Main emerald bamboo culm with node rings & catchlight
    hpx(ctx, bx + sway, topY, 6, stalkH, '#487E39');
    hpx(ctx, bx + 2 + sway, topY, 2, stalkH, '#78BA5B');
    for (let ny = topY + 10; ny < HI_H - 4; ny += 12) {
      hpx(ctx, bx - 1 + sway, ny, 8, 2, '#284C20');
      hpx(ctx, bx + 1 + sway, ny - 1, 4, 1, '#9CD676');
    }
    // Swaying feathered bamboo leaves
    hpx(ctx, bx - 5 + sway, topY + 2, 7, 3, '#589643');
    hpx(ctx, bx + 4 + sway, topY + 5, 8, 3, '#72B355');
    if (bx % 40 === 14) {
      // Young bamboo shoot peeking beside grove border
      hpx(ctx, bx - 8, 344, 4, 10, '#629E48');
      hpx(ctx, bx - 7, 340, 2, 4, '#9ED974');
    }
  }
}

function drawTeaMasterStele(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 7.0..9.0 (224..288), y: 2.8..4.6 (90..147)
  const cx = 256;
  const baseY = 147;
  const edgeCol = highlighted ? '#FFE169' : '#2C322F';
  drawSoftPixelShadow(ctx, cx, baseY + 2, 36, 10);

  // 1. Double-tiered carved granite lotus pedestal
  hRect(ctx, cx - 30, baseY - 12, 60, 12, '#666E69', edgeCol);
  hpx(ctx, cx - 28, baseY - 11, 56, 3, '#9BA49E');
  hRect(ctx, cx - 23, baseY - 18, 46, 8, '#7A827D', edgeCol);
  for (let px = cx - 20; px <= cx + 14; px += 8) {
    hpx(ctx, px, baseY - 16, 6, 3, '#ADB6B0'); // lotus-petal relief facets
  }

  // 2. Upright weathered bluestone memorial tablet + carved dragon/cloud scroll crown
  hRect(ctx, cx - 19, baseY - 64, 38, 46, '#7E8681', edgeCol);
  hpx(ctx, cx - 17, baseY - 62, 34, 42, '#8F9792');
  // Recessed polished inner inscription panel
  hRect(ctx, cx - 14, baseY - 58, 28, 36, '#6B726D', '#434945');
  // Carved cloud-scroll stone pediment cap + lush velvet moss & golden lichen
  hRect(ctx, cx - 22, baseY - 70, 44, 8, '#6B736E', edgeCol);
  hRect(ctx, cx - 14, baseY - 74, 28, 5, '#7E8781', edgeCol);
  hpx(ctx, cx - 19, baseY - 71, 24, 4, '#4E8444');
  hpx(ctx, cx - 14, baseY - 75, 16, 3, '#6FA85B');
  hpx(ctx, cx + 10, baseY - 66, 6, 3, '#D6B856'); // antique stone lichen

  // Carved cinnabar-vermilion vertical inscription glyphs
  for (const [colX, len] of [
    [cx - 8, 28],
    [cx - 1, 30],
    [cx + 6, 24],
  ] as const) {
    for (let gy = baseY - 54; gy < baseY - 54 + len; gy += 5) {
      hpx(ctx, colX, gy, 3, 3, '#7C322C');
      hpx(ctx, colX + 1, gy + 1, 1, 1, '#B34D44');
    }
  }

  // 3. Bronze-patina incense censer with glowing ember & animated smoke + steaming celadon teacup
  hRect(ctx, cx - 8, baseY - 21, 12, 8, '#4F5753', '#232825');
  hpx(ctx, cx - 6, baseY - 22, 8, 2, '#D95E36'); // warm incense ember
  const smokeA = Math.round(Math.sin(timeSec * 2.8) * 2);
  const smokeB = Math.round(Math.cos(timeSec * 2.2) * 2);
  hpx(ctx, cx - 3 + smokeA, baseY - 28, 2, 4, 'rgba(236, 248, 242, 0.72)');
  hpx(ctx, cx - 2 + smokeB, baseY - 35, 2, 5, 'rgba(236, 248, 242, 0.45)');

  // Celadon tea offering cup & soft rising tea steam
  hRect(ctx, cx + 9, baseY - 19, 8, 6, '#96D4BE', '#345C50');
  hpx(ctx, cx + 11, baseY - 19, 4, 2, '#D7F5EA');
  const steamRise = Math.round(((timeSec * 12) % 8));
  hpx(ctx, cx + 12 + smokeA, baseY - 22 - Math.floor(steamRise / 2), 2, 3, 'rgba(240, 252, 246, 0.6)');
}

function drawAncientTeaTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  harvested: boolean,
  highlighted: boolean,
  timeSec: number
) {
  const sway = Math.round(Math.sin(timeSec * 1.85 + cx * 0.06) * 1.4);
  const swayTop = Math.round(Math.sin(timeSec * 2.1 + cx * 0.06 + 0.8) * 1.6);
  const edgeCol = highlighted ? '#FFE169' : '#2D1A0C';
  drawSoftPixelShadow(ctx, cx, baseY + 2, 33, 10);

  // 1. Gnarled twisting buttress roots, furrowed chestnut trunk & bracket moss
  hRect(ctx, cx - 11, baseY - 32, 22, 32, '#5F3A21', edgeCol);
  hpx(ctx, cx - 8, baseY - 30, 6, 28, '#855331'); // sunlit bark ridge
  hpx(ctx, cx + 3, baseY - 28, 4, 24, '#3F2514'); // deep bark furrow
  // Spreading root toes gripping mossy soil
  hRect(ctx, cx - 18, baseY - 8, 10, 8, '#54331C', edgeCol);
  hRect(ctx, cx + 8, baseY - 8, 10, 8, '#462916', edgeCol);
  hpx(ctx, cx - 10, baseY - 12, 8, 5, '#4E8444'); // velvet trunk moss
  hpx(ctx, cx + 2, baseY - 20, 6, 3, '#C98F50'); // tiny wild bracket fungus

  // 2. Multi-tiered gnarled ancient tea tree foliage crown
  hBlob(ctx, cx + sway, baseY - 40, 35, 21, '#193B20');
  hBlob(ctx, cx + sway, baseY - 43, 32, 19, '#285F33');
  hBlob(ctx, cx - 12 + sway, baseY - 46, 20, 14, '#367C43');
  hBlob(ctx, cx + 12 + sway, baseY - 45, 20, 14, '#3D894A');
  hBlob(ctx, cx + swayTop, baseY - 54, 22, 14, '#4F9E59');
  hBlob(ctx, cx - 5 + swayTop, baseY - 56, 14, 9, '#69B86D');

  // Delicate 5-pixel white wild tea blossoms with golden stamen hearts
  for (const [bx, by] of [
    [-18, -42],
    [14, -39],
    [-2, -55],
    [18, -50],
  ] as const) {
    hpx(ctx, cx + bx + sway, baseY + by, 5, 4, '#FFFDF2');
    hpx(ctx, cx + bx + 1 + sway, baseY + by + 1, 2, 2, '#FFD24C');
  }

  // Woven bamboo tea-leaf picking basket resting gently beside roots
  hRect(ctx, cx + 17, baseY - 10, 11, 10, '#B8844A', '#4A2B12');
  hpx(ctx, cx + 18, baseY - 8, 9, 2, '#DFAC6E');
  if (!harvested) {
    hpx(ctx, cx + 19, baseY - 12, 7, 3, '#6AB85A'); // fresh leaves peeking in basket
  }

  if (!harvested) {
    // Shimmering tender jade "一芽二叶" tea buds ready to harvest
    const twinkle = Math.sin(timeSec * 4.2 + cx) > 0 ? '#CEFFA8' : '#95EE76';
    for (const [tx, ty] of [
      [-19, -49],
      [-7, -34],
      [6, -49],
      [17, -44],
      [0, -59],
    ] as const) {
      hpx(ctx, cx + tx + swayTop, baseY + ty, 6, 4, '#275E2F');
      hpx(ctx, cx + tx + 1 + swayTop, baseY + ty, 4, 3, twinkle);
      hpx(ctx, cx + tx + 2 + swayTop, baseY + ty - 1, 2, 2, '#E9FFD4');
    }
  }
}

export function renderAncientTeaRuinsScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  dayCount: number,
  harvestedTrees: Record<'ancient_tea_tree_1' | 'ancient_tea_tree_2', number | null>,
  highlightedSpot: AncientTeaRuinsInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  const light = resolveEnvWithProgress(env, time);
  const isLit =
    light.warmEveningFactor > 0.25 ||
    env.timeOfDay === 'sunset' ||
    env.timeOfDay === 'night';

  drawAncientTeaRuinsTerrain(ctx, env, time);
  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'mountain_valley', player, env, time);
    drawOutdoorSkyBirdShadows(ctx, 'mountain_valley', env, time);
    drawStreetLaneExitMarker(
      ctx,
      'right',
      time,
      highlightedSpot === 'east_deep_forest'
    );
  });

  const props: DepthSortableProp[] = [
    { y: 34, draw: () => drawHiResPineTree(ctx, 32, 34, time) },
    { y: 34, draw: () => drawHiResRedMapleTree(ctx, 88, 34, time) },
    { y: 34, draw: () => drawHiResPineTree(ctx, 180, 34, time) },
    { y: 34, draw: () => drawHiResRedMapleTree(ctx, 224, 34, time) },
    { y: 40, draw: () => drawHiResMountainBoulder(ctx, 56, 40, 6, 4, true) },
    { y: 40, draw: () => drawHiResMountainBoulder(ctx, 206, 40, 7, 4, true) },
    {
      y: 65,
      draw: () => {
        drawHiResStoneLantern(ctx, 218, 130, time);
        drawHiResStoneLantern(ctx, 294, 130, time);
      },
    },
    {
      y: 73.5,
      draw: () =>
        drawTeaMasterStele(ctx, time, highlightedSpot === 'tea_master_stele'),
    },
    {
      y: 88,
      draw: () =>
        drawAncientTeaTree(
          ctx,
          118,
          176,
          harvestedTrees.ancient_tea_tree_1 === dayCount,
          highlightedSpot === 'ancient_tea_tree_1',
          time
        ),
    },
    {
      y: 146,
      draw: () =>
        drawAncientTeaTree(
          ctx,
          144,
          292,
          harvestedTrees.ancient_tea_tree_2 === dayCount,
          highlightedSpot === 'ancient_tea_tree_2',
          time
        ),
    },
    {
      y: 176,
      draw: () => {
        drawHiResShrubCluster(ctx, 48, 176, 10, 5, true);
        drawHiResShrubCluster(ctx, 214, 176, 10, 5, false);
        drawRuinsSouthBambooGrove(ctx, time);
      },
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'ancient_tea_ruins', suanniao);

  // Dappled diagonal forest sunbeams during sunny/clear day & sunset
  if (env.weather !== 'rainy' && env.timeOfDay !== 'night') {
    const beamAlpha = mixPhaseNum(light.weights, 0.11, 0.09, 0.12, 0.0);
    if (beamAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = rgbaStr(
        mixPhaseRgb(light.weights, [255, 246, 200], [255, 250, 216], [255, 198, 134], [180, 210, 255]),
        beamAlpha
      );
      for (const [bx, bw] of [
        [96, 46],
        [226, 56],
        [350, 42],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + bw, 0);
        ctx.lineTo(bx + bw + 72, 240);
        ctx.lineTo(bx + 72, 240);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Drifting mountain mist ribbons + floating forest pollen / dusk fireflies
  const mistX = Math.round((time * 10) % 512);
  ctx.fillStyle = 'rgba(232, 248, 240, 0.09)';
  ctx.fillRect(mistX - 512, 46, 220, 14);
  ctx.fillRect(mistX, 46, 220, 14);

  if (!isLit) {
    for (let i = 0; i < 8; i++) {
      const fx = Math.round((70 + i * 54 + Math.sin(time * 0.9 + i * 1.7) * 18) % 490);
      const fy = Math.round(92 + ((i * 41) % 210) + Math.cos(time * 1.3 + i) * 10);
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + i * 1.3));
      const col = `rgba(255, 248, 206, ${(pulse * 0.55).toFixed(2)})`;
      hpx(ctx, fx, fy, 2, 2, col);
    }
  }

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, time);
  });
  renderExpansionParticles(ctx, particles);
  withLogicalScale(ctx, () => {
    drawCourtyardWeatherAndTime(ctx, env, time, 'mountain_valley');
  });

  if (isLit) {
    for (const lx of [218, 294]) {
      drawRadialGlowSprite(
        ctx,
        lx,
        96,
        56,
        [
          { offset: 0, r: 255, g: 214, b: 114, a: 0.34 },
          { offset: 1, r: 255, g: 180, b: 74, a: 0 },
        ],
        light.warmEveningFactor,
        4
      );
    }
  }

  if (highlightedSpot) {
    const anchors: Record<AncientTeaRuinsInteractId, [number, number]> = {
      east_deep_forest: [238, 92],
      tea_master_stele: [128, 30],
      ancient_tea_tree_1: [59, 48],
      ancient_tea_tree_2: [72, 106],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = ANCIENT_TEA_RUINS_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ============================================================================
// 6. Mountain Hot Spring (山涧温泉 — 512x384 HIRES)
// ============================================================================

function drawHotspringGroundAndPool(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number,
  poolHighlighted: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const isRainy = env.weather === 'rainy';

  const waterDeep = rgbStr(
    mixPhaseRgb(light.weights, [26, 98, 118], [30, 114, 134], [48, 84, 116], [16, 46, 72])
  );
  const waterMid = rgbStr(
    mixPhaseRgb(light.weights, [46, 152, 174], [54, 172, 194], [86, 128, 156], [26, 74, 108])
  );
  const waterBright = rgbStr(
    mixPhaseRgb(light.weights, [74, 194, 210], [86, 212, 226], [132, 158, 176], [42, 104, 138])
  );
  const causticCol = rgbaStr(
    mixPhaseRgb(light.weights, [172, 246, 255], [194, 252, 255], [255, 216, 178], [116, 186, 228]),
    isRainy ? 0.22 : 0.36
  );
  const foamCol = rgbStr(
    mixPhaseRgb(light.weights, [224, 250, 255], [238, 254, 255], [252, 226, 198], [156, 198, 232])
  );

  drawCachedLayer(
    ctx,
    'mountain_hotspring_static',
    HI_W,
    HI_H,
    'v3',
    (offCtx) => {
      // 1. Multi-layered alpine mossy forest floor & warm mineral slate courtyard
      hpx(offCtx, 0, 0, HI_W, HI_H, '#395C37');
      for (const gl of [
        { x: 256, y: 218, rx: 192, ry: 120, c: '#487043' },
        { x: 256, y: 176, rx: 148, ry: 96, c: '#54824E' },
        { x: 112, y: 158, rx: 64, ry: 44, c: '#4E7A48' },
        { x: 404, y: 204, rx: 68, ry: 48, c: '#588751' },
        { x: 108, y: 292, rx: 56, ry: 32, c: '#2E4E2D' },
        { x: 402, y: 296, rx: 56, ry: 32, c: '#2E4E2D' },
      ]) {
        hBlob(offCtx, gl.x, gl.y, gl.rx, gl.ry, gl.c);
      }

      // Subtle courtyard moss texture flecks & cedar leaf litter under fences
      for (let ty = 74; ty < 344; ty += 12) {
        for (let tx = (ty % 24 === 2 ? 48 : 56); tx < 464; tx += 28) {
          if (tx > 144 && tx < 368 && ty > 98 && ty < 244) continue;
          if (tx > 224 && tx < 292 && ty > 236) continue;
          hpx(offCtx, tx, ty, 3, 2, (tx + ty) % 3 === 0 ? '#65965C' : '#335232');
        }
      }

      // 2. Stratified Northern Granite Cliff Face with Mineral Streaks & Hanging Moss (y: 0..68)
      hpx(offCtx, 0, 0, HI_W, 68, '#383E42');
      hpx(offCtx, 0, 14, HI_W, 50, '#4E565B');
      for (let row = 0; row < 3; row++) {
        const ry = 18 + row * 16;
        const shift = (row % 2) * 20;
        for (let cx = -10 + shift; cx < HI_W; cx += 42) {
          const w = 38;
          hRect(offCtx, cx, ry, w, 14, (cx + row) % 3 === 0 ? '#656E73' : '#586166', '#2D3235');
          hpx(offCtx, cx + 2, ry + 1, w - 6, 3, '#8F999E');
          hpx(offCtx, cx + 4, ry + 2, w - 14, 1, '#B3BDC2');
          if ((cx + row * 5) % 4 === 0) {
            hpx(offCtx, cx + 10, ry + 6, 4, 2, '#41484C'); // granite fissure
          }
        }
      }
      // Overhanging alpine turf & trailing ivy along cliff crown
      hpx(offCtx, 0, 0, HI_W, 22, '#2D592C');
      hpx(offCtx, 0, 4, HI_W, 14, '#478242');
      for (let vx = 10; vx < HI_W; vx += 24) {
        hBlob(offCtx, vx, 22, 10, 5, '#3E7539');
        if (vx % 48 === 10 && (vx < 216 || vx > 296)) {
          hpx(offCtx, vx + 2, 25, 3, 14, '#3A6B33');
          hpx(offCtx, vx + 3, 27, 2, 9, '#68A856');
        }
      }
      // Warm ochre geothermal mineral staining flanking waterfall trough
      hpx(offCtx, 226, 22, 12, 46, '#7A6345');
      hpx(offCtx, 274, 22, 12, 46, '#7A6345');
      hpx(offCtx, 232, 26, 4, 40, '#9E8158');
      hpx(offCtx, 276, 26, 4, 40, '#9E8158');
      // Carved stone waterfall trough niche
      hRect(offCtx, 234, 16, 44, 54, '#435156', '#232B2E');

      // 3. Woven Split-Bamboo Privacy Screens (West, East & Southern Courtyard Wings)
      // Shadow bands behind bamboo fencing
      hpx(offCtx, 42, 68, 6, 278, 'rgba(18, 24, 14, 0.34)');
      hpx(offCtx, 464, 68, 6, 278, 'rgba(18, 24, 14, 0.34)');

      const drawBambooFencePanel = (fx: number, fy: number, fw: number, fh: number) => {
        hRect(offCtx, fx, fy, fw, fh, '#6B7B3A', '#313919');
        for (let rowY = fy + 2; rowY < fy + fh - 3; rowY += 4) {
          const caneCol = rowY % 8 === 2 ? '#8FA150' : '#7C8E42';
          hpx(offCtx, fx + 2, rowY, fw - 4, 3, caneCol);
          hpx(offCtx, fx + 3, rowY, fw - 6, 1, '#B3C66E');
        }
        // Vertical dark cedar cross-braces & hemp cord bindings
        hpx(offCtx, fx + 6, fy + 1, 3, fh - 2, '#4F3019');
        hpx(offCtx, fx + fw - 9, fy + 1, 3, fh - 2, '#4F3019');
        hpx(offCtx, fx + 5, fy + 4, 5, 2, '#2B180B');
        hpx(offCtx, fx + fw - 10, fy + 4, 5, 2, '#2B180B');
      };

      // West & East full-height bamboo screens
      hpx(offCtx, 0, 0, 44, HI_H, '#39451F');
      hpx(offCtx, 468, 0, 44, HI_H, '#39451F');
      for (let by = 68; by < 344; by += 18) {
        drawBambooFencePanel(8, by, 34, 16);
        drawBambooFencePanel(470, by, 34, 16);
      }
      // Southern bamboo garden wing screens framing the exit gap (x: 218..294 open)
      hpx(offCtx, 0, 346, 218, 38, '#2C4627');
      hpx(offCtx, 294, 346, 218, 38, '#2C4627');
      for (let sx = 12; sx <= 176; sx += 40) {
        drawBambooFencePanel(sx, 348, 36, 28);
      }
      for (let sx = 300; sx <= 464; sx += 40) {
        drawBambooFencePanel(sx, 348, 36, 28);
      }
      // Heavy charred-cedar corner posts with copper caps
      for (const [pxX, pxY] of [
        [34, 72],
        [34, 144],
        [34, 216],
        [34, 288],
        [34, 344],
        [468, 72],
        [468, 144],
        [468, 216],
        [468, 288],
        [468, 344],
        [208, 344],
        [294, 344],
      ] as const) {
        hRect(offCtx, pxX, pxY, 10, 20, '#5A361C', '#261408');
        hpx(offCtx, pxX + 2, pxY + 2, 3, 16, '#87532E');
        hpx(offCtx, pxX + 1, pxY - 2, 8, 3, '#A6753B'); // weathered copper post cap
      }

      // 4. Layered Natural River-Stone Courtyard Path & Hinoki Cedar Bathhouse Mat
      // Gravelly drainage bed beneath stepping stones
      hpx(offCtx, 224, 240, 64, 144, '#364A32');
      hpx(offCtx, 266, 232, 124, 36, '#364A32');
      const flags: ReadonlyArray<readonly [number, number, number, number, number]> = [
        [234, 356, 44, 20, 0],
        [238, 330, 38, 19, 1],
        [232, 304, 46, 20, 2],
        [240, 278, 38, 19, 0],
        [234, 250, 44, 20, 1],
        [278, 246, 30, 17, 2],
        [312, 240, 30, 17, 0],
        [344, 226, 32, 18, 1],
        [356, 200, 30, 18, 2],
        // Side stone spur toward west rim lantern
        [204, 252, 26, 16, 1],
        [174, 244, 24, 15, 0],
      ];
      for (const [fx, fy, fw, fh, tone] of flags) {
        const stoneFill = tone === 0 ? '#8E9698' : tone === 1 ? '#7F888B' : '#9AA2A4';
        hpx(offCtx, fx + 1, fy + 2, fw, fh, 'rgba(18, 22, 16, 0.34)');
        hpx(offCtx, fx, fy, fw, fh, '#3A4042');
        hpx(offCtx, fx + 1, fy + 1, fw - 2, fh - 3, stoneFill);
        hpx(offCtx, fx + 3, fy + 1, fw - 7, 3, '#C4CCCF');
        hpx(offCtx, fx + 2, fy + fh - 4, fw - 4, 2, '#5F6669');
        if ((fx + tone) % 2 === 0) {
          hpx(offCtx, fx + 2, fy + fh - 5, 7, 3, '#4F8445');
        }
      }

      // Warm slatted Hinoki-cypress wooden bath mat & cedar wooden clogs (*geta*) beside east deck
      hRect(offCtx, 358, 162, 24, 34, '#A66D3E', '#47280E');
      for (let my = 166; my < 194; my += 5) {
        hpx(offCtx, 360, my, 20, 3, '#CA8F58');
        hpx(offCtx, 360, my, 20, 1, '#E6B37C');
      }
      // Pair of tidy wooden bath clogs on the cypress mat
      hRect(offCtx, 363, 170, 6, 11, '#824923', '#361A0A');
      hpx(offCtx, 364, 174, 4, 2, '#D94B43'); // red velvet strap
      hRect(offCtx, 372, 171, 6, 11, '#824923', '#361A0A');
      hpx(offCtx, 373, 175, 4, 2, '#D94B43');

      // River pebbles, clover tufts & fallen autumn maple leaves around courtyard
      for (const [pxX, pxY, pal] of [
        [124, 214, 0],
        [142, 278, 2],
        [366, 282, 1],
        [398, 122, 3],
        [222, 326, 0],
        [284, 294, 2],
        [152, 124, 1],
      ] as const) {
        drawHiResRiverPebble(offCtx, pxX, pxY, 3, 2, pal, true);
      }
      for (const [lx, ly, lc] of [
        [414, 108, '#D94836'],
        [436, 128, '#EB7342'],
        [384, 268, '#D94836'],
        [156, 294, '#E87442'],
      ] as const) {
        hpx(offCtx, lx, ly, 3, 2, lc);
      }
      drawHiResCloverCluster(offCtx, 112, 164);
      drawHiResCloverCluster(offCtx, 198, 294);
      drawHiResCloverCluster(offCtx, 336, 294);
      drawHiResCloverCluster(offCtx, 424, 256);
    },
    { alpha: false }
  );

  // 5. High-Craft Dynamic Geothermal Hot Spring Pool Basin (x: 156..356, y: 108..232)
  // Outer carved granite rim shadow + base casing
  hBlob(ctx, 256, 172, 104, 66, 'rgba(18, 24, 18, 0.36)');
  hRect(
    ctx,
    154,
    106,
    204,
    126,
    '#677073',
    poolHighlighted ? '#FFE169' : '#2E3436'
  );
  // Individual hand-dressed stone coping slabs around pool apron
  for (let cx = 158; cx <= 332; cx += 22) {
    hRect(ctx, cx, 107, 20, 10, cx % 44 === 158 ? '#879094' : '#788185', '#3A4042');
    hpx(ctx, cx + 2, 108, 16, 2, '#B6BFC2');
    hRect(ctx, cx, 221, 20, 10, cx % 44 === 158 ? '#788185' : '#879094', '#3A4042');
    hpx(ctx, cx + 2, 222, 16, 2, '#AEB7BA');
  }
  for (let cy = 118; cy <= 204; cy += 22) {
    hRect(ctx, 155, cy, 12, 20, '#788185', '#3A4042');
    hpx(ctx, 157, cy + 2, 3, 14, '#B0B9BC');
    hRect(ctx, 345, cy, 12, 20, '#788185', '#3A4042');
    hpx(ctx, 347, cy + 2, 3, 14, '#B0B9BC');
  }

  // Stepped Hinoki-cypress wooden deck & steps on east side of pool (x: 326..358, y: 136..202)
  hRect(ctx, 326, 136, 32, 66, '#A66B3D', poolHighlighted ? '#FFE169' : '#4A2B12');
  for (let dy = 140; dy < 198; dy += 7) {
    hpx(ctx, 328, dy, 28, 5, dy % 14 === 0 ? '#BD7E4B' : '#AF7240');
    hpx(ctx, 328, dy, 28, 1, '#DFAA72');
    hpx(ctx, 331, dy + 2, 2, 1, '#472812'); // brass deck nails
    hpx(ctx, 351, dy + 2, 2, 1, '#472812');
  }
  // Recessed stone underwater entry step inside east rim
  hRect(ctx, 316, 150, 12, 38, '#539CAE', '#285C69');

  // 6. Multi-Layered Dynamic Mineral Water Surface (caustics, submerged stones, ripples & yuzu)
  hRect(ctx, 167, 117, 178, 104, waterDeep, '#215866');
  hpx(ctx, 171, 121, 170, 96, waterMid);
  hBlob(ctx, 256, 168, 76, 40, waterBright);

  // Submerged mossy ledge stones & smooth underwater pebbles visible through clear mineral water
  for (const [sx, sy, srx, sry] of [
    [186, 198, 11, 6],
    [304, 196, 12, 6],
    [224, 134, 10, 5],
    [292, 136, 9, 5],
  ] as const) {
    hBlob(ctx, sx, sy, srx, sry, 'rgba(20, 62, 74, 0.34)');
    hBlob(ctx, sx - 1, sy - 1, srx - 3, sry - 2, 'rgba(84, 156, 164, 0.32)');
  }

  // Animated shimmering underwater caustic light ribbons drifting across pool floor
  for (let band = 0; band < 5; band++) {
    const by = 132 + band * 18;
    const drift = Math.round(Math.sin(timeSec * 1.4 + band * 1.1) * 14);
    const segW = 36 + Math.round((Math.cos(timeSec * 1.9 + band) + 1) * 10);
    hpx(ctx, 198 + drift + (band % 2) * 28, by, segW, 2, causticCol);
    hpx(ctx, 248 - drift, by + 6, Math.max(22, segW - 10), 2, causticCol);
  }

  // Subtle horizontal surface wave glints & twilight lantern reflections
  for (let wy = 128; wy <= 208; wy += 16) {
    const wob = Math.round(Math.sin(timeSec * 2.3 + wy * 0.17) * 6);
    const glW = 14 + Math.round((Math.sin(timeSec * 3.1 + wy) + 1) * 6);
    hpx(ctx, 196 + wob + ((wy * 3) % 44), wy, glW, 2, 'rgba(220, 252, 255, 0.48)');
  }
  if (light.warmEveningFactor > 0.2 || isRainy) {
    const reflAlpha = (0.28 + 0.14 * Math.sin(timeSec * 4.0)).toFixed(2);
    for (let ry = 124; ry <= 148; ry += 6) {
      const rw = 8 + Math.round(Math.sin(timeSec * 4.5 + ry) * 2);
      hpx(ctx, 174, ry, rw, 2, `rgba(255, 212, 112, ${reflAlpha})`);
      hpx(ctx, 326, ry, rw, 2, `rgba(255, 212, 112, ${reflAlpha})`);
    }
  }

  // Animated Rising Underwater Micro-Bubbles & Surface Pop Rings
  for (let b = 0; b < 11; b++) {
    const phase = (timeSec * (0.42 + (b % 3) * 0.12) + b * 0.29) % 1;
    const bx = 186 + ((b * 37) % 134) + Math.round(Math.sin(timeSec * 3.0 + b) * 2);
    const by = 208 - ((b * 23) % 72) - Math.round(phase * 14);
    if (bx > 312 && by > 144 && by < 192) continue; // skip east step
    if (phase < 0.72) {
      // Rising crisp cyan-white mineral bubble bead
      hpx(ctx, bx, by, 3, 3, 'rgba(218, 252, 255, 0.72)');
      hpx(ctx, bx + 1, by, 1, 1, '#FFFFFF');
    } else {
      // Surface pop ripple ring
      const popR = Math.round(3 + (phase - 0.72) * 18);
      ctx.strokeStyle = `rgba(226, 252, 255, ${(0.65 * (1 - (phase - 0.72) / 0.28)).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(bx + 1, by, popR, Math.max(2, Math.round(popR * 0.5)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Bobbing aromatic mountain Yuzu citrus fruits & pink camellia petals on warm water
  for (const [yx, yy, phaseShift] of [
    [214, 186, 0.0],
    [296, 144, 1.4],
    [232, 148, 2.6],
  ] as const) {
    const yBob = Math.round(Math.sin(timeSec * 2.1 + phaseShift) * 1.2);
    hpx(ctx, yx - 1, yy + 3 + yBob, 8, 2, 'rgba(218, 250, 255, 0.45)');
    hRect(ctx, yx, yy - 2 + yBob, 6, 5, '#F5C242', '#8F5D14');
    hpx(ctx, yx + 1, yy - 1 + yBob, 2, 2, '#FFE98F');
    hpx(ctx, yx + 2, yy - 3 + yBob, 2, 2, '#5C9E44'); // tiny green leaf
  }
  for (const [pxX, pyY, ps] of [
    [200, 152, 0.4],
    [282, 198, 1.8],
    [244, 194, 3.1],
  ] as const) {
    const pDrift = Math.round(Math.sin(timeSec * 1.5 + ps) * 2);
    hpx(ctx, pxX + pDrift, pyY, 4, 3, '#F7A8BA');
    hpx(ctx, pxX + 1 + pDrift, pyY + 1, 2, 1, '#FFE4EA');
  }

  // Floating cedar bath tray carrying a celadon sake/tea cup & folded cloth
  const trayBob = Math.round(Math.sin(timeSec * 2.4) * 1.2);
  hpx(ctx, 258, 175 + trayBob, 34, 3, 'rgba(18, 56, 68, 0.34)');
  hRect(ctx, 260, 158 + trayBob, 30, 17, '#B87B44', '#542F12');
  hpx(ctx, 262, 160 + trayBob, 26, 13, '#CF9157');
  hRect(ctx, 264, 161 + trayBob, 8, 9, '#F5F7F2', '#52786B'); // porcelain cup
  hpx(ctx, 266, 162 + trayBob, 4, 2, '#9AD9C4');
  hRect(ctx, 275, 163 + trayBob, 11, 7, '#F2E7CF', '#9A8C72'); // folded bath cloth

  // 7. Cascading Bamboo Thermal Waterfall Flume & Concentric Basin Ripples
  hpx(ctx, 236, 14, 40, 88, '#4CAEC7');
  hpx(ctx, 241, 14, 30, 88, '#6BD3EB');
  const flow = Math.floor(timeSec * 30) % 16;
  for (let fy = 14 + flow; fy < 100; fy += 16) {
    hpx(ctx, 243, fy, 7, 10, '#C7F6FF');
    hpx(ctx, 259, fy + 4, 7, 9, '#FFFFFF');
  }
  // Heavy bamboo spout crossbeam bound with hemp cord
  hRect(ctx, 228, 60, 56, 12, '#7E9646', '#3A471D');
  hpx(ctx, 230, 62, 52, 3, '#A7C262');
  hpx(ctx, 236, 60, 4, 12, '#593A1E');
  hpx(ctx, 272, 60, 4, 12, '#593A1E');
  // Animated concentric splash rings where hot spring cascade meets pool
  const splashW = 20 + Math.round((Math.sin(timeSec * 5.2) + 1) * 4);
  hBlob(ctx, 256, 119, splashW, 6, foamCol);
  const ringR = 16 + Math.round(((timeSec * 1.4) % 1) * 18);
  ctx.strokeStyle = `rgba(232, 252, 255, ${(0.55 * (1 - ((timeSec * 1.4) % 1))).toFixed(2)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(256, 122, ringR, Math.max(4, Math.round(ringR * 0.38)), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Animated raindrop concentric rings across pool water when raining
  if (isRainy) {
    for (let r = 0; r < 5; r++) {
      const cyc = (timeSec * 1.5 + r * 0.34) % 1;
      const rx = 186 + ((r * 41) % 130);
      const ry = 132 + ((r * 29) % 74);
      const rad = Math.round(3 + cyc * 8);
      ctx.strokeStyle = `rgba(222, 248, 255, ${(0.55 * (1 - cyc)).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rad, Math.max(2, Math.round(rad * 0.45)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Swaying ferns, alpine wildflowers & grass tufts around courtyard
  const fSway = Math.sin(timeSec * 2.0) > 0.4 ? 1 : 0;
  for (const [fx, fy] of [
    [94, 134],
    [104, 242],
    [394, 256],
    [184, 316],
    [318, 314],
    [438, 266],
  ] as const) {
    drawHiResFernCluster(ctx, fx, fy, fSway);
  }
  drawHiResWildflower(ctx, 134, 148, 'bluebell', fSway);
  drawHiResWildflower(ctx, 384, 124, 'lavender', -fSway);
  drawHiResWildflower(ctx, 342, 294, 'pink_campion', fSway);
  drawHiResWildflower(ctx, 138, 298, 'buttercup', fSway);
  drawHiResGrassTuft(ctx, 118, 198, fSway, true);
  drawHiResGrassTuft(ctx, 412, 232, fSway, true);
}

function drawWangRelaxingInHotspring(
  ctx: CanvasRenderingContext2D,
  timeSec: number
) {
  // Subtle NPC visual when Wang Coach enjoys sunset/rainy soak in the upper-left corner of pool
  const bob = Math.sin(timeSec * 1.8) > 0.4 ? 1 : 0;
  const cx = 198;
  const cy = 144 + bob;
  // Water ripple collar around shoulders
  hBlob(ctx, cx, cy + 5, 16, 5, '#B2F3FF');
  // Bare shoulders & head facing down/relaxed
  hBlob(ctx, cx, cy + 2, 12, 6, '#F2C6A5');
  hRect(ctx, cx - 7, cy - 12, 14, 12, '#F6CEAE', '#3B1E13');
  // Signature parted brown hair & black rectangular glasses
  hpx(ctx, cx - 8, cy - 15, 16, 6, '#633524');
  hpx(ctx, cx - 5, cy - 14, 10, 2, '#844D38');
  hRect(ctx, cx - 6, cy - 8, 5, 4, '#17181E', '#111218');
  hRect(ctx, cx + 1, cy - 8, 5, 4, '#17181E', '#111218');
  hpx(ctx, cx - 1, cy - 7, 2, 1, '#17181E');
  // Small folded towel resting on his head!
  hRect(ctx, cx - 6, cy - 19, 12, 5, '#FFFDF5', '#8C826E');
  // His crimson scarf & red-striped thermos resting dry on nearby north pool stone
  hRect(ctx, 164, 114, 16, 7, '#D6282B', '#6E1113');
  hRect(ctx, 182, 108, 6, 10, '#C82B2E', '#3D1516');
  hpx(ctx, 183, 106, 4, 2, '#D8DCE2');
}

function drawHotspringShishiOdoshi(
  ctx: CanvasRenderingContext2D,
  timeSec: number
) {
  // Decorative carved stone water basin (蹲踞) & rocking bamboo shishi-odoshi (惊鹿) by NW boulders
  const cx = 122;
  const baseY = 136;
  drawSoftPixelShadow(ctx, cx, baseY + 2, 17, 5);
  // Mossy stone catchment basin
  hRect(ctx, cx - 14, baseY - 12, 28, 12, '#6E777A', '#2F3538');
  hpx(ctx, cx - 10, baseY - 10, 20, 4, '#43A5BC');
  hpx(ctx, cx - 7, baseY - 9, 10, 2, '#B2F3FF');
  hpx(ctx, cx - 13, baseY - 13, 8, 3, '#4E8444');
  // Bamboo feed upright & rocking clapper tube
  hRect(ctx, cx - 14, baseY - 28, 5, 18, '#6B8840', '#2E3D1B');
  hpx(ctx, cx - 12, baseY - 26, 2, 14, '#98BA5E');
  const tipPhase = timeSec % 4.5 > 4.0 ? 1 : 0;
  hRect(ctx, cx - 8, baseY - 20 + tipPhase * 2, 18, 4, '#83A34E', '#33451D');
  hpx(ctx, cx + 8, baseY - 16 + tipPhase * 2, 2, 5, '#B5F2FF'); // water droplet
}

function drawHotspringTowelRack(
  ctx: CanvasRenderingContext2D,
  highlighted: boolean
) {
  // Collider: x: 12.0..13.8 (384..442), y: 4.5..6.1 (144..195)
  const edgeCol = highlighted ? '#FFE169' : '#3B210E';
  drawFloorDropShadow(ctx, 384, 191, 60, 8);

  // Slatted cedar & bamboo bath-house stand with pitched cedar-shingle canopy
  hRect(ctx, 384, 142, 58, 52, '#8F6235', edgeCol);
  hpx(ctx, 388, 145, 50, 46, '#6E4623'); // shadowed recessed shelf alcove
  // Pitched shingle awning hood
  hRect(ctx, 380, 134, 66, 10, '#59331A', edgeCol);
  hpx(ctx, 383, 135, 60, 3, '#965A32');
  for (let sx = 386; sx < 440; sx += 10) {
    hpx(ctx, sx, 141, 8, 2, '#3D200E');
  }

  // Upper shelf: rolled ivory & sage cotton bath towels + porcelain bath-salt jar
  hRect(ctx, 389, 149, 22, 16, '#F5F2E8', '#8C8575');
  hpx(ctx, 391, 152, 18, 2, '#FFFFFF');
  hpx(ctx, 391, 158, 18, 3, '#D6CEBC'); // woven towel stripe
  hRect(ctx, 389, 168, 22, 13, '#7EA884', '#39573D');
  hpx(ctx, 391, 170, 18, 2, '#A2CBA8');

  // Lower shelf: coopered Hinoki-cypress bath tub (*oke*) with twin brass hoops & bamboo dipper
  hRect(ctx, 415, 166, 22, 21, '#C98A4E', '#4F290E');
  hpx(ctx, 417, 168, 8, 17, '#E0A367');
  hpx(ctx, 415, 172, 22, 2, '#E8BE5A'); // upper brass hoop
  hpx(ctx, 415, 180, 22, 2, '#E8BE5A'); // lower brass hoop
  // Bamboo water ladle resting across cypress tub
  hpx(ctx, 424, 151, 3, 17, '#96AA52');
  hRect(ctx, 421, 162, 8, 6, '#B8CA6C', '#4A5722');

  // Carved wooden bathhouse notice plaque & ceramic bath oil bottle
  hRect(ctx, 415, 147, 22, 12, '#EAD6AE', '#4F2D14');
  hpx(ctx, 418, 150, 16, 2, '#6E4523');
  hpx(ctx, 418, 154, 12, 2, '#8E5B32');
  hRect(ctx, 392, 183, 7, 7, '#7ABAC4', '#2C5961');
}

export function renderMountainHotspringScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  highlightedSpot: MountainHotspringInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  const light = resolveEnvWithProgress(env, time);
  const showLanternGlow =
    light.warmEveningFactor > 0.2 ||
    env.timeOfDay === 'sunset' ||
    env.timeOfDay === 'night' ||
    env.weather === 'rainy';
  const showWangSoaking = env.timeOfDay === 'sunset' || env.weather === 'rainy';

  drawHotspringGroundAndPool(ctx, env, time, highlightedSpot === 'hotspring_pool');

  // Downward directional chevron at south exit path back to mountain_valley
  const exitPulse = Math.round(Math.sin(time * 3.8) * 3);
  const exitAy = 362 + exitPulse;
  const exitBg = highlightedSpot === 'exit_mountain_valley' ? '#FFE47D' : '#F4DFB6';
  const exitOutline = '#3B1E0D';
  hpx(ctx, 246, exitAy - 6, 20, 4, exitOutline);
  hpx(ctx, 248, exitAy - 2, 16, 4, exitOutline);
  hpx(ctx, 250, exitAy + 2, 12, 4, exitOutline);
  hpx(ctx, 254, exitAy + 6, 4, 4, exitOutline);
  hpx(ctx, 248, exitAy - 4, 16, 2, exitBg);
  hpx(ctx, 250, exitAy - 2, 12, 4, exitBg);
  hpx(ctx, 252, exitAy + 2, 8, 2, exitBg);
  hpx(ctx, 254, exitAy + 4, 4, 2, exitBg);

  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'mountain_valley', player, env, time);
    drawOutdoorSkyBirdShadows(ctx, 'mountain_valley', env, time);
  });

  const props: DepthSortableProp[] = [
    { y: 34, draw: () => drawHiResPineTree(ctx, 36, 34, time) },
    { y: 34, draw: () => drawHiResRedMapleTree(ctx, 218, 34, time) },
    {
      y: 56,
      draw: () => {
        // North pool rim boulders & twin warm stone lanterns framing hot spring
        drawHiResMountainBoulder(ctx, 88, 56, 8, 5, true);
        drawHiResMountainBoulder(ctx, 168, 56, 8, 5, true);
        drawHiResStoneLantern(ctx, 152, 114, time);
        drawHiResStoneLantern(ctx, 360, 114, time);
      },
    },
    {
      y: 68,
      draw: () => drawHotspringShishiOdoshi(ctx, time),
    },
    {
      y: 97.5,
      draw: () =>
        drawHotspringTowelRack(ctx, highlightedSpot === 'towel_rack'),
    },
    {
      y: 115,
      draw: () => {
        // Southern mossy rim boulders & shrubs framing pool foreground
        drawHiResMountainBoulder(ctx, 84, 114, 7, 4, true);
        drawHiResMountainBoulder(ctx, 170, 114, 7, 4, true);
        drawHiResShrubCluster(ctx, 64, 114, 9, 4, true);
      },
    },
  ];

  if (showWangSoaking) {
    props.push({
      y: 72,
      draw: () => drawWangRelaxingInHotspring(ctx, time),
    });
  }

  renderDepthSortedProps(ctx, props, player, time, 'mountain_hotspring', suanniao);

  // Soft geothermal mist veil & multi-layered rising curling steam plumes above pool
  const veilAlpha = 0.08 + 0.04 * Math.sin(time * 1.3);
  hBlob(ctx, 256, 164, 82, 42, `rgba(235, 252, 255, ${veilAlpha.toFixed(3)})`);
  for (let i = 0; i < 10; i++) {
    const cycle = (time * (0.28 + (i % 3) * 0.07) + i * 0.19) % 1;
    const baseX = 178 + i * 16;
    const drift = Math.round(Math.sin(time * 1.8 + i * 1.2 + cycle * 4) * 5);
    const sy = Math.round(202 - (i % 3) * 18 - cycle * 88);
    const fade = Math.sin(cycle * Math.PI);
    const alpha = (0.34 * fade).toFixed(2);
    const rx = 7 + Math.round(cycle * 5);
    const ry = 4 + Math.round(cycle * 2);
    hBlob(ctx, baseX + drift, sy, rx, ry, `rgba(244, 253, 255, ${alpha})`);
    if (i % 2 === 0) {
      hpx(ctx, baseX + drift - 3, sy - 4, 5, 2, `rgba(255, 255, 255, ${(0.24 * fade).toFixed(2)})`);
    }
  }

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, time);
  });
  renderExpansionParticles(ctx, particles);
  withLogicalScale(ctx, () => {
    drawCourtyardWeatherAndTime(ctx, env, time, 'mountain_valley');
  });

  if (showLanternGlow) {
    const glowFactor = Math.max(
      light.warmEveningFactor,
      env.weather === 'rainy' ? 0.55 : 0
    );
    for (const lx of [152, 360]) {
      drawRadialGlowSprite(
        ctx,
        lx,
        82,
        74,
        [
          { offset: 0, r: 255, g: 210, b: 110, a: 0.34 },
          { offset: 1, r: 255, g: 174, b: 74, a: 0 },
        ],
        glowFactor,
        4
      );
    }
  }

  if (highlightedSpot) {
    const anchors: Record<MountainHotspringInteractId, [number, number]> = {
      exit_mountain_valley: [128, 166],
      hotspring_pool: [128, 46],
      towel_rack: [206, 62],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = MOUNTAIN_HOTSPRING_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ============================================================================
// 7. Tea Cabin Backyard / Drying Yard (茶室后院/晒茶坪 — 512x384 HIRES)
// ============================================================================

function drawTeaYardFlagstone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  variant: number,
  mossCorner = false
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw < 6 || rh < 6) return;

  const topFaces = ['#C5BDA9', '#B9B19D', '#CDC5B1', '#AEA693', '#BFB7A4'];
  const midColor = topFaces[Math.abs(variant) % topFaces.length];
  const topBevel = variant % 3 === 0 ? '#ECE5D2' : '#E2DBC7';
  const leftBevel = '#D6CEBA';
  const frontThickness = variant % 2 === 0 ? '#736B5D' : '#686053';

  // Ground contact drop shadow & chamfered outer stone silhouette
  hpx(ctx, rx + 1, ry + rh - 1, rw - 1, 3, 'rgba(34, 24, 14, 0.34)');
  hpx(ctx, rx + 1, ry, rw - 2, rh, '#463F36');
  hpx(ctx, rx, ry + 1, rw, rh - 2, '#463F36');

  // 3D front vertical chiseled stone thickness (3px lower face)
  hpx(ctx, rx + 1, ry + rh - 4, rw - 2, 3, frontThickness);
  hpx(ctx, rx + 2, ry + rh - 2, rw - 4, 1, '#544D42');

  // Top flat hewn stone plane
  const topH = Math.max(3, rh - 5);
  hpx(ctx, rx + 1, ry + 1, rw - 2, topH, midColor);
  hpx(ctx, rx + 2, ry + 1, rw - 5, 2, topBevel);
  hpx(ctx, rx + 1, ry + 2, 2, Math.max(1, topH - 2), leftBevel);
  hpx(ctx, rx + 2, ry + topH, rw - 4, 1, '#8F8776'); // upper lip edge above chisel face

  // Subtle surface chisel pitting, hairline fracture & quartz glint
  if (rw >= 14 && topH >= 7) {
    if (variant % 2 === 0) {
      hpx(ctx, rx + Math.floor(rw * 0.35), ry + 4, 4, 1, '#8A8271');
      hpx(ctx, rx + Math.floor(rw * 0.35) + 3, ry + 5, 2, 2, '#8A8271');
    } else {
      hpx(ctx, rx + Math.floor(rw * 0.55), ry + 5, 3, 1, '#98907E');
    }
    hpx(ctx, rx + 4, ry + 3, 2, 1, '#F2ECDC');
  }

  // Lush corner moss clinging to stone edge
  if (mossCorner) {
    hpx(ctx, rx + 2, ry + rh - 5, 6, 3, '#3F6F34');
    hpx(ctx, rx + 3, ry + rh - 6, 4, 2, '#5F9A4B');
    hpx(ctx, rx + 4, ry + rh - 6, 2, 1, '#84C368');
  }
}

function drawTeaYardWovenSieve(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  state: 'empty' | 'fresh' | 'withered' | 'curing',
  seed: number,
  timeSec: number,
  leaning = false
) {
  // Multi-layered directional drop shadow (sun from NW -> shadow toward SE)
  hBlob(ctx, cx + 2, cy + 5, rx + 2, ry + 1, 'rgba(22, 12, 5, 0.28)');
  hBlob(ctx, cx + 1, cy + 3, rx + 1, ry, 'rgba(26, 14, 6, 0.42)');

  if (leaning) {
    // Tilted standing bamboo sieve leaning against fence/post, showing underside bamboo cross-ribs
    hBlob(ctx, cx, cy, rx + 1, ry + 1, '#3D250D');
    hBlob(ctx, cx, cy, rx, ry, '#8C6228');
    hBlob(ctx, cx - 1, cy - 1, Math.max(3, rx - 2), Math.max(3, ry - 2), '#C79B4C');
    hpx(ctx, cx - Math.floor(rx * 0.5), cy - ry + 1, Math.max(4, rx), 2, '#F6DA9C');
    // Concave inner dish & crossed split-bamboo support ribs
    hBlob(ctx, cx + 1, cy + 1, Math.max(2, rx - 3), Math.max(2, ry - 3), '#63431B');
    hBlob(ctx, cx + 1, cy + 1, Math.max(2, rx - 4), Math.max(2, ry - 4), '#A67D3A');
    hpx(ctx, cx - Math.max(2, rx - 5), cy, Math.max(4, (rx - 5) * 2), 2, '#6E4C1E');
    hpx(ctx, cx - 1, cy - Math.max(2, ry - 5), 2, Math.max(4, (ry - 5) * 2), '#6E4C1E');
    if (state !== 'empty') {
      const leafCol = state === 'withered' ? '#497A39' : '#58A846';
      hBlob(ctx, cx + 1, cy + 2, Math.max(2, rx - 5), Math.max(2, ry - 5), leafCol);
    }
    return;
  }

  // 3D tapered cylindrical outer bamboo basket belly visible below top rim
  hBlob(ctx, cx, cy + 4, rx + 1, ry, '#3B230B');
  hBlob(ctx, cx, cy + 2, rx + 1, ry, '#744D1E');
  hBlob(ctx, cx - 1, cy + 2, Math.max(4, rx - 1), ry, '#9A692C');
  // Woven vertical cane ribs & dark diagonal rattan knots along lower basket wall
  for (let wx = -rx + 4; wx <= rx - 4; wx += 4) {
    const wallY = cy + Math.round(ry * Math.sqrt(Math.max(0.15, 1 - (wx / (rx + 1)) ** 2)));
    hpx(ctx, cx + wx, wallY - 1, 2, 3, wx < 0 ? '#C79647' : '#5E3D16');
  }

  // Thick braided double-ring split-bamboo rim collar (包边竹圈)
  hBlob(ctx, cx, cy, rx + 1, ry, '#452A0E');
  hBlob(ctx, cx, cy, rx, ry - 1, '#BF9243');
  // Directional NW sunlit rim highlight arc & specular glint
  hBlob(ctx, cx - 1, cy - 1, Math.max(4, rx - 1), Math.max(3, ry - 2), '#E7C374');
  hpx(ctx, cx - Math.floor(rx * 0.6), cy - ry + 1, Math.max(5, Math.floor(rx * 0.9)), 2, '#F9E1A4');
  hpx(ctx, cx - Math.floor(rx * 0.35), cy - ry + 1, Math.max(3, Math.floor(rx * 0.45)), 1, '#FFF6D4');
  // Shaded SE lower-right rim arc
  hpx(ctx, cx + 1, cy + ry - 2, Math.max(4, Math.floor(rx * 0.65)), 2, '#875D21');

  // Rattan lashing stitches (藤条包边扣) rhythmically wrapping the bamboo rim
  for (let sx = -rx + 5; sx <= rx - 5; sx += 6) {
    hpx(ctx, cx + sx, cy - ry + 1, 1, 2, '#5C3B15');
    hpx(ctx, cx + sx + 1, cy - ry + 1, 1, 1, '#FFF2C6');
    hpx(ctx, cx + sx, cy + ry - 2, 1, 2, '#4A2F0F');
  }

  // Deep concave interior wall crescent shadow (cast by raised NW rim into bowl)
  hBlob(ctx, cx, cy + 1, Math.max(3, rx - 3), Math.max(2, ry - 3), '#4D3212');
  hBlob(ctx, cx + 1, cy + 1, Math.max(3, rx - 4), Math.max(2, ry - 4), '#734E20');
  hBlob(ctx, cx + 1, cy + 2, Math.max(3, rx - 4), Math.max(2, ry - 4), '#9E7736');

  const bowlRx = Math.max(3, rx - 4);
  const bowlRy = Math.max(2, ry - 4);

  if (state === 'empty') {
    // Staggered over-under split-bamboo twill/herringbone weave inside basket
    for (let gy = -bowlRy + 2; gy <= bowlRy - 2; gy += 2) {
      const t = gy / (bowlRy + 0.4);
      const halfSpan = Math.max(2, Math.round(bowlRx * Math.sqrt(Math.max(0, 1 - t * t))));
      const rowShift = (Math.abs(gy) % 4) * 2;
      for (let gx = -halfSpan + 1; gx <= halfSpan - 2; gx += 4) {
        const isOver = ((gx + rowShift) % 8 + 8) % 8 < 4;
        hpx(ctx, cx + gx, cy + gy, 3, 1, isOver ? '#E2C17A' : '#8A6327');
      }
    }
    // Subtle deep inner rim bounce-light on lower-right bowl curve
    hpx(ctx, cx, cy + bowlRy - 1, Math.max(3, Math.floor(bowlRx * 0.7)), 1, '#CFA554');
  } else {
    // Richly shaded organic tea-leaf mound with inner-rim ambient occlusion & crisp bud highlights
    const deep =
      state === 'withered' ? '#23411C' : state === 'curing' ? '#2F5523' : '#265E22';
    const dark =
      state === 'withered' ? '#325A28' : state === 'curing' ? '#437331' : '#378230';
    const mid =
      state === 'withered' ? '#4B7E3B' : state === 'curing' ? '#639E46' : '#57B34C';
    const hi =
      state === 'withered' ? '#74AE5B' : state === 'curing' ? '#92CA67' : '#8CE677';
    const tip =
      state === 'withered' ? '#9FD482' : state === 'curing' ? '#C4EA92' : '#D5FFBA';

    // Recessed rim occlusion ring + leaf bed
    hBlob(ctx, cx, cy + 1, bowlRx, bowlRy, deep);
    hBlob(ctx, cx + 1, cy + 1, Math.max(3, bowlRx - 1), Math.max(2, bowlRy - 1), dark);
    hBlob(ctx, cx, cy, Math.max(2, bowlRx - 2), Math.max(2, bowlRy - 2), mid);

    // Sculpted layered leaf clusters with sunlit top-left tips and cast micro-shadows
    const mounds = [
      [-Math.floor(bowlRx * 0.48), -Math.floor(bowlRy * 0.3), 6, 4],
      [Math.floor(bowlRx * 0.14), -Math.floor(bowlRy * 0.25), 6, 3],
      [-Math.floor(bowlRx * 0.2), Math.floor(bowlRy * 0.14), 7, 4],
      [Math.floor(bowlRx * 0.32), Math.floor(bowlRy * 0.12), 5, 3],
    ];
    for (let i = 0; i < mounds.length; i++) {
      const [mx, my, mw, mh] = mounds[i];
      hpx(ctx, cx + mx + 1, cy + my + 1, mw, mh, deep);
      hpx(ctx, cx + mx, cy + my, mw, Math.max(2, mh - 1), i % 2 === 0 ? hi : mid);
      hpx(ctx, cx + mx, cy + my, Math.max(2, mw - 2), 2, hi);
      hpx(ctx, cx + mx + 1, cy + my, Math.max(2, mw - 3), 1, tip);
    }

    // Subtle sunlit dew / leaf-gloss sparkle
    if (Math.sin(timeSec * 3.1 + seed * 1.7) > 0.38) {
      hpx(ctx, cx - 3 + (seed % 5), cy - 2, 2, 2, '#F2FFDC');
    }
  }
}

function drawTeaYardPerimeterRack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  leafMode: 'fresh' | 'curing' | 'withered',
  timeSec: number
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(width);

  // Soft directional ground shadow & cast shadow streaks beneath frame legs
  hBlob(ctx, rx + rw / 2 + 2, ry + 42, rw * 0.55, 6, 'rgba(20, 12, 6, 0.34)');
  hpx(ctx, rx + 2, ry + 41, 14, 4, 'rgba(20, 12, 6, 0.44)');
  hpx(ctx, rx + rw - 14, ry + 41, 14, 4, 'rgba(20, 12, 6, 0.44)');

  // Rear shaded cedar A-frame uprights & stone footing blocks
  hRect(ctx, rx + 7, ry, 7, 41, '#4F2D16', '#221006');
  hpx(ctx, rx + 8, ry + 1, 2, 37, '#6F4222');
  hRect(ctx, rx + rw - 14, ry, 7, 41, '#4F2D16', '#221006');
  hpx(ctx, rx + rw - 13, ry + 1, 2, 37, '#6F4222');

  // Diagonal wooden side X-braces connecting front & rear posts
  for (let b = 0; b < 3; b++) {
    hpx(ctx, rx + 5 + b, ry + 18 + b * 4, 4, 5, '#593319');
    hpx(ctx, rx + rw - 9 - b, ry + 18 + b * 4, 4, 5, '#593319');
  }

  // Front chamfered cedar legs with left NW sunlight bevel, wood knots & stone foot pads
  hRect(ctx, rx + 2, ry + 5, 9, 39, '#794723', '#2B1508');
  hpx(ctx, rx + 3, ry + 6, 3, 36, '#B0703E');
  hpx(ctx, rx + 4, ry + 8, 1, 18, '#D1935E'); // crisp front-left specular wood edge
  hpx(ctx, rx + 8, ry + 7, 2, 35, '#522E14'); // right shaded face
  hpx(ctx, rx + 1, ry + 42, 11, 3, '#6F695E');

  hRect(ctx, rx + rw - 11, ry + 5, 9, 39, '#794723', '#2B1508');
  hpx(ctx, rx + rw - 10, ry + 6, 3, 36, '#B0703E');
  hpx(ctx, rx + rw - 9, ry + 8, 1, 18, '#D1935E');
  hpx(ctx, rx + rw - 5, ry + 7, 2, 35, '#522E14');
  hpx(ctx, rx + rw - 12, ry + 42, 11, 3, '#6F695E');

  // Upper beveled timber tie-beam & protruding mortise-tenon wooden pegs
  hRect(ctx, rx + 4, ry + 1, rw - 8, 5, '#8A532A', '#2B1508');
  hpx(ctx, rx + 5, ry + 2, rw - 10, 2, '#CF935A');
  hpx(ctx, rx + 1, ry + 2, 3, 3, '#A86E3E');
  hpx(ctx, rx + rw - 4, ry + 2, 3, 3, '#A86E3E');

  // Twin cylindrical horizontal bamboo support poles with node ridges, shadows & hemp lashings
  for (const py of [ry + 12, ry + 28]) {
    hpx(ctx, rx + 1, py + 5, rw - 2, 2, 'rgba(22, 12, 5, 0.34)'); // pole shadow on rear fence
    hRect(ctx, rx, py, rw, 6, '#9E7835', '#3B280D');
    hpx(ctx, rx + 1, py + 1, rw - 2, 2, '#DFBE72');
    hpx(ctx, rx + 3, py + 1, rw - 6, 1, '#F8E3A6'); // sunlit upper pole streak
    hpx(ctx, rx + 2, py + 4, rw - 4, 1, '#684B1B'); // lower pole belly shadow
    for (let nx = rx + 18; nx < rx + rw - 10; nx += 24) {
      hpx(ctx, nx, py + 1, 1, 4, '#543A13');
      hpx(ctx, nx + 1, py + 1, 1, 4, '#EFE0AD'); // bamboo joint ridge highlight
    }
    // Criss-cross hemp cord lashings with hanging knot tails
    for (const lx of [rx + 4, rx + rw - 9]) {
      hpx(ctx, lx, py, 5, 6, '#D9BC7C');
      hpx(ctx, lx + 1, py + 1, 3, 2, '#F4E0A8');
      hpx(ctx, lx + 2, py + 3, 2, 1, '#8C692B');
      hpx(ctx, lx + 2, py + 6, 1, 3, '#B8924C');
    }
  }

  // Three staggered 3D woven bamboo sieves resting on upper & lower bamboo poles
  const spacing = Math.floor((rw - 22) / 3);
  for (let i = 0; i < 3; i++) {
    const sx = rx + 19 + i * spacing;
    const sy = i % 2 === 0 ? ry + 11 : ry + 26;
    drawTeaYardWovenSieve(ctx, sx, sy, 13, 8, leafMode, i + rx, timeSec);
  }
}

function drawTeaYardCourtyard(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number,
  exitHighlighted: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const isWarmEvening =
    light.warmEveningFactor > 0.2 || env.timeOfDay === 'sunset' || env.timeOfDay === 'night';

  drawCachedLayer(
    ctx,
    'tea_yard_static',
    HI_W,
    HI_H,
    'v5',
    (offCtx) => {
      // 1. Multi-layered alpine meadow turf surrounding the courtyard
      hpx(offCtx, 0, 0, HI_W, HI_H, '#385D2E');
      for (const gl of [
        { x: 256, y: 210, rx: 238, ry: 158, c: '#48763C' },
        { x: 256, y: 198, rx: 210, ry: 136, c: '#588C46' },
        { x: 76, y: 120, rx: 48, ry: 36, c: '#406B35' },
        { x: 438, y: 124, rx: 50, ry: 36, c: '#406B35' },
      ]) {
        hBlob(offCtx, gl.x, gl.y, gl.rx, gl.ry, gl.c);
      }

      // 2. Organic Packed Loamy Soil Courtyard (泥土层) with scalloped turf-overhang border
      // Damp outer soil lip shadowed under grass overhang (x: 38..474, y: 72..346)
      hpx(offCtx, 38, 72, 436, 274, '#4F3826');
      hpx(offCtx, 42, 75, 428, 268, '#7A5B3E');
      hpx(offCtx, 46, 79, 420, 260, '#8E6C4B');

      // Warm sun-baked packed dirt paths & worn clearings around props
      for (const dp of [
        { x: 124, y: 184, rx: 74, ry: 58, c: '#9B7754' },
        { x: 386, y: 182, rx: 72, ry: 54, c: '#9B7754' },
        { x: 256, y: 236, rx: 112, ry: 88, c: '#A37E5B' },
        { x: 124, y: 188, rx: 54, ry: 34, c: '#745438' }, // subtle earth hollow under bamboo rack
        { x: 386, y: 176, rx: 48, ry: 30, c: '#745438' }, // worn earth hollow under winnowing mill
        { x: 256, y: 288, rx: 64, ry: 44, c: '#AC8763' }, // sunlit dirt around walkway
      ]) {
        hBlob(offCtx, dp.x, dp.y, dp.rx, dp.ry, dp.c);
      }

      // Rich soil micro-texture: dark loam clods, warm sand flecks & tiny dried grass blades
      for (let sy = 84; sy < 338; sy += 12) {
        for (let sx = 48; sx < 464; sx += 16) {
          const h = (sx * 13 + sy * 7) % 19;
          if (h < 5) {
            hpx(offCtx, sx + (h % 4), sy + (h % 3), 3, 2, '#65482F');
          } else if (h < 10) {
            hpx(offCtx, sx + 4, sy + 2, 2, 1, '#BA966E');
          } else if (h === 12) {
            hpx(offCtx, sx + 2, sy + 4, 4, 2, '#73553A');
          }
        }
      }

      // Scalloped grassy turf overhang lips biting naturally into outer soil perimeter
      for (let gx = 42; gx < 470; gx += 20) {
        if (gx < 210 || gx > 300) {
          hBlob(offCtx, gx + 4, 344, 9, 4, '#447038');
          hpx(offCtx, gx + 1, 342, 6, 2, '#68A050');
        }
        hBlob(offCtx, gx + 6, 74, 8, 4, '#3B6330');
        hpx(offCtx, gx + 3, 73, 5, 2, '#598D46');
      }
      for (let gy = 84; gy < 338; gy += 22) {
        hBlob(offCtx, 42, gy, 5, 8, '#416C35');
        hpx(offCtx, 40, gy - 2, 3, 4, '#639B4B');
        hBlob(offCtx, 470, gy, 5, 8, '#416C35');
        hpx(offCtx, 469, gy - 2, 3, 4, '#639B4B');
      }

      // 3. Dedicated Chiseled Dark-Slate Hearth Pad beneath Roasting Wok Stove (x: 202..310, y: 90..164)
      hpx(offCtx, 200, 90, 112, 76, '#33271D'); // recessed earth border
      hRect(offCtx, 202, 92, 108, 72, '#4E5458', '#25292C');
      for (let row = 0; row < 4; row++) {
        const sy = 95 + row * 17;
        const shift = (row % 2) * 10;
        for (let sx = 206 + shift; sx < 304; sx += 24) {
          const sw = Math.min(22, 306 - sx);
          const slate = (row + sx) % 3 === 0 ? '#6A7177' : '#5E656B';
          hpx(offCtx, sx, sy, sw, 15, '#2A2F33');
          hpx(offCtx, sx + 1, sy + 1, sw - 2, 11, slate);
          hpx(offCtx, sx + 2, sy + 1, Math.max(4, sw - 5), 2, '#9199A0');
          hpx(offCtx, sx + 1, sy + 12, sw - 2, 2, '#3D4246');
        }
      }
      // Warm charcoal ash sweep & hearth broom resting at stove apron
      hBlob(offCtx, 256, 165, 28, 7, 'rgba(30, 26, 22, 0.42)');

      // 4. Hand-Laid 3D Stardew Flagstone Courtyard & Branching Stone Paths (石板路)
      // Central flagstone promenade connecting rear cabin door -> hearth plaza
      const centralSlabs: Array<[number, number, number, number, boolean]> = [
        // Threshold apron (y: 318..342)
        [222, 320, 32, 20, true],
        [256, 320, 34, 20, false],
        // Lower walkway (y: 294..317)
        [214, 296, 26, 20, false],
        [242, 294, 30, 22, false],
        [274, 296, 24, 20, true],
        // Mid walkway (y: 270..292)
        [220, 272, 28, 20, false],
        [250, 270, 28, 22, false],
        [280, 272, 22, 18, false],
        // Central junction plaza (y: 220..268)
        [204, 244, 28, 22, true],
        [234, 246, 28, 20, false],
        [264, 244, 30, 22, false],
        [296, 248, 22, 18, false],
        [198, 218, 28, 22, false],
        [228, 220, 28, 22, false],
        [258, 218, 26, 22, true],
        [286, 220, 26, 20, false],
        // Upper stone apron before hearth (y: 168..216)
        [214, 192, 28, 22, false],
        [244, 194, 26, 22, false],
        [272, 192, 28, 22, true],
        [220, 170, 24, 18, false],
        [246, 170, 24, 18, false],
        [272, 170, 22, 18, false],
      ];

      // West branching stepping-stone path -> Interactive Timber Drying Rack (bamboo_trays)
      const westBranch: Array<[number, number, number, number, boolean]> = [
        [170, 226, 24, 18, true],
        [142, 230, 24, 18, false],
        [114, 232, 24, 18, false],
        [86, 228, 24, 18, true],
        [84, 252, 20, 16, false],
        [112, 256, 22, 16, false],
        [142, 254, 20, 16, true],
        // North side stepping stones beside drying rack
        [92, 102, 22, 16, true],
        [120, 96, 24, 16, false],
        [150, 102, 22, 16, false],
      ];

      // East branching stepping-stone path -> Winnowing Mill (winnowing_mill)
      const eastBranch: Array<[number, number, number, number, boolean]> = [
        [314, 218, 24, 18, false],
        [342, 220, 26, 18, true],
        [372, 222, 26, 18, false],
        [402, 218, 24, 18, false],
        [356, 244, 22, 16, false],
        [386, 246, 22, 16, true],
        // East side stepping stones leading around mill
        [342, 104, 24, 16, false],
        [372, 98, 24, 16, true],
        [402, 104, 22, 16, false],
      ];

      // Scattered cozy courtyard corner flagstones
      const cornerSlabs: Array<[number, number, number, number, boolean]> = [
        [56, 286, 22, 16, true],
        [84, 294, 20, 14, false],
        [424, 284, 22, 16, true],
        [398, 294, 20, 14, false],
        [182, 296, 22, 16, false],
        [308, 296, 22, 16, true],
      ];

      const allSlabs = [...centralSlabs, ...westBranch, ...eastBranch, ...cornerSlabs];
      for (let i = 0; i < allSlabs.length; i++) {
        const [sx, sy, sw, sh, moss] = allSlabs[i];
        drawTeaYardFlagstone(offCtx, sx, sy, sw, sh, i * 3 + Math.floor(sx / 17), moss);
      }

      // Mossy dressed curb border stones framing the door apron & outer soil corners
      for (let cx = 44; cx < 214; cx += 22) {
        drawTeaYardFlagstone(offCtx, cx, 336, 18, 9, cx, cx % 44 === 0);
      }
      for (let cx = 298; cx < 466; cx += 22) {
        drawTeaYardFlagstone(offCtx, cx, 336, 18, 9, cx + 3, cx % 44 === 12);
      }

      // Scattered river pebbles, clover tufts, stray dried tea flecks & fallen maple leaves on soil
      for (const [rx, ry, pal] of [
        [62, 104, 0],
        [446, 108, 2],
        [58, 322, 1],
        [450, 320, 3],
        [188, 266, 0],
        [324, 268, 2],
        [194, 138, 1],
        [316, 142, 3],
      ] as const) {
        drawHiResRiverPebble(offCtx, rx, ry, 3, 2, pal, false);
      }
      for (const [lx, ly, lc] of [
        [78, 98, '#D94836'],
        [104, 118, '#E87342'],
        [422, 110, '#D94836'],
        [96, 314, '#E87342'],
        [344, 316, '#D94836'],
        [176, 184, '#4E823C'], // stray dried tea leaf on packed earth
        [332, 196, '#4E823C'],
      ] as const) {
        hpx(offCtx, lx, ly, 3, 2, lc);
      }
      drawHiResCloverCluster(offCtx, 58, 254);
      drawHiResCloverCluster(offCtx, 444, 248);
      drawHiResCloverCluster(offCtx, 156, 318);
      drawHiResCloverCluster(offCtx, 356, 318);

      // 5. North Woven Bamboo Yard Fence + Timber Drying Racks (晒茶木架) & Corner Props (y: 0..74)
      hpx(offCtx, 0, 0, HI_W, 74, '#324F28');
      hpx(offCtx, 0, 0, HI_W, 18, '#456D37');
      for (let fx = 0; fx < HI_W; fx += 14) {
        hRect(offCtx, fx + 2, 14, 10, 58, fx % 28 === 0 ? '#7D9347' : '#71853F', '#303C19');
        hpx(offCtx, fx + 4, 16, 3, 54, '#A8BE64');
        hpx(offCtx, fx + 8, 16, 2, 54, '#5A6B2F');
        hpx(offCtx, fx + 2, 32, 10, 2, '#4A5724');
        hpx(offCtx, fx + 2, 52, 10, 2, '#4A5724');
      }
      // Horizontal cedar fence rails & hemp cord lashings
      hpx(offCtx, 0, 26, HI_W, 5, '#59371E');
      hpx(offCtx, 0, 27, HI_W, 2, '#8A5831');
      hpx(offCtx, 0, 54, HI_W, 5, '#59371E');
      hpx(offCtx, 0, 55, HI_W, 2, '#8A5831');

      // Sturdy cedar fence posts with stone plinths & beveled post caps
      for (const pxPos of [40, 152, 200, 312, 344, 466]) {
        hRect(offCtx, pxPos - 4, 14, 10, 60, '#693E20', '#291509');
        hpx(offCtx, pxPos - 2, 16, 3, 56, '#965A30');
        hRect(offCtx, pxPos - 5, 11, 12, 4, '#8A532B', '#291509');
        hpx(offCtx, pxPos - 4, 12, 10, 1, '#BC7845');
      }

      // North-West & North-East Multi-Tier Timber Tea-Drying Racks (四周晒茶木架 + 竹匾)
      drawTeaYardPerimeterRack(offCtx, 94, 28, 92, 'fresh', 0);
      drawTeaYardPerimeterRack(offCtx, 322, 28, 90, 'curing', 0);

      // Hanging sun-drying tea-herb garlands flanking the central hearth flue
      for (const gx of [214, 228, 282, 296]) {
        hpx(offCtx, gx + 3, 22, 2, 6, '#5E3B1E');
        hBlob(offCtx, gx + 4, 34, 5, 7, '#467634');
        hpx(offCtx, gx + 2, 30, 4, 4, '#6EA84E');
      }

      // Split oak firewood stack neatly piled left of the roasting stove (x: 190..214)
      for (let row = 0; row < 2; row++) {
        for (let lx = 190; lx <= 206; lx += 8) {
          const ly = 60 - row * 7;
          hRect(offCtx, lx, ly, 7, 7, '#7D4520', '#331A0A');
          hpx(offCtx, lx + 1, ly + 1, 5, 5, '#E2BA7E');
          hpx(offCtx, lx + 3, ly + 3, 2, 2, '#B8844A');
        }
      }

      // East of NE rack: glazed celadon & chestnut stoneware tea fermentation jars (x: 414..442)
      hRect(offCtx, 414, 45, 16, 25, '#4C7863', '#20362C');
      hpx(offCtx, 417, 48, 4, 17, '#73A68D');
      hRect(offCtx, 415, 41, 14, 5, '#EFE2C6', '#6B5B42');
      hRect(offCtx, 432, 49, 14, 21, '#8A4E2D', '#3D1E0E');
      hpx(offCtx, 434, 52, 4, 13, '#B87148');
      hRect(offCtx, 433, 45, 12, 5, '#D9C29C', '#5C472E');

      // West & East woven split-bamboo courtyard walls with charred-cedar posts & side tray racks
      hpx(offCtx, 0, 0, 38, HI_H, '#324B24');
      hpx(offCtx, 474, 0, 38, HI_H, '#324B24');
      for (let sy = 72; sy < 346; sy += 16) {
        hRect(offCtx, 6, sy, 30, 14, '#798E44', '#313C19');
        hpx(offCtx, 8, sy + 2, 26, 3, '#A2B85F');
        hRect(offCtx, 476, sy, 30, 14, '#798E44', '#313C19');
        hpx(offCtx, 478, sy + 2, 26, 3, '#A2B85F');
      }
      for (const py of [72, 150, 228, 306]) {
        hRect(offCtx, 31, py, 9, 18, '#59351C', '#241208');
        hpx(offCtx, 33, py + 2, 3, 14, '#87532E');
        hRect(offCtx, 472, py, 9, 18, '#59351C', '#241208');
        hpx(offCtx, 474, py + 2, 3, 14, '#87532E');
      }

      // West & East side 3D slatted timber lean-to drying racks (左右侧边立体木架与竹匾)
      for (const [rx, sideRight] of [
        [9, false],
        [473, true],
      ] as const) {
        // Wall cast shadow behind rack frame onto bamboo fence
        hpx(offCtx, rx + 2, 124, 30, 76, 'rgba(18, 12, 6, 0.34)');
        // Open slatted rear frame rails (revealing fence behind instead of solid flat box)
        hRect(offCtx, rx + 3, 122, 24, 72, '#4F2D15', '#241207');
        hpx(offCtx, rx + 7, 126, 16, 64, '#3B4F24'); // shaded fence backing peeking through
        // Chamfered 3D cedar side stiles with NW sunlight bevel & bottom stone footing
        hRect(offCtx, rx + 1, 124, 7, 72, '#7B4925', '#291509');
        hpx(offCtx, rx + 2, 126, 2, 68, '#B87743');
        hpx(offCtx, rx + 3, 128, 1, 36, '#DDA169');
        hRect(offCtx, rx + 22, 124, 7, 72, '#61381B', '#291509');
        hpx(offCtx, rx + 23, 126, 2, 68, '#8E562C');
        // Top beveled cedar cap & protruding wooden pegs
        hRect(offCtx, rx, 120, 30, 5, '#995E31', '#291509');
        hpx(offCtx, rx + 2, 121, 26, 2, '#D99E64');
        // Three cantilevered cylindrical bamboo shelf rails + cast shadow + tilted bamboo sieves
        for (const barY of [138, 158, 178]) {
          hpx(offCtx, rx + 3, barY + 4, 24, 3, 'rgba(20, 11, 5, 0.42)');
          hpx(offCtx, rx + 1, barY, 28, 5, '#422B0F');
          hpx(offCtx, rx + 2, barY + 1, 26, 3, '#A8823A');
          hpx(offCtx, rx + 2, barY + 1, 26, 1, '#F2D68B');
          hpx(offCtx, rx + 3, barY, 3, 5, '#DFC384');
          hpx(offCtx, rx + 24, barY, 3, 5, '#DFC384');
          drawTeaYardWovenSieve(
            offCtx,
            rx + (sideRight ? 14 : 16),
            barY - 3,
            12,
            7,
            barY === 158 ? 'withered' : 'curing',
            barY + rx,
            0
          );
        }
      }

      // Leaning spare woven bamboo sieves (showing crossed bamboo back-ribs!) & sawhorse drying benches
      drawTeaYardWovenSieve(offCtx, 46, 286, 10, 12, 'empty', 11, 0, true);
      drawTeaYardWovenSieve(offCtx, 464, 282, 10, 12, 'withered', 22, 0, true);
      // West 3D wooden tea-tray bench with resting fresh-leaf sieve & ground shadow
      hBlob(offCtx, 52, 115, 13, 4, 'rgba(22, 12, 5, 0.36)');
      hRect(offCtx, 40, 100, 24, 15, '#6B3E1E', '#291407');
      hpx(offCtx, 42, 101, 20, 3, '#C48850');
      hpx(offCtx, 42, 105, 5, 9, '#91582C');
      hpx(offCtx, 57, 105, 5, 9, '#542F16');
      drawTeaYardWovenSieve(offCtx, 52, 97, 13, 8, 'fresh', 33, 0);
      // East woven tea hamper & stacked double spare bamboo sieves with rim shadows
      hBlob(offCtx, 455, 118, 13, 4, 'rgba(22, 12, 5, 0.36)');
      hRect(offCtx, 444, 102, 22, 16, '#B88D48', '#442C10');
      hpx(offCtx, 446, 104, 18, 3, '#ECC97F');
      hpx(offCtx, 446, 110, 18, 2, '#8F682D');
      drawTeaYardWovenSieve(offCtx, 455, 99, 12, 7, 'empty', 43, 0);
      drawTeaYardWovenSieve(offCtx, 455, 93, 11, 6, 'empty', 44, 0);

      // 6. Tea Cabin Rear Clapboard Wall, Dressed Granite Plinth & Yard Props along South (y: 344..384)
      hpx(offCtx, 38, 344, 436, 40, '#5E351C');
      hpx(offCtx, 38, 344, 436, 4, '#3B1E0E');
      hpx(offCtx, 38, 348, 436, 6, '#888078');
      for (let bx = 42; bx < 470; bx += 18) {
        hpx(offCtx, bx, 349, 16, 4, '#A49B91');
      }
      for (let cy = 354; cy < 384; cy += 6) {
        hpx(offCtx, 38, cy, 436, 5, cy % 12 === 0 ? '#7D4827' : '#6E3E20');
        hpx(offCtx, 38, cy, 436, 1, '#9E5E35');
      }
      // Leaning bamboo courtyard broom, dustpan & coopered water pail beside rear door
      hpx(offCtx, 196, 336, 3, 34, '#8A5B2E');
      hpx(offCtx, 192, 364, 11, 11, '#DFBE70');
      hpx(offCtx, 193, 371, 9, 2, '#9E7734');
      hRect(offCtx, 304, 344, 18, 18, '#A66C3C', '#472710');
      hpx(offCtx, 306, 346, 14, 4, '#59A6BD');
      hpx(offCtx, 304, 352, 18, 2, '#D9AE54');
    },
    { alpha: false }
  );

  // Rear cabin casement windows glowing gently with indoor warmth (flanking rear door)
  const indoorWarm = rgbStr(
    mixPhaseRgb(light.weights, [242, 206, 152], [244, 218, 174], [255, 198, 114], [255, 178, 92])
  );
  for (const wx of [104, 376]) {
    hRect(ctx, wx, 356, 32, 20, '#3D2010', '#241007');
    hpx(ctx, wx + 3, 359, 26, 14, indoorWarm);
    hpx(ctx, wx + 15, 359, 2, 14, '#4F2813');
    hpx(ctx, wx + 3, 365, 26, 2, '#4F2813');
    hpx(ctx, wx + 5, 360, 6, 3, 'rgba(255, 255, 255, 0.35)');
  }

  // South Rear Door back into Tea Cabin 1F (x: 222..290, y: 334..384)
  hRect(ctx, 218, 332, 76, 14, '#703D1E', '#2E1609');
  hpx(ctx, 222, 334, 68, 4, '#A6683C');
  for (let sx = 224; sx < 288; sx += 12) {
    hpx(ctx, sx, 340, 10, 2, '#4D2812');
  }
  hRect(ctx, 228, 346, 56, 38, exitHighlighted ? '#B87744' : '#8D5128', '#381B0C');
  hpx(ctx, 232, 349, 48, 26, exitHighlighted ? '#CC8952' : '#9E5E31');
  hpx(ctx, 236, 352, 40, 9, indoorWarm);
  hpx(ctx, 255, 352, 2, 9, '#4D2812');
  hpx(ctx, 232, 365, 4, 3, '#E2B23E');
  hpx(ctx, 273, 365, 4, 3, '#F2C94C');
  hpx(ctx, 232, 376, 48, 6, indoorWarm);
  const arrowBob = Math.floor(timeSec * 2.6) % 2;
  const arrowCol = exitHighlighted ? '#FFF5B0' : '#FFE07D';
  hpx(ctx, 252, 368 + arrowBob, 8, 2, arrowCol);
  hpx(ctx, 254, 370 + arrowBob, 4, 2, arrowCol);

  if (isWarmEvening) {
    for (const wx of [120, 392]) {
      drawRadialGlowSprite(
        ctx,
        wx,
        366,
        24,
        [
          { offset: 0, r: 255, g: 204, b: 112, a: 0.28 },
          { offset: 1, r: 255, g: 162, b: 68, a: 0 },
        ],
        Math.max(light.warmEveningFactor, 0.35),
        4
      );
    }
  }

  // Swaying ferns, wildflowers & crisp soil-edge grass tufts
  const sw = Math.sin(timeSec * 2.0) > 0.45 ? 1 : 0;
  drawHiResFernCluster(ctx, 56, 322, sw);
  drawHiResFernCluster(ctx, 454, 322, -sw);
  drawHiResFernCluster(ctx, 54, 186, sw);
  drawHiResFernCluster(ctx, 456, 186, -sw);
  drawHiResWildflower(ctx, 76, 332, 'daisy', sw);
  drawHiResWildflower(ctx, 434, 332, 'pink_campion', -sw);
  drawHiResWildflower(ctx, 146, 114, 'buttercup', sw);
  drawHiResWildflower(ctx, 364, 118, 'bluebell', -sw);
  drawHiResGrassTuft(ctx, 64, 338, sw, true);
  drawHiResGrassTuft(ctx, 446, 338, -sw, true);
  drawHiResGrassTuft(ctx, 188, 128, sw, false);
  drawHiResGrassTuft(ctx, 324, 128, -sw, false);
}

function drawTeaYardBambooTrays(
  ctx: CanvasRenderingContext2D,
  freshCount: number,
  witheredCount: number,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 2.2..5.6 (70..179), y: 4.0..7.0 (128..224)
  const edgeCol = highlighted ? '#FFE169' : '#301808';

  // Soft multi-layered ground shadow & slatted pole shadows cast onto warm soil below
  hBlob(ctx, 125, 217, 60, 10, 'rgba(20, 12, 6, 0.34)');
  drawFloorDropShadow(ctx, 70, 213, 110, 11);

  // Rear shaded cedar trestle legs & back horizontal tie-beam
  hRect(ctx, 76, 125, 8, 24, '#4F2C14', edgeCol);
  hpx(ctx, 78, 127, 2, 18, '#744422');
  hRect(ctx, 164, 125, 8, 24, '#4F2C14', edgeCol);
  hpx(ctx, 166, 127, 2, 18, '#744422');

  // Open sunlit shaded under-frame space with ground-shadow stripes beneath poles (true 3D depth)
  hpx(ctx, 75, 134, 98, 72, 'rgba(42, 26, 14, 0.32)');
  hpx(ctx, 78, 134, 92, 66, 'rgba(28, 16, 8, 0.24)');

  // Sturdy mortise-and-tenon front cedar legs with chamfered NW bevels, diagonal knee braces & stone plinths
  hRect(ctx, 73, 198, 12, 26, '#6E4220', edgeCol);
  hpx(ctx, 75, 200, 4, 22, '#AA6B3B');
  hpx(ctx, 76, 201, 1, 18, '#D89A64'); // crisp sunlit edge highlight
  hpx(ctx, 81, 200, 2, 22, '#4A2A12');
  hpx(ctx, 72, 221, 14, 3, '#787266');
  hpx(ctx, 73, 221, 10, 1, '#B3ACA0');

  hRect(ctx, 163, 198, 12, 26, '#6E4220', edgeCol);
  hpx(ctx, 165, 200, 4, 22, '#AA6B3B');
  hpx(ctx, 166, 201, 1, 18, '#D89A64');
  hpx(ctx, 171, 200, 2, 22, '#4A2A12');
  hpx(ctx, 162, 221, 14, 3, '#787266');
  hpx(ctx, 163, 221, 10, 1, '#B3ACA0');

  // 3D front lower stretcher beam & diagonal tenon corner knee-braces
  hRect(ctx, 84, 207, 80, 7, '#593317', '#261206');
  hpx(ctx, 86, 208, 76, 2, '#995E31');
  hpx(ctx, 86, 212, 76, 1, '#361D0B');
  hpx(ctx, 85, 202, 6, 5, '#683D1D');
  hpx(ctx, 157, 202, 6, 5, '#683D1D');

  // Vertical cedar under-deck cross-ribs visible between bamboo poles
  for (const rx of [98, 124, 150]) {
    hpx(ctx, rx, 132, 4, 70, '#4E2D15');
    hpx(ctx, rx, 133, 1, 68, '#7A4A26');
  }

  // 5 horizontal cylindrical split-bamboo support poles with realistic nodes & shadow bands
  for (const py of [139, 154, 169, 184, 196]) {
    hpx(ctx, 73, py + 5, 102, 2, 'rgba(20, 11, 5, 0.34)');
    hpx(ctx, 73, py, 102, 5, '#422B0F');
    hpx(ctx, 73, py + 1, 102, 3, '#A6803A');
    hpx(ctx, 73, py + 1, 102, 2, '#DFBE74');
    hpx(ctx, 75, py + 1, 98, 1, '#F8E3A8');
    for (let nx = 90; nx <= 158; nx += 32) {
      hpx(ctx, nx, py + 1, 1, 3, '#543A13');
      hpx(ctx, nx + 1, py + 1, 1, 3, '#EFE0AD');
    }
  }

  // 3D Tilted Cedar Perimeter Frame Rails (outer beams wrapping the slatted bamboo deck)
  // Top beveled timber rail
  hRect(ctx, 68, 125, 112, 8, '#8E562B', edgeCol);
  hpx(ctx, 70, 126, 108, 3, '#D69B62');
  hpx(ctx, 72, 126, 104, 1, '#F2C792');
  hpx(ctx, 70, 131, 108, 1, '#542F15');
  // Front 3D apron beam with upper lip highlight & lower cast shadow
  hRect(ctx, 68, 199, 112, 9, '#794621', edgeCol);
  hpx(ctx, 70, 200, 108, 3, '#BA7C46');
  hpx(ctx, 71, 200, 106, 1, '#E0A86E');
  hpx(ctx, 70, 206, 108, 1, '#472710');
  // Left & Right side tilted rails with directional shading & mortise peg tips
  hRect(ctx, 68, 128, 7, 76, '#A66A38', edgeCol);
  hpx(ctx, 69, 130, 3, 72, '#DB9F66');
  hpx(ctx, 70, 132, 1, 68, '#F2C792');
  hRect(ctx, 173, 128, 7, 76, '#6E3F1E', edgeCol);
  hpx(ctx, 174, 130, 2, 72, '#965A2E');

  // Criss-cross hemp cord lashings & protruding wooden tenon pegs at all 4 rack corners
  for (const [lx, ly] of [
    [69, 127],
    [173, 127],
    [69, 201],
    [173, 201],
  ] as const) {
    hpx(ctx, lx, ly, 6, 6, '#DFC384');
    hpx(ctx, lx + 1, ly + 1, 4, 2, '#F7E3AC');
    hpx(ctx, lx + 2, ly + 3, 3, 1, '#9E7B3B');
    hpx(ctx, lx + 1, ly + 4, 2, 1, '#6E501E');
  }

  // Three deeply modeled 3D hand-woven bamboo drying sieves (竹匾) resting on bamboo poles
  const sieveState: 'empty' | 'fresh' | 'withered' =
    witheredCount > 0 ? 'withered' : freshCount > 0 ? 'fresh' : 'empty';

  for (const [tx, ty, idx] of [
    [98, 148, 0],
    [150, 148, 1],
    [124, 182, 2],
  ] as const) {
    drawTeaYardWovenSieve(ctx, tx, ty, 22, 13, sieveState, idx, timeSec);
  }

  // Cozy 3D woven bamboo tea-picking shoulder basket (采茶背篓) tucked at front-left
  hBlob(ctx, 81, 205, 11, 4, 'rgba(20, 12, 5, 0.42)');
  hRect(ctx, 71, 184, 20, 20, '#B58944', '#3D260D');
  hpx(ctx, 73, 186, 5, 16, '#D9B166'); // left sunlit basket curve
  hpx(ctx, 85, 186, 4, 16, '#845D24'); // right shaded curve
  // Cross-woven bamboo bands & shoulder strap loops
  hpx(ctx, 73, 189, 16, 2, '#7D5822');
  hpx(ctx, 73, 195, 16, 2, '#7D5822');
  hpx(ctx, 73, 185, 16, 3, '#ECCB7E');
  hpx(ctx, 75, 185, 10, 1, '#FFF1BA');
  hpx(ctx, 75, 188, 2, 7, '#633B1A'); // leather shoulder strap
  hpx(ctx, 85, 188, 2, 7, '#543014');
  hpx(ctx, 74, 182, 14, 4, freshCount > 0 ? '#50A645' : '#63441A');
  if (freshCount > 0) {
    hpx(ctx, 76, 181, 8, 2, '#8DE876');
    hpx(ctx, 77, 181, 4, 1, '#CEFFBA');
  }
}

function drawTeaYardRoastingWok(
  ctx: CanvasRenderingContext2D,
  witheredCount: number,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 6.8..9.2 (218..294), y: 3.0..5.0 (96..160)
  const edgeCol = highlighted ? '#FFE169' : '#33170D';
  drawFloorDropShadow(ctx, 218, 152, 76, 11);

  // Rear masonry chimney flue rising behind stove (x: 244..268, y: 74..100)
  hRect(ctx, 244, 74, 24, 26, '#6E5A4F', edgeCol);
  hpx(ctx, 246, 76, 8, 22, '#968073');
  hRect(ctx, 241, 71, 30, 5, '#4A3B33', '#241B17');
  hpx(ctx, 244, 72, 24, 2, '#B5A193');
  // Subtle rising woodsmoke wisps from chimney flue
  for (let w = 0; w < 3; w++) {
    const cyc = (timeSec * 0.45 + w * 0.33) % 1;
    const wx = 256 + Math.round(Math.sin(timeSec * 2.2 + w * 1.4) * 4);
    const wy = 66 - Math.round(cyc * 20);
    const alpha = (0.32 * Math.sin(cyc * Math.PI)).toFixed(2);
    hBlob(ctx, wx, wy, 5 + Math.round(cyc * 3), 3, `rgba(232, 236, 240, ${alpha})`);
  }

  // Hand-built terracotta-brick & lime-stucco tea-roasting stove body
  hRect(ctx, 216, 96, 80, 62, '#9E563E', edgeCol);
  hpx(ctx, 220, 100, 72, 54, '#B3674B');
  hpx(ctx, 222, 126, 68, 28, '#D8C7AE');
  for (let bx = 220; bx < 292; bx += 14) {
    hpx(ctx, bx, 102, 11, 5, bx % 28 === 0 ? '#A84E36' : '#8F422D');
    hpx(ctx, bx + 2, 102, 7, 2, '#D87F60');
  }
  // Beveled 3D granite stove deck top
  hRect(ctx, 214, 94, 84, 8, '#6E6964', edgeCol);
  hpx(ctx, 216, 95, 80, 3, '#BAB4AC');
  hpx(ctx, 216, 99, 80, 2, '#4A4642');

  // Arched cast-iron firebox chamber with flickering multi-layer flames & glowing embers
  hRect(ctx, 236, 133, 40, 25, '#26140D', '#4A2416');
  hpx(ctx, 239, 136, 34, 21, '#170A05');
  hpx(ctx, 242, 152, 28, 3, '#C93818');
  hpx(ctx, 246, 152, 20, 2, '#FFA834');
  const f1 = Math.round(Math.sin(timeSec * 9.5) * 1.5);
  const f2 = Math.round(Math.cos(timeSec * 12.2) * 1.5);
  hpx(ctx, 244, 144 + f1, 7, 8, '#E84818');
  hpx(ctx, 252, 140 + f2, 9, 12, '#FF7D29');
  hpx(ctx, 262, 144 - f1, 6, 8, '#E84818');
  hpx(ctx, 254, 144 + f2, 5, 7, '#FFE46B');
  const sparkY = 141 - ((Math.floor(timeSec * 6) + 1) % 4);
  hpx(ctx, 255 + f1, sparkY, 2, 2, '#FFF5B8');

  // Deep seasoned cast-iron tea-roasting wok (炒茶锅) with rim highlights
  hBlob(ctx, 256, 114, 28, 16, '#181A1E');
  hBlob(ctx, 256, 112, 25, 13, '#383E47');
  hBlob(ctx, 256, 112, 21, 10, '#22262C');
  hpx(ctx, 235, 108, 13, 2, '#7D8796');
  hBlob(ctx, 256, 112, 17, 8, witheredCount > 0 ? '#5AA846' : '#395E30');
  if (witheredCount > 0) {
    hpx(ctx, 246, 109, 8, 3, '#8BE070');
    hpx(ctx, 258, 112, 7, 3, '#8BE070');
    for (let s = 0; s < 3; s++) {
      const cyc = (timeSec * 0.75 + s * 0.32) % 1;
      const sx = 247 + s * 9 + Math.round(Math.sin(timeSec * 3.5 + s) * 2);
      const sy = 104 - Math.round(cyc * 18);
      hpx(ctx, sx, sy, 3, 5, `rgba(245, 252, 245, ${(0.72 * Math.sin(cyc * Math.PI)).toFixed(2)})`);
    }
  }

  // Twin carved oak tea-turning paddles, hanging linen cloth & celadon tasting bowl
  hpx(ctx, 283, 98, 4, 22, '#C88D50');
  hpx(ctx, 281, 118, 8, 6, '#DFAA6E');
  hRect(ctx, 278, 134, 10, 14, '#EFE5CF', '#8A7B63');
  hRect(ctx, 220, 90, 9, 5, '#68A388', '#29473A');
  hpx(ctx, 222, 91, 5, 2, '#AEE3C8');
}

function drawTeaYardWinnowingMill(
  ctx: CanvasRenderingContext2D,
  finishedCount: number,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 10.6..13.6 (339..435), y: 4.2..6.6 (134..211)
  const edgeCol = highlighted ? '#FFE169' : '#3B1E0B';
  drawFloorDropShadow(ctx, 340, 204, 96, 11);

  // Mortise-and-tenon cedar timber legs with stone foot pads & lower crossbar
  hRect(ctx, 344, 184, 10, 26, '#6E3F1E', edgeCol);
  hpx(ctx, 346, 186, 3, 22, '#A46438');
  hRect(ctx, 418, 184, 10, 26, '#6E3F1E', edgeCol);
  hpx(ctx, 420, 186, 3, 22, '#A46438');
  hRect(ctx, 353, 192, 66, 5, '#593218', '#2C1709');
  hpx(ctx, 355, 193, 62, 2, '#8B532A');

  // Main cedar winnowing body & tapered grain-sorting chute
  hRect(ctx, 338, 146, 96, 46, '#9E653A', edgeCol);
  hpx(ctx, 342, 150, 88, 38, '#B67A4A');
  hpx(ctx, 342, 149, 88, 4, '#DBA069');
  for (let py = 158; py <= 182; py += 8) {
    hpx(ctx, 342, py, 88, 1, '#784623');
  }
  for (const [bx, by] of [
    [343, 151],
    [427, 151],
    [343, 184],
    [427, 184],
  ] as const) {
    hpx(ctx, bx, by, 3, 3, '#3B3F45');
  }

  // Tapered pyramidal wooden feed hopper (漏斗) filled with finished emerald tea
  hRect(ctx, 390, 122, 42, 26, '#B87B48', edgeCol);
  hpx(ctx, 394, 125, 34, 20, '#CE915C');
  hRect(ctx, 387, 118, 48, 6, '#8B5228', edgeCol);
  hpx(ctx, 390, 119, 42, 2, '#E8B278');
  hpx(ctx, 396, 126, 30, 8, finishedCount > 0 ? '#2D612D' : '#5E4226');
  if (finishedCount > 0) {
    hpx(ctx, 400, 127, 14, 3, '#4B8E44');
  }

  // Cylindrical drum housing & smoothly rotating 4-blade wooden fan + iron crank handle
  hBlob(ctx, 366, 169, 21, 21, '#361D0C');
  hBlob(ctx, 366, 169, 18, 18, '#6B3F20');
  hBlob(ctx, 366, 169, 15, 15, '#4A2B14');
  const fanStep = Math.floor(timeSec * 8) % 4;
  if (fanStep === 0 || fanStep === 2) {
    const off = fanStep === 0 ? 0 : 2;
    hpx(ctx, 364 + off - 1, 154, 4, 30, '#E8C684');
    hpx(ctx, 351, 167 + off - 1, 30, 4, '#E8C684');
  } else {
    for (let d = -10; d <= 10; d += 2) {
      hpx(ctx, 365 + d, 168 + d, 3, 3, '#DFB974');
      hpx(ctx, 365 + d, 168 - d, 3, 3, '#DFB974');
    }
  }
  hBlob(ctx, 366, 169, 4, 4, '#D9A543');
  hpx(ctx, 368, 168, 6, 2, '#3A3E44');
  hpx(ctx, 373, 164, 3, 6, '#C48A4E');

  // Discharge chute & 3D cylindrical woven graded-tea collection baskets (茶箩) underneath
  hRect(ctx, 402, 186, 16, 8, '#7A4723', '#361D0C');
  hRect(ctx, 396, 193, 28, 19, '#DFB96E', '#5E4018');
  hpx(ctx, 398, 195, 24, 3, '#F4D794');
  hpx(ctx, 400, 197, 20, 6, finishedCount > 0 ? '#376B35' : '#A68344');
  if (finishedCount > 0) {
    const dropY = 189 + (Math.floor(timeSec * 8) % 6);
    hpx(ctx, 408, dropY, 2, 2, '#62A853');
    hpx(ctx, 412, dropY + 1, 2, 2, '#4A8A40');
  }
  hRect(ctx, 426, 198, 14, 13, '#C49A56', '#543814');
  hpx(ctx, 428, 200, 10, 3, '#A67F3C');
}

export function renderTeaYardScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  freshTeaCount: number,
  witheredTeaCount: number,
  finishedTeaCount: number,
  highlightedSpot: TeaYardInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  const light = resolveEnvWithProgress(env, time);
  drawTeaYardCourtyard(ctx, env, time, highlightedSpot === 'exit_tea_cabin');

  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'courtyard', player, env, time);
    drawOutdoorSkyBirdShadows(ctx, 'courtyard', env, time);
  });

  const props: DepthSortableProp[] = [
    { y: 32, draw: () => drawHiResRedMapleTree(ctx, 34, 32, time) },
    { y: 32, draw: () => drawHiResPineTree(ctx, 226, 32, time) },
    {
      y: 80,
      draw: () =>
        drawTeaYardRoastingWok(
          ctx,
          witheredTeaCount,
          time,
          highlightedSpot === 'roasting_wok'
        ),
    },
    {
      y: 105.5,
      draw: () =>
        drawTeaYardWinnowingMill(
          ctx,
          finishedTeaCount,
          time,
          highlightedSpot === 'winnowing_mill'
        ),
    },
    {
      y: 112,
      draw: () =>
        drawTeaYardBambooTrays(
          ctx,
          freshTeaCount,
          witheredTeaCount,
          time,
          highlightedSpot === 'bamboo_trays'
        ),
    },
    {
      y: 162,
      draw: () => {
        // Lush blossoming camellia & tea shrubs framing the south courtyard borders
        drawHiResShrubCluster(ctx, 36, 162, 10, 5, true);
        drawHiResShrubCluster(ctx, 218, 162, 10, 5, true);
      },
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'tea_yard', suanniao);

  // Subtle fluttering tea-garden butterfly & drifting golden sunlight motes above drying trays
  const bfX = 122 + Math.round(Math.sin(time * 1.4) * 18);
  const bfY = 136 + Math.round(Math.cos(time * 2.3) * 8);
  const bfWing = Math.floor(time * 8) % 2 === 0;
  hpx(ctx, bfX - 2, bfY, bfWing ? 3 : 2, 2, '#FFF2A6');
  hpx(ctx, bfX + 1, bfY, bfWing ? 3 : 2, 2, '#FFE06B');
  hpx(ctx, bfX, bfY, 1, 2, '#593A1E');

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, time);
  });
  renderExpansionParticles(ctx, particles);
  withLogicalScale(ctx, () => {
    drawCourtyardWeatherAndTime(ctx, env, time, 'courtyard');
  });

  if (light.warmEveningFactor > 0.15) {
    drawRadialGlowSprite(
      ctx,
      256,
      142,
      74,
      [
        { offset: 0, r: 255, g: 162, b: 68, a: 0.36 },
        { offset: 1, r: 255, g: 110, b: 36, a: 0 },
      ],
      light.warmEveningFactor,
      4
    );
  }

  if (highlightedSpot) {
    const anchors: Record<TeaYardInteractId, [number, number]> = {
      exit_tea_cabin: [128, 166],
      bamboo_trays: [62, 54],
      roasting_wok: [128, 38],
      winnowing_mill: [194, 52],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = TEA_YARD_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ============================================================================
// 8. Sea Market (海上之市 — 512x384 HIRES)
// ============================================================================

function drawSeaMarketLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  phase: number,
  isLit: boolean,
  scale = 1
) {
  const sway = Math.round(Math.sin(timeSec * 2.1 + phase) * 1.4);
  const lx = Math.round(x);
  const ly = Math.round(y);
  const w = Math.round(14 * scale);
  const h = Math.round(16 * scale);
  const bx = lx + sway;

  // Suspension cord & ornate brass hanger ring
  hpx(ctx, lx, ly - 6, 2, 7, '#3D210E');
  hpx(ctx, bx - 1, ly, 4, 2, '#D9A742');

  // Upper & lower octagonal lacquered wooden crowns with gold trim
  hRect(ctx, bx - Math.floor(w * 0.36), ly + 1, Math.round(w * 0.72), 3, '#6B1A14', '#2E0C09');
  hpx(ctx, bx - Math.floor(w * 0.25), ly + 1, Math.round(w * 0.4), 1, '#F2C95C');

  // Curved ribbed silk lantern globe (left-lit -> bright inner flame core -> shaded right curve)
  const bodyX = bx - Math.floor(w / 2);
  const bodyY = ly + 4;
  hpx(ctx, bodyX + 1, bodyY, w - 2, h, '#4F110D');
  hpx(ctx, bodyX, bodyY + 2, w, h - 4, '#4F110D');
  hpx(ctx, bodyX + 2, bodyY + 1, w - 4, h - 2, '#C73228');
  hpx(ctx, bodyX + 1, bodyY + 3, w - 2, h - 6, '#DE4236');
  // Sunlit left curve & warm candle glow core
  hpx(ctx, bodyX + 2, bodyY + 3, Math.max(3, Math.floor(w * 0.35)), h - 6, '#F26B46');
  const flicker = Math.sin(timeSec * 8.5 + phase * 1.7) > 0.15 ? 1 : 0;
  hpx(
    ctx,
    bx - Math.max(2, Math.floor(w * 0.24)),
    bodyY + 3,
    Math.max(4, Math.floor(w * 0.48)),
    h - 6,
    isLit ? (flicker ? '#FFF4A8' : '#FFE073') : '#FFD266'
  );
  if (isLit) {
    hpx(ctx, bx - 1, bodyY + 5, 3, Math.max(3, h - 10), '#FFFFFF');
  }
  // Vertical bamboo/gold lantern ribs giving spherical curvature
  hpx(ctx, bodyX + Math.floor(w * 0.28), bodyY + 1, 1, h - 2, '#8F2119');
  hpx(ctx, bodyX + Math.floor(w * 0.72), bodyY + 1, 1, h - 2, '#731812');

  // Lower cap & swaying crimson/gold silk tassel
  const botY = bodyY + h;
  hRect(ctx, bx - Math.floor(w * 0.32), botY - 1, Math.round(w * 0.64), 3, '#6B1A14', '#2E0C09');
  hpx(ctx, bx - Math.floor(w * 0.22), botY, Math.round(w * 0.44), 1, '#F2C95C');
  const tSway = Math.round(Math.sin(timeSec * 2.1 + phase - 0.6) * 1.6);
  hpx(ctx, bx + tSway - 1, botY + 2, 3, 2, '#E8BA4E');
  hpx(ctx, bx + tSway - 1, botY + 4, 3, 4, '#C8372E');
  hpx(ctx, bx + tSway, botY + 4, 1, 5, '#F26B5E');
}

function drawSeaMarketOceanAndDeck(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number,
  gangplankHighlighted: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const isRainy = env.weather === 'rainy';
  const isLit =
    light.warmEveningFactor > 0.18 ||
    env.timeOfDay === 'sunset' ||
    env.timeOfDay === 'night';

  const seaAbyss = rgbStr(
    mixPhaseRgb(light.weights, [20, 68, 108], [24, 78, 122], [36, 52, 92], [10, 24, 52])
  );
  const seaDeep = rgbStr(
    mixPhaseRgb(light.weights, [32, 92, 138], [38, 106, 156], [56, 76, 120], [16, 36, 70])
  );
  const seaMid = rgbStr(
    mixPhaseRgb(light.weights, [48, 126, 174], [58, 144, 194], [84, 100, 142], [24, 54, 96])
  );
  const seaShallow = rgbStr(
    mixPhaseRgb(light.weights, [74, 158, 198], [86, 176, 216], [112, 128, 162], [36, 74, 118])
  );
  const foamCol = rgbStr(
    mixPhaseRgb(light.weights, [210, 242, 252], [230, 250, 255], [248, 214, 184], [134, 170, 216])
  );
  const crestHi = rgbStr(
    mixPhaseRgb(light.weights, [242, 252, 255], [255, 255, 255], [255, 232, 198], [178, 210, 245])
  );
  const skyShimmerCol = rgbaStr(
    mixPhaseRgb(light.weights, [255, 240, 194], [255, 252, 224], [255, 176, 102], [192, 220, 255]),
    isRainy ? 0.16 : 0.44
  );

  // 1. Multi-Layered Open Ocean Depth Bands & Undulating Swell Currents
  hpx(ctx, 0, 0, HI_W, HI_H, seaAbyss);
  hpx(ctx, 0, 24, HI_W, HI_H - 24, seaDeep);
  hBlob(ctx, 256, 200, 248, 174, seaMid);
  hBlob(ctx, 256, 200, 228, 156, seaShallow);

  // Drifting oceanic swell bands passing gently past the moored merchant ship
  for (let sy = 8; sy < HI_H; sy += 22) {
    const swellShift = Math.round(Math.sin(timeSec * 1.45 + sy * 0.15) * 16);
    const bandAlpha = 0.08 + 0.04 * Math.sin(timeSec * 1.15 + sy * 0.22);
    ctx.fillStyle = `rgba(176, 232, 252, ${bandAlpha.toFixed(3)})`;
    ctx.fillRect(6 + swellShift, sy, 140, 5);
    ctx.fillRect(366 - swellShift, sy + 9, 140, 5);
  }

  // Subtle submerged coral/kelp shadows swaying beneath coastal waters around ship sides
  for (const [kx, ky] of [
    [16, 168],
    [26, 266],
    [486, 152],
    [492, 282],
    [126, 366],
    [388, 366],
  ] as const) {
    hBlob(ctx, kx, ky, 14, 7, 'rgba(16, 48, 62, 0.26)');
    const kelpSway = Math.round(Math.sin(timeSec * 2.2 + kx * 0.1) * 2);
    hpx(ctx, kx + kelpSway, ky - 5, 3, 7, 'rgba(30, 96, 82, 0.36)');
  }

  // Animated sunlight / sunset / moonlight shimmer ribbon across eastern & southern water
  for (let sy = 14; sy < 372; sy += 9) {
    if (sy > 52 && sy < 346) {
      const wobble = Math.round(Math.sin(timeSec * 3.1 + sy * 0.24) * 4);
      const barW = 8 + Math.round((Math.sin(timeSec * 4.2 + sy * 0.31) + 1) * 5);
      hpx(ctx, 482 + wobble, sy, barW, 2, skyShimmerCol);
      continue;
    }
    const wobble = Math.round(Math.sin(timeSec * 3.2 + sy * 0.22) * 8);
    const barW = 14 + Math.round((Math.sin(timeSec * 4.4 + sy * 0.35) + 1) * 8);
    hpx(ctx, 368 + wobble, sy, barW, 2, skyShimmerCol);
  }

  // Distant slatted-sail escort merchant junks bobbing gently on NW & NE horizon
  for (const [dx, dir] of [
    [22, 1],
    [458, -1],
  ] as const) {
    const jBob = Math.round(Math.sin(timeSec * 1.7 + dx) * 1);
    hpx(ctx, dx - 2, 31 + jBob, 26, 2, foamCol);
    hpx(ctx, dx, 24 + jBob, 22, 7, '#4B2A16');
    hpx(ctx, dx + 2, 24 + jBob, 18, 2, '#8A4F2B');
    hpx(ctx, dx + 10, 8 + jBob, 2, 17, '#3D210F');
    hpx(ctx, dx + 4, 9 + jBob, 13, 13, '#C74036');
    hpx(ctx, dx + 5 + (dir > 0 ? 0 : 2), 11 + jBob, 9, 3, '#E86858');
    hpx(ctx, dx + 4, 14 + jBob, 13, 1, '#6E1E19');
    hpx(ctx, dx + 4, 18 + jBob, 13, 1, '#6E1E19');
  }

  // Dual-parallax rolling pixel wave crests & sparkling caustic glints on open water
  for (let wy = 12; wy < 376; wy += 16) {
    const rowDir = wy % 32 === 12 ? 1 : -1;
    const rowShift = Math.floor(timeSec * (rowDir > 0 ? 14 : 10)) % 48;
    for (let wx = 10 + ((wy * 7) % 34); wx < 502; wx += 46) {
      const pxX = wx + (rowDir > 0 ? rowShift % 16 : -(rowShift % 14));
      if (pxX > 36 && pxX < 476 && wy > 50 && wy < 348) continue;
      if (pxX < 4 || pxX > HI_W - 20) continue;
      const crestPhase = Math.sin(timeSec * 2.7 + wx * 0.08 + wy * 0.12);
      if (crestPhase > -0.3) {
        const wLen = crestPhase > 0.42 ? 16 : 10;
        hpx(ctx, pxX, wy, wLen, 2, foamCol);
        hpx(ctx, pxX + 2, wy + 2, Math.max(4, wLen - 5), 1, 'rgba(18, 52, 82, 0.34)');
        if (!isRainy && crestPhase > 0.65) {
          hpx(ctx, pxX + Math.floor(wLen / 2) - 1, wy - 1, 3, 2, crestHi);
        }
      }
    }
  }

  // Animated raindrop concentric rings on water surface during rain
  if (isRainy) {
    for (let r = 0; r < 6; r++) {
      const cyc = (timeSec * 1.45 + r * 0.37) % 1;
      const rx = r < 3 ? 16 + r * 12 : 478 + (r - 3) * 10;
      const ry = 76 + ((r * 57) % 240);
      const rad = Math.round(3 + cyc * 8);
      ctx.strokeStyle = `rgba(218, 242, 255, ${(0.5 * (1 - cyc)).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rad, Math.max(2, Math.round(rad * 0.45)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 2. Three-Stage Breathing Ship Wake, Bow Swell & Lantern Water Reflections
  const tideCycle = Math.sin(timeSec * 2.1);
  const wakeOuter = Math.round(tideCycle * 2.0);
  const wakeInner = Math.round(Math.sin(timeSec * 2.1 - 0.85) * 1.4);

  // Deep hull underwater shadow skirt + soft outer wake ring
  hpx(ctx, 32 - wakeOuter, 52, 448 + wakeOuter * 2, 298 + wakeOuter, 'rgba(16, 48, 72, 0.36)');
  hpx(ctx, 35 - wakeOuter, 54, 442 + wakeOuter * 2, 292 + wakeOuter, 'rgba(218, 246, 255, 0.28)');
  hpx(ctx, 38 - wakeInner, 55, 436 + wakeInner * 2, 289 + wakeInner, foamCol);

  // Scalloped frothy foam pockets lapping along port, starboard, bow & stern hull edges
  for (let fx = 46; fx <= 456; fx += 24) {
    const fShift = Math.round(Math.sin(timeSec * 3.1 + fx * 0.09) * 2);
    hpx(ctx, fx, 53 + fShift, 12, 2, crestHi);
    if (fx < 208 || fx > 296) {
      hpx(ctx, fx, 346 - fShift, 10, 2, crestHi);
    }
  }
  for (let fy = 74; fy <= 326; fy += 26) {
    const fShift = Math.round(Math.cos(timeSec * 2.9 + fy * 0.09) * 2);
    hpx(ctx, 33 + fShift, fy, 3, 10, crestHi);
    hpx(ctx, 476 - fShift, fy, 3, 10, crestHi);
  }

  // Shimmering warm gold/crimson lantern reflections dancing on water along ship bow & sides
  const reflAlpha = isLit ? 0.52 : 0.22;
  for (const [rx, ryBase] of [
    [104, 34],
    [212, 34],
    [300, 34],
    [408, 34],
  ] as const) {
    for (let step = 0; step < 3; step++) {
      const rWob = Math.round(Math.sin(timeSec * 4.2 + step * 1.3 + rx) * 3);
      hpx(
        ctx,
        rx - 5 + step + rWob,
        ryBase + step * 5,
        10 - step * 2,
        2,
        `rgba(255, 212, 104, ${(reflAlpha * (1 - step * 0.22)).toFixed(2)})`
      );
    }
  }
  for (const [rx, ry] of [
    [20, 126],
    [20, 294],
    [486, 126],
    [486, 294],
  ] as const) {
    const rWob = Math.round(Math.sin(timeSec * 3.9 + ry) * 3);
    hpx(ctx, rx + rWob, ry, 8, 2, `rgba(255, 216, 114, ${reflAlpha.toFixed(2)})`);
    hpx(ctx, rx - rWob, ry + 5, 5, 2, `rgba(255, 174, 82, ${(reflAlpha * 0.7).toFixed(2)})`);
  }

  // 3. Cached Merchant Junk Hull, Textured Teak Planks, Gunwales, Mast/Sail & Deck Cargo
  drawCachedLayer(
    ctx,
    'sea_market_static',
    HI_W,
    HI_H,
    'v3',
    (offCtx) => {
      // Heavy teak merchant ship hull rim & weathered plank deck (x: 44..468, y: 60..340)
      hRect(offCtx, 42, 58, 428, 284, '#9B6336', '#3A1C0A');
      const plankPal = ['#AD7241', '#A26839', '#B47A48', '#986032'];
      for (let row = 0; row < 20; row++) {
        const py = 62 + row * 14;
        if (py >= 338) break;
        const h = Math.min(13, 338 - py);
        const pCol = plankPal[row % plankPal.length];
        hpx(offCtx, 46, py, 420, h, pCol);
        hpx(offCtx, 46, py, 420, 2, '#573116'); // dark tarred deck caulking seam
        if (h > 5) {
          hpx(offCtx, 48, py + 2, 416, 2, '#C88E58'); // sunlit top plank bevel
          hpx(offCtx, 48, py + h - 2, 416, 1, '#7D4C25');
        }
        // Woodgrain streaks & staggered treenail/brass plank joints
        const nailShift = (row % 3) * 28;
        for (let nx = 54 + nailShift; nx < 458; nx += 72) {
          hpx(offCtx, nx, py + 2, 2, Math.max(2, h - 3), '#4A2811');
          hpx(offCtx, nx - 3, py + 4, 2, 2, '#4A2811');
          hpx(offCtx, nx + 3, py + 4, 2, 2, '#4A2811');
          hpx(offCtx, nx + 16, py + 6, 10, 1, '#8C562C');
        }
      }

      // Salt-weathered deck shading hugging port & starboard gunwale undersides
      hpx(offCtx, 46, 66, 420, 6, 'rgba(32, 16, 6, 0.25)');
      hpx(offCtx, 46, 64, 10, 272, 'rgba(32, 16, 6, 0.22)');
      hpx(offCtx, 456, 64, 10, 272, 'rgba(32, 16, 6, 0.22)');

      // Flush inlaid teak cargo-hold hatches (平嵌货舱盖) with recessed iron lift rings
      for (const hx of [82, 386]) {
        hRect(offCtx, hx, 240, 44, 34, '#8A542B', '#44230E');
        hpx(offCtx, hx + 2, 241, 40, 2, '#BD814C');
        for (let slatY = 246; slatY < 270; slatY += 6) {
          hpx(offCtx, hx + 4, slatY, 36, 4, '#9E6437');
          hpx(offCtx, hx + 4, slatY + 4, 36, 1, '#542F15');
        }
        hRect(offCtx, hx + 18, 253, 8, 8, '#3B3F46', '#1F2226');
        hpx(offCtx, hx + 20, 254, 4, 2, '#7C8490');
      }

      // Carved 3D crimson-lacquered gunwales, gold trim studs & heavy bulwark stanchions
      // Bow (north) gunwale
      hRect(offCtx, 36, 54, 440, 18, '#6B1F1A', '#2E0C09');
      hpx(offCtx, 38, 56, 436, 6, '#B03B32');
      hpx(offCtx, 40, 56, 432, 2, '#D96457');
      hpx(offCtx, 38, 67, 436, 3, '#4B1511');
      // Port & Starboard side gunwales with sunlit cap rails
      hRect(offCtx, 36, 54, 12, 290, '#6B1F1A', '#2E0C09');
      hpx(offCtx, 38, 56, 4, 286, '#C44B41');
      hRect(offCtx, 464, 54, 12, 290, '#6B1F1A', '#2E0C09');
      hpx(offCtx, 466, 56, 4, 286, '#B03B32');
      // Stern (south) gunwales flanking boarding gangplank
      hRect(offCtx, 36, 334, 188, 14, '#6B1F1A', '#2E0C09');
      hpx(offCtx, 38, 336, 184, 4, '#C44B41');
      hRect(offCtx, 288, 334, 188, 14, '#6B1F1A', '#2E0C09');
      hpx(offCtx, 290, 336, 184, 4, '#C44B41');

      // Carved timber gunwale stanchions & brass mooring bollards with coiled hemp hawsers
      for (let gx = 48; gx <= 460; gx += 38) {
        hpx(offCtx, gx, 56, 6, 16, '#4D1511');
        hpx(offCtx, gx + 1, 57, 2, 13, '#DFB454');
      }
      for (const [bx, by] of [
        [44, 124],
        [44, 288],
        [462, 124],
        [462, 288],
      ] as const) {
        hRect(offCtx, bx - 4, by - 4, 14, 14, '#5A3419', '#241207');
        hpx(offCtx, bx - 2, by - 2, 5, 10, '#965A30');
        hBlob(offCtx, bx + 3, by + 3, 5, 4, '#D9BC7C'); // coiled hemp rope
        hpx(offCtx, bx + 1, by + 2, 4, 2, '#F4E0A8');
      }

      // Detailed 3D oak spice barrels, tea cargo chests & ceramic amphorae tucked along port/starboard strips
      for (const [bx, by] of [
        [8, 142],
        [8, 240],
        [480, 142],
        [480, 240],
      ] as const) {
        hBlob(offCtx, bx + 12, by + 28, 13, 4, 'rgba(18, 28, 38, 0.35)');
        hRect(offCtx, bx, by, 24, 28, '#8D522B', '#381B0A');
        hpx(offCtx, bx + 2, by + 2, 6, 24, '#BD7B48'); // sunlit curved barrel stave
        hpx(offCtx, bx + 17, by + 2, 5, 24, '#613418');
        // Top circular lid + iron bands with brass rivets
        hpx(offCtx, bx + 2, by + 1, 20, 4, '#D69B62');
        hpx(offCtx, bx, by + 7, 24, 3, '#383D47');
        hpx(offCtx, bx + 4, by + 8, 6, 1, '#848C9B');
        hpx(offCtx, bx, by + 19, 24, 3, '#383D47');
        hpx(offCtx, bx + 4, by + 20, 6, 1, '#848C9B');
      }
      // Corner exported tea chests & coiled deck ropes along bow corners (x: 48..72 & 438..464)
      hRect(offCtx, 48, 66, 22, 16, '#B88346', '#42260D');
      hpx(offCtx, 50, 68, 18, 3, '#E0AE6E');
      hpx(offCtx, 56, 74, 6, 5, '#C83E37'); // red tea export seal
      hRect(offCtx, 442, 66, 22, 16, '#B88346', '#42260D');
      hpx(offCtx, 444, 68, 18, 3, '#E0AE6E');
      hpx(offCtx, 450, 74, 6, 5, '#C83E37');

      // Central Cylindrical Merchant Mast & Billowing Slatted Chinese Junk Sail (y: 0..68)
      hRect(offCtx, 247, 0, 18, 70, '#5B3117', '#291308');
      hpx(offCtx, 249, 2, 5, 66, '#9B5F35'); // left sunlit mast curve
      hpx(offCtx, 259, 2, 4, 66, '#3D1E0D'); // right shaded mast curve
      hpx(offCtx, 247, 56, 18, 4, '#D9A742'); // brass mast collar ring
      // Curved bamboo-battened junk sail with puffed cloth shading
      hRect(offCtx, 174, 6, 164, 52, '#E6D2AF', '#5E3E20');
      hpx(offCtx, 178, 9, 156, 44, '#F5E7CB');
      for (let sy = 16; sy < 54; sy += 10) {
        hpx(offCtx, 178, sy + 2, 156, 2, '#C7B08A'); // batten fold shadow
        hpx(offCtx, 178, sy, 156, 2, '#7D4E28'); // dark bamboo batten spar
        hpx(offCtx, 180, sy, 152, 1, '#AD7342');
      }
      // Red painted merchant sun/wave crest emblem on sail
      hBlob(offCtx, 256, 32, 17, 13, '#7E1E19');
      hBlob(offCtx, 256, 31, 15, 11, '#C83E37');
      hBlob(offCtx, 256, 31, 8, 6, '#F2C94C');
      hpx(offCtx, 252, 29, 6, 2, '#FFF2AE');

      // Ornate Fringed Maritime Silk-Brocade Deck Runner down center aisle
      hRect(offCtx, 214, 196, 84, 128, '#2C5169', '#162B3A');
      hpx(offCtx, 217, 199, 78, 122, '#3E6F8E');
      hpx(offCtx, 222, 203, 68, 114, '#B83D34');
      hpx(offCtx, 226, 207, 60, 106, '#E8BA54'); // gold inner border
      hpx(offCtx, 230, 211, 52, 98, '#EFE0C4');
      // Woven lotus diamond medallions along carpet center
      for (const my of [228, 260, 292]) {
        hBlob(offCtx, 256, my, 12, 8, '#3B6682');
        hBlob(offCtx, 256, my, 7, 4, '#C8483E');
        hpx(offCtx, 254, my - 1, 4, 2, '#F5D46B');
      }
      // Cream woven tassels at north & south carpet hems
      for (let tx = 216; tx < 296; tx += 6) {
        hpx(offCtx, tx, 193, 3, 3, '#EFE2C6');
        hpx(offCtx, tx, 324, 3, 3, '#EFE2C6');
      }
    },
    { alpha: false }
  );

  // Brass ship's bell mounted on central junk mast with gentle glint
  hRect(ctx, 251, 48, 10, 9, '#E8B84B', '#66430C');
  hpx(ctx, 253, 50, 3, 5, '#FFF1A6');
  hpx(ctx, 249, 55, 14, 3, '#D9A238');

  // Swaying 3D Palace Paper Lanterns along bow rigging & port/starboard gunwale posts
  for (const [lx, ly, ph, sc] of [
    [104, 62, 0.0, 1.0],
    [212, 62, 0.8, 1.0],
    [300, 62, 1.6, 1.0],
    [408, 62, 2.4, 1.0],
    [34, 118, 0.5, 0.85],
    [34, 282, 1.9, 0.85],
    [478, 118, 1.2, 0.85],
    [478, 282, 2.7, 0.85],
  ] as const) {
    drawSeaMarketLantern(ctx, lx, ly, timeSec, ph, isLit, sc);
  }

  // South 3D Beveled Boarding Gangplank & Rope Handrails (x: 222..290, y: 334..384)
  hpx(ctx, 222, 336, 4, 48, '#542B12');
  hpx(ctx, 286, 336, 4, 48, '#542B12');
  hRect(
    ctx,
    225,
    334,
    62,
    50,
    gangplankHighlighted ? '#C98952' : '#965A2E',
    '#3E1F0C'
  );
  hpx(ctx, 227, 336, 4, 46, '#C48850');
  hpx(ctx, 281, 336, 4, 46, '#754320');
  for (let gy = 342; gy < 380; gy += 8) {
    hpx(ctx, 229, gy, 54, 3, '#5E3317');
    hpx(ctx, 229, gy, 54, 1, '#C48A54'); // anti-slip tread highlight
  }
  const arrowBob = Math.floor(timeSec * 2.5) % 2;
  hpx(ctx, 250, 360 + arrowBob, 12, 3, gangplankHighlighted ? '#FFF5B0' : '#F5D061');
  hpx(ctx, 253, 363 + arrowBob, 6, 2, gangplankHighlighted ? '#FFF5B0' : '#F5D061');
}

function drawSeaMarketMerchantNpc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  robeCol: string,
  sashCol: string,
  turbanCol: string,
  timeSec: number
) {
  const breath = Math.sin(timeSec * 2.4 + cx) > 0.3 ? 1 : 0;
  // Robed torso with folded lapels & brocade sash
  hRect(ctx, cx - 10, cy - 18 - breath, 20, 16, robeCol, '#2E160A');
  hpx(ctx, cx - 8, cy - 16 - breath, 4, 12, 'rgba(255, 255, 255, 0.14)');
  hpx(ctx, cx - 4, cy - 16 - breath, 8, 12, sashCol);
  hpx(ctx, cx - 2, cy - 14 - breath, 4, 8, '#FFE47D');
  // Head, shaded jawline & merchant turban with jewel pin
  hRect(ctx, cx - 7, cy - 30 - breath, 14, 12, '#E6B692', '#3B1E0E');
  hpx(ctx, cx - 5, cy - 29 - breath, 4, 3, '#F5CFB0');
  hRect(ctx, cx - 8, cy - 37 - breath, 16, 8, turbanCol, '#26140A');
  hpx(ctx, cx - 6, cy - 35 - breath, 12, 2, 'rgba(255, 255, 255, 0.25)');
  hpx(ctx, cx - 2, cy - 35 - breath, 4, 4, '#FFE47D');
  hpx(ctx, cx - 1, cy - 34 - breath, 2, 2, '#E84238');
  // Expressive eyes & neat mustache
  hpx(ctx, cx - 4, cy - 25 - breath, 2, 2, '#1D1410');
  hpx(ctx, cx + 2, cy - 25 - breath, 2, 2, '#1D1410');
  hpx(ctx, cx - 4, cy - 21 - breath, 8, 1, '#4A2B1D');
}

function drawSeaMarketSpiceStall(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 2.4..6.0 (77..192), y: 3.6..5.8 (115..186)
  drawSeaMarketMerchantNpc(ctx, 134, 128, '#9E2E2B', '#E8BA4E', '#F2E5C6', timeSec);

  const edgeCol = highlighted ? '#FFE169' : '#3A1C0A';
  drawFloorDropShadow(ctx, 76, 178, 118, 12);

  // 3D Carved Timber Counter with Recessed Wainscot Panels & Overhanging Countertop
  hRect(ctx, 76, 130, 116, 54, '#7D4624', edgeCol);
  hpx(ctx, 78, 148, 112, 34, '#6E3C1E');
  // Twin recessed decorative counter panels + wood corner pilasters
  hRect(ctx, 84, 152, 46, 26, '#8F532C', '#472510');
  hRect(ctx, 138, 152, 46, 26, '#8F532C', '#472510');
  // Sunlit overhanging countertop slab casting 3px under-shadow onto counter front
  hpx(ctx, 74, 128, 120, 19, '#9C6235');
  hpx(ctx, 76, 129, 116, 16, '#C2854E');
  hpx(ctx, 76, 129, 116, 3, '#E8AE74');
  hpx(ctx, 78, 147, 112, 3, 'rgba(26, 12, 4, 0.36)');

  // 3D Canopy Support Posts with left sunlit bevel & knee brackets
  hRect(ctx, 77, 102, 6, 30, '#593116', '#2B1508');
  hpx(ctx, 78, 103, 2, 27, '#965A30');
  hRect(ctx, 185, 102, 6, 30, '#593116', '#2B1508');
  hpx(ctx, 186, 103, 2, 27, '#965A30');

  // Cast shadow under awning onto booth posts & merchant
  hpx(ctx, 74, 114, 120, 6, 'rgba(32, 12, 8, 0.32)');

  // 3D Sloped Crimson & Cream Striped Market Awning with Ridgepole & Scalloped Valance
  hRect(ctx, 74, 86, 120, 6, '#75201D', '#3D0F0D');
  hpx(ctx, 76, 87, 116, 2, '#E8BA4E'); // brass ridge trim
  hRect(ctx, 68, 91, 132, 23, '#C93834', highlighted ? '#FFE169' : '#4E1816');
  hpx(ctx, 70, 92, 128, 6, '#E35650'); // sunlit upper awning slope
  hpx(ctx, 70, 108, 128, 4, '#9E2420'); // lower shaded awning lip
  for (let sx = 80; sx < 192; sx += 22) {
    hpx(ctx, sx, 92, 11, 20, '#E8DBC0');
    hpx(ctx, sx, 92, 11, 6, '#FFF7E3');
    hpx(ctx, sx, 108, 11, 4, '#C7B89B');
  }
  // Scalloped hanging valance tabs with gold border
  for (let vx = 70; vx < 194; vx += 8) {
    hpx(ctx, vx, 113, 6, 4, '#5E1A16');
    hpx(ctx, vx + 1, 113, 4, 3, '#E8BA4E');
    hpx(ctx, vx + 2, 113, 2, 2, '#FFF0A8');
  }

  // Swaying brass apothecary balance scale on right canopy post
  const panSwing = Math.round(Math.sin(timeSec * 2.4) * 1);
  hpx(ctx, 174, 114, 2, 10, '#C9963B');
  hpx(ctx, 166 + panSwing, 123, 16, 2, '#F2C94C');
  hpx(ctx, 167 + panSwing, 125, 4, 4, '#D9A742');
  hpx(ctx, 177 + panSwing, 125, 4, 4, '#D9A742');

  // 4 Sculpted Open Spice Bowls with Conical 3D Spice Mounds (Saffron, Sumac, Cardamom, Rose)
  for (const [jx, baseCol, hiCol, darkCol] of [
    [84, '#E89B24', '#FFD966', '#A66210'],
    [106, '#B8322B', '#ED5E55', '#731814'],
    [128, '#58A344', '#8FE073', '#316324'],
    [150, '#D95B82', '#FF99B8', '#8C2F4C'],
  ] as const) {
    // Open woven/ceramic bowl with shadow, 3D belly & conical spice heap
    hBlob(ctx, jx + 8, 144, 9, 3, 'rgba(24, 12, 4, 0.32)');
    hRect(ctx, jx, 134, 16, 11, '#C49A5C', '#4D2F14');
    hpx(ctx, jx + 2, 135, 5, 8, '#E6C284');
    hpx(ctx, jx + 2, 134, 12, 2, '#F4DBA4');
    // 3D heaped spice pyramid
    hpx(ctx, jx + 2, 132, 12, 4, darkCol);
    hpx(ctx, jx + 3, 131, 10, 4, baseCol);
    hpx(ctx, jx + 4, 129, 7, 3, hiCol);
    hpx(ctx, jx + 6, 128, 3, 2, '#FFF6CC');
  }

  // Carved spice price placard with brass tacks + plump leaning burlap spice sack
  hRect(ctx, 114, 156, 40, 18, '#F2E2BF', '#4A2712');
  hpx(ctx, 116, 158, 36, 2, '#FFF4DC');
  hpx(ctx, 116, 158, 2, 2, '#D9A742');
  hpx(ctx, 150, 158, 2, 2, '#D9A742');
  hpx(ctx, 120, 163, 28, 2, '#7A3E1E');
  hpx(ctx, 120, 168, 20, 2, '#B84239');
  // Leaning rolled burlap spice sack tucked against counter front-left
  hBlob(ctx, 84, 179, 9, 8, '#5E4223');
  hBlob(ctx, 84, 177, 8, 7, '#C49D62');
  hpx(ctx, 80, 173, 6, 3, '#E8C88E');
  hpx(ctx, 81, 170, 6, 2, '#8F322B'); // tied crimson cord
}

function drawSeaMarketTeawareStall(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 10.0..13.6 (320..435), y: 3.6..5.8 (115..186)
  drawSeaMarketMerchantNpc(ctx, 378, 128, '#2E5E8A', '#D9A74A', '#D9A74A', timeSec);

  const edgeCol = highlighted ? '#FFE169' : '#1E364A';
  drawFloorDropShadow(ctx, 320, 178, 118, 12);

  // 3D Carved Rosewood/Cedar Counter with Indigo Velvet Showcase Cloth & Overhang
  hRect(ctx, 320, 130, 116, 54, '#7D4624', edgeCol);
  hpx(ctx, 322, 148, 112, 34, '#6E3C1E');
  hRect(ctx, 328, 152, 100, 26, '#8F532C', '#472510');
  // Sunlit overhanging counter slab & draped indigo-gold brocade cloth lip
  hpx(ctx, 318, 128, 120, 19, '#9C6235');
  hpx(ctx, 324, 129, 108, 17, '#224261');
  hpx(ctx, 326, 130, 104, 14, '#2E5880');
  hpx(ctx, 324, 145, 108, 4, '#183047'); // overhanging velvet cloth fold shadow
  hpx(ctx, 326, 145, 104, 2, '#E8BA4E'); // gold cloth hem trim

  // 3D Canopy Support Posts
  hRect(ctx, 321, 102, 6, 30, '#593116', '#2B1508');
  hpx(ctx, 322, 103, 2, 27, '#965A30');
  hRect(ctx, 429, 102, 6, 30, '#593116', '#2B1508');
  hpx(ctx, 430, 103, 2, 27, '#965A30');

  hpx(ctx, 318, 114, 120, 6, 'rgba(14, 28, 42, 0.34)');

  // 3D Sloped Indigo-and-Ivory Striped Maritime Awning with Gold Tassel Valance
  hRect(ctx, 318, 86, 120, 6, '#1B3A57', '#0D1F30');
  hpx(ctx, 320, 87, 116, 2, '#E8BA4E');
  hRect(ctx, 312, 91, 132, 23, '#2F6596', highlighted ? '#FFE169' : '#18344E');
  hpx(ctx, 314, 92, 128, 6, '#4887BF');
  hpx(ctx, 314, 108, 128, 4, '#214A70');
  for (let sx = 324; sx < 436; sx += 22) {
    hpx(ctx, sx, 92, 11, 20, '#DCE8F0');
    hpx(ctx, sx, 92, 11, 6, '#F5FAFF');
    hpx(ctx, sx, 108, 11, 4, '#B3C6D4');
  }
  for (let vx = 314; vx < 438; vx += 8) {
    hpx(ctx, vx, 113, 6, 4, '#18344E');
    hpx(ctx, vx + 1, 113, 4, 3, '#E8BA4E');
    hpx(ctx, vx + 2, 113, 2, 2, '#FFF0A8');
  }

  // Sculpted 3D Artisanal Teaware on Lacquered Showcase Trays (琉璃公道杯 · 青瓷盖碗 · 鎏金莲花壶)
  const shimmer = Math.sin(timeSec * 4) > 0 ? '#FFFFFF' : '#C4F5FF';
  // 1) Translucent Sea-Glass Fair Cup (海蓝琉璃公道杯)
  hBlob(ctx, 344, 144, 9, 3, 'rgba(12, 24, 36, 0.42)');
  hRect(ctx, 335, 130, 16, 15, '#4BB7D4', '#1A4E61');
  hpx(ctx, 337, 132, 11, 11, '#73DCF5');
  hpx(ctx, 333, 130, 4, 3, '#A6F2FF'); // pouring spout lip
  hpx(ctx, 351, 133, 4, 8, '#4BB7D4'); // curved glass handle
  hpx(ctx, 338, 133, 3, 7, shimmer);

  // 2) Celadon Jade Gaiwan (青瓷三才盖碗) on saucer
  hBlob(ctx, 374, 144, 10, 3, 'rgba(12, 24, 36, 0.42)');
  hpx(ctx, 364, 142, 20, 3, '#396E58');
  hRect(ctx, 366, 133, 16, 10, '#6BC29F', '#234F3D');
  hpx(ctx, 368, 134, 6, 6, '#A3ECCE');
  hRect(ctx, 368, 129, 12, 4, '#8CE0BE', '#234F3D'); // domed lid
  hpx(ctx, 372, 127, 4, 2, '#E8BA4E'); // gold lid knob

  // 3) Gilded Lotus Teapot (鎏金莲花茶壶) + Twin Lacquered Tasting Cups
  hBlob(ctx, 405, 144, 10, 3, 'rgba(12, 24, 36, 0.42)');
  hRect(ctx, 396, 130, 18, 15, '#E0AC38', '#66430C');
  hpx(ctx, 398, 132, 7, 10, '#F7D268');
  hpx(ctx, 400, 133, 3, 5, '#FFF5B8');
  hpx(ctx, 392, 134, 4, 4, '#E0AC38'); // spout
  hpx(ctx, 414, 133, 5, 8, '#C99228'); // arched handle
  hpx(ctx, 402, 127, 6, 3, '#FFE47D'); // lotus lid bud

  // Carved teaware showcase placard with brass tacks
  hRect(ctx, 358, 156, 40, 18, '#E8F2F8', '#1F425C');
  hpx(ctx, 360, 158, 36, 2, '#FFFFFF');
  hpx(ctx, 360, 158, 2, 2, '#D9A742');
  hpx(ctx, 394, 158, 2, 2, '#D9A742');
  hpx(ctx, 364, 163, 28, 2, '#2E5E8A');
  hpx(ctx, 364, 168, 20, 2, '#D9A74A');
}

export function renderSeaMarketScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  highlightedSpot: SeaMarketInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  const light = resolveEnvWithProgress(env, time);
  const isLit =
    light.warmEveningFactor > 0.2 ||
    env.timeOfDay === 'sunset' ||
    env.timeOfDay === 'night';

  drawSeaMarketOceanAndDeck(ctx, env, time, highlightedSpot === 'return_dock');

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirdShadows(ctx, 'pasture', env, time);
  });

  const props: DepthSortableProp[] = [
    {
      y: 93,
      draw: () =>
        drawSeaMarketSpiceStall(ctx, time, highlightedSpot === 'spice_stall'),
    },
    {
      y: 93,
      draw: () =>
        drawSeaMarketTeawareStall(ctx, time, highlightedSpot === 'teaware_stall'),
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'sea_market', suanniao);

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, time);
  });
  renderExpansionParticles(ctx, particles);
  withLogicalScale(ctx, () => {
    drawCourtyardWeatherAndTime(ctx, env, time, 'pasture');
  });

  if (isLit) {
    for (const [lx, ly] of [
      [104, 70],
      [212, 70],
      [300, 70],
      [408, 70],
      [34, 126],
      [34, 290],
      [478, 126],
      [478, 290],
    ] as const) {
      drawRadialGlowSprite(
        ctx,
        lx,
        ly,
        48,
        [
          { offset: 0, r: 255, g: 210, b: 108, a: 0.34 },
          { offset: 1, r: 255, g: 168, b: 64, a: 0 },
        ],
        Math.max(light.warmEveningFactor, 0.32),
        3
      );
    }
  }

  if (highlightedSpot) {
    const anchors: Record<SeaMarketInteractId, [number, number]> = {
      return_dock: [128, 166],
      spice_stall: [67, 36],
      teaware_stall: [189, 36],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = SEA_MARKET_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
