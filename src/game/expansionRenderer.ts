import { TimeOfDay, WeatherType } from './types';
import { FlowerGreenhouseInteractId, GreenhousePotId } from './expansionData';

function hpx(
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

function hRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  border: string
) {
  hpx(ctx, x, y, w, h, border);
  hpx(ctx, x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4), fill);
}

export interface GreenhousePotVisualState {
  wateredDay: number | null;
  harvestedDay: number | null;
}

export function renderFlowerGreenhouseScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  _timeOfDay: TimeOfDay,
  weather: WeatherType,
  dayCount: number,
  potStates: Record<GreenhousePotId, GreenhousePotVisualState>,
  highlightedSpot: FlowerGreenhouseInteractId | null
) {
  // 1. Terracotta & mossy stone checkerboard floor (512x384)
  hpx(ctx, 0, 0, 512, 384, '#2A3B2C');
  for (let ty = 2; ty < 11; ty++) {
    for (let tx = 1; tx < 15; tx++) {
      const px = tx * 32;
      const py = ty * 32;
      const isAlt = (tx + ty) % 2 === 0;
      const base = isAlt ? '#B87A56' : '#A66947';
      const hi = isAlt ? '#CA8B66' : '#B77855';
      const sh = '#7C4B31';
      hpx(ctx, px, py, 32, 32, sh);
      hpx(ctx, px + 1, py + 1, 30, 30, base);
      hpx(ctx, px + 2, py + 2, 26, 2, hi);
      // Subtle moss flecks in corners
      if ((tx * 7 + ty * 13) % 5 === 0) {
        hpx(ctx, px + 3, py + 26, 4, 3, '#5E8A47');
      }
    }
  }

  // 2. North glasshouse wall & wrought-iron conservatory framing (y: 0..74)
  const skyColor = weather === 'rainy' ? '#7E99A8' : '#AEE0F2';
  hpx(ctx, 32, 8, 448, 56, skyColor);
  // Distant garden greenery silhouettes behind glass
  for (let gx = 36; gx < 472; gx += 24) {
    const gh = 16 + ((gx * 7) % 12);
    hpx(ctx, gx, 64 - gh, 22, gh, '#4A7A49');
    hpx(ctx, gx + 4, 64 - gh + 2, 12, 6, '#62985A');
  }
  // Wrought-iron mullions & arched transom
  for (let mx = 32; mx <= 480; mx += 56) {
    hpx(ctx, mx, 6, 4, 62, '#2B3E33');
    hpx(ctx, mx + 1, 8, 1, 58, '#466152');
  }
  hpx(ctx, 28, 6, 456, 6, '#2B3E33');
  hpx(ctx, 28, 36, 456, 4, '#2B3E33');
  hpx(ctx, 28, 64, 456, 8, '#3B5445');
  // Glass specular sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let sx = 46; sx < 460; sx += 56) {
    ctx.fillRect(sx, 12, 6, 50);
  }

  // Side glass walls (west & east)
  hpx(ctx, 0, 0, 32, 384, '#24352B');
  hpx(ctx, 24, 12, 6, 360, '#466152');
  hpx(ctx, 480, 0, 32, 384, '#24352B');
  hpx(ctx, 482, 12, 6, 360, '#466152');

  // 3. Central Stone Watering Basin (x: 214..298, y: 90..148)
  const basinHl = highlightedSpot === 'watering_station';
  hRect(ctx, 214, 90, 84, 56, '#8F9B96', basinHl ? '#F5D061' : '#414C48');
  hRect(ctx, 224, 98, 64, 34, '#4CA3C8', '#336C85');
  // Water ripple
  const rippleX = 236 + Math.round(Math.sin(time * 2.2) * 6);
  hpx(ctx, rippleX, 112, 18, 2, '#9EE3F7');
  // Copper watering can on basin rim
  hRect(ctx, 272, 84, 16, 14, '#D98646', '#693B19');
  hpx(ctx, 264, 86, 8, 4, '#D98646'); // spout
  hpx(ctx, 288, 86, 5, 8, '#B86930'); // handle

  // 4. Helper to draw a wooden potting bench + 2 pots
  const drawBench = (x: number, y: number, w: number, h: number) => {
    hRect(ctx, x, y, w, h, '#9E653A', '#472814');
    // Plank lines
    hpx(ctx, x + 4, y + 6, w - 8, 2, '#B6794B');
    hpx(ctx, x + 4, y + h - 8, w - 8, 2, '#7B4A27');
  };

  // Left bench (Spring & Summer Camellias)
  drawBench(58, 122, 108, 122);
  // Center-south bench (Autumn & Winter Camellias)
  drawBench(202, 202, 108, 60);
  // Right bench (Mint & Rosemary Herbs)
  drawBench(346, 122, 108, 122);

  // 5. Render each pot with watered/harvested visual state
  const drawPot = (
    id: GreenhousePotId,
    cx: number,
    cy: number,
    petalColor: string,
    centerColor: string,
    isHerb = false
  ) => {
    const st = potStates[id];
    const watered = st.wateredDay === dayCount;
    const harvested = st.harvestedDay === dayCount;
    const hl = highlightedSpot === id;

    // Terracotta pot
    hRect(ctx, cx - 18, cy, 36, 24, '#C96E42', hl ? '#F8D45C' : '#5E2D16');
    hRect(ctx, cx - 21, cy - 4, 42, 8, '#D97B4D', hl ? '#F8D45C' : '#5E2D16');
    // Soil (dark moist if watered, dry tan if not)
    hpx(ctx, cx - 16, cy - 3, 32, 4, watered ? '#3A2316' : '#7D5A44');

    // Foliage
    const sway = Math.round(Math.sin(time * 2 + cx * 0.1) * 1.5);
    hpx(ctx, cx - 16 + sway, cy - 22, 32, 18, isHerb ? '#3E8A4A' : '#2E6B3A');
    hpx(ctx, cx - 12 + sway, cy - 28, 24, 14, isHerb ? '#58AD62' : '#408A4C');

    if (!harvested) {
      if (isHerb) {
        // Herb sprigs / tiny blossoms
        hpx(ctx, cx - 10 + sway, cy - 32, 4, 6, petalColor);
        hpx(ctx, cx + 4 + sway, cy - 34, 4, 8, petalColor);
        hpx(ctx, cx - 2 + sway, cy - 30, 4, 6, centerColor);
      } else {
        // Lush camellia blooms
        const blooms = [
          { dx: -9, dy: -24 },
          { dx: 5, dy: -27 },
          { dx: -1, dy: -17 },
        ];
        for (const b of blooms) {
          hpx(ctx, cx + b.dx + sway, cy + b.dy, 10, 9, petalColor);
          hpx(ctx, cx + b.dx + 3 + sway, cy + b.dy + 3, 4, 3, centerColor);
        }
      }
    }

    // Watered indicator droplet / sparkle
    if (watered && !harvested) {
      const bob = Math.round(Math.sin(time * 4 + cx) * 2);
      hpx(ctx, cx + 14, cy - 34 + bob, 4, 6, '#7BE0FF');
      hpx(ctx, cx + 15, cy - 36 + bob, 2, 2, '#FFFFFF');
    }
  };

  drawPot('camellia_spring', 112, 152, '#E84A6F', '#FFD966');
  drawPot('camellia_summer', 112, 214, '#F7F5EE', '#F2C94C');
  drawPot('camellia_autumn', 230, 224, '#F299B0', '#FFE066');
  drawPot('camellia_winter', 282, 224, '#FFFFFF', '#A5E3FF');
  drawPot('herb_mint', 400, 152, '#8DF0B2', '#D8FFEA', true);
  drawPot('herb_rosemary', 400, 214, '#9B9EFF', '#C8E8FF', true);

  // 6. South exit door & welcome mat (x: 224..288, y: 354..384)
  const exitHl = highlightedSpot === 'exit_street_east';
  hRect(ctx, 224, 344, 64, 16, '#6B8E4E', '#3A5228'); // moss welcome mat
  hRect(ctx, 228, 360, 56, 24, exitHl ? '#C98952' : '#965A2E', '#47250F');
  hpx(ctx, 250, 368, 12, 4, '#F5D061'); // downward exit indicator
}

