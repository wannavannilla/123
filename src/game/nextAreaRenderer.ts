import {
  COURTYARD_INTERACTABLES,
  CourtyardInteractId,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './cabinData';
import {
  drawOutlinedRect,
  drawParticles,
  drawPlayer,
  drawPromptBubble,
  px,
} from './pixelRenderer';
import { CabinState, Particle, PlayerState } from './types';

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

function drawCourtyardWeatherAndTime(
  ctx: CanvasRenderingContext2D,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>,
  timeSec: number
) {
  // Weather effects (breezy swirling maple leaves / rainy pixel drops & puddles)
  if (env.weather === 'breezy') {
    for (let i = 0; i < 12; i++) {
      const lx = Math.round(((i * 37 + timeSec * (24 + (i % 3) * 6)) % (VIRTUAL_WIDTH + 16)) - 8);
      const ly = Math.round(
        ((i * 23 + timeSec * (11 + (i % 4) * 3) + Math.sin(timeSec * 2.5 + i) * 6) %
          (VIRTUAL_HEIGHT + 12)) -
          6
      );
      px(ctx, lx, ly, 2, 1, i % 3 === 0 ? '#E65E44' : i % 2 === 0 ? '#F29A5C' : '#F4C7CE');
    }
  } else if (env.weather === 'rainy') {
    ctx.save();
    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(12, 20, 44, 0.18)' : 'rgba(56, 84, 120, 0.22)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(165, 198, 240, 0.42)' : 'rgba(205, 232, 255, 0.56)';
    for (let i = 0; i < 48; i++) {
      const rx = ((i * 31 + Math.floor(timeSec * 95)) % (VIRTUAL_WIDTH + 16)) - 8;
      const ry = ((i * 23 + Math.floor(timeSec * 185)) % (VIRTUAL_HEIGHT + 16)) - 8;
      ctx.fillRect(rx, ry, 1, 4);
      ctx.fillRect(rx - 1, ry + 3, 1, 3);
    }

    // Subtle puddle splash rings along stone path
    for (let i = 0; i < 4; i++) {
      const phase = (timeSec * 2.2 + i * 0.75) % 1;
      if (phase < 0.45) {
        const sx = 118 + ((i * 11) % 20);
        const sy = 76 + ((i * 29) % 88);
        const r = Math.round(phase * 6);
        ctx.fillStyle = `rgba(210, 236, 255, ${(0.45 * (1 - phase / 0.45)).toFixed(2)})`;
        ctx.fillRect(sx - r, sy, Math.max(1, r * 2), 1);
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

    // Warm lantern & cabin window glow pools at night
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
  ctx.restore();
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
  drawParticles(ctx, particles);
  drawCourtyardPixelMist(ctx, player, timeSec);
  drawCourtyardWeatherAndTime(ctx, env, timeSec);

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
