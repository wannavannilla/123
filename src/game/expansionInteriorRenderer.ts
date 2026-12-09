import {
  BAKERY_WORKSHOP_INTERACTABLES,
  BakeryWorkshopInteractId,
  FLOWER_GREENHOUSE_INTERACTABLES,
  FlowerGreenhouseInteractId,
  GreenhousePotId,
  TOWN_BOOKSTORE_INTERACTABLES,
  TownBookstoreInteractId,
} from './expansionData';
import {
  DepthSortableProp,
  drawExpansionPromptAt,
  drawFloorDropShadow,
  drawIndoorAmbientLighting,
  drawIndoorSouthThreshold,
  drawSoftPixelShadow,
  ExpansionEnvState,
  GreenhousePotVisualState,
  renderDepthSortedProps,
  renderExpansionParticles,
} from './expansionHelpers';
import {
  HI_H,
  HI_W,
  hBlob,
  hpx,
  hRect,
  resolveEnvWithProgress,
} from './mountainRenderer';
import { mixPhaseRgb, rgbaStr, rgbStr } from './pixelRenderer';
import { drawCachedLayer, getCachedLinearGradient } from './renderCache';
import { Particle, PlayerState, SuanniaoPetState } from './types';

// ============================================================================
// 1. Flower Greenhouse (花房温室 — 512x384 HIRES, Stardew Conservatory Style)
// ============================================================================