// ============================================================================
// 2. Town Bookstore (小镇书屋 — 512x384 HIRES)
// ============================================================================

export function renderTownBookstoreScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  highlightedSpot: import('./expansionData').TownBookstoreInteractId | null
) {
  // 1. Warm oak plank floor
  hpx(ctx, 0, 0, 512, 384, '#2E1E14');
  for (let ty = 2; ty < 11; ty++) {
    for (let tx = 1; tx < 15; tx++) {
      const px = tx * 32;
      const py = ty * 32;
      const base = (tx + ty) % 2 === 0 ? '#9E683D' : '#8F5C34';
      hpx(ctx, px, py, 32, 32, '#5C381E');
      hpx(ctx, px + 1, py + 1, 30, 30, base);
      hpx(ctx, px + 1, py + 16, 30, 1, '#754827');
    }
  }

  // Central woven reading rug (x: 150..362, y: 170..300)
  hRect(ctx, 150, 170, 212, 130, '#8A2E2B', '#4F1816');
  hRect(ctx, 162, 182, 188, 106, '#A3433B', '#D9A75A');

  // 2. North tall wooden bookshelves (y: 8..76)
  hpx(ctx, 32, 8, 448, 68, '#4F2F1B');
  for (let bx = 40; bx < 464; bx += 64) {
    hRect(ctx, bx, 12, 58, 60, '#6B4226', '#361E0F');
    // Book spines
    const colors = ['#C94A4A', '#4A7BC9', '#5A9E5E', '#D9A74A', '#8D5CA8', '#C97B4A'];
    for (let row = 0; row < 2; row++) {
      const ry = 18 + row * 26;
      hpx(ctx, bx + 4, ry + 18, 50, 4, '#361E0F');
      for (let i = 0; i < 8; i++) {
        const c = colors[(bx + i + row * 3) % colors.length];
        const bh = 14 + ((i * 3) % 4);
        hpx(ctx, bx + 6 + i * 6, ry + (18 - bh), 5, bh, c);
      }
    }
  }

  // Side walls
  hpx(ctx, 0, 0, 36, 384, '#3B2314');
  hpx(ctx, 476, 0, 36, 384, '#3B2314');

  // 3. Center lectern — 《茶谷镇志》 (x: 218..294, y: 108..156)
  const chronHl = highlightedSpot === 'town_chronicle';
  hRect(ctx, 218, 108, 76, 48, '#7A4A28', chronHl ? '#F5D061' : '#3B200E');
  // Open parchment book
  hRect(ctx, 232, 114, 48, 30, '#F5E9C9', '#6B4A2B');
  hpx(ctx, 255, 116, 2, 26, '#8C6B4A');
  hpx(ctx, 237, 121, 14, 2, '#5C432B');
  hpx(ctx, 237, 126, 12, 2, '#5C432B');
  hpx(ctx, 261, 121, 14, 2, '#5C432B');
  hpx(ctx, 261, 126, 12, 2, '#5C432B');

  // 4. Left reading table — 《地方风物图鉴》 (x: 76..172, y: 144..208)
  const almanacHl = highlightedSpot === 'local_almanac';
  hRect(ctx, 76, 144, 96, 64, '#8A5632', almanacHl ? '#F5D061' : '#402412');
  hRect(ctx, 96, 156, 38, 28, '#D9E5C5', '#4E6B3A');
  hpx(ctx, 102, 162, 10, 10, '#E85A71'); // illustrated flower
  // Brass reading lamp
  const glow = 0.22 + Math.sin(time * 3) * 0.04;
  ctx.fillStyle = `rgba(255, 220, 130, ${glow})`;
  ctx.fillRect(136, 144, 28, 28);
  hRect(ctx, 144, 150, 12, 10, '#E8B84B', '#6B4E12');

  // 5. Right reading table — 《海上之市航海见闻录》 (x: 340..436, y: 144..208)
  const maritimeHl = highlightedSpot === 'maritime_log';
  hRect(ctx, 340, 144, 96, 64, '#8A5632', maritimeHl ? '#F5D061' : '#402412');
  hRect(ctx, 366, 156, 42, 28, '#CFE3F2', '#2E5475');
  hpx(ctx, 374, 164, 12, 6, '#3C7AA8'); // sea chart wave
  hpx(ctx, 390, 162, 10, 8, '#D9A74A'); // compass rose
  // Brass lamp
  ctx.fillStyle = `rgba(255, 220, 130, ${glow})`;
  ctx.fillRect(344, 144, 28, 28);
  hRect(ctx, 352, 150, 12, 10, '#E8B84B', '#6B4E12');

  // 6. South exit door
  const exitHl = highlightedSpot === 'exit_street_east';
  hRect(ctx, 224, 344, 64, 16, '#8A2E2B', '#4F1816');
  hRect(ctx, 228, 360, 56, 24, exitHl ? '#C98952' : '#965A2E', '#47250F');
  hpx(ctx, 250, 368, 12, 4, '#F5D061');
}

