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
