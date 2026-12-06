import {
  COURTYARD_INTERACTABLES,
  CourtyardInteractId,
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
  px,
} from './pixelRenderer';
import { CabinState, NpcState, Particle, PlayerState } from './types';

function fillPixelBlob(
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

function drawGrassTuft(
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

function drawWildflower(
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
  // Seamless rich Stardew meadow grass base
  px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, '#598740');

  // Organic rolling moss & sunlit meadow patches (zero grid seams)
  const darkPatches = [
    { x: 34, y: 74, rx: 24, ry: 12 },
    { x: 188, y: 82, rx: 28, ry: 14 },
    { x: 64, y: 142, rx: 32, ry: 14 },
    { x: 204, y: 146, rx: 26, ry: 12 },
    { x: 90, y: 66, rx: 16, ry: 8 },
  ];
  for (const p of darkPatches) {
    fillPixelBlob(ctx, p.x, p.y, p.rx, p.ry, '#4B7635');
    fillPixelBlob(ctx, p.x + 3, p.y + 2, p.rx * 0.58, p.ry * 0.55, '#41682E');
  }

  const sunlitPatches = [
    { x: 86, y: 86, rx: 20, ry: 10 },
    { x: 158, y: 112, rx: 22, ry: 11 },
    { x: 52, y: 116, rx: 18, ry: 9 },
    { x: 170, y: 64, rx: 18, ry: 8 },
    { x: 100, y: 156, rx: 16, ry: 8 },
  ];
  for (const p of sunlitPatches) {
    fillPixelBlob(ctx, p.x, p.y, p.rx, p.ry, '#6A9B4B');
    fillPixelBlob(ctx, p.x - 2, p.y - 1, p.rx * 0.55, p.ry * 0.5, '#79AB54');
  }

  // Subtle dappled pixel blade texture across meadow
  for (let row = 3; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const seed = row * 19 + col * 11;
      const gx = col * TILE_SIZE + (seed % 11) + 2;
      const gy = row * TILE_SIZE + ((seed * 3) % 11) + 2;
      if (gx > 106 && gx < 150) continue; // keep path clear
      if (gx > 74 && gx < 114 && gy > 92 && gy < 110) continue;

      if (seed % 3 === 0) {
        const sway = Math.sin(timeSec * 1.9 + col * 0.8 + row * 0.5) > 0.55 ? 1 : 0;
        drawGrassTuft(ctx, gx, gy, sway, seed % 2 === 0);
      } else if (seed % 5 === 1) {
        px(ctx, gx, gy, 2, 1, '#436B30');
        px(ctx, gx + 1, gy - 1, 1, 1, '#71A350');
      }
    }
  }

  // Stardew wildflowers tucked around clearings & path edges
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
    drawWildflower(ctx, f.x, f.y, f.c);
  }

  // Packed dirt path shoulder with organic rounded grass overlap
  px(ctx, 111, 51, 34, 132, '#54402E');
  px(ctx, 113, 51, 30, 132, '#7D6045');
  px(ctx, 116, 51, 24, 132, '#917152');
  // Worn lighter center tread & tiny pebbles
  for (let py = 54; py < 180; py += 6) {
    const wobble = ((py * 7) % 5) - 2;
    px(ctx, 121 + wobble, py, 14, 3, '#9E7D5C');
    if (py % 12 === 0) {
      px(ctx, 115 + (py % 7), py + 2, 2, 1, '#664E38');
      px(ctx, 136 - (py % 5), py + 1, 2, 1, '#B39370');
    }
  }

  // Grassy tufts nibbling softly over the dirt path border
  for (let gy = 56; gy < 172; gy += 11) {
    const offsetL = (gy * 3) % 4;
    const offsetR = (gy * 5) % 4;
    fillPixelBlob(ctx, 111 + (offsetL % 2), gy, 3, 2, '#517D39');
    fillPixelBlob(ctx, 145 - (offsetR % 2), gy + 4, 3, 2, '#517D39');
    px(ctx, 112 + (offsetL % 2), gy - 1, 1, 1, '#79AC54');
    px(ctx, 144 - (offsetR % 2), gy + 3, 1, 1, '#79AC54');
  }

  // Branch spur path toward the ancient stone lantern (left)
  fillPixelBlob(ctx, 94, 102, 20, 6, '#5A4532');
  fillPixelBlob(ctx, 94, 102, 18, 5, '#836549');
  const spurStones = [
    { x: 105, y: 101, rx: 5, ry: 3 },
    { x: 92, y: 103, rx: 6, ry: 3 },
    { x: 79, y: 100, rx: 5, ry: 3 },
  ];
  for (const s of spurStones) {
    fillPixelBlob(ctx, s.x, s.y + 1, s.rx + 1, s.ry + 1, '#4A423A');
    fillPixelBlob(ctx, s.x, s.y, s.rx, s.ry, '#9A9287');
    fillPixelBlob(ctx, s.x - 1, s.y - 1, s.rx - 2, s.ry - 1, '#BBB3A6');
  }

  // Rounded Stardew stepping flagstones down the main path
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
    fillPixelBlob(ctx, s.x, s.y + 1, s.rx + 1, s.ry + 1, '#443B33');
    fillPixelBlob(ctx, s.x, s.y, s.rx, s.ry, '#7C746B');
    fillPixelBlob(ctx, s.x, s.y - 1, s.rx - 1, s.ry - 1, '#9E968A');
    px(ctx, s.x - Math.floor(s.rx * 0.55), s.y - s.ry + 1, Math.max(3, s.rx), 1, '#C4BCB0');
  }

  // Scattered fallen crimson maple leaves (especially near right maple tree)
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