// ============================================================================
// 3. Bakery Workshop (烘焙工坊 — 512x384 HIRES)
// ============================================================================

export function renderBakeryWorkshopScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  highlightedSpot: import('./expansionData').BakeryWorkshopInteractId | null
) {
  // 1. Warm cream & terracotta kitchen tile floor
  hpx(ctx, 0, 0, 512, 384, '#3A2316');
  for (let ty = 2; ty < 11; ty++) {
    for (let tx = 1; tx < 15; tx++) {
      const px = tx * 32;
      const py = ty * 32;
      const base = (tx + ty) % 2 === 0 ? '#E6D2B5' : '#C98963';
      hpx(ctx, px, py, 32, 32, '#8F6A4A');
      hpx(ctx, px + 1, py + 1, 30, 30, base);
    }
  }

  // 2. North brick & timber wall (y: 0..78)
  hpx(ctx, 32, 8, 448, 70, '#B55B42');
  for (let by = 12; by < 74; by += 12) {
    const offset = (by / 12) % 2 === 0 ? 0 : 12;
    for (let bx = 34 + offset; bx < 470; bx += 24) {
      hpx(ctx, bx, by, 20, 8, '#C96B4F');
    }
  }
  hpx(ctx, 32, 74, 448, 6, '#5E3419');
  hpx(ctx, 0, 0, 32, 384, '#472714');
  hpx(ctx, 480, 0, 32, 384, '#472714');

  // 3. Red-brick wood-fired oven (x: 198..314, y: 76..150)
  const ovenHl = highlightedSpot === 'baking_oven';
  hRect(ctx, 198, 76, 116, 74, '#A84B36', ovenHl ? '#F5D061' : '#4A1D13');
  // Arched oven mouth with glowing embers
  hRect(ctx, 228, 102, 56, 36, '#2B140E', '#5E271A');
  const flicker = Math.round(Math.sin(time * 7) * 2);
  hpx(ctx, 236, 122, 40, 10, '#FF7A29');
  hpx(ctx, 242 + flicker, 114, 28, 10, '#FFD24C');

  // 4. West mixing & kneading table (x: 64..180, y: 176..246)
  const mixHl = highlightedSpot === 'mixing_table';
  hRect(ctx, 64, 176, 116, 70, '#D9B382', mixHl ? '#F5D061' : '#6B4625');
  // Dough ball & rolling pin
  hRect(ctx, 92, 196, 26, 20, '#F5E6C4', '#B59B6B');
  hpx(ctx, 130, 198, 30, 6, '#8F582E'); // rolling pin
  hpx(ctx, 126, 199, 4, 4, '#593316');
  hpx(ctx, 160, 199, 4, 4, '#593316');

  // 5. East pastry display counter (x: 332..448, y: 176..246)
  const counterHl = highlightedSpot === 'pastry_counter';
  hRect(ctx, 332, 176, 116, 70, '#9E653A', counterHl ? '#F5D061' : '#472814');
  hRect(ctx, 342, 184, 96, 40, '#CFE8F2', '#5C7B8A'); // glass case
  // Pastries inside
  hpx(ctx, 352, 198, 16, 12, '#E8A84A'); // croissant
  hpx(ctx, 382, 196, 16, 14, '#F5E09E'); // milk pudding
  hpx(ctx, 412, 198, 16, 12, '#D97B38'); // honey cake

  // 6. South exit door
  const exitHl = highlightedSpot === 'exit_street';
  hRect(ctx, 224, 344, 64, 16, '#C97B4A', '#6B3B1E');
  hRect(ctx, 228, 360, 56, 24, exitHl ? '#C98952' : '#965A2E', '#47250F');
  hpx(ctx, 250, 368, 12, 4, '#F5D061');
}

