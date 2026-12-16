import {
  COURTYARD_INTERACTABLES,
  CourtyardInteractId,
  HIRES_HEIGHT,
  HIRES_PIXEL_SCALE,
  HIRES_WIDTH,
  MAP_COLS,
  MAP_ROWS,
  PASTURE_INTERACTABLES,
  PastureInteractId,
  STREET_EAST_INTERACTABLES,
  StreetEastInteractId,
  STREET_INTERACTABLES,
  StreetInteractId,
  TILE_SIZE,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './cabinData';
import {
  drawCheganNpc,
  drawNaibaNpc,
  drawNpcPrompt,
  drawOutlinedRect,
  drawParticles,
  drawPlayer,
  drawPromptBubble,
  getSmoothLightingSnapshot,
  lerpRgb,
  mixPhaseRgb,
  px,
  resolveWindowSeason,
  RGB,
  rgbaStr,
  rgbStr,
} from './pixelRenderer';
import {
  drawCachedLayer,
  drawRadialGlowSprite,
  getCachedLinearGradient,
} from './renderCache';
import { CabinState, NpcState, Particle, PlayerState, SeasonType } from './types';

export type OutdoorEnvState = Pick<CabinState, 'timeOfDay' | 'weather'> &
  Partial<Pick<CabinState, 'dayProgress' | 'dayCount' | 'season'>>;

export function fillPixelBlob(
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

export function drawGrassTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sway: number,
  bright = false
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  px(ctx, rx - 1, ry + 1, 4, 1, '#375927');
  px(ctx, rx - 1 + sway, ry - 1, 1, 2, bright ? '#7DB352' : '#659843');
  px(ctx, rx + sway, ry - 2, 1, 3, bright ? '#98CA64' : '#7CB051');
  px(ctx, rx + 2 + sway, ry - 1, 1, 2, bright ? '#75A94C' : '#5B8B3C');
}

export function drawWildflower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  petalColor: string
) {
  const fx = Math.round(x);
  const fy = Math.round(y);
  px(ctx, fx - 1, fy + 1, 3, 1, '#3D632B');
  px(ctx, fx, fy - 1, 1, 1, petalColor);
  px(ctx, fx - 1, fy, 1, 1, petalColor);
  px(ctx, fx + 1, fy, 1, 1, petalColor);
  px(ctx, fx, fy + 1, 1, 1, petalColor);
  px(ctx, fx, fy, 1, 1, '#F6CE4B');
}

function drawGrassAndPath(ctx: CanvasRenderingContext2D, timeSec: number) {
  drawCachedLayer(
    ctx,
    'courtyard_ground',
    VIRTUAL_WIDTH,
    VIRTUAL_HEIGHT,
    'v1',
    (offCtx) => {
      // Seamless rich Stardew meadow grass base
      px(offCtx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, '#598740');

      const darkPatches = [
        { x: 34, y: 74, rx: 24, ry: 12 },
        { x: 188, y: 82, rx: 28, ry: 14 },
        { x: 64, y: 142, rx: 32, ry: 14 },
        { x: 204, y: 146, rx: 26, ry: 12 },
        { x: 90, y: 66, rx: 16, ry: 8 },
      ];
      for (const p of darkPatches) {
        fillPixelBlob(offCtx, p.x, p.y, p.rx, p.ry, '#4B7635');
        fillPixelBlob(offCtx, p.x + 3, p.y + 2, p.rx * 0.58, p.ry * 0.55, '#41682E');
      }

      const sunlitPatches = [
        { x: 86, y: 86, rx: 20, ry: 10 },
        { x: 158, y: 112, rx: 22, ry: 11 },
        { x: 52, y: 116, rx: 18, ry: 9 },
        { x: 170, y: 64, rx: 18, ry: 8 },
        { x: 100, y: 156, rx: 16, ry: 8 },
      ];
      for (const p of sunlitPatches) {
        fillPixelBlob(offCtx, p.x, p.y, p.rx, p.ry, '#6A9B4B');
        fillPixelBlob(offCtx, p.x - 2, p.y - 1, p.rx * 0.55, p.ry * 0.5, '#79AB54');
      }

      // Static grass blade flecks (row 3..MAP_ROWS-2)
      for (let row = 3; row < MAP_ROWS - 1; row++) {
        for (let col = 1; col < MAP_COLS - 1; col++) {
          const seed = row * 19 + col * 11;
          const gx = col * TILE_SIZE + (seed % 11) + 2;
          const gy = row * TILE_SIZE + ((seed * 3) % 11) + 2;
          if (gx > 106 && gx < 150) continue;
          if (gx > 74 && gx < 114 && gy > 92 && gy < 110) continue;
          if (seed % 3 !== 0 && seed % 5 === 1) {
            px(offCtx, gx, gy, 2, 1, '#436B30');
            px(offCtx, gx + 1, gy - 1, 1, 1, '#71A350');
          }
        }
      }

      const flowers = [
        { x: 42, y: 74, c: '#FFF5DC' },
        { x: 58, y: 132, c: '#F49CA8' },
        { x: 98, y: 72, c: '#FFF5DC' },
        { x: 154, y: 80, c: '#F49CA8' },
        { x: 162, y: 128, c: '#D6C2F5' },
        { x: 184, y: 152, c: '#FFF5DC' },
        { x: 88, y: 154, c: '#F49CA8' },
        { x: 40, y: 162, c: '#D6C2F5' },
      ];
      for (const f of flowers) {
        drawWildflower(offCtx, f.x, f.y, f.c);
      }

      px(offCtx, 111, 51, 34, 132, '#54402E');
      px(offCtx, 113, 51, 30, 132, '#7D6045');
      px(offCtx, 116, 51, 24, 132, '#917152');
      for (let py = 54; py < 180; py += 6) {
        const wobble = ((py * 7) % 5) - 2;
        px(offCtx, 121 + wobble, py, 14, 3, '#9E7D5C');
        if (py % 12 === 0) {
          px(offCtx, 115 + (py % 7), py + 2, 2, 1, '#664E38');
          px(offCtx, 136 - (py % 5), py + 1, 2, 1, '#B39370');
        }
      }

      for (let gy = 56; gy < 172; gy += 11) {
        const offsetL = (gy * 3) % 4;
        const offsetR = (gy * 5) % 4;
        fillPixelBlob(offCtx, 111 + (offsetL % 2), gy, 3, 2, '#517D39');
        fillPixelBlob(offCtx, 145 - (offsetR % 2), gy + 4, 3, 2, '#517D39');
        px(offCtx, 112 + (offsetL % 2), gy - 1, 1, 1, '#79AC54');
        px(offCtx, 144 - (offsetR % 2), gy + 3, 1, 1, '#79AC54');
      }

      fillPixelBlob(offCtx, 94, 102, 20, 6, '#5A4532');
      fillPixelBlob(offCtx, 94, 102, 18, 5, '#836549');
      const spurStones = [
        { x: 105, y: 101, rx: 5, ry: 3 },
        { x: 92, y: 103, rx: 6, ry: 3 },
        { x: 79, y: 100, rx: 5, ry: 3 },
      ];
      for (const s of spurStones) {
        fillPixelBlob(offCtx, s.x, s.y + 1, s.rx + 1, s.ry + 1, '#4A423A');
        fillPixelBlob(offCtx, s.x, s.y, s.rx, s.ry, '#9A9287');
        fillPixelBlob(offCtx, s.x - 1, s.y - 1, s.rx - 2, s.ry - 1, '#BBB3A6');
      }

      const mainStones = [
        { x: 128, y: 58, rx: 9, ry: 4 },
        { x: 121, y: 69, rx: 6, ry: 4 },
        { x: 134, y: 71, rx: 6, ry: 3 },
        { x: 125, y: 82, rx: 7, ry: 4 },
        { x: 136, y: 85, rx: 5, ry: 3 },
        { x: 120, y: 95, rx: 6, ry: 4 },
        { x: 133, y: 97, rx: 7, ry: 4 },
        { x: 124, y: 108, rx: 6, ry: 4 },
        { x: 136, y: 111, rx: 5, ry: 3 },
        { x: 121, y: 121, rx: 7, ry: 4 },
        { x: 134, y: 123, rx: 6, ry: 4 },
        { x: 126, y: 135, rx: 7, ry: 4 },
        { x: 136, y: 138, rx: 5, ry: 3 },
        { x: 121, y: 148, rx: 7, ry: 4 },
        { x: 135, y: 150, rx: 6, ry: 4 },
        { x: 124, y: 162, rx: 6, ry: 4 },
        { x: 135, y: 164, rx: 6, ry: 3 },
        { x: 128, y: 175, rx: 10, ry: 4 },
      ];
      for (const s of mainStones) {
        fillPixelBlob(offCtx, s.x, s.y + 1, s.rx + 1, s.ry + 1, '#443B33');
        fillPixelBlob(offCtx, s.x, s.y, s.rx, s.ry, '#7C746B');
        fillPixelBlob(offCtx, s.x, s.y - 1, s.rx - 1, s.ry - 1, '#9E968A');
        px(offCtx, s.x - Math.floor(s.rx * 0.55), s.y - s.ry + 1, Math.max(3, s.rx), 1, '#C4BCB0');
      }
    },
    { alpha: false }
  );

  // Animated swaying meadow grass tufts
  for (let row = 3; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const seed = row * 19 + col * 11;
      if (seed % 3 !== 0) continue;
      const gx = col * TILE_SIZE + (seed % 11) + 2;
      const gy = row * TILE_SIZE + ((seed * 3) % 11) + 2;
      if (gx > 106 && gx < 150) continue;
      if (gx > 74 && gx < 114 && gy > 92 && gy < 110) continue;
      const sway = Math.sin(timeSec * 1.9 + col * 0.8 + row * 0.5) > 0.55 ? 1 : 0;
      drawGrassTuft(ctx, gx, gy, sway, seed % 2 === 0);
    }
  }

  // Scattered fallen crimson maple leaves
  const leaves = [
    { x: 174, y: 96, c: '#C7352B' },
    { x: 186, y: 106, c: '#E65B3A' },
    { x: 210, y: 100, c: '#B82B24' },
    { x: 164, y: 118, c: '#EC7748' },
    { x: 144, y: 110, c: '#D84338' },
    { x: 102, y: 134, c: '#E05744' },
    { x: 204, y: 144, c: '#C7352B' },
  ];
  const shimmer = Math.floor(timeSec * 1.8) % 2;
  for (let i = 0; i < leaves.length; i++) {
    const l = leaves[i];
    const dy = i % 2 === 0 ? shimmer : 0;
    px(ctx, l.x, l.y + 1, 2, 1, 'rgba(32, 22, 14, 0.25)');
    px(ctx, l.x, l.y + dy, 2, 1, l.c);
    px(ctx, l.x + 1, l.y + dy - 1, 1, 1, '#F28B55');
  }
}

function drawCabinExteriorNorth(ctx: CanvasRenderingContext2D, timeSec: number) {
  // Sloped cedar roof & log cabin exterior along north edge (x: 68..188, y: 0..54)
  // Roof shadow on ground
  px(ctx, 64, 50, 128, 5, 'rgba(28, 18, 12, 0.35)');

  // Cabin timber wall (y: 26..52)
  px(ctx, 72, 26, 112, 26, '#4C2712');
  px(ctx, 74, 27, 108, 24, '#8A4E25');
  for (let ly = 29; ly <= 47; ly += 4) {
    px(ctx, 74, ly, 108, 1, '#633316');
    px(ctx, 74, ly + 1, 108, 1, '#A46131');
  }
  // Stone foundation trim
  px(ctx, 72, 48, 112, 4, '#6B6660');
  px(ctx, 74, 49, 108, 2, '#8A847C');

  // Left & Right warm cabin windows
  for (const wx of [86, 154]) {
    drawOutlinedRect(ctx, wx, 32, 16, 12, '#3B1D0D', '#2A1308');
    px(ctx, wx + 2, 34, 12, 8, '#F6C468');
    px(ctx, wx + 3, 35, 4, 3, '#FFF2B2');
    px(ctx, wx + 7, 34, 2, 8, '#592B14');
    px(ctx, wx + 2, 37, 12, 2, '#592B14');
    // Sill
    px(ctx, wx - 1, 44, 18, 2, '#6A3617');
  }

  // Front oak door at center (x: 116..140, y: 31..52)
  px(ctx, 115, 30, 26, 22, '#3B1D0D');
  px(ctx, 117, 31, 22, 20, '#8C4B22');
  px(ctx, 119, 33, 18, 18, '#733B19');
  px(ctx, 123, 33, 1, 18, '#4E240E');
  px(ctx, 128, 33, 1, 18, '#4E240E');
  px(ctx, 133, 33, 1, 18, '#4E240E');
  // Brass doorknob
  px(ctx, 133, 42, 2, 2, '#F2C94C');
  // Porch lantern beside door
  const flicker = Math.sin(timeSec * 6.5) > 0 ? '#FFE885' : '#FFC44D';
  px(ctx, 108, 34, 4, 6, '#332219');
  px(ctx, 109, 35, 2, 4, flicker);

  // Sloped cedar shingle roof overhanging north top (y: 0..30)
  px(ctx, 64, 0, 128, 30, '#3C2014');
  px(ctx, 66, 2, 124, 25, '#733B22');
  for (let ry = 4; ry < 26; ry += 5) {
    px(ctx, 66, ry, 124, 1, '#542917');
    px(ctx, 66, ry + 1, 124, 1, '#8C4C2D');
  }
  // Eave highlight & shadow trim
  px(ctx, 64, 27, 128, 2, '#A46138');
  px(ctx, 64, 29, 128, 2, '#2D150C');
}

export function drawPineTree(ctx: CanvasRenderingContext2D, cx: number, cy: number, timeSec = 0) {
  const sway = Math.round(Math.sin(timeSec * 1.1 + cx * 0.08) * 0.6);
  // Soft rounded shadow
  fillPixelBlob(ctx, cx, cy, 13, 4, 'rgba(18, 28, 16, 0.34)');

  // Textured Stardew bark trunk with flared root base
  px(ctx, cx - 5, cy - 3, 10, 3, '#341C10');
  px(ctx, cx - 4, cy - 11, 8, 10, '#341C10');
  px(ctx, cx - 3, cy - 10, 6, 9, '#6C3D22');
  px(ctx, cx - 3, cy - 10, 2, 8, '#8D5432');
  px(ctx, cx + 1, cy - 9, 2, 8, '#4E2916');
  px(ctx, cx - 4, cy - 2, 2, 2, '#6C3D22');
  px(ctx, cx + 2, cy - 2, 2, 2, '#4E2916');
  // Tiny root grass blades
  px(ctx, cx - 5, cy - 1, 2, 1, '#588B40');
  px(ctx, cx + 3, cy - 1, 2, 1, '#477234');

  // 4 sculpted conifer needle tiers (scalloped & jagged boughs, zero blocky boxes)
  const tiers = [
    { y: cy - 15, rx: 14, ry: 7, s: 0 },
    { y: cy - 23, rx: 12, ry: 6, s: 0 },
    { y: cy - 30, rx: 9, ry: 6, s: sway },
    { y: cy - 37, rx: 6, ry: 5, s: sway },
  ];

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const tx = cx + t.s;
    // Deep forest outline & shaded lower needles
    fillPixelBlob(ctx, tx, t.y + 1, t.rx + 1, t.ry + 1, '#1A3420');
    // Drooping jagged pine needle tips along lower edge
    for (let dx = -t.rx + 2; dx <= t.rx - 2; dx += 4) {
      px(ctx, tx + dx, t.y + t.ry, 2, 2, '#1A3420');
      px(ctx, tx + dx, t.y + t.ry - 1, 1, 2, '#254C2E');
    }
    // Midtone pine foliage body
    fillPixelBlob(ctx, tx, t.y, t.rx, t.ry, '#2A5934');
    // Layered needle clusters toward upper-left sunlight
    fillPixelBlob(ctx, tx - 1, t.y - 1, Math.max(2, t.rx - 3), Math.max(2, t.ry - 2), '#3B7542');
    fillPixelBlob(ctx, tx - 2, t.y - 2, Math.max(1, t.rx - 6), Math.max(1, t.ry - 3), '#55964F');
    // Individual needle highlight pixels
    px(ctx, tx - Math.floor(t.rx * 0.45), t.y - 2, 2, 1, '#75B863');
    px(ctx, tx - 1, t.y - t.ry + 2, 2, 1, '#84C66F');
  }
  // Pointed conifer spire tip
  px(ctx, cx + sway - 1, cy - 44, 3, 3, '#1A3420');
  px(ctx, cx + sway - 1, cy - 43, 2, 2, '#55964F');
  px(ctx, cx + sway, cy - 45, 1, 2, '#75B863');
}

export function drawRedMapleTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
) {
  const sway = Math.round(Math.sin(timeSec * 1.35 + cx * 0.09) * 0.85);
  // Wide dappled ground shadow
  fillPixelBlob(ctx, cx, cy + 1, 17, 5, 'rgba(24, 16, 14, 0.34)');
  // Fallen crimson leaves tucked around base
  px(ctx, cx - 10, cy + 1, 2, 1, '#C7352B');
  px(ctx, cx + 8, cy + 2, 2, 1, '#E65E3E');

  // Gnarled Stardew maple trunk with flared roots & bark ridges
  px(ctx, cx - 7, cy - 3, 14, 4, '#361910');
  px(ctx, cx - 5, cy - 17, 10, 16, '#361910');
  px(ctx, cx - 4, cy - 16, 8, 15, '#6C3D25');
  px(ctx, cx - 6, cy - 2, 12, 2, '#6C3D25');
  // Sunlit left bark & deep right bark shadow
  px(ctx, cx - 4, cy - 15, 3, 13, '#8B5436');
  px(ctx, cx - 3, cy - 12, 1, 8, '#A66A46');
  px(ctx, cx + 1, cy - 15, 3, 14, '#4C2818');
  px(ctx, cx + 4, cy - 2, 2, 2, '#4C2818');
  // Subtle moss tuft on left root
  px(ctx, cx - 6, cy - 2, 3, 2, '#497338');
  px(ctx, cx - 5, cy - 3, 2, 1, '#689A4E');
  // Forked upper boughs under canopy
  px(ctx, cx - 8, cy - 20, 5, 4, '#4C2818');
  px(ctx, cx + 3, cy - 20, 5, 4, '#361910');

  // Lush billowing Stardew red-maple crown built from 6 overlapping leaf clusters
  const lobes = [
    { dx: -10, dy: -25, rx: 9, ry: 7 },
    { dx: 10, dy: -25, rx: 9, ry: 7 },
    { dx: -7, dy: -34, rx: 10, ry: 8 },
    { dx: 7, dy: -33, rx: 10, ry: 8 },
    { dx: 0, dy: -24, rx: 11, ry: 7 },
    { dx: 0, dy: -37, rx: 10, ry: 7 },
  ];

  // 1) Crisp dark crimson outline + deep underside shade
  for (const l of lobes) {
    fillPixelBlob(ctx, cx + l.dx + sway, cy + l.dy + 1, l.rx + 1, l.ry + 1, '#4A1013');
  }
  for (const l of lobes) {
    fillPixelBlob(ctx, cx + l.dx + sway, cy + l.dy + 1, l.rx, l.ry, '#72191A');
  }
  // 2) Rich scarlet midtone leaf puffs
  for (const l of lobes) {
    fillPixelBlob(ctx, cx + l.dx + sway - 1, cy + l.dy - 1, l.rx - 1, l.ry - 1, '#AE2923');
  }
  // 3) Sunlit vermilion & warm coral upper-left clusters
  const sunlitPuffs = [
    { dx: -9, dy: -28, rx: 6, ry: 4 },
    { dx: -5, dy: -37, rx: 7, ry: 5 },
    { dx: 5, dy: -36, rx: 6, ry: 4 },
    { dx: -1, dy: -27, rx: 7, ry: 4 },
    { dx: 8, dy: -28, rx: 5, ry: 4 },
  ];
  for (const p of sunlitPuffs) {
    fillPixelBlob(ctx, cx + p.dx + sway, cy + p.dy, p.rx, p.ry, '#D4422D');
    fillPixelBlob(ctx, cx + p.dx + sway - 1, cy + p.dy - 1, Math.max(2, p.rx - 2), Math.max(2, p.ry - 1), '#EB683B');
  }
  // 4) Crispy golden-orange maple leaf tips catching top-left twilight glow
  const tips = [
    { dx: -12, dy: -31 },
    { dx: -8, dy: -40 },
    { dx: -3, dy: -42 },
    { dx: 3, dy: -39 },
    { dx: -11, dy: -25 },
    { dx: -3, dy: -31 },
    { dx: 6, dy: -31 },
    { dx: -6, dy: -34 },
  ];
  for (const t of tips) {
    px(ctx, cx + t.dx + sway, cy + t.dy, 3, 2, '#F49149');
    px(ctx, cx + t.dx + sway, cy + t.dy, 2, 1, '#FAB766');
  }
}