function drawPineTree(ctx: CanvasRenderingContext2D, cx: number, cy: number, timeSec = 0) {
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

function drawRedMapleTree(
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

function drawStoneLantern(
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

function drawShrubCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, flower = false) {
  fillPixelBlob(ctx, cx, cy + 1, rx + 1, ry + 1, '#1B341E');
  fillPixelBlob(ctx, cx, cy, rx, ry, '#2E5630');
  fillPixelBlob(ctx, cx - 2, cy - 1, Math.max(2, rx - 3), Math.max(2, ry - 2), '#457840');
  fillPixelBlob(ctx, cx - 3, cy - 2, Math.max(1, rx - 5), Math.max(1, ry - 3), '#629C50');
  if (flower) {
    px(ctx, cx - 3, cy - 2, 2, 1, '#F7B2BE');
    px(ctx, cx + 2, cy - 1, 2, 1, '#FFF3D1');
  }
}

function drawStardewFenceRun(ctx: CanvasRenderingContext2D, startX: number, endX: number, yBase: number) {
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

type OutdoorSceneKind = 'courtyard' | 'street' | 'street_east' | 'pasture';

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

function drawOutdoorRainPuddles(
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

function drawCourtyardWeatherAndTime(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>,
  timeSec: number,
  sceneKind: OutdoorSceneKind = 'courtyard'
) {
  // Weather-specific atmospheric effects
  if (env.weather === 'sunny') {
    ctx.save();
    if (env.timeOfDay === 'night') {
      // Clear starry night: cool silver moonlight halo + gentle fireflies
      const moonHalo = ctx.createRadialGradient(224, 20, 4, 224, 20, 96);
      moonHalo.addColorStop(0, 'rgba(195, 224, 255, 0.24)');
      moonHalo.addColorStop(0.45, 'rgba(135, 178, 240, 0.10)');
      moonHalo.addColorStop(1, 'rgba(100, 145, 220, 0)');
      ctx.fillStyle = moonHalo;
      ctx.fillRect(110, 0, 146, 120);

      if (sceneKind === 'courtyard' || sceneKind === 'pasture') {
        for (let i = 0; i < 6; i++) {
          const fx = Math.round(32 + ((i * 39 + Math.sin(timeSec * 0.9 + i) * 14) % 196));
          const fy = Math.round(76 + ((i * 23 + Math.cos(timeSec * 1.1 + i * 2) * 10) % 88));
          const glow = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 3.5 + i * 1.7));
          ctx.fillStyle = `rgba(220, 255, 140, ${glow.toFixed(2)})`;
          ctx.fillRect(fx, fy, 2, 2);
        }
      }
    } else {
      const isSunset = env.timeOfDay === 'sunset';
      const isMorning = env.timeOfDay === 'morning';
      const haloX = isSunset ? 28 : 34;
      const haloY = 14;
      const pulse = 0.92 + 0.08 * Math.sin(timeSec * 0.9);

      // Radiant solar light halo (光晕特效)
      const sunHalo = ctx.createRadialGradient(haloX, haloY, 4, haloX, haloY, 150);
      if (isSunset) {
        sunHalo.addColorStop(0, `rgba(255, 212, 138, ${(0.34 * pulse).toFixed(2)})`);
        sunHalo.addColorStop(0.4, `rgba(255, 148, 86, ${(0.18 * pulse).toFixed(2)})`);
        sunHalo.addColorStop(1, 'rgba(255, 110, 64, 0)');
      } else if (isMorning) {
        sunHalo.addColorStop(0, `rgba(255, 248, 206, ${(0.32 * pulse).toFixed(2)})`);
        sunHalo.addColorStop(0.42, `rgba(255, 230, 156, ${(0.14 * pulse).toFixed(2)})`);
        sunHalo.addColorStop(1, 'rgba(255, 224, 150, 0)');
      } else {
        sunHalo.addColorStop(0, `rgba(255, 250, 214, ${(0.30 * pulse).toFixed(2)})`);
        sunHalo.addColorStop(0.42, `rgba(255, 234, 168, ${(0.13 * pulse).toFixed(2)})`);
        sunHalo.addColorStop(1, 'rgba(255, 232, 168, 0)');
      }
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      // Secondary subtle lens-flare bloom ring
      const flareGlow = ctx.createRadialGradient(92, 46, 2, 92, 46, 38);
      flareGlow.addColorStop(
        0,
        isSunset ? 'rgba(255, 194, 128, 0.14)' : 'rgba(255, 246, 198, 0.12)'
      );
      flareGlow.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = flareGlow;
      ctx.fillRect(54, 8, 76, 76);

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

    // Scene-tailored swirling maple leaves / sakura petals / dandelion fluff
    for (let i = 0; i < 14; i++) {
      const lx = Math.round(((i * 37 + timeSec * (26 + (i % 3) * 7)) % (VIRTUAL_WIDTH + 16)) - 8);
      const ly = Math.round(
        ((i * 23 + timeSec * (11 + (i % 4) * 3) + Math.sin(timeSec * 2.7 + i) * 6) %
          (VIRTUAL_HEIGHT + 12)) -
          6
      );
      let col = '#F4C7CE';
      if (sceneKind === 'courtyard') {
        col = i % 3 === 0 ? '#E65E44' : i % 2 === 0 ? '#F29A5C' : '#F4C7CE';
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

  // Unified global time-of-day outdoor lighting
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  if (env.timeOfDay === 'morning') {
    grad.addColorStop(0, 'rgba(255, 245, 208, 0.10)');
    grad.addColorStop(1, 'rgba(195, 224, 252, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (env.timeOfDay === 'afternoon') {
    grad.addColorStop(0, 'rgba(255, 246, 210, 0.05)');
    grad.addColorStop(1, 'rgba(255, 230, 175, 0.02)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (env.timeOfDay === 'sunset') {
    grad.addColorStop(0, 'rgba(255, 134, 64, 0.25)');
    grad.addColorStop(0.55, 'rgba(225, 96, 56, 0.20)');
    grad.addColorStop(1, 'rgba(150, 52, 48, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else {
    grad.addColorStop(0, 'rgba(14, 22, 58, 0.48)');
    grad.addColorStop(1, 'rgba(8, 12, 34, 0.58)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    if (sceneKind === 'courtyard') {
      // Warm lantern glow pool at night
      const lanGlow = ctx.createRadialGradient(
        4.2 * TILE_SIZE,
        5.0 * TILE_SIZE,
        2,
        4.2 * TILE_SIZE,
        5.0 * TILE_SIZE,
        36
      );
      lanGlow.addColorStop(0, 'rgba(255, 212, 110, 0.28)');
      lanGlow.addColorStop(1, 'rgba(255, 190, 80, 0)');
      ctx.fillStyle = lanGlow;
      ctx.fillRect(4.2 * TILE_SIZE - 36, 5.0 * TILE_SIZE - 36, 72, 72);
    }
  }
  ctx.restore();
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

function drawOutdoorSkyBirdShadows(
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

function drawOutdoorSkyBirds(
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
  env: Pick<CabinState, 'timeOfDay' | 'weather'> = { timeOfDay: 'afternoon', weather: 'sunny' }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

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

function drawStreetCobblestoneGround(ctx: CanvasRenderingContext2D) {
  // Warm sandy-earth base beneath cobblestones
  px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, '#766654');

  // North sidewalk / stone porch apron (y: 52..68)
  px(ctx, 0, 50, VIRTUAL_WIDTH, 18, '#8E806E');
  px(ctx, 0, 66, VIRTUAL_WIDTH, 2, '#584B3E');
  px(ctx, 0, 68, VIRTUAL_WIDTH, 1, '#A69884');
  for (let x = 2; x < VIRTUAL_WIDTH; x += 16) {
    px(ctx, x, 53, 14, 12, '#9D8E7B');
    px(ctx, x + 1, 54, 11, 2, '#B2A38F');
  }

  // Main cobblestone lane (y: 69..151)
  px(ctx, 0, 69, VIRTUAL_WIDTH, 82, '#73685B');
  for (let row = 0; row < 10; row++) {
    const sy = 71 + row * 8;
    const offset = (row % 2) * 7;
    for (let sx = -6 + offset; sx < VIRTUAL_WIDTH; sx += 14) {
      const hash = (row * 17 + sx * 13) & 7;
      const base =
        hash < 2 ? '#8B8073' : hash < 5 ? '#7E7366' : hash === 6 ? '#968A7B' : '#6E6357';
      px(ctx, sx, sy, 12, 6, '#584E44');
      px(ctx, sx, sy, 11, 5, base);
      px(ctx, sx + 1, sy, 8, 1, '#ACA090');
    }
  }

  // Subtle green moss & fallen blossom petals tucked in stone seams
  const mossSpots = [
    { x: 18, y: 77 },
    { x: 54, y: 125 },
    { x: 98, y: 93 },
    { x: 146, y: 133 },
    { x: 188, y: 85 },
    { x: 228, y: 117 },
  ];
  for (const m of mossSpots) {
    px(ctx, m.x, m.y, 4, 2, '#537D3B');
    px(ctx, m.x + 1, m.y, 2, 1, '#71A24F');
  }

  // South sidewalk curb before stone garden balustrade (y: 151..164)
  px(ctx, 0, 151, VIRTUAL_WIDTH, 2, '#A69884');
  px(ctx, 0, 153, VIRTUAL_WIDTH, 11, '#8C7E6C');
  for (let x = 0; x < VIRTUAL_WIDTH; x += 16) {
    px(ctx, x + 1, 154, 13, 8, '#9A8C79');
  }

  // South garden verge grass strip (y: 164..192)
  px(ctx, 0, 164, VIRTUAL_WIDTH, 28, '#4E7A38');
  px(ctx, 0, 164, VIRTUAL_WIDTH, 2, '#3C5E2B');
}

function drawStreetTeaHouseFacade(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay'>,
  timeSec: number
) {
  const isWarmLit = env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
  const winGlow = isWarmLit ? '#FFD878' : '#BCE2F0';
  const winHi = isWarmLit ? '#FFF4C8' : '#E8F8FF';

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
  drawOutlinedRect(ctx, 83, 31, 6, 7, flicker, '#331D12');
  px(ctx, 84, 32, 4, 5, '#FFF5C4');
  px(ctx, 84, 34, 4, 1, '#D9863B');
  px(ctx, 84, 37, 4, 1, '#331D12');

  // Two-step beveled granite doorstep & woven welcome mat
  px(ctx, 59, 52, 26, 6, '#4F4942');
  px(ctx, 60, 52, 24, 2, '#ABA396');
  px(ctx, 61, 54, 22, 3, '#948B7F');
  px(ctx, 63, 55, 18, 1, '#C7BEB2');
  px(ctx, 67, 52, 10, 2, '#A65C32'); // cozy welcome mat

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
  env: Pick<CabinState, 'timeOfDay'>
) {
  const isWarmLit = env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
  const glass = isWarmLit ? '#FFDA80' : '#CAE6EF';
  const glassHi = isWarmLit ? '#FFF4CE' : '#ECFAFF';

  // Connecting mossy garden stone wall between Tea Cabin & Bakery (x: 108..164, y: 20..53)
  px(ctx, 108, 26, 56, 27, '#4B4843');
  px(ctx, 108, 28, 56, 22, '#8F8A80');
  px(ctx, 108, 25, 56, 3, '#635F58');
  // Climbing ivy & green garden hedge peeking above wall
  fillPixelBlob(ctx, 124, 22, 14, 7, '#2E5931');
  fillPixelBlob(ctx, 123, 20, 10, 5, '#4A8242');
  fillPixelBlob(ctx, 148, 23, 12, 6, '#396839');
  px(ctx, 118, 30, 3, 5, '#4A8242');
  px(ctx, 152, 31, 3, 4, '#5EA050');

  // Neighboring Bakery / Pastry Shopfront (x: 164..246, y: 0..53)
  px(ctx, 164, 20, 82, 33, '#3B1D0D');
  px(ctx, 166, 22, 78, 29, '#F2E5CE');
  // Sage green wainscot & trim
  px(ctx, 166, 40, 78, 10, '#5E7C60');
  px(ctx, 166, 39, 78, 2, '#3D543F');
  px(ctx, 164, 49, 82, 4, '#6B6660');

  // Bakery showcase window & pastry silhouettes
  drawOutlinedRect(ctx, 174, 28, 26, 14, '#563018', '#2C1509');
  px(ctx, 176, 30, 22, 10, glass);
  px(ctx, 177, 31, 8, 3, glassHi);
  px(ctx, 178, 37, 4, 2, '#D88E42');
  px(ctx, 184, 37, 4, 2, '#E6A856');
  px(ctx, 190, 37, 4, 2, '#C87836');

  // Side shop door
  px(ctx, 212, 28, 18, 24, '#3B1D0D');
  px(ctx, 214, 30, 14, 21, '#6C8F6E');
  px(ctx, 216, 32, 10, 8, glass);
  px(ctx, 225, 42, 2, 2, '#F2C94C');

  // Striped cream & terracotta canvas awning over showcase window
  px(ctx, 170, 22, 34, 8, '#3D1E10');
  for (let ax = 171; ax < 203; ax += 4) {
    const isRed = ((ax - 171) / 4) % 2 === 0;
    px(ctx, ax, 23, 4, 6, isRed ? '#C8523E' : '#F4E8D1');
    px(ctx, ax, 28, 4, 2, isRed ? '#9E3A2A' : '#D5C3A5');
  }

  // Terracotta tile roof (y: 0..23)
  px(ctx, 160, 0, 90, 23, '#4B1F14');
  px(ctx, 162, 2, 86, 18, '#A64B33');
  for (let ry = 4; ry < 20; ry += 4) {
    px(ctx, 162, ry, 86, 1, '#7C3220');
    px(ctx, 162, ry + 1, 86, 1, '#C46246');
  }
  px(ctx, 160, 20, 90, 2, '#D8835C');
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
  px(ctx, cx - 4, baseY - 2, 8, 3, 'rgba(20, 16, 14, 0.32)');
  // Cast iron post & base
  px(ctx, cx - 3, baseY - 6, 6, 6, '#23262E');
  px(ctx, cx - 2, baseY - 5, 4, 4, '#3D424F');
  px(ctx, cx - 1, baseY - 28, 2, 23, '#23262E');
  px(ctx, cx - 1, baseY - 27, 1, 21, '#4C5262');
  // Lantern head
  drawOutlinedRect(ctx, cx - 4, baseY - 35, 8, 7, lit ? '#FFE47D' : '#9EBAC6', '#23262E');
  if (lit) {
    const flicker = Math.sin(timeSec * 5.4) * 0.08 + 0.92;
    px(ctx, cx - 2, baseY - 33, 4, 4, flicker > 0.9 ? '#FFF9D6' : '#FFD25A');
  }
  px(ctx, cx - 5, baseY - 36, 10, 2, '#23262E');
  px(ctx, cx - 2, baseY - 38, 4, 2, '#3D424F');
}

function drawStreetBench(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  px(ctx, cx - 13, baseY - 2, 26, 3, 'rgba(22, 16, 10, 0.30)');
  // Iron legs
  px(ctx, cx - 11, baseY - 8, 2, 8, '#2B2D35');
  px(ctx, cx + 9, baseY - 8, 2, 8, '#2B2D35');
  // Cedar backrest & seat slats
  drawOutlinedRect(ctx, cx - 12, baseY - 12, 24, 5, '#9F5E30', '#3B1E0D');
  px(ctx, cx - 11, baseY - 11, 22, 1, '#C47C45');
  drawOutlinedRect(ctx, cx - 13, baseY - 7, 26, 4, '#8A4E24', '#3B1E0D');
  px(ctx, cx - 12, baseY - 6, 24, 1, '#B36C3A');
}

function drawStreetSignpost(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  px(ctx, cx - 4, baseY - 2, 8, 3, 'rgba(20, 18, 14, 0.32)');
  // Timber post
  drawOutlinedRect(ctx, cx - 2, baseY - 22, 4, 22, '#7D4722', '#381C0C');
  px(ctx, cx - 1, baseY - 21, 1, 20, '#A56334');
  // Pointed directional boards
  drawOutlinedRect(ctx, cx - 7, baseY - 21, 16, 6, '#B87A44', '#381C0C');
  px(ctx, cx + 8, baseY - 20, 2, 4, '#B87A44');
  px(ctx, cx - 5, baseY - 19, 10, 1, '#F3DEC0');
  drawOutlinedRect(ctx, cx - 9, baseY - 14, 15, 5, '#A06635', '#381C0C');
  px(ctx, cx - 6, baseY - 12, 9, 1, '#E8CCA6');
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

function drawStreetSouthBalustrade(
  ctx: CanvasRenderingContext2D,
  hasSouthDirtPath = false
) {
  if (!hasSouthDirtPath) {
    // Continuous low stone balustrade & town shrubs along south verge (y: 158..192)
    px(ctx, 0, 160, VIRTUAL_WIDTH, 6, '#4B453F');
    px(ctx, 0, 161, VIRTUAL_WIDTH, 4, '#8D857B');
    px(ctx, 0, 161, VIRTUAL_WIDTH, 1, '#B5ADA2');
    for (let pxX = 8; pxX < VIRTUAL_WIDTH; pxX += 32) {
      drawOutlinedRect(ctx, pxX, 156, 8, 12, '#9A9288', '#423D38');
      px(ctx, pxX + 1, 157, 6, 2, '#C2BAB0');
    }
    for (let bx = 18; bx < VIRTUAL_WIDTH; bx += 28) {
      drawShrubCluster(ctx, bx, 179, 11, 5, bx % 56 === 18);
    }
    return;
  }

  // Left & Right low stone balustrade leaving central dirt-path gap (x: 108..148)
  px(ctx, 0, 160, 108, 6, '#4B453F');
  px(ctx, 0, 161, 108, 4, '#8D857B');
  px(ctx, 0, 161, 108, 1, '#B5ADA2');
  px(ctx, 148, 160, 108, 6, '#4B453F');
  px(ctx, 148, 161, 108, 4, '#8D857B');
  px(ctx, 148, 161, 108, 1, '#B5ADA2');

  for (const pxX of [8, 40, 72, 100, 148, 176, 208, 240]) {
    drawOutlinedRect(ctx, pxX, 156, 8, 12, '#9A9288', '#423D38');
    px(ctx, pxX + 1, 157, 6, 2, '#C2BAB0');
  }
  // Lush flowering shrubs along left & right south grass verge
  for (const bx of [18, 48, 82, 174, 206, 236]) {
    drawShrubCluster(ctx, bx, 179, 11, 5, bx === 18 || bx === 82 || bx === 174 || bx === 236);
  }
}

function drawStreetLaneExitMarker(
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

export function renderStreetScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: StreetInteractId | null,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> = { timeOfDay: 'afternoon', weather: 'sunny' },
  milkBoxStatus: StreetMilkBoxRenderStatus = { freshCount: 0, spoiledCount: 0 }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawStreetCobblestoneGround(ctx);
  drawOutdoorRainPuddles(ctx, 'street', player, env, timeSec);
  drawOutdoorSkyBirdShadows(ctx, 'street', env, timeSec);
  drawStreetTeaHouseFacade(ctx, env, timeSec);
  drawStreetShopfront(ctx, env);
  drawStreetLaneExitMarker(ctx, 'right', timeSec, nearTargetId === 'east_street');

  const isLampLit = env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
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
      draw: () => drawStreetSouthBalustrade(ctx, false),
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

  if (isLampLit) {
    ctx.save();
    const lampGlow = ctx.createRadialGradient(140, 26, 2, 140, 26, 48);
    lampGlow.addColorStop(0, 'rgba(255, 224, 128, 0.34)');
    lampGlow.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(92, 0, 96, 74);

    const porchGlow = ctx.createRadialGradient(86, 36, 2, 86, 36, 34);
    porchGlow.addColorStop(0, 'rgba(255, 214, 118, 0.30)');
    porchGlow.addColorStop(1, 'rgba(255, 180, 74, 0)');
    ctx.fillStyle = porchGlow;
    ctx.fillRect(52, 2, 68, 68);
    ctx.restore();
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
}

function drawStreetEastBuildings(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay'>
) {
  const isWarmLit = env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
  const glass = isWarmLit ? '#FFD97A' : '#BCE2F0';
  const glassHi = isWarmLit ? '#FFF4CE' : '#EAFAFF';

  // Left half-timbered flower shop house (x: 18..104, y: 0..53)
  px(ctx, 18, 22, 86, 31, '#3B1D0D');
  px(ctx, 20, 23, 82, 29, '#F4E8D2');
  px(ctx, 20, 23, 4, 29, '#6E3B1D');
  px(ctx, 98, 23, 4, 29, '#6E3B1D');
  px(ctx, 18, 49, 86, 4, '#6E6861');
  drawOutlinedRect(ctx, 32, 29, 16, 13, '#4B2814', '#2A1308');
  px(ctx, 34, 31, 12, 9, glass);
  px(ctx, 35, 32, 4, 3, glassHi);
  drawOutlinedRect(ctx, 72, 29, 16, 13, '#4B2814', '#2A1308');
  px(ctx, 74, 31, 12, 9, glass);
  px(ctx, 75, 32, 4, 3, glassHi);
  // Mossy slate roof
  px(ctx, 14, 0, 94, 24, '#2A221C');
  px(ctx, 16, 2, 90, 19, '#515D6E');
  for (let ry = 4; ry < 21; ry += 4) {
    px(ctx, 16, ry, 90, 1, '#3D4756');
    px(ctx, 16, ry + 1, 90, 1, '#68778C');
  }
  px(ctx, 14, 21, 94, 2, '#8F5B3C');

  // Center garden archway wall behind fountain plaza (x: 104..192, y: 18..53)
  px(ctx, 104, 26, 88, 27, '#4B4843');
  px(ctx, 104, 28, 88, 22, '#918B81');
  px(ctx, 104, 25, 88, 3, '#635F58');
  fillPixelBlob(ctx, 122, 22, 13, 6, '#2E5931');
  fillPixelBlob(ctx, 121, 20, 9, 4, '#4B8643');
  fillPixelBlob(ctx, 172, 22, 14, 7, '#2E5931');
  fillPixelBlob(ctx, 171, 20, 10, 5, '#55964B');

  // Right town bookshop & corner post office facade (x: 192..248, y: 0..53)
  px(ctx, 192, 20, 56, 33, '#3B1D0D');
  px(ctx, 194, 22, 52, 29, '#EAE0CB');
  px(ctx, 194, 39, 52, 11, '#4C6478');
  px(ctx, 192, 49, 56, 4, '#6B6660');
  drawOutlinedRect(ctx, 202, 27, 24, 13, '#4B2814', '#2A1308');
  px(ctx, 204, 29, 20, 9, glass);
  px(ctx, 205, 30, 7, 3, glassHi);
  // Warm book spines inside window
  px(ctx, 205, 35, 3, 3, '#B54434');
  px(ctx, 209, 34, 3, 4, '#D99E38');
  px(ctx, 213, 35, 3, 3, '#497B56');
  px(ctx, 217, 35, 3, 3, '#7C4B32');
  // Cedar shingled roof
  px(ctx, 188, 0, 64, 22, '#341D12');
  px(ctx, 190, 2, 60, 17, '#874931');
  for (let ry = 4; ry < 19; ry += 4) {
    px(ctx, 190, ry, 60, 1, '#683421');
    px(ctx, 190, ry + 1, 60, 1, '#A65D41');
  }
  px(ctx, 188, 19, 64, 2, '#C9805A');
}

function drawStreetEastFlowerStall(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  // Soft shadow
  px(ctx, cx - 22, baseY - 2, 44, 4, 'rgba(22, 16, 10, 0.30)');
  // Timber canopy posts
  px(ctx, cx - 20, baseY - 24, 3, 23, '#5C3218');
  px(ctx, cx + 17, baseY - 24, 3, 23, '#5C3218');
  // Striped sage & cream flower-stall awning
  px(ctx, cx - 23, baseY - 30, 46, 9, '#2D1A0E');
  for (let ax = cx - 22; ax < cx + 22; ax += 4) {
    const isGreen = Math.floor((ax - (cx - 22)) / 4) % 2 === 0;
    px(ctx, ax, baseY - 29, 4, 6, isGreen ? '#4F8254' : '#F6EBD4');
    px(ctx, ax, baseY - 23, 4, 2, isGreen ? '#39603D' : '#D9C7A7');
  }
  // Wooden display bench & blossom buckets
  drawOutlinedRect(ctx, cx - 20, baseY - 10, 40, 10, '#9E6134', '#3B1E0D');
  px(ctx, cx - 19, baseY - 9, 38, 2, '#C27E47');
  // Three flower pots/buckets: sunflowers, blush roses, lavender
  const buckets = [
    { dx: -13, stem: '#497A39', petals: ['#F8CF47', '#FFE97D'], center: '#6E3B1D' },
    { dx: 0, stem: '#447037', petals: ['#EC6B82', '#FFB4C0'], center: '#FFF3D8' },
    { dx: 13, stem: '#4F7A41', petals: ['#9C75D6', '#C8B2F0'], center: '#F2E8FF' },
  ];
  for (const b of buckets) {
    drawOutlinedRect(ctx, cx + b.dx - 5, baseY - 13, 10, 6, '#B86A42', '#422010');
    px(ctx, cx + b.dx - 4, baseY - 16, 8, 4, b.stem);
    px(ctx, cx + b.dx - 4, baseY - 19, 3, 3, b.petals[0]);
    px(ctx, cx + b.dx + 1, baseY - 19, 3, 3, b.petals[1]);
    px(ctx, cx + b.dx - 1, baseY - 20, 3, 3, b.petals[0]);
    px(ctx, cx + b.dx, baseY - 18, 1, 1, b.center);
  }
}

function drawStreetEastFountain(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number
) {
  px(ctx, cx - 18, baseY - 2, 36, 4, 'rgba(20, 18, 14, 0.30)');
  // Stone basin rim & water pool
  drawOutlinedRect(ctx, cx - 17, baseY - 11, 34, 11, '#8C867E', '#3E3A36');
  px(ctx, cx - 15, baseY - 10, 30, 2, '#B6B0A6');
  px(ctx, cx - 14, baseY - 8, 28, 5, '#4A8BB5');
  px(ctx, cx - 12, baseY - 7, 24, 3, '#69AFD8');
  // Animated water shimmer ripples
  const ripShift = Math.floor(timeSec * 4) % 4;
  px(ctx, cx - 10 + ripShift, baseY - 6, 4, 1, '#CBEFFF');
  px(ctx, cx + 5 - ripShift, baseY - 5, 5, 1, '#CBEFFF');

  // Carved stone center pedestal & bubbling spout
  drawOutlinedRect(ctx, cx - 4, baseY - 19, 8, 12, '#99938B', '#3E3A36');
  drawOutlinedRect(ctx, cx - 6, baseY - 21, 12, 3, '#B5AFA5', '#3E3A36');
  const jetH = 4 + Math.round((Math.sin(timeSec * 7.5) * 0.5 + 0.5) * 2);
  px(ctx, cx - 1, baseY - 21 - jetH, 2, jetH, '#BFEAFF');
  px(ctx, cx - 2, baseY - 21 - jetH, 1, 2, '#FFFFFF');
  px(ctx, cx + 1, baseY - 20 - Math.max(1, jetH - 2), 1, 2, '#E5F7FF');
}

function drawStreetEastNoticePostbox(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  // Wooden town noticeboard (left of postbox)
  const nbX = cx - 9;
  px(ctx, nbX - 9, baseY - 2, 18, 3, 'rgba(20, 16, 12, 0.30)');
  px(ctx, nbX - 6, baseY - 12, 2, 12, '#5A3017');
  px(ctx, nbX + 4, baseY - 12, 2, 12, '#5A3017');
  drawOutlinedRect(ctx, nbX - 9, baseY - 23, 18, 13, '#A66A38', '#3B1E0D');
  px(ctx, nbX - 7, baseY - 21, 14, 9, '#7E4D26');
  // Pinned town flyers
  px(ctx, nbX - 6, baseY - 20, 5, 6, '#FFF6DA');
  px(ctx, nbX - 5, baseY - 19, 3, 1, '#C8523E');
  px(ctx, nbX, baseY - 19, 6, 5, '#E4F1D6');
  px(ctx, nbX + 2, baseY - 20, 1, 1, '#F2C94C');

  // Painted emerald postbox beside noticeboard
  const pbX = cx + 9;
  px(ctx, pbX - 4, baseY - 2, 8, 3, 'rgba(20, 16, 12, 0.30)');
  drawOutlinedRect(ctx, pbX - 4, baseY - 16, 8, 16, '#3B6F4B', '#1E3826');
  px(ctx, pbX - 3, baseY - 17, 6, 2, '#4F8E62');
  px(ctx, pbX - 2, baseY - 13, 4, 2, '#1A241E');
  px(ctx, pbX - 2, baseY - 9, 4, 3, '#EADCB8');
}

export function renderStreetEastScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  particles: Particle[],
  nearTargetId: StreetEastInteractId | null,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'> = { timeOfDay: 'afternoon', weather: 'sunny' }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawStreetCobblestoneGround(ctx);
  drawStreetEastSouthDirtPath(ctx, timeSec, nearTargetId === 'south_pasture');
  drawOutdoorRainPuddles(ctx, 'street_east', player, env, timeSec);
  drawOutdoorSkyBirdShadows(ctx, 'street_east', env, timeSec);
  drawStreetEastBuildings(ctx, env);
  drawStreetLaneExitMarker(ctx, 'left', timeSec, nearTargetId === 'west_street');

  const isLampLit = env.timeOfDay === 'sunset' || env.timeOfDay === 'night';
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
      draw: () => drawStreetEastFountain(ctx, 148, 71, timeSec),
    },
    {
      y: 62,
      draw: () => drawStreetEastNoticePostbox(ctx, 216, 62),
    },
    {
      y: 166,
      draw: () => drawStreetSouthBalustrade(ctx, true),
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

  if (isLampLit) {
    ctx.save();
    const lampGlow = ctx.createRadialGradient(108, 26, 2, 108, 26, 48);
    lampGlow.addColorStop(0, 'rgba(255, 224, 128, 0.34)');
    lampGlow.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(60, 0, 96, 74);
    ctx.restore();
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
}

function drawPastureGround(ctx: CanvasRenderingContext2D, timeSec: number) {
  // Lush sunlit pasture meadow
  px(ctx, 0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, '#5E9141');

  const darkerClover = [
    { x: 38, y: 95, rx: 28, ry: 14 },
    { x: 185, y: 98, rx: 32, ry: 15 },
    { x: 86, y: 152, rx: 30, ry: 13 },
    { x: 210, y: 156, rx: 24, ry: 12 },
  ];
  for (const p of darkerClover) {
    fillPixelBlob(ctx, p.x, p.y, p.rx, p.ry, '#4E7C36');
    fillPixelBlob(ctx, p.x + 2, p.y + 2, p.rx * 0.55, p.ry * 0.52, '#436E2E');
  }

  const sunlitMeadow = [
    { x: 128, y: 112, rx: 32, ry: 16 },
    { x: 66, y: 120, rx: 22, ry: 11 },
    { x: 162, y: 142, rx: 24, ry: 12 },
    { x: 204, y: 78, rx: 20, ry: 10 },
  ];
  for (const p of sunlitMeadow) {
    fillPixelBlob(ctx, p.x, p.y, p.rx, p.ry, '#6FA54E');
    fillPixelBlob(ctx, p.x - 2, p.y - 1, p.rx * 0.52, p.ry * 0.48, '#80B759');
  }

  // Packed-earth dirt path entering from north gate (x: 114..142, y: 0..84)
  px(ctx, 113, 0, 30, 80, '#54402E');
  px(ctx, 115, 0, 26, 80, '#7D6045');
  px(ctx, 118, 0, 20, 80, '#917152');
  fillPixelBlob(ctx, 128, 79, 24, 11, '#54402E');
  fillPixelBlob(ctx, 128, 79, 22, 9, '#86674B');
  fillPixelBlob(ctx, 102, 74, 24, 9, '#54402E');
  fillPixelBlob(ctx, 102, 74, 22, 7, '#86674B');

  for (let py = 4; py < 78; py += 6) {
    const wobble = ((py * 7) % 5) - 2;
    px(ctx, 122 + wobble, py, 12, 3, '#9E7D5C');
    px(ctx, 116 + (py % 4), py + 2, 2, 1, '#664E38');
    px(ctx, 136 - (py % 3), py + 1, 2, 1, '#B39370');
  }
  for (let gy = 6; gy < 72; gy += 10) {
    fillPixelBlob(ctx, 113, gy, 3, 2, '#55873B');
    fillPixelBlob(ctx, 143, gy + 4, 3, 2, '#55873B');
  }

  // Meadow grass tufts & white/buttercup pasture daisies
  for (let row = 4; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const seed = row * 23 + col * 13;
      const gx = col * TILE_SIZE + (seed % 11) + 2;
      const gy = row * TILE_SIZE + ((seed * 3) % 11) + 2;
      if (gx > 106 && gx < 150 && gy < 86) continue;
      if (gx > 20 && gx < 74 && gy > 130 && gy < 166) continue; // keep pasture pond clear
      if (gx > 94 && gx < 124 && gy > 132 && gy < 162) continue; // keep fishing dex board clear
      if (seed % 3 === 0) {
        const sway = Math.sin(timeSec * 2.0 + col * 0.7 + row * 0.5) > 0.55 ? 1 : 0;
        drawGrassTuft(ctx, gx, gy, sway, seed % 2 === 0);
      }
    }
  }

  const daisies = [
    { x: 32, y: 98, c: '#FFF8DF' },
    { x: 136, y: 154, c: '#FFF8DF' },
    { x: 144, y: 104, c: '#F8C4CF' },
    { x: 214, y: 102, c: '#FFF8DF' },
    { x: 228, y: 148, c: '#FFE47D' },
  ];
  for (const d of daisies) {
    drawWildflower(ctx, d.x, d.y, d.c);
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

function drawPixelDairyCow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number,
  facing: 'left' | 'right'
) {
  const dir = facing === 'right' ? 1 : -1;
  const chewOffset = Math.sin(timeSec * 4.2 + cx) > 0.4 ? 1 : 0;
  const tailSwing = Math.round(Math.sin(timeSec * 5.0 + baseY) * 1.4);

  // Soft ground shadow
  fillPixelBlob(ctx, cx, baseY - 1, 12, 4, 'rgba(20, 26, 16, 0.30)');

  // Hooves & sturdy white legs
  for (const lx of [-7, -4, 3, 6]) {
    px(ctx, cx + lx, baseY - 6, 2, 5, '#F5F1E6');
    px(ctx, cx + lx, baseY - 2, 2, 2, '#2B282A');
  }

  // Plump Holstein cow torso with dark-charcoal outline
  drawOutlinedRect(ctx, cx - 9, baseY - 16, 18, 11, '#F8F4EA', '#2C2523');
  px(ctx, cx - 8, baseY - 15, 16, 2, '#FFFFFF');
  // Iconic black cow spots
  px(ctx, cx - 6, baseY - 14, 5, 4, '#2A272B');
  px(ctx, cx + 1, baseY - 12, 5, 4, '#2A272B');
  px(ctx, cx - 2, baseY - 9, 3, 3, '#2A272B');
  // Pink udder peek
  px(ctx, cx - 1, baseY - 5, 4, 2, '#F2AEBC');

  // Swishing tail on back end
  const tailX = cx - dir * 10;
  px(ctx, tailX, baseY - 14, 2, 5, '#2C2523');
  px(ctx, tailX + tailSwing, baseY - 9, 2, 2, '#2A272B');

  // Head & floppy ears + rosy muzzle on front side
  const hx = cx + dir * 8;
  const hy = baseY - 17 + chewOffset;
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
  env: Pick<CabinState, 'timeOfDay' | 'weather'> = { timeOfDay: 'afternoon', weather: 'sunny' },
  isFishing = false,
  unlockedFishCount = 0,
  pastureNpcs?: PastureNpcRenderState
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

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
    {
      y: 70,
      draw: () => drawPastureTroughAndHay(ctx, 184, 70, 217, 68, timeSec),
    },
    {
      y: 118,
      draw: () => drawPixelDairyCow(ctx, 83, 118, timeSec, 'right'),
    },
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
}