// ============================================================================
// 4. Misty Lighthouse Island (迷雾灯塔岛 — 512x384 HIRES)
// ============================================================================

export function renderLighthouseIslandScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  timeOfDay: TimeOfDay,
  _weather: WeatherType,
  highlightedSpot: import('./expansionData').LighthouseIslandInteractId | null
) {
  // 1. Deep misty sea backdrop
  const seaBase = timeOfDay === 'night' ? '#1A344D' : '#2E6A8E';
  hpx(ctx, 0, 0, 512, 384, seaBase);
  for (let wy = 12; wy < 370; wy += 24) {
    const wx = ((wy * 17 + Math.round(time * 18)) % 460) + 12;
    hpx(ctx, wx, wy, 24, 3, '#6DB7D9');
  }

  // 2. Rocky coastal island & grassy plateau (x: 72..440, y: 60..340)
  hRect(ctx, 72, 60, 368, 280, '#5A8C4F', '#394D3E');
  // Sandy southern cove beach
  hRect(ctx, 160, 290, 192, 50, '#E3CFA6', '#B39869');
  // Winding stone path from boat to lighthouse
  hpx(ctx, 236, 152, 40, 156, '#9AA3A6');
  for (let py = 160; py < 300; py += 18) {
    hpx(ctx, 240, py, 32, 2, '#6E787A');
  }

  // 3. West Sea-Breeze Cliff (x: 72..136, y: 80..160)
  const cliffHl = highlightedSpot === 'sea_cliff';
  hRect(ctx, 72, 80, 64, 80, '#7B848A', cliffHl ? '#F5D061' : '#40484D');
  hpx(ctx, 76, 84, 56, 12, '#69A35B');

  // 4. Spiral Stone Steps (x: 176..216, y: 120..168)
  const stepsHl = highlightedSpot === 'spiral_steps';
  hRect(ctx, 176, 120, 40, 48, '#8E999E', stepsHl ? '#F5D061' : '#485054');
  for (let sy = 126; sy < 164; sy += 8) {
    hpx(ctx, 180, sy, 32, 3, '#BAC4C9');
  }

  // 5. Misty Lighthouse Tower (x: 214..298, y: 18..140)
  const towerHl = highlightedSpot === 'lighthouse_tower';
  hRect(ctx, 214, 72, 84, 68, '#ECEAE1', towerHl ? '#F5D061' : '#52595E');
  // Red & white stripes
  hpx(ctx, 218, 92, 76, 14, '#C9423B');
  hpx(ctx, 218, 120, 76, 14, '#C9423B');
  // Lantern room & rotating beacon
  hRect(ctx, 226, 36, 60, 36, '#34414A', '#1E272E');
  hpx(ctx, 236, 44, 40, 20, '#FFE47A');
  const beamAlpha = 0.16 + Math.sin(time * 2.5) * 0.06;
  ctx.fillStyle = `rgba(255, 235, 140, ${beamAlpha})`;
  ctx.beginPath();
  ctx.moveTo(256, 54);
  ctx.lineTo(256 + Math.cos(time * 0.9) * 220, 54 + Math.sin(time * 0.9) * 90);
  ctx.lineTo(256 + Math.cos(time * 0.9 + 0.35) * 220, 54 + Math.sin(time * 0.9 + 0.35) * 90);
  ctx.closePath();
  ctx.fill();
  // Roof cap
  hRect(ctx, 220, 24, 72, 14, '#B83932', '#4F1613');

  // 6. East Bay Fishing Pier (x: 364..440, y: 198..260)
  const fishHl = highlightedSpot === 'bay_fishing_spot';
  hRect(ctx, 364, 204, 76, 44, '#8E5A34', fishHl ? '#F5D061' : '#422612');
  // Fishing rod & lantern
  hpx(ctx, 418, 186, 4, 24, '#5E381E');
  hpx(ctx, 422, 186, 16, 2, '#D9C8A9');

  // 7. South Moored Boat (x: 224..288, y: 326..364)
  const boatHl = highlightedSpot === 'return_lake_island';
  const bob = Math.round(Math.sin(time * 2.2) * 2);
  hRect(ctx, 224, 326 + bob, 64, 32, '#8F562E', boatHl ? '#F5D061' : '#3D210E');
  hpx(ctx, 234, 334 + bob, 44, 14, '#B37444');

  // 8. Drifting sea mist overlay
  ctx.fillStyle = 'rgba(220, 238, 245, 0.14)';
  const mistX = Math.round((time * 16) % 512);
  ctx.fillRect(mistX - 512, 40, 260, 26);
  ctx.fillRect(mistX, 40, 260, 26);
}