function drawGreenhouseBackdropLayer(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const skyTop = rgbStr(
    mixPhaseRgb(light.weights, [164, 212, 238], [134, 204, 242], [220, 140, 124], [20, 34, 68])
  );
  const skyBot = rgbStr(
    mixPhaseRgb(light.weights, [244, 224, 186], [204, 238, 252], [250, 186, 124], [38, 58, 96])
  );
  const hillFar = rgbStr(
    mixPhaseRgb(light.weights, [108, 152, 118], [98, 158, 124], [116, 102, 104], [32, 52, 66])
  );
  const treeColFar = rgbStr(
    mixPhaseRgb(light.weights, [72, 118, 74], [66, 124, 70], [84, 80, 72], [22, 42, 46])
  );
  const treeColNear = rgbStr(
    mixPhaseRgb(light.weights, [94, 148, 84], [88, 154, 82], [106, 94, 72], [30, 56, 52])
  );
  const foliageLit = rgbStr(
    mixPhaseRgb(light.weights, [128, 182, 102], [122, 188, 98], [138, 118, 82], [44, 74, 66])
  );

  // 1. Dynamic outdoor garden sky & rolling greenery visible behind north & side glass panes
  ctx.fillStyle = getCachedLinearGradient(
    ctx,
    `gh_sky_${skyTop}_${skyBot}`,
    0,
    8,
    0,
    68,
    [
      [0, skyTop],
      [1, skyBot],
    ]
  );
  ctx.fillRect(32, 8, 448, 60);

  // Side glass strip backdrops (west x:14..28, east x:484..498)
  ctx.fillStyle = treeColFar;
  ctx.fillRect(14, 72, 14, 272);
  ctx.fillRect(484, 72, 14, 272);

  if (light.nightFactor < 0.35 && env.weather !== 'rainy') {
    const cloudDrift = Math.round((timeSec * 3.5) % 450);
    for (const [cx, cy, w] of [
      [68, 22, 18],
      [216, 18, 22],
      [352, 24, 16],
    ] as const) {
      const mx = 36 + ((cx + cloudDrift) % 428);
      hBlob(ctx, mx, cy + 2, w, 5, 'rgba(220, 232, 248, 0.45)');
      hBlob(ctx, mx - 2, cy, w - 2, 5, 'rgba(255, 252, 244, 0.72)');
      hBlob(ctx, mx + 8, cy - 2, Math.max(8, w - 7), 4, 'rgba(255, 255, 255, 0.85)');
    }
  } else if (light.nightFactor >= 0.35) {
    // Twinkling stars + crescent moon glint through north glass
    for (let i = 0; i < 8; i++) {
      const sx = 54 + i * 54 + ((i * 19) % 17);
      const sy = 14 + ((i * 11) % 14);
      const twinkle = Math.sin(timeSec * 2.6 + i * 1.7) > -0.2;
      hpx(ctx, sx, sy, twinkle ? 2 : 1, twinkle ? 2 : 1, twinkle ? '#FFF7CC' : '#A6BDE8');
    }
    hBlob(ctx, 434, 18, 5, 5, '#FFF2B8');
    hBlob(ctx, 437, 17, 4, 4, skyTop);
  }

  // Distant rolling hillside ridge
  for (let hx = 32; hx < 480; hx += 36) {
    const hh = 8 + ((hx * 13) % 7);
    hBlob(ctx, hx + 18, 54 - hh * 0.4, 24, hh, hillFar);
  }

  // Distant swaying orchard cypress & garden canopy + blossom shrubs right outside conservatory glass
  for (let gx = 34; gx < 476; gx += 20) {
    const sway = Math.round(Math.sin(timeSec * 1.1 + gx * 0.05) * 1);
    const gh = 15 + ((gx * 7) % 13);
    hBlob(ctx, gx + 10 + sway, 56 - gh * 0.42, 13, gh * 0.48, treeColFar);
    hBlob(ctx, gx + 6 + sway, 58 - gh * 0.25, 11, gh * 0.38, treeColNear);
    hBlob(ctx, gx + 5 + sway, 52 - gh * 0.2, 5, 3, foliageLit);
    if (gx % 40 === 14) {
      hpx(ctx, gx + 4 + sway, 46, 3, 2, '#F497B0');
      hpx(ctx, gx + 12 + sway, 49, 2, 2, '#FFE078');
    }
  }

  // Evening garden fireflies drifting behind glass
  if (light.nightFactor > 0.25 && env.weather !== 'rainy') {
    for (let f = 0; f < 5; f++) {
      const fx = 64 + f * 86 + Math.round(Math.sin(timeSec * 1.4 + f * 2.1) * 12);
      const fy = 36 + Math.round(Math.cos(timeSec * 1.9 + f * 1.3) * 8);
      if (Math.sin(timeSec * 3.8 + f * 2.5) > -0.1) {
        hpx(ctx, fx, fy, 2, 2, '#E8FF8A');
      }
    }
  }

  if (env.weather === 'rainy') {
    for (let r = 0; r < 26; r++) {
      const rx = 38 + ((r * 23 + Math.floor(timeSec * 42)) % 436);
      const ry = 10 + ((r * 17 + Math.floor(timeSec * 72)) % 46);
      hpx(ctx, rx, ry, 1, 6, 'rgba(218, 242, 255, 0.72)');
    }
  }

  // 2. Cached static floor, masonry, side glass bays, cedar sill, botanical clutter & plaques
  drawCachedLayer(
    ctx,
    'flower_greenhouse_static',
    HI_W,
    HI_H,
    'v3',
    (offCtx) => {
      // Cut-away outer conservatory iron & timber perimeter (leave north glass x:32..480, y:8..52 transparent!)
      hpx(offCtx, 0, 0, 18, HI_H, '#16211B');
      hpx(offCtx, 494, 0, 18, HI_H, '#16211B');
      hpx(offCtx, 18, 0, 14, 72, '#1E2D24');
      hpx(offCtx, 480, 0, 14, 72, '#1E2D24');
      hpx(offCtx, 18, 344, 14, 40, '#1E2D24');
      hpx(offCtx, 480, 344, 14, 40, '#1E2D24');
      hpx(offCtx, 0, 0, HI_W, 8, '#17231C');
      hpx(offCtx, 0, 350, 228, 34, '#213128');
      hpx(offCtx, 284, 350, 228, 34, '#213128');

      // 2a. Stardew terracotta & celadon-slate mosaic greenhouse floor (x: 32..480, y: 74..350)
      hpx(offCtx, 32, 74, 448, 276, '#6E4128');
      for (let ty = 0; ty < 12; ty++) {
        for (let tx = 0; tx < 19; tx++) {
          const px = 32 + tx * 24;
          const py = 74 + ty * 24;
          const w = Math.min(24, 480 - px);
          const h = Math.min(24, 350 - py);
          if (w <= 0 || h <= 0) continue;
          const isSlateBorder =
            tx === 0 ||
            tx === 18 ||
            ty === 0 ||
            ty === 11 ||
            (tx >= 7 && tx <= 11 && ty >= 0 && ty <= 3);
          const alt = (tx + ty) % 2 === 0;
          const base = isSlateBorder
            ? alt
              ? '#72827A'
              : '#63736B'
            : alt
            ? '#BC7951'
            : '#A96843';
          const hi = isSlateBorder
            ? '#93A49B'
            : alt
            ? '#D4946B'
            : '#C18059';
          const sh = isSlateBorder ? '#3E4B45' : '#744026';

          hpx(offCtx, px, py, w, h, sh);
          hpx(offCtx, px + 1, py + 1, Math.max(0, w - 2), Math.max(0, h - 2), base);
          if (w > 5 && h > 5) {
            hpx(offCtx, px + 2, py + 2, w - 5, 2, hi);
            hpx(offCtx, px + 2, py + 2, 2, h - 5, hi);
            hpx(offCtx, px + 3, py + h - 4, w - 6, 1, sh);
          }

          // Subtle terracotta wear texture, damp moss joints & scattered petals
          if ((tx * 17 + ty * 9) % 4 === 0 && !isSlateBorder && w > 12 && h > 12) {
            hpx(offCtx, px + 8, py + 9, 4, 2, '#965735');
          }
          if ((tx * 11 + ty * 7) % 5 === 0) {
            hpx(offCtx, px + 2, py + h - 4, 7, 3, '#457639');
            hpx(offCtx, px + 3, py + h - 4, 4, 2, '#6BA854');
            hpx(offCtx, px + 5, py + h - 5, 2, 1, '#8DD16D');
          }
          if ((tx * 5 + ty * 13) % 7 === 0 && !isSlateBorder && w > 14) {
            hpx(offCtx, px + 11, py + 13, 3, 2, '#EE7690');
            hpx(offCtx, px + 13, py + 15, 2, 2, '#FFB3C6');
          }
        }
      }

      // 2b. Carved granite drainage channels & inset iron grates flanking central aisle
      for (const gx of [182, 322]) {
        hpx(offCtx, gx, 74, 10, 276, '#46524C');
        hpx(offCtx, gx + 1, 74, 8, 276, '#7C8C84');
        hpx(offCtx, gx + 2, 74, 6, 276, '#5A6861');
        for (let gy = 80; gy < 346; gy += 12) {
          hpx(offCtx, gx + 3, gy, 4, 4, '#2A332E');
          hpx(offCtx, gx + 3, gy, 4, 1, '#98AAA0');
        }
      }

      // Soft cedar slatted duckboard runner approaching fountain & central bench
      for (let ry = 152; ry <= 194; ry += 6) {
        hpx(offCtx, 232, ry, 48, 4, '#8A542E');
        hpx(offCtx, 234, ry, 44, 2, '#B67746');
        hpx(offCtx, 238, ry + 1, 2, 2, '#4A2812');
        hpx(offCtx, 272, ry + 1, 2, 2, '#4A2812');
      }

      // North sill floor shadow band
      hpx(offCtx, 32, 74, 448, 6, 'rgba(18, 28, 20, 0.32)');

      // 2c. West & East arched conservatory side glass bays (x: 18..32, 480..494)
      for (const [wallX, innerEdgeX] of [
        [18, 30],
        [480, 480],
      ] as const) {
        hpx(offCtx, wallX, 8, 14, 344, '#27382E');
        hpx(offCtx, wallX + 2, 10, 4, 340, '#446050');
        for (let by = 78; by < 326; by += 52) {
          // Recessed side glass window pane
          hpx(offCtx, wallX + 3, by, 8, 40, '#5A8D7C');
          hpx(offCtx, wallX + 4, by + 2, 3, 34, '#88C4B0');
          hpx(offCtx, wallX + 3, by + 18, 8, 3, '#27382E');
          // Iron sill bracket
          hpx(offCtx, innerEdgeX, by + 39, 3, 4, '#203026');
        }
      }

      // Bottom cut-away greenhouse brick & stone wainscoting
      for (const sx of [24, 284]) {
        const sw = sx === 24 ? 204 : 204;
        hpx(offCtx, sx, 350, sw, 18, '#7E452B');
        hpx(offCtx, sx, 350, sw, 4, '#B06A45');
        for (let bx = sx + 4; bx < sx + sw - 12; bx += 20) {
          hpx(offCtx, bx, 356, 16, 6, '#9B5436');
          hpx(offCtx, bx + 4, 363, 14, 4, '#66341E');
        }
      }

      // Corner terracotta fern & flower urns + stacked starter pots tucked in south-west / south-east corners
      for (const [fx, fy, flip] of [
        [36, 322, false],
        [456, 322, true],
      ] as const) {
        hBlob(offCtx, fx + 10, fy + 22, 11, 4, 'rgba(20, 16, 12, 0.30)');
        hRect(offCtx, fx, fy + 6, 20, 16, '#C96E42', '#522612');
        hpx(offCtx, fx + 3, fy + 9, 4, 10, '#E38A5B');
        hRect(offCtx, fx - 2, fy + 2, 24, 6, '#DE8152', '#522612');
        hpx(offCtx, fx, fy + 3, 20, 2, '#F29F70');
        // Lush layered Boston fern fronds
        hBlob(offCtx, fx + 10, fy - 4, 14, 8, '#235225');
        hBlob(offCtx, fx + 8, fy - 7, 11, 6, '#3D823B');
        hBlob(offCtx, fx + 10, fy - 10, 7, 4, '#68B858');
        hpx(offCtx, fx + 2, fy - 4, 3, 3, '#FF8EA8');
        hpx(offCtx, fx + 14, fy - 6, 3, 3, '#FFE066');
        hpx(offCtx, fx + 8, fy - 12, 3, 2, '#FFFFFF');
        // Miniature spare pot tucked beside corner urn
        const spX = flip ? fx - 12 : fx + 22;
        hRect(offCtx, spX, fy + 13, 9, 9, '#B85F36', '#4A200E');
        hpx(offCtx, spX - 1, fy + 11, 11, 3, '#D27446');
      }

      // 2d. North brick knee-wall & oiled cedar potting ledge (y: 48..74)
      hpx(offCtx, 32, 54, 448, 20, '#7D412A');
      for (let bx = 34; bx < 476; bx += 22) {
        hpx(offCtx, bx, 56, 18, 7, '#A65A3D');
        hpx(offCtx, bx + 2, 56, 14, 2, '#C06E4D');
        hpx(offCtx, bx + 6, 65, 18, 7, '#964E34');
      }
      // Moss creeping along brick footing
      for (const mx of [46, 128, 206, 314, 396, 454]) {
        hpx(offCtx, mx, 70, 14, 4, '#45783A');
        hpx(offCtx, mx + 2, 71, 8, 2, '#6EB057');
      }

      // Cedar windowsill ledge with corbel brackets
      hpx(offCtx, 30, 51, 452, 6, '#9F6438');
      hpx(offCtx, 32, 51, 448, 2, '#DDA06D');
      hpx(offCtx, 32, 56, 448, 2, '#5E3619');
      for (let cx = 56; cx <= 450; cx += 56) {
        hRect(offCtx, cx - 3, 57, 6, 8, '#7A4925', '#42220E');
      }

      // Left sill: wooden seedling flat box, mini clay pots, coiled garden hose
      hRect(offCtx, 42, 41, 40, 12, '#8F5830', '#3E210D');
      hpx(offCtx, 44, 42, 36, 3, '#4A3020');
      for (let sx = 46; sx < 78; sx += 7) {
        hpx(offCtx, sx, 36, 4, 6, '#4B9645');
        hpx(offCtx, sx + 1, 34, 3, 3, '#88DE70');
      }
      // Clay starter pots stacked cleanly
      for (const sx of [92, 108]) {
        hRect(offCtx, sx, 42, 12, 10, '#C76C41', '#542612');
        hpx(offCtx, sx - 1, 40, 14, 3, '#DE7F52');
        hpx(offCtx, sx + 2, 34, 8, 6, '#4A8E44');
        hpx(offCtx, sx + 4, 32, 4, 3, '#7BC964');
      }
      // Glass apothecary seed & dried-petal jars along left & right ledges
      for (const [jx, fillCol, capCol] of [
        [136, '#E8A84A', '#8F582C'],
        [152, '#73B865', '#7B4720'],
        [168, '#E06884', '#8F582C'],
        [338, '#90A8E8', '#8F582C'],
        [354, '#E8D270', '#7B4720'],
        [370, '#D986B5', '#8F582C'],
      ] as const) {
        hRect(offCtx, jx, 38, 12, 14, '#CBE8F2', '#46626E');
        hpx(offCtx, jx + 2, 43, 8, 7, fillCol);
        hpx(offCtx, jx + 3, 40, 2, 9, 'rgba(255,255,255,0.5)');
        hpx(offCtx, jx + 3, 36, 6, 3, capCol);
      }

      // Right sill: wooden seed packet display tray, brass mister & bundled dried herbs
      hRect(offCtx, 394, 41, 24, 11, '#A6693B', '#45240E');
      hpx(offCtx, 397, 36, 6, 8, '#F5E7C8');
      hpx(offCtx, 398, 38, 4, 3, '#E85A71');
      hpx(offCtx, 406, 35, 6, 9, '#E8F6E0');
      hpx(offCtx, 407, 37, 4, 3, '#62B86A');
      // Brass misting bottle & pruning shears
      hRect(offCtx, 424, 40, 10, 12, '#E2B44B', '#6A4712');
      hpx(offCtx, 426, 37, 6, 3, '#F6D97A');
      hpx(offCtx, 422, 37, 4, 2, '#99A5AE');
      // Coiled sage-green hose tucked against far right wall
      hBlob(offCtx, 456, 46, 12, 6, '#2B623D');
      hBlob(offCtx, 456, 46, 8, 3, '#4D9B5E');
      hpx(offCtx, 452, 44, 6, 3, '#D8A24A');

      // 2e. Carved Oak Botanical Plaque & Brass Barometer above Center Bay
      hRect(offCtx, 206, 10, 100, 18, '#7A4725', '#1F2F26');
      hpx(offCtx, 209, 12, 94, 14, '#9E6136');
      hpx(offCtx, 212, 14, 88, 10, '#F0DFBA');
      // Pixel floral wreath emblem & botanical script
      hpx(offCtx, 217, 17, 4, 4, '#E84A6F');
      hpx(offCtx, 218, 18, 2, 2, '#FFE066');
      for (let lx = 228; lx < 284; lx += 10) {
        hpx(offCtx, lx, 17, 7, 2, '#3D6234');
        hpx(offCtx, lx + 1, 20, 5, 1, '#688F54');
      }
      hpx(offCtx, 291, 17, 4, 4, '#E84A6F');
      hpx(offCtx, 292, 18, 2, 2, '#FFE066');
    }
  );

  // 3. North Victorian Arched Wrought-Iron Conservatory Windows + Transoms + Brass Sconces
  for (let mx = 32; mx <= 480; mx += 56) {
    // Main iron pier columns
    hpx(ctx, mx, 6, 5, 48, '#203026');
    hpx(ctx, mx + 1, 8, 2, 44, '#476554');
    hpx(ctx, mx + 1, 12, 2, 2, '#82A690'); // brass rivet highlight

    if (mx < 480) {
      // Center thin vertical iron muntin splitting each bay into twin arched panes
      hpx(ctx, mx + 27, 10, 2, 42, '#2B3E33');
      // Stepped pixel arch spandrels in upper corners of each bay
      hpx(ctx, mx + 5, 9, 10, 3, '#203026');
      hpx(ctx, mx + 5, 12, 5, 3, '#203026');
      hpx(ctx, mx + 41, 9, 10, 3, '#203026');
      hpx(ctx, mx + 46, 12, 5, 3, '#203026');
      // Decorative arch filigree rings
      hpx(ctx, mx + 8, 13, 3, 2, '#4F6E5B');
      hpx(ctx, mx + 45, 13, 3, 2, '#4F6E5B');
      // Subtle sunlit glass reflection streaks + lower pane condensation dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.17)';
      ctx.fillRect(mx + 10, 14, 4, 35);
      ctx.fillRect(mx + 16, 16, 2, 31);
      ctx.fillRect(mx + 34, 15, 3, 34);
      ctx.fillStyle = 'rgba(218, 246, 255, 0.34)';
      ctx.fillRect(mx + 9, 47, 2, 2);
      ctx.fillRect(mx + 20, 48, 2, 2);
      ctx.fillRect(mx + 37, 46, 2, 2);
      ctx.fillRect(mx + 47, 48, 2, 2);
    }
  }
  // Upper horizontal iron lintel & mid-window transom bar
  hpx(ctx, 28, 6, 456, 5, '#203026');
  hpx(ctx, 30, 7, 452, 2, '#415C4C');
  hpx(ctx, 28, 29, 456, 3, '#203026');
  hpx(ctx, 30, 30, 452, 1, '#4C6B59');

  // 4. Climbing flowering jasmine vines along north & side iron piers (softly swaying)
  const vineSway = Math.round(Math.sin(timeSec * 1.45) * 1);
  for (const [vx, vh, hasFlowers] of [
    [34, 40, true],
    [144, 32, true],
    [368, 34, true],
    [474, 42, true],
  ] as const) {
    hpx(ctx, vx, 9, 3, vh, '#2B5B2A');
    hpx(ctx, vx + 1 + vineSway, 14, 3, vh - 8, '#3E843C');
    hpx(ctx, vx - 2 + vineSway, 18, 6, 4, '#5BAE54');
    hpx(ctx, vx + 1 + vineSway, 28, 5, 4, '#6EC462');
    if (hasFlowers) {
      hpx(ctx, vx - 1 + vineSway, 19, 2, 2, '#FFF9EC');
      hpx(ctx, vx + 3 + vineSway, 29, 2, 2, '#FFD2E0');
    }
  }

  // Side-wall creeping ivy tendrils inside glasshouse margins
  for (let vy = 88; vy < 316; vy += 54) {
    const s = Math.round(Math.sin(timeSec * 1.6 + vy * 0.05) * 1);
    hpx(ctx, 29, vy + s, 5, 10, '#306B2E');
    hpx(ctx, 31, vy + 2 + s, 4, 6, '#5DB353');
    hpx(ctx, 478, vy + 6 - s, 5, 10, '#306B2E');
    hpx(ctx, 477, vy + 8 - s, 4, 6, '#5DB353');
  }

  // 5. Brass conservatory wall sconce lanterns flanking central fountain bays
  const lanternLit = light.warmEveningFactor > 0.12 || env.weather === 'rainy';
  for (const lx of [140, 364]) {
    hpx(ctx, lx + 2, 22, 4, 3, '#2D3C32');
    hRect(ctx, lx, 25, 8, 10, lanternLit ? '#FFE27A' : '#A9CAD2', '#3B2814');
    hpx(ctx, lx + 2, 27, 4, 6, lanternLit ? '#FFF9D6' : '#DCEFF5');
    hpx(ctx, lx + 1, 23, 6, 2, '#C8923E');
  }

  // 6. Hanging woven flowering baskets gently swaying from north mullions
  const basketSway = Math.round(Math.sin(timeSec * 1.8) * 1.2);
  for (const [bx, bloomCol, leafCol] of [
    [116, '#F27996', '#468C41'],
    [396, '#84D8FA', '#3D824E'],
  ] as const) {
    hpx(ctx, bx, 10, 2, 11, '#3D4D42');
    hRect(ctx, bx - 9 + basketSway, 21, 20, 8, '#A66838', '#4A2B14');
    hpx(ctx, bx - 7 + basketSway, 24, 16, 2, '#7D4B23');
    hBlob(ctx, bx + 1 + basketSway, 18, 11, 5, '#2E622E');
    hBlob(ctx, bx + 1 + basketSway, 16, 9, 4, leafCol);
    hpx(ctx, bx - 6 + basketSway, 16, 4, 3, bloomCol);
    hpx(ctx, bx + 4 + basketSway, 17, 4, 3, bloomCol);
    hpx(ctx, bx - 1 + basketSway, 14, 3, 3, '#FFF6B8');
    // Trailing ivy strands
    hpx(ctx, bx - 7 + basketSway, 29, 2, 11, '#34662C');
    hpx(ctx, bx - 5 + basketSway, 35, 2, 4, '#60B452');
    hpx(ctx, bx + 7 + basketSway, 29, 2, 13, '#4C8E46');
    hpx(ctx, bx + 5 + basketSway, 37, 2, 4, '#79CC66');
  }

  // 7. Sunlit glass-roof skylight shafts + wrought-iron rafter shadow bands across floor
  if (light.windowBeamAlpha > 0.05 && env.weather !== 'rainy') {
    ctx.save();
    ctx.fillStyle = rgbaStr(light.windowBeamRgb, light.windowBeamAlpha * 0.44);
    for (const bx of [54, 134, 224, 336, 404]) {
      ctx.beginPath();
      ctx.moveTo(bx, 74);
      ctx.lineTo(bx + 36, 74);
      ctx.lineTo(bx + 62 + light.windowBeamShiftX, 276);
      ctx.lineTo(bx + 26 + light.windowBeamShiftX, 276);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawGreenhouseStoneFountain(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Exact Collider Parity: x: 6.7..9.3 (214..298), y: 2.8..4.6 (90..148)
  const cx = 256;
  const baseY = 148;
  drawSoftPixelShadow(ctx, cx, baseY + 2, 45, 11);

  const rimOutline = highlighted ? '#FFE169' : '#333E38';

  // Carved mossy granite stone pool base & coping
  hRect(ctx, 214, 92, 84, 56, '#7E8B83', rimOutline);
  hpx(ctx, 216, 93, 80, 5, '#B2BFB7');
  hpx(ctx, 216, 142, 80, 4, '#59655E');
  // Carved masonry block seams around pool rim
  for (const sx of [232, 256, 280]) {
    hpx(ctx, sx, 92, 2, 6, '#48544E');
    hpx(ctx, sx, 141, 2, 6, '#48544E');
  }

  // Recessed translucent aquamarine basin
  hRect(ctx, 222, 100, 68, 38, '#2F7A99', '#214E62');
  hpx(ctx, 224, 102, 64, 32, '#439EC4');
  hpx(ctx, 228, 106, 56, 22, '#57B7DC');
  // Subtle basin floor stone tint shimmer
  hpx(ctx, 236, 110, 40, 12, '#73C9E8');

  // North carved stone lion/leaf-crest fountainhead + animated multi-strand spout
  hRect(ctx, 240, 79, 32, 25, '#76837B', rimOutline);
  hpx(ctx, 242, 80, 28, 4, '#B9C6BE');
  hpx(ctx, 244, 86, 24, 3, '#5B6760');
  // Moss crown on fountainhead
  hpx(ctx, 243, 78, 9, 3, '#4B8840');
  hpx(ctx, 245, 77, 5, 2, '#77BF60');
  // Brass/bronze spout pipe
  hRect(ctx, 252, 92, 8, 7, '#B88438', '#463010');
  hpx(ctx, 254, 94, 4, 2, '#F0C86E');

  const spoutPhase = Math.floor(timeSec * 9) % 4;
  hpx(ctx, 254, 98, 4, 11 + (spoutPhase % 2), '#B8F2FF');
  hpx(ctx, 255, 99 + (spoutPhase % 3), 2, 8, '#FFFFFF');
  // Splash foam crown & expanding ripples
  const splashW = 10 + (spoutPhase % 2) * 2;
  hpx(ctx, 256 - Math.floor(splashW / 2), 109, splashW, 3, '#E8FBFF');

  const rip1 = Math.round(Math.sin(timeSec * 2.6) * 3);
  const rip2 = Math.round(Math.cos(timeSec * 2.2) * 3);
  hpx(ctx, 240 + rip1, 116, 26, 2, '#A2EBFC');
  hpx(ctx, 244 - rip2, 122, 20, 2, '#D8F7FF');
  hpx(ctx, 249 + rip1, 127, 14, 1, '#98E2F5');

  // Floating lily pads & blooming pink lotus inside basin
  hBlob(ctx, 234, 122, 6, 4, '#367432');
  hBlob(ctx, 234, 121, 4, 3, '#54A34A');
  hpx(ctx, 232, 118, 4, 3, '#FF8AA8');
  hpx(ctx, 233, 118, 2, 2, '#FFF0F5');
  hBlob(ctx, 275, 114, 5, 3, '#3D7E38');

  // Trailing moss clumps on stone fountain corners
  hpx(ctx, 215, 136, 11, 5, '#427A38');
  hpx(ctx, 217, 137, 6, 3, '#6AB856');
  hpx(ctx, 284, 138, 12, 5, '#427A38');
  hpx(ctx, 286, 139, 7, 3, '#6AB856');

  // Detailed Embossed Copper Long-Spout Watering Can on southeast rim
  const canX = 278;
  const canY = 127;
  hRect(ctx, canX, canY, 16, 15, '#D47E40', '#5A2C0F');
  hpx(ctx, canX + 2, canY + 2, 4, 10, '#F5B578');
  hpx(ctx, canX + 2, canY + 1, 12, 2, '#E69758');
  hpx(ctx, canX + 8, canY + 11, 6, 2, '#9A4D1E');
  // Angled spout & brass rose sprinkler head
  hpx(ctx, canX - 9, canY + 5, 9, 4, '#C67136');
  hpx(ctx, canX - 8, canY + 5, 7, 2, '#EEA368');
  hRect(ctx, canX - 13, canY + 2, 5, 5, '#EBB95E', '#5A3A0E');
  hpx(ctx, canX - 12, canY + 3, 2, 2, '#FFF2B2');
  // Curved loop handle
  hpx(ctx, canX + 16, canY + 2, 4, 9, '#9F5422');
  hpx(ctx, canX + 17, canY + 3, 2, 6, '#E08F52');

  // Cedar stave bucket & brass hand sprayer on southwest rim
  hRect(ctx, 216, 123, 12, 13, '#8F5830', '#3D220E');
  hpx(ctx, 218, 124, 4, 10, '#B87846');
  hpx(ctx, 216, 127, 12, 2, '#535D68');
  hpx(ctx, 216, 132, 12, 2, '#535D68');
  hpx(ctx, 219, 121, 6, 3, '#72C6E8'); // water level inside bucket
}

function drawGreenhouseBenchStructure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  variant: 'tall' | 'wide'
) {
  drawFloorDropShadow(ctx, x + 2, y + h - 4, w - 4, 8);

  // Sturdy mortised wooden corner legs & slatted lower rack
  hRect(ctx, x + 4, y + h - 16, 10, 16, '#5D361C', '#2B1609');
  hpx(ctx, x + 6, y + h - 14, 3, 12, '#7D4B28');
  hRect(ctx, x + w - 14, y + h - 16, 10, 16, '#5D361C', '#2B1609');
  hpx(ctx, x + w - 12, y + h - 14, 3, 12, '#7D4B28');

  // Lower slatted storage shelf + stacked spare terracotta pots under front apron
  hRect(ctx, x + 12, y + h - 11, w - 24, 6, '#754626', '#3A1F0D');
  hpx(ctx, x + 14, y + h - 10, w - 28, 2, '#945B35');
  hRect(ctx, x + 18, y + h - 14, 10, 8, '#BA6339', '#4A210D');
  hpx(ctx, x + 17, y + h - 15, 12, 3, '#D2774B');
  if (variant === 'tall') {
    hRect(ctx, x + w - 34, y + h - 14, 14, 8, '#876B4E', '#3F2D1D'); // tucked compost sack
    hpx(ctx, x + w - 30, y + h - 13, 6, 2, '#A88A69');
  }

  // Main wooden potting tabletop with beveled apron & plank grain
  const topH = h - 12;
  hRect(ctx, x, y, w, topH, '#9A6037', '#3E200C');
  // Beveled top rim & front apron trim
  hpx(ctx, x + 2, y + 2, w - 4, 4, '#CC8E5C');
  hpx(ctx, x + 4, y + 3, w - 8, 2, '#E0A674');
  hpx(ctx, x + 2, y + topH - 7, w - 4, 5, '#6D4021');
  // Corner mortise peg dowels
  hpx(ctx, x + 4, y + 4, 2, 2, '#4A2611');
  hpx(ctx, x + w - 6, y + 4, 2, 2, '#4A2611');
  hpx(ctx, x + 4, y + topH - 6, 2, 2, '#4A2611');
  hpx(ctx, x + w - 6, y + topH - 6, 2, 2, '#4A2611');

  // Plank seams & wood-grain knots
  for (let py = y + 14; py < y + topH - 10; py += 12) {
    hpx(ctx, x + 3, py, w - 6, 2, '#784624');
    hpx(ctx, x + 5, py + 2, w - 10, 1, '#B67747');
  }

  if (variant === 'tall') {
    // Top-left tied burlap soil bag & spilled dark loam granules
    hRect(ctx, x + 8, y + 9, 18, 12, '#8F6C4A', '#422D1C');
    hpx(ctx, x + 10, y + 11, 14, 3, '#AE8964');
    hpx(ctx, x + 14, y + 10, 6, 2, '#D9C096'); // twine tie
    hpx(ctx, x + 27, y + 18, 3, 2, '#47301F');
    hpx(ctx, x + 24, y + 22, 4, 2, '#47301F');

    // Top-right spare clay starter pot & paper seed packet
    hRect(ctx, x + w - 22, y + 8, 13, 11, '#C96E42', '#522410');
    hpx(ctx, x + w - 23, y + 7, 15, 3, '#E0885B');
    hpx(ctx, x + w - 19, y + 8, 7, 2, '#4B301E');
    hRect(ctx, x + w - 20, y + 23, 11, 8, '#F6E8CC', '#6E5538');
    hpx(ctx, x + w - 17, y + 25, 5, 3, '#E85A71');

    // Mid-waist potting trowel & stray botanical leaves between the two main pots
    hpx(ctx, x + 10, y + 54, 10, 4, '#9BAAB8');
    hpx(ctx, x + 20, y + 55, 6, 3, '#A66335');
    hpx(ctx, x + w - 18, y + 58, 5, 3, '#4B8E44');
    hpx(ctx, x + w - 14, y + 60, 4, 2, '#74C466');
  } else {
    // Center wide bench: hand fork, seed packet & neat soil specks centered between pots
    hpx(ctx, x + 48, y + 11, 12, 3, '#A3B2C0');
    hpx(ctx, x + 46, y + 10, 4, 5, '#C4D2DE');
    hpx(ctx, x + 60, y + 11, 5, 3, '#A66335');
    hRect(ctx, x + 49, y + 29, 10, 9, '#F6E8CC', '#6E5538');
    hpx(ctx, x + 52, y + 31, 4, 3, '#62B86A');
    hpx(ctx, x + 46, y + 40, 3, 2, '#4B301E');
  }
}

function drawCamelliaRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outlineCol: string,
  outerCol: string,
  midCol: string,
  hiCol: string,
  stamenCol: string,
  liftPx = 0
) {
  const y = cy + liftPx;
  hBlob(ctx, cx, y, 6, 5, outlineCol);
  hBlob(ctx, cx, y, 5, 4, outerCol);
  hpx(ctx, cx - 3, y - 3, 6, 5, midCol);
  hpx(ctx, cx - 2, y - 4, 4, 2, hiCol);
  hpx(ctx, cx - 4, y - 1, 2, 2, hiCol);
  hpx(ctx, cx + 2, y - 1, 2, 2, midCol);
  hpx(ctx, cx - 1, y - 1, 3, 2, stamenCol);
}

function drawGreenhousePotModel(
  ctx: CanvasRenderingContext2D,
  id: GreenhousePotId,
  cx: number,
  cy: number,
  petalColor: string,
  centerColor: string,
  wateredDay: number | null,
  harvestedDay: number | null,
  dayCount: number,
  highlighted: boolean,
  timeSec: number
) {
  const watered = wateredDay === dayCount;
  const harvested = harvestedDay === dayCount;
  const phase = cx * 0.07 + cy * 0.03;
  const swayMain = Math.round(Math.sin(timeSec * 1.9 + phase) * 1.6);
  const swayTop = Math.round(Math.sin(timeSec * 2.4 + phase + 0.7) * 2.1);
  const bloomLift = Math.round(Math.sin(timeSec * 3.0 + phase) * 0.65);

  const potOutline = highlighted ? '#FFE169' : '#4C200D';

  drawSoftPixelShadow(ctx, cx, cy + 24, 22, 5);

  // Turned terracotta saucer dish underneath
  hRect(ctx, cx - 21, cy + 17, 42, 7, '#9E4D28', potOutline);
  hpx(ctx, cx - 19, cy + 18, 38, 2, '#BF673D');
  if (watered) {
    hpx(ctx, cx - 17, cy + 18, 34, 1, '#68B4CE');
  }

  // Tapered turned clay pot body with horizontal lathe ribs & moss patina
  hRect(ctx, cx - 17, cy, 34, 19, '#C96E42', potOutline);
  hpx(ctx, cx - 14, cy + 3, 6, 14, '#E2895B'); // left warm clay highlight
  hpx(ctx, cx - 12, cy + 4, 2, 12, '#F0A47A');
  hpx(ctx, cx + 9, cy + 3, 6, 14, '#9B4B27'); // right shaded clay curve
  hpx(ctx, cx - 16, cy + 1, 32, 3, '#7E391B'); // shadow tucked under collar rim
  hpx(ctx, cx - 16, cy + 9, 32, 1, '#AD5831'); // decorative clay turning ring
  // Subtle damp moss patina patches along lower pot body
  hpx(ctx, cx - 14, cy + 14, 6, 3, '#4B7D3E');
  hpx(ctx, cx + 8, cy + 15, 5, 3, '#589448');

  // Thick rolled pot collar rim
  hRect(ctx, cx - 21, cy - 6, 42, 8, '#DC7E4F', potOutline);
  hpx(ctx, cx - 19, cy - 5, 38, 2, '#F29F70');
  hpx(ctx, cx + 10, cy - 4, 9, 5, '#B25830');

  // Botanical soil bed: moist espresso loam vs dry cracked tan earth
  hpx(ctx, cx - 16, cy - 4, 32, 4, watered ? '#331C11' : '#8E6A4E');
  if (watered) {
    hpx(ctx, cx - 12, cy - 3, 24, 2, '#4E2E1D');
    if (Math.sin(timeSec * 3.5 + phase) > 0.1) {
      hpx(ctx, cx - 9, cy - 3, 4, 1, '#92E6FF');
      hpx(ctx, cx + 5, cy - 2, 3, 1, '#B8F3FF');
    }
  } else {
    hpx(ctx, cx - 11, cy - 3, 7, 1, '#614531');
    hpx(ctx, cx + 3, cy - 2, 8, 1, '#614531');
  }

  // Carved wooden botanical plant name stake
  hpx(ctx, cx + 14, cy - 12, 3, 10, '#A87D4D');
  hRect(ctx, cx + 11, cy - 16, 10, 6, '#F7EAD0', '#6E4C2C');
  hpx(ctx, cx + 13, cy - 14, 3, 2, petalColor);
  hpx(ctx, cx + 17, cy - 14, 2, 2, '#4F6E48');

  // Plant canopy & species-specific morphology
  const droopY = !watered && !harvested ? 1 : 0;

  if (id === 'herb_mint') {
    // Trailing & lush spearmint sprigs spilling gently past pot rim
    hpx(ctx, cx - 15 + swayMain, cy - 8, 6, 4, '#2E6E3B');
    hpx(ctx, cx - 14 + swayMain, cy - 9, 4, 3, '#58C46A');
    hpx(ctx, cx + 10 + swayMain, cy - 8, 6, 4, '#2E6E3B');
    hpx(ctx, cx + 11 + swayMain, cy - 9, 4, 3, '#58C46A');

    // Ridged herbaceous square stems
    hpx(ctx, cx - 6 + swayMain, cy - 18, 2, 16, '#3D8846');
    hpx(ctx, cx - 1 + swayMain, cy - 22, 2, 20, '#4CA855');
    hpx(ctx, cx + 5 + swayMain, cy - 19, 2, 17, '#3D8846');

    // Tiered bright serrated mint leaf whorls
    hBlob(ctx, cx + swayMain, cy - 15 + droopY, 16, 8, '#265E33');
    hBlob(ctx, cx - 4 + swayMain, cy - 19 + droopY, 13, 7, '#3F964D');
    hBlob(ctx, cx + 5 + swayTop, cy - 22 + droopY, 11, 6, '#5EC96B');
    hBlob(ctx, cx - 2 + swayTop, cy - 26 + droopY, 8, 4, '#88EC8E');
    // Distinct opposite mint leaf tips
    hpx(ctx, cx - 14 + swayTop, cy - 22 + droopY, 5, 3, '#5EC96B');
    hpx(ctx, cx + 10 + swayTop, cy - 21 + droopY, 5, 3, '#5EC96B');

    if (!harvested) {
      for (const [dx, dy, h] of [
        [-10, -34, 9],
        [-2, -39, 12],
        [6, -35, 10],
      ] as const) {
        hpx(ctx, cx + dx + swayTop, cy + dy + bloomLift, 2, h, '#7AE08E');
        hpx(ctx, cx + dx - 1 + swayTop, cy + dy - 2 + bloomLift, 4, 4, petalColor);
        hpx(ctx, cx + dx + swayTop, cy + dy - 1 + bloomLift, 2, 2, centerColor);
      }
    } else {
      hpx(ctx, cx - 2 + swayTop, cy - 29, 4, 3, '#A2F5A8');
    }
  } else if (id === 'herb_rosemary') {
    // Woody lower rosemary stems + silvery-sage spiky needle plumes
    hpx(ctx, cx - 5 + swayMain, cy - 14, 3, 12, '#6A4B31');
    hpx(ctx, cx + 2 + swayMain, cy - 15, 3, 13, '#5A3E27');
    hBlob(ctx, cx + swayMain, cy - 16 + droopY, 14, 8, '#2B5946');

    for (const [dx, topY, lean] of [
      [-11, -32, -2],
      [-5, -39, -1],
      [1, -41, 0],
      [7, -36, 1],
      [11, -29, 2],
    ] as const) {
      const sx = cx + dx + swayTop;
      const sy = cy + topY + droopY;
      const h = -topY - 11;
      hpx(ctx, sx, sy, 2, h, '#3E7A5F');
      // Feathery silvery-sage rosemary needle tufts alternating left/right
      for (let ny = 2; ny < h - 2; ny += 4) {
        hpx(ctx, sx - 3 + lean, sy + ny, 3, 2, '#5DA384');
        hpx(ctx, sx + 2 + lean, sy + ny + 1, 3, 2, '#86C7A8');
      }
      if (!harvested) {
        hpx(ctx, sx - 1, sy - 2 + bloomLift, 4, 4, petalColor);
        hpx(ctx, sx, sy - 1 + bloomLift, 2, 2, centerColor);
      }
    }
    if (harvested) {
      hpx(ctx, cx - 1 + swayTop, cy - 30, 3, 4, '#92D4B4');
    }
  } else {
    // Camellia bonsai/shrub morphology (Spring, Summer, Autumn, Winter)
    hpx(ctx, cx - 2, cy - 15, 4, 13, '#4E2C18');
    hpx(ctx, cx - 1, cy - 14, 2, 11, '#754629');
    hpx(ctx, cx - 7 + swayMain, cy - 19, 6, 3, '#4E2C18');
    hpx(ctx, cx + 2 + swayMain, cy - 21, 6, 3, '#4E2C18');

    const leafDark = id === 'camellia_winter' ? '#1E4C42' : '#1E522A';
    const leafMid = id === 'camellia_winter' ? '#2F7566' : id === 'camellia_autumn' ? '#3E8242' : '#327B3F';
    const leafHi = id === 'camellia_winter' ? '#58A896' : '#5BB45E';

    // Rich layered glossy camellia foliage clusters
    hBlob(ctx, cx + swayMain, cy - 18 + droopY, 18, 10, leafDark);
    hBlob(ctx, cx - 5 + swayMain, cy - 22 + droopY, 13, 8, leafMid);
    hBlob(ctx, cx + 6 + swayTop, cy - 21 + droopY, 12, 7, leafMid);
    hBlob(ctx, cx - 1 + swayTop, cy - 27 + droopY, 10, 6, leafHi);
    // Crisp individual waxy leaf highlights
    hpx(ctx, cx - 14 + swayMain, cy - 18 + droopY, 4, 2, leafHi);
    hpx(ctx, cx + 11 + swayTop, cy - 19 + droopY, 4, 2, leafHi);
    hpx(ctx, cx - 3 + swayTop, cy - 31 + droopY, 5, 2, '#86D884');

    if (!harvested) {
      const palette =
        id === 'camellia_spring'
          ? { out: '#781832', outer: '#D12F58', mid: '#F45880', hi: '#FFA8BF' }
          : id === 'camellia_summer'
          ? { out: '#5C7368', outer: '#D9E0D6', mid: '#F7F5EE', hi: '#FFFFFF' }
          : id === 'camellia_autumn'
          ? { out: '#7A2E20', outer: '#D85F47', mid: '#F5936E', hi: '#FFC894' }
          : { out: '#46678A', outer: '#B4D6F2', mid: '#EFF8FF', hi: '#FFFFFF' };

      const blooms = [
        { dx: -11, dy: -24, s: 0 },
        { dx: 3, dy: -30, s: 1 },
        { dx: -4, dy: -17, s: 1 },
        { dx: 10, dy: -20, s: 0 },
      ];
      for (const b of blooms) {
        const bx = cx + b.dx + (b.s ? swayTop : swayMain);
        const by = cy + b.dy + droopY;
        drawCamelliaRosette(
          ctx,
          bx,
          by,
          palette.out,
          palette.outer,
          palette.mid,
          palette.hi,
          centerColor,
          b.s ? bloomLift : 0
        );
      }
    } else {
      // Newly pruned leafy crown with tiny emerging next-day buds
      for (const [bx, by] of [
        [-8, -24],
        [4, -28],
        [7, -20],
      ] as const) {
        hpx(ctx, cx + bx + swayTop, cy + by, 4, 4, '#2E6234');
        hpx(ctx, cx + bx + 1 + swayTop, cy + by + 1, 2, 2, petalColor);
      }
    }
  }

  // Animated shimmering dewdrops & moist sparkle when watered
  if (watered) {
    const sparkleY = Math.round(Math.sin(timeSec * 4.2 + phase) * 2);
    if (!harvested) {
      hpx(ctx, cx + 15, cy - 38 + sparkleY, 5, 7, '#24607C');
      hpx(ctx, cx + 16, cy - 37 + sparkleY, 3, 5, '#7FE3FF');
      hpx(ctx, cx + 17, cy - 39 + sparkleY, 1, 2, '#FFFFFF');
    }
    if (Math.sin(timeSec * 3.2 + phase) > 0.15) {
      hpx(ctx, cx - 12 + swayTop, cy - 28 + sparkleY, 2, 2, '#D8FBFF');
    }
    if (Math.cos(timeSec * 3.7 + phase) > 0.15) {
      hpx(ctx, cx + 8 + swayMain, cy - 16 - sparkleY, 2, 2, '#FFFFFF');
    }
  }
}

function drawGreenhouseButterfliesAndMotes(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);

  // Floating sunlit dust & golden pollen motes inside skylight sunbeams
  if (env.weather !== 'rainy' && light.nightFactor < 0.55) {
    for (let m = 0; m < 12; m++) {
      const mx =
        58 +
        ((m * 39) % 392) +
        Math.round(Math.sin(timeSec * 0.9 + m * 1.4) * 10);
      const my =
        96 +
        ((m * 47 + Math.floor(timeSec * 7)) % 190);
      const alpha = 0.35 + 0.35 * Math.sin(timeSec * 2.2 + m * 1.9);
      if (alpha > 0.25) {
        hpx(
          ctx,
          mx,
          my,
          2,
          2,
          rgbaStr([255, 244, 178], Math.min(0.8, alpha))
        );
      }
    }
  }

  // Conservatory butterflies fluttering in gentle figure-8 paths over flower benches
  if (env.weather !== 'rainy') {
    const isNight = light.nightFactor >= 0.45;
    const butterflies = [
      { cx: 118, cy: 146, rx: 32, ry: 18, speed: 1.05, col: isNight ? '#E8FF96' : '#FFF088', wingEdge: '#B88424' },
      { cx: 256, cy: 196, rx: 46, ry: 20, speed: 0.85, col: isNight ? '#FFE0F0' : '#FF9EC4', wingEdge: '#A83E6A' },
      { cx: 394, cy: 158, rx: 30, ry: 20, speed: 1.15, col: isNight ? '#BEEFFF' : '#8CE8FF', wingEdge: '#32789A' },
    ];
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      const t = timeSec * b.speed + i * 2.1;
      const bx = Math.round(b.cx + Math.sin(t) * b.rx);
      const by = Math.round(b.cy + Math.sin(t * 2) * b.ry);
      const wingOpen = Math.floor(timeSec * 10 + i * 3) % 2 === 0;
      if (wingOpen) {
        hpx(ctx, bx - 3, by - 1, 3, 3, b.wingEdge);
        hpx(ctx, bx - 2, by - 1, 2, 2, b.col);
        hpx(ctx, bx + 1, by - 1, 3, 3, b.wingEdge);
        hpx(ctx, bx + 1, by - 1, 2, 2, b.col);
      } else {
        hpx(ctx, bx - 1, by - 2, 2, 3, b.col);
      }
      hpx(ctx, bx, by - 1, 1, 3, '#2D201A');
    }
  }
}

export function renderFlowerGreenhouseScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  dayCount: number,
  potStates: Record<GreenhousePotId, GreenhousePotVisualState>,
  highlightedSpot: FlowerGreenhouseInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  drawGreenhouseBackdropLayer(ctx, env, time);

  const props: DepthSortableProp[] = [
    {
      y: 74,
      draw: () =>
        drawGreenhouseStoneFountain(
          ctx,
          time,
          highlightedSpot === 'watering_station'
        ),
    },
    {
      y: 122,
      draw: () => {
        drawGreenhouseBenchStructure(ctx, 58, 122, 108, 122, 'tall');
        drawGreenhousePotModel(
          ctx,
          'camellia_spring',
          112,
          154,
          '#E84A6F',
          '#FFD966',
          potStates.camellia_spring.wateredDay,
          potStates.camellia_spring.harvestedDay,
          dayCount,
          highlightedSpot === 'camellia_spring',
          time
        );
        drawGreenhousePotModel(
          ctx,
          'camellia_summer',
          112,
          212,
          '#F7F5EE',
          '#F2C94C',
          potStates.camellia_summer.wateredDay,
          potStates.camellia_summer.harvestedDay,
          dayCount,
          highlightedSpot === 'camellia_summer',
          time
        );
      },
    },
    {
      y: 122,
      draw: () => {
        drawGreenhouseBenchStructure(ctx, 346, 122, 108, 122, 'tall');
        drawGreenhousePotModel(
          ctx,
          'herb_mint',
          400,
          154,
          '#98FAD0',
          '#FFFFFF',
          potStates.herb_mint.wateredDay,
          potStates.herb_mint.harvestedDay,
          dayCount,
          highlightedSpot === 'herb_mint',
          time
        );
        drawGreenhousePotModel(
          ctx,
          'herb_rosemary',
          400,
          212,
          '#A8AAFF',
          '#E6F4FF',
          potStates.herb_rosemary.wateredDay,
          potStates.herb_rosemary.harvestedDay,
          dayCount,
          highlightedSpot === 'herb_rosemary',
          time
        );
      },
    },
    {
      y: 131,
      draw: () => {
        drawGreenhouseBenchStructure(ctx, 202, 202, 108, 60, 'wide');
        drawGreenhousePotModel(
          ctx,
          'camellia_autumn',
          230,
          226,
          '#F28AA4',
          '#FFE066',
          potStates.camellia_autumn.wateredDay,
          potStates.camellia_autumn.harvestedDay,
          dayCount,
          highlightedSpot === 'camellia_autumn',
          time
        );
        drawGreenhousePotModel(
          ctx,
          'camellia_winter',
          282,
          226,
          '#FFFFFF',
          '#9EE4FF',
          potStates.camellia_winter.wateredDay,
          potStates.camellia_winter.harvestedDay,
          dayCount,
          highlightedSpot === 'camellia_winter',
          time
        );
      },
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'flower_greenhouse', suanniao);
  drawIndoorSouthThreshold(
    ctx,
    env,
    time,
    highlightedSpot === 'exit_street_east',
    'moss',
    'iron_glass'
  );
  drawGreenhouseButterfliesAndMotes(ctx, env, time);
  renderExpansionParticles(ctx, particles);

  drawIndoorAmbientLighting(
    ctx,
    env,
    time,
    [
      { x: 144, y: 34, radius: 46, r: 255, g: 224, b: 140, baseAlpha: 0.04, eveningBoost: 0.32 },
      { x: 368, y: 34, radius: 46, r: 255, g: 224, b: 140, baseAlpha: 0.04, eveningBoost: 0.32 },
      { x: 108, y: 148, radius: 78, r: 255, g: 224, b: 140, baseAlpha: 0.04, eveningBoost: 0.25 },
      { x: 404, y: 148, radius: 78, r: 255, g: 224, b: 140, baseAlpha: 0.04, eveningBoost: 0.25 },
      { x: 256, y: 200, radius: 92, r: 255, g: 230, b: 156, baseAlpha: 0.03, eveningBoost: 0.22 },
    ],
    0.02
  );

  if (highlightedSpot) {
    const anchors: Record<FlowerGreenhouseInteractId, [number, number]> = {
      exit_street_east: [128, 166],
      watering_station: [128, 50],
      camellia_spring: [56, 58],
      camellia_summer: [56, 87],
      camellia_autumn: [115, 93],
      camellia_winter: [141, 93],
      herb_mint: [200, 58],
      herb_rosemary: [200, 87],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = FLOWER_GREENHOUSE_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ============================================================================
// 2. Town Bookstore (小镇书屋 — 512x384 HIRES, Stardew Timber Library Style)
// ============================================================================

function drawBookstoreBackdropLayer(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const skyTop = rgbStr(
    mixPhaseRgb(light.weights, [160, 210, 238], [134, 202, 242], [220, 138, 122], [18, 30, 62])
  );
  const skyBot = rgbStr(
    mixPhaseRgb(light.weights, [244, 224, 186], [202, 236, 250], [250, 186, 124], [34, 52, 88])
  );
  const roofEave = rgbStr(
    mixPhaseRgb(light.weights, [92, 126, 86], [84, 142, 82], [104, 88, 72], [24, 42, 46])
  );

  // 1. Dynamic sky, clouds/stars & garden foliage visible behind center arched library window (x:236..276, y:12..56)
  ctx.fillStyle = getCachedLinearGradient(
    ctx,
    `bs_win_${skyTop}_${skyBot}`,
    0,
    12,
    0,
    56,
    [
      [0, skyTop],
      [1, skyBot],
    ]
  );
  ctx.fillRect(236, 12, 40, 44);

  if (light.nightFactor < 0.35 && env.weather !== 'rainy') {
    const cShift = Math.round((timeSec * 3) % 36);
    hBlob(ctx, 242 + (cShift % 28), 24, 9, 4, 'rgba(255, 252, 244, 0.80)');
  } else if (light.nightFactor >= 0.35) {
    if (Math.sin(timeSec * 2.5) > -0.3) hpx(ctx, 245, 20, 2, 2, '#FFF7CC');
    if (Math.cos(timeSec * 2.1) > -0.3) hpx(ctx, 265, 24, 2, 2, '#D8E8FF');
  }
  // Distant greenery peeking above window sill
  hBlob(ctx, 248, 51, 14, 7, roofEave);
  hBlob(ctx, 266, 52, 12, 6, roofEave);
  if (env.weather === 'rainy') {
    for (let r = 0; r < 5; r++) {
      const rx = 240 + ((r * 8 + Math.floor(timeSec * 24)) % 32);
      const ry = 16 + ((r * 11 + Math.floor(timeSec * 52)) % 34);
      hpx(ctx, rx, ry, 1, 5, 'rgba(214, 242, 255, 0.72)');
    }
  }

  // 2. Cached static hardwood planks, Persian rug, tall mahogany cases, rolling ladder & side sconces
  drawCachedLayer(
    ctx,
    'town_bookstore_static',
    HI_W,
    HI_H,
    'v3',
    (offCtx) => {
      // Cut-away outer timber library shell (keep x:238..274, y:14..52 transparent for outdoor sky!)
      hpx(offCtx, 0, 0, 38, HI_H, '#2B1910');
      hpx(offCtx, 474, 0, 38, HI_H, '#2B1910');
      hpx(offCtx, 0, 0, HI_W, 12, '#2B1910');
      hpx(offCtx, 38, 12, 198, 66, '#2B1910');
      hpx(offCtx, 276, 12, 198, 66, '#2B1910');
      hpx(offCtx, 38, 52, 436, 26, '#2B1910');
      hpx(offCtx, 0, 350, 228, 34, '#361E11');
      hpx(offCtx, 284, 350, 228, 34, '#361E11');

      // 2a. Hand-scraped honey-walnut & oak hardwood floorboards (x: 38..474, y: 78..350)
      const plankColors = ['#A46B3F', '#966037', '#AF7547', '#9C653A'];
      for (let row = 0; row * 16 + 78 < 350; row++) {
        const fy = 78 + row * 16;
        const h = Math.min(16, 350 - fy);
        hpx(offCtx, 38, fy, 436, h, plankColors[row % plankColors.length]);
        hpx(offCtx, 38, fy, 436, 2, '#62381A');
        if (h > 4) {
          hpx(offCtx, 38, fy + 2, 436, 1, '#C48857');
        }
        // Subtle woodgrain ripples along planks
        if (h > 10) {
          for (let gx = 48 + (row % 3) * 26; gx < 458; gx += 76) {
            hpx(offCtx, gx, fy + 7, 18, 1, '#84502A');
            hpx(offCtx, gx + 28, fy + 11, 14, 1, '#B87E4E');
          }
        }
        const stagger = (row * 42) % 84;
        for (let bx = 38 + stagger; bx < 468; bx += 84) {
          hpx(offCtx, bx, fy + 2, 2, Math.max(0, h - 2), '#683D1D');
          if (h > 9) {
            hpx(offCtx, bx - 4, fy + 4, 2, 2, '#4A2912'); // brass/iron floorboard peg
            hpx(offCtx, bx + 4, fy + 10, 2, 2, '#4A2912');
          }
        }
      }

      // Baseboard shadows along north, west, east walls
      hpx(offCtx, 38, 78, 436, 6, 'rgba(18, 10, 6, 0.30)');
      hpx(offCtx, 38, 78, 8, 272, 'rgba(18, 10, 6, 0.24)');
      hpx(offCtx, 466, 78, 8, 272, 'rgba(18, 10, 6, 0.24)');

      // 2b. Ornate Woven Crimson & Emerald Persian Reading Rug (x: 132..380, y: 166..316)
      hpx(offCtx, 134, 168, 244, 150, 'rgba(20, 10, 6, 0.24)');
      hRect(offCtx, 132, 166, 248, 150, '#7E2220', '#42100E');
      hpx(offCtx, 138, 172, 236, 138, '#A9352F');
      // Geometric gold & navy border stitch trim
      for (let rx = 140; rx < 370; rx += 8) {
        hpx(offCtx, rx, 174, 4, 3, '#DFAA4E');
        hpx(offCtx, rx, 305, 4, 3, '#DFAA4E');
      }
      for (let ry = 176; ry < 306; ry += 8) {
        hpx(offCtx, 140, ry, 3, 4, '#DFAA4E');
        hpx(offCtx, 369, ry, 3, 4, '#DFAA4E');
      }
      // Cream parchment frame band with ruby diamond pattern
      hpx(offCtx, 148, 182, 216, 118, '#EBD3A2');
      for (let rx = 152; rx < 360; rx += 12) {
        hpx(offCtx, rx, 184, 4, 3, '#8F2925');
        hpx(offCtx, rx, 295, 4, 3, '#8F2925');
      }
      // Deep emerald-slate central woven field
      hRect(offCtx, 156, 190, 200, 102, '#35574F', '#213B35');
      for (let wy = 194; wy < 290; wy += 4) {
        hpx(offCtx, 160, wy, 192, 1, '#3E655B');
      }
      // Corner floral rug medallions
      for (const [cx, cy] of [
        [168, 202],
        [344, 202],
        [168, 280],
        [344, 280],
      ] as const) {
        hpx(offCtx, cx - 6, cy - 6, 12, 12, '#DFAA4E');
        hpx(offCtx, cx - 3, cy - 3, 6, 6, '#A6332D');
        hpx(offCtx, cx - 1, cy - 1, 2, 2, '#F7E7C4');
      }
      // Grand central multi-ringed Persian diamond medallion
      for (let d = 0; d < 28; d++) {
        hpx(offCtx, 256 - d * 2, 213 + d, d * 4, 1, '#DFAA4E');
        hpx(offCtx, 256 - d * 2, 269 - d, d * 4, 1, '#DFAA4E');
      }
      for (let d = 0; d < 20; d++) {
        hpx(offCtx, 256 - d * 2, 221 + d, d * 4, 1, '#9E2E2A');
        hpx(offCtx, 256 - d * 2, 261 - d, d * 4, 1, '#9E2E2A');
      }
      for (let d = 0; d < 10; d++) {
        hpx(offCtx, 256 - d * 2, 231 + d, d * 4, 1, '#F2DFB6');
        hpx(offCtx, 256 - d * 2, 251 - d, d * 4, 1, '#F2DFB6');
      }
      hpx(offCtx, 250, 238, 12, 6, '#3B6A60');
      hpx(offCtx, 254, 240, 4, 2, '#FFE082');

      // Hand-knotted ivory rug fringe tassels along left and right edges
      for (let fy = 170; fy < 314; fy += 4) {
        const len = (fy / 4) % 2 === 0 ? 5 : 4;
        hpx(offCtx, 132 - len, fy, len, 2, '#F4E7C8');
        hpx(offCtx, 380, fy, len, 2, '#F4E7C8');
      }

      // 2c. North Wall Mahogany Bookcases (x: 38..232 and 280..474) + Center Reading Window Bay
      hpx(offCtx, 32, 4, 448, 8, '#7A4525'); // ornate crown molding
      hpx(offCtx, 32, 6, 448, 2, '#A8643B');
      hpx(offCtx, 32, 52, 448, 26, '#4B2A16'); // lower wainscoting under window

      const bookPalette = ['#C84440', '#3E72B8', '#4E9454', '#DFAA46', '#8B56A8', '#D17A42', '#4E9AA8', '#E2C9A2'];
      const shelfXs = [40, 138, 282, 380];
      for (const sx of shelfXs) {
        hRect(offCtx, sx, 10, 92, 66, '#6B4024', '#31180A');
        hpx(offCtx, sx + 3, 12, 86, 3, '#945B35');
        for (let row = 0; row < 3; row++) {
          const ry = 17 + row * 19;
          hpx(offCtx, sx + 4, ry, 84, 15, '#261308'); // dark bookcase recess behind books
          hpx(offCtx, sx + 4, ry + 15, 84, 3, '#3B1E0D');
          hpx(offCtx, sx + 4, ry + 15, 84, 1, '#A6663B');
          for (let b = 0; b < 13; b++) {
            // Reserve charming curio alcoves on middle shelf of inner cases
            if (row === 1 && sx === 138 && b >= 9) continue;
            if (row === 1 && sx === 282 && b <= 3) continue;

            const c = bookPalette[(sx + b * 3 + row * 2) % bookPalette.length];
            const bh = 11 + ((b * 5 + row) % 4);
            const bx = sx + 6 + b * 6;
            // Occasional leaning book or horizontal book stack
            if (row === 2 && sx === 40 && b >= 10) {
              hpx(offCtx, bx, ry + 11, 14, 4, '#C84440');
              hpx(offCtx, bx + 1, ry + 7, 12, 4, '#DFAA46');
              break;
            }
            hpx(offCtx, bx, ry + (15 - bh), 5, bh, c);
            hpx(offCtx, bx + 1, ry + (15 - bh), 1, bh, 'rgba(255,255,255,0.22)');
            hpx(offCtx, bx + 1, ry + (15 - bh) + 2, 3, 1, '#F5DFA0'); // gilt spine band
          }
          // Porcelain owl & ceramic tea caddy on left-center shelf
          if (row === 1 && sx === 138) {
            hRect(offCtx, 198, ry + 4, 8, 11, '#EFE6D2', '#6B5842');
            hpx(offCtx, 200, ry + 6, 1, 1, '#261810');
            hpx(offCtx, 203, ry + 6, 1, 1, '#261810');
            hpx(offCtx, 201, ry + 8, 2, 2, '#D98A36');
            hRect(offCtx, 210, ry + 6, 10, 9, '#4E9454', '#244A28');
          }
          // Miniature brass ship-in-bottle & brass magnifying glass on right-center shelf
          if (row === 1 && sx === 282) {
            hRect(offCtx, 288, ry + 7, 16, 7, '#BCE0F2', '#4C6F82');
            hpx(offCtx, 291, ry + 9, 8, 3, '#8F522B');
            hpx(offCtx, 294, ry + 8, 3, 2, '#FFFDF5');
            hpx(offCtx, 304, ry + 9, 3, 3, '#6B4024');
          }
        }
      }

      // 2d. Center Window Surround, Cedar Window Sill, Framed Maritime/Botanical Prints & Mantle Clock
      // Window timber casing & lower oak sill (window pane open x:238..274, y:14..52)
      hpx(offCtx, 234, 10, 44, 4, '#5E361C');
      hpx(offCtx, 234, 14, 4, 38, '#5E361C');
      hpx(offCtx, 274, 14, 4, 38, '#5E361C');
      hRect(offCtx, 232, 52, 48, 6, '#9B6037', '#3B1E0D'); // sunny window ledge
      hpx(offCtx, 234, 53, 44, 2, '#CA8C59');
      // Cream linen curtains tucked along top & sides of library window
      hpx(offCtx, 237, 14, 6, 28, '#EFE2C2');
      hpx(offCtx, 238, 14, 2, 26, '#FFFDF5');
      hpx(offCtx, 269, 14, 6, 28, '#EFE2C2');
      hpx(offCtx, 272, 14, 2, 26, '#FFFDF5');
      // Brass pendulum wall clock mounted beneath window sill (x: 247..265, y: 58..77)
      hRect(offCtx, 247, 58, 18, 19, '#5E341A', '#2B1509');
      hRect(offCtx, 250, 60, 12, 8, '#F6ECCD', '#6E5032');
      hpx(offCtx, 255, 62, 2, 3, '#261810');
      hpx(offCtx, 256, 63, 3, 1, '#261810');

      // Brass sliding library ladder rail & leaning rolling ladder on left-center bookcase
      hpx(offCtx, 40, 13, 192, 2, '#E2B44E');
      hpx(offCtx, 282, 13, 192, 2, '#E2B44E');
      hpx(offCtx, 112, 13, 3, 64, '#8D522B');
      hpx(offCtx, 130, 13, 3, 64, '#8D522B');
      hpx(offCtx, 111, 74, 5, 4, '#D9A74E'); // brass ladder wheels
      hpx(offCtx, 129, 74, 5, 4, '#D9A74E');
      for (let ry = 21; ry <= 69; ry += 10) {
        hpx(offCtx, 115, ry, 15, 2, '#BE804F');
      }

      // Potted trailing ivy spilling from upper bookshelf cornices
      for (const px of [44, 452]) {
        hpx(offCtx, px, 2, 12, 8, '#C96E42');
        hBlob(offCtx, px + 6, 4, 9, 4, '#3B7834');
        hpx(offCtx, px + 2, 6, 2, 18, '#4C8E46');
        hpx(offCtx, px + 8, 6, 2, 14, '#64B254');
      }

      // Framed botanical & ship paintings tucked neatly beside window piers
      hRect(offCtx, 214, 14, 18, 18, '#F2E2BF', '#4F2B14');
      hpx(offCtx, 218, 18, 10, 10, '#548C48');
      hpx(offCtx, 221, 20, 4, 4, '#E85A71');
      hRect(offCtx, 280, 14, 18, 18, '#CFE3F2', '#4F2B14');
      hpx(offCtx, 284, 22, 10, 4, '#3C7AA8');
      hpx(offCtx, 286, 17, 6, 5, '#FFF5E0');

      // 2e. Side mahogany wall bookcases, rolled map tube & wrapped book parcels (x: 0..38, x: 474..512)
      hpx(offCtx, 10, 12, 26, 338, '#5E361E');
      hpx(offCtx, 476, 12, 26, 338, '#5E361E');
      for (let sy = 40; sy < 316; sy += 56) {
        hRect(offCtx, 14, sy, 22, 42, '#472613', '#2B150A');
        hRect(offCtx, 476, sy, 22, 42, '#472613', '#2B150A');
        hpx(offCtx, 17, sy + 11, 16, 10, '#C84440');
        hpx(offCtx, 19, sy + 13, 12, 2, '#F5DFA0');
        hpx(offCtx, 17, sy + 25, 16, 10, '#3E72B8');
        hpx(offCtx, 479, sy + 11, 16, 10, '#DFAA46');
        hpx(offCtx, 479, sy + 25, 16, 10, '#4E9454');
        hpx(offCtx, 481, sy + 27, 12, 2, '#F5DFA0');
      }
      // Corner twine-tied book parcel stacks & brass wall sconces
      for (const [px, py] of [
        [14, 324],
        [476, 324],
      ] as const) {
        hRect(offCtx, px, py, 22, 13, '#DFC8A0', '#6B4828');
        hpx(offCtx, px + 10, py, 2, 13, '#A63A32');
        hRect(offCtx, px + 3, py - 8, 16, 8, '#3E72B8', '#203E66');
      }
      for (const [sx, sy] of [
        [24, 124],
        [24, 244],
        [480, 124],
        [480, 244],
      ] as const) {
        hpx(offCtx, sx + 2, sy + 10, 4, 5, '#C9963B');
        hRect(offCtx, sx, sy, 8, 10, '#FFE485', '#785012');
        hpx(offCtx, sx + 2, sy + 2, 4, 6, '#FFFBE0');
      }
    }
  );

  // 3. Window leaded mullions, glass sheen, swinging clock pendulum, sleepy window cat & sunlit beams
  hpx(ctx, 255, 14, 2, 38, '#4F2C16');
  hpx(ctx, 238, 32, 36, 2, '#4F2C16');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(242, 16, 4, 32);
  ctx.fillRect(261, 16, 3, 32);

  // Cozy sleepy calico library cat curled up on the sunny arched window sill!
  const catBreath = Math.sin(timeSec * 2.2) > 0 ? 0 : 1;
  hBlob(ctx, 256, 48, 8, 4, '#F6EFE2'); // creamy body
  hpx(ctx, 251, 45, 4, 3, '#D47B3E'); // ginger calico patch
  hpx(ctx, 258, 46, 4, 3, '#3B302A'); // dark tortoiseshell patch
  hpx(ctx, 261, 44 + catBreath, 6, 5, '#F6EFE2'); // sleeping head
  hpx(ctx, 261, 43 + catBreath, 2, 2, '#D47B3E'); // ear
  hpx(ctx, 265, 43 + catBreath, 2, 2, '#3B302A'); // ear
  hpx(ctx, 263, 47 + catBreath, 2, 1, '#5A3A28'); // closed eye
  hpx(ctx, 247, 49 + (Math.round(Math.sin(timeSec * 1.4)) > 0 ? 0 : -1), 4, 2, '#D47B3E'); // curling tail

  // Swinging brass pendulum inside north wall clock (x: 251..261, y: 69..76)
  const pendSwing = Math.round(Math.sin(timeSec * 3.14) * 3);
  hpx(ctx, 251, 69, 10, 6, '#26140A');
  hpx(ctx, 256 + pendSwing, 70, 1, 4, '#C9963B');
  hpx(ctx, 255 + pendSwing, 73, 3, 2, '#FFE078');

  // Sunbeam shaft angled softly from center window toward reading rug
  if (light.windowBeamAlpha > 0.05 && env.weather !== 'rainy') {
    ctx.save();
    ctx.fillStyle = rgbaStr(light.windowBeamRgb, light.windowBeamAlpha * 0.34);
    ctx.beginPath();
    ctx.moveTo(238, 78);
    ctx.lineTo(274, 78);
    ctx.lineTo(298 + light.windowBeamShiftX, 232);
    ctx.lineTo(214 + light.windowBeamShiftX, 232);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawBookstoreLectern(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Exact Collider Parity: x: 6.8..9.2 (218..294), y: 3.4..4.9 (108..156)
  drawFloorDropShadow(ctx, 220, 150, 72, 10);
  const edgeCol = highlighted ? '#FFE169' : '#2E170A';

  // Carved walnut display podium plinth & recessed arched paneling
  hRect(ctx, 224, 134, 64, 22, '#693B1F', edgeCol);
  hpx(ctx, 228, 138, 56, 14, '#522C15');
  hpx(ctx, 232, 140, 48, 10, '#8A4F2B');
  hpx(ctx, 226, 136, 2, 2, '#D9A74E'); // brass corner studs
  hpx(ctx, 284, 136, 2, 2, '#D9A74E');

  // Tilted walnut lectern desk top
  hRect(ctx, 218, 108, 76, 34, '#8A522E', edgeCol);
  hpx(ctx, 220, 110, 72, 4, '#BF7E4C');
  hpx(ctx, 220, 137, 72, 3, '#5E3319');

  // Crimson & gold-fringed velvet runner draped down front
  hpx(ctx, 243, 112, 26, 36, '#8F2624');
  hpx(ctx, 245, 113, 22, 33, '#B33632');
  hpx(ctx, 243, 147, 26, 3, '#E8B84B');
  for (let fx = 244; fx < 268; fx += 4) {
    hpx(ctx, fx, 150, 2, 2, '#FFE07D');
  }

  // Thick Open Illuminated 《茶谷镇志》 (Town Chronicle) with curved page edges & ribbon bookmark
  hRect(ctx, 226, 112, 60, 28, '#C8B08A', '#4A2E16'); // lower leather cover & thick page block
  hRect(ctx, 228, 112, 56, 25, '#F6ECD0', '#6B4C2E');
  hpx(ctx, 228, 135, 56, 2, '#DEC89E'); // layered paper thickness
  hpx(ctx, 255, 113, 2, 24, '#7E5E3E'); // spine gutter
  // Miniature Tea Valley map (left page)
  hpx(ctx, 232, 117, 19, 13, '#B6D490');
  hpx(ctx, 234, 118, 6, 4, '#4B8242');
  hpx(ctx, 234, 124, 14, 3, '#4CA3C8'); // river
  hpx(ctx, 244, 119, 4, 4, '#D14B44'); // tea house roof icon
  // Calligraphy lines & crimson seal stamp (right page)
  hpx(ctx, 260, 117, 18, 2, '#5C432B');
  hpx(ctx, 260, 121, 16, 2, '#5C432B');
  hpx(ctx, 260, 125, 18, 2, '#5C432B');
  hpx(ctx, 260, 129, 11, 2, '#5C432B');
  hpx(ctx, 273, 129, 5, 5, '#B3322C'); // town crimson seal
  // Trailing silk ribbon bookmark
  const ribbonSway = Math.round(Math.sin(timeSec * 1.8) * 1);
  hpx(ctx, 255 + ribbonSway, 137, 2, 7, '#C9342E');

  // Brass Candlestick & Feather Quill Inkwell
  const flicker = Math.sin(timeSec * 7.2) > 0 ? '#FFF6B8' : '#FFC848';
  hpx(ctx, 281, 119, 8, 3, '#C9963B');
  hRect(ctx, 282, 109, 6, 11, '#F7F1E2', '#8A7B63');
  hpx(ctx, 284, 105, 2, 4, flicker);
  hpx(ctx, 284, 104, 2, 2, '#FFFFFF');
  // Faceted inkpot & goose feather quill
  hRect(ctx, 221, 121, 6, 6, '#262C3B', '#141721');
  hpx(ctx, 223, 112, 2, 10, '#FFFDF5');
  hpx(ctx, 225, 113, 2, 4, '#E2D4BA');
}

function drawBookstoreReadingTable(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  variant: 'almanac' | 'maritime',
  timeSec: number,
  highlighted: boolean
) {
  // Exact Collider Parity: left (76..172, 144..208), right (340..436, 144..208)
  drawFloorDropShadow(ctx, x + 2, y + 58, 92, 10);

  // Tucked spindle-back reading stool/chair with embroidered cushion
  const cushionBase = variant === 'almanac' ? '#3F7A4D' : '#32638A';
  const cushionHi = variant === 'almanac' ? '#62A872' : '#5890BC';
  hRect(ctx, x + 36, y + 48, 24, 16, '#6B3E21', '#2B150A');
  hpx(ctx, x + 38, y + 49, 20, 8, cushionBase);
  hpx(ctx, x + 40, y + 50, 16, 3, cushionHi);

  // Turned mahogany table legs & recessed apron drawer with brass pulls
  hRect(ctx, x + 6, y + 40, 12, 20, '#5E361E', '#2B150A');
  hpx(ctx, x + 8, y + 42, 3, 16, '#824C2B');
  hRect(ctx, x + 78, y + 40, 12, 20, '#5E361E', '#2B150A');
  hpx(ctx, x + 80, y + 42, 3, 16, '#824C2B');
  hRect(ctx, x + 18, y + 42, 60, 10, '#4E2A15', '#2B150A');
  hpx(ctx, x + 45, y + 46, 6, 2, '#E8B84B'); // brass drawer pull

  // Beveled oak reading table top with woodgrain planks & leather desk blotter
  hRect(ctx, x, y, 96, 46, '#8F5832', highlighted ? '#FFE169' : '#351B0B');
  hpx(ctx, x + 3, y + 2, 90, 4, '#C28252');
  hpx(ctx, x + 3, y + 38, 90, 4, '#63371B');
  for (let py = y + 12; py < y + 36; py += 12) {
    hpx(ctx, x + 3, py, 90, 1, '#754424');
  }
  const blotterX = variant === 'almanac' ? x + 10 : x + 34;
  hRect(
    ctx,
    blotterX,
    y + 8,
    52,
    30,
    variant === 'almanac' ? '#2B543E' : '#254361',
    '#D9A74E'
  );

  if (variant === 'almanac') {
    // Open 《地方风物图鉴》 with layered page edge, crimson camellia & 蒜鸟 sketch
    hRect(ctx, x + 13, y + 11, 44, 27, '#B89E74', '#3E2814');
    hRect(ctx, x + 14, y + 10, 42, 25, '#F6ECD0', '#4E6B3A');
    hpx(ctx, x + 34, y + 11, 2, 23, '#8A7355');
    // Left page botanical camellia illustration
    hpx(ctx, x + 18, y + 15, 12, 9, '#3D8240');
    hpx(ctx, x + 20, y + 16, 8, 6, '#E84A6F');
    hpx(ctx, x + 22, y + 18, 4, 2, '#FFE066');
    hpx(ctx, x + 18, y + 27, 12, 2, '#5E4632');
    // Right page 蒜鸟 notes + small sketch
    hpx(ctx, x + 39, y + 14, 13, 2, '#54402E');
    hpx(ctx, x + 39, y + 18, 11, 2, '#54402E');
    hpx(ctx, x + 39, y + 23, 12, 8, '#F6B8A8');
    hpx(ctx, x + 41, y + 25, 4, 3, '#6EC47A');
    // Stacked spare reference hardcover at bottom-right
    hRect(ctx, x + 62, y + 32, 24, 9, '#8E3230', '#451514');
    hpx(ctx, x + 64, y + 34, 20, 2, '#E8B84B');
    // Steaming celadon porcelain teacup with gentle animated steam wisps
    hRect(ctx, x + 65, y + 21, 10, 8, '#E6F2EC', '#4F6C62');
    hpx(ctx, x + 67, y + 22, 6, 3, '#72B86A');
    const steamShift = Math.round(Math.sin(timeSec * 2.5) * 1);
    hpx(ctx, x + 68 + steamShift, y + 17, 2, 3, 'rgba(255, 255, 255, 0.55)');
    hpx(ctx, x + 71 - steamShift, y + 14, 2, 3, 'rgba(255, 255, 255, 0.35)');
  } else {
    // Open 《海上之市航海见闻录》 sea chart with junk ship, ocean waves & compass rose
    hRect(ctx, x + 37, y + 11, 46, 27, '#998462', '#263D54');
    hRect(ctx, x + 38, y + 10, 44, 25, '#DFEFF8', '#284C6E');
    hpx(ctx, x + 59, y + 11, 2, 23, '#5E7C94');
    hpx(ctx, x + 42, y + 15, 14, 7, '#3B7AA8'); // ocean waters
    hpx(ctx, x + 44, y + 23, 10, 6, '#C98A4B'); // merchant junk hull
    hpx(ctx, x + 47, y + 17, 4, 6, '#C84440'); // crimson sail
    // Compass rose & calligraphy route lines
    hpx(ctx, x + 64, y + 17, 13, 11, '#D9A74A');
    hpx(ctx, x + 68, y + 20, 5, 5, '#9E2A28');
    hpx(ctx, x + 70, y + 22, 1, 1, '#FFF6CC');
    hpx(ctx, x + 64, y + 14, 12, 2, '#4B5B6E');

    // Rolled parchment nautical scrolls + antique brass tabletop globe!
    hRect(ctx, x + 8, y + 27, 22, 7, '#F2E0BC', '#785A34');
    hpx(ctx, x + 17, y + 27, 4, 7, '#B8342E');
    // Brass meridian tabletop globe at front-left corner
    hpx(ctx, x + 21, y + 36, 8, 3, '#8F641E');
    hBlob(ctx, x + 25, y + 26, 6, 6, '#3C88B2');
    hpx(ctx, x + 22, y + 23, 4, 4, '#70B866');
    hpx(ctx, x + 26, y + 26, 3, 4, '#70B866');
    hpx(ctx, x + 20, y + 25, 10, 2, '#D9A74E');
  }

  // Iconic Stardew Emerald-Shaded Brass Banker's Lamp (台灯)
  const lx = variant === 'almanac' ? x + 68 : x + 10;
  const ly = y + 2;
  const flicker = Math.sin(timeSec * 3.4 + x) * 0.04;
  ctx.fillStyle = `rgba(255, 224, 128, ${(0.28 + flicker).toFixed(3)})`;
  ctx.fillRect(lx - 5, ly + 8, 28, 16);
  // Turned stepped brass base & arched gooseneck arm
  hpx(ctx, lx + 3, ly + 17, 12, 3, '#8F641E');
  hpx(ctx, lx + 5, ly + 16, 8, 2, '#E8BE5E');
  hpx(ctx, lx + 7, ly + 10, 4, 7, '#C9963B');
  // Emerald glass half-cylinder shade + warm bulb glow underneath
  hRect(ctx, lx, ly + 2, 18, 9, '#2B7D4B', '#143B23');
  hpx(ctx, lx + 2, ly + 3, 14, 3, '#52BA79');
  hpx(ctx, lx + 4, ly + 4, 7, 2, '#AEF5C8');
  hpx(ctx, lx + 3, ly + 10, 12, 2, '#FFF7C2');
}

function drawBookstoreDustMotes(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  if (env.weather === 'rainy' || light.nightFactor >= 0.55) return;

  for (let m = 0; m < 10; m++) {
    const mx = 224 + ((m * 17) % 64) + Math.round(Math.sin(timeSec * 0.8 + m * 1.5) * 8);
    const my = 86 + ((m * 29 + Math.floor(timeSec * 6)) % 132);
    const alpha = 0.28 + 0.28 * Math.sin(timeSec * 2.1 + m * 1.3);
    if (alpha > 0.22) {
      hpx(ctx, mx, my, 2, 2, rgbaStr([255, 240, 174], Math.min(0.75, alpha)));
    }
  }
}

export function renderTownBookstoreScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  highlightedSpot: TownBookstoreInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  drawBookstoreBackdropLayer(ctx, env, time);

  const props: DepthSortableProp[] = [
    {
      y: 78.5,
      draw: () =>
        drawBookstoreLectern(ctx, time, highlightedSpot === 'town_chronicle'),
    },
    {
      y: 104,
      draw: () =>
        drawBookstoreReadingTable(
          ctx,
          76,
          144,
          'almanac',
          time,
          highlightedSpot === 'local_almanac'
        ),
    },
    {
      y: 104,
      draw: () =>
        drawBookstoreReadingTable(
          ctx,
          340,
          144,
          'maritime',
          time,
          highlightedSpot === 'maritime_log'
        ),
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'town_bookstore', suanniao);
  drawIndoorSouthThreshold(
    ctx,
    env,
    time,
    highlightedSpot === 'exit_street_east',
    'crimson',
    'mahogany'
  );
  drawBookstoreDustMotes(ctx, env, time);
  renderExpansionParticles(ctx, particles);

  drawIndoorAmbientLighting(
    ctx,
    env,
    time,
    [
      { x: 148, y: 156, radius: 78, r: 255, g: 214, b: 118, baseAlpha: 0.14, eveningBoost: 0.28 },
      { x: 356, y: 156, radius: 78, r: 255, g: 214, b: 118, baseAlpha: 0.14, eveningBoost: 0.28 },
      { x: 256, y: 118, radius: 70, r: 255, g: 196, b: 96, baseAlpha: 0.11, eveningBoost: 0.24 },
      { x: 28, y: 128, radius: 42, r: 255, g: 204, b: 108, baseAlpha: 0.06, eveningBoost: 0.22 },
      { x: 484, y: 128, radius: 42, r: 255, g: 204, b: 108, baseAlpha: 0.06, eveningBoost: 0.22 },
    ],
    0.04
  );

  if (highlightedSpot) {
    const anchors: Record<TownBookstoreInteractId, [number, number]> = {
      exit_street_east: [128, 166],
      town_chronicle: [128, 48],
      local_almanac: [62, 66],
      maritime_log: [194, 66],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = TOWN_BOOKSTORE_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ============================================================================
// 3. Bakery Workshop (烘焙工坊 — 512x384 HIRES, Stardew Artisan Hearth Style)
// ============================================================================

function drawBakeryBackdropLayer(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  const skyCol = rgbStr(
    mixPhaseRgb(light.weights, [156, 206, 236], [134, 202, 242], [224, 146, 118], [22, 36, 70])
  );

  // 1. Cached static aged brick walls, quarry tile floor, shelves, racks & menus
  drawCachedLayer(
    ctx,
    'bakery_workshop_static',
    HI_W,
    HI_H,
    'v3',
    (offCtx) => {
      // Cut-away outer brick/timber shell (leave west window x:50..118, y:16..48 transparent!)
      hpx(offCtx, 0, 0, 32, HI_H, '#361C10');
      hpx(offCtx, 480, 0, 32, HI_H, '#361C10');
      hpx(offCtx, 0, 0, HI_W, 8, '#2C160C');
      hpx(offCtx, 0, 350, 228, 34, '#361C10');
      hpx(offCtx, 284, 350, 228, 34, '#361C10');

      // 1a. Warm cream-and-terracotta bakery quarry tile floor (x: 32..480, y: 78..350)
      hpx(offCtx, 32, 78, 448, 272, '#8B6244');
      for (let ty = 0; ty < 12; ty++) {
        for (let tx = 0; tx < 19; tx++) {
          const px = 32 + tx * 24;
          const py = 78 + ty * 24;
          const w = Math.min(24, 480 - px);
          const h = Math.min(24, 350 - py);
          if (w <= 0 || h <= 0) continue;
          const isCream = (tx + ty) % 2 === 0;
          const base = isCream ? '#EAD7B9' : '#CA845C';
          const hi = isCream ? '#F7EAD2' : '#DE9C75';
          const sh = isCream ? '#C4AE8C' : '#9E5C3A';
          hpx(offCtx, px, py, w, h, '#7A5236');
          hpx(offCtx, px + 1, py + 1, Math.max(0, w - 2), Math.max(0, h - 2), base);
          if (w > 5 && h > 5) {
            hpx(offCtx, px + 2, py + 2, w - 5, 2, hi);
            hpx(offCtx, px + 2, py + 2, 2, h - 5, hi);
            hpx(offCtx, px + 3, py + h - 4, w - 6, 1, sh);
          }
          if ((tx * 7 + ty * 11) % 6 === 0 && w > 14 && h > 14) {
            hpx(offCtx, px + 10, py + 10, 4, 2, isCream ? '#D9C2A0' : '#B56F49');
          }
        }
      }

      // Scattered organic flour dust clouds around mixing table & hearth floor
      for (const [fx, fy, rx, ry] of [
        [96, 256, 11, 5],
        [124, 266, 14, 5],
        [156, 254, 9, 4],
        [182, 224, 7, 3],
        [218, 184, 8, 3],
      ] as const) {
        hBlob(offCtx, fx, fy, rx, ry, 'rgba(255, 250, 240, 0.55)');
        hBlob(offCtx, fx - 1, fy - 1, Math.max(3, rx - 4), Math.max(1, ry - 2), 'rgba(255, 255, 255, 0.72)');
      }

      // Embroidered hearth kilim rug in front of brick oven (x: 204..308, y: 150..180)
      hpx(offCtx, 206, 152, 102, 30, 'rgba(20, 12, 8, 0.18)');
      hRect(offCtx, 204, 150, 104, 28, '#A94D32', '#522112');
      hpx(offCtx, 210, 154, 92, 20, '#DC8652');
      hpx(offCtx, 218, 158, 76, 12, '#F4E3C6');
      hpx(offCtx, 246, 161, 20, 6, '#B84734');
      for (let fy = 152; fy < 176; fy += 4) {
        hpx(offCtx, 200, fy, 4, 2, '#F5E9CE');
        hpx(offCtx, 308, fy, 4, 2, '#F5E9CE');
      }

      // 1b. North Aged Red-Brick Masonry & Cedar Beadboard Wainscot Wall (y: 8..78)
      // Fill mortar base leaving window opening (x:50..118, y:16..48) transparent
      hpx(offCtx, 32, 8, 448, 8, '#7A3323');
      hpx(offCtx, 32, 16, 18, 34, '#7A3323');
      hpx(offCtx, 118, 16, 362, 34, '#7A3323');
      hpx(offCtx, 32, 48, 448, 30, '#7A3323');

      for (let by = 10; by < 50; by += 8) {
        const shift = ((by - 10) / 8) % 2 === 0 ? 0 : 12;
        for (let bx = 32 + shift; bx < 474; bx += 24) {
          const bw = Math.min(20, 478 - bx);
          if (bw <= 0) continue;
          // Skip bricks overlapping the window pane opening
          if (by >= 14 && by <= 46 && bx + bw > 50 && bx < 118) continue;
          const brickCol =
            (bx + by) % 7 === 0 ? '#BD624B' : (bx * 3 + by) % 5 === 0 ? '#8E3E2E' : '#AD543E';
          hpx(offCtx, bx, by, bw, 6, brickCol);
          hpx(offCtx, bx + 1, by, Math.max(1, bw - 3), 2, '#CA7058');
        }
      }

      // Oiled cedar dado chair rail & vertical beadboard wainscot (y: 50..78)
      hpx(offCtx, 32, 50, 448, 5, '#C2824E');
      hpx(offCtx, 32, 50, 448, 2, '#E0A470');
      hpx(offCtx, 32, 55, 448, 23, '#6B391D');
      for (let wx = 36; wx < 476; wx += 12) {
        hpx(offCtx, wx, 56, 8, 21, '#844B29');
        hpx(offCtx, wx + 1, 56, 2, 21, '#9E5E36');
      }
      hpx(offCtx, 32, 78, 448, 6, 'rgba(18, 10, 6, 0.30)');

      // Window frame & oak flower-window sill around opening (x: 46..122, y: 12..52)
      hpx(offCtx, 46, 12, 76, 4, '#5E3419');
      hpx(offCtx, 46, 16, 4, 32, '#5E3419');
      hpx(offCtx, 118, 16, 4, 32, '#5E3419');
      hRect(offCtx, 44, 48, 80, 6, '#9B6037', '#3B1E0D');
      hpx(offCtx, 46, 49, 76, 2, '#D1925F');

      // 1c. Wrought-Iron Copper Cookware & Utensil Pot-Rack (x: 132..192, y: 14..56)
      hpx(offCtx, 132, 17, 58, 3, '#2D303A');
      hpx(offCtx, 134, 16, 54, 1, '#686F82');
      for (const [cx, r] of [
        [142, 7],
        [162, 6],
        [179, 5],
      ] as const) {
        hpx(offCtx, cx - 1, 19, 2, 11, '#4A2812');
        hBlob(offCtx, cx, 35, r, r, '#C97136');
        hBlob(offCtx, cx - 1, 34, Math.max(2, r - 2), Math.max(2, r - 2), '#F0A464');
        hpx(offCtx, cx - 2, 32, 2, 2, '#FFE0B8');
      }

      // 1d. North-East Menu Chalkboard & Heavy Oak Baker's Pantry Shelves (x: 322..474)
      hRect(offCtx, 324, 13, 54, 35, '#2C3D32', '#6E3E1F');
      hpx(offCtx, 327, 16, 48, 29, '#35493C');
      hpx(offCtx, 333, 20, 12, 3, '#F6D365'); // chalk pastry sketch
      hpx(offCtx, 348, 21, 22, 2, '#F2E7CF');
      hpx(offCtx, 333, 28, 34, 2, '#F2E7CF');
      hpx(offCtx, 333, 35, 28, 2, '#FFE082');

      // Double oak wall shelves with carved bracket corbels (物品架)
      for (const sy of [22, 43]) {
        hRect(offCtx, 384, sy, 88, 5, '#8A522E', '#381C0D');
        hpx(offCtx, 386, sy + 1, 84, 2, '#BE7F4E');
        hRect(offCtx, 392, sy + 5, 5, 6, '#63371B', '#381C0D');
        hRect(offCtx, 458, sy + 5, 5, 6, '#63371B', '#381C0D');
      }
      // Upper shelf: gingham-lidded wildflower honey jars + pasture milk bottles
      for (const hx of [390, 404, 418]) {
        hRect(offCtx, hx, 11, 10, 11, '#F5BD38', '#784F12');
        hpx(offCtx, hx + 2, 13, 3, 6, '#FFF29C');
        hpx(offCtx, hx + 1, 9, 8, 3, '#D94B43');
        hpx(offCtx, hx + 3, 9, 2, 2, '#FFFDF5');
      }
      for (const mx of [436, 449, 461]) {
        hRect(offCtx, mx, 9, 8, 13, '#EFF6FA', '#547385');
        hpx(offCtx, mx + 2, 11, 2, 8, '#FFFFFF');
        hpx(offCtx, mx + 2, 7, 4, 3, '#C84440');
      }
      // Lower shelf: wicker bread baskets brimming with crusty boules & croissants
      for (const [bx, col, crust] of [
        [388, '#DF984B', '#F4C178'],
        [416, '#E8A854', '#FAD18A'],
        [444, '#C97538', '#EB9B58'],
      ] as const) {
        hRect(offCtx, bx, 32, 22, 11, col, '#6B3D16');
        hpx(offCtx, bx + 4, 33, 14, 4, crust);
        hpx(offCtx, bx + 7, 34, 3, 2, '#7D4118');
        hpx(offCtx, bx + 13, 34, 3, 2, '#7D4118');
      }

      // 1e. West & East Timber Baker's Racks holding Flour Sacks, Bowls & Brass Lanterns (x: 0..32, 480..512)
      for (const [sx, wy, hasSack] of [
        [5, 96, true],
        [5, 206, false],
        [481, 96, true],
        [481, 206, false],
      ] as const) {
        hRect(offCtx, sx, wy, 24, 44, '#5E351B', '#2B150A');
        hpx(offCtx, sx + 2, wy + 20, 20, 3, '#8F5630');
        hpx(offCtx, sx + 2, wy + 38, 20, 3, '#8F5630');
        if (hasSack) {
          // Plump tied cream flour sack stamped with blue wheat icon
          hRect(offCtx, sx + 4, wy + 6, 16, 14, '#F2E7CF', '#7A6242');
          hpx(offCtx, sx + 8, wy + 10, 8, 4, '#3E72B8');
          hpx(offCtx, sx + 7, wy + 4, 10, 3, '#D8C5A0');
          // Ceramic stoneware crock below
          hRect(offCtx, sx + 5, wy + 25, 14, 13, '#C96E42', '#522612');
        } else {
          // Stacked white mixing bowls & sugar jar
          hRect(offCtx, sx + 4, wy + 10, 16, 10, '#E8F2F6', '#56707D');
          hRect(offCtx, sx + 6, wy + 26, 12, 12, '#DFAA46', '#694514');
        }
      }
      // Brass bakery wall sconce lanterns at piers
      for (const [lx, ly] of [
        [22, 158],
        [482, 158],
      ] as const) {
        hRect(offCtx, lx, ly, 8, 10, '#FFE485', '#785012');
        hpx(offCtx, lx + 2, ly + 2, 4, 6, '#FFFBE0');
      }
    }
  );

  // 2. Dynamic outdoor sky behind gingham window + sunbeam falling across kneading table
  ctx.fillStyle = skyCol;
  ctx.fillRect(50, 16, 68, 32);
  if (env.weather === 'rainy') {
    for (let r = 0; r < 6; r++) {
      hpx(ctx, 56 + r * 11, 20 + ((Math.floor(timeSec * 28) + r * 7) % 20), 1, 5, '#DDF2FF');
    }
  } else if (light.nightFactor < 0.3) {
    const cloudDrift = Math.round((timeSec * 3) % 44);
    hBlob(ctx, 64 + (cloudDrift % 34), 26, 10, 4, 'rgba(255,255,255,0.75)');
  } else {
    hpx(ctx, 64, 22, 2, 2, '#FFF7CC');
    hpx(ctx, 96, 20, 2, 2, '#FFF7CC');
  }
  // Leaded window mullions & red-and-cream gingham cafe curtains
  hpx(ctx, 83, 16, 2, 32, '#5E3419');
  hpx(ctx, 50, 31, 68, 2, '#5E3419');
  hpx(ctx, 50, 16, 11, 30, '#D94B43');
  hpx(ctx, 107, 16, 11, 30, '#D94B43');
  for (let cy = 18; cy < 44; cy += 4) {
    hpx(ctx, 52, cy, 5, 2, '#F5E7CE');
    hpx(ctx, 109, cy, 5, 2, '#F5E7CE');
  }
  // Tiny window-box herbs peeking outside bottom pane
  hBlob(ctx, 74, 46, 6, 3, '#3E7A38');
  hpx(ctx, 72, 43, 3, 2, '#FF687E');
  hBlob(ctx, 94, 46, 5, 3, '#4E9446');

  if (light.windowBeamAlpha > 0.05 && env.weather !== 'rainy') {
    ctx.save();
    ctx.fillStyle = rgbaStr(light.windowBeamRgb, light.windowBeamAlpha * 0.34);
    ctx.beginPath();
    ctx.moveTo(50, 78);
    ctx.lineTo(118, 78);
    ctx.lineTo(148 + light.windowBeamShiftX, 240);
    ctx.lineTo(78 + light.windowBeamShiftX, 240);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawBakeryBrickOven(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  highlighted: boolean
) {
  // Exact Collider Parity: x: 6.2..9.8 (198..314), y: 2.5..4.7 (80..150)
  drawFloorDropShadow(ctx, 196, 142, 120, 12);
  const edgeCol = highlighted ? '#FFE169' : '#3E160D';

  // Riveted iron stovepipe chimney rising through north brick wall
  hRect(ctx, 242, 0, 28, 74, '#444854', '#1A1D24');
  hpx(ctx, 245, 0, 6, 74, '#707788');
  hpx(ctx, 263, 0, 4, 74, '#2C2F38');
  hpx(ctx, 240, 22, 32, 4, '#2A2D36'); // damper collar
  hpx(ctx, 240, 52, 32, 4, '#2A2D36');
  hpx(ctx, 272, 23, 5, 2, '#D9A74E'); // brass damper lever

  // Heavy masonry stepped red-brick dome oven body
  hRect(ctx, 198, 72, 116, 78, '#8E3826', edgeCol);
  hpx(ctx, 200, 74, 112, 4, '#BD5942');
  for (let by = 78; by < 136; by += 8) {
    const shift = (((by - 78) / 8) % 2) * 10;
    for (let bx = 202 + shift; bx < 306; bx += 20) {
      const col = (bx + by) % 7 === 0 ? '#C75E45' : '#AE4D38';
      hpx(ctx, bx, by, 16, 6, col);
      hpx(ctx, bx + 1, by, 12, 1, '#D47258');
    }
  }

  // Carved brass analog oven temperature dial with subtly wobbling needle
  hBlob(ctx, 256, 83, 8, 8, '#4F3412');
  hBlob(ctx, 256, 83, 6, 6, '#FFF5D6');
  const needleX = Math.round(Math.sin(timeSec * 4.5) * 1);
  hpx(ctx, 256, 82, 3 + needleX, 2, '#C83E37');
  hpx(ctx, 255, 83, 2, 2, '#2B1B12');

  // Arched soot-rimmed brick firebox + multi-layered roaring pixel flames & rising embers!
  hRect(ctx, 224, 93, 64, 42, '#4E2015', '#291009');
  // Keystone arch bricks framing firebox mouth
  hpx(ctx, 228, 94, 56, 3, '#CC6349');
  hpx(ctx, 252, 92, 8, 5, '#E0795E');
  // Deep dark kiln interior
  hpx(ctx, 228, 98, 56, 34, '#1B0C08');
  // Glowing radiant inner firebox heat aura
  const heatGlow = 0.24 + 0.08 * Math.sin(timeSec * 9.2);
  ctx.fillStyle = `rgba(255, 118, 36, ${heatGlow.toFixed(3)})`;
  ctx.fillRect(224, 98, 64, 38);

  // Glowing charred oak logs & pulsing red ember bed
  hpx(ctx, 232, 126, 48, 6, '#8F210A');
  hpx(ctx, 235, 124, 42, 4, '#DF4514');
  const emberPulse = Math.floor(timeSec * 6) % 2;
  hpx(ctx, 238 + emberPulse * 2, 125, 8, 3, '#FF9E3B');
  hpx(ctx, 256 - emberPulse * 2, 125, 10, 3, '#FFB84D');

  // Three staggered dancing Stardew flame tongues (outer crimson-orange -> amber -> golden -> white-hot core)
  const f1 = Math.round(Math.sin(timeSec * 11.4) * 2);
  const f2 = Math.round(Math.cos(timeSec * 13.8) * 2);
  const f3 = Math.round(Math.sin(timeSec * 9.6 + 1.4) * 2);
  // Outer flame silhouettes
  hpx(ctx, 235 + f1, 112, 12, 14, '#E84314');
  hpx(ctx, 248 + f2, 104, 16, 22, '#F04E18');
  hpx(ctx, 265 + f3, 111, 12, 15, '#E84314');
  // Mid bright amber tongues
  hpx(ctx, 237 + f1, 114, 8, 12, '#FF8826');
  hpx(ctx, 250 + f2, 107, 12, 19, '#FF942E');
  hpx(ctx, 267 + f3, 114, 8, 12, '#FF8826');
  // Golden flame hearts
  hpx(ctx, 239 + f1, 118, 4, 8, '#FFE05C');
  hpx(ctx, 252 + f2, 112, 8, 14, '#FFE566');
  hpx(ctx, 269 + f3, 118, 4, 8, '#FFE05C');
  // White-hot flickering center core
  hpx(ctx, 254 + f2, 117, 4, 8, '#FFFBE0');

  // Rising sparkling embers inside kiln cavity
  for (let s = 0; s < 4; s++) {
    const sy = 120 - ((Math.floor(timeSec * 22) + s * 7) % 20);
    const sx = 240 + s * 10 + Math.round(Math.sin(timeSec * 5 + s * 2) * 3);
    hpx(ctx, sx, sy, 2, 2, sy > 106 ? '#FFE270' : '#FF7624');
  }

  // Iron grate front bar
  hpx(ctx, 226, 131, 60, 4, '#2F333B');
  for (let ix = 232; ix <= 278; ix += 8) {
    hpx(ctx, ix, 129, 2, 4, '#4B505C');
  }

  // Carved granite hearth ledge & stacked split birch firewood underneath
  hRect(ctx, 194, 134, 124, 16, '#87837C', highlighted ? '#FFE169' : '#3A3835');
  hpx(ctx, 196, 135, 120, 3, '#C2BDB4');
  for (const lx of [208, 224, 274, 290]) {
    hBlob(ctx, lx, 144, 6, 4, '#DFC49A');
    hpx(ctx, lx - 3, 143, 6, 2, '#9E683E');
    hpx(ctx, lx - 1, 143, 2, 2, '#5C351B');
  }

  // Leaning long-handled floured baker's peel (面包铲) & red oven mitt beside oven
  hpx(ctx, 306, 90, 4, 58, '#A6693B');
  hRect(ctx, 300, 82, 16, 13, '#CFA06B', '#542D14');
  hpx(ctx, 304, 85, 8, 5, 'rgba(255,250,240,0.6)'); // flour dust on peel
  hRect(ctx, 198, 108, 9, 12, '#D94B43', '#611D18'); // hanging oven mitt
}

function drawBakeryMixingTable(
  ctx: CanvasRenderingContext2D,
  highlighted: boolean
) {
  // Exact Collider Parity: x: 2.0..5.6 (64..180), y: 5.5..7.7 (176..246)
  drawFloorDropShadow(ctx, 66, 238, 112, 12);
  const edgeCol = highlighted ? '#FFE169' : '#523014';

  // Heavy mortised oak legs & lower flour-sack storage shelf
  hRect(ctx, 68, 218, 12, 28, '#6B3E1E', '#2E170A');
  hpx(ctx, 70, 220, 3, 24, '#8F552C');
  hRect(ctx, 164, 218, 12, 28, '#6B3E1E', '#2E170A');
  hpx(ctx, 166, 220, 3, 24, '#8F552C');
  hRect(ctx, 76, 224, 92, 12, '#8A542C', '#3E210D');
  // Tied cream flour sack (面粉袋) & stoneware butter/yeast crock under shelf
  hRect(ctx, 84, 213, 26, 17, '#F2E7CF', '#7A6242');
  hpx(ctx, 92, 217, 10, 4, '#3E72B8');
  hpx(ctx, 90, 211, 14, 3, '#D8C29C');
  hRect(ctx, 118, 216, 22, 14, '#C96E42', '#522612');
  hpx(ctx, 120, 214, 18, 3, '#8F582C');

  // Thick maple butcher-block worktop with end-grain plank texture
  hRect(ctx, 64, 176, 116, 48, '#DDA86B', edgeCol);
  hpx(ctx, 67, 178, 110, 5, '#F5D099');
  hpx(ctx, 67, 217, 110, 5, '#9F6636');
  hpx(ctx, 118, 219, 8, 2, '#E8B84B'); // brass front drawer pull
  for (let gx = 84; gx < 168; gx += 22) {
    hpx(ctx, gx, 182, 1, 34, '#C78F52');
  }

  // Lush flour cloud dusted across work surface + miniature ceramic flour bowl & scoop
  hBlob(ctx, 106, 198, 28, 13, 'rgba(255, 250, 240, 0.72)');
  hBlob(ctx, 104, 196, 18, 8, 'rgba(255, 255, 255, 0.88)');
  hRect(ctx, 90, 179, 14, 9, '#E6EEF2', '#4D6673');
  hBlob(ctx, 97, 179, 5, 3, '#FFFFFF'); // mounded flour inside bowl

  // Proofing scored sourdough boule & flattened golden rolled dough sheet (面饼)
  hBlob(ctx, 88, 197, 12, 8, '#E6C999');
  hBlob(ctx, 88, 195, 10, 6, '#F7E7C4');
  hpx(ctx, 85, 193, 6, 1, '#B88C58'); // baker's score cross
  hpx(ctx, 88, 191, 1, 5, '#B88C58');

  // Rolled circular pastry dough sheet (面饼) right under rolling pin!
  hBlob(ctx, 134, 198, 15, 9, '#DFB97D');
  hBlob(ctx, 134, 197, 13, 7, '#F7E6BE');
  hpx(ctx, 126, 195, 4, 2, '#FFFDF7'); // flour dusting on sheet

  // Detailed turned beechwood Rolling Pin (擀面杖) with dark walnut handles & brass ferrules
  hpx(ctx, 121, 192, 26, 7, '#94562B');
  hpx(ctx, 122, 193, 24, 5, '#C9854B');
  hpx(ctx, 123, 193, 22, 2, '#F0BA82');
  hpx(ctx, 130, 194, 8, 2, 'rgba(255,255,255,0.65)'); // flour smudge on barrel
  hpx(ctx, 114, 194, 6, 3, '#4A2610'); // left handle
  hpx(ctx, 120, 193, 2, 5, '#E2B44E'); // left brass ring
  hpx(ctx, 148, 194, 6, 3, '#4A2610'); // right handle
  hpx(ctx, 146, 193, 2, 5, '#E2B44E'); // right brass ring

  // Speckled egg stoneware bowl, red-capped milk bottle, honey pot & open recipe book
  hRect(ctx, 71, 182, 15, 10, '#6B99AB', '#2B4652');
  hpx(ctx, 73, 183, 4, 4, '#FFFDF4');
  hpx(ctx, 78, 184, 4, 4, '#F5DEC0');
  hRect(ctx, 160, 180, 10, 13, '#F4F9FC', '#547385');
  hpx(ctx, 162, 178, 6, 3, '#C84440');
  hRect(ctx, 156, 203, 12, 11, '#F5BD38', '#784E12');
  hpx(ctx, 158, 201, 8, 3, '#D94B43');
  hRect(ctx, 72, 204, 28, 15, '#F6ECCF', '#5A3A1E');
  hpx(ctx, 85, 205, 2, 13, '#8A6B4A');
  hpx(ctx, 76, 208, 7, 2, '#5E4632');
  hpx(ctx, 90, 208, 7, 2, '#5E4632');
}

function drawBakeryPastryCounter(
  ctx: CanvasRenderingContext2D,
  bakedPastryCount: number,
  timeSec: number,
  highlighted: boolean
) {
  // Exact Collider Parity: x: 10.4..14.0 (332..448), y: 5.5..7.7 (176..246)
  drawFloorDropShadow(ctx, 334, 238, 112, 12);
  const edgeCol = highlighted ? '#FFE169' : '#3E200E';

  // Carved oak pastry counter base with paneled doors & brass knobs
  hRect(ctx, 332, 202, 116, 44, '#8E562E', edgeCol);
  hpx(ctx, 334, 204, 112, 3, '#BE804F');
  hRect(ctx, 340, 210, 44, 28, '#A66A3E', '#593216');
  hpx(ctx, 378, 222, 3, 3, '#E8B84B');
  hRect(ctx, 396, 210, 44, 28, '#A66A3E', '#593216');
  hpx(ctx, 400, 222, 3, 3, '#E8B84B');

  // Curved beveled glass pastry vitrine case sitting atop counter
  hRect(ctx, 332, 173, 116, 35, '#D2ECF7', highlighted ? '#FFE169' : '#4E6B7A');
  hpx(ctx, 334, 174, 112, 2, '#FFFFFF');
  hpx(ctx, 336, 177, 108, 4, 'rgba(255,255,255,0.68)');
  // Inner cedar pastry deck & scalloped lace paper doilies
  hpx(ctx, 335, 198, 110, 4, '#B5794A');
  for (const dx of [354, 390, 424]) {
    hBlob(ctx, dx, 196, 12, 4, '#FFFDF7');
  }

  // Fresh Milk Pudding (鲜奶布丁), Golden Egg Tart (金黄蛋挞), Honey Pancake (蜂蜜松饼)
  hRect(ctx, 348, 186, 12, 10, '#FFF5D6', '#8C6239');
  hpx(ctx, 349, 184, 10, 4, '#B85D28');
  hBlob(ctx, 390, 191, 9, 5, '#D9933B');
  hBlob(ctx, 390, 190, 6, 3, '#FFE26A');
  hRect(ctx, 416, 184, 16, 12, '#DF984B', '#6B3D16');
  hpx(ctx, 418, 184, 12, 3, '#FFCC42');
  hpx(ctx, 422, 181, 4, 3, '#FFF8BA');

  // Gentle warm bakery aroma steam rising softly above display vitrine
  const sShift = Math.round(Math.sin(timeSec * 2.2) * 1);
  hpx(ctx, 352 + sShift, 170, 2, 3, 'rgba(255, 252, 240, 0.55)');
  hpx(ctx, 389 - sShift, 169, 2, 3, 'rgba(255, 252, 240, 0.55)');

  // Show golden croissants & ribbon pastry gift box when player has baked pastries ready!
  if (bakedPastryCount > 0) {
    hRect(ctx, 338, 176, 15, 10, '#E8A84A', '#6B3E16');
    hpx(ctx, 341, 177, 8, 4, '#FFE08A');
    hRect(ctx, 428, 175, 15, 11, '#F5C4D4', '#8A3B54');
    hpx(ctx, 434, 175, 4, 11, '#D94444');
  }
}

function drawBakeryFlourAndEmbers(
  ctx: CanvasRenderingContext2D,
  env: ExpansionEnvState,
  timeSec: number
) {
  const light = resolveEnvWithProgress(env, timeSec);
  // Floating warm oven sparks drifting lightly near hearth
  for (let e = 0; e < 4; e++) {
    const ey = 132 - ((Math.floor(timeSec * 14) + e * 9) % 26);
    const ex = 236 + e * 14 + Math.round(Math.sin(timeSec * 3.1 + e) * 4);
    hpx(ctx, ex, ey, 2, 2, 'rgba(255, 198, 92, 0.72)');
  }
  // Soft sunlit floating flour motes in west window light shaft
  if (env.weather !== 'rainy' && light.nightFactor < 0.55) {
    for (let m = 0; m < 8; m++) {
      const mx = 68 + ((m * 15) % 64) + Math.round(Math.sin(timeSec * 0.9 + m * 1.4) * 6);
      const my = 92 + ((m * 23 + Math.floor(timeSec * 6)) % 120);
      hpx(ctx, mx, my, 2, 2, 'rgba(255, 250, 236, 0.55)');
    }
  }
}

export function renderBakeryWorkshopScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  time: number,
  env: ExpansionEnvState,
  bakedPastryCount: number,
  highlightedSpot: BakeryWorkshopInteractId | null,
  suanniao?: SuanniaoPetState
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HI_W, HI_H);

  drawBakeryBackdropLayer(ctx, env, time);

  const props: DepthSortableProp[] = [
    {
      y: 75,
      draw: () => drawBakeryBrickOven(ctx, time, highlightedSpot === 'baking_oven'),
    },
    {
      y: 123,
      draw: () => drawBakeryMixingTable(ctx, highlightedSpot === 'mixing_table'),
    },
    {
      y: 123,
      draw: () =>
        drawBakeryPastryCounter(
          ctx,
          bakedPastryCount,
          time,
          highlightedSpot === 'pastry_counter'
        ),
    },
  ];

  renderDepthSortedProps(ctx, props, player, time, 'bakery_workshop', suanniao);
  drawIndoorSouthThreshold(
    ctx,
    env,
    time,
    highlightedSpot === 'exit_street',
    'terracotta',
    'bakery_oak'
  );
  drawBakeryFlourAndEmbers(ctx, env, time);
  renderExpansionParticles(ctx, particles);

  drawIndoorAmbientLighting(
    ctx,
    env,
    time,
    [
      { x: 256, y: 126, radius: 118, r: 255, g: 168, b: 84, baseAlpha: 0.24, eveningBoost: 0.28 },
      { x: 122, y: 186, radius: 78, r: 255, g: 218, b: 144, baseAlpha: 0.08, eveningBoost: 0.24 },
      { x: 390, y: 186, radius: 78, r: 255, g: 224, b: 152, baseAlpha: 0.08, eveningBoost: 0.24 },
      { x: 26, y: 164, radius: 42, r: 255, g: 204, b: 112, baseAlpha: 0.06, eveningBoost: 0.22 },
      { x: 486, y: 164, radius: 42, r: 255, g: 204, b: 112, baseAlpha: 0.06, eveningBoost: 0.22 },
    ],
    0.03
  );

  if (highlightedSpot) {
    const anchors: Record<BakeryWorkshopInteractId, [number, number]> = {
      exit_street: [128, 166],
      baking_oven: [128, 36],
      mixing_table: [61, 78],
      pastry_counter: [195, 78],
    };
    const pos = anchors[highlightedSpot];
    if (pos) {
      drawExpansionPromptAt(ctx, pos[0], pos[1], time);
    } else {
      const spot = BAKERY_WORKSHOP_INTERACTABLES.find((s) => s.id === highlightedSpot);
      if (spot) {
        drawExpansionPromptAt(ctx, spot.interactX * 16, spot.interactY * 16 - 24, time);
      }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