export function drawStoneLantern(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
) {
  const pulse = Math.sin(timeSec * 5.2) * 0.5 + 0.5;
  // Soft warm glow halo
  ctx.save();
  ctx.fillStyle = `rgba(255, 200, 95, ${(0.12 + pulse * 0.08).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(cx, cy - 15, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ground shadow
  px(ctx, cx - 7, cy - 2, 14, 4, 'rgba(22, 24, 18, 0.35)');
  // Pedestal base
  drawOutlinedRect(ctx, cx - 6, cy - 6, 12, 6, '#7C7A74', '#403E3B');
  px(ctx, cx - 4, cy - 5, 8, 2, '#99968F');
  // Stone pillar
  drawOutlinedRect(ctx, cx - 3, cy - 13, 6, 7, '#8B8982', '#403E3B');
  // Firebox chamber & glowing ember core
  drawOutlinedRect(ctx, cx - 5, cy - 20, 10, 8, '#7A7770', '#403E3B');
  px(ctx, cx - 2, cy - 18, 4, 4, '#2E1E14');
  px(ctx, cx - 1, cy - 17, 2, 3, pulse > 0.45 ? '#FFE57F' : '#FFB74D');
  // Curved mossy stone roof
  drawOutlinedRect(ctx, cx - 7, cy - 23, 14, 4, '#6F6D66', '#403E3B');
  px(ctx, cx - 5, cy - 25, 10, 3, '#8B8982');
  px(ctx, cx - 2, cy - 27, 4, 2, '#99968F');
  // Moss tuft on roof
  px(ctx, cx - 5, cy - 23, 4, 1, '#58824B');
}

function drawCrimsonButterfly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
) {
  const hoverX = Math.round(Math.sin(timeSec * 2.2) * 4);
  const hoverY = Math.round(Math.cos(timeSec * 3.6) * 3);
  const bx = Math.round(cx + hoverX);
  const by = Math.round(cy - 12 + hoverY);

  // Tiny ground shadow
  px(ctx, bx - 2, cy - 1, 4, 2, 'rgba(20, 20, 16, 0.25)');

  // Wing flap phase
  const open = Math.floor(timeSec * 9) % 2 === 0;
  if (open) {
    px(ctx, bx - 4, by - 2, 3, 3, '#B51D1D');
    px(ctx, bx + 1, by - 2, 3, 3, '#B51D1D');
    px(ctx, bx - 3, by - 2, 2, 2, '#FF473E');
    px(ctx, bx + 1, by - 2, 2, 2, '#FF473E');
    px(ctx, bx - 3, by + 1, 2, 2, '#D92B2B');
    px(ctx, bx + 1, by + 1, 2, 2, '#D92B2B');
  } else {
    px(ctx, bx - 2, by - 3, 2, 4, '#D92B2B');
    px(ctx, bx + 1, by - 3, 2, 4, '#FF473E');
  }
  // Dark body & soft crimson glow
  px(ctx, bx, by - 2, 1, 4, '#2A1010');
}

export function drawShrubCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, flower = false) {
  fillPixelBlob(ctx, cx, cy + 1, rx + 1, ry + 1, '#1B341E');
  fillPixelBlob(ctx, cx, cy, rx, ry, '#2E5630');
  fillPixelBlob(ctx, cx - 2, cy - 1, Math.max(2, rx - 3), Math.max(2, ry - 2), '#457840');
  fillPixelBlob(ctx, cx - 3, cy - 2, Math.max(1, rx - 5), Math.max(1, ry - 3), '#629C50');
  if (flower) {
    px(ctx, cx - 3, cy - 2, 2, 1, '#F7B2BE');
    px(ctx, cx + 2, cy - 1, 2, 1, '#FFF3D1');
  }
}

export function drawStardewFenceRun(ctx: CanvasRenderingContext2D, startX: number, endX: number, yBase: number) {
  const railW = endX - startX;
  // Soft ground shadow under fence line
  px(ctx, startX, yBase + 6, railW, 4, 'rgba(20, 24, 16, 0.28)');

  // Continuous double cedar horizontal rails
  for (const ry of [yBase - 3, yBase + 2]) {
    px(ctx, startX, ry, railW, 4, '#3B1E0E');
    px(ctx, startX, ry + 1, railW, 2, '#8F522B');
    px(ctx, startX, ry + 1, railW, 1, '#B46F3F');
  }

  // Sturdy chamfered Stardew hardwood fence posts
  for (let fx = startX + 3; fx <= endX - 6; fx += 14) {
    // Post outline & contact shadow
    px(ctx, fx, yBase - 8, 6, 16, '#3B1E0E');
    px(ctx, fx + 1, yBase - 9, 4, 1, '#3B1E0E');
    // Post body wood grain
    px(ctx, fx + 1, yBase - 7, 4, 14, '#7E4521');
    px(ctx, fx + 1, yBase - 7, 2, 13, '#A25E34');
    // Chamfered sunlit post cap
    px(ctx, fx + 1, yBase - 8, 4, 2, '#CF8B53');
    px(ctx, fx + 1, yBase - 8, 2, 1, '#E8AD76');
    // Iron nail rivets where rails join post
    px(ctx, fx + 2, yBase - 2, 2, 1, '#4C4A4E');
    px(ctx, fx + 2, yBase + 3, 2, 1, '#4C4A4E');
  }
}

function drawCourtyardBorderFoliage(ctx: CanvasRenderingContext2D, timeSec: number) {
  // North forest flanking the cabin
  drawPineTree(ctx, 20, 48, timeSec);
  drawPineTree(ctx, 48, 44, timeSec);
  drawPineTree(ctx, 208, 44, timeSec);
  drawPineTree(ctx, 236, 48, timeSec);

  // Lush mossy shrubs lining south border behind & around hardwood fences
  px(ctx, 0, 181, 106, 11, '#223D24');
  px(ctx, 150, 181, 106, 11, '#223D24');
  for (let bx = 10; bx < 98; bx += 22) {
    drawShrubCluster(ctx, bx, 185, 11, 5, bx % 44 === 10);
  }
  for (let bx = 160; bx < 248; bx += 22) {
    drawShrubCluster(ctx, bx, 185, 11, 5, bx % 44 === 160);
  }

  // Hardwood Stardew fences along left & right south boundary
  drawStardewFenceRun(ctx, 2, 101, 178);
  drawStardewFenceRun(ctx, 155, 254, 178);

  // Carved timber gateposts flanking the south forest exit path
  for (const gx of [100, 148]) {
    // Ground shadow
    px(ctx, gx - 1, 184, 10, 4, 'rgba(20, 22, 16, 0.34)');
    // Heavy post outline & timber shaft
    px(ctx, gx, 165, 8, 21, '#361A0C');
    px(ctx, gx + 1, 163, 6, 2, '#361A0C');
    px(ctx, gx + 1, 166, 6, 19, '#7B4220');
    px(ctx, gx + 1, 166, 3, 18, '#9F5C33');
    // Peaked timber capstone
    px(ctx, gx + 1, 164, 6, 3, '#CA864F');
    px(ctx, gx + 2, 163, 4, 2, '#E8AD75');
    // Wrought-iron gate hinge straps
    px(ctx, gx + 1, 171, 6, 2, '#4A4D56');
    px(ctx, gx + 1, 179, 6, 2, '#4A4D56');
    px(ctx, gx + 2, 171, 2, 1, '#848A99');
  }
  // Creeping green ivy vine climbing the left gatepost
  px(ctx, 101, 169, 3, 3, '#4A7B3F');
  px(ctx, 100, 173, 3, 2, '#69A453');
  px(ctx, 102, 176, 3, 2, '#4A7B3F');

  // Twin half-open wooden picket gate leaves swung outward at path sides
  // Left ajar wing
  drawOutlinedRect(ctx, 108, 171, 8, 12, '#9A5931', '#381C0D');
  px(ctx, 110, 172, 1, 10, '#6B391C');
  px(ctx, 113, 172, 1, 10, '#6B391C');
  px(ctx, 109, 174, 6, 2, '#BC7645');
  px(ctx, 109, 179, 6, 2, '#BC7645');
  // Right ajar wing
  drawOutlinedRect(ctx, 140, 171, 8, 12, '#9A5931', '#381C0D');
  px(ctx, 142, 172, 1, 10, '#6B391C');
  px(ctx, 145, 172, 1, 10, '#6B391C');
  px(ctx, 141, 174, 6, 2, '#BC7645');
  px(ctx, 141, 179, 6, 2, '#BC7645');
}

const MIST_SCALE = 2;
const MIST_W = VIRTUAL_WIDTH / MIST_SCALE; // 128
const MIST_H = VIRTUAL_HEIGHT / MIST_SCALE; // 96

const MIST_BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

// Thin, breathable cool slate-silver pixel mist palette
const MIST_PALETTE: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0, 0, 0], // 0: clear
  [214, 220, 232, 34], // 1: gossamer silver whisper
  [186, 194, 208, 66], // 2: thin cool mist
  [154, 162, 178, 98], // 3: slate-gray drifting wisp
  [126, 134, 150, 128], // 4: forest-edge veil
];

let courtyardMistCanvas: HTMLCanvasElement | null = null;
let courtyardMistCtx: CanvasRenderingContext2D | null = null;
let courtyardMistImgData: ImageData | null = null;

function ensureCourtyardMistBuffer() {
  if (typeof document === 'undefined') return null;
  if (!courtyardMistCanvas) {
    courtyardMistCanvas = document.createElement('canvas');
    courtyardMistCanvas.width = MIST_W;
    courtyardMistCanvas.height = MIST_H;
    courtyardMistCtx = courtyardMistCanvas.getContext('2d');
    if (courtyardMistCtx) {
      courtyardMistImgData = courtyardMistCtx.createImageData(MIST_W, MIST_H);
    }
  }
  if (!courtyardMistCanvas || !courtyardMistCtx || !courtyardMistImgData) return null;
  return {
    canvas: courtyardMistCanvas,
    ctx: courtyardMistCtx,
    imgData: courtyardMistImgData,
  };
}

function drawCourtyardPixelMist(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  timeSec: number
) {
  const buf = ensureCourtyardMistBuffer();
  if (!buf) return;

  const pxCx = (player.x * TILE_SIZE) / MIST_SCALE;
  const pxCy = (player.y * TILE_SIZE - 9) / MIST_SCALE;
  const lanCx = (4.2 * TILE_SIZE) / MIST_SCALE;
  const lanCy = (5.3 * TILE_SIZE) / MIST_SCALE;

  const drift1 = timeSec * 4.2;
  const drift2 = timeSec * 1.9;
  const data = buf.imgData.data;

  for (let gy = 0; gy < MIST_H; gy++) {
    const bayerRow = (gy & 3) * 4;
    const sinY = Math.sin((gy + drift2 * 0.45) * 0.16);
    const cosY = Math.cos((gy - drift2 * 0.6) * 0.19);
    const edgeY = Math.max(0, (Math.abs(gy - MIST_H * 0.47) - MIST_H * 0.25) / (MIST_H * 0.25));
    const pDy = (gy - pxCy) * 1.1;
    const pDySq = pDy * pDy;
    const lDy = gy - lanCy;
    const lDySq = lDy * lDy;

    for (let gx = 0; gx < MIST_W; gx++) {
      const edgeX = Math.max(0, (Math.abs(gx - MIST_W * 0.5) - MIST_W * 0.24) / (MIST_W * 0.26));
      const edgeBoost = Math.min(1.35, (edgeX * edgeX + edgeY * edgeY) * 0.85);

      const waveA = Math.sin((gx - drift1) * 0.105 + sinY * 1.35);
      const waveB = Math.cos((gx - drift1 * 0.62) * 0.075 - cosY * 1.15);
      const waveC = Math.sin((gx + drift1 * 0.45) * 0.19 + gy * 0.13) * 0.45;
      const curl = (waveA + waveB + waveC) * 0.55;

      // Gently part the mist immediately around the protagonist and warm stone lantern
      const pDx = gx - pxCx;
      const pDist = Math.sqrt(pDx * pDx + pDySq);
      const playerClear = pDist >= 18 ? 1 : 0.35 + (pDist / 18) * 0.65;

      const lDx = gx - lanCx;
      const lDist = Math.sqrt(lDx * lDx + lDySq);
      const lanternClear = lDist >= 13 ? 1 : 0.42 + (lDist / 13) * 0.58;

      const toneFloat = Math.max(
        0,
        (0.74 + edgeBoost + curl * 0.92) * playerClear * lanternClear
      );
      const baseTone = Math.floor(toneFloat);
      const frac = toneFloat - baseTone;
      const threshold = (MIST_BAYER_4X4[bayerRow + (gx & 3)] + 0.5) / 16;

      let tone = baseTone + (frac > threshold ? 1 : 0);
      if (tone > 4) tone = 4;

      const col = MIST_PALETTE[tone];
      const idx = (gy * MIST_W + gx) * 4;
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

export type OutdoorSceneKind =
  | 'courtyard'
  | 'street'
  | 'street_east'
  | 'pasture'
  | 'mountain_trail'
  | 'mountain_valley';

interface OutdoorPuddleSpec {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  reflect: 'sky' | 'warm_lantern' | 'maple' | 'warm_shop' | 'lamp' | 'awning' | 'flower_stall' | 'fountain' | 'barn' | 'hay';
}

const OUTDOOR_PUDDLES: Record<OutdoorSceneKind, OutdoorPuddleSpec[]> = {
  courtyard: [
    { cx: 128, cy: 84, rx: 10, ry: 4, reflect: 'sky' },
    { cx: 124, cy: 128, rx: 12, ry: 5, reflect: 'sky' },
    { cx: 86, cy: 104, rx: 8, ry: 3, reflect: 'warm_lantern' },
    { cx: 162, cy: 146, rx: 11, ry: 4, reflect: 'maple' },
  ],
  street: [
    { cx: 74, cy: 82, rx: 13, ry: 4, reflect: 'warm_shop' },
    { cx: 134, cy: 98, rx: 14, ry: 5, reflect: 'lamp' },
    { cx: 186, cy: 78, rx: 12, ry: 4, reflect: 'awning' },
    { cx: 46, cy: 136, rx: 11, ry: 4, reflect: 'sky' },
    { cx: 214, cy: 126, rx: 12, ry: 4, reflect: 'sky' },
  ],
  street_east: [
    { cx: 64, cy: 86, rx: 13, ry: 4, reflect: 'flower_stall' },
    { cx: 112, cy: 102, rx: 12, ry: 4, reflect: 'lamp' },
    { cx: 152, cy: 90, rx: 14, ry: 5, reflect: 'fountain' },
    { cx: 214, cy: 116, rx: 12, ry: 4, reflect: 'sky' },
    { cx: 128, cy: 168, rx: 9, ry: 4, reflect: 'sky' },
  ],
  pasture: [
    { cx: 58, cy: 74, rx: 12, ry: 4, reflect: 'barn' },
    { cx: 128, cy: 62, rx: 10, ry: 4, reflect: 'sky' },
    { cx: 108, cy: 126, rx: 14, ry: 5, reflect: 'sky' },
    { cx: 178, cy: 138, rx: 12, ry: 4, reflect: 'sky' },
    { cx: 196, cy: 86, rx: 11, ry: 4, reflect: 'hay' },
  ],
  mountain_trail: [
    { cx: 204, cy: 104, rx: 12, ry: 4, reflect: 'sky' },
    { cx: 170, cy: 126, rx: 10, ry: 4, reflect: 'warm_lantern' },
    { cx: 68, cy: 118, rx: 11, ry: 4, reflect: 'maple' },
    { cx: 54, cy: 78, rx: 10, ry: 4, reflect: 'sky' },
  ],
  mountain_valley: [
    { cx: 128, cy: 108, rx: 13, ry: 4, reflect: 'warm_shop' },
    { cx: 92, cy: 136, rx: 11, ry: 4, reflect: 'sky' },
    { cx: 168, cy: 128, rx: 12, ry: 4, reflect: 'maple' },
    { cx: 128, cy: 162, rx: 10, ry: 4, reflect: 'sky' },
  ],
};

function getOutfitReflectionColor(outfitId: PlayerState['outfitId']): string {
  switch (outfitId) {
    case 'crimson':
      return '#B24347';
    case 'ivory':
      return '#D6CCBA';
    case 'indigo':
      return '#40548A';
    case 'teal':
    default:
      return '#4E8285';
  }
}

export function drawOutdoorRainPuddles(
  ctx: CanvasRenderingContext2D,
  sceneKind: OutdoorSceneKind,
  player: PlayerState,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>,
  timeSec: number
) {
  if (env.weather !== 'rainy') return;

  const isNight = env.timeOfDay === 'night';
  const isSunset = env.timeOfDay === 'sunset';
  const isLampLit = isSunset || isNight;
  const rimCol = isNight ? 'rgba(20, 30, 52, 0.55)' : 'rgba(46, 62, 82, 0.45)';
  const waterBase = isNight ? '#26385C' : isSunset ? '#685876' : '#5E82A4';
  const waterSky = isNight ? '#3B5686' : isSunset ? '#9A7880' : '#85ABD0';
  const sheenCol = isNight ? '#7FA2D8' : isSunset ? '#E4B29B' : '#CBE5FA';

  const playerPx = Math.round(player.x * TILE_SIZE);
  const playerPy = Math.round(player.y * TILE_SIZE);
  const outfitCol = getOutfitReflectionColor(player.outfitId);

  const puddles = OUTDOOR_PUDDLES[sceneKind];
  for (let i = 0; i < puddles.length; i++) {
    const p = puddles[i];

    // Wet perimeter & base puddle silhouette
    fillPixelBlob(ctx, p.cx, p.cy, p.rx + 2, p.ry + 1, rimCol);
    fillPixelBlob(ctx, p.cx, p.cy, p.rx, p.ry, waterBase);
    fillPixelBlob(ctx, p.cx - 1, p.cy, Math.max(2, p.rx - 2), Math.max(1, p.ry - 1), waterSky);

    // Clipped scenery, player & ripple reflections inside the puddle basin
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.clip();

    const wobble = Math.round(Math.sin(timeSec * 3.4 + i * 1.9));
    if (p.reflect === 'warm_lantern' || (p.reflect === 'lamp' && isLampLit)) {
      const flicker = Math.sin(timeSec * 6.0 + i) > 0 ? 0.55 : 0.42;
      ctx.fillStyle = `rgba(255, 206, 98, ${flicker})`;
      ctx.fillRect(p.cx - 4 + wobble, p.cy - 2, 8, 3);
      ctx.fillStyle = 'rgba(255, 240, 175, 0.65)';
      ctx.fillRect(p.cx - 2 + wobble, p.cy - 1, 4, 1);
    } else if (p.reflect === 'warm_shop') {
      ctx.fillStyle = isLampLit ? 'rgba(255, 205, 108, 0.46)' : 'rgba(220, 212, 190, 0.35)';
      ctx.fillRect(p.cx - 6 + wobble, p.cy - 2, 12, 3);
    } else if (p.reflect === 'awning') {
      for (let ax = -8; ax < 8; ax += 4) {
        ctx.fillStyle = (ax / 4) % 2 === 0 ? 'rgba(205, 76, 68, 0.38)' : 'rgba(246, 234, 210, 0.36)';
        ctx.fillRect(p.cx + ax + wobble, p.cy - 2, 3, 3);
      }
    } else if (p.reflect === 'flower_stall') {
      ctx.fillStyle = 'rgba(79, 130, 84, 0.36)';
      ctx.fillRect(p.cx - 7 + wobble, p.cy - 2, 14, 2);
      ctx.fillStyle = 'rgba(248, 195, 110, 0.42)';
      ctx.fillRect(p.cx - 4 + wobble, p.cy, 3, 2);
      ctx.fillStyle = 'rgba(236, 107, 130, 0.42)';
      ctx.fillRect(p.cx + 1 + wobble, p.cy, 4, 2);
    } else if (p.reflect === 'fountain') {
      ctx.fillStyle = 'rgba(130, 204, 240, 0.45)';
      ctx.fillRect(p.cx - 7, p.cy - 2, 14, 3);
    } else if (p.reflect === 'maple') {
      ctx.fillStyle = 'rgba(216, 78, 56, 0.34)';
      ctx.fillRect(p.cx - 6 + wobble, p.cy - 2, 12, 3);
    } else if (p.reflect === 'barn') {
      ctx.fillStyle = 'rgba(182, 62, 46, 0.34)';
      ctx.fillRect(p.cx - 6 + wobble, p.cy - 2, 11, 3);
      ctx.fillStyle = 'rgba(255, 224, 126, 0.42)';
      ctx.fillRect(p.cx + 4 + wobble, p.cy - 1, 3, 2);
    } else if (p.reflect === 'hay') {
      ctx.fillStyle = 'rgba(228, 184, 78, 0.38)';
      ctx.fillRect(p.cx - 5 + wobble, p.cy - 2, 10, 3);
    }

    // Dynamic inverted, rippled silhouette of the player when standing beside/above the puddle
    const distX = Math.abs(playerPx - p.cx);
    const distY = p.cy - playerPy;
    if (distX < p.rx + 10 && distY >= -8 && distY <= 22) {
      const refX = playerPx + Math.round(Math.sin(timeSec * 5.2 + i) * 1);
      const refY = p.cy - 2 + Math.round(Math.max(-2, Math.min(2, distY * 0.14)));
      ctx.globalAlpha = isNight ? 0.34 : 0.42;
      // Inverted boots/legs & dress torso + hair/hat silhouette
      ctx.fillStyle = '#3B2820';
      ctx.fillRect(refX - 3, refY - 2, 2, 2);
      ctx.fillRect(refX + 1, refY - 2, 2, 2);
      ctx.fillStyle = outfitCol;
      ctx.fillRect(refX - 4, refY, 8, 3);
      ctx.fillStyle = '#F2C9A8';
      ctx.fillRect(refX - 3 + wobble, refY + 3, 6, 2);
      ctx.fillStyle = player.hatOn ? '#D8AF72' : '#4A2B1D';
      ctx.fillRect(refX - 4 + wobble, refY + 4, 8, 2);
      ctx.globalAlpha = 1;
    }

    // Expanding raindrop ripple rings & surface glints
    const phase = (timeSec * 1.9 + i * 0.43) % 1;
    if (phase < 0.72) {
      const rw = Math.max(1, Math.round((phase / 0.72) * (p.rx - 2)));
      const rh = Math.max(1, Math.round((phase / 0.72) * (p.ry - 1)));
      ctx.strokeStyle = sheenCol;
      ctx.globalAlpha = 0.55 * (1 - phase / 0.72);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.cx + ((i % 3) - 1) * 2, p.cy, rw, rh, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Wet specular highlight streak along top edge
    ctx.fillStyle = sheenCol;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(p.cx - Math.floor(p.rx * 0.55), p.cy - p.ry + 1, Math.max(3, p.rx), 1);
    ctx.restore();
  }
}

function drawTinyStarGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
  color: string
) {
  if (phase <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(0.85, phase);
  px(ctx, x, y, 1, 1, '#FFFFFF');
  if (phase > 0.45) {
    px(ctx, x - 1, y, 1, 1, color);
    px(ctx, x + 1, y, 1, 1, color);
    px(ctx, x, y - 1, 1, 1, color);
    px(ctx, x, y + 1, 1, 1, color);
  }
  ctx.restore();
}

function drawTumblingMapleLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  bodyCol: string,
  tipCol: string,
  stemCol: string,
  isForeground: boolean
) {
  if (!isForeground) {
    // Distant smaller tumbling leaf silhouette (2x2..3x2)
    if (frame === 0) {
      px(ctx, x, y, 2, 1, tipCol);
      px(ctx, x + 1, y + 1, 2, 1, bodyCol);
    } else if (frame === 1) {
      px(ctx, x + 1, y, 1, 1, tipCol);
      px(ctx, x, y + 1, 2, 1, bodyCol);
    } else if (frame === 2) {
      px(ctx, x, y, 2, 1, bodyCol);
      px(ctx, x, y + 1, 1, 1, stemCol);
    } else {
      px(ctx, x + 1, y, 1, 2, bodyCol);
      px(ctx, x, y + 1, 1, 1, tipCol);
    }
    return;
  }

  // Crisp 3-lobe Stardew pixel-art maple leaf across 4 tumbling frames
  if (frame === 0) {
    px(ctx, x + 1, y, 1, 1, tipCol);
    px(ctx, x, y + 1, 3, 1, bodyCol);
    px(ctx, x + 1, y + 2, 1, 1, stemCol);
  } else if (frame === 1) {
    px(ctx, x, y, 2, 1, tipCol);
    px(ctx, x + 1, y + 1, 2, 1, bodyCol);
    px(ctx, x + 1, y + 2, 1, 1, stemCol);
  } else if (frame === 2) {
    px(ctx, x + 1, y, 1, 1, tipCol);
    px(ctx, x, y + 1, 2, 1, bodyCol);
    px(ctx, x + 2, y + 1, 1, 1, tipCol);
    px(ctx, x, y + 2, 1, 1, stemCol);
  } else {
    px(ctx, x + 1, y, 2, 1, tipCol);
    px(ctx, x, y + 1, 2, 1, bodyCol);
    px(ctx, x + 2, y + 2, 1, 1, stemCol);
  }
}

const AUTUMN_MAPLE_PALETTE: ReadonlyArray<{ body: RGB; tip: RGB; stem: RGB }> = [
  { body: [217, 74, 50], tip: [242, 118, 76], stem: [128, 38, 28] },   // crimson maple
  { body: [232, 126, 44], tip: [252, 174, 78], stem: [148, 68, 24] },  // burnt amber
  { body: [238, 184, 58], tip: [255, 222, 116], stem: [164, 108, 30] }, // ginkgo gold
  { body: [192, 62, 46], tip: [228, 98, 66], stem: [112, 34, 26] },    // deep scarlet
  { body: [176, 86, 44], tip: [214, 126, 68], stem: [104, 48, 26] },   // russet oak
];

function drawAutumnFallingMapleLeaves(
  ctx: CanvasRenderingContext2D,
  env: OutdoorEnvState,
  timeSec: number,
  sceneKind: OutdoorSceneKind,
  season: SeasonType
) {
  const isAutumn = season === 'autumn';
  const isCourtyardFallback = sceneKind === 'courtyard' && season !== 'winter';
  if (!isAutumn && !isCourtyardFallback) return;

  const isBreezy = env.weather === 'breezy';
  const isRainy = env.weather === 'rainy';
  const isSunset = env.timeOfDay === 'sunset';
  const isNight = env.timeOfDay === 'night';

  const leafCount = isAutumn ? (isBreezy ? 32 : isRainy ? 16 : 24) : 6;
  const windDrift = isBreezy ? 18.5 : isRainy ? 6.5 : 5.2;
  const fallBase = isRainy ? 16.5 : isBreezy ? 12.2 : 9.4;

  const adjustLeafColor = (c: RGB): string => {
    if (isNight) return rgbStr(lerpRgb(c, [46, 36, 58], 0.56));
    if (isSunset) return rgbStr(lerpRgb(c, [255, 166, 92], 0.24));
    return rgbStr(c);
  };

  ctx.save();
  // Subtle settled fallen maple leaves resting gently along paths & grass margins in Autumn
  if (isAutumn) {
    const settledCount = 12;
    for (let s = 0; s < settledCount; s++) {
      const palette = AUTUMN_MAPLE_PALETTE[s % AUTUMN_MAPLE_PALETTE.length];
      const rustle = isBreezy ? Math.round(Math.sin(timeSec * 3.8 + s * 2.1) * 1.4) : 0;
      const gx = 18 + ((s * 41 + 13) % (VIRTUAL_WIDTH - 36)) + rustle;
      const gy = 86 + ((s * 29 + 17) % (VIRTUAL_HEIGHT - 96));
      ctx.globalAlpha = isNight ? 0.45 : 0.72;
      px(ctx, gx, gy, 2, 1, adjustLeafColor(palette.body));
      px(ctx, gx + 1, gy + 1, 1, 1, adjustLeafColor(palette.tip));
    }
    ctx.globalAlpha = 1;
  }

  // Drifting, swaying, tumbling autumn maple leaves across canopy & walkways
  for (let i = 0; i < leafCount; i++) {
    const seed = i * 2.31 + 0.7;
    const isForeground = i % 3 !== 0;
    const speedScale = isForeground ? 1.08 : 0.78;
    const swayFreq = 1.65 + (i % 4) * 0.35;
    const swayAmp = (isBreezy ? 10.5 : 7.5) * (isForeground ? 1.1 : 0.8);

    const swayX = Math.sin(timeSec * swayFreq + seed) * swayAmp;
    const rawX =
      i * 31.7 +
      timeSec * (windDrift + (i % 4) * 1.7) * speedScale +
      swayX;
    const x =
      Math.round(((rawX % (VIRTUAL_WIDTH + 24)) + (VIRTUAL_WIDTH + 24)) % (VIRTUAL_WIDTH + 24)) -
      12;

    const flutterY = Math.cos(timeSec * swayFreq * 1.9 + seed) * 1.6;
    const rawY = i * 23.4 + timeSec * (fallBase + (i % 5) * 1.6) * speedScale + flutterY;
    const y = Math.round(((rawY % (VIRTUAL_HEIGHT + 20)) + (VIRTUAL_HEIGHT + 20)) % (VIRTUAL_HEIGHT + 20)) - 10;

    const palette = AUTUMN_MAPLE_PALETTE[(i * 3 + (isCourtyardFallback && !isAutumn ? 0 : i)) % AUTUMN_MAPLE_PALETTE.length];
    const tumble = Math.floor(timeSec * (2.6 + (i % 3) * 0.7) + i * 1.3) % 4;
    ctx.globalAlpha = isNight ? 0.78 : isForeground ? 0.96 : 0.82;
    drawTumblingMapleLeaf(
      ctx,
      x,
      y,
      tumble,
      adjustLeafColor(palette.body),
      adjustLeafColor(palette.tip),
      adjustLeafColor(palette.stem),
      isForeground
    );
  }
  ctx.restore();
}

function drawSummerNightFireflies(
  ctx: CanvasRenderingContext2D,
  env: OutdoorEnvState,
  timeSec: number,
  sceneKind: OutdoorSceneKind,
  season: SeasonType
) {
  if (season === 'winter') return;

  const isNight = env.timeOfDay === 'night';
  const isSunset = env.timeOfDay === 'sunset';
  const isSummer = season === 'summer';
  const isRainy = env.weather === 'rainy';

  // Warm summer nights showcase full firefly magic across all outdoor scenes;
  // late summer dusk gently warms up with early fireflies; spring/autumn keep a subtle quiet whisper.
  let presence = 0;
  let count = 0;
  if (isSummer) {
    if (isNight) {
      presence = isRainy ? 0.35 : 1.0;
      count = isRainy ? 4 : 26;
    } else if (isSunset && !isRainy) {
      presence = 0.55;
      count = 12;
    }
  } else if (
    isNight &&
    !isRainy &&
    (sceneKind === 'courtyard' ||
      sceneKind === 'pasture' ||
      sceneKind === 'mountain_trail' ||
      sceneKind === 'mountain_valley')
  ) {
    presence = 0.72;
    count = 6;
  }

  if (count <= 0 || presence <= 0.02) return;

  const windPush = env.weather === 'breezy' ? 9.5 : 0;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 1.97 + 0.4;
    const anchorX = 18 + ((i * 39 + (i % 3) * 17) % (VIRTUAL_WIDTH - 36));
    const anchorY = 48 + ((i * 27 + (i % 5) * 11) % (VIRTUAL_HEIGHT - 64));
    const wanderRx = 11 + (i % 4) * 4;
    const wanderRy = 6 + (i % 3) * 3;

    const getPos = (t: number) => {
      const xRaw =
        anchorX +
        Math.sin(t * (0.65 + (i % 3) * 0.18) + seed) * wanderRx +
        Math.cos(t * 0.37 + seed * 1.7) * (wanderRx * 0.45) +
        t * windPush;
      const x =
        ((xRaw % (VIRTUAL_WIDTH - 12)) + (VIRTUAL_WIDTH - 12)) % (VIRTUAL_WIDTH - 12) + 6;
      const y =
        anchorY +
        Math.cos(t * (0.82 + (i % 4) * 0.14) + seed * 1.3) * wanderRy +
        Math.sin(t * 1.45 + seed) * 2.5;
      return { x, y };
    };

    const cur = getPos(timeSec);
    const prev = getPos(timeSec - 0.12);

    // Organic bioluminescent blink cycle: warm sustain + gentle dim drift
    const wave = 0.5 + 0.5 * Math.sin(timeSec * (1.85 + (i % 5) * 0.42) + i * 1.73);
    const pulse = (0.14 + 0.86 * Math.pow(wave, 1.55)) * presence;
    if (pulse < 0.08) continue;

    const isAmber = i % 4 === 0;
    const haloRgb: RGB = isAmber ? [255, 224, 110] : [214, 255, 118];
    const coreCol = isAmber ? '#FFF6C4' : '#F6FFD4';
    const fx = Math.round(cur.x);
    const fy = Math.round(cur.y);

    // 1. Soft radial warm bioluminescent aura on hero summer fireflies
    if (isSummer && i % 2 === 0 && pulse > 0.25) {
      drawRadialGlowSprite(
        ctx,
        fx,
        fy,
        9 + (i % 3) * 2,
        [
          { offset: 0, r: haloRgb[0], g: haloRgb[1], b: haloRgb[2], a: 0.42 },
          { offset: 0.55, r: haloRgb[0], g: haloRgb[1], b: haloRgb[2], a: 0.14 },
          { offset: 1, r: haloRgb[0], g: haloRgb[1], b: haloRgb[2], a: 0 },
        ],
        pulse,
        2
      );
    } else {
      ctx.fillStyle = rgbaStr(haloRgb, 0.24 * pulse);
      ctx.fillRect(fx - 1, fy - 1, 3, 3);
    }

    // 2. Subtle floating afterglow trail speck
    if (pulse > 0.35) {
      ctx.fillStyle = rgbaStr(haloRgb, 0.28 * pulse);
      ctx.fillRect(Math.round(prev.x), Math.round(prev.y), 1, 1);
    }

    // 3. Crisp luminous core
    ctx.globalAlpha = Math.min(1, 0.45 + pulse * 0.65);
    px(ctx, fx, fy, isSummer && i % 3 === 0 && pulse > 0.65 ? 2 : 1, 1, coreCol);
    if (isSummer && i % 5 === 0 && pulse > 0.72) {
      px(ctx, fx, fy + 1, 1, 1, rgbaStr(haloRgb, 0.85));
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawCourtyardWeatherAndTime(
  ctx: CanvasRenderingContext2D,
  env: OutdoorEnvState,
  timeSec: number,
  sceneKind: OutdoorSceneKind = 'courtyard'
) {
  const season = resolveWindowSeason(env.dayCount ?? 1, new Date(), env.season);

  // Weather-specific atmospheric effects
  if (env.weather === 'sunny') {
    ctx.save();
    if (env.timeOfDay === 'night') {
      // Clear starry night: cool silver moonlight halo
      drawRadialGlowSprite(
        ctx,
        224,
        20,
        96,
        [
          { offset: 0, r: 195, g: 224, b: 255, a: 0.24 },
          { offset: 0.45, r: 135, g: 178, b: 240, a: 0.10 },
          { offset: 1, r: 100, g: 145, b: 220, a: 0 },
        ],
        1,
        4
      );
    } else {
      const isSunset = env.timeOfDay === 'sunset';
      const isMorning = env.timeOfDay === 'morning';
      const haloX = isSunset ? 28 : 34;
      const haloY = 14;
      const pulse = 0.92 + 0.08 * Math.sin(timeSec * 0.9);

      // Radiant solar light halo (光晕特效)
      drawRadialGlowSprite(
        ctx,
        haloX,
        haloY,
        150,
        isSunset
          ? [
              { offset: 0, r: 255, g: 212, b: 138, a: 0.34 },
              { offset: 0.4, r: 255, g: 148, b: 86, a: 0.18 },
              { offset: 1, r: 255, g: 110, b: 64, a: 0 },
            ]
          : isMorning
            ? [
                { offset: 0, r: 255, g: 248, b: 206, a: 0.32 },
                { offset: 0.42, r: 255, g: 230, b: 156, a: 0.14 },
                { offset: 1, r: 255, g: 224, b: 150, a: 0 },
              ]
            : [
                { offset: 0, r: 255, g: 250, b: 214, a: 0.30 },
                { offset: 0.42, r: 255, g: 234, b: 168, a: 0.13 },
                { offset: 1, r: 255, g: 232, b: 168, a: 0 },
              ],
        pulse,
        4
      );

      // Secondary subtle lens-flare bloom ring
      drawRadialGlowSprite(
        ctx,
        92,
        46,
        38,
        isSunset
          ? [
              { offset: 0, r: 255, g: 194, b: 128, a: 0.14 },
              { offset: 1, r: 255, g: 240, b: 180, a: 0 },
            ]
          : [
              { offset: 0, r: 255, g: 246, b: 198, a: 0.12 },
              { offset: 1, r: 255, g: 240, b: 180, a: 0 },
            ],
        1,
        2
      );

      // Soft diagonal sunbeam shafts sweeping across the scene
      const shaftColor = isSunset ? 'rgba(255, 192, 118, 0.08)' : 'rgba(255, 246, 192, 0.08)';
      const shafts = [
        { x0: 8, wTop: 22, wBot: 46, shift: 78 },
        { x0: 54, wTop: 18, wBot: 38, shift: 84 },
        { x0: 108, wTop: 16, wBot: 34, shift: 88 },
      ];
      ctx.fillStyle = shaftColor;
      for (let i = 0; i < shafts.length; i++) {
        const s = shafts[i];
        const drift = Math.sin(timeSec * 0.55 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(s.x0 + drift, 0);
        ctx.lineTo(s.x0 + s.wTop + drift, 0);
        ctx.lineTo(s.x0 + s.shift + s.wBot + drift, VIRTUAL_HEIGHT);
        ctx.lineTo(s.x0 + s.shift + drift, VIRTUAL_HEIGHT);
        ctx.closePath();
        ctx.fill();
      }

      // Floating warm golden sunlit dust motes
      for (let i = 0; i < 10; i++) {
        const mx = Math.round(((i * 31 + timeSec * (5 + (i % 3))) % (VIRTUAL_WIDTH - 16)) + 8);
        const my = Math.round(
          ((i * 29 + Math.sin(timeSec * 1.4 + i) * 6 + timeSec * 2) % (VIRTUAL_HEIGHT - 20)) + 10
        );
        const ma = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(timeSec * 2.6 + i));
        ctx.fillStyle = `rgba(255, 244, 184, ${ma.toFixed(2)})`;
        ctx.fillRect(mx, my, 1, 1);
      }

      // Crisp 4-point sunlight glints on scene surfaces
      const glintSpots: Record<OutdoorSceneKind, Array<{ x: number; y: number }>> = {
        courtyard: [
          { x: 126, y: 84 },
          { x: 132, y: 128 },
          { x: 67, y: 74 },
        ],
        street: [
          { x: 106, y: 52 },
          { x: 192, y: 36 },
          { x: 74, y: 40 },
        ],
        street_east: [
          { x: 145, y: 65 },
          { x: 152, y: 66 },
          { x: 64, y: 46 },
        ],
        pasture: [
          { x: 94, y: 53 },
          { x: 101, y: 53 },
          { x: 184, y: 63 },
        ],
        mountain_trail: [
          { x: 134, y: 104 },
          { x: 138, y: 112 },
          { x: 182, y: 64 },
        ],
        mountain_valley: [
          { x: 128, y: 60 },
          { x: 188, y: 74 },
          { x: 214, y: 118 },
        ],
      };
      const spots = glintSpots[sceneKind];
      for (let i = 0; i < spots.length; i++) {
        const phase = Math.sin(timeSec * 3.1 + i * 2.1);
        drawTinyStarGlint(
          ctx,
          spots[i].x,
          spots[i].y,
          phase,
          isSunset ? '#FFD08A' : '#FFF2A8'
        );
      }
    }
    ctx.restore();
  } else if (env.weather === 'breezy') {
    ctx.save();
    // Flowing translucent pixel wind-gust ribbons gliding across the scene
    for (let g = 0; g < 4; g++) {
      const baseProg = (timeSec * (0.34 + g * 0.06) + g * 0.27) % 1.4;
      const gx = baseProg * (VIRTUAL_WIDTH + 60) - 45;
      const gy = 30 + g * 34 + Math.sin(timeSec * 2.2 + g) * 4;
      ctx.fillStyle =
        env.timeOfDay === 'night' ? 'rgba(195, 224, 255, 0.16)' : 'rgba(255, 252, 240, 0.28)';
      for (let seg = 0; seg < 14; seg++) {
        const sy = Math.round(gy + Math.sin(seg * 0.45 + timeSec * 4 + g) * 2);
        ctx.fillRect(Math.round(gx + seg * 2), sy, 2, 1);
      }
    }

    // Scene- & season-tailored swirling breeze petals / maple specks / dandelion fluff
    for (let i = 0; i < 14; i++) {
      const lx = Math.round(((i * 37 + timeSec * (26 + (i % 3) * 7)) % (VIRTUAL_WIDTH + 16)) - 8);
      const ly = Math.round(
        ((i * 23 + timeSec * (11 + (i % 4) * 3) + Math.sin(timeSec * 2.7 + i) * 6) %
          (VIRTUAL_HEIGHT + 12)) -
          6
      );
      let col = '#F4C7CE';
      if (season === 'autumn') {
        col = i % 3 === 0 ? '#D94E34' : i % 2 === 0 ? '#F2BE42' : '#E8822E';
      } else if (season === 'winter') {
        col = i % 2 === 0 ? '#EEF7FF' : '#CFE6FA';
      } else if (season === 'summer') {
        col = i % 3 === 0 ? '#FFFDF2' : i % 2 === 0 ? '#FFE888' : '#C9EB9E';
      } else if (sceneKind === 'courtyard' || sceneKind === 'mountain_trail' || sceneKind === 'mountain_valley') {
        col = i % 3 === 0 ? '#E65E44' : i % 2 === 0 ? '#F29A5C' : '#BCE69A';
      } else if (sceneKind === 'pasture') {
        col = i % 3 === 0 ? '#FFFDF2' : i % 2 === 0 ? '#FFE688' : '#BCE69A';
      } else {
        col = i % 3 === 0 ? '#FFD1DC' : i % 2 === 0 ? '#FFF6D8' : '#F69EB6';
      }
      px(ctx, lx, ly, 2, 1, col);
    }
    ctx.restore();
  } else if (env.weather === 'rainy') {
    ctx.save();
    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(10, 18, 42, 0.20)' : 'rgba(56, 84, 120, 0.22)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    // Background finer rain & foreground crisp diagonal raindrops
    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(155, 188, 232, 0.34)' : 'rgba(195, 224, 250, 0.42)';
    for (let i = 0; i < 32; i++) {
      const rx = ((i * 41 + Math.floor(timeSec * 82)) % (VIRTUAL_WIDTH + 16)) - 8;
      const ry = ((i * 27 + Math.floor(timeSec * 165)) % (VIRTUAL_HEIGHT + 16)) - 8;
      ctx.fillRect(rx, ry, 1, 3);
    }

    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(175, 206, 245, 0.48)' : 'rgba(215, 238, 255, 0.62)';
    for (let i = 0; i < 48; i++) {
      const rx = ((i * 31 + Math.floor(timeSec * 102)) % (VIRTUAL_WIDTH + 16)) - 8;
      const ry = ((i * 23 + Math.floor(timeSec * 195)) % (VIRTUAL_HEIGHT + 16)) - 8;
      ctx.fillRect(rx, ry, 1, 4);
      ctx.fillRect(rx - 1, ry + 3, 1, 3);
    }

    // Fine ground raindrop splash sparks
    for (let i = 0; i < 6; i++) {
      const phase = (timeSec * 2.4 + i * 0.62) % 1;
      if (phase < 0.42) {
        const sx = 28 + ((i * 37) % 200);
        const sy = 74 + ((i * 29) % 102);
        const r = Math.max(1, Math.round(phase * 7));
        ctx.fillStyle = `rgba(214, 238, 255, ${(0.45 * (1 - phase / 0.42)).toFixed(2)})`;
        ctx.fillRect(sx - r, sy, 1, 1);
        ctx.fillRect(sx + r, sy, 1, 1);
      }
    }
    ctx.restore();
  }

  // Autumn falling maple leaves (drawn prior to night veil so colors match lighting naturally)
  drawAutumnFallingMapleLeaves(ctx, env, timeSec, sceneKind, season);

  // Unified global time-of-day outdoor lighting
  if (env.timeOfDay === 'morning') {
    ctx.fillStyle = getCachedLinearGradient(ctx, 'outdoor_tod_morning', 0, 0, 0, VIRTUAL_HEIGHT, [
      [0, 'rgba(255, 245, 208, 0.10)'],
      [1, 'rgba(195, 224, 252, 0.08)'],
    ]);
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (env.timeOfDay === 'afternoon') {
    ctx.fillStyle = getCachedLinearGradient(ctx, 'outdoor_tod_afternoon', 0, 0, 0, VIRTUAL_HEIGHT, [
      [0, 'rgba(255, 246, 210, 0.05)'],
      [1, 'rgba(255, 230, 175, 0.02)'],
    ]);
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (env.timeOfDay === 'sunset') {
    ctx.fillStyle = getCachedLinearGradient(ctx, 'outdoor_tod_sunset', 0, 0, 0, VIRTUAL_HEIGHT, [
      [0, 'rgba(255, 134, 64, 0.25)'],
      [0.55, 'rgba(225, 96, 56, 0.20)'],
      [1, 'rgba(150, 52, 48, 0.22)'],
    ]);
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else {
    ctx.fillStyle = getCachedLinearGradient(ctx, 'outdoor_tod_night', 0, 0, 0, VIRTUAL_HEIGHT, [
      [0, 'rgba(14, 22, 58, 0.48)'],
      [1, 'rgba(8, 12, 34, 0.58)'],
    ]);
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    if (sceneKind === 'courtyard') {
      drawRadialGlowSprite(
        ctx,
        4.2 * TILE_SIZE,
        5.0 * TILE_SIZE,
        36,
        [
          { offset: 0, r: 255, g: 212, b: 110, a: 0.28 },
          { offset: 1, r: 255, g: 190, b: 80, a: 0 },
        ],
        1,
        2
      );
    }
  }

  // Warm summer night floating fireflies (rendered above night veil so bioluminescent halos shine warmly)
  drawSummerNightFireflies(ctx, env, timeSec, sceneKind, season);
}

interface OutdoorSkyBird {
  x: number;
  y: number;
  vx: number;
  vyBase: number;
  flapSpeed: number;
  flapOffset: number;
  bobOffset: number;
  bodyCol: string;
  wingCol: string;
  shadowOffsetY: number;
}

interface SkyBirdManagerState {
  sceneKind: OutdoorSceneKind | null;
  lastTimeSec: number;
  nextSpawnAt: number;
  birds: OutdoorSkyBird[];
}

const skyBirdState: SkyBirdManagerState = {
  sceneKind: null,
  lastTimeSec: 0,
  nextSpawnAt: 0,
  birds: [],
};

const BIRD_PALETTES: ReadonlyArray<{ body: string; wing: string }> = [
  { body: '#36303D', wing: '#585066' },
  { body: '#724B30', wing: '#A8794E' },
  { body: '#EAEFF4', wing: '#C2CEDB' },
  { body: '#495A6E', wing: '#7E94AD' },
];

function stepAndGetOutdoorSkyBirds(
  sceneKind: OutdoorSceneKind,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>,
  timeSec: number
): OutdoorSkyBird[] {
  if (skyBirdState.sceneKind !== sceneKind) {
    skyBirdState.sceneKind = sceneKind;
    skyBirdState.lastTimeSec = timeSec;
    skyBirdState.birds = [];
    skyBirdState.nextSpawnAt = timeSec + 0.8 + Math.random() * 1.4;
  }

  const dt = Math.max(0, Math.min(0.1, timeSec - skyBirdState.lastTimeSec));
  skyBirdState.lastTimeSec = timeSec;

  for (let i = skyBirdState.birds.length - 1; i >= 0; i--) {
    const b = skyBirdState.birds[i];
    b.x += b.vx * dt;
    b.y = b.vyBase + Math.sin(timeSec * 2.4 + b.bobOffset) * 2.6;
    if ((b.vx > 0 && b.x > VIRTUAL_WIDTH + 22) || (b.vx < 0 && b.x < -22)) {
      skyBirdState.birds.splice(i, 1);
    }
  }

  if (timeSec >= skyBirdState.nextSpawnAt) {
    const isCalmDay = env.weather !== 'rainy' && env.timeOfDay !== 'night';
    const maxFlocks = isCalmDay ? 6 : 3;
    if (skyBirdState.birds.length < maxFlocks) {
      const fromLeft = Math.random() < 0.52;
      const flockCount = isCalmDay ? (Math.random() < 0.4 ? 1 : Math.random() < 0.7 ? 2 : 3) : 1;
      const baseY = 12 + Math.random() * 38;
      const speed = (20 + Math.random() * 14) * (env.weather === 'breezy' ? 1.2 : 1.0);
      const palette = BIRD_PALETTES[Math.floor(Math.random() * BIRD_PALETTES.length)];
      const baseShadowOffset = 74 + Math.random() * 32;

      for (let k = 0; k < flockCount; k++) {
        const staggerX = k * (10 + Math.random() * 5);
        const staggerY = (k % 2 === 0 ? -1 : 1) * k * 4.5;
        skyBirdState.birds.push({
          x: fromLeft ? -10 - staggerX : VIRTUAL_WIDTH + 10 + staggerX,
          y: baseY + staggerY,
          vx: fromLeft ? speed : -speed,
          vyBase: baseY + staggerY,
          flapSpeed: 6.5 + Math.random() * 2.6,
          flapOffset: k * 1.1 + Math.random() * 2,
          bobOffset: k * 0.9 + Math.random() * 3,
          bodyCol: env.timeOfDay === 'night' ? '#242A3E' : palette.body,
          wingCol: env.timeOfDay === 'night' ? '#394362' : palette.wing,
          shadowOffsetY: baseShadowOffset + k * 4,
        });
      }
    }

    const baseDelay =
      env.weather === 'rainy'
        ? 8.5 + Math.random() * 6.5
        : env.timeOfDay === 'night'
        ? 7.0 + Math.random() * 6.0
        : env.weather === 'breezy'
        ? 3.2 + Math.random() * 4.2
        : 4.0 + Math.random() * 5.0;
    skyBirdState.nextSpawnAt = timeSec + baseDelay;
  }

  return skyBirdState.birds;
}

export function drawOutdoorSkyBirdShadows(
  ctx: CanvasRenderingContext2D,
  sceneKind: OutdoorSceneKind,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>,
  timeSec: number
) {
  const birds = stepAndGetOutdoorSkyBirds(sceneKind, env, timeSec);
  if (birds.length === 0) return;

  const alpha =
    env.timeOfDay === 'night'
      ? 0.08
      : env.weather === 'rainy'
      ? 0.09
      : env.timeOfDay === 'sunset'
      ? 0.14
      : 0.18;

  ctx.save();
  ctx.fillStyle = `rgba(18, 22, 28, ${alpha})`;
  for (const b of birds) {
    const sx = Math.round(b.x + 7);
    const sy = Math.min(176, Math.max(72, Math.round(b.y + b.shadowOffsetY)));
    const wingWave = Math.sin(timeSec * b.flapSpeed + b.flapOffset);
    const span = wingWave > 0.2 ? 4 : wingWave < -0.2 ? 3 : 5;
    ctx.fillRect(sx - Math.floor(span / 2), sy, span, 1);
    ctx.fillRect(sx - 1, sy - 1, 2, 2);
  }
  ctx.restore();
}

export function drawOutdoorSkyBirds(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>,
  timeSec: number
) {
  const birds = skyBirdState.birds;
  if (birds.length === 0) return;

  const isSunset = env.timeOfDay === 'sunset';
  for (const b of birds) {
    const bx = Math.round(b.x);
    const by = Math.round(b.y);
    const facing = b.vx >= 0 ? 1 : -1;
    const flapPhase = Math.sin(timeSec * b.flapSpeed + b.flapOffset);

    px(ctx, bx, by, 2, 1, b.bodyCol);
    px(ctx, bx + (facing > 0 ? 2 : -1), by, 1, 1, isSunset ? '#F4BA7A' : '#E2BE78');

    if (flapPhase > 0.35) {
      px(ctx, bx - 2, by - 2, 2, 1, b.wingCol);
      px(ctx, bx - 1, by - 1, 1, 1, b.bodyCol);
      px(ctx, bx + 2, by - 2, 2, 1, b.wingCol);
      px(ctx, bx + 1, by - 1, 1, 1, b.bodyCol);
    } else if (flapPhase < -0.35) {
      px(ctx, bx - 2, by + 1, 2, 1, b.wingCol);
      px(ctx, bx + 2, by + 1, 2, 1, b.wingCol);
    } else {
      px(ctx, bx - 2, by, 2, 1, b.wingCol);
      px(ctx, bx + 2, by, 2, 1, b.wingCol);
    }
  }
}

export function renderCourtyardScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: CourtyardInteractId | null,
  timeSec: number,
  env: OutdoorEnvState = { timeOfDay: 'afternoon', weather: 'sunny' }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HIRES_WIDTH, HIRES_HEIGHT);

  ctx.save();
  ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);

  drawGrassAndPath(ctx, timeSec);
  drawOutdoorRainPuddles(ctx, 'courtyard', player, env, timeSec);
  drawOutdoorSkyBirdShadows(ctx, 'courtyard', env, timeSec);
  drawCabinExteriorNorth(ctx, timeSec);

  const lanternY = 6.0 * TILE_SIZE; // 96
  const mapleY = 5.4 * TILE_SIZE; // ~86
  const playerPyY = player.y * TILE_SIZE;

  // 2.5D Y-sort trees, lantern, butterfly & player for natural overlap
  const props: Array<{ y: number; draw: () => void }> = [
    {
      y: mapleY,
      draw: () => drawRedMapleTree(ctx, 12.2 * TILE_SIZE, mapleY, timeSec),
    },
    {
      y: 92,
      draw: () => drawRedMapleTree(ctx, 15, 92, timeSec),
    },
    {
      y: 134,
      draw: () => drawRedMapleTree(ctx, 243, 134, timeSec),
    },
    {
      y: 148,
      draw: () => drawPineTree(ctx, 16, 148, timeSec),
    },
    {
      y: 172,
      draw: () => drawPineTree(ctx, 240, 172, timeSec),
    },
    {
      y: lanternY,
      draw: () => drawStoneLantern(ctx, 4.2 * TILE_SIZE, lanternY, timeSec),
    },
    {
      y: playerPyY,
      draw: () => drawPlayer(ctx, player, timeSec),
    },
    {
      y: 6.9 * TILE_SIZE,
      draw: () => drawCrimsonButterfly(ctx, 12.1 * TILE_SIZE, 6.9 * TILE_SIZE, timeSec),
    },
  ];
  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  drawCourtyardBorderFoliage(ctx, timeSec);
  drawOutdoorSkyBirds(ctx, env, timeSec);
  drawParticles(ctx, particles);
  drawCourtyardPixelMist(ctx, player, timeSec);
  drawCourtyardWeatherAndTime(ctx, env, timeSec, 'courtyard');

  if (nearTargetId) {
    const spot = COURTYARD_INTERACTABLES.find((s) => s.id === nearTargetId);
    if (spot) {
      drawPromptBubble(
        ctx,
        spot.x * TILE_SIZE,
        spot.y * TILE_SIZE + spot.promptYOffset,
        timeSec
      );
    }
  }

  ctx.restore();
}

export function renderBlankScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  timeSec: number
) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  drawPlayer(ctx, player, timeSec);
}

function drawStreetCobblestoneGround(
  ctx: CanvasRenderingContext2D,
  variant: 'street' | 'street_east' = 'street',
  timeSec = 0
) {
  drawCachedLayer(
    ctx,
    `street_cobble_${variant}`,
    VIRTUAL_WIDTH,
    VIRTUAL_HEIGHT,
    'v1',
    (offCtx) => {
      // Deep warm mortar bed beneath the street
      px(offCtx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, '#51463B');

      // --- 1. North Sidewalk Promenade (y: 50..69) ---
      px(offCtx, 0, 50, VIRTUAL_WIDTH, 17, '#8E806E');
      const northWidths = [14, 18, 12, 16, 14, 15, 17, 13, 16, 14, 18, 13, 16, 15, 14, 16, 15, 16];
      for (let row = 0; row < 2; row++) {
        const sy = 51 + row * 7;
        let sx = row === 0 ? 0 : -7;
        let idx = row * 7;
        while (sx < VIRTUAL_WIDTH) {
          const w = northWidths[idx % northWidths.length];
          const tone = (idx * 5 + row * 3) % 4;
          const body =
            tone === 0 ? '#B5A690' : tone === 1 ? '#A79883' : tone === 2 ? '#9C8E79' : '#BEB09B';
          const hi = tone === 3 ? '#D6C9B4' : '#C9BBA5';
          px(offCtx, sx, sy, w - 1, 6, '#5D5144');
          px(offCtx, sx, sy, w - 2, 5, body);
          px(offCtx, sx + 1, sy, Math.max(2, w - 4), 1, hi);
          px(offCtx, sx, sy + 1, 1, 3, hi);
          if ((idx + row) % 5 === 0 && w >= 14) {
            px(offCtx, sx + 5, sy + 2, 2, 1, '#7A6C5B');
            px(offCtx, sx + 7, sy + 3, 2, 1, '#7A6C5B');
          }
          sx += w;
          idx++;
        }
      }
      px(offCtx, 0, 51, VIRTUAL_WIDTH, 2, 'rgba(38, 28, 20, 0.14)');

      for (let bx = 0; bx < VIRTUAL_WIDTH; bx += 6) {
        const isAlt = (bx / 6) % 2 === 0;
        px(offCtx, bx, 65, 5, 2, isAlt ? '#A65D44' : '#944F38');
        px(offCtx, bx + 1, 65, 3, 1, isAlt ? '#C4775B' : '#B3664C');
      }
      px(offCtx, 0, 67, VIRTUAL_WIDTH, 1, '#CFC2AD');
      px(offCtx, 0, 68, VIRTUAL_WIDTH, 2, '#918371');
      px(offCtx, 0, 70, VIRTUAL_WIDTH, 1, '#3D342C');
      for (let cx = 14; cx < VIRTUAL_WIDTH; cx += 18) {
        px(offCtx, cx, 67, 1, 3, '#5C5043');
      }

      for (const gx of [48, 126, 206]) {
        px(offCtx, gx - 1, 68, 12, 5, 'rgba(34, 30, 26, 0.22)');
        px(offCtx, gx, 68, 10, 4, '#24262D');
        px(offCtx, gx + 1, 69, 8, 2, '#4A505E');
        px(offCtx, gx + 2, 69, 1, 2, '#1A1C22');
        px(offCtx, gx + 5, 69, 1, 2, '#1A1C22');
        px(offCtx, gx + 8, 69, 1, 2, '#1A1C22');
      }

      // --- 2. Variable-Pattern Cobblestone Avenue (y: 71..149) ---
      px(offCtx, 0, 71, VIRTUAL_WIDTH, 79, '#53483E');
      const cobbleWidths = [11, 8, 13, 9, 12, 7, 10, 14, 9, 11, 8, 12];
      for (let row = 0; row < 10; row++) {
        const sy = 71 + row * 8;
        const isCenterCrown = row >= 3 && row <= 6;
        let sx = -((row * 5) % 9);
        let colIdx = 0;
        while (sx < VIRTUAL_WIDTH) {
          const seed = row * 31 + colIdx * 17;
          const cw = cobbleWidths[(row * 5 + colIdx) % cobbleWidths.length];
          const sw = cw - 1;
          const tone = seed % 5;
          const accentSeed = (row * 19 + colIdx * 23) % 17;

          let fill: string;
          let hi: string;
          let shade: string;
          if (accentSeed === 3) {
            fill = isCenterCrown ? '#AA9273' : '#8F7A61';
            hi = isCenterCrown ? '#C9B190' : '#AE967A';
            shade = '#675644';
          } else if (accentSeed === 11) {
            fill = isCenterCrown ? '#8B929B' : '#737A85';
            hi = isCenterCrown ? '#AEB6C0' : '#969EA9';
            shade = '#51565F';
          } else if (isCenterCrown) {
            fill =
              tone === 0
                ? '#A69986'
                : tone === 1
                ? '#9A8E7B'
                : tone === 2
                ? '#B2A591'
                : tone === 3
                ? '#8E8271'
                : '#A09381';
            hi = tone === 2 ? '#CFC3AF' : '#BFB39E';
            shade = '#6F6457';
          } else {
            fill =
              tone === 0
                ? '#887D70'
                : tone === 1
                ? '#7D7366'
                : tone === 2
                ? '#93887A'
                : tone === 3
                ? '#72685D'
                : '#857A6D';
            hi = tone === 2 ? '#B0A493' : '#A19585';
            shade = '#5B5147';
          }

          px(offCtx, sx + 1, sy, Math.max(2, sw - 2), 6, fill);
          px(offCtx, sx, sy + 1, sw, 4, fill);
          px(offCtx, sx + 1, sy, Math.max(2, sw - 3), 1, hi);
          px(offCtx, sx, sy + 1, 1, 2, hi);
          px(offCtx, sx + 1, sy + 5, Math.max(2, sw - 2), 1, shade);
          px(offCtx, sx + sw - 1, sy + 2, 1, 3, shade);
          if (seed % 7 === 0 && sw >= 9) {
            px(offCtx, sx + 3, sy + 2, 2, 1, shade);
            px(offCtx, sx + 5, sy + 3, 1, 1, shade);
          } else if (seed % 11 === 0) {
            px(offCtx, sx + 2, sy + 3, 1, 1, hi);
          }

          sx += cw;
          colIdx++;
        }
      }

      px(offCtx, 0, 71, VIRTUAL_WIDTH, 2, 'rgba(32, 25, 19, 0.16)');
      px(offCtx, 0, 147, VIRTUAL_WIDTH, 2, 'rgba(32, 25, 19, 0.14)');
      px(offCtx, 0, 95, VIRTUAL_WIDTH, 2, 'rgba(66, 54, 42, 0.14)');
      px(offCtx, 0, 126, VIRTUAL_WIDTH, 2, 'rgba(66, 54, 42, 0.14)');

      // --- 3. Scene-Specific Inlaid Plaza, Threshold Aprons & Crosswalk Paving ---
      if (variant === 'street') {
        fillPixelBlob(offCtx, 72, 74, 19, 8, '#544A40');
        fillPixelBlob(offCtx, 72, 73, 17, 6, '#B5A690');
        for (let dx = -13; dx <= 13; dx += 5) {
          px(offCtx, 72 + dx, 71, 4, 5, Math.abs(dx) % 10 === 0 ? '#C9BBA5' : '#9E907C');
          px(offCtx, 72 + dx + 1, 71, 2, 1, '#DED2BE');
        }
        px(offCtx, 56, 75, 32, 1, '#7D7265');

        fillPixelBlob(offCtx, 222, 74, 15, 7, '#544A40');
        fillPixelBlob(offCtx, 222, 73, 13, 5, '#C0AF96');
        for (let dx = -9; dx <= 9; dx += 5) {
          px(offCtx, 222 + dx, 71, 4, 4, dx === 0 ? '#AD664B' : '#CFC2AC');
          px(offCtx, 222 + dx + 1, 71, 2, 1, dx === 0 ? '#D18264' : '#E3D7C3');
        }
        px(offCtx, 210, 75, 24, 1, '#7D7265');

        for (let cy = 72; cy < 148; cy += 8) {
          px(offCtx, 125, cy, 16, 6, '#50453B');
          px(offCtx, 126, cy, 7, 5, '#C4B69F');
          px(offCtx, 127, cy, 5, 1, '#DED2BE');
          px(offCtx, 134, cy, 6, 5, '#A86148');
          px(offCtx, 135, cy, 4, 1, '#C97C5E');
          px(offCtx, 126, cy + 4, 14, 1, '#6E6256');
        }

        fillPixelBlob(offCtx, 96, 112, 7, 4, '#272930');
        fillPixelBlob(offCtx, 96, 112, 6, 3, '#4B505E');
        px(offCtx, 92, 111, 8, 1, '#687082');
        px(offCtx, 95, 110, 2, 4, '#2F333C');
        px(offCtx, 91, 112, 10, 1, '#2F333C');
        px(offCtx, 95, 112, 2, 1, '#B89448');
      } else {
        for (const [ax, ac] of [
          [93, '#B7A994'],
          [240, '#B7A994'],
        ] as const) {
          fillPixelBlob(offCtx, ax, 73, 12, 5, '#544A40');
          fillPixelBlob(offCtx, ax, 72, 10, 4, ac);
          px(offCtx, ax - 7, 71, 14, 1, '#D5C8B3');
        }

        fillPixelBlob(offCtx, 148, 82, 44, 21, '#544A40');
        fillPixelBlob(offCtx, 148, 82, 42, 19, '#C3B6A0');
        fillPixelBlob(offCtx, 148, 82, 34, 15, '#A55E47');
        fillPixelBlob(offCtx, 148, 82, 31, 13, '#7C8594');
        fillPixelBlob(offCtx, 148, 82, 24, 10, '#CFC2AC');
        for (const [jx, jy] of [
          [118, 82],
          [178, 82],
          [126, 71],
          [170, 71],
          [126, 93],
          [170, 93],
          [148, 66],
          [148, 98],
        ]) {
          px(offCtx, jx, jy, 2, 2, '#544A40');
        }

        for (let sy = 122; sy < 149; sy += 7) {
          const wobble = ((sy / 7) % 2) * 2 - 1;
          px(offCtx, 117 + wobble, sy, 22, 5, '#544A40');
          px(offCtx, 118 + wobble, sy, 20, 4, '#BEB19B');
          px(offCtx, 119 + wobble, sy, 17, 1, '#D8CCB8');
          px(offCtx, 128 + wobble, sy, 1, 4, '#6A5E52');
        }

        fillPixelBlob(offCtx, 198, 108, 7, 4, '#272930');
        fillPixelBlob(offCtx, 198, 108, 6, 3, '#4B505E');
        px(offCtx, 194, 107, 8, 1, '#687082');
        px(offCtx, 197, 106, 2, 4, '#2F333C');
        px(offCtx, 193, 108, 10, 1, '#2F333C');
        px(offCtx, 197, 108, 2, 1, '#B89448');
      }

      const mossSpots =
        variant === 'street'
          ? [
              { x: 16, y: 74, w: 6 },
              { x: 54, y: 138, w: 5 },
              { x: 86, y: 72, w: 5 },
              { x: 152, y: 141, w: 6 },
              { x: 186, y: 73, w: 5 },
              { x: 228, y: 121, w: 6 },
              { x: 38, y: 109, w: 4 },
              { x: 108, y: 147, w: 5 },
            ]
          : [
              { x: 22, y: 74, w: 6 },
              { x: 74, y: 132, w: 5 },
              { x: 96, y: 75, w: 5 },
              { x: 186, y: 138, w: 6 },
              { x: 222, y: 76, w: 5 },
              { x: 236, y: 125, w: 5 },
              { x: 46, y: 147, w: 5 },
            ];
      for (const m of mossSpots) {
        px(offCtx, m.x, m.y, m.w, 2, '#3D682D');
        px(offCtx, m.x + 1, m.y - 1, Math.max(2, m.w - 2), 2, '#5B8F41');
        px(offCtx, m.x + 1, m.y - 1, Math.max(1, m.w - 4), 1, '#82B95B');
      }

      for (const [pxX, pxY] of [
        [28, 76],
        [64, 144],
        [114, 73],
        [164, 145],
        [214, 75],
        [244, 142],
      ]) {
        px(offCtx, pxX, pxY, 2, 1, '#B8AC99');
        px(offCtx, pxX + 3, pxY + 1, 1, 1, '#6B6156');
      }

      // --- 5. South Sidewalk Promenade & Grass Verge (y: 149..192) ---
      px(offCtx, 0, 149, VIRTUAL_WIDTH, 1, '#CFC2AD');
      px(offCtx, 0, 150, VIRTUAL_WIDTH, 2, '#918371');
      px(offCtx, 0, 152, VIRTUAL_WIDTH, 12, '#6E6254');
      const southSlabWidths = [15, 11, 17, 13, 16, 12, 14, 18, 12, 15];
      let ssx = 0;
      let ssIdx = 0;
      while (ssx < VIRTUAL_WIDTH) {
        const sw = southSlabWidths[ssIdx % southSlabWidths.length];
        const isAlt = ssIdx % 2 === 0;
        px(offCtx, ssx, 152, sw - 1, 9, isAlt ? '#AA9C86' : '#9B8E79');
        px(offCtx, ssx + 1, 152, Math.max(2, sw - 3), 1, '#C9BCA6');
        px(offCtx, ssx, 153, 1, 5, '#BFB29C');
        if (ssIdx % 4 === 0 && sw >= 13) {
          px(offCtx, ssx + 4, 155, 2, 1, '#786B5B');
          px(offCtx, ssx + 6, 156, 2, 1, '#786B5B');
        }
        px(offCtx, ssx + 1, 159, Math.max(2, sw - 2), 2, isAlt ? '#9C5941' : '#8A4D38');
        px(offCtx, ssx + 1, 159, Math.max(1, sw - 4), 1, '#BD7156');
        ssx += sw;
        ssIdx++;
      }
      for (const [mx, wy, fc] of [
        [24, 151, '#FFF4D6'],
        [76, 151, '#F6A4B8'],
        [158, 151, '#FFE678'],
        [218, 151, '#FFF4D6'],
      ] as const) {
        px(offCtx, mx, wy, 4, 2, '#4A7D38');
        px(offCtx, mx + 1, wy, 1, 1, fc);
      }

      offCtx.fillStyle = '#4E7A38';
      offCtx.fillRect(0, 164, VIRTUAL_WIDTH, 28);
      px(offCtx, 0, 164, VIRTUAL_WIDTH, 2, '#355627');
      for (let gx = 6; gx < VIRTUAL_WIDTH; gx += 18) {
        fillPixelBlob(offCtx, gx, 174, 9, 4, '#436C30');
        fillPixelBlob(offCtx, gx + 8, 182, 8, 4, '#5E9141');
        if (gx % 36 === 6) {
          drawWildflower(offCtx, gx + 4, 171, gx % 72 === 6 ? '#FFF3D1' : '#F49CA8');
        }
      }
    },
    { alpha: false }
  );

  // Fallen pink sakura petals & golden leaf flecks on cobbles & sidewalks (animated)
  const drift = Math.round(Math.sin(timeSec * 1.4) * 0.6);
  const petals = [
    { x: 42, y: 86, c: '#F7B4C4' },
    { x: 78, y: 102, c: '#FFE1EB' },
    { x: 112, y: 118, c: '#F59CB2' },
    { x: 162, y: 84, c: '#FFE1EB' },
    { x: 176, y: 122, c: '#F7B4C4' },
    { x: 218, y: 98, c: '#F4C675' },
    { x: 24, y: 136, c: '#F7B4C4' },
    { x: 52, y: 61, c: '#FFE1EB' },
    { x: 184, y: 58, c: '#F7B4C4' },
  ];
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    const ox = i % 2 === 0 ? drift : 0;
    px(ctx, p.x + ox, p.y + 1, 2, 1, 'rgba(34, 24, 18, 0.22)');
    px(ctx, p.x + ox, p.y, 2, 1, p.c);
  }
}

function drawStreetTeaHouseFacade(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec: number
) {
  const light = getSmoothLightingSnapshot(
    {
      timeOfDay: env.timeOfDay,
      weather: env.weather,
      dayProgress: env.dayProgress ?? (env.timeOfDay === 'morning' ? 0.1 : env.timeOfDay === 'afternoon' ? 0.35 : env.timeOfDay === 'sunset' ? 0.62 : 0.88),
    },
    timeSec
  );
  const winGlow = rgbStr(
    mixPhaseRgb(light.weights, [196, 232, 245], [188, 226, 240], [255, 198, 114], [255, 216, 120])
  );
  const winHi = rgbStr(
    mixPhaseRgb(light.weights, [238, 250, 255], [232, 248, 255], [255, 236, 184], [255, 244, 200])
  );
  const warmGlowFactor = light.warmEveningFactor;

  // Soft ground contact shadow along porch apron
  px(ctx, 11, 52, 100, 4, 'rgba(30, 18, 10, 0.28)');

  // --- 1. Main Half-Timbered Plaster & Cedar Wainscot Body (x: 16..108, y: 22..53) ---
  px(ctx, 16, 22, 92, 31, '#3B1D0D');
  px(ctx, 18, 23, 88, 25, '#F3E7CE'); // warm lime-plaster wall
  // Subtle eave shadow & plaster texture band
  px(ctx, 18, 23, 88, 3, '#D7C4A2');
  px(ctx, 20, 29, 28, 1, '#E6D6B7');
  px(ctx, 88, 27, 15, 1, '#E6D6B7');

  // Lower vertical cedar wainscoting (护墙板 y: 40..48)
  px(ctx, 18, 40, 88, 8, '#7A4322');
  px(ctx, 18, 39, 88, 2, '#532B14');
  for (let wx = 21; wx < 105; wx += 4) {
    px(ctx, wx, 41, 1, 7, '#5B3017');
    px(ctx, wx + 1, 41, 1, 7, '#94552D');
  }

  // Dressed granite & cobblestone foundation plinth (y: 48..53)
  px(ctx, 16, 48, 92, 5, '#59534C');
  px(ctx, 17, 48, 90, 1, '#B5ADA2');
  for (let sx = 18; sx < 105; sx += 8) {
    const shade = (sx / 8) % 2 === 0 ? '#8C857C' : '#7A736A';
    px(ctx, sx, 49, 7, 3, shade);
    px(ctx, sx + 1, 49, 5, 1, '#A69F95');
  }
  px(ctx, 22, 51, 3, 2, '#4F7B3C'); // tiny plinth moss tuft
  px(ctx, 97, 51, 4, 2, '#4F7B3C');

  // Structural cedar posts & under-eave brackets
  for (const postX of [17, 56, 86, 103]) {
    px(ctx, postX, 23, 4, 26, '#46220F');
    px(ctx, postX + 1, 23, 2, 26, '#7C4422');
    px(ctx, postX + 1, 23, 1, 25, '#9F5E34');
  }
  // Upper lintel timber beam
  px(ctx, 18, 23, 88, 2, '#623318');

  // Decorative ceramic tea-leaf / rainwater jar with bamboo shoots beside left corner (x: 10..17)
  px(ctx, 10, 51, 8, 3, 'rgba(24, 16, 10, 0.28)');
  drawOutlinedRect(ctx, 10, 42, 7, 10, '#4E725A', '#26382B');
  px(ctx, 11, 43, 2, 7, '#6D997B');
  px(ctx, 10, 41, 7, 2, '#8F5832');
  // Bamboo shoots peeking behind jar
  px(ctx, 12, 34, 1, 7, '#4B823E');
  px(ctx, 14, 36, 1, 5, '#5E9C4B');
  px(ctx, 10, 35, 2, 1, '#79B860');
  px(ctx, 14, 35, 2, 1, '#79B860');

  // --- 2. Left Bay: Shingled Bow Display Window + Teapot Silhouette + Flower Box (x: 23..51) ---
  // Mini sloped shingle pent-roof awning over window
  px(ctx, 22, 24, 29, 5, '#2E1A14');
  px(ctx, 23, 25, 27, 3, '#694439');
  for (let ax = 24; ax < 49; ax += 4) {
    px(ctx, ax, 25, 2, 2, '#84594B');
  }
  px(ctx, 22, 28, 29, 1, '#A46A46');

  // Bow lattice window frame & warm glowing panes
  drawOutlinedRect(ctx, 24, 29, 24, 11, '#4C2712', '#2A1308');
  px(ctx, 26, 30, 20, 9, winGlow);
  px(ctx, 27, 31, 6, 3, winHi);
  px(ctx, 37, 31, 5, 2, winHi);
  // Subtle drawn terracotta side cafe curtains inside window
  px(ctx, 26, 30, 3, 6, '#B85D43');
  px(ctx, 43, 30, 3, 6, '#B85D43');
  // Tiny teapot + teacup silhouette resting on window sill
  px(ctx, 33, 36, 4, 3, '#5C301A');
  px(ctx, 34, 35, 2, 1, '#5C301A');
  px(ctx, 39, 37, 2, 2, '#FFF2D6');
  // Crisp lattice mullions
  px(ctx, 32, 30, 1, 9, '#5E3016');
  px(ctx, 39, 30, 1, 9, '#5E3016');
  px(ctx, 26, 34, 20, 1, '#5E3016');

  // Wooden flower box beneath display window
  drawOutlinedRect(ctx, 23, 40, 26, 4, '#8A4F28', '#381B0C');
  px(ctx, 24, 41, 24, 1, '#B36C3D');
  // Blossoming greenery & flowers in flower box
  for (const fx of [26, 31, 36, 41, 45]) {
    px(ctx, fx - 1, 38, 4, 3, '#3F7334');
    px(ctx, fx, 38, 2, 2, '#629E4D');
  }
  px(ctx, 27, 38, 2, 1, '#F28D9C');
  px(ctx, 34, 37, 2, 1, '#FFF4CE');
  px(ctx, 41, 38, 2, 1, '#F28D9C');
  px(ctx, 45, 39, 1, 1, '#FFE678');

  // --- 3. Right Bay: Tall Casement Window + Folded Shutters + Climbing Ivy (x: 89..107) ---
  // Folded wooden shutters flanking the right casement window
  drawOutlinedRect(ctx, 88, 29, 3, 12, '#4F775A', '#24382A');
  drawOutlinedRect(ctx, 100, 29, 3, 12, '#4F775A', '#24382A');
  drawOutlinedRect(ctx, 90, 29, 11, 12, '#462310', '#2A1308');
  px(ctx, 92, 31, 7, 8, winGlow);
  px(ctx, 93, 32, 3, 3, winHi);
  px(ctx, 95, 31, 1, 8, '#5E3016');
  px(ctx, 92, 34, 7, 1, '#5E3016');
  px(ctx, 89, 41, 13, 2, '#6E3B1D');

  // Climbing green ivy trailing down right corner post
  for (const [ix, iy] of [
    [103, 25],
    [105, 29],
    [102, 33],
    [104, 38],
    [103, 43],
  ]) {
    px(ctx, ix, iy, 3, 3, '#3B6E35');
    px(ctx, ix + 1, iy, 2, 2, '#62A34F');
  }

  // --- 4. Center Entrance Porch: Double Doors + Cloth Noren + "茶" Plaque + Lantern (cx = 72) ---
  // Entrance surround & doorway
  px(ctx, 61, 28, 22, 24, '#3B1D0D');
  px(ctx, 63, 30, 18, 22, '#7D421E');
  // Double leaf doors with glass upper panels & cedar kick panels
  px(ctx, 64, 31, 7, 20, '#965429');
  px(ctx, 73, 31, 7, 20, '#965429');
  px(ctx, 65, 34, 5, 7, winGlow);
  px(ctx, 74, 34, 5, 7, winGlow);
  px(ctx, 66, 35, 2, 2, winHi);
  px(ctx, 75, 35, 2, 2, winHi);
  // Lower carved door panels & center seam
  px(ctx, 71, 31, 2, 20, '#4A220E');
  px(ctx, 65, 43, 5, 6, '#6E3818');
  px(ctx, 74, 43, 5, 6, '#6E3818');
  // Brass door handles
  px(ctx, 69, 41, 1, 3, '#F2C94C');
  px(ctx, 74, 41, 1, 3, '#F2C94C');

  // Indigo-teal cloth Noren (暖帘) draped across top of doorway
  px(ctx, 62, 29, 20, 1, '#2B150A'); // bamboo curtain rod
  for (const nx of [63, 70, 76]) {
    px(ctx, nx, 30, 5, 6, '#2B5B60');
    px(ctx, nx, 30, 5, 4, '#3E7A80');
    px(ctx, nx + 1, 30, 2, 3, '#54979C');
    px(ctx, nx + 2, 33, 1, 2, '#EFE2C8'); // tiny tea-crest dot
  }

  // Hanging wooden "茶" signboard on wrought-iron bracket (left of door)
  px(ctx, 51, 26, 7, 1, '#2C2A2E');
  px(ctx, 52, 27, 1, 2, '#2C2A2E');
  px(ctx, 56, 27, 1, 2, '#2C2A2E');
  drawOutlinedRect(ctx, 49, 29, 10, 10, '#E3B068', '#42210E');
  px(ctx, 50, 30, 8, 8, '#F6D79A');
  // Crisp pixel glyph for "茶" (5x6)
  px(ctx, 52, 31, 4, 1, '#4C240E'); // grass top
  px(ctx, 53, 32, 2, 1, '#4C240E');
  px(ctx, 51, 33, 6, 1, '#4C240E'); // roof人
  px(ctx, 51, 34, 1, 1, '#4C240E');
  px(ctx, 56, 34, 1, 1, '#4C240E');
  px(ctx, 52, 35, 4, 1, '#4C240E'); // wood cross
  px(ctx, 53, 34, 2, 3, '#4C240E');

  // Hanging paper porch lantern (right of door)
  const flicker = Math.sin(timeSec * 5.8) > 0 ? '#FFE98E' : '#FFC654';
  px(ctx, 84, 28, 3, 1, '#2C2A2E');
  px(ctx, 85, 29, 1, 2, '#2C2A2E');
  drawOutlinedRect(ctx, 83, 31, 6, 7, warmGlowFactor > 0.2 ? flicker : '#EFE0B8', '#331D12');
  px(ctx, 84, 32, 4, 5, warmGlowFactor > 0.2 ? '#FFF5C4' : '#FAF0D6');
  px(ctx, 84, 34, 4, 1, '#D9863B');
  px(ctx, 84, 37, 4, 1, '#331D12');

  // Two-step beveled granite doorstep & woven welcome mat
  px(ctx, 59, 52, 26, 6, '#4F4942');
  px(ctx, 60, 52, 24, 2, '#ABA396');
  px(ctx, 61, 54, 22, 3, '#948B7F');
  px(ctx, 63, 55, 18, 1, '#C7BEB2');
  px(ctx, 67, 52, 10, 2, '#A65C32'); // cozy welcome mat
  if (warmGlowFactor > 0.05) {
    // Warm indoor light spilling from double glass doors onto the granite doorstep
    ctx.fillStyle = rgbaStr([255, 214, 120], 0.28 * warmGlowFactor);
    ctx.fillRect(63, 52, 18, 5);
    // Warm bay window light touching flower box tops
    ctx.fillStyle = rgbaStr([255, 210, 114], 0.2 * warmGlowFactor);
    ctx.fillRect(25, 40, 22, 2);
    ctx.fillRect(91, 41, 9, 1);
  }

  // --- 5. Chimney, Sweeping Tiled Roof & Central Gable Dormer (y: 0..25) ---
  // Left brick tea-stove chimney puffing gentle warm smoke
  drawOutlinedRect(ctx, 24, 1, 9, 10, '#7F4232', '#331810');
  px(ctx, 25, 2, 4, 6, '#9B5440');
  px(ctx, 23, 0, 11, 3, '#52291E');
  px(ctx, 24, 1, 9, 1, '#B36950');
  const smokePhase = (timeSec * 1.1) % 1;
  px(ctx, 27 + Math.round(smokePhase * 3), Math.max(0, 0 - Math.round(smokePhase * 2)), 2, 1, 'rgba(244, 240, 234, 0.55)');

  // Main pitched slate-cedar shingle roof (x: 11..111, y: 4..24)
  px(ctx, 11, 4, 100, 20, '#2B1813');
  px(ctx, 13, 5, 96, 17, '#583A33');
  // Copper-cedar top ridge beam
  px(ctx, 12, 4, 98, 2, '#8F5B42');
  px(ctx, 14, 4, 94, 1, '#B87E5B');
  // Layered staggered roof shingle courses
  for (let ry = 7; ry < 22; ry += 3) {
    px(ctx, 13, ry, 96, 1, '#3D2722');
    px(ctx, 13, ry + 1, 96, 1, '#704B41');
    const shift = ((ry - 7) / 3) % 2 === 0 ? 0 : 3;
    for (let tx = 14 + shift; tx < 108; tx += 6) {
      px(ctx, tx, ry + 1, 1, 2, '#341E19');
    }
  }
  // Subtle roof moss accents
  px(ctx, 38, 12, 4, 2, '#537C3C');
  px(ctx, 96, 15, 5, 2, '#4A7235');

  // Upturned roof eave fascia trim & exposed rafter tails (椽子)
  px(ctx, 10, 21, 102, 2, '#A76D4A');
  px(ctx, 10, 20, 2, 2, '#C8895F'); // flared left tip
  px(ctx, 110, 20, 2, 2, '#C8895F'); // flared right tip
  px(ctx, 11, 23, 100, 2, '#24120C');
  for (let rx = 16; rx <= 104; rx += 8) {
    px(ctx, rx, 23, 2, 2, '#824C2B');
  }

  // Central triangular gable dormer above porch (cx = 72, y: 0..23)
  for (let gy = 0; gy <= 16; gy++) {
    const halfW = Math.min(16, gy + 2);
    px(ctx, 72 - halfW, gy, halfW * 2, 1, '#361B0D');
    if (gy >= 2 && halfW > 2) {
      px(ctx, 72 - halfW + 2, gy, (halfW - 2) * 2, 1, '#EFE2C8');
    }
  }
  // Timber bargeboards framing gable
  for (let gy = 0; gy <= 16; gy++) {
    const halfW = Math.min(16, gy + 2);
    px(ctx, 72 - halfW, gy, 2, 1, '#7B4625');
    px(ctx, 72 + halfW - 2, gy, 2, 1, '#7B4625');
  }
  px(ctx, 71, 0, 2, 3, '#DFB154'); // carved ridge peak finial
  // Horizontal gable tie-beam & round attic window
  px(ctx, 56, 16, 32, 3, '#5C3117');
  px(ctx, 57, 17, 30, 1, '#8C512B');
  drawOutlinedRect(ctx, 68, 7, 8, 8, '#3B1D0D', '#2A1308');
  px(ctx, 69, 8, 6, 6, winGlow);
  px(ctx, 70, 9, 2, 2, winHi);
  px(ctx, 71, 8, 1, 6, '#5E3016');
  px(ctx, 69, 11, 6, 1, '#5E3016');
}

function drawStreetShopfront(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec = 0
) {
  const light = getSmoothLightingSnapshot(
    {
      timeOfDay: env.timeOfDay,
      weather: env.weather,
      dayProgress: env.dayProgress ?? (env.timeOfDay === 'morning' ? 0.1 : env.timeOfDay === 'afternoon' ? 0.35 : env.timeOfDay === 'sunset' ? 0.62 : 0.88),
    },
    timeSec
  );
  const glass = rgbStr(
    mixPhaseRgb(light.weights, [202, 234, 244], [198, 230, 240], [255, 204, 118], [255, 218, 126])
  );
  const glassHi = rgbStr(
    mixPhaseRgb(light.weights, [238, 250, 255], [236, 250, 255], [255, 238, 192], [255, 244, 206])
  );
  const warmGlowFactor = light.warmEveningFactor;

  // --- 1. Connecting Ashlar Garden Courtyard Wall with Arched Wicket Gate (x: 108..164, y: 18..53) ---
  px(ctx, 108, 25, 56, 28, '#46433E');
  px(ctx, 108, 27, 56, 23, '#8D877E');
  // Staggered stone masonry courses
  for (let cy = 28; cy < 48; cy += 5) {
    const shift = ((cy - 28) / 5) % 2 === 0 ? 0 : 4;
    for (let cx = 109 + shift; cx < 162; cx += 9) {
      px(ctx, cx, cy, 8, 4, (cx + cy) % 3 === 0 ? '#9F998E' : '#857F76');
      px(ctx, cx + 1, cy, 6, 1, '#B5AEA3');
    }
  }
  // Beveled stone wall coping cap
  px(ctx, 108, 24, 56, 3, '#58534D');
  px(ctx, 108, 24, 56, 2, '#B6AFA4');
  px(ctx, 108, 24, 56, 1, '#CFC8BC');
  // Garden foliage & cypress treetops behind wall
  fillPixelBlob(ctx, 118, 20, 10, 5, '#2C582F');
  fillPixelBlob(ctx, 117, 19, 7, 4, '#478040');
  fillPixelBlob(ctx, 152, 20, 12, 6, '#2E5B32');
  fillPixelBlob(ctx, 151, 18, 8, 4, '#4F8B45');
  // Arched garden wicket gate (x: 127..141, y: 31..53)
  px(ctx, 126, 30, 16, 23, '#3B3631');
  px(ctx, 128, 30, 12, 2, '#A69E92');
  px(ctx, 128, 32, 12, 20, '#784422');
  for (let gx = 130; gx <= 137; gx += 3) {
    px(ctx, gx, 33, 1, 18, '#4D2711');
  }
  px(ctx, 129, 36, 10, 2, '#343740'); // iron hinge strap
  px(ctx, 137, 42, 2, 2, '#D9AF52'); // brass ring pull
  // Recessed iron-grille garden window + trailing wisteria blossoms (x: 147..158)
  drawOutlinedRect(ctx, 147, 32, 10, 9, '#2D3C2A', '#3B3631');
  px(ctx, 150, 33, 1, 7, '#646A78');
  px(ctx, 154, 33, 1, 7, '#646A78');
  for (const [wx, wy] of [
    [113, 27],
    [116, 30],
    [144, 26],
    [157, 28],
    [160, 32],
  ]) {
    px(ctx, wx, wy, 3, 3, '#4B7D3E');
    px(ctx, wx + 1, wy + 2, 2, 3, '#A97FD6'); // wisteria bloom cluster
    px(ctx, wx + 1, wy + 2, 1, 2, '#D6BEFA');
  }

  // --- 2. Refined Neighboring Bakery & Patisserie (x: 164..248, y: 0..53) ---
  px(ctx, 162, 52, 88, 4, 'rgba(26, 16, 10, 0.28)');
  // Main Tudor cream plaster wall & sage beadboard wainscoting
  px(ctx, 164, 20, 84, 33, '#3B1D0D');
  px(ctx, 166, 22, 80, 27, '#F5E9D3');
  px(ctx, 166, 22, 80, 3, '#DFCFAF'); // eave shadow
  // Exposed Tudor oak framing & diagonal corner braces
  for (const bx of [165, 205, 243]) {
    px(ctx, bx, 22, 3, 27, '#5B3117');
    px(ctx, bx + 1, 22, 1, 26, '#8D522B');
  }
  px(ctx, 166, 24, 3, 3, '#6B3A1C');
  px(ctx, 240, 24, 3, 3, '#6B3A1C');
  // Sage beadboard wainscot (y: 40..49)
  px(ctx, 166, 40, 80, 9, '#57785B');
  px(ctx, 166, 39, 80, 2, '#39513C');
  for (let wx = 169; wx < 244; wx += 4) {
    px(ctx, wx, 41, 1, 7, '#415C44');
    px(ctx, wx + 1, 41, 1, 7, '#6F9673');
  }
  // Dressed granite foundation plinth (y: 49..53)
  px(ctx, 164, 49, 84, 4, '#5A544D');
  for (let sx = 166; sx < 246; sx += 7) {
    px(ctx, sx, 50, 6, 2, (sx / 7) % 2 === 0 ? '#8E887E' : '#7A746B');
    px(ctx, sx + 1, 50, 4, 1, '#AEA79C');
  }

  // Hanging Wooden Croissant/Pretzel Signboard (x: 204..212, y: 26..37)
  px(ctx, 205, 26, 6, 1, '#2B2D35');
  drawOutlinedRect(ctx, 203, 28, 10, 8, '#E6B975', '#3B1D0D');
  px(ctx, 205, 31, 6, 2, '#9E5322'); // pixel croissant silhouette
  px(ctx, 206, 30, 4, 2, '#D4833B');

  // Sculpted Bakery Bow Showcase Window (x: 171..202, y: 27..43)
  drawOutlinedRect(ctx, 171, 28, 31, 14, '#542D16', '#2C1509');
  px(ctx, 173, 30, 27, 10, glass);
  px(ctx, 174, 31, 8, 3, glassHi);
  px(ctx, 189, 31, 7, 3, glassHi);
  // Window mullions & wooden pastry display shelf
  px(ctx, 186, 30, 1, 10, '#5E3117');
  px(ctx, 173, 37, 27, 3, '#A66939');
  // Pixel croissants, berry tarts & tiered cake inside display window
  px(ctx, 175, 36, 4, 2, '#DF923B');
  px(ctx, 176, 35, 2, 1, '#F8C668');
  px(ctx, 181, 36, 4, 2, '#E8A852');
  px(ctx, 182, 35, 2, 1, '#E04D4D'); // strawberry tart
  px(ctx, 189, 35, 4, 3, '#FFF0D6'); // frosted cake
  px(ctx, 190, 34, 2, 1, '#E85D75');
  px(ctx, 195, 36, 4, 2, '#D4833B');
  // Window flower box beneath sill
  drawOutlinedRect(ctx, 171, 42, 31, 4, '#8A4F28', '#381B0C');
  px(ctx, 173, 40, 27, 2, '#477A3A');
  px(ctx, 176, 40, 2, 1, '#FFE478');
  px(ctx, 184, 40, 2, 1, '#F28B9C');
  px(ctx, 194, 40, 2, 1, '#FFF3D1');

  // Striped Scalloped Crimson-and-Cream Awning over Showcase Window (x: 169..204, y: 21..29)
  px(ctx, 169, 21, 35, 8, '#3B1C10');
  for (let ax = 170; ax < 203; ax += 4) {
    const isRed = Math.floor((ax - 170) / 4) % 2 === 0;
    px(ctx, ax, 22, 4, 5, isRed ? '#C94E3B' : '#F6EAD2');
    px(ctx, ax, 22, 2, 4, isRed ? '#E26853' : '#FFF8E8');
    // Scalloped fringe tabs
    px(ctx, ax, 27, 3, 2, isRed ? '#993627' : '#D5C3A5');
  }

  // Paneled Sage Shop Door & Lantern Sconce (x: 213..231, y: 27..53)
  px(ctx, 213, 27, 18, 25, '#3B1D0D');
  px(ctx, 215, 29, 14, 22, '#698F6B');
  px(ctx, 217, 31, 10, 8, glass);
  px(ctx, 218, 32, 3, 3, glassHi);
  px(ctx, 221, 31, 2, 8, '#48634A');
  px(ctx, 217, 41, 10, 8, '#547356');
  px(ctx, 225, 42, 2, 2, '#F2C94C'); // brass handle
  // Porch lantern beside bakery door
  const flicker = Math.sin(timeSec * 5.6 + 1.1) > 0 ? '#FFE98E' : '#FFC654';
  px(ctx, 232, 31, 4, 6, '#2A2320');
  px(ctx, 233, 32, 2, 4, warmGlowFactor > 0.2 ? flicker : '#EFE2C4');
  // Beveled stone stoop & welcome mat
  px(ctx, 212, 52, 20, 4, '#504A43');
  px(ctx, 213, 52, 18, 2, '#B3ABA0');
  px(ctx, 217, 52, 10, 2, '#BA4D3B');

  // Rustic Flour Sack, Copper Rain Downspout & Bread Crate tucked by Bakery corner (x: 165 & 235..245)
  px(ctx, 165, 22, 2, 28, '#4F5A5B'); // weathered copper downspout
  px(ctx, 166, 22, 1, 27, '#7D9294');
  drawOutlinedRect(ctx, 235, 45, 7, 8, '#E8DEC6', '#4E4335');
  px(ctx, 237, 44, 3, 2, '#D1C3A5');
  px(ctx, 237, 48, 3, 2, '#B86A42');

  // Terracotta Barrel-Tile Roof + Baker's Brick Chimney + Arched Dormer (y: 0..23)
  drawOutlinedRect(ctx, 227, 1, 9, 11, '#844434', '#331810');
  px(ctx, 228, 2, 4, 6, '#A35844');
  px(ctx, 226, 0, 11, 3, '#52291E');
  px(ctx, 227, 1, 9, 1, '#B36950');
  const smokePhase = (timeSec * 0.95 + 0.4) % 1;
  px(
    ctx,
    230 + Math.round(smokePhase * 3),
    Math.max(0, 1 - Math.round(smokePhase * 2)),
    2,
    1,
    'rgba(246, 240, 232, 0.55)'
  );

  // Scalloped clay barrel-tile roof
  px(ctx, 160, 2, 90, 20, '#4A1E13');
  px(ctx, 162, 3, 86, 17, '#A94D34');
  px(ctx, 161, 2, 88, 2, '#D16C4E');
  for (let ry = 5; ry < 20; ry += 4) {
    px(ctx, 162, ry, 86, 1, '#782F1E');
    px(ctx, 162, ry + 1, 86, 1, '#C46346');
    const shift = ((ry - 5) / 4) % 2 === 0 ? 0 : 3;
    for (let tx = 163 + shift; tx < 246; tx += 6) {
      px(ctx, tx, ry + 1, 1, 2, '#6A2718');
    }
  }
  px(ctx, 160, 19, 90, 2, '#D9855D');
  px(ctx, 160, 21, 90, 2, '#2B130B');
  for (let rx = 165; rx < 245; rx += 8) {
    px(ctx, rx, 21, 2, 2, '#874D2B');
  }
  // Arched attic dormer with brass weather-finial above showcase window
  drawOutlinedRect(ctx, 181, 6, 12, 11, '#F2E5CE', '#3B1D0D');
  px(ctx, 180, 5, 14, 3, '#7C3220');
  px(ctx, 186, 3, 2, 2, '#DFB154');
  px(ctx, 183, 9, 8, 6, glass);
  px(ctx, 184, 10, 2, 2, glassHi);
  px(ctx, 186, 9, 2, 6, '#5E3117');
  px(ctx, 183, 12, 8, 1, '#5E3117');

  if (warmGlowFactor > 0.05) {
    ctx.fillStyle = rgbaStr([255, 212, 118], 0.24 * warmGlowFactor);
    ctx.fillRect(172, 41, 29, 3);
    ctx.fillRect(214, 52, 16, 4);
  }
}

export interface StreetMilkBoxRenderStatus {
  freshCount: number;
  spoiledCount: number;
}

function drawStreetMilkCrate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number,
  status: StreetMilkBoxRenderStatus = { freshCount: 0, spoiledCount: 0 }
) {
  const hasAny = status.freshCount > 0 || status.spoiledCount > 0;
  const hasSpoiled = status.spoiledCount > 0;

  // Soft shadow
  px(ctx, cx - 8, baseY - 2, 16, 3, 'rgba(24, 16, 10, 0.30)');
  // Wooden doorstep milk delivery box body
  drawOutlinedRect(ctx, cx - 7, baseY - 10, 14, 10, '#9E6335', '#3B1E0D');
  px(ctx, cx - 6, baseY - 9, 12, 2, '#C28049');
  px(ctx, cx - 6, baseY - 5, 12, 1, '#6C3F1E');
  // Metal corner straps & painted white milk emblem
  px(ctx, cx - 7, baseY - 8, 1, 6, '#4B4E58');
  px(ctx, cx + 6, baseY - 8, 1, 6, '#4B4E58');
  px(ctx, cx - 1, baseY - 6, 3, 3, '#FFF6E0');
  px(ctx, cx, baseY - 7, 1, 1, '#DF5448');

  if (!hasAny) {
    // Tidily closed roofed lid when empty
    drawOutlinedRect(ctx, cx - 8, baseY - 12, 16, 3, '#B77640', '#3B1E0D');
    px(ctx, cx - 7, baseY - 11, 14, 1, '#D8975C');
    return;
  }

  // Propped back lid behind bottles when milk bottles are waiting inside
  drawOutlinedRect(ctx, cx - 7, baseY - 14, 14, 3, '#7C4924', '#3B1E0D');

  const bottleOffsets = [-4, -1, 2];
  const visibleFresh = Math.min(3, status.freshCount);
  const visibleSpoiled = Math.min(3 - visibleFresh, status.spoiledCount);
  let slot = 0;

  for (let i = 0; i < visibleFresh && slot < 3; i++, slot++) {
    const bx = bottleOffsets[slot];
    px(ctx, cx + bx, baseY - 14, 2, 5, '#DCEFF7');
    px(ctx, cx + bx, baseY - 12, 2, 3, '#FFFDF8');
    px(ctx, cx + bx, baseY - 15, 2, 1, '#D6453A'); // crisp red foil cap
  }
  for (let i = 0; i < visibleSpoiled && slot < 3; i++, slot++) {
    const bx = bottleOffsets[slot];
    px(ctx, cx + bx, baseY - 14, 2, 5, '#C4CF9B');
    px(ctx, cx + bx, baseY - 12, 2, 3, '#B7C964'); // curdled olive-yellow spoiled tint
    px(ctx, cx + bx, baseY - 15, 2, 1, '#7E8C3B');
  }

  if (hasSpoiled) {
    // Rising green pixel stink wisps so spoilage is clearly visible at the doorstep
    for (let s = 0; s < 2; s++) {
      const cycle = (timeSec * 1.4 + s * 0.5) % 1;
      const sy = Math.round(baseY - 16 - cycle * 7);
      const sx = cx - 2 + s * 4 + Math.round(Math.sin(timeSec * 5 + s) * 1);
      px(ctx, sx, sy, 1, 2, 'rgba(138, 179, 64, 0.85)');
    }
  }
}

function drawStreetLamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number,
  lit: boolean
) {
  // Ground shadow
  fillPixelBlob(ctx, cx, baseY - 1, 6, 3, 'rgba(18, 16, 14, 0.34)');

  // Stepped octagonal cast-iron pedestal base (baseY - 10 .. baseY)
  px(ctx, cx - 4, baseY - 4, 8, 4, '#1B1E26');
  px(ctx, cx - 3, baseY - 3, 6, 2, '#343946');
  px(ctx, cx - 3, baseY - 3, 2, 2, '#5B657A');
  px(ctx, cx - 3, baseY - 9, 6, 6, '#1B1E26');
  px(ctx, cx - 2, baseY - 8, 4, 4, '#2F3440');
  px(ctx, cx - 2, baseY - 8, 1, 4, '#6C7790');
  px(ctx, cx - 3, baseY - 10, 6, 2, '#4A5264');
  px(ctx, cx, baseY - 7, 1, 2, '#D4A24B'); // brass crest rivet

  // Fluted iron column & mid-shaft decorative collar ring
  px(ctx, cx - 2, baseY - 30, 4, 21, '#1B1E26');
  px(ctx, cx - 1, baseY - 29, 2, 19, '#323846');
  px(ctx, cx - 1, baseY - 29, 1, 19, '#646F88');
  px(ctx, cx - 2, baseY - 18, 4, 2, '#4A5264');
  px(ctx, cx - 1, baseY - 18, 2, 1, '#8A96B0');

  // Symmetrical S-scroll wrought-iron crossbar & twin hanging flower baskets
  px(ctx, cx - 8, baseY - 29, 16, 2, '#21252F');
  px(ctx, cx - 7, baseY - 29, 14, 1, '#586278');
  px(ctx, cx - 5, baseY - 27, 2, 2, '#2B303C');
  px(ctx, cx + 3, baseY - 27, 2, 2, '#2B303C');
  px(ctx, cx - 3, baseY - 26, 2, 1, '#4A5264');
  px(ctx, cx + 1, baseY - 26, 2, 1, '#4A5264');
  // Left flower basket (pink & gold blossoms)
  px(ctx, cx - 7, baseY - 27, 1, 2, '#343946');
  px(ctx, cx - 9, baseY - 25, 5, 3, '#4E7F3E');
  px(ctx, cx - 8, baseY - 23, 3, 2, '#8F5630');
  px(ctx, cx - 9, baseY - 25, 2, 1, '#F69AB0');
  px(ctx, cx - 6, baseY - 24, 1, 1, '#FFE678');
  // Right flower basket (lavender & cream blossoms)
  px(ctx, cx + 6, baseY - 27, 1, 2, '#343946');
  px(ctx, cx + 4, baseY - 25, 5, 3, '#4E7F3E');
  px(ctx, cx + 5, baseY - 23, 3, 2, '#8F5630');
  px(ctx, cx + 5, baseY - 25, 2, 1, '#C8B0F2');
  px(ctx, cx + 8, baseY - 24, 1, 1, '#FFF3D4');

  // Molded lantern gallery & tapered hexagonal leaded-glass cage (baseY - 40 .. baseY - 30)
  px(ctx, cx - 4, baseY - 31, 8, 2, '#1E222B');
  px(ctx, cx - 3, baseY - 31, 6, 1, '#5E687E');
  const glassBase = lit ? '#FFD35E' : '#96BDCF';
  const glassHi = lit ? '#FFFCE2' : '#D2EDF7';
  const glassMid = lit ? '#FFAD3B' : '#779FB2';
  // Tapered flared lantern glass silhouette (wider upper rim)
  drawOutlinedRect(ctx, cx - 5, baseY - 36, 10, 5, glassBase, '#1E222B');
  drawOutlinedRect(ctx, cx - 6, baseY - 40, 12, 5, glassBase, '#1E222B');
  px(ctx, cx - 4, baseY - 39, 3, 6, glassHi);
  px(ctx, cx + 2, baseY - 39, 3, 6, glassMid);
  // Crisp vertical iron lantern mullions
  px(ctx, cx - 2, baseY - 39, 1, 7, '#232833');
  px(ctx, cx + 1, baseY - 39, 1, 7, '#232833');
  if (lit) {
    const flicker = Math.sin(timeSec * 5.8 + cx * 0.1) > -0.2;
    px(ctx, cx - 2, baseY - 38, 4, 5, flicker ? '#FFFCE0' : '#FFE47D');
    px(ctx, cx - 1, baseY - 37, 2, 3, '#FFFFFF');
  }

  // Two-tiered verdigris-copper & iron pagoda cap + gleaming brass finial spire
  px(ctx, cx - 7, baseY - 42, 14, 2, '#1B1E26');
  px(ctx, cx - 6, baseY - 42, 12, 1, '#587872');
  px(ctx, cx - 5, baseY - 44, 10, 2, '#2B303C');
  px(ctx, cx - 4, baseY - 44, 8, 1, '#6C8F87');
  px(ctx, cx - 2, baseY - 45, 4, 1, '#5B657A');
  px(ctx, cx - 1, baseY - 47, 2, 2, '#D9A84E');
  px(ctx, cx, baseY - 48, 1, 1, '#FFF2B2');
}

function drawStreetBench(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  fillPixelBlob(ctx, cx, baseY - 1, 14, 3, 'rgba(20, 16, 12, 0.30)');
  // Curved wrought-iron legs & scrolled armrests
  px(ctx, cx - 12, baseY - 10, 2, 10, '#252830');
  px(ctx, cx + 10, baseY - 10, 2, 10, '#252830');
  px(ctx, cx - 13, baseY - 9, 3, 2, '#4A5161');
  px(ctx, cx + 10, baseY - 9, 3, 2, '#4A5161');
  // Dual-slat sculpted cedar backrest with iron rivets
  drawOutlinedRect(ctx, cx - 12, baseY - 14, 24, 6, '#9B5B2E', '#3A1D0C');
  px(ctx, cx - 11, baseY - 13, 22, 1, '#C9834D');
  px(ctx, cx - 11, baseY - 11, 22, 1, '#6E3C1C');
  px(ctx, cx - 11, baseY - 10, 22, 1, '#B36D3B');
  // Slatted seat
  drawOutlinedRect(ctx, cx - 13, baseY - 8, 26, 4, '#8A4E24', '#3A1D0C');
  px(ctx, cx - 12, baseY - 7, 24, 1, '#BE7643');
  px(ctx, cx - 8, baseY - 13, 1, 4, '#4C5363');
  px(ctx, cx + 7, baseY - 13, 1, 4, '#4C5363');
}

function drawStreetSignpost(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  fillPixelBlob(ctx, cx, baseY - 1, 6, 3, 'rgba(20, 18, 14, 0.32)');
  // Mossy cobble collar stones around post foot
  px(ctx, cx - 4, baseY - 3, 8, 3, '#6F685F');
  px(ctx, cx - 3, baseY - 3, 6, 1, '#9E9689');
  px(ctx, cx - 4, baseY - 2, 2, 1, '#588840');
  // Chamfered cedar timber post
  drawOutlinedRect(ctx, cx - 2, baseY - 25, 4, 23, '#7D4722', '#381C0C');
  px(ctx, cx - 1, baseY - 24, 1, 21, '#AE6B3A');
  px(ctx, cx - 3, baseY - 26, 6, 2, '#593016');
  px(ctx, cx - 2, baseY - 26, 4, 1, '#CF8C54');
  // Top pointed directional arrow board ("东 · 市集")
  drawOutlinedRect(ctx, cx - 7, baseY - 23, 16, 6, '#BD7F47', '#381C0C');
  px(ctx, cx + 9, baseY - 22, 2, 4, '#381C0C');
  px(ctx, cx + 8, baseY - 21, 2, 2, '#BD7F47');
  px(ctx, cx - 6, baseY - 22, 13, 1, '#DFA368');
  // Hand-carved pixel lettering dashes
  px(ctx, cx - 5, baseY - 20, 2, 1, '#4A240E');
  px(ctx, cx - 2, baseY - 20, 1, 1, '#4A240E');
  px(ctx, cx + 2, baseY - 20, 2, 1, '#4A240E');
  px(ctx, cx + 5, baseY - 20, 2, 1, '#4A240E');
  px(ctx, cx, baseY - 21, 1, 2, '#D4A44A'); // brass bolt
  // Lower pointed directional arrow board ("西 · 山道")
  drawOutlinedRect(ctx, cx - 10, baseY - 15, 16, 6, '#A66A38', '#381C0C');
  px(ctx, cx - 12, baseY - 14, 2, 4, '#381C0C');
  px(ctx, cx - 11, baseY - 13, 2, 2, '#A66A38');
  px(ctx, cx - 8, baseY - 14, 12, 1, '#CC8E53');
  px(ctx, cx - 7, baseY - 12, 2, 1, '#4A240E');
  px(ctx, cx - 4, baseY - 12, 1, 1, '#4A240E');
  px(ctx, cx + 2, baseY - 12, 2, 1, '#4A240E');
  px(ctx, cx, baseY - 13, 1, 2, '#D4A44A');
}

function drawStreetEastSouthDirtPath(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  pastureHighlighted: boolean
) {
  // Small packed-earth dirt path leading south toward Dad's pasture (x: 114..142, y: 151..192)
  px(ctx, 113, 151, 30, 41, '#54402E');
  px(ctx, 115, 151, 26, 41, '#7D6045');
  px(ctx, 118, 151, 20, 41, '#917152');
  // Worn lighter center tread, small pebbles & grassy border tufts
  for (let py = 154; py < 192; py += 6) {
    const wobble = ((py * 7) % 5) - 2;
    px(ctx, 122 + wobble, py, 12, 3, '#9E7D5C');
    px(ctx, 116 + (py % 4), py + 2, 2, 1, '#664E38');
    px(ctx, 136 - (py % 3), py + 1, 2, 1, '#B39370');
  }
  for (let gy = 166; gy < 190; gy += 8) {
    fillPixelBlob(ctx, 113, gy, 3, 2, '#4E7A38');
    fillPixelBlob(ctx, 143, gy + 3, 3, 2, '#4E7A38');
    px(ctx, 114, gy - 1, 1, 1, '#79AC54');
    px(ctx, 142, gy + 2, 1, 1, '#79AC54');
  }

  // Subtle downward chevron cue on the dirt path
  const pulse = Math.round(Math.sin(timeSec * 3.8) * 1.5);
  const ay = 180 + pulse;
  const arrowBg = pastureHighlighted ? '#FFE47D' : '#F4DFB6';
  const outline = '#3B1E0D';
  px(ctx, 123, ay - 3, 10, 2, outline);
  px(ctx, 124, ay - 1, 8, 2, outline);
  px(ctx, 125, ay + 1, 6, 2, outline);
  px(ctx, 127, ay + 3, 2, 2, outline);

  px(ctx, 124, ay - 2, 8, 1, arrowBg);
  px(ctx, 125, ay - 1, 6, 2, arrowBg);
  px(ctx, 126, ay + 1, 4, 1, arrowBg);
  px(ctx, 127, ay + 2, 2, 1, arrowBg);
}

function drawBalustradeSpan(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  pierPositions: number[],
  lit: boolean
) {
  const spanW = endX - startX;
  // Deep shaded hedge backing behind open stone balusters
  px(ctx, startX, 155, spanW, 10, '#203C20');
  px(ctx, startX, 156, spanW, 3, '#345E32');
  px(ctx, startX, 157, spanW, 1, '#4C8245');

  // Sculpted hourglass vase-profile stone balusters spaced every 5px
  for (let bx = startX + 2; bx < endX - 2; bx += 5) {
    // Base & upper plinth blocks
    px(ctx, bx, 156, 3, 1, '#9E968A');
    px(ctx, bx, 161, 3, 1, '#8C8479');
    // Narrow waist & turned stone belly
    px(ctx, bx + 1, 157, 2, 4, '#4E4841');
    px(ctx, bx + 1, 157, 1, 4, '#BDB5A8');
    px(ctx, bx, 158, 3, 2, '#9C9488');
    px(ctx, bx + 1, 158, 1, 2, '#DDD5C7');
    px(ctx, bx + 2, 159, 1, 1, '#6C655D');
  }

  // Lower dressed granite curb plinth (y: 162..167)
  px(ctx, startX, 162, spanW, 5, '#423C36');
  px(ctx, startX, 162, spanW, 3, '#8B8379');
  px(ctx, startX, 162, spanW, 1, '#B3ABA0');
  for (let jx = startX + 8; jx < endX - 4; jx += 12) {
    px(ctx, jx, 163, 1, 3, '#575049');
  }
  // Occasional ivy/moss creeping across lower coping plinth
  for (let ix = startX + 18; ix < endX - 10; ix += 34) {
    px(ctx, ix, 162, 4, 2, '#477B3A');
    px(ctx, ix + 1, 161, 2, 1, '#6AA652');
  }

  // Top beveled limestone coping handrail (y: 153..156)
  px(ctx, startX, 153, spanW, 4, '#3F3A34');
  px(ctx, startX, 153, spanW, 3, '#B3ABA0');
  px(ctx, startX, 153, spanW, 1, '#DDD5C8');
  for (let jx = startX + 12; jx < endX - 4; jx += 16) {
    px(ctx, jx, 153, 1, 3, '#696259');
  }

  // Ornate carved stone piers with alternating flower urns & pier lanterns
  for (let i = 0; i < pierPositions.length; i++) {
    const pxX = pierPositions[i];
    px(ctx, pxX - 1, 166, 12, 3, 'rgba(18, 22, 16, 0.30)');
    drawOutlinedRect(ctx, pxX, 151, 10, 16, '#9B9388', '#3B3631');
    px(ctx, pxX + 2, 154, 6, 10, '#7B7369');
    px(ctx, pxX + 3, 155, 4, 8, '#B0A89C');
    px(ctx, pxX + 4, 158, 2, 2, '#857D73'); // carved pier rosette dot
    // Molded pier cornice cap
    px(ctx, pxX - 1, 149, 12, 3, '#3B3631');
    px(ctx, pxX, 150, 10, 2, '#C7BFB2');
    px(ctx, pxX + 1, 150, 8, 1, '#E4DCD0');

    if (i % 2 === 0) {
      // Pedestal terracotta flower urn overflowing with trailing ivy & blossoms
      px(ctx, pxX + 3, 148, 4, 2, '#8A482E');
      drawOutlinedRect(ctx, pxX + 2, 144, 6, 5, '#B06241', '#3E2014');
      px(ctx, pxX + 3, 145, 2, 3, '#CE7D58');
      px(ctx, pxX + 1, 143, 8, 2, '#4A7F3C');
      px(ctx, pxX + 1, 145, 1, 2, '#5F9A4B'); // trailing vine leaf
      px(ctx, pxX + 2, 142, 2, 1, '#F69AB0');
      px(ctx, pxX + 5, 142, 2, 1, '#FFE678');
      px(ctx, pxX + 4, 143, 1, 1, '#FFF6DA');
    } else {
      // Tapered wrought-iron pier lantern
      px(ctx, pxX + 3, 148, 4, 2, '#22252D');
      drawOutlinedRect(ctx, pxX + 3, 143, 4, 5, lit ? '#FFE47D' : '#9EC2CF', '#22252D');
      if (lit) {
        px(ctx, pxX + 4, 144, 2, 3, '#FFFCE2');
      }
      px(ctx, pxX + 2, 142, 6, 2, '#22252D');
      px(ctx, pxX + 3, 142, 4, 1, '#586278');
      px(ctx, pxX + 4, 141, 2, 1, '#D6A44B');
    }
  }
}

function drawStreetSouthBalustrade(
  ctx: CanvasRenderingContext2D,
  hasSouthDirtPath = false,
  lit = false
) {
  if (!hasSouthDirtPath) {
    drawBalustradeSpan(ctx, 0, VIRTUAL_WIDTH, [8, 40, 72, 104, 136, 168, 200, 232], lit);
    for (let bx = 16; bx < VIRTUAL_WIDTH; bx += 24) {
      drawShrubCluster(ctx, bx, 179, 11, 5, bx % 48 === 16);
      drawShrubCluster(ctx, bx + 10, 185, 8, 4, bx % 48 !== 16);
    }
    return;
  }

  // Left & Right carved stone balustrades framing the central pasture gate gap (x: 108..148)
  drawBalustradeSpan(ctx, 0, 108, [8, 38, 68, 98], lit);
  drawBalustradeSpan(ctx, 148, VIRTUAL_WIDTH, [148, 178, 208, 238], lit);

  // Lush layered flowering shrubs along left & right south grass verge
  for (const bx of [16, 44, 72, 96, 160, 188, 216, 240]) {
    drawShrubCluster(ctx, bx, 179, 11, 5, bx === 16 || bx === 72 || bx === 160 || bx === 216);
  }
}

export function drawStreetLaneExitMarker(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  timeSec: number,
  highlighted: boolean
) {
  const pulse = Math.round(Math.sin(timeSec * 3.8) * 1.5);
  const cx = side === 'right' ? 245 + pulse : 11 - pulse;
  const cy = 108;

  // Flanking carved stone street bollards on the lane edges
  const bx = side === 'right' ? 246 : 4;
  for (const by of [76, 140]) {
    px(ctx, bx, by + 4, 6, 3, 'rgba(20, 18, 14, 0.30)');
    drawOutlinedRect(ctx, bx, by - 4, 6, 9, '#938A7F', '#3E3933');
    px(ctx, bx + 1, by - 3, 4, 2, '#BDB4A8');
    px(ctx, bx + 1, by, 4, 1, '#6E675E');
  }

  // Subtle inlaid cobblestone chevron & floating directional arrow
  const arrowBg = highlighted ? '#FFE47D' : '#F4DFB6';
  const outline = '#3B1E0D';
  if (side === 'right') {
    px(ctx, cx - 4, cy - 5, 2, 10, outline);
    px(ctx, cx - 2, cy - 4, 2, 8, outline);
    px(ctx, cx, cy - 3, 2, 6, outline);
    px(ctx, cx + 2, cy - 1, 2, 2, outline);

    px(ctx, cx - 3, cy - 4, 1, 8, arrowBg);
    px(ctx, cx - 2, cy - 3, 2, 6, arrowBg);
    px(ctx, cx, cy - 2, 1, 4, arrowBg);
    px(ctx, cx + 1, cy - 1, 1, 2, arrowBg);
  } else {
    px(ctx, cx + 2, cy - 5, 2, 10, outline);
    px(ctx, cx, cy - 4, 2, 8, outline);
    px(ctx, cx - 2, cy - 3, 2, 6, outline);
    px(ctx, cx - 4, cy - 1, 2, 2, outline);

    px(ctx, cx + 2, cy - 4, 1, 8, arrowBg);
    px(ctx, cx, cy - 3, 2, 6, arrowBg);
    px(ctx, cx - 1, cy - 2, 1, 4, arrowBg);
    px(ctx, cx - 2, cy - 1, 1, 2, arrowBg);
  }
}

function drawStreetHiresBackdropDetails(
  ctx: CanvasRenderingContext2D,
  variant: 'street' | 'street_east',
  timeSec: number
) {
  drawCachedLayer(
    ctx,
    `street_hires_details_${variant}`,
    HIRES_WIDTH,
    HIRES_HEIGHT,
    'v1',
    (offCtx) => {
      // Native 512x384 crisp sub-pixel detailing over cobblestones, eaves & shop windows
      const p = (x: number, y: number, w: number, h: number, c: string) => {
        offCtx.fillStyle = c;
        offCtx.fillRect(x, y, w, h);
      };

  // Fine cobblestone micro-bevels & mortar sparkle across the avenue (y: 142..298 in 512x384)
  const cobbleWidths = [11, 8, 13, 9, 12, 7, 10, 14, 9, 11, 8, 12];
  for (let row = 0; row < 10; row++) {
    const sy = (71 + row * 8) * 2;
    const isCrown = row >= 3 && row <= 6;
    let sx = -((row * 5) % 9);
    let colIdx = 0;
    while (sx < VIRTUAL_WIDTH) {
      const seed = row * 31 + colIdx * 17;
      const cw = cobbleWidths[(row * 5 + colIdx) % cobbleWidths.length];
      const sw = cw - 1;
      const hx = sx * 2;
      const hw = sw * 2;
      if (hw >= 10) {
        p(hx + 3, sy + 1, hw - 7, 1, isCrown ? 'rgba(244, 232, 208, 0.36)' : 'rgba(220, 206, 184, 0.28)');
        if (seed % 4 === 0) {
          p(hx + 4, sy + 9, hw - 8, 1, 'rgba(34, 26, 20, 0.28)');
        }
        if (seed % 9 === 0) {
          p(hx + 7, sy + 5, 2, 1, 'rgba(255, 248, 224, 0.42)');
        }
      }
      sx += cw;
      colIdx++;
    }
  }

  // Fine mortar joints along north sidewalk slabs (y: 102..130 in 512x384)
  for (let gx = 12; gx < HIRES_WIDTH - 8; gx += 28) {
    p(gx, 102, 1, 10, 'rgba(64, 52, 42, 0.28)');
    p(gx + 14, 116, 1, 10, 'rgba(64, 52, 42, 0.28)');
  }

  if (variant === 'street') {
    // Tea House shingled roof crisp sub-pixel highlights & "茶" plaque border
    for (let ry = 14; ry < 44; ry += 6) {
      p(26, ry, 192, 1, 'rgba(220, 170, 134, 0.22)');
    }
    // Diagonal glass pane reflections in Tea House bow & casement windows
    p(54, 62, 1, 12, 'rgba(255, 255, 255, 0.48)');
    p(80, 62, 1, 12, 'rgba(255, 255, 255, 0.42)');
    p(186, 64, 1, 10, 'rgba(255, 255, 255, 0.45)');
    // Bakery scalloped awning highlights & pastry showcase glass sheen
    p(348, 63, 1, 14, 'rgba(255, 255, 255, 0.46)');
    p(378, 63, 1, 14, 'rgba(255, 255, 255, 0.40)');
    // Bakery door brass kickplate & arched frame accent
    p(432, 99, 24, 2, '#D9AF52');
    p(436, 63, 1, 12, 'rgba(255, 255, 255, 0.45)');
  } else {
    // Florist conservatory glasshouse transom & hanging botanical leaf plaque above Florist doorway (x: 174..198 in 512x384)
    p(172, 48, 28, 8, '#2B4232');
    p(174, 50, 24, 5, '#8ED3E6');
    p(176, 51, 8, 2, '#DDF6FF');
    p(185, 50, 2, 5, '#2B4232');
    p(192, 51, 4, 2, '#DDF6FF');
    // Tiny hanging greenhouse leaf emblem beside florist doorway
    p(168, 49, 4, 2, '#252830');
    p(162, 51, 11, 11, '#365E42');
    p(164, 53, 7, 7, '#64B370');
    p(166, 55, 3, 3, '#D8F5A8');

    // Bookshop & Post Office doorway open-book crest & awning specular trim (x: 466..494 in 512x384)
    p(466, 46, 28, 7, '#222833');
    p(468, 48, 24, 4, '#3B5673');
    p(474, 49, 12, 2, '#F4E8D2');
    // Mini golden open-book medallion on bookshop doorway lintel
    p(474, 54, 12, 6, '#3B1D0D');
    p(475, 55, 5, 4, '#FFF6DA');
    p(480, 55, 5, 4, '#EFE0B8');
    p(479, 55, 2, 4, '#8A5226');

    // Crisp specular glass glints on Bookshop showcase & Florist window
    p(54, 62, 1, 12, 'rgba(255, 255, 255, 0.46)');
        p(402, 54, 1, 12, 'rgba(255, 255, 255, 0.46)');
        p(424, 54, 1, 12, 'rgba(255, 255, 255, 0.42)');
      }
    }
  );

  if (variant === 'street_east') {
    // Town Plaza mosaic inner stone ring bevel at native 512x384
    const pulse = Math.sin(timeSec * 3.5) > 0 ? 1 : 0;
    ctx.fillStyle = 'rgba(255, 246, 210, 0.35)';
    ctx.fillRect(292 + pulse, 152, 4, 1);
  }
}

export function renderStreetScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: StreetInteractId | null,
  timeSec: number,
  env: OutdoorEnvState = {
    timeOfDay: 'afternoon',
    weather: 'sunny',
    dayProgress: 0.35,
  },
  milkBoxStatus: StreetMilkBoxRenderStatus = { freshCount: 0, spoiledCount: 0 }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HIRES_WIDTH, HIRES_HEIGHT);

  const streetLight = getSmoothLightingSnapshot(
    {
      timeOfDay: env.timeOfDay,
      weather: env.weather,
      dayProgress: env.dayProgress ?? (env.timeOfDay === 'morning' ? 0.1 : env.timeOfDay === 'afternoon' ? 0.35 : env.timeOfDay === 'sunset' ? 0.62 : 0.88),
    },
    timeSec
  );

  ctx.save();
  ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);

  drawStreetCobblestoneGround(ctx, 'street', timeSec);
  // Subtle earthen verge & mountain moss edge along western pass toward mountain_trail
  px(ctx, 0, 69, 9, 82, '#826C52');
  px(ctx, 0, 69, 4, 82, '#6A5B44');
  px(ctx, 2, 74, 3, 2, '#537D3B');
  px(ctx, 1, 141, 4, 2, '#537D3B');

  drawOutdoorRainPuddles(ctx, 'street', player, env, timeSec);
  drawOutdoorSkyBirdShadows(ctx, 'street', env, timeSec);
  drawStreetTeaHouseFacade(ctx, env, timeSec);
  drawStreetShopfront(ctx, env, timeSec);
  drawStreetLaneExitMarker(ctx, 'left', timeSec, nearTargetId === 'west_mountain');
  drawStreetLaneExitMarker(ctx, 'right', timeSec, nearTargetId === 'east_street');
  ctx.restore();

  // Native 512x384 high-pixel ground & facade refinements
  drawStreetHiresBackdropDetails(ctx, 'street', timeSec);

  ctx.save();
  ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);

  const isLampLit = streetLight.warmEveningFactor > 0.25 || env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
  const props: Array<{ y: number; draw: () => void }> = [
    {
      y: 60,
      draw: () => drawStreetMilkCrate(ctx, 106, 60, timeSec, milkBoxStatus),
    },
    {
      y: 60,
      draw: () => drawStreetLamp(ctx, 140, 60, timeSec, isLampLit),
    },
    {
      y: 61,
      draw: () => drawStreetBench(ctx, 197, 61),
    },
    {
      y: 146,
      draw: () => drawStreetSignpost(ctx, 34, 146),
    },
    {
      y: 166,
      draw: () => drawStreetSouthBalustrade(ctx, false, isLampLit),
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => drawPlayer(ctx, player, timeSec),
    },
  ];
  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  drawOutdoorSkyBirds(ctx, env, timeSec);
  drawParticles(ctx, particles);
  drawCourtyardWeatherAndTime(ctx, env, timeSec, 'street');

  if (streetLight.warmEveningFactor > 0.03) {
    const glowStrength = streetLight.warmEveningFactor;
    drawRadialGlowSprite(
      ctx,
      140,
      26,
      48,
      [
        { offset: 0, r: 255, g: 224, b: 128, a: 0.36 },
        { offset: 1, r: 255, g: 190, b: 80, a: 0 },
      ],
      glowStrength,
      2
    );
    drawRadialGlowSprite(
      ctx,
      140,
      64,
      24,
      [
        { offset: 0, r: 255, g: 212, b: 114, a: 0.24 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      glowStrength,
      2
    );
    drawRadialGlowSprite(
      ctx,
      86,
      36,
      34,
      [
        { offset: 0, r: 255, g: 214, b: 118, a: 0.32 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      glowStrength,
      2
    );
    drawRadialGlowSprite(
      ctx,
      188,
      36,
      32,
      [
        { offset: 0, r: 255, g: 206, b: 110, a: 0.28 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      glowStrength,
      2
    );
    drawRadialGlowSprite(
      ctx,
      36,
      38,
      22,
      [
        { offset: 0, r: 255, g: 206, b: 108, a: 0.22 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      glowStrength,
      2,
      0,
      -2
    );
    for (const pierX of [45, 109, 173, 237]) {
      drawRadialGlowSprite(
        ctx,
        pierX,
        145,
        18,
        [
          { offset: 0, r: 255, g: 218, b: 122, a: 0.26 },
          { offset: 1, r: 255, g: 180, b: 74, a: 0 },
        ],
        glowStrength,
        1
      );
    }
  }

  if (nearTargetId) {
    const spot = STREET_INTERACTABLES.find((s) => s.id === nearTargetId);
    if (spot) {
      drawPromptBubble(
        ctx,
        spot.x * TILE_SIZE,
        spot.y * TILE_SIZE + spot.promptYOffset,
        timeSec
      );
    }
  }

  ctx.restore();
}

function drawStreetEastBuildings(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> & Partial<Pick<CabinState, 'dayProgress'>>,
  timeSec = 0
) {
  const light = getSmoothLightingSnapshot(
    {
      timeOfDay: env.timeOfDay,
      weather: env.weather,
      dayProgress: env.dayProgress ?? (env.timeOfDay === 'morning' ? 0.1 : env.timeOfDay === 'afternoon' ? 0.35 : env.timeOfDay === 'sunset' ? 0.62 : 0.88),
    },
    timeSec
  );
  const glass = rgbStr(
    mixPhaseRgb(light.weights, [196, 232, 244], [188, 226, 240], [255, 202, 116], [255, 218, 126])
  );
  const glassHi = rgbStr(
    mixPhaseRgb(light.weights, [238, 250, 255], [234, 248, 255], [255, 238, 188], [255, 244, 204])
  );
  const warmGlow = light.warmEveningFactor;

  // --- 1. Left Cottage: Botanical Florist & Apothecary (x: 16..104, y: 0..53) ---
  px(ctx, 15, 52, 91, 4, 'rgba(24, 16, 10, 0.28)');
  px(ctx, 18, 22, 86, 31, '#3B1D0D');
  px(ctx, 20, 23, 82, 26, '#F4E8D2');
  px(ctx, 20, 23, 82, 3, '#D8C7A8');
  // Stone corner quoins & half-timber beams
  for (let qy = 24; qy < 49; qy += 5) {
    px(ctx, 19, qy, 4, 4, (qy / 5) % 2 === 0 ? '#9D9589' : '#857E74');
    px(ctx, 99, qy, 4, 4, (qy / 5) % 2 === 0 ? '#9D9589' : '#857E74');
    px(ctx, 20, qy, 2, 1, '#BEB6A9');
    px(ctx, 100, qy, 2, 1, '#BEB6A9');
  }
  px(ctx, 41, 23, 2, 26, '#5D3118');
  px(ctx, 84, 23, 2, 26, '#5D3118');
  // Cobblestone plinth
  px(ctx, 18, 49, 86, 4, '#5A544D');
  for (let sx = 20; sx < 102; sx += 7) {
    px(ctx, sx, 50, 6, 2, (sx / 7) % 2 === 0 ? '#8E887E' : '#7A746B');
  }

  // Left Casement Window (x: 24..37) + Shutters (completely clear of Flower Stall x: 41..87!)
  drawOutlinedRect(ctx, 22, 28, 3, 13, '#4E7657', '#233827');
  drawOutlinedRect(ctx, 37, 28, 3, 13, '#4E7657', '#233827');
  drawOutlinedRect(ctx, 24, 28, 14, 13, '#4B2814', '#2A1308');
  px(ctx, 26, 30, 10, 9, glass);
  px(ctx, 27, 31, 3, 3, glassHi);
  px(ctx, 26, 30, 2, 6, '#F7E7CE');
  px(ctx, 34, 30, 2, 6, '#F7E7CE');
  px(ctx, 30, 30, 2, 9, '#5C3016');
  px(ctx, 26, 34, 10, 1, '#5C3016');
  drawOutlinedRect(ctx, 23, 41, 16, 4, '#8B5027', '#381B0C');
  px(ctx, 24, 39, 14, 2, '#4A7C3D');
  px(ctx, 25, 39, 2, 1, '#F69AB0');
  px(ctx, 30, 38, 2, 2, '#FFE678');
  px(ctx, 35, 39, 2, 1, '#F69AB0');

  // Center Upper Blossom Signboard & Climbing Rose Trellis peeking above Flower Stall (x: 45..81, y: 23..32)
  drawOutlinedRect(ctx, 54, 24, 18, 6, '#DFB16E', '#3B1D0D');
  px(ctx, 56, 26, 3, 2, '#EC6B82');
  px(ctx, 61, 26, 7, 1, '#5E3016');
  px(ctx, 61, 28, 5, 1, '#7D4624');
  for (const [rx, ry, rc] of [
    [46, 25, '#EC6B82'],
    [50, 28, '#FFE678'],
    [74, 26, '#F6A4B8'],
    [79, 28, '#EC6B82'],
  ] as const) {
    px(ctx, rx - 1, ry, 3, 3, '#447638');
    px(ctx, rx, ry, 2, 2, rc);
  }

  // Right Paneled Florist Cottage Doorway & Wall Lantern (x: 87..99, completely clear of Flower Stall!)
  px(ctx, 87, 28, 12, 24, '#3B1D0D');
  px(ctx, 88, 29, 10, 22, '#517A5A');
  px(ctx, 90, 31, 6, 7, glass);
  px(ctx, 91, 32, 2, 2, glassHi);
  px(ctx, 92, 31, 1, 7, '#35543C');
  // Mini flower wreath on door
  px(ctx, 91, 41, 4, 4, '#3F7236');
  px(ctx, 92, 42, 2, 2, '#F69AB0');
  px(ctx, 89, 43, 1, 2, '#F2C94C'); // brass handle
  px(ctx, 86, 52, 14, 3, '#9E968B');
  // Iron wall sconce beside florist door
  const florFlicker = Math.sin(timeSec * 5.4 + 0.6) > 0 ? '#FFE98E' : '#FFC654';
  px(ctx, 84, 30, 3, 5, '#252830');
  px(ctx, 85, 31, 1, 3, warmGlow > 0.2 ? florFlicker : '#EFE2C4');

  // Slate-Blue Shingle Roof + Chimney + Peaked Dormer Gable
  drawOutlinedRect(ctx, 22, 1, 8, 10, '#787269', '#322F2B');
  px(ctx, 21, 0, 10, 2, '#494540');
  px(ctx, 14, 2, 94, 21, '#272D36');
  px(ctx, 16, 3, 90, 18, '#4D5C6E');
  px(ctx, 15, 2, 92, 2, '#7B8DA3');
  for (let ry = 5; ry < 21; ry += 4) {
    px(ctx, 16, ry, 90, 1, '#36414F');
    px(ctx, 16, ry + 1, 90, 1, '#63768C');
    const shift = ((ry - 5) / 4) % 2 === 0 ? 0 : 4;
    for (let tx = 18 + shift; tx < 104; tx += 7) {
      px(ctx, tx, ry + 1, 1, 2, '#2F3845');
    }
  }
  px(ctx, 38, 11, 5, 2, '#537D3B');
  px(ctx, 14, 20, 94, 2, '#9C623E');
  px(ctx, 14, 22, 94, 2, '#24140C');

  // Peaked Florist Dormer Gable at cx=60
  for (let gy = 0; gy <= 14; gy++) {
    const hw = Math.min(14, gy + 2);
    px(ctx, 60 - hw, 6 + gy, hw * 2, 1, '#32190C');
    if (gy >= 2 && hw > 2) {
      px(ctx, 60 - hw + 2, 6 + gy, (hw - 2) * 2, 1, '#F2E5CE');
    }
  }
  px(ctx, 59, 4, 2, 3, '#DFB154');
  drawOutlinedRect(ctx, 56, 12, 8, 7, glass, '#3B1D0D');
  px(ctx, 59, 12, 2, 7, '#5C3016');

  // --- 2. Center Plaza Stone Arcade Wall & Elevated Sundial Pediment (x: 104..192, y: 12..53) ---
  px(ctx, 104, 24, 88, 29, '#46423D');
  px(ctx, 104, 26, 88, 25, '#8F897F');
  for (let cy = 27; cy < 50; cy += 5) {
    const shift = ((cy - 27) / 5) % 2 === 0 ? 0 : 5;
    for (let cx = 105 + shift; cx < 190; cx += 10) {
      px(ctx, cx, cy, 9, 4, (cx + cy) % 3 === 0 ? '#9F998E' : '#847E75');
      px(ctx, cx + 1, cy, 7, 1, '#B6AFA4');
    }
  }
  // Molded ashlar coping balustrade on top of arcade wall
  px(ctx, 104, 23, 88, 3, '#58534C');
  px(ctx, 104, 23, 88, 2, '#BDB6AA');
  px(ctx, 104, 23, 88, 1, '#D8D1C5');

  // Lush cypress & flowering shrubs peeking behind arcade wall
  fillPixelBlob(ctx, 120, 19, 13, 6, '#2A552E');
  fillPixelBlob(ctx, 119, 17, 9, 4, '#4B8643');
  fillPixelBlob(ctx, 175, 19, 13, 6, '#2A552E');
  fillPixelBlob(ctx, 174, 17, 9, 4, '#4F8F47');

  // Flanking arched iron-grille garden alcoves (cx=120, cx=176)
  for (const ax of [114, 170]) {
    px(ctx, ax, 31, 12, 18, '#4F4B45');
    px(ctx, ax + 2, 33, 8, 14, '#2B4229');
    px(ctx, ax + 4, 34, 1, 12, '#626875');
    px(ctx, ax + 7, 34, 1, 12, '#626875');
    px(ctx, ax + 2, 30, 8, 2, '#C7C0B4');
  }

  // Elevated Town Sundial & Crest Arch Pediment rising cleanly above the fountain spray (cx=148, y: 12..34)
  drawOutlinedRect(ctx, 135, 14, 26, 17, '#A69F94', '#3D3934');
  px(ctx, 137, 12, 22, 3, '#58534C');
  px(ctx, 138, 12, 20, 2, '#CFC8BC');
  px(ctx, 146, 10, 4, 2, '#DFB154'); // bronze crest finial
  fillPixelBlob(ctx, 148, 22, 6, 6, '#7A5626');
  fillPixelBlob(ctx, 148, 22, 5, 5, '#E4BC5D');
  px(ctx, 147, 19, 2, 4, '#5A3810');
  px(ctx, 148, 22, 3, 1, '#5A3810');
  // Recessed stone arch backdrop below sundial behind fountain column
  drawOutlinedRect(ctx, 138, 31, 20, 18, '#787269', '#423E39');
  px(ctx, 140, 33, 16, 14, '#8A837A');

  // Climbing wisteria vines & blossoms along wall
  for (const [vx, vy] of [
    [108, 26],
    [130, 27],
    [164, 27],
    [186, 26],
  ]) {
    px(ctx, vx, vy, 3, 4, '#497B3D');
    px(ctx, vx + 1, vy + 3, 2, 3, '#A97FD6');
    px(ctx, vx + 1, vy + 3, 1, 2, '#D7C0FA');
  }

  // --- 3. Right Building: Town Bookshop & Post Office (x: 192..252, y: 0..53) ---
  px(ctx, 190, 52, 62, 4, 'rgba(24, 16, 10, 0.28)');
  px(ctx, 192, 18, 58, 35, '#3B1D0D');
  px(ctx, 194, 20, 54, 29, '#EFE4CE');
  px(ctx, 194, 20, 54, 3, '#D5C3A2');
  // Slate-blue paneled wainscot (y: 38..49)
  px(ctx, 194, 38, 54, 11, '#455E73');
  px(ctx, 194, 37, 54, 2, '#2B3D4D');
  for (let pxX = 197; pxX < 246; pxX += 6) {
    px(ctx, pxX, 40, 4, 7, '#35495B');
    px(ctx, pxX + 1, 41, 2, 5, '#5B7A94');
  }
  px(ctx, 192, 49, 58, 4, '#5A544D');
  for (let sx = 194; sx < 248; sx += 7) {
    px(ctx, sx, 50, 6, 2, (sx / 7) % 2 === 0 ? '#8E887E' : '#7A746B');
  }

  // Striped Navy & Cream Bookshop Awning + Elevated Showcase Window (y: 23..36, clear above noticeboard!)
  px(ctx, 196, 18, 28, 6, '#222833');
  for (let ax = 197; ax < 223; ax += 4) {
    const isNavy = Math.floor((ax - 197) / 4) % 2 === 0;
    px(ctx, ax, 19, 4, 4, isNavy ? '#3B5673' : '#F4E8D2');
    px(ctx, ax, 23, 3, 1, isNavy ? '#283B50' : '#D5C5A7');
  }
  drawOutlinedRect(ctx, 197, 24, 26, 13, '#4B2814', '#2A1308');
  px(ctx, 199, 26, 22, 9, glass);
  px(ctx, 200, 27, 6, 2, glassHi);
  // Two tiers of colorful leather-bound books & warm brass reading lamp
  px(ctx, 199, 30, 22, 1, '#5C3016');
  px(ctx, 200, 27, 2, 3, '#B54434');
  px(ctx, 203, 27, 2, 3, '#497B56');
  px(ctx, 206, 27, 2, 3, '#D99E38');
  px(ctx, 211, 27, 2, 3, '#4E6D99');
  px(ctx, 217, 27, 2, 3, warmGlow > 0.2 ? '#FFE678' : '#D4A148');
  px(ctx, 200, 32, 3, 3, '#B54434');
  px(ctx, 204, 31, 3, 4, '#D99E38');
  px(ctx, 208, 32, 3, 3, '#497B56');
  px(ctx, 212, 31, 3, 4, '#7C4B32');
  px(ctx, 216, 32, 3, 3, '#4E6D99');
  px(ctx, 209, 26, 1, 9, '#5C3016');

  // Hanging Wooden Book & Quill Signboard (x: 224..232)
  px(ctx, 224, 23, 6, 1, '#242730');
  drawOutlinedRect(ctx, 224, 25, 7, 7, '#E6BA74', '#3B1D0D');
  px(ctx, 226, 27, 3, 3, '#547D5C');
  px(ctx, 227, 27, 1, 3, '#FFF6E0');

  // Recessed Post Office Doorway (x: 233..247, y: 26..52)
  px(ctx, 233, 26, 14, 26, '#3B1D0D');
  px(ctx, 235, 28, 10, 23, '#3C6D4C');
  px(ctx, 237, 30, 6, 7, glass);
  px(ctx, 238, 31, 2, 2, glassHi);
  px(ctx, 237, 39, 6, 2, '#D9AF52'); // brass mail slot
  px(ctx, 236, 43, 2, 2, '#F2C94C');
  px(ctx, 232, 52, 16, 3, '#9E968B');
  // Sconce beside post office door
  px(ctx, 248, 30, 3, 5, '#252830');
  px(ctx, 249, 31, 1, 3, warmGlow > 0.2 ? florFlicker : '#EFE2C4');

  // Cedar-Red Shingle Roof + Front Town Clock Gable + Chimney (y: 0..20)
  drawOutlinedRect(ctx, 238, 1, 8, 9, '#784132', '#301710');
  px(ctx, 237, 0, 10, 2, '#4F281D');
  px(ctx, 188, 2, 64, 17, '#341D12');
  px(ctx, 190, 3, 60, 14, '#8B4A32');
  px(ctx, 189, 2, 62, 2, '#B5694B');
  for (let ry = 5; ry < 17; ry += 4) {
    px(ctx, 190, ry, 60, 1, '#683421');
    px(ctx, 190, ry + 1, 60, 1, '#AA5F43');
  }
  px(ctx, 188, 16, 64, 2, '#C9805A');
  px(ctx, 188, 18, 64, 2, '#2B140C');

  // Steep Gable Pediment with Mini Town Clock Roundel (cx=220)
  for (let gy = 0; gy <= 14; gy++) {
    const hw = Math.min(14, gy + 2);
    px(ctx, 220 - hw, 3 + gy, hw * 2, 1, '#32190C');
    if (gy >= 2 && hw > 2) {
      px(ctx, 220 - hw + 2, 3 + gy, (hw - 2) * 2, 1, '#EFE2C8');
    }
  }
  drawOutlinedRect(ctx, 217, 9, 6, 6, '#FFF7E2', '#4D2B14');
  px(ctx, 219, 10, 1, 3, '#2D1D14');
  px(ctx, 219, 12, 3, 1, '#2D1D14');

  if (warmGlow > 0.05) {
    ctx.fillStyle = rgbaStr([255, 212, 118], 0.24 * warmGlow);
    ctx.fillRect(24, 41, 14, 2);
    ctx.fillRect(88, 52, 10, 3);
    ctx.fillRect(198, 37, 24, 2);
    ctx.fillRect(233, 52, 14, 3);
  }
}

function drawStreetEastFlowerStall(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  fillPixelBlob(ctx, cx, baseY - 1, 22, 3, 'rgba(22, 16, 10, 0.30)');
  px(ctx, cx - 20, baseY - 25, 3, 24, '#5C3218');
  px(ctx, cx - 19, baseY - 24, 1, 22, '#8F532B');
  px(ctx, cx + 17, baseY - 25, 3, 24, '#5C3218');
  px(ctx, cx + 18, baseY - 24, 1, 22, '#8F532B');
  for (const hx of [cx - 14, cx + 12]) {
    px(ctx, hx, baseY - 22, 2, 4, '#5D8A47');
    px(ctx, hx, baseY - 19, 3, 2, '#A784DE');
  }
  px(ctx, cx - 23, baseY - 31, 46, 9, '#2D1A0E');
  for (let ax = cx - 22; ax < cx + 22; ax += 4) {
    const isGreen = Math.floor((ax - (cx - 22)) / 4) % 2 === 0;
    px(ctx, ax, baseY - 30, 4, 6, isGreen ? '#4F8254' : '#F6EBD4');
    px(ctx, ax, baseY - 30, 2, 4, isGreen ? '#68A36D' : '#FFF8E8');
    px(ctx, ax, baseY - 24, 3, 2, isGreen ? '#39603D' : '#D9C7A7');
  }
  drawOutlinedRect(ctx, cx - 20, baseY - 10, 40, 10, '#9E6134', '#3B1E0D');
  px(ctx, cx - 19, baseY - 9, 38, 2, '#C8854F');
  px(ctx, cx - 18, baseY - 5, 36, 1, '#6D3E1C');
  const buckets = [
    { dx: -13, stem: '#497A39', petals: ['#F8CF47', '#FFE97D'], center: '#6E3B1D' },
    { dx: 0, stem: '#447037', petals: ['#EC6B82', '#FFB4C0'], center: '#FFF3D8' },
    { dx: 13, stem: '#4F7A41', petals: ['#9C75D6', '#C8B2F0'], center: '#F2E8FF' },
  ];
  for (const b of buckets) {
    drawOutlinedRect(ctx, cx + b.dx - 5, baseY - 13, 10, 6, '#B86A42', '#422010');
    px(ctx, cx + b.dx - 4, baseY - 12, 8, 1, '#D68356');
    px(ctx, cx + b.dx - 4, baseY - 16, 8, 4, b.stem);
    px(ctx, cx + b.dx - 4, baseY - 20, 3, 4, b.petals[0]);
    px(ctx, cx + b.dx + 1, baseY - 20, 3, 4, b.petals[1]);
    px(ctx, cx + b.dx - 2, baseY - 21, 4, 3, b.petals[0]);
    px(ctx, cx + b.dx, baseY - 19, 2, 1, b.center);
  }
}

function drawStreetEastFountain(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number,
  lit = false
) {
  // Damp plaza plinth apron shadow
  fillPixelBlob(ctx, cx, baseY - 1, 21, 5, 'rgba(22, 26, 28, 0.36)');

  // --- 1. Stepped Octagonal Limestone Plinth Base ---
  drawOutlinedRect(ctx, cx - 19, baseY - 4, 38, 4, '#6E6860', '#36322E');
  px(ctx, cx - 17, baseY - 3, 34, 1, '#B3ACA0');
  px(ctx, cx - 16, baseY - 2, 32, 1, '#5F5952'); // wet splash rim
  px(ctx, cx - 15, baseY - 2, 3, 2, '#537E3C');
  px(ctx, cx + 11, baseY - 2, 3, 2, '#537E3C');

  // --- 2. Carved Basin Rim with Fluted Relief Pilasters ---
  drawOutlinedRect(ctx, cx - 17, baseY - 13, 34, 10, '#8E887E', '#3A3632');
  px(ctx, cx - 16, baseY - 12, 32, 2, '#DDD5C8');
  for (const dx of [-13, -6, 0, 6, 13]) {
    px(ctx, cx + dx - 1, baseY - 9, 2, 5, '#B8B0A4');
    px(ctx, cx + dx, baseY - 9, 1, 5, '#E2DBD0');
  }
  for (const mx of [-9, -3, 3, 9]) {
    px(ctx, cx + mx, baseY - 7, 2, 2, '#69635B');
  }

  // --- 3. Clear Azure Water Pool & Concentric Ripples ---
  px(ctx, cx - 15, baseY - 11, 30, 5, '#255A7D');
  px(ctx, cx - 14, baseY - 10, 28, 3, '#3D86B5');
  px(ctx, cx - 11, baseY - 10, 22, 2, '#68BEE6');
  const ripShift = Math.floor(timeSec * 5) % 6;
  px(ctx, cx - 12 + ripShift, baseY - 9, 4, 1, '#D8F5FF');
  px(ctx, cx + 8 - ripShift, baseY - 9, 4, 1, '#D8F5FF');
  // Floating sakura petals
  px(ctx, cx - 10, baseY - 8, 2, 1, '#F8B8C8');
  px(ctx, cx + 9, baseY - 10, 2, 1, '#FFE2EC');
  if (lit) {
    px(ctx, cx - 6, baseY - 9, 3, 1, 'rgba(255, 228, 145, 0.78)');
    px(ctx, cx + 4, baseY - 8, 3, 1, 'rgba(255, 228, 145, 0.78)');
  }

  // Frothy splash ring & bouncing water droplets where cascades hit the pool
  const splashPulse = Math.floor(timeSec * 8) % 2;
  px(ctx, cx - 6 - splashPulse, baseY - 10, 12 + splashPulse * 2, 2, '#BFEFFF');
  px(ctx, cx - 4, baseY - 10, 8, 1, '#FFFFFF');
  for (const sx of [-7, -4, 3, 6]) {
    px(ctx, cx + sx - 1, baseY - 11 - (splashPulse % 2), 2, 1, '#FFFFFF');
  }

  // --- 4. Two-Tier Fluted Column & Scalloped Upper Catch-Basin ---
  drawOutlinedRect(ctx, cx - 3, baseY - 21, 6, 11, '#9E978E', '#3A3632');
  px(ctx, cx - 2, baseY - 20, 2, 9, '#CFC8BC');
  // Upper sculpted bowl with carved bronze spout trims
  drawOutlinedRect(ctx, cx - 9, baseY - 23, 18, 4, '#A8A196', '#3A3632');
  px(ctx, cx - 8, baseY - 22, 16, 1, '#E6DFD4');
  px(ctx, cx - 7, baseY - 22, 14, 1, '#5DAED6');
  px(ctx, cx - 8, baseY - 21, 2, 1, '#D4A54B');
  px(ctx, cx + 6, baseY - 21, 2, 1, '#D4A54B');
  // Upper lotus spire & finial
  drawOutlinedRect(ctx, cx - 3, baseY - 27, 6, 5, '#B2ABA0', '#3A3632');
  px(ctx, cx - 2, baseY - 28, 4, 2, '#E2DBD0');

  // --- 5. Animated Cascading Water Curtains & Parabolic Twin Plume Arcs ---
  const dropStep = Math.floor(timeSec * 12) % 4;
  for (const sx of [-7, -4, 3, 6]) {
    const colWater = sx < 0 ? '#9EE5FF' : '#BEEFFF';
    px(ctx, cx + sx, baseY - 20, 1, 9, colWater);
    px(ctx, cx + sx, baseY - 19 + dropStep * 2, 1, 2, '#FFFFFF');
  }

  const jetH = 5 + Math.round((Math.sin(timeSec * 7.2) * 0.5 + 0.5) * 2);
  px(ctx, cx - 1, baseY - 28 - jetH, 2, jetH, '#BFEAFF');
  px(ctx, cx, baseY - 28 - jetH, 1, jetH - 1, '#FFFFFF');
  const arcY = baseY - 27 - jetH;
  // Left parabolic spray arc & mist sparkles
  px(ctx, cx - 3, arcY, 2, 1, '#FFFFFF');
  px(ctx, cx - 5, arcY + 1, 2, 1, '#D8F5FF');
  px(ctx, cx - 6, arcY + 3 + (dropStep % 2), 1, 2, '#9EE5FF');
  // Right parabolic spray arc & mist sparkles
  px(ctx, cx + 1, arcY, 2, 1, '#FFFFFF');
  px(ctx, cx + 3, arcY + 1, 2, 1, '#D8F5FF');
  px(ctx, cx + 5, arcY + 3 + ((dropStep + 1) % 2), 1, 2, '#9EE5FF');
}

function drawStreetEastNoticePostbox(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  // Wooden town noticeboard with shingled eave roof (left of postbox)
  const nbX = cx - 9;
  fillPixelBlob(ctx, nbX, baseY - 1, 9, 3, 'rgba(20, 16, 12, 0.30)');
  px(ctx, nbX - 6, baseY - 12, 2, 12, '#5A3017');
  px(ctx, nbX + 4, baseY - 12, 2, 12, '#5A3017');
  drawOutlinedRect(ctx, nbX - 9, baseY - 23, 18, 13, '#A66A38', '#3B1E0D');
  px(ctx, nbX - 7, baseY - 21, 14, 9, '#7E4D26');
  // Mini cedar shingle roof cap on noticeboard
  px(ctx, nbX - 10, baseY - 25, 20, 3, '#3B1E0D');
  px(ctx, nbX - 9, baseY - 24, 18, 2, '#9B5830');
  px(ctx, nbX - 8, baseY - 24, 16, 1, '#C47948');
  // Pinned town flyers & wax seal
  px(ctx, nbX - 6, baseY - 20, 5, 6, '#FFF6DA');
  px(ctx, nbX - 5, baseY - 19, 3, 1, '#C8523E');
  px(ctx, nbX - 5, baseY - 17, 3, 1, '#8C7A64');
  px(ctx, nbX, baseY - 19, 6, 5, '#E4F1D6');
  px(ctx, nbX + 1, baseY - 17, 4, 1, '#547356');
  px(ctx, nbX + 2, baseY - 20, 1, 1, '#F2C94C');

  // Rounded Emerald Cast-Iron Postbox with Brass Crest (right of noticeboard)
  const pbX = cx + 9;
  fillPixelBlob(ctx, pbX, baseY - 1, 5, 3, 'rgba(20, 16, 12, 0.30)');
  drawOutlinedRect(ctx, pbX - 4, baseY - 16, 8, 16, '#3B6F4B', '#1C3624');
  px(ctx, pbX - 3, baseY - 15, 2, 14, '#549668'); // cylindrical highlight
  px(ctx, pbX - 4, baseY - 18, 8, 3, '#2D583B');
  px(ctx, pbX - 3, baseY - 18, 6, 2, '#549668');
  px(ctx, pbX - 1, baseY - 19, 2, 1, '#D9AF52'); // brass crown knob
  px(ctx, pbX - 3, baseY - 13, 6, 2, '#1A241E'); // letter slot
  px(ctx, pbX - 2, baseY - 13, 4, 1, '#8A94A3');
  px(ctx, pbX - 2, baseY - 9, 4, 3, '#EADCB8'); // schedule plaque
  px(ctx, pbX - 1, baseY - 8, 2, 1, '#C8523E');
}

export function renderStreetEastScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: StreetEastInteractId | null,
  timeSec: number,
  env: OutdoorEnvState = {
    timeOfDay: 'afternoon',
    weather: 'sunny',
    dayProgress: 0.35,
  }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HIRES_WIDTH, HIRES_HEIGHT);

  const streetLight = getSmoothLightingSnapshot(
    {
      timeOfDay: env.timeOfDay,
      weather: env.weather,
      dayProgress: env.dayProgress ?? (env.timeOfDay === 'morning' ? 0.1 : env.timeOfDay === 'afternoon' ? 0.35 : env.timeOfDay === 'sunset' ? 0.62 : 0.88),
    },
    timeSec
  );

  ctx.save();
  ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);

  drawStreetCobblestoneGround(ctx, 'street_east', timeSec);
  drawStreetEastSouthDirtPath(ctx, timeSec, nearTargetId === 'south_pasture');
  drawOutdoorRainPuddles(ctx, 'street_east', player, env, timeSec);
  drawOutdoorSkyBirdShadows(ctx, 'street_east', env, timeSec);
  drawStreetEastBuildings(ctx, env, timeSec);
  drawStreetLaneExitMarker(ctx, 'left', timeSec, nearTargetId === 'west_street');
  drawStreetLaneExitMarker(ctx, 'right', timeSec, nearTargetId === 'east_dock');
  ctx.restore();

  // Native 512x384 high-pixel ground & facade refinements (including greenhouse & bookshop door signage)
  drawStreetHiresBackdropDetails(ctx, 'street_east', timeSec);

  ctx.save();
  ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);

  const isLampLit = streetLight.warmEveningFactor > 0.25 || env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
  const props: Array<{ y: number; draw: () => void }> = [
    {
      y: 62,
      draw: () => drawStreetEastFlowerStall(ctx, 64, 62),
    },
    {
      y: 60,
      draw: () => drawStreetLamp(ctx, 108, 60, timeSec, isLampLit),
    },
    {
      y: 71,
      draw: () => drawStreetEastFountain(ctx, 148, 71, timeSec, isLampLit),
    },
    {
      y: 62,
      draw: () => drawStreetEastNoticePostbox(ctx, 216, 62),
    },
    {
      y: 166,
      draw: () => drawStreetSouthBalustrade(ctx, true, isLampLit),
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => drawPlayer(ctx, player, timeSec),
    },
  ];
  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  drawOutdoorSkyBirds(ctx, env, timeSec);
  drawParticles(ctx, particles);
  drawCourtyardWeatherAndTime(ctx, env, timeSec, 'street_east');

  if (streetLight.warmEveningFactor > 0.03) {
    const glowStrength = streetLight.warmEveningFactor;
    drawRadialGlowSprite(
      ctx,
      108,
      26,
      48,
      [
        { offset: 0, r: 255, g: 224, b: 128, a: 0.36 },
        { offset: 1, r: 255, g: 190, b: 80, a: 0 },
      ],
      glowStrength,
      2
    );
    drawRadialGlowSprite(
      ctx,
      108,
      64,
      24,
      [
        { offset: 0, r: 255, g: 212, b: 114, a: 0.24 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      glowStrength,
      2
    );
    drawRadialGlowSprite(
      ctx,
      212,
      30,
      30,
      [
        { offset: 0, r: 255, g: 208, b: 114, a: 0.26 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      glowStrength,
      2
    );
    drawRadialGlowSprite(
      ctx,
      93,
      38,
      20,
      [
        { offset: 0, r: 255, g: 208, b: 114, a: 0.24 },
        { offset: 1, r: 255, g: 180, b: 74, a: 0 },
      ],
      glowStrength,
      1
    );
    drawRadialGlowSprite(
      ctx,
      148,
      62,
      22,
      [
        { offset: 0, r: 170, g: 226, b: 255, a: 0.18 },
        { offset: 1, r: 130, g: 200, b: 240, a: 0 },
      ],
      glowStrength,
      2
    );
    for (const pierX of [43, 103, 183, 243]) {
      drawRadialGlowSprite(
        ctx,
        pierX,
        145,
        18,
        [
          { offset: 0, r: 255, g: 218, b: 122, a: 0.26 },
          { offset: 1, r: 255, g: 180, b: 74, a: 0 },
        ],
        glowStrength,
        1
      );
    }
  }

  if (nearTargetId) {
    const spot = STREET_EAST_INTERACTABLES.find((s) => s.id === nearTargetId);
    if (spot) {
      drawPromptBubble(
        ctx,
        spot.x * TILE_SIZE,
        spot.y * TILE_SIZE + spot.promptYOffset,
        timeSec
      );
    }
  }

  ctx.restore();
}

function drawPastureGround(ctx: CanvasRenderingContext2D, timeSec: number) {
  drawCachedLayer(
    ctx,
    'pasture_ground',
    VIRTUAL_WIDTH,
    VIRTUAL_HEIGHT,
    'v1',
    (offCtx) => {
      // Lush sunlit pasture meadow
      px(offCtx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, '#5E9141');

      const darkerClover = [
        { x: 38, y: 95, rx: 28, ry: 14 },
        { x: 185, y: 98, rx: 32, ry: 15 },
        { x: 86, y: 152, rx: 30, ry: 13 },
        { x: 210, y: 156, rx: 24, ry: 12 },
      ];
      for (const p of darkerClover) {
        fillPixelBlob(offCtx, p.x, p.y, p.rx, p.ry, '#4E7C36');
        fillPixelBlob(offCtx, p.x + 2, p.y + 2, p.rx * 0.55, p.ry * 0.52, '#436E2E');
      }

      const sunlitMeadow = [
        { x: 128, y: 112, rx: 32, ry: 16 },
        { x: 66, y: 120, rx: 22, ry: 11 },
        { x: 162, y: 142, rx: 24, ry: 12 },
        { x: 204, y: 78, rx: 20, ry: 10 },
      ];
      for (const p of sunlitMeadow) {
        fillPixelBlob(offCtx, p.x, p.y, p.rx, p.ry, '#6FA54E');
        fillPixelBlob(offCtx, p.x - 2, p.y - 1, p.rx * 0.52, p.ry * 0.48, '#80B759');
      }

      // Packed-earth dirt path entering from north gate (x: 114..142, y: 0..84)
      px(offCtx, 113, 0, 30, 80, '#54402E');
      px(offCtx, 115, 0, 26, 80, '#7D6045');
      px(offCtx, 118, 0, 20, 80, '#917152');
      fillPixelBlob(offCtx, 128, 79, 24, 11, '#54402E');
      fillPixelBlob(offCtx, 128, 79, 22, 9, '#86674B');
      fillPixelBlob(offCtx, 102, 74, 24, 9, '#54402E');
      fillPixelBlob(offCtx, 102, 74, 22, 7, '#86674B');

      for (let py = 4; py < 78; py += 6) {
        const wobble = ((py * 7) % 5) - 2;
        px(offCtx, 122 + wobble, py, 12, 3, '#9E7D5C');
        px(offCtx, 116 + (py % 4), py + 2, 2, 1, '#664E38');
        px(offCtx, 136 - (py % 3), py + 1, 2, 1, '#B39370');
      }
      for (let gy = 6; gy < 72; gy += 10) {
        fillPixelBlob(offCtx, 113, gy, 3, 2, '#55873B');
        fillPixelBlob(offCtx, 143, gy + 4, 3, 2, '#55873B');
      }

      const daisies = [
        { x: 32, y: 98, c: '#FFF8DF' },
        { x: 136, y: 154, c: '#FFF8DF' },
        { x: 144, y: 104, c: '#F8C4CF' },
        { x: 214, y: 102, c: '#FFF8DF' },
        { x: 228, y: 148, c: '#FFE47D' },
      ];
      for (const d of daisies) {
        drawWildflower(offCtx, d.x, d.y, d.c);
      }
    },
    { alpha: false }
  );

  // Meadow grass tufts (animated sway)
  for (let row = 4; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const seed = row * 23 + col * 13;
      if (seed % 3 !== 0) continue;
      const gx = col * TILE_SIZE + (seed % 11) + 2;
      const gy = row * TILE_SIZE + ((seed * 3) % 11) + 2;
      if (gx > 106 && gx < 150 && gy < 86) continue;
      if (gx > 20 && gx < 74 && gy > 130 && gy < 166) continue;
      if (gx > 94 && gx < 124 && gy > 132 && gy < 162) continue;
      const sway = Math.sin(timeSec * 2.0 + col * 0.7 + row * 0.5) > 0.55 ? 1 : 0;
      drawGrassTuft(ctx, gx, gy, sway, seed % 2 === 0);
    }
  }
}

function drawPastureBarn(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay'>,
  timeSec: number
) {
  const isWarmLit = env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
  // Barn wall & shadow (x: 18..88, y: 0..64)
  px(ctx, 16, 62, 74, 5, 'rgba(24, 18, 12, 0.34)');
  px(ctx, 18, 22, 70, 42, '#3B1810');
  px(ctx, 20, 24, 66, 38, '#B63E2E');
  // Vertical painted plank lines
  for (let x = 24; x < 84; x += 6) {
    px(ctx, x, 24, 1, 38, '#8E2A1E');
    px(ctx, x + 1, 24, 1, 38, '#CF5440');
  }
  // Whitewashed corner trim & stone plinth
  px(ctx, 20, 24, 3, 38, '#F2E7D3');
  px(ctx, 83, 24, 3, 38, '#F2E7D3');
  px(ctx, 18, 59, 70, 5, '#6B6660');
  px(ctx, 20, 60, 66, 2, '#8E8880');

  // Double cross-braced white-framed barn doors (cx = 53)
  px(ctx, 41, 38, 24, 24, '#3B1810');
  px(ctx, 43, 40, 20, 21, '#F2E7D3');
  px(ctx, 45, 42, 7, 18, '#8B4E24');
  px(ctx, 54, 42, 7, 18, '#8B4E24');
  // Cross braces
  px(ctx, 46, 44, 5, 2, '#F2E7D3');
  px(ctx, 46, 51, 5, 2, '#F2E7D3');
  px(ctx, 55, 44, 5, 2, '#F2E7D3');
  px(ctx, 55, 51, 5, 2, '#F2E7D3');
  // Hanging porch lantern
  const flicker = Math.sin(timeSec * 5.8) > 0 ? '#FFE885' : '#FFC44D';
  px(ctx, 68, 41, 4, 6, '#2F1D14');
  px(ctx, 69, 42, 2, 4, isWarmLit ? '#FFF4B8' : flicker);

  // Gambrel cedar roof overhang (y: 0..26)
  px(ctx, 14, 0, 78, 26, '#331A12');
  px(ctx, 16, 2, 74, 21, '#6D3E28');
  for (let ry = 4; ry < 22; ry += 4) {
    px(ctx, 16, ry, 74, 1, '#522C1B');
    px(ctx, 16, ry + 1, 74, 1, '#875136');
  }
  px(ctx, 14, 22, 78, 2, '#B3724C');
  px(ctx, 14, 24, 78, 2, '#24120C');
  // Hayloft window in gable
  drawOutlinedRect(ctx, 47, 8, 12, 10, isWarmLit ? '#FFD878' : '#3E261A', '#F2E7D3');
  px(ctx, 52, 9, 2, 8, '#F2E7D3');
}

function drawPastureMilkCans(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  px(ctx, cx - 10, baseY - 2, 20, 3, 'rgba(20, 18, 12, 0.30)');
  // Two shiny steel dairy milk churns
  for (const dx of [-6, 1]) {
    drawOutlinedRect(ctx, cx + dx, baseY - 12, 6, 12, '#A7B6C2', '#353C45');
    px(ctx, cx + dx + 1, baseY - 11, 2, 10, '#DCE7F0');
    px(ctx, cx + dx + 1, baseY - 14, 4, 2, '#7D8B97');
    px(ctx, cx + dx + 2, baseY - 15, 2, 1, '#DCE7F0');
  }
  // Ready-to-deliver fresh milk bottle crate beside the churns
  drawOutlinedRect(ctx, cx + 6, baseY - 7, 8, 7, '#9D6234', '#3B1E0D');
  px(ctx, cx + 7, baseY - 10, 2, 4, '#FFFDF8');
  px(ctx, cx + 10, baseY - 10, 2, 4, '#FFFDF8');
  px(ctx, cx + 7, baseY - 11, 2, 1, '#D6453A');
  px(ctx, cx + 10, baseY - 11, 2, 1, '#D6453A');
}

function drawPastureTroughAndHay(
  ctx: CanvasRenderingContext2D,
  troughCx: number,
  troughY: number,
  hayCx: number,
  hayY: number,
  timeSec: number
) {
  // Wooden spring-water trough
  px(ctx, troughCx - 14, troughY - 2, 28, 3, 'rgba(20, 18, 12, 0.30)');
  drawOutlinedRect(ctx, troughCx - 13, troughY - 10, 26, 10, '#8A4F26', '#381B0C');
  px(ctx, troughCx - 11, troughY - 9, 22, 4, '#4B8BB5');
  px(ctx, troughCx - 9, troughY - 8, 18, 2, '#7AC2EA');
  const rip = Math.floor(timeSec * 3.5) % 4;
  px(ctx, troughCx - 7 + rip, troughY - 8, 4, 1, '#D8F4FF');

  // Golden stacked hay bales
  px(ctx, hayCx - 14, hayY - 2, 28, 4, 'rgba(22, 18, 10, 0.30)');
  drawOutlinedRect(ctx, hayCx - 13, hayY - 10, 14, 10, '#D9A842', '#5C3D12');
  px(ctx, hayCx - 12, hayY - 9, 12, 2, '#F3CD68');
  px(ctx, hayCx - 9, hayY - 10, 1, 10, '#8F5B20');
  drawOutlinedRect(ctx, hayCx - 1, hayY - 10, 14, 10, '#CCA03A', '#5C3D12');
  px(ctx, hayCx, hayY - 9, 12, 2, '#ECC45E');
  px(ctx, hayCx + 4, hayY - 10, 1, 10, '#8F5B20');
  drawOutlinedRect(ctx, hayCx - 7, hayY - 18, 14, 9, '#E4B84E', '#5C3D12');
  px(ctx, hayCx - 6, hayY - 17, 12, 2, '#FFE084');
  px(ctx, hayCx - 2, hayY - 18, 1, 9, '#8F5B20');
}

export function drawPixelDairyCow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number,
  facing: 'left' | 'right',
  hasGoldenBell = false,
  isWalking = false,
  walkFrame = 0
) {
  const dir = facing === 'right' ? 1 : -1;
  const chewOffset = Math.sin(timeSec * 4.2 + cx) > 0.4 ? 1 : 0;
  const tailSwing = Math.round(Math.sin(timeSec * 5.0 + baseY) * 1.4);
  const walkBob = isWalking ? (Math.sin(walkFrame * 0.55) > 0 ? -1 : 0) : 0;
  const legSwing = isWalking ? Math.round(Math.sin(walkFrame * 0.55) * 1.2) : 0;

  // Soft ground shadow
  fillPixelBlob(ctx, cx, baseY - 1, 12, 4, 'rgba(20, 26, 16, 0.30)');

  // Hooves & sturdy white legs
  for (const [idx, lx] of [-7, -4, 3, 6].entries()) {
    const stepX = idx % 2 === 0 ? legSwing : -legSwing;
    px(ctx, cx + lx + stepX, baseY - 6 + walkBob, 2, 5, '#F5F1E6');
    px(ctx, cx + lx + stepX, baseY - 2 + walkBob, 2, 2, '#2B282A');
  }

  // Plump Holstein cow torso with dark-charcoal outline
  drawOutlinedRect(ctx, cx - 9, baseY - 16 + walkBob, 18, 11, '#F8F4EA', '#2C2523');
  px(ctx, cx - 8, baseY - 15 + walkBob, 16, 2, '#FFFFFF');
  // Iconic black cow spots
  px(ctx, cx - 6, baseY - 14 + walkBob, 5, 4, '#2A272B');
  px(ctx, cx + 1, baseY - 12 + walkBob, 5, 4, '#2A272B');
  px(ctx, cx - 2, baseY - 9 + walkBob, 3, 3, '#2A272B');
  // Pink udder peek
  px(ctx, cx - 1, baseY - 5 + walkBob, 4, 2, '#F2AEBC');

  // Swishing tail on back end
  const tailX = cx - dir * 10;
  px(ctx, tailX, baseY - 14 + walkBob, 2, 5, '#2C2523');
  px(ctx, tailX + tailSwing, baseY - 9 + walkBob, 2, 2, '#2A272B');

  // Red collar ribbon & gleaming golden brass bell when gifted/rescued
  if (hasGoldenBell) {
    const collarX = cx + dir * 5;
    px(ctx, collarX - 1, baseY - 13 + walkBob, 3, 5, '#D93B32');
    px(ctx, collarX, baseY - 8 + walkBob, 3, 3, '#D89626');
    px(ctx, collarX + 1, baseY - 8 + walkBob, 1, 2, '#FFE885');
  }

  // Head & floppy ears + rosy muzzle on front side
  const hx = cx + dir * 8;
  const hy = baseY - 17 + chewOffset + walkBob;
  drawOutlinedRect(ctx, hx - 4, hy, 9, 8, '#F8F4EA', '#2C2523');
  // Patch over one eye
  px(ctx, hx + (dir > 0 ? -2 : 1), hy + 1, 3, 3, '#2A272B');
  // Horns & ears
  px(ctx, hx - 3, hy - 2, 2, 2, '#E6D2A2');
  px(ctx, hx + 2, hy - 2, 2, 2, '#E6D2A2');
  px(ctx, hx - 5, hy + 1, 2, 2, '#2A272B');
  px(ctx, hx + 4, hy + 1, 2, 2, '#2A272B');
  // Expressive eye
  px(ctx, hx + (dir > 0 ? 1 : -2), hy + 2, 1, 2, '#1A1618');
  // Soft pink muzzle
  px(ctx, hx - 2, hy + 5, 6, 3, '#F4A6B4');
  px(ctx, hx - 1, hy + 6, 1, 1, '#8C4454');
  px(ctx, hx + 2, hy + 6, 1, 1, '#8C4454');
}

function drawPastureGiftBasket(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  isHighlighted: boolean,
  availableToday: boolean,
  timeSec: number
) {
  fillPixelBlob(ctx, cx, baseY - 1, 8, 3, 'rgba(20, 18, 12, 0.30)');
  // Woven willow hamper
  drawOutlinedRect(ctx, cx - 7, baseY - 8, 14, 8, '#B87A3E', '#3B1E0D');
  px(ctx, cx - 6, baseY - 7, 12, 2, isHighlighted ? '#F6CA86' : '#DDA05E');
  // Basket weave ribs
  for (let wx = -4; wx <= 4; wx += 4) {
    px(ctx, cx + wx, baseY - 6, 1, 5, '#834E22');
  }
  // Crimson ribbon bow on front
  px(ctx, cx - 3, baseY - 5, 6, 2, '#D93B32');
  px(ctx, cx - 1, baseY - 6, 2, 4, '#F56258');
  // Golden pasture cheese wheel & fresh milk bottle tucked inside
  drawOutlinedRect(ctx, cx - 5, baseY - 12, 6, 5, '#F5C84B', '#5C3D12');
  px(ctx, cx - 4, baseY - 11, 4, 2, '#FFE88A');
  drawOutlinedRect(ctx, cx + 1, baseY - 13, 4, 6, '#FFFDF7', '#3B1E0D');
  px(ctx, cx + 2, baseY - 14, 2, 1, '#D6453A');
  px(ctx, cx + 2, baseY - 11, 2, 2, '#9AD4EB');

  if (availableToday) {
    const bob = Math.round(Math.sin(timeSec * 3.8) * 1.2);
    px(ctx, cx - 1, baseY - 18 + bob, 2, 2, '#FFE885');
    px(ctx, cx - 2, baseY - 17 + bob, 4, 1, '#FFF9D2');
  }
}

function drawPastureFencesAndTrees(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  northHighlighted: boolean
) {
  // North pasture split-rail fence leaving central dirt-path gate (x: 112..144)
  drawStardewFenceRun(ctx, 4, 108, 43);
  drawStardewFenceRun(ctx, 148, 252, 43);
  // Gateposts flanking the dirt path back to town
  for (const gx of [106, 144]) {
    px(ctx, gx, 28, 6, 19, '#3B1E0E');
    px(ctx, gx + 1, 29, 4, 17, '#8A4F26');
    px(ctx, gx + 1, 29, 4, 2, '#CF8B53');
  }

  // Upward pixel chevron on north dirt path
  const pulse = Math.round(Math.sin(timeSec * 3.8) * 1.5);
  const ay = 18 - pulse;
  const arrowBg = northHighlighted ? '#FFE47D' : '#F4DFB6';
  const outline = '#3B1E0D';
  px(ctx, 127, ay - 3, 2, 2, outline);
  px(ctx, 125, ay - 1, 6, 2, outline);
  px(ctx, 124, ay + 1, 8, 2, outline);
  px(ctx, 123, ay + 3, 10, 2, outline);
  px(ctx, 127, ay - 2, 2, 1, arrowBg);
  px(ctx, 126, ay - 1, 4, 1, arrowBg);
  px(ctx, 125, ay, 6, 2, arrowBg);
  px(ctx, 124, ay + 2, 8, 1, arrowBg);

  // Decorative perimeter trees & south fence
  drawPineTree(ctx, 238, 48, timeSec);
  drawRedMapleTree(ctx, 14, 118, timeSec);
  drawPineTree(ctx, 244, 152, timeSec);
  drawStardewFenceRun(ctx, 4, 252, 178);
}

function drawPasturePond(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>,
  timeSec: number,
  isHighlighted: boolean,
  isFishing: boolean
) {
  const cx = 46;
  const cy = 148;
  const isNight = env.timeOfDay === 'night';
  const isSunset = env.timeOfDay === 'sunset';

  // Mossy shore & packed bank stones around pond
  fillPixelBlob(ctx, cx, cy, 23, 14, '#3B5C2F');
  fillPixelBlob(ctx, cx, cy, 21, 12, '#6A5B47');
  // Pond water gradient layers
  const deepCol = isNight ? '#1D3E5E' : isSunset ? '#2E5B7D' : '#2E6E94';
  const midCol = isNight ? '#2B5680' : isSunset ? '#497A9E' : '#4A93BA';
  const shallowCol = isNight ? '#3E72A2' : isSunset ? '#789EB8' : '#73C0E0';
  fillPixelBlob(ctx, cx, cy, 19, 10, deepCol);
  fillPixelBlob(ctx, cx - 1, cy - 0.5, 16, 8, midCol);
  fillPixelBlob(ctx, cx - 2, cy - 1, 11, 5, shallowCol);

  // Faint underwater fish silhouettes gliding calmly beneath the surface
  const swim1 = Math.sin(timeSec * 0.75);
  const s1x = Math.round(cx + swim1 * 6);
  const s1y = Math.round(cy - 1 + Math.cos(timeSec * 1.1) * 1.5);
  const swimShadowCol = isNight ? '#142B44' : isSunset ? '#244A68' : '#255B7C';
  px(ctx, s1x - 1, s1y, 3, 1, swimShadowCol);
  px(ctx, s1x + (Math.cos(timeSec * 0.75) >= 0 ? -2 : 2), s1y, 1, 1, swimShadowCol);

  const swim2 = Math.cos(timeSec * 0.55 + 1.8);
  const s2x = Math.round(cx - 2 + swim2 * 5);
  const s2y = Math.round(cy + 3 + Math.sin(timeSec * 0.9) * 1);
  px(ctx, s2x, s2y, 2, 1, swimShadowCol);

  // Shore stones & gentle swaying cattail reeds along west bank
  px(ctx, cx - 20, cy + 2, 4, 3, '#7C756B');
  px(ctx, cx - 19, cy + 2, 3, 1, '#AEA69A');
  px(ctx, cx - 15, cy - 10, 4, 2, '#7C756B');
  for (let i = 0; i < 2; i++) {
    const rx = cx - 17 + i * 4;
    const reedSway = Math.sin(timeSec * 1.9 + i * 1.4) > 0.45 ? 1 : 0;
    px(ctx, rx, cy - 5, 1, 4, '#3C6E2E');
    px(ctx, rx + reedSway, cy - 7, 1, 2, '#3C6E2E');
    px(ctx, rx + reedSway, cy - 9, 1, 2, '#7C4B28');
  }

  const ripCol = isNight ? '#7FAAD8' : '#D2F2FF';
  const lilyRingCol = isNight ? '#4F7FA8' : '#9ED8F0';

  // Animated floating lilypad #1 (lower-west, blooming pink water lily)
  const l1x = cx - 7 + Math.round(Math.sin(timeSec * 1.15) * 1.1);
  const l1y = cy + 3 + Math.round(Math.cos(timeSec * 0.95) * 0.6);
  const l1Bloom = Math.sin(timeSec * 1.4) > -0.15;
  px(ctx, l1x - 4, l1y + 2, 7, 1, lilyRingCol);
  fillPixelBlob(ctx, l1x, l1y, 4, 2, '#3E7D3B');
  px(ctx, l1x - 2, l1y - 1, 3, 1, '#6DB358');
  px(ctx, l1x + 2, l1y, 1, 1, midCol); // classic V-notch on pad
  if (l1Bloom) {
    px(ctx, l1x - 1, l1y - 2, 3, 2, '#F7A9C4');
    px(ctx, l1x - 2, l1y - 1, 1, 1, '#FFD5E4');
    px(ctx, l1x + 2, l1y - 1, 1, 1, '#FFD5E4');
    px(ctx, l1x, l1y - 2, 1, 1, '#FFE885');
  } else {
    px(ctx, l1x - 1, l1y - 2, 2, 2, '#F293B4');
    px(ctx, l1x, l1y - 2, 1, 1, '#FFE5EE');
  }

  // Animated floating lilypad #2 (upper-west, pale cream lotus bud)
  const l2x = cx - 10 + Math.round(Math.sin(timeSec * 1.28 + 2.2) * 0.9);
  const l2y = cy - 4 + Math.round(Math.cos(timeSec * 1.05 + 1.5) * 0.6);
  px(ctx, l2x - 3, l2y + 2, 5, 1, lilyRingCol);
  fillPixelBlob(ctx, l2x, l2y, 3, 2, '#478A42');
  px(ctx, l2x - 1, l2y - 1, 2, 1, '#75BA60');
  const l2Open = Math.cos(timeSec * 1.2 + 0.8) > 0.1;
  px(ctx, l2x, l2y - 2, 2, 1, l2Open ? '#FFF4DC' : '#F8BDD2');
  px(ctx, l2x + (l2Open ? 0 : 1), l2y - 1, 1, 1, '#F6A4BF');

  // Animated floating lilypad #3 (near fishing pier, sunlit edge)
  const l3x = cx + 6 + Math.round(Math.sin(timeSec * 1.02 + 4.1) * 1.0);
  const l3y = cy + 4 + Math.round(Math.cos(timeSec * 0.9 + 3.0) * 0.5);
  px(ctx, l3x - 3, l3y + 2, 6, 1, lilyRingCol);
  fillPixelBlob(ctx, l3x, l3y, 3, 2, '#3A7638');
  px(ctx, l3x - 2, l3y, 2, 1, '#63A850');
  px(ctx, l3x + 1, l3y + 1, 1, 1, deepCol);

  // Animated water shimmer ripples
  const ripShift = Math.floor(timeSec * 3.5) % 4;
  px(ctx, cx + 1 + ripShift, cy - 4, 4, 1, ripCol);
  px(ctx, cx - 4 - ripShift, cy, 5, 1, ripCol);

  if (env.weather === 'sunny' && !isNight) {
    if (Math.sin(timeSec * 4.5) > 0.2) {
      px(ctx, cx - 3, cy - 3, 1, 1, '#FFFFFF');
    }
    if (Math.cos(timeSec * 3.8) > 0.2) {
      px(ctx, cx + 6, cy + 2, 1, 1, '#FFF5B8');
    }
  } else if (env.weather === 'rainy') {
    const rPhase = (timeSec * 2.2) % 1;
    if (rPhase < 0.75) {
      const rw = Math.max(1, Math.round((rPhase / 0.75) * 6));
      const rh = Math.max(1, Math.round((rPhase / 0.75) * 3));
      ctx.save();
      ctx.strokeStyle = ripCol;
      ctx.globalAlpha = 0.65 * (1 - rPhase / 0.75);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx + 3, cy - 1, rw, rh, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Occasional leaping pixel fish near the fishing pier
  const leapEvents = [
    {
      period: 4.9,
      offset: 0.6,
      dur: 0.72,
      startX: cx + 1,
      endX: cx + 8,
      baseY: cy - 1,
      arcH: 8.5,
      bodyCol: '#F39B4B',
      bellyCol: '#FFE099',
    },
    {
      period: 7.4,
      offset: 3.3,
      dur: 0.68,
      startX: cx + 7,
      endX: cx,
      baseY: cy + 1,
      arcH: 7.5,
      bodyCol: '#88C8E8',
      bellyCol: '#EAF8FF',
    },
  ];
  for (const ev of leapEvents) {
    const tInCycle = (timeSec + ev.offset) % ev.period;
    if (tInCycle < ev.dur) {
      const p = tInCycle / ev.dur;
      const fx = Math.round(ev.startX + (ev.endX - ev.startX) * p);
      const fy = Math.round(ev.baseY - Math.sin(p * Math.PI) * ev.arcH);
      const dir = ev.endX >= ev.startX ? 1 : -1;

      // Splash droplets & expanding water ripple on exit and re-entry
      if (p < 0.25) {
        const sp = p / 0.25;
        const ringW = Math.max(2, Math.round(2 + sp * 4));
        px(ctx, ev.startX - Math.floor(ringW / 2), ev.baseY, ringW, 1, ripCol);
        px(ctx, ev.startX - 2, ev.baseY - Math.round(sp * 3), 1, 1, '#FFFFFF');
        px(ctx, ev.startX + 2, ev.baseY - Math.round(sp * 2.5), 1, 1, ripCol);
      }
      if (p > 0.74) {
        const sp = (p - 0.74) / 0.26;
        const ringW = Math.max(3, Math.round(3 + sp * 5));
        px(ctx, ev.endX - Math.floor(ringW / 2), ev.baseY, ringW, 1, ripCol);
        if (sp < 0.75) {
          px(ctx, ev.endX - 2, ev.baseY - Math.round((1 - sp) * 3) - 1, 1, 1, '#FFFFFF');
          px(ctx, ev.endX + 2, ev.baseY - Math.round((1 - sp) * 2) - 1, 1, 1, ripCol);
        }
      }

      // Draw crisp pixel fish along its parabolic jump
      if (p > 0.08 && p < 0.92) {
        if (p < 0.36) {
          // Rising upward
          px(ctx, fx, fy - 1, 2, 2, ev.bodyCol);
          px(ctx, fx, fy, 1, 1, ev.bellyCol);
          px(ctx, fx - dir, fy + 1, 1, 1, ev.bodyCol);
        } else if (p <= 0.64) {
          // Horizontal arc apex
          px(ctx, fx - 1, fy, 3, 2, ev.bodyCol);
          px(ctx, fx, fy + 1, 2, 1, ev.bellyCol);
          px(ctx, fx - dir * 2, fy, 1, 1, ev.bodyCol); // tail fin
          px(ctx, fx + dir, fy, 1, 1, '#261810'); // tiny eye
        } else {
          // Diving back down into water
          px(ctx, fx, fy - 1, 2, 2, ev.bodyCol);
          px(ctx, fx + dir, fy, 1, 1, ev.bellyCol);
          px(ctx, fx - dir, fy - 2, 1, 1, ev.bodyCol);
        }
      }
    }
  }

  // Small wooden fishing pier jutting from east edge (x: 61..71, y: 144..152)
  px(ctx, 61, 144, 11, 9, '#3B1E0E');
  px(ctx, 62, 145, 9, 7, '#9E6235');
  px(ctx, 62, 145, 9, 2, isHighlighted ? '#E5AC6E' : '#C4814C');
  for (let pxX = 64; pxX <= 68; pxX += 3) {
    px(ctx, pxX, 145, 1, 7, '#6D3E1C');
  }
  // Wooden tackle bucket & bamboo fishing rod resting by pier
  drawOutlinedRect(ctx, 67, 138, 5, 5, '#8A4F26', '#3B1E0E');
  px(ctx, 68, 139, 3, 1, '#6DB0D4');
  if (!isFishing) {
    px(ctx, 63, 142, 6, 1, '#C99E5E');
    px(ctx, 61, 143, 2, 1, '#C99E5E');
    px(ctx, 60, 144, 1, 3, '#E8F3FA');
    px(ctx, 60, 147, 1, 1, '#E84C3D');
  } else {
    // Active fishing line & bobber on water
    const bob = Math.round(Math.sin(timeSec * 6.5));
    ctx.save();
    ctx.strokeStyle = '#E8F4FF';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(64, 144);
    ctx.lineTo(cx + 3, cy - 1 + bob);
    ctx.stroke();
    ctx.restore();
    px(ctx, cx + 2, cy - 2 + bob, 2, 2, '#FF4D42');
    px(ctx, cx + 2, cy + bob, 2, 1, '#FFFDF7');
  }
}

function drawPastureFishingBoard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  isHighlighted: boolean,
  unlockedCount: number
) {
  // Ground shadow
  px(ctx, cx - 12, baseY - 2, 24, 3, 'rgba(22, 16, 10, 0.34)');

  // Two timber support posts planted into grass
  px(ctx, cx - 9, baseY - 9, 3, 9, '#3B1E0E');
  px(ctx, cx - 8, baseY - 8, 1, 7, '#8B4F26');
  px(ctx, cx + 6, baseY - 9, 3, 9, '#3B1E0E');
  px(ctx, cx + 7, baseY - 8, 1, 7, '#8B4F26');

  // Wooden display frame & warm parchment backing
  drawOutlinedRect(ctx, cx - 11, baseY - 21, 22, 14, '#7E4521', '#3B1E0E');
  px(ctx, cx - 9, baseY - 19, 18, 10, isHighlighted ? '#FFF5D8' : '#EED8AF');

  // River-blue top title banner on the board
  px(ctx, cx - 9, baseY - 19, 18, 3, '#3B6F94');
  // Tiny pixel fish silhouette on banner
  px(ctx, cx - 7, baseY - 18, 3, 1, '#FFE47D');
  px(ctx, cx - 8, baseY - 18, 1, 1, '#F2C050');
  px(ctx, cx - 2, baseY - 18, 8, 1, '#FFF4D2');

  // 5 mini fish specimen cards / tacks representing encyclopedia completion
  for (let i = 0; i < 5; i++) {
    const sx = cx - 8 + i * 3 + (i >= 3 ? 1 : 0);
    const sy = baseY - 14;
    const isUnlocked = i < unlockedCount;
    px(ctx, sx, sy, 2, 4, isUnlocked ? '#FFFFFF' : '#C8B08A');
    px(ctx, sx, sy, 2, 1, isUnlocked ? '#E25343' : '#8D7254');
    if (isUnlocked) {
      px(ctx, sx, sy + 2, 2, 1, '#4C98C2');
    }
  }

  // Little cedar shingle eaves over the top of the board
  px(ctx, cx - 13, baseY - 23, 26, 3, '#3B1E0E');
  px(ctx, cx - 12, baseY - 22, 24, 2, isHighlighted ? '#CC7E44' : '#9E582C');
  px(ctx, cx - 12, baseY - 22, 24, 1, isHighlighted ? '#E9A96A' : '#B96E3C');
}

export interface PastureNpcRenderState {
  naiba: NpcState;
  chegan: NpcState;
  cheganVisible: boolean;
  cheganOpacity: number;
  nearNaiba: boolean;
  dailyMilkAvailable: boolean;
}

function drawDailyMilkBadge(ctx: CanvasRenderingContext2D, npc: NpcState, timeSec: number) {
  const cx = Math.round(npc.x * TILE_SIZE);
  const bob = Math.round(Math.sin(timeSec * 3.2) * 1.2);
  const by = Math.round(npc.y * TILE_SIZE) - 34 + bob;
  // Crisp tiny parchment pill & milk bottle icon
  drawOutlinedRect(ctx, cx - 5, by - 5, 10, 10, '#FFF7E2', '#4D260E');
  // Red foil bottle cap + glass neck + fresh milk fill
  px(ctx, cx - 1, by - 3, 2, 1, '#D84B3E');
  px(ctx, cx - 1, by - 2, 2, 1, '#CFE8F5');
  px(ctx, cx - 2, by - 1, 4, 4, '#FFFFFF');
  px(ctx, cx - 1, by + 1, 2, 1, '#8CCBE6');
}

export function renderPastureScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: PastureInteractId | null,
  timeSec: number,
  env: OutdoorEnvState = { timeOfDay: 'afternoon', weather: 'sunny' },
  isFishing = false,
  unlockedFishCount = 0,
  pastureNpcs?: PastureNpcRenderState,
  cowMissing = false,
  cowQuestCompleted = false,
  giftBasketAvailable = false
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, HIRES_WIDTH, HIRES_HEIGHT);

  ctx.save();
  ctx.scale(HIRES_PIXEL_SCALE, HIRES_PIXEL_SCALE);

  drawPastureGround(ctx, timeSec);
  drawPasturePond(ctx, env, timeSec, nearTargetId === 'fishing_pond', isFishing);
  drawOutdoorRainPuddles(ctx, 'pasture', player, env, timeSec);
  drawOutdoorSkyBirdShadows(ctx, 'pasture', env, timeSec);
  drawPastureBarn(ctx, env, timeSec);
  drawPastureFencesAndTrees(ctx, timeSec, nearTargetId === 'north_street');

  const props: Array<{ y: number; draw: () => void }> = [
    {
      y: 63,
      draw: () => drawPastureMilkCans(ctx, 99, 63),
    },
    ...(cowQuestCompleted
      ? [
          {
            y: 72,
            draw: () =>
              drawPastureGiftBasket(
                ctx,
                161,
                72,
                nearTargetId === 'gift_basket',
                giftBasketAvailable,
                timeSec
              ),
          },
        ]
      : []),
    {
      y: 70,
      draw: () => drawPastureTroughAndHay(ctx, 184, 70, 217, 68, timeSec),
    },
    ...(cowMissing
      ? [
          {
            y: 118,
            draw: () => {
              // Empty trampled patch & muddy hoofprints where the missing Holstein cow grazed
              fillPixelBlob(ctx, 83, 114, 10, 4, '#4F7737');
              fillPixelBlob(ctx, 84, 115, 6, 3, '#72573E');
              for (const [hx, hy] of [
                [88, 111],
                [95, 105],
                [104, 96],
                [112, 85],
              ]) {
                px(ctx, hx, hy, 2, 1, '#4C3623');
                px(ctx, hx + 2, hy + 1, 2, 1, '#4C3623');
              }
            },
          },
        ]
      : [
          {
            y: 118,
            draw: () => drawPixelDairyCow(ctx, 83, 118, timeSec, 'right', cowQuestCompleted),
          },
        ]),
    {
      y: 126,
      draw: () => drawPixelDairyCow(ctx, 182, 126, timeSec, 'left'),
    },
    {
      y: 156,
      draw: () =>
        drawPastureFishingBoard(
          ctx,
          109,
          156,
          nearTargetId === 'fishing_board',
          unlockedFishCount
        ),
    },
    {
      y: player.y * TILE_SIZE,
      draw: () => drawPlayer(ctx, player, timeSec),
    },
  ];
  if (pastureNpcs) {
    props.push({
      y: pastureNpcs.naiba.y * TILE_SIZE,
      draw: () => drawNaibaNpc(ctx, pastureNpcs.naiba, timeSec),
    });
    if (pastureNpcs.cheganVisible && pastureNpcs.cheganOpacity > 0.01) {
      props.push({
        y: pastureNpcs.chegan.y * TILE_SIZE,
        draw: () =>
          drawCheganNpc(ctx, pastureNpcs.chegan, timeSec, pastureNpcs.cheganOpacity),
      });
    }
  }
  props.sort((a, b) => a.y - b.y);
  for (const item of props) {
    item.draw();
  }

  drawOutdoorSkyBirds(ctx, env, timeSec);
  drawParticles(ctx, particles);
  drawCourtyardWeatherAndTime(ctx, env, timeSec, 'pasture');

  if (pastureNpcs?.nearNaiba) {
    drawNpcPrompt(ctx, pastureNpcs.naiba, timeSec);
  } else if (pastureNpcs?.dailyMilkAvailable && !pastureNpcs.cheganVisible) {
    drawDailyMilkBadge(ctx, pastureNpcs.naiba, timeSec);
  } else if (nearTargetId) {
    const spot = PASTURE_INTERACTABLES.find((s) => s.id === nearTargetId);
    if (spot) {
      drawPromptBubble(
        ctx,
        spot.x * TILE_SIZE,
        spot.y * TILE_SIZE + spot.promptYOffset,
        timeSec
      );
    }
  }

  ctx.restore();
}