// ============================================================================
// 5. Ancient Tea Garden Ruins (古茶园遗迹 — 512x384 HIRES)
// ============================================================================

export function renderAncientTeaRuinsScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  dayCount: number,
  harvestedTrees: Record<'ancient_tea_tree_1' | 'ancient_tea_tree_2', number | null>,
  highlightedSpot: import('./expansionData').AncientTeaRuinsInteractId | null
) {
  // 1. Lush mossy mountain meadow
  hpx(ctx, 0, 0, 512, 384, '#3D6B3C');
  for (let ty = 2; ty < 11; ty++) {
    for (let tx = 1; tx < 16; tx++) {
      if ((tx + ty) % 3 === 0) {
        hpx(ctx, tx * 32 + 6, ty * 32 + 8, 8, 4, '#4F8248');
      }
    }
  }

  // 2. North mossy cliff & ancient stone terrace wall
  hpx(ctx, 0, 0, 512, 70, '#4E5752');
  hpx(ctx, 0, 62, 512, 8, '#38403B');
  // West ruined stone wall
  hpx(ctx, 0, 0, 44, 384, '#4A524D');
  // South bamboo thicket
  hpx(ctx, 0, 340, 512, 44, '#2A4F2B');

  // 3. Winding flagstone ruins path from east
  hpx(ctx, 224, 188, 288, 56, '#8A877B');
  for (let sx = 232; sx < 504; sx += 28) {
    hRect(ctx, sx, 194, 24, 20, '#9E9B8E', '#5E5B52');
    hRect(ctx, sx + 8, 218, 24, 20, '#9E9B8E', '#5E5B52');
  }

  // 4. Mossy Stone Stele (x: 224..288, y: 88..146)
  const steleHl = highlightedSpot === 'tea_master_stele';
  hRect(ctx, 232, 132, 48, 16, '#6E7370', '#383D3A'); // plinth
  hRect(ctx, 240, 88, 32, 48, '#878E8A', steleHl ? '#F5D061' : '#3E4541');
  hpx(ctx, 250, 98, 12, 2, '#4A524E');
  hpx(ctx, 250, 105, 12, 2, '#4A524E');
  hpx(ctx, 250, 112, 12, 2, '#4A524E');

  // 5. Ancient Tea Trees
  const drawTeaTree = (
    id: 'ancient_tea_tree_1' | 'ancient_tea_tree_2',
    cx: number,
    cy: number
  ) => {
    const hl = highlightedSpot === id;
    const harvested = harvestedTrees[id] === dayCount;
    const sway = Math.round(Math.sin(time * 1.8 + cx) * 1.5);
    // Gnarled trunk
    hRect(ctx, cx - 8, cy, 16, 26, '#6E472B', hl ? '#F5D061' : '#362010');
    // Lush tea canopy
    hRect(ctx, cx - 28 + sway, cy - 34, 56, 38, '#2E6E3B', hl ? '#F5D061' : '#1B4223');
    hpx(ctx, cx - 20 + sway, cy - 42, 40, 14, '#3D8A4B');
    if (!harvested) {
      // Fresh tender tea buds
      hpx(ctx, cx - 16 + sway, cy - 30, 6, 4, '#9CF27E');
      hpx(ctx, cx + 6 + sway, cy - 34, 6, 4, '#9CF27E');
      hpx(ctx, cx - 4 + sway, cy - 18, 6, 4, '#9CF27E');
    }
  };

  drawTeaTree('ancient_tea_tree_1', 118, 154);
  drawTeaTree('ancient_tea_tree_2', 144, 270);
}

