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
  drawHiResShrubCluster(ctx, 326, 112, fSway);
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
  timeSec: number
) {
  drawCachedLayer(
    ctx,
    'ancient_tea_ruins_static',
    HI_W,
    HI_H,
    'v2',
    (offCtx) => {
      // 1. Deep emerald mossy forest floor with dappled glades
      hpx(offCtx, 0, 0, HI_W, HI_H, '#3D6B39');
      for (const gl of [
        { x: 140, y: 180, rx: 72, ry: 44, c: '#4C8244' },
        { x: 320, y: 210, rx: 84, ry: 48, c: '#4F8848' },
        { x: 256, y: 148, rx: 56, ry: 30, c: '#5B9650' },
        { x: 84, y: 290, rx: 52, ry: 28, c: '#335B30' },
      ]) {
        hBlob(offCtx, gl.x, gl.y, gl.rx, gl.ry, gl.c);
      }

      // 2. Northern terraced mossy cliff & carved ruined stone balustrade (y: 0..70)
      hpx(offCtx, 0, 0, HI_W, 66, '#434B46');
      hpx(offCtx, 0, 56, HI_W, 14, '#2E3430');
      for (let rx = 8; rx < HI_W; rx += 32) {
        hRect(offCtx, rx, 30, 28, 30, '#5D6660', '#2E3430');
        hpx(offCtx, rx + 2, 30, 24, 4, '#4F8245'); // velvet moss cap
      }
      // West ancient temple stone wall & moss-covered broken pillars (x: 0..45)
      hpx(offCtx, 0, 0, 44, HI_H, '#3F4742');
      for (let ry = 44; ry < 330; ry += 56) {
        hRect(offCtx, 10, ry, 28, 38, '#666E68', '#2C322E');
        hpx(offCtx, 12, ry, 24, 5, '#548C48');
      }

      // South bamboo grove shadow bed (y: 338..384)
      hpx(offCtx, 0, 338, HI_W, 46, '#274828');
      for (let bx = 18; bx < HI_W - 12; bx += 22) {
        hpx(offCtx, bx, 330, 6, 54, '#4E823E');
        hpx(offCtx, bx + 2, 330, 2, 54, '#79B65B');
        hpx(offCtx, bx - 4, 344, 14, 3, '#335E2B');
      }

      // 3. Winding Ancient Flagstone Ruins Path from east trail to stele & tea trees
      const stones: ReadonlyArray<readonly [number, number, number, number]> = [
        [482, 206, 26, 18],
        [452, 202, 26, 20],
        [420, 208, 28, 18],
        [388, 202, 26, 20],
        [356, 206, 28, 18],
        [324, 202, 26, 20],
        [292, 204, 28, 18],
        [258, 198, 28, 20],
        [248, 174, 28, 18],
        [244, 152, 32, 16],
        [222, 206, 28, 18],
        [190, 216, 26, 18],
        [162, 192, 24, 16],
        [176, 244, 24, 16],
      ];
      for (const [sx, sy, sw, sh] of stones) {
        hpx(offCtx, sx, sy, sw, sh, '#484842');
        hpx(offCtx, sx + 1, sy, sw - 2, sh - 2, '#8F8C80');
        hpx(offCtx, sx + 2, sy + 1, sw - 5, 2, '#B5B2A4');
        hpx(offCtx, sx + 2, sy + sh - 4, 6, 2, '#4E8245');
      }

      for (const [px, py, pal] of [
        [228, 166, 0],
        [308, 192, 2],
        [374, 234, 1],
        [182, 154, 3],
      ] as const) {
        drawHiResRiverPebble(offCtx, px, py, 3, 2, pal, false);
      }
      drawHiResCloverCluster(offCtx, 212, 262);
      drawHiResCloverCluster(offCtx, 336, 154);
      drawHiResCloverCluster(offCtx, 408, 262);
    },
    { alpha: false }
  );

  // Swaying ferns, alpine wildflowers & grass tufts
  const fSway = Math.sin(timeSec * 2.0) > 0.45 ? 1 : 0;
  for (const [fx, fy] of [
    [76, 108],
    [194, 106],
    [342, 118],
    [418, 146],
    [88, 232],
    [226, 298],
    [354, 294],
  ] as const) {
    drawHiResFernCluster(ctx, fx, fy, fSway);
  }
  const flowers: ReadonlyArray<readonly [number, number, FlowerVariant]> = [
    [176, 116, 'bluebell'],
    [326, 134, 'daisy'],
    [388, 174, 'lavender'],
    [282, 278, 'pink_campion'],
    [206, 306, 'buttercup'],
  ];
  for (const [fx, fy, v] of flowers) {
    const sw = Math.sin(timeSec * 2.1 + fx * 0.04) > 0.4 ? 1 : 0;
    drawHiResWildflower(ctx, fx, fy, v, sw);
  }
  for (const [gx, gy] of [
    [144, 112],
    [306, 102],
    [414, 272],
    [264, 314],
  ] as const) {
    drawHiResGrassTuft(ctx, gx, gy, fSway, true);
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
  drawSoftPixelShadow(ctx, cx, baseY + 2, 34, 9);

  // Carved tiered granite lotus plinth
  hRect(ctx, cx - 28, baseY - 16, 56, 16, '#6E7470', highlighted ? '#FFE169' : '#313633');
  hpx(ctx, cx - 24, baseY - 14, 48, 3, '#9BA19C');
  // Upright weathered memorial tablet with mossy cap
  hRect(ctx, cx - 18, baseY - 62, 36, 48, '#878E89', highlighted ? '#FFE169' : '#363D39');
  hpx(ctx, cx - 16, baseY - 64, 32, 6, '#508746'); // lush moss crown
  hpx(ctx, cx - 12, baseY - 65, 22, 3, '#72B060');
  // Carved cinnabar-toned stone calligraphy columns
  for (const colX of [cx - 8, cx, cx + 6]) {
    hpx(ctx, colX, baseY - 52, 3, 28, '#5E3834');
  }
  // Stone incense burner + porcelain tea offering cup at plinth front
  hRect(ctx, cx - 6, baseY - 22, 12, 8, '#555A58', '#252826');
  const smokeDrift = Math.round(Math.sin(timeSec * 3.0) * 2);
  hpx(ctx, cx + smokeDrift, baseY - 30, 2, 6, 'rgba(235, 245, 240, 0.72)');
  hRect(ctx, cx + 10, baseY - 19, 6, 5, '#DDF2EB', '#3C665A');
}

function drawAncientTeaTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  harvested: boolean,
  highlighted: boolean,
  timeSec: number
) {
  const sway = Math.round(Math.sin(timeSec * 1.9 + cx * 0.06) * 1.4);
  drawSoftPixelShadow(ctx, cx, baseY + 2, 30, 9);

  // Gnarled ancient roots & forked moss-flecked trunk
  hRect(ctx, cx - 10, baseY - 28, 20, 28, '#6B4429', highlighted ? '#FFE169' : '#321D0E');
  hpx(ctx, cx - 14, baseY - 6, 8, 6, '#5E3B22');
  hpx(ctx, cx + 6, baseY - 6, 8, 6, '#4F301A');
  hpx(ctx, cx - 8, baseY - 10, 6, 4, '#508746'); // trunk moss

  // Multi-tiered lush tea canopy
  hBlob(ctx, cx + sway, baseY - 40, 32, 20, '#1B4223');
  hBlob(ctx, cx + sway, baseY - 42, 29, 18, '#2C6A38');
  hBlob(ctx, cx - 8 + sway, baseY - 46, 20, 14, '#3D894A');
  hBlob(ctx, cx + 8 + sway, baseY - 44, 18, 12, '#4E9E58');

  // Delicate white wild tea blossoms
  for (const [bx, by] of [
    [-16, -42],
    [12, -38],
    [-2, -52],
  ] as const) {
    hpx(ctx, cx + bx + sway, baseY + by, 4, 4, '#FFFDF2');
    hpx(ctx, cx + bx + 1 + sway, baseY + by + 1, 2, 2, '#FFD24C');
  }

  if (!harvested) {
    // Shimmering tender jade tea buds ready to pick
    const twinkle = Math.sin(timeSec * 4.2 + cx) > 0 ? '#C2FF9E' : '#94ED74';
    for (const [tx, ty] of [
      [-18, -48],
      [-6, -34],
      [6, -48],
      [16, -44],
      [0, -56],
    ] as const) {
      hpx(ctx, cx + tx + sway, baseY + ty, 6, 4, '#2A6332');
      hpx(ctx, cx + tx + 1 + sway, baseY + ty, 4, 3, twinkle);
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

  drawAncientTeaRuinsTerrain(ctx, time);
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
      y: 73,
      draw: () => drawHiResStoneLantern(ctx, 226, 144, time),
    },
    {
      y: 73.5,
      draw: () =>
        drawTeaMasterStele(ctx, time, highlightedSpot === 'tea_master_stele'),
    },
    {
      y: 93,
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
      y: 150.5,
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
      },
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'ancient_tea_ruins', suanniao);

  withLogicalScale(ctx, () => {
    drawOutdoorSkyBirds(ctx, env, time);
  });
  renderExpansionParticles(ctx, particles);
  withLogicalScale(ctx, () => {
    drawCourtyardWeatherAndTime(ctx, env, time, 'mountain_valley');
  });

  if (isLit) {
    drawRadialGlowSprite(
      ctx,
      226,
      110,
      62,
      [
        { offset: 0, r: 255, g: 214, b: 114, a: 0.34 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      light.warmEveningFactor,
      4
    );
  }

  if (highlightedSpot) {
    const anchors: Record<AncientTeaRuinsInteractId, [number, number]> = {
      east_deep_forest: [238, 92],
      tea_master_stele: [128, 34],
      ancient_tea_tree_1: [59, 52],
      ancient_tea_tree_2: [72, 110],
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
  timeSec: number,
  poolHighlighted: boolean
) {
  drawCachedLayer(
    ctx,
    'mountain_hotspring_static',
    HI_W,
    HI_H,
    'v2',
    (offCtx) => {
      // 1. Lush mossy alpine slate courtyard
      hpx(offCtx, 0, 0, HI_W, HI_H, '#456841');
      hBlob(offCtx, 256, 224, 186, 114, '#527B4C');
      hBlob(offCtx, 256, 176, 128, 86, '#5D8A55');

      // 2. Northern rocky granite cliff face (y: 0..68)
      hpx(offCtx, 0, 0, HI_W, 68, '#4F5558');
      for (let cx = 0; cx < HI_W; cx += 48) {
        hRect(offCtx, cx + 2, 6, 44, 58, '#666E72', '#313638');
        hpx(offCtx, cx + 6, 10, 36, 6, '#4D7E42');
      }

      // 3. Woven Bamboo Privacy Fences along West & East perimeters (x: 0..45, x: 467..512)
      hpx(offCtx, 0, 0, 44, HI_H, '#4F5D2B');
      hpx(offCtx, 468, 0, 44, HI_H, '#4F5D2B');
      for (let by = 68; by < 368; by += 14) {
        hRect(offCtx, 8, by, 34, 12, '#7E8F49', '#3D471F');
        hpx(offCtx, 10, by + 2, 30, 3, '#A6B866');
        hRect(offCtx, 470, by, 34, 12, '#7E8F49', '#3D471F');
        hpx(offCtx, 472, by + 2, 30, 3, '#A6B866');
      }
      // Bamboo fence support posts
      for (let py = 74; py < 360; py += 72) {
        hRect(offCtx, 34, py, 10, 18, '#5A361C', '#29170A');
        hRect(offCtx, 468, py, 10, 18, '#5A361C', '#29170A');
      }

      // 4. Stepped river-stone walkway leading from south exit up to pool & towel rack
      const flags: ReadonlyArray<readonly [number, number, number, number]> = [
        [238, 344, 36, 20],
        [240, 318, 32, 18],
        [236, 292, 38, 18],
        [242, 268, 32, 18],
        [240, 244, 36, 18],
        [284, 242, 28, 16],
        [322, 234, 28, 16],
        [358, 212, 28, 16],
      ];
      for (const [fx, fy, fw, fh] of flags) {
        hpx(offCtx, fx, fy, fw, fh, '#42484A');
        hpx(offCtx, fx + 1, fy, fw - 2, fh - 2, '#8F9799');
        hpx(offCtx, fx + 3, fy + 1, fw - 6, 2, '#BDC4C7');
        hpx(offCtx, fx + 2, fy + fh - 4, 6, 2, '#4F8245');
      }

      // Pebbles & clover around courtyard
      for (const [px, py, pal] of [
        [124, 214, 0],
        [142, 278, 2],
        [366, 282, 1],
        [398, 122, 3],
      ] as const) {
        drawHiResRiverPebble(offCtx, px, py, 3, 2, pal, true);
      }
      drawHiResCloverCluster(offCtx, 112, 164);
      drawHiResCloverCluster(offCtx, 198, 294);
      drawHiResCloverCluster(offCtx, 336, 294);
    },
    { alpha: false }
  );

  // 5. Steaming Geothermal Rock Pool Basin (x: 160..352, y: 108..230)
  hRect(
    ctx,
    154,
    106,
    204,
    126,
    '#798284',
    poolHighlighted ? '#FFE169' : '#353A3D'
  );
  // Cedar wooden pool deck trim on east entry edge
  hRect(ctx, 328, 140, 26, 56, '#A66B3D', '#4A2B12');
  for (let dy = 148; dy < 194; dy += 8) {
    hpx(ctx, 330, dy, 22, 1, '#6E411E');
  }

  // Shimmering mineral turquoise water + ripples
  hRect(ctx, 168, 118, 176, 102, '#3BA8BD', '#246B7A');
  hpx(ctx, 174, 124, 164, 90, '#4AC2D6');
  const ripA = Math.round(Math.sin(timeSec * 2.1) * 5);
  const ripB = Math.round(Math.cos(timeSec * 1.8) * 5);
  hpx(ctx, 206 + ripA, 152, 34, 2, '#9DF0FC');
  hpx(ctx, 246 - ripB, 178, 42, 2, '#B8F6FF');
  hpx(ctx, 188 - ripA, 192, 26, 2, '#9DF0FC');

  // Floating cedar bath tray carrying a celadon sake/tea cup & folded cloth
  const trayBob = Math.round(Math.sin(timeSec * 2.4) * 1.2);
  hRect(ctx, 262, 160 + trayBob, 26, 16, '#B87B44', '#542F12');
  hRect(ctx, 266, 162 + trayBob, 8, 8, '#F5F7F2', '#52786B');
  hpx(ctx, 277, 164 + trayBob, 7, 6, '#F2E7CF');

  // Bamboo thermal spring waterfall flume pouring down north cliff into pool
  hpx(ctx, 236, 12, 40, 82, '#5EC6DE');
  const flow = Math.floor(timeSec * 28) % 16;
  for (let fy = 14 + flow; fy < 92; fy += 16) {
    hpx(ctx, 242, fy, 8, 9, '#C7F6FF');
    hpx(ctx, 258, fy + 4, 8, 8, '#FFFFFF');
  }
  hBlob(ctx, 256, 118, 22, 6, '#DDF9FF'); // splash foam
  // Bamboo water spout arch
  hRect(ctx, 232, 62, 48, 10, '#7E9646', '#3A471D');

  // Swaying ferns & wildflowers around courtyard
  const fSway = Math.sin(timeSec * 2.0) > 0.4 ? 1 : 0;
  for (const [fx, fy] of [
    [94, 134],
    [104, 242],
    [394, 256],
    [184, 316],
  ] as const) {
    drawHiResFernCluster(ctx, fx, fy, fSway);
  }
  drawHiResWildflower(ctx, 134, 148, 'bluebell', fSway);
  drawHiResWildflower(ctx, 384, 124, 'lavender', -fSway);
  drawHiResWildflower(ctx, 342, 294, 'pink_campion', fSway);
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

function drawHotspringTowelRack(
  ctx: CanvasRenderingContext2D,
  highlighted: boolean
) {
  // Collider: x: 12.0..13.8 (384..442), y: 4.5..6.1 (144..195)
  drawFloorDropShadow(ctx, 386, 190, 56, 8);
  // Slatted cedar & bamboo bath-house stand
  hRect(ctx, 384, 144, 58, 50, '#9E713F', highlighted ? '#FFE169' : '#422810');
  hpx(ctx, 388, 147, 50, 4, '#C49258');
  // Folded cream & sage bath towels
  hRect(ctx, 390, 154, 20, 16, '#F5F2E8', '#8C8575');
  hpx(ctx, 392, 162, 16, 4, '#D9D3C3');
  hRect(ctx, 390, 174, 20, 12, '#7EA884', '#39573D');
  // Coopered Hinoki-cypress wooden bath bucket (*oke*) + bamboo ladle
  hRect(ctx, 416, 166, 20, 20, '#C98A4E', '#542D12');
  hpx(ctx, 416, 172, 20, 2, '#D9A74E');
  hpx(ctx, 416, 180, 20, 2, '#D9A74E');
  hpx(ctx, 424, 152, 3, 16, '#96AA52'); // bamboo dipper handle
  // Small wooden signboard beside rack
  hRect(ctx, 414, 146, 22, 12, '#EAD6AE', '#4F2D14');
  hpx(ctx, 418, 150, 14, 2, '#6E4523');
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

  drawHotspringGroundAndPool(ctx, time, highlightedSpot === 'hotspring_pool');

  withLogicalScale(ctx, () => {
    drawOutdoorRainPuddles(ctx, 'mountain_valley', player, env, time);
  });

  const props: DepthSortableProp[] = [
    { y: 34, draw: () => drawHiResPineTree(ctx, 36, 34, time) },
    { y: 34, draw: () => drawHiResRedMapleTree(ctx, 218, 34, time) },
    {
      y: 56,
      draw: () => {
        // North pool rim boulders & warm stone lantern anchored squarely inside rim
        drawHiResMountainBoulder(ctx, 90, 56, 8, 5, true);
        drawHiResMountainBoulder(ctx, 166, 56, 8, 5, true);
        drawHiResStoneLantern(ctx, 162, 116, time);
      },
    },
    {
      y: 97.5,
      draw: () =>
        drawHotspringTowelRack(ctx, highlightedSpot === 'towel_rack'),
    },
    {
      y: 115,
      draw: () => {
        // Southern mossy rim boulders framing pool foreground
        drawHiResMountainBoulder(ctx, 84, 114, 7, 4, true);
        drawHiResMountainBoulder(ctx, 170, 114, 7, 4, true);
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

  // Rising warm mineral steam plumes across pool (drawn over water & characters gently)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  for (let i = 0; i < 6; i++) {
    const sx = 182 + i * 28 + Math.round(Math.sin(time * 1.4 + i) * 4);
    const sy = 196 - ((Math.round(time * 16) + i * 15) % 64);
    hBlob(ctx, sx, sy, 10, 5, 'rgba(255, 255, 255, 0.26)');
  }

  renderExpansionParticles(ctx, particles);
  withLogicalScale(ctx, () => {
    drawCourtyardWeatherAndTime(ctx, env, time, 'mountain_valley');
  });

  if (showLanternGlow) {
    const glowFactor = Math.max(
      light.warmEveningFactor,
      env.weather === 'rainy' ? 0.55 : 0
    );
    drawRadialGlowSprite(
      ctx,
      162,
      82,
      78,
      [
        { offset: 0, r: 255, g: 210, b: 110, a: 0.36 },
        { offset: 1, r: 255, g: 174, b: 74, a: 0 },
      ],
      glowFactor,
      4
    );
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

function drawTeaYardCourtyard(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number,
  exitHighlighted: boolean
) {
  drawCachedLayer(
    ctx,
    'tea_yard_static',
    HI_W,
    HI_H,
    'v2',
    (offCtx) => {
      // 1. Mossy lawn perimeter & sunlit bluestone tea-drying courtyard (x: 38..474, y: 70..352)
      hpx(offCtx, 0, 0, HI_W, HI_H, '#4C743F');
      for (let ty = 0; ty < 12; ty++) {
        for (let tx = 0; tx < 19; tx++) {
          const px = 38 + tx * 23;
          const py = 70 + ty * 24;
          const w = Math.min(23, 474 - px);
          const h = Math.min(24, 352 - py);
          if (w <= 0 || h <= 0) continue;
          const alt = (tx + ty) % 2 === 0;
          hpx(offCtx, px, py, w, h, '#7A7668');
          hpx(offCtx, px + 1, py + 1, Math.max(0, w - 2), Math.max(0, h - 2), alt ? '#BDB7A4' : '#B0AA96');
          if (w > 4 && h > 4) {
            hpx(offCtx, px + 2, py + 2, w - 5, 2, alt ? '#D2CCB8' : '#C4BEA9');
          }
          if ((tx * 7 + ty * 11) % 6 === 0) {
            hpx(offCtx, px + 3, py + h - 5, 5, 3, '#528541');
          }
        }
      }

      // 2. North Bamboo Garden Fence + Hanging Herb/Tea Garlands + Side Tea Hampers (y: 0..70)
      hpx(offCtx, 0, 0, HI_W, 70, '#3D5C31');
      for (let fx = 0; fx < HI_W; fx += 14) {
        hRect(offCtx, fx + 2, 16, 10, 54, '#798E44', '#39461E');
        hpx(offCtx, fx + 4, 18, 3, 50, '#9EB45D');
      }
      hpx(offCtx, 0, 32, HI_W, 5, '#596B30');
      hpx(offCtx, 0, 56, HI_W, 5, '#596B30');
      // Stacked bamboo storage hampers & neatly split firewood in north corners
      for (const hx of [52, 80, 412, 438]) {
        hRect(offCtx, hx, 44, 24, 24, '#C49A56', '#5A3F1A');
        hpx(offCtx, hx + 2, 46, 20, 4, '#E0BA78');
      }

      // Side woven bamboo walls (x: 0..38 and x: 474..512)
      hpx(offCtx, 0, 0, 38, HI_H, '#3E572A');
      hpx(offCtx, 474, 0, 38, HI_H, '#3E572A');
      for (let sy = 72; sy < 354; sy += 16) {
        hRect(offCtx, 6, sy, 30, 14, '#7A8E44', '#39461E');
        hRect(offCtx, 476, sy, 30, 14, '#7A8E44', '#39461E');
      }

      // 3. Tea Cabin Rear Clapboard Wall along south boundary (y: 350..384)
      hpx(offCtx, 38, 350, 436, 34, '#6E3F22');
      hpx(offCtx, 38, 350, 436, 4, '#9B5F35');
      // Leaning bamboo broom beside rear door
      hpx(offCtx, 204, 344, 3, 30, '#8A5B2E');
      hpx(offCtx, 200, 368, 10, 10, '#D9B86C');
    },
    { alpha: false }
  );

  // South Rear Door back into Tea Cabin 1F (x: 224..288, y: 344..384)
  const light = resolveEnvWithProgress(env, timeSec);
  const indoorWarm = rgbStr(
    mixPhaseRgb(light.weights, [242, 206, 152], [244, 218, 174], [255, 198, 114], [255, 178, 92])
  );
  hRect(ctx, 220, 336, 72, 16, '#8F5A32', '#3B1E0D');
  hpx(ctx, 226, 340, 60, 8, '#C89B62');
  hRect(ctx, 228, 350, 56, 34, exitHighlighted ? '#B87744' : '#8D5128', '#381B0C');
  hpx(ctx, 232, 376, 48, 5, indoorWarm);
  hpx(ctx, 252, 366, 8, 2, '#FFE07D');
  hpx(ctx, 254, 368, 4, 2, '#FFE07D');

  // Swaying camellia & wildflower clusters along edges
  const sw = Math.sin(timeSec * 2.0) > 0.45 ? 1 : 0;
  drawHiResFernCluster(ctx, 56, 322, sw);
  drawHiResFernCluster(ctx, 454, 322, -sw);
  drawHiResWildflower(ctx, 74, 334, 'daisy', sw);
  drawHiResWildflower(ctx, 436, 334, 'pink_campion', -sw);
}

function drawTeaYardBambooTrays(
  ctx: CanvasRenderingContext2D,
  freshCount: number,
  witheredCount: number,
  highlighted: boolean
) {
  // Collider: x: 2.2..5.6 (70..179), y: 4.0..7.0 (128..224)
  drawFloorDropShadow(ctx, 72, 214, 106, 12);
  // Cedar wooden drying trestle rack
  hRect(ctx, 74, 202, 10, 22, '#6E4220', '#331A0A');
  hRect(ctx, 164, 202, 10, 22, '#6E4220', '#331A0A');
  hRect(ctx, 70, 128, 108, 86, '#A66F3E', highlighted ? '#FFE169' : '#4A2B12');
  hpx(ctx, 74, 132, 100, 4, '#C98E58');

  // Three woven round/oval bamboo drying sieves (*shai cha bian*)
  const leafFill =
    witheredCount > 0
      ? '#4E823C'
      : freshCount > 0
      ? '#62B856'
      : '#D4B06A';
  const leafHi =
    witheredCount > 0
      ? '#74AD58'
      : freshCount > 0
      ? '#94EB7D'
      : '#E8CA89';

  for (const [tx, ty] of [
    [98, 154],
    [148, 154],
    [124, 192],
  ] as const) {
    hBlob(ctx, tx, ty + 2, 22, 15, '#5C3F19');
    hBlob(ctx, tx, ty, 20, 14, '#DFB96E');
    hBlob(ctx, tx, ty, 16, 10, leafFill);
    hpx(ctx, tx - 8, ty - 4, 6, 3, leafHi);
    hpx(ctx, tx + 2, ty + 2, 7, 3, leafHi);
  }
}

function drawTeaYardRoastingWok(
  ctx: CanvasRenderingContext2D,
  witheredCount: number,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 6.8..9.2 (218..294), y: 3.0..5.0 (96..160)
  drawFloorDropShadow(ctx, 220, 152, 74, 10);
  // Brick & mud plaster tea-roasting stove body
  hRect(ctx, 218, 96, 76, 62, '#99553E', highlighted ? '#FFE169' : '#3E1C12');
  hpx(ctx, 222, 100, 68, 4, '#BA6E54');
  // Lower arched firewood chamber with glowing embers
  hRect(ctx, 238, 134, 36, 22, '#24120C', '#4D2216');
  const flicker = Math.sin(timeSec * 8.4) > 0;
  hpx(ctx, 242, 144, 28, 8, flicker ? '#FF7D29' : '#E04D18');
  hpx(ctx, 248, 142, 16, 6, '#FFE05C');

  // Cast-iron curved tea-roasting wok pan + wooden turning paddles
  hBlob(ctx, 256, 114, 26, 15, '#1B1D21');
  hBlob(ctx, 256, 112, 23, 12, '#343940');
  hBlob(
    ctx,
    256,
    112,
    17,
    8,
    witheredCount > 0 ? '#64AD4E' : '#3B6633'
  );
  if (witheredCount > 0) {
    const steamOff = Math.round((timeSec * 16) % 12);
    hpx(ctx, 250, 96 - steamOff, 3, 6, 'rgba(245, 250, 242, 0.72)');
    hpx(ctx, 262, 100 - steamOff, 3, 6, 'rgba(245, 250, 242, 0.72)');
  }
  // Wooden stirring paddle resting on stove ledge
  hpx(ctx, 284, 96, 4, 24, '#C48A4E');
}

function drawTeaYardWinnowingMill(
  ctx: CanvasRenderingContext2D,
  finishedCount: number,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 10.6..13.6 (339..435), y: 4.2..6.6 (134..211)
  drawFloorDropShadow(ctx, 342, 204, 94, 10);
  // Wooden support frame legs
  hRect(ctx, 344, 186, 10, 24, '#6E3F1E', '#331A0A');
  hRect(ctx, 418, 186, 10, 24, '#6E3F1E', '#331A0A');
  // Main cedar winnowing body + grain sorting chute
  hRect(ctx, 340, 146, 94, 48, '#9E653A', highlighted ? '#FFE169' : '#42220E');
  hpx(ctx, 344, 149, 86, 4, '#C2824F');

  // Top pyramidal wooden feed hopper filled with finished tea
  hRect(ctx, 392, 124, 38, 24, '#B57946', '#4A2810');
  hpx(ctx, 398, 128, 26, 8, finishedCount > 0 ? '#2E5B2D' : '#5E4226');

  // Cylindrical drum housing + spinning 4-blade crank fan
  hBlob(ctx, 366, 168, 20, 20, '#3D210E');
  hBlob(ctx, 366, 168, 17, 17, '#754624');
  const diag = Math.floor(timeSec * 6) % 2 === 0;
  if (diag) {
    hpx(ctx, 364, 153, 4, 30, '#E8C684');
    hpx(ctx, 351, 166, 30, 4, '#E8C684');
  } else {
    for (let d = -10; d <= 10; d += 2) {
      hpx(ctx, 365 + d, 167 + d, 3, 3, '#E8C684');
      hpx(ctx, 365 + d, 167 - d, 3, 3, '#E8C684');
    }
  }
  hBlob(ctx, 366, 168, 4, 4, '#C9963B');

  // Woven graded-tea collection basket underneath chute
  hRect(ctx, 396, 192, 26, 18, '#D9B46E', '#6B4C1E');
  hpx(ctx, 400, 194, 18, 6, '#3B6E38');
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
          highlightedSpot === 'bamboo_trays'
        ),
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'tea_yard', suanniao);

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
      68,
      [
        { offset: 0, r: 255, g: 162, b: 68, a: 0.34 },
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

function drawSeaMarketOceanAndDeck(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number,
  gangplankHighlighted: boolean
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const oceanDeep = rgbStr(
    mixPhaseRgb(light.weights, [28, 86, 126], [30, 96, 140], [50, 70, 112], [14, 30, 58])
  );
  const oceanFoam = rgbStr(
    mixPhaseRgb(light.weights, [184, 232, 246], [202, 242, 255], [244, 202, 168], [116, 152, 204])
  );

  // 1. Open ocean waves & distant merchant ship sails
  hpx(ctx, 0, 0, HI_W, HI_H, oceanDeep);
  const waveShift = Math.floor(timeSec * 18) % 36;
  for (let wy = 16; wy < 368; wy += 28) {
    for (let wx = 12 + ((wy * 7) % 44); wx < 490; wx += 64) {
      if (wx > 40 && wx < 472 && wy > 56 && wy < 344) continue;
      hpx(ctx, wx + (waveShift % 14), wy, 16, 2, oceanFoam);
    }
  }
  // Distant crimson-sailed escort junk on north-west & north-east horizon
  for (const dx of [24, 462]) {
    hpx(ctx, dx, 24, 18, 6, '#3B2314');
    hpx(ctx, dx + 4, 10, 10, 14, '#B83C34');
  }

  // 2. White wake foam hugging hull + cached merchant junk deck
  const wakeBob = Math.round(Math.sin(timeSec * 2.5) * 1.5);
  hpx(ctx, 40, 56 + wakeBob, 432, 288, oceanFoam);

  drawCachedLayer(
    ctx,
    'sea_market_static',
    HI_W,
    HI_H,
    'v2',
    (offCtx) => {
      // Heavy teak merchant deck (x: 44..468, y: 60..340)
      hRect(offCtx, 44, 60, 424, 280, '#A86E3E', '#472510');
      for (let py = 64; py < 336; py += 14) {
        hpx(offCtx, 48, py, 416, 12, (py / 14) % 2 === 0 ? '#AE7342' : '#A16839');
        hpx(offCtx, 48, py, 416, 2, '#754623');
        const nailShift = ((py / 14) * 32) % 64;
        for (let nx = 52 + nailShift; nx < 460; nx += 64) {
          hpx(offCtx, nx, py + 4, 2, 6, '#593317');
        }
      }

      // Carved crimson-lacquered ship gunwales & rope bollards along port/starboard/bow
      hRect(offCtx, 36, 56, 440, 16, '#7E2822', '#38110E');
      hpx(offCtx, 40, 58, 432, 4, '#B84239');
      hRect(offCtx, 36, 56, 12, 286, '#7E2822', '#38110E');
      hRect(offCtx, 464, 56, 12, 286, '#7E2822', '#38110E');
      hRect(offCtx, 36, 336, 188, 12, '#7E2822', '#38110E');
      hRect(offCtx, 288, 336, 188, 12, '#7E2822', '#38110E');

      // Coiled hemp ropes & cargo spice barrels tucked safely in side gunwale strips
      for (const [bx, by] of [
        [8, 140],
        [8, 240],
        [480, 140],
        [480, 240],
      ] as const) {
        hRect(offCtx, bx, by, 24, 28, '#8D522B', '#3E200E');
        hpx(offCtx, bx, by + 6, 24, 3, '#3E434D');
        hpx(offCtx, bx, by + 18, 24, 3, '#3E434D');
      }

      // Central Merchant Mast & billowing Crimson/Cream Chinese Junk Sail (y: 0..68)
      hRect(offCtx, 248, 0, 16, 70, '#5E3419', '#2E160A');
      hRect(offCtx, 178, 8, 156, 50, '#EEDDC0', '#6E4C2C');
      for (let sy = 16; sy < 54; sy += 10) {
        hpx(offCtx, 182, sy, 148, 2, '#8C5B32'); // bamboo sail battens
      }
      // Red painted merchant sun/wave emblem on junk sail
      hBlob(offCtx, 256, 32, 16, 12, '#C83E37');
      hBlob(offCtx, 256, 32, 8, 6, '#F2C94C');

      // Decorative woven deck runner down center aisle
      hRect(offCtx, 214, 198, 84, 126, '#3B6682', '#1C3647');
      hpx(offCtx, 222, 204, 68, 114, '#C8483E');
      hpx(offCtx, 230, 210, 52, 102, '#F0DEC0');
    }
  );

  // Brass ship's bell mounted on central junk mast
  hRect(ctx, 252, 50, 8, 8, '#F2C94C', '#735012');
  hpx(ctx, 250, 56, 12, 3, '#E5B454');

  // Swaying red-and-gold hanging ship paper lanterns along bow & rigging
  const lSway = Math.round(Math.sin(timeSec * 2.2) * 1.2);
  for (const lx of [104, 214, 298, 408]) {
    hpx(ctx, lx, 56, 2, 8, '#3B1E0D');
    hRect(ctx, lx - 6 + lSway, 62, 14, 16, '#E84238', '#5E1612');
    hpx(ctx, lx - 2 + lSway, 66, 6, 8, '#FFE47D');
  }

  // South Wooden Boarding Gangplank (x: 224..288, y: 334..384)
  hRect(
    ctx,
    224,
    334,
    64,
    50,
    gangplankHighlighted ? '#C98952' : '#965A2E',
    '#47250F'
  );
  for (let gy = 342; gy < 380; gy += 8) {
    hpx(ctx, 228, gy, 56, 2, '#693B1D');
  }
  hpx(ctx, 250, 360, 12, 4, '#F5D061');
}

function drawSeaMarketMerchantNpc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  robeCol: string,
  turbanCol: string,
  timeSec: number
) {
  const breath = Math.sin(timeSec * 2.4 + cx) > 0.3 ? 1 : 0;
  hRect(ctx, cx - 10, cy - 18 - breath, 20, 16, robeCol, '#2E160A');
  hpx(ctx, cx - 4, cy - 16 - breath, 8, 12, '#E8BA4E');
  hRect(ctx, cx - 7, cy - 30 - breath, 14, 12, '#E6B692', '#3B1E0E');
  hRect(ctx, cx - 8, cy - 36 - breath, 16, 7, turbanCol, '#26140A');
  hpx(ctx, cx - 2, cy - 34 - breath, 4, 3, '#FFE47D');
  hpx(ctx, cx - 4, cy - 25 - breath, 2, 2, '#1D1410');
  hpx(ctx, cx + 2, cy - 25 - breath, 2, 2, '#1D1410');
}

function drawSeaMarketSpiceStall(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 2.4..6.0 (77..192), y: 3.6..5.8 (115..186)
  // Animated merchant standing cleanly behind booth before awning draws
  drawSeaMarketMerchantNpc(ctx, 134, 128, '#9E2E2B', '#F2E5C6', timeSec);

  drawFloorDropShadow(ctx, 78, 178, 114, 10);
  // Booth timber counter + open spice sacks
  hRect(ctx, 76, 130, 116, 54, '#8A4F2B', highlighted ? '#FFE169' : '#3E200E');
  hpx(ctx, 80, 134, 108, 18, '#B87B46');
  // Wooden support poles for awning
  hpx(ctx, 78, 104, 4, 30, '#4E2A12');
  hpx(ctx, 186, 104, 4, 30, '#4E2A12');

  // Crimson & Cream striped market awning + scalloped valance
  hRect(ctx, 70, 92, 128, 22, '#D94440', highlighted ? '#FFE169' : '#4E1816');
  for (let sx = 82; sx < 190; sx += 22) {
    hpx(ctx, sx, 94, 11, 18, '#F5E9C9');
  }
  for (let vx = 72; vx < 194; vx += 8) {
    hpx(ctx, vx, 112, 6, 4, '#E8BA4E');
  }

  // Brass hanging balance scale & colorful exotic spice bowls (saffron, sumac, cardamom, rose)
  hpx(ctx, 174, 114, 2, 12, '#C9963B');
  hpx(ctx, 168, 124, 14, 2, '#E8BA4E');
  for (const [jx, col] of [
    [86, '#F5B832'],
    [108, '#C83E37'],
    [130, '#6EB858'],
    [152, '#E87498'],
  ] as const) {
    hRect(ctx, jx, 132, 16, 14, '#D9B684', '#5A3B1E');
    hpx(ctx, jx + 2, 130, 12, 6, col);
  }
  // Carved merchant spice price placard on booth front
  hRect(ctx, 114, 158, 40, 16, '#F2E2BF', '#4F2B14');
  hpx(ctx, 120, 163, 28, 2, '#7A3E1E');
  hpx(ctx, 120, 168, 20, 2, '#B84239');
}

function drawSeaMarketTeawareStall(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Collider: x: 10.0..13.6 (320..435), y: 3.6..5.8 (115..186)
  drawSeaMarketMerchantNpc(ctx, 378, 128, '#2E5E8A', '#D9A74A', timeSec);

  drawFloorDropShadow(ctx, 322, 178, 114, 10);
  // Cedar booth + indigo velvet showcase cloth
  hRect(ctx, 320, 130, 116, 54, '#8A4F2B', highlighted ? '#FFE169' : '#3E200E');
  hpx(ctx, 326, 132, 104, 18, '#2C5175');
  hpx(ctx, 322, 104, 4, 30, '#4E2A12');
  hpx(ctx, 430, 104, 4, 30, '#4E2A12');

  // Blue-and-White striped maritime awning + gold tassels
  hRect(ctx, 314, 92, 128, 22, '#366FA3', highlighted ? '#FFE169' : '#18344E');
  for (let sx = 326; sx < 434; sx += 22) {
    hpx(ctx, sx, 94, 11, 18, '#EAF4FA');
  }
  for (let vx = 316; vx < 438; vx += 8) {
    hpx(ctx, vx, 112, 6, 4, '#E8BA4E');
  }

  // Translucent Sea-Glass Fair Cup (海蓝琉璃公道杯), Celadon Gaiwan & Lotus Teapot
  const shimmer = Math.sin(timeSec * 4) > 0 ? '#FFFFFF' : '#B8F3FF';
  // Sea-blue glazed fair cup
  hRect(ctx, 336, 130, 16, 16, '#6CD2EB', '#22596E');
  hpx(ctx, 338, 132, 4, 6, shimmer);
  hpx(ctx, 352, 134, 4, 8, '#6CD2EB');
  // Celadon gaiwan bowl
  hRect(ctx, 366, 134, 16, 12, '#82D1B2', '#2B614C');
  hpx(ctx, 370, 131, 8, 3, '#B8F2DB');
  // Golden lotus teapot
  hRect(ctx, 396, 130, 18, 16, '#F2C24B', '#735012');
  hpx(ctx, 392, 135, 4, 5, '#F2C24B');
  hpx(ctx, 414, 134, 5, 8, '#D9A234');
  // Carved merchant teaware showcase placard
  hRect(ctx, 358, 158, 40, 16, '#E8F2F8', '#224966');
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
    for (const lx of [104, 214, 298, 408]) {
      drawRadialGlowSprite(
        ctx,
        lx,
        70,
        52,
        [
          { offset: 0, r: 255, g: 210, b: 108, a: 0.34 },
          { offset: 1, r: 255, g: 170, b: 68, a: 0 },
        ],
        light.warmEveningFactor,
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