// ============================================================================
// 6. Mountain Hot Spring (山涧温泉 — 512x384 HIRES)
// ============================================================================

export function renderMountainHotspringScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  highlightedSpot: import('./expansionData').MountainHotspringInteractId | null
) {
  // 1. Mossy alpine stone courtyard
  hpx(ctx, 0, 0, 512, 384, '#476944');
  for (let ty = 2; ty < 11; ty++) {
    for (let tx = 1; tx < 15; tx++) {
      if ((tx + ty) % 2 === 0) {
        hpx(ctx, tx * 32 + 4, ty * 32 + 6, 12, 6, '#587D52');
      }
    }
  }

  // 2. North cliff & steaming spring waterfall
  hpx(ctx, 0, 0, 512, 70, '#5A6163');
  hpx(ctx, 240, 12, 32, 62, '#69C9E0');
  const fallY = Math.round((time * 40) % 16);
  hpx(ctx, 248, 16 + fallY, 6, 10, '#C7F5FF');
  hpx(ctx, 258, 24 + fallY, 6, 10, '#C7F5FF');

  // Bamboo privacy fences
  hpx(ctx, 0, 0, 44, 384, '#6B7A3E');
  hpx(ctx, 468, 0, 44, 384, '#6B7A3E');

  // 3. Rock-rimmed steaming hot spring pool (x: 160..352, y: 108..230)
  const poolHl = highlightedSpot === 'hotspring_pool';
  hRect(ctx, 152, 102, 208, 134, '#7D8587', poolHl ? '#F5D061' : '#3C4245');
  hRect(ctx, 168, 116, 176, 106, '#4CB8CC', '#2E7E91');
  // Rising steam wisps
  for (let i = 0; i < 4; i++) {
    const sx = 195 + i * 38;
    const sy = 140 - ((Math.round(time * 18) + i * 11) % 32);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(sx, sy, 14, 10);
  }

  // Warm lantern glow at sunset/rainy
  if (timeOfDay === 'sunset' || timeOfDay === 'night' || weather === 'rainy') {
    ctx.fillStyle = 'rgba(255, 200, 110, 0.22)';
    ctx.fillRect(130, 86, 40, 40);
    hRect(ctx, 142, 96, 14, 18, '#FFD966', '#5C3A16');
  }

  // 4. Bamboo towel & bucket rack (x: 384..442, y: 144..196)
  const rackHl = highlightedSpot === 'towel_rack';
  hRect(ctx, 384, 144, 58, 52, '#9E7442', rackHl ? '#F5D061' : '#4D3316');
  hRect(ctx, 394, 154, 18, 22, '#F2EFE6', '#9E9A8E'); // folded towel
  hRect(ctx, 418, 162, 16, 18, '#B87A44', '#5C3819'); // wooden bucket

  // 5. South stone path exit
  const exitHl = highlightedSpot === 'exit_mountain_valley';
  hRect(ctx, 224, 336, 64, 48, exitHl ? '#A3ACA8' : '#7E8784', '#3D4240');
  hpx(ctx, 250, 360, 12, 4, '#F5D061');
}

// ============================================================================
// 7. Tea Cabin Backyard / Drying Yard (茶室后院/晒茶坪 — 512x384 HIRES)
// ============================================================================

export function renderTeaYardScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  highlightedSpot: import('./expansionData').TeaYardInteractId | null
) {
  // 1. Sunlit stone-paved tea drying courtyard
  hpx(ctx, 0, 0, 512, 384, '#567846');
  for (let ty = 2; ty < 11; ty++) {
    for (let tx = 1; tx < 15; tx++) {
      const px = tx * 32;
      const py = ty * 32;
      hpx(ctx, px, py, 32, 32, '#8B8778');
      hpx(ctx, px + 1, py + 1, 30, 30, (tx + ty) % 2 === 0 ? '#B5AF9E' : '#A8A291');
    }
  }

  // Bamboo courtyard fence
  hpx(ctx, 0, 0, 512, 70, '#5A7339');
  hpx(ctx, 0, 0, 38, 384, '#4C6330');
  hpx(ctx, 474, 0, 38, 384, '#4C6330');

  // 2. Bamboo drying trays (x: 70..178, y: 128..224)
  const trayHl = highlightedSpot === 'bamboo_trays';
  hRect(ctx, 70, 128, 108, 96, '#C9A25B', trayHl ? '#F5D061' : '#6E5023');
  // Two round/oval bamboo sieves with green tea leaves
  hRect(ctx, 82, 140, 38, 34, '#D9B671', '#7A5928');
  hpx(ctx, 88, 146, 26, 22, '#4E9448');
  hRect(ctx, 128, 140, 38, 34, '#D9B671', '#7A5928');
  hpx(ctx, 134, 146, 26, 22, '#62A85A');
  hRect(ctx, 105, 180, 38, 34, '#D9B671', '#7A5928');
  hpx(ctx, 111, 186, 26, 22, '#3D7D3B');

  // 3. Iron tea-roasting wok stove (x: 218..294, y: 96..160)
  const wokHl = highlightedSpot === 'roasting_wok';
  hRect(ctx, 218, 96, 76, 64, '#8A4E3B', wokHl ? '#F5D061' : '#402016');
  hRect(ctx, 232, 104, 48, 36, '#33383B', '#1C1F21'); // iron wok
  hpx(ctx, 240, 112, 32, 20, '#588C46'); // roasting tea leaves
  // Ember glow below
  hpx(ctx, 244, 148, 24, 8, '#FF7A29');

  // 4. Wooden winnowing mill (x: 340..436, y: 134..210)
  const millHl = highlightedSpot === 'winnowing_mill';
  hRect(ctx, 340, 134, 96, 76, '#9E653A', millHl ? '#F5D061' : '#472814');
  // Spinning fan blades
  const bladePhase = Math.round(time * 4) % 2;
  hRect(ctx, 356, 148, 36, 36, '#7A4A28', '#3B200E');
  hpx(ctx, bladePhase === 0 ? 372 : 360, bladePhase === 0 ? 152 : 164, bladePhase === 0 ? 4 : 28, bladePhase === 0 ? 28 : 4, '#E8C684');
  // Hopper
  hRect(ctx, 398, 142, 28, 20, '#B87A44', '#5C3819');

  // 5. South exit door back to Tea Cabin 1F
  const exitHl = highlightedSpot === 'exit_tea_cabin';
  hRect(ctx, 224, 344, 64, 40, exitHl ? '#C98952' : '#965A2E', '#47250F');
  hpx(ctx, 250, 364, 12, 4, '#F5D061');
}

// ============================================================================
// 8. Sea Market (海上之市 — 512x384 HIRES)
// ============================================================================

export function renderSeaMarketScene(
  ctx: CanvasRenderingContext2D,
  time: number,
  highlightedSpot: import('./expansionData').SeaMarketInteractId | null
) {
  // 1. Open ocean backdrop
  hpx(ctx, 0, 0, 512, 384, '#1F5678');
  for (let wy = 16; wy < 368; wy += 28) {
    const wx = ((wy * 13 + Math.round(time * 22)) % 460) + 12;
    hpx(ctx, wx, wy, 26, 3, '#67B5D6');
  }

  // 2. Wooden merchant ship deck (x: 44..468, y: 60..340)
  hRect(ctx, 44, 60, 424, 280, '#A36B3E', '#4F2D14');
  for (let py = 72; py < 332; py += 16) {
    hpx(ctx, 48, py, 416, 1, '#7D4F2B');
  }

  // 3. Spice stall (west: x: 76..192, y: 115..185)
  const spiceHl = highlightedSpot === 'spice_stall';
  hRect(ctx, 76, 115, 116, 70, '#8A4F2B', spiceHl ? '#F5D061' : '#3E200E');
  // Striped awning
  hpx(ctx, 72, 102, 124, 16, '#D94A4A');
  for (let sx = 82; sx < 188; sx += 20) {
    hpx(ctx, sx, 102, 10, 16, '#F5E9C9');
  }
  // Spice jars
  hpx(ctx, 94, 134, 14, 14, '#E8A84A');
  hpx(ctx, 120, 134, 14, 14, '#C94A4A');
  hpx(ctx, 146, 134, 14, 14, '#6DB85A');

  // 4. Teaware stall (east: x: 320..436, y: 115..185)
  const teaHl = highlightedSpot === 'teaware_stall';
  hRect(ctx, 320, 115, 116, 70, '#8A4F2B', teaHl ? '#F5D061' : '#3E200E');
  // Blue-and-white awning
  hpx(ctx, 316, 102, 124, 16, '#3B74A8');
  for (let sx = 326; sx < 432; sx += 20) {
    hpx(ctx, sx, 102, 10, 16, '#E8F2F8');
  }
  // Glazed teapots & cups
  hpx(ctx, 342, 134, 16, 14, '#8CE0F5');
  hpx(ctx, 372, 136, 12, 12, '#F5E49C');
  hpx(ctx, 398, 134, 16, 14, '#B59CE8');

  // 5. South gangplank exit
  const exitHl = highlightedSpot === 'return_dock';
  hRect(ctx, 224, 332, 64, 52, exitHl ? '#C98952' : '#965A2E', '#47250F');
  hpx(ctx, 250, 358, 12, 4, '#F5D061');
}
