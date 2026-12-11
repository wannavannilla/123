import { VALLEY_HEIGHT, VALLEY_WIDTH } from './cabinData';
import {
  drawOutlinedRect,
  drawPlayer,
  lerpRgb,
  px,
  resolveWindowSeason,
  RGB,
  rgbaStr,
  rgbStr,
} from './pixelRenderer';
import {
  drawRadialGlowSprite,
  getCachedLayerCanvas,
  getCachedLinearGradient,
} from './renderCache';
import { CabinState, PlayerState, SeasonType } from './types';

type ValleyEnvState = Pick<CabinState, 'timeOfDay' | 'weather'> &
  Partial<Pick<CabinState, 'dayProgress' | 'dayCount' | 'season'>>;

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInOutSine(t: number): number {
  const x = clamp01(t);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function fillBlob(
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

// Single continuous S-curve cobblestone road spine from foreground (y=428) to village bridge approach (y=234)
function getMainRoadX(y: number): number {
  const t = clamp01((420 - y) / (420 - 234));
  return 248 - Math.sin(t * Math.PI * 1.6) * 34;
}

function drawSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  horizonScreenY: number,
  camZoom: number,
  pan: number,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>
) {
  const skyH = Math.max(80, Math.ceil(horizonScreenY + 48 * camZoom));
  const isRainy = env.weather === 'rainy';
  const isNight = env.timeOfDay === 'night';
  const isSunset = env.timeOfDay === 'sunset';

  const bands: ReadonlyArray<{ stop: number; color: string }> = isRainy
    ? isNight
      ? [
          { stop: 0.0, color: '#10182B' },
          { stop: 0.3, color: '#18243D' },
          { stop: 0.65, color: '#243554' },
          { stop: 1.0, color: '#34496D' },
        ]
      : [
          { stop: 0.0, color: '#334359' },
          { stop: 0.25, color: '#475A72' },
          { stop: 0.52, color: '#5F738C' },
          { stop: 0.78, color: '#788CA3' },
          { stop: 1.0, color: '#94A6B8' },
        ]
    : isNight
      ? [
          { stop: 0.0, color: '#0A1026' },
          { stop: 0.28, color: '#131F44' },
          { stop: 0.62, color: '#1E3166' },
          { stop: 1.0, color: '#314D88' },
        ]
      : isSunset
        ? [
            { stop: 0.0, color: '#262A56' },
            { stop: 0.24, color: '#4E3C6E' },
            { stop: 0.5, color: '#8F4D6C' },
            { stop: 0.74, color: '#D16F5A' },
            { stop: 0.9, color: '#F09A5C' },
            { stop: 1.0, color: '#FFD282' },
          ]
        : [
            { stop: 0.0, color: '#1B2850' },
            { stop: 0.14, color: '#273D70' },
            { stop: 0.28, color: '#395A94' },
            { stop: 0.43, color: '#557DB4' },
            { stop: 0.57, color: '#78A2CB' },
            { stop: 0.70, color: '#AAC0D4' },
            { stop: 0.81, color: '#DAAEA2' },
            { stop: 0.91, color: '#F3BF85' },
            { stop: 1.0, color: '#FFE59E' },
          ];

  const step = 3;
  for (let y = 0; y < skyH; y += step) {
    const r = clamp01(y / skyH);
    let col = bands[bands.length - 1].color;
    for (let i = 0; i < bands.length - 1; i++) {
      if (r >= bands[i].stop && r <= bands[i + 1].stop) {
        const local = (r - bands[i].stop) / (bands[i + 1].stop - bands[i].stop);
        col =
          (Math.floor(y / step) % 3 === 0 && local > 0.48) || local > 0.72
            ? bands[i + 1].color
            : bands[i].color;
        break;
      }
    }
    ctx.fillStyle = col;
    ctx.fillRect(0, y, VALLEY_WIDTH, step);
  }

  // Stars (brighter on clear nights, hidden in rainy overcast)
  if (!isRainy) {
    const stars = [
      { x: 42, y: 16 },
      { x: 98, y: 26 },
      { x: 158, y: 12 },
      { x: 222, y: 21 },
      { x: 292, y: 14 },
      { x: 368, y: 24 },
      { x: 438, y: 15 },
      { x: 482, y: 31 },
      { x: 74, y: 42 },
      { x: 262, y: 36 },
      { x: 410, y: 40 },
    ];
    for (let i = 0; i < stars.length; i++) {
      const tw = (isNight ? 0.55 : 0.22) + Math.sin(timeSec * 2.1 + i * 1.5) * 0.22;
      const alpha = isNight ? tw : tw * (0.3 + pan * 0.7);
      ctx.fillStyle = `rgba(255, 250, 224, ${Math.max(0, alpha).toFixed(2)})`;
      ctx.fillRect(stars[i].x, stars[i].y, 1, 1);
    }
  }

  const sunX = 342;
  const sunY = Math.round(horizonScreenY - 18);

  if (isRainy) {
    // Soft diffused overcast glow behind storm clouds
    drawRadialGlowSprite(
      ctx,
      sunX,
      sunY,
      96,
      isNight
        ? [
            { offset: 0, r: 130, g: 155, b: 195, a: 0.14 },
            { offset: 1, r: 160, g: 180, b: 205, a: 0 },
          ]
        : [
            { offset: 0, r: 206, g: 220, b: 236, a: 0.24 },
            { offset: 1, r: 160, g: 180, b: 205, a: 0 },
          ],
      1,
      8
    );
    return;
  }

  if (isNight) {
    // Silver crescent/full moon with serene radial moonlight halo
    const moonX = 356;
    const moonY = Math.max(28, Math.round(horizonScreenY - 64));
    drawRadialGlowSprite(
      ctx,
      moonX,
      moonY,
      84,
      [
        { offset: 0, r: 220, g: 238, b: 255, a: 0.34 },
        { offset: 0.45, r: 155, g: 194, b: 248, a: 0.14 },
        { offset: 1, r: 110, g: 150, b: 220, a: 0 },
      ],
      1,
      6
    );
    fillBlob(ctx, moonX, moonY, 13, 12, '#DDEEFF');
    fillBlob(ctx, moonX - 2, moonY - 2, 8, 7, '#F6FAFF');
    return;
  }

  // Rising/Setting Sun over the eastern mountain gorge
  ctx.save();
  const isSunny = env.weather === 'sunny';
  const rayPulse = (isSunny ? 0.115 : 0.085) + Math.sin(timeSec * 0.85) * 0.025;
  const rays = [-1.22, -0.86, -0.52, -0.18, 0.16, 0.52, 0.88];
  for (let i = 0; i < rays.length; i++) {
    const angle = rays[i] + Math.sin(timeSec * 0.3 + i) * 0.02;
    const len = isSunny ? 300 : 270;
    const spread = 0.065 + (i % 2) * 0.025;
    ctx.fillStyle = `rgba(255, 232, 165, ${(rayPulse * (i % 2 === 0 ? 1 : 0.72)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(sunX + Math.sin(angle - spread) * len, sunY - Math.cos(angle - spread) * len);
    ctx.lineTo(sunX + Math.sin(angle + spread) * len, sunY - Math.cos(angle + spread) * len);
    ctx.closePath();
    ctx.fill();
  }

  if (isSunny) {
    drawRadialGlowSprite(
      ctx,
      sunX,
      sunY,
      135,
      isSunset
        ? [
            { offset: 0, r: 255, g: 198, b: 122, a: 0.34 },
            { offset: 0.45, r: 255, g: 148, b: 86, a: 0.16 },
            { offset: 1, r: 255, g: 210, b: 130, a: 0 },
          ]
        : [
            { offset: 0, r: 255, g: 245, b: 192, a: 0.32 },
            { offset: 0.45, r: 255, g: 224, b: 146, a: 0.14 },
            { offset: 1, r: 255, g: 210, b: 130, a: 0 },
          ],
      1,
      10
    );
  }
  ctx.restore();

  fillBlob(ctx, sunX, sunY, 58, 44, 'rgba(255, 198, 108, 0.16)');
  fillBlob(ctx, sunX, sunY, 40, 31, 'rgba(255, 224, 138, 0.28)');
  fillBlob(ctx, sunX, sunY, 25, 20, '#FFB54E');
  fillBlob(ctx, sunX, sunY, 19, 15, '#FFD972');
  fillBlob(ctx, sunX, sunY, 13, 11, '#FFF8CC');
}

function drawSculptedCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  warmRim: boolean,
  stormy = false
) {
  const s = scale;
  const under = stormy ? '#5C6C82' : warmRim ? '#D69E9D' : '#B5C5DF';
  const body = stormy ? '#7E90A8' : warmRim ? '#FDEAE0' : '#EDF2FB';
  const crown = stormy ? '#A1B2C8' : '#FFFDF7';
  const rim = warmRim ? '#FFC78A' : '#FFFFFF';

  const lobes = [
    { dx: -17 * s, dy: 2 * s, rx: 12 * s, ry: 6 * s },
    { dx: 17 * s, dy: 2 * s, rx: 13 * s, ry: 6 * s },
    { dx: -6 * s, dy: -3 * s, rx: 14 * s, ry: 8 * s },
    { dx: 7 * s, dy: -2 * s, rx: 13 * s, ry: 7 * s },
    { dx: 0, dy: 3 * s, rx: 23 * s, ry: 6 * s },
  ];
  for (const l of lobes) fillBlob(ctx, cx + l.dx, cy + l.dy + 2 * s, l.rx, l.ry, under);
  for (const l of lobes) fillBlob(ctx, cx + l.dx, cy + l.dy, l.rx, l.ry, body);
  fillBlob(ctx, cx - 4 * s, cy - 4 * s, 12 * s, 5 * s, crown);
  fillBlob(ctx, cx + 6 * s, cy - 3 * s, 9 * s, 4 * s, crown);
  if (warmRim && !stormy) fillBlob(ctx, cx + 2 * s, cy + 5 * s, 16 * s, 2 * s, rim);
}

function drawClouds(
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>
) {
  const speedBoost = env.weather === 'breezy' ? 4.2 : 2.2;
  const drift = timeSec * speedBoost;
  const stormy = env.weather === 'rainy';
  const clouds = [
    { baseX: 62, yOff: -108, scale: 1.0, speed: 0.65, warm: false },
    { baseX: 204, yOff: -124, scale: 1.25, speed: 0.5, warm: false },
    { baseX: 408, yOff: -98, scale: 1.12, speed: 0.6, warm: true },
    { baseX: 124, yOff: -62, scale: 0.9, speed: 0.95, warm: true },
    { baseX: 274, yOff: -52, scale: 0.82, speed: 1.1, warm: true },
    { baseX: 462, yOff: -66, scale: 0.95, speed: 0.85, warm: true },
    { baseX: 24, yOff: -46, scale: 0.72, speed: 1.05, warm: false },
  ];
  for (const c of clouds) {
    const rawX = (c.baseX + drift * c.speed) % (VALLEY_WIDTH + 100);
    const cx = rawX - 50;
    const cy = horizonY + c.yOff;
    if (cy > -40 && cy < horizonY + 14) {
      drawSculptedCloud(ctx, cx, cy, c.scale, c.warm && env.timeOfDay !== 'night', stormy);
    }
  }
}

function drawMountainsAndWaterfall(ctx: CanvasRenderingContext2D, horizonY: number, timeSec: number) {
  // 1) Far misty alpine mountain peaks
  const peaks = [
    { x: -12, y: horizonY - 6 },
    { x: 46, y: horizonY - 38 },
    { x: 94, y: horizonY - 16 },
    { x: 146, y: horizonY - 46 }, // pagoda ridge peak
    { x: 204, y: horizonY - 18 },
    { x: 262, y: horizonY - 36 },
    { x: 312, y: horizonY - 10 }, // eastern sunrise gorge
    { x: 368, y: horizonY - 12 },
    { x: 418, y: horizonY - 44 },
    { x: 472, y: horizonY - 22 },
    { x: 528, y: horizonY - 34 },
  ];

  ctx.fillStyle = '#586791';
  ctx.beginPath();
  ctx.moveTo(-20, horizonY + 50);
  for (const p of peaks) ctx.lineTo(p.x, p.y);
  ctx.lineTo(VALLEY_WIDTH + 20, horizonY + 50);
  ctx.closePath();
  ctx.fill();

  // Warm sunrise rim-light on mountain faces catching the morning light
  const litSlopes = [
    [46, -38, 94, -16],
    [146, -46, 204, -18],
    [262, -36, 312, -10],
    [418, -44, 368, -12],
  ];
  ctx.fillStyle = '#9E96AE';
  for (const [x1, y1, x2, y2] of litSlopes) {
    ctx.beginPath();
    ctx.moveTo(x1, horizonY + y1);
    ctx.lineTo(x2, horizonY + y2);
    ctx.lineTo((x1 + x2) * 0.5, horizonY + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Distant 3-tier mountaintop stone pagoda silhouette with upturned eaves on peak (x=146)
  const pgX = 146;
  const pgY = Math.round(horizonY - 46);
  // Flat mountain stone terrace & morning rim highlight
  px(ctx, pgX - 6, pgY - 1, 12, 3, '#3D496E');
  px(ctx, pgX + 1, pgY - 1, 5, 1, '#9E94B0');
  // Central stone pagoda core
  px(ctx, pgX - 3, pgY - 13, 6, 12, '#354063');
  px(ctx, pgX + 1, pgY - 13, 2, 12, '#6A6C94');
  // 3 tapering roof tiers with upturned eaves catching sunrise light
  const tiers = [
    { w: 12, y: pgY - 5 },
    { w: 10, y: pgY - 9 },
    { w: 8, y: pgY - 13 },
  ];
  for (const t of tiers) {
    const hw = Math.floor(t.w / 2);
    px(ctx, pgX - hw, t.y, t.w, 2, '#323C5E');
    px(ctx, pgX - hw - 1, t.y - 1, 2, 1, '#323C5E'); // upturned left eave
    px(ctx, pgX + hw - 1, t.y - 1, 2, 1, '#B39EB6'); // sunlit upturned right eave
    px(ctx, pgX + 1, t.y, hw - 1, 1, '#988AA8');
  }
  // Tiny amber pagoda shrine lantern glow & slender spire finial (塔刹)
  px(ctx, pgX, pgY - 7, 1, 1, '#FFE28A');
  px(ctx, pgX - 1, pgY - 16, 2, 3, '#323C5E');
  px(ctx, pgX, pgY - 19, 1, 4, '#565D84');

  // 2) Mid-distance forested emerald-slate hills
  ctx.fillStyle = '#3D695D';
  ctx.beginPath();
  ctx.moveTo(-20, horizonY + 60);
  ctx.lineTo(-20, horizonY + 8);
  ctx.lineTo(44, horizonY - 12);
  ctx.lineTo(108, horizonY + 4);
  ctx.lineTo(176, horizonY - 14);
  ctx.lineTo(250, horizonY + 6);
  ctx.lineTo(334, horizonY + 10);
  ctx.lineTo(396, horizonY - 12);
  ctx.lineTo(458, horizonY + 2);
  ctx.lineTo(532, horizonY - 8);
  ctx.lineTo(532, horizonY + 60);
  ctx.closePath();
  ctx.fill();

  // Soft dawn valley mist hugging mountain bases
  ctx.fillStyle = 'rgba(255, 232, 198, 0.2)';
  ctx.fillRect(-20, Math.round(horizonY + 10), VALLEY_WIDTH + 40, 16);
}

function drawCliffWaterfall(ctx: CanvasRenderingContext2D, horizonY: number, timeSec: number) {
  // Rocky gorge cliff waterfall plunging down the cliff into the mountain lake (x=378, y=161..203)
  const wfX = 378;
  const wfTop = Math.round(horizonY - 5);
  // Carved granite cliff canyon walls flanking the cascade
  px(ctx, wfX - 10, wfTop + 2, 6, 37, '#39464B');
  px(ctx, wfX - 9, wfTop + 3, 5, 35, '#58666B');
  px(ctx, wfX - 8, wfTop + 5, 3, 20, '#7A888C');
  px(ctx, wfX + 4, wfTop + 1, 7, 38, '#39464B');
  px(ctx, wfX + 5, wfTop + 2, 5, 36, '#66757A');
  px(ctx, wfX + 6, wfTop + 3, 3, 24, '#8B9A9E');
  // Mossy cliff ledges overhanging the gorge
  px(ctx, wfX - 10, wfTop + 12, 4, 3, '#3E6E46');
  px(ctx, wfX + 5, wfTop + 9, 5, 3, '#4B8250');
  px(ctx, wfX - 11, wfTop + 28, 3, 4, '#4B8250');
  px(ctx, wfX + 7, wfTop + 26, 4, 4, '#3E6E46');

  // Upper narrow spill -> mid-cliff rock shelf -> wider frothy main plunge
  px(ctx, wfX - 3, wfTop, 6, 15, '#3E7EA6');
  px(ctx, wfX - 2, wfTop, 4, 15, '#72BCE0');
  // Mid-ledge splash & split
  px(ctx, wfX - 5, wfTop + 14, 10, 3, '#BCEBFB');
  px(ctx, wfX - 5, wfTop + 16, 10, 24, '#3B78A0');
  px(ctx, wfX - 4, wfTop + 16, 8, 24, '#67B3DA');
  px(ctx, wfX - 2, wfTop + 16, 4, 24, '#A8E2F7');

  // Animated falling whitewater foam streaks
  const foamPhase = Math.floor(timeSec * 9) % 7;
  for (let fy = 1; fy < 37; fy += 7) {
    const sy = wfTop + ((fy + foamPhase) % 36);
    px(ctx, wfX - 3 + (fy % 3), sy, 2, 3, '#F2FBFF');
    px(ctx, wfX + 1, wfTop + ((fy + 3 + foamPhase) % 36), 1, 3, '#DFF7FF');
  }

  // Churning spray & rising mist cloud at waterfall plunge pool
  const sprayPulse = Math.floor(timeSec * 6) % 2;
  px(ctx, wfX - 9, wfTop + 38, 18, 4, '#A8E3F7');
  px(ctx, wfX - 7, wfTop + 37, 14, 4, '#E8FAFF');
  px(ctx, wfX - 5 + sprayPulse, wfTop + 35, 4, 2, '#FFFFFF');
  px(ctx, wfX + 2 - sprayPulse, wfTop + 36, 4, 2, '#FFFFFF');
}

function drawMiniPine(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  const s = scale;
  px(ctx, cx - 1 * s, cy - 3 * s, 2 * s, 3 * s, '#492B19');
  fillBlob(ctx, cx, cy - 5 * s, 5 * s, 3 * s, '#1E4128');
  fillBlob(ctx, cx, cy - 8 * s, 4 * s, 3 * s, '#2A5934');
  fillBlob(ctx, cx - 0.5 * s, cy - 11 * s, 2.5 * s, 2.5 * s, '#3C7543');
  px(ctx, cx - 1 * s, cy - 12 * s, 1 * s, 2 * s, '#589752');
}

function drawMiniBlossom(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  const s = scale;
  px(ctx, cx - 1 * s, cy - 4 * s, 2 * s, 4 * s, '#5A3122');
  fillBlob(ctx, cx, cy - 7 * s, 5.5 * s, 4 * s, '#BA577A');
  fillBlob(ctx, cx - 1 * s, cy - 8 * s, 4.5 * s, 3.2 * s, '#ED8AA9');
  fillBlob(ctx, cx - 1.5 * s, cy - 9 * s, 3 * s, 2 * s, '#FAD0DE');
}

function drawMiniOak(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  const s = scale;
  px(ctx, cx - 1 * s, cy - 4 * s, 2 * s, 4 * s, '#4E2C1B');
  fillBlob(ctx, cx, cy - 7 * s, 5.5 * s, 4 * s, '#2A5931');
  fillBlob(ctx, cx - 1 * s, cy - 8 * s, 4.2 * s, 3 * s, '#448241');
  fillBlob(ctx, cx - 1.5 * s, cy - 9 * s, 2.6 * s, 2 * s, '#6CA952');
}

function drawForegroundBlossomTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  timeSec: number
) {
  const s = scale;
  const sway = Math.round(Math.sin(timeSec * 1.3 + cx * 0.04) * 1);

  fillBlob(ctx, cx, cy + 1 * s, 17 * s, 5 * s, 'rgba(28, 36, 22, 0.3)');
  // Gnarled bark trunk with root flare
  px(ctx, cx - 4.5 * s, cy - 17 * s, 9 * s, 17 * s, '#3D2016');
  px(ctx, cx - 3.5 * s, cy - 16 * s, 7 * s, 15 * s, '#6E3F2C');
  px(ctx, cx - 3.5 * s, cy - 16 * s, 2.5 * s, 14 * s, '#8D5840');
  px(ctx, cx - 7 * s, cy - 2 * s, 14 * s, 2 * s, '#5C3222');

  const lobes = [
    { dx: -11 * s, dy: -24 * s, rx: 10 * s, ry: 7 * s },
    { dx: 11 * s, dy: -24 * s, rx: 10 * s, ry: 7 * s },
    { dx: -6 * s, dy: -34 * s, rx: 11 * s, ry: 8 * s },
    { dx: 6 * s, dy: -33 * s, rx: 11 * s, ry: 8 * s },
    { dx: 0, dy: -23 * s, rx: 12 * s, ry: 7 * s },
    { dx: 0, dy: -37 * s, rx: 10 * s, ry: 7 * s },
  ];
  for (const l of lobes) fillBlob(ctx, cx + l.dx + sway, cy + l.dy + 1 * s, l.rx + 1, l.ry + 1, '#8C3558');
  for (const l of lobes) fillBlob(ctx, cx + l.dx + sway, cy + l.dy, l.rx, l.ry, '#D46A8E');
  for (const l of lobes) fillBlob(ctx, cx + l.dx + sway - 1 * s, cy + l.dy - 1.5 * s, l.rx * 0.75, l.ry * 0.7, '#F59FBB');
  fillBlob(ctx, cx - 4 * s + sway, cy - 36 * s, 6 * s, 4 * s, '#FAD4E2');
  fillBlob(ctx, cx + 4 * s + sway, cy - 34 * s, 5 * s, 3 * s, '#FFEBF2');
  px(ctx, cx - 8 * s + sway, cy - 32 * s, 3 * s, 2 * s, '#FFF5F9');
  px(ctx, cx - 2 * s + sway, cy - 40 * s, 3 * s, 2 * s, '#FFF5F9');
}

function drawForegroundPine(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  const s = scale;
  fillBlob(ctx, cx, cy + 1 * s, 14 * s, 4 * s, 'rgba(20, 30, 18, 0.3)');
  px(ctx, cx - 3 * s, cy - 11 * s, 6 * s, 11 * s, '#3A1F12');
  px(ctx, cx - 2 * s, cy - 10 * s, 4 * s, 10 * s, '#6E3F24');
  const tiers = [
    { dy: -15, rx: 14, ry: 7 },
    { dy: -23, rx: 11, ry: 6 },
    { dy: -31, rx: 8, ry: 5 },
    { dy: -37, rx: 5, ry: 4 },
  ];
  for (const t of tiers) {
    fillBlob(ctx, cx, cy + t.dy * s + 1, t.rx * s + 1, t.ry * s + 1, '#1A3420');
    fillBlob(ctx, cx, cy + t.dy * s, t.rx * s, t.ry * s, '#2A5934');
    fillBlob(ctx, cx - 1 * s, cy + (t.dy - 1) * s, Math.max(2, (t.rx - 3) * s), Math.max(2, (t.ry - 2) * s), '#45834B');
  }
}

function fillPixelDitheredPatch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  colMain: string,
  colEdge: string
) {
  const rxi = Math.max(2, Math.round(rx));
  const ryi = Math.max(2, Math.round(ry));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);

  for (let dy = -ryi; dy <= ryi; dy++) {
    const ny = dy / (ryi + 0.4);
    const wave = Math.sin((cyi + dy) * 0.45) * 1.4;
    const hw = Math.round(rxi * Math.sqrt(Math.max(0, 1 - ny * ny)) + wave);
    if (hw <= 0) continue;

    // Inner solid core
    const innerHw = Math.max(0, hw - 3);
    if (innerHw > 0) {
      ctx.fillStyle = colMain;
      ctx.fillRect(cxi - innerHw, cyi + dy, innerHw * 2, 1);
    }

    // Dithered pixel-tufted border so terrain patches blend organically like Stardew tiles
    for (let dx = -hw; dx <= hw; dx++) {
      if (Math.abs(dx) < innerHw) continue;
      const hash = ((cxi + dx) * 73856093) ^ ((cyi + dy) * 19349663);
      const n = ((hash >>> 0) % 10) / 10;
      const edgeRatio = (Math.abs(dx) - innerHw) / Math.max(1, hw - innerHw);
      if (n > edgeRatio * 0.85) {
        ctx.fillStyle = n > 0.55 ? colMain : colEdge;
        ctx.fillRect(cxi + dx, cyi + dy, 1, 1);
      }
    }
  }
}

function drawValleyGrassTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sway: number,
  bright: boolean,
  scale = 1
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const tall = scale >= 1.15;
  // Ground anchor shadow
  px(ctx, rx - 2, ry + 1, 5, 1, '#2E5422');
  // Four-blade Stardew grass cluster
  px(ctx, rx - 2 + sway, ry - 1, 1, 2, bright ? '#71AD49' : '#538839');
  px(ctx, rx - 1 + sway, ry - (tall ? 3 : 2), 1, tall ? 4 : 3, bright ? '#8ED05D' : '#6EA948');
  px(ctx, rx + 1 + sway, ry - (tall ? 2 : 1), 1, tall ? 3 : 2, bright ? '#A7E272' : '#85C357');
  px(ctx, rx + 2, ry - 1, 1, 2, bright ? '#5E983D' : '#46762F');
}

function drawCloverAndPebble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  variant: number
) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  if (variant % 3 === 0) {
    // 3-leaf Stardew clover tuft
    px(ctx, cx - 1, cy, 3, 2, '#346326');
    px(ctx, cx - 1, cy - 1, 1, 1, '#68AF4B');
    px(ctx, cx + 1, cy - 1, 1, 1, '#7CC459');
    px(ctx, cx, cy + 1, 1, 1, '#589C40');
  } else if (variant % 3 === 1) {
    // Tiny mossy pebble tucked in grass
    px(ctx, cx - 1, cy + 1, 4, 1, '#315424');
    px(ctx, cx - 1, cy, 3, 1, '#847E73');
    px(ctx, cx, cy - 1, 2, 1, '#ABA496');
  } else {
    // Low meadow fern sprig
    px(ctx, cx - 2, cy, 5, 1, '#37672A');
    px(ctx, cx - 1, cy - 1, 3, 1, '#5A9D42');
    px(ctx, cx, cy - 2, 1, 1, '#82C85B');
  }
}

function drawValleyWildflower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  petalColor: string,
  sway: number
) {
  const fx = Math.round(x);
  const fy = Math.round(y);
  // Leafy stem base
  px(ctx, fx - 2, fy + 1, 5, 1, '#2D5822');
  px(ctx, fx - 1, fy, 1, 1, '#4C8938');
  px(ctx, fx + 1, fy, 1, 1, '#4C8938');
  // 4-petal Stardew blossom head
  px(ctx, fx + sway, fy - 2, 1, 1, petalColor);
  px(ctx, fx - 1 + sway, fy - 1, 1, 1, petalColor);
  px(ctx, fx + 1 + sway, fy - 1, 1, 1, petalColor);
  px(ctx, fx + sway, fy, 1, 1, petalColor);
  px(ctx, fx + sway, fy - 1, 1, 1, '#FFE46B');
}

function drawStardewTeaBush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  timeSec: number,
  phaseSeed: number,
  hasBlossom = false
) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const hw = Math.max(3, Math.round(w / 2));
  const shimmer = Math.sin(timeSec * 2.1 + phaseSeed) > 0.62 ? 1 : 0;

  // Hand-pixeled scalloped Stardew shrub silhouette (no smooth ellipses)
  // Dark forest outline
  px(ctx, x - hw, y - h + 2, hw * 2, h - 1, '#173619');
  px(ctx, x - hw + 1, y - h + 1, hw * 2 - 2, h + 1, '#173619');
  px(ctx, x - hw + 2, y - h, hw * 2 - 4, h + 2, '#173619');

  // Deep leaf under-shade
  px(ctx, x - hw + 1, y - h + 2, hw * 2 - 2, h - 2, '#255228');
  // Lush emerald body
  px(ctx, x - hw + 2, y - h + 1, hw * 2 - 4, h - 2, '#397935');

  // Scalloped sunlit upper leaf clusters (3 staggered Stardew leaf lobes)
  px(ctx, x - hw + 2, y - h + 1, Math.max(2, hw - 1), Math.max(2, h - 3), '#56A044');
  px(ctx, x - 1, y - h, Math.max(2, hw - 1), Math.max(2, h - 3), '#64B24E');
  px(ctx, x + 1, y - h + 2, Math.max(2, hw - 2), Math.max(1, h - 4), '#4E943F');

  // Crisp 1-pixel tender spring tea bud tips (一芽两叶)
  px(ctx, x - Math.max(1, hw - 2), y - h + 1 + shimmer, 2, 1, '#8ED560');
  px(ctx, x, y - h, 2, 1, '#B4EA7D');
  px(ctx, x + Math.max(1, hw - 3), y - h + 2, 1, 1, '#99DE68');

  if (hasBlossom) {
    px(ctx, x - 1, y - h + 3, 1, 1, '#FFF9DE');
    px(ctx, x + 2, y - h + 2, 1, 1, '#FFE680');
  }
}

function drawStardewTeaTerraces(
  ctx: CanvasRenderingContext2D,
  plainTop: number,
  timeSec: number
) {
  // A) Mid-distance hillside tea terrace steps (plainTop + 88 .. + 120)
  const midRows = [
    { x: 64, y: plainTop + 88, w: 66 },
    { x: 56, y: plainTop + 98, w: 76 },
    { x: 50, y: plainTop + 109, w: 80 },
    { x: 62, y: plainTop + 120, w: 72 },
  ];
  for (let rIdx = 0; rIdx < midRows.length; rIdx++) {
    const r = midRows[rIdx];
    px(ctx, r.x + 1, r.y + 3, r.w - 2, 3, '#3E2F21');
    px(ctx, r.x + 2, r.y + 3, r.w - 4, 2, '#73685A');
    for (let sx = r.x + 3; sx < r.x + r.w - 6; sx += 7) {
      px(ctx, sx, r.y + 3, 4, 2, '#999082');
      px(ctx, sx, r.y + 3, 3, 1, '#BDB5A6');
      if ((sx + rIdx) % 3 === 0) px(ctx, sx + 4, r.y + 4, 2, 1, '#4C8239');
    }
    for (let bx = r.x + 5; bx <= r.x + r.w - 5; bx += 7) {
      const curveY = Math.round(Math.sin(((bx - r.x) / r.w) * Math.PI) * -1.2);
      drawStardewTeaBush(ctx, bx, r.y + 2 + curveY, 8, 5, timeSec, bx * 0.13 + rIdx, false);
    }
  }

  // B) High-pixel foreground terraced tea garden (left slope y = 304 .. 354)
  const fgRows = [
    { x: 68, y: 310, w: 82 },
    { x: 58, y: 326, w: 92 },
    { x: 52, y: 342, w: 88 },
  ];

  fillPixelDitheredPatch(ctx, 104, 330, 58, 28, '#467B36', '#538E43');
  for (let rIdx = 0; rIdx < fgRows.length; rIdx++) {
    const r = fgRows[rIdx];
    // Compacted clay picking path below each stone retaining terrace
    px(ctx, r.x + 2, r.y + 6, r.w - 2, 6, '#4D3824');
    px(ctx, r.x + 3, r.y + 7, r.w - 4, 4, '#846443');
    px(ctx, r.x + 4, r.y + 8, r.w - 6, 2, '#A17E58');
    // Pebbles scattered on picking path
    for (let pxPos = r.x + 8; pxPos < r.x + r.w - 8; pxPos += 14) {
      px(ctx, pxPos + (rIdx * 3) % 5, r.y + 8, 2, 1, '#BFA07A');
      px(ctx, pxPos + 6, r.y + 9, 1, 1, '#684E34');
    }

    // Stacked fieldstone terrace retaining wall with mortar seams & creeping moss
    px(ctx, r.x, r.y + 1, r.w, 6, '#33261B');
    px(ctx, r.x + 1, r.y + 2, r.w - 2, 4, '#594E43');
    for (let sx = r.x + 2; sx < r.x + r.w - 5; sx += 6) {
      const stoneW = (sx + rIdx) % 2 === 0 ? 5 : 4;
      const topStone = (sx + rIdx) % 2 === 0 ? '#978E81' : '#A9A093';
      const botStone = (sx + rIdx) % 2 === 0 ? '#7D7469' : '#8A8175';
      // Upper staggered stone course
      px(ctx, sx, r.y + 1, stoneW, 3, topStone);
      px(ctx, sx, r.y + 1, stoneW - 1, 1, '#CBC3B5');
      // Lower offset stone course
      px(ctx, sx + 2, r.y + 4, Math.min(4, r.x + r.w - sx - 3), 2, botStone);
      // Creeping Stardew moss tufts along stone joints
      if ((sx + rIdx * 5) % 4 === 0) {
        px(ctx, sx + 3, r.y + 3, 3, 2, '#457C34');
        px(ctx, sx + 4, r.y + 3, 2, 1, '#72B852');
      }
    }

    // Lush undulating row of sculpted Stardew tea bushes along each terrace
    for (let bx = r.x + 6; bx <= r.x + r.w - 6; bx += 8) {
      const arc = Math.round(Math.sin(((bx - r.x) / r.w) * Math.PI) * -2);
      const hasFlower = (bx + rIdx * 7) % 19 === 0;
      drawStardewTeaBush(ctx, bx, r.y + 1 + arc, 10, 7, timeSec, bx * 0.11 + rIdx * 1.7, hasFlower);
    }
  }
}

function drawWovenTeaBasket(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  fillPixelDitheredPatch(ctx, x, y + 2, 7, 3, 'rgba(22, 30, 14, 0.28)', 'rgba(22, 30, 14, 0.14)');
  // Tapered woven bamboo basket silhouette
  px(ctx, x - 6, y - 6, 12, 8, '#361C0B');
  px(ctx, x - 5, y - 5, 10, 6, '#9B6531');
  // Checkerboard bamboo weave texture
  for (let wy = y - 5; wy <= y; wy += 2) {
    for (let wx = x - 5; wx < x + 5; wx += 2) {
      px(ctx, wx + ((wy - y) & 1), wy, 1, 1, '#C99252');
    }
  }
  px(ctx, x - 5, y - 5, 2, 6, '#DFAC6B'); // sunlit left weave edge
  // Braided top rim
  px(ctx, x - 7, y - 7, 14, 3, '#361C0B');
  px(ctx, x - 6, y - 6, 12, 1, '#E5B472');
  // Overflowing heap of fresh picked spring tea leaves
  px(ctx, x - 5, y - 8, 10, 2, '#2B5B2A');
  px(ctx, x - 4, y - 9, 8, 2, '#4A9341');
  px(ctx, x - 3, y - 10, 5, 2, '#78C456');
  px(ctx, x - 2, y - 10, 2, 1, '#B3EA7E');
  px(ctx, x + 2, y - 9, 2, 1, '#9FE272');
}

function drawStardewBambooTeaRack(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number
) {
  const x = Math.round(cx);
  const y = Math.round(cy);

  // Packed pebble-strewn earth workspace apron & crisp ground shadow
  fillPixelDitheredPatch(ctx, x, y + 1, 22, 7, '#75583B', '#58422B');
  fillPixelDitheredPatch(ctx, x, y + 1, 17, 5, '#8E6D4B', '#75583B');
  px(ctx, x - 15, y + 1, 30, 3, 'rgba(20, 26, 14, 0.34)');

  // Back vertical bamboo support culms (dark outline + olive-gold culm + node rings)
  for (const bx of [x - 14, x + 12]) {
    px(ctx, bx, y - 19, 3, 20, '#2C200E');
    px(ctx, bx + 1, y - 18, 1, 18, '#8C7B3D');
    px(ctx, bx + 1, y - 14, 1, 1, '#4C3E1A');
    px(ctx, bx + 1, y - 8, 1, 1, '#4C3E1A');
  }

  // Two horizontal bamboo support rails with dark nodes
  for (const ry of [y - 16, y - 7]) {
    px(ctx, x - 17, ry, 35, 3, '#2C200E');
    px(ctx, x - 16, ry + 1, 33, 1, '#BCA95B');
    for (const nx of [x - 9, x, x + 9]) {
      px(ctx, nx, ry, 1, 3, '#4E401B');
    }
  }

  // Two large tilted woven bamboo winnowing trays (竹匾) with crisp lattice rim & tea leaf heaps
  const trays = [
    { tx: x - 8, ty: y - 12 },
    { tx: x + 8, ty: y - 11 },
  ];
  for (const tr of trays) {
    const tx = Math.round(tr.tx);
    const ty = Math.round(tr.ty);
    // Crisp octagonal/oval pixel tray outer wall (#381F0D)
    px(ctx, tx - 7, ty - 4, 14, 9, '#381F0D');
    px(ctx, tx - 8, ty - 3, 16, 7, '#381F0D');
    // Woven outer tray skirt & sunlit bamboo lip
    px(ctx, tx - 7, ty - 2, 14, 5, '#9F6932');
    px(ctx, tx - 6, ty - 3, 12, 6, '#C88E4B');
    px(ctx, tx - 6, ty - 3, 12, 1, '#EAC07B');
    // Interior woven bamboo lattice base peeking at rim
    px(ctx, tx - 5, ty - 2, 10, 4, '#7E5023');
    px(ctx, tx - 4, ty - 2, 1, 1, '#BA8344');
    px(ctx, tx + 3, ty + 1, 1, 1, '#BA8344');
    // Rich dappled mounds of sun-drying green tea leaves
    px(ctx, tx - 5, ty - 2, 10, 4, '#2E622B');
    px(ctx, tx - 4, ty - 2, 8, 3, '#4B903F');
    px(ctx, tx - 3, ty - 2, 5, 2, '#71BA53');
    px(ctx, tx - 3, ty - 2, 2, 1, '#A4E372');
    px(ctx, tx + 1, ty - 1, 2, 1, '#8AD061');
    px(ctx, tx - 1, ty, 2, 1, '#63AC49');
  }

  // Front A-frame bamboo culms with sunlit cream highlights, nodes & hemp-cord lashings
  for (const fx of [x - 17, x + 14]) {
    px(ctx, fx, y - 15, 3, 17, '#2C200E');
    px(ctx, fx + 1, y - 14, 1, 15, '#D7C677');
    px(ctx, fx + 1, y - 16, 1, 1, '#EDE09D');
    // Bamboo segment nodes
    px(ctx, fx + 1, y - 11, 1, 1, '#58491F');
    px(ctx, fx + 1, y - 4, 1, 1, '#58491F');
    // Cream hemp-rope cross-lashing at both beam joints
    for (const ly of [y - 16, y - 7]) {
      px(ctx, fx, ly, 3, 3, '#4A381B');
      px(ctx, fx, ly + 1, 3, 1, '#EFE0B6');
      px(ctx, fx + 1, ly, 1, 3, '#D4BC88');
    }
  }

  // Leaning bamboo tea-turning rake & wooden drying tag on right side
  px(ctx, x + 17, y - 13, 2, 14, '#361E0E');
  px(ctx, x + 18, y - 12, 1, 12, '#CF9958');
  px(ctx, x + 16, y, 5, 2, '#543118');
  px(ctx, x + 17, y, 3, 1, '#B37A42');
}

function drawStardewWoodenBench(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
) {
  const x = Math.round(cx);
  const y = Math.round(cy);

  // Soft grass contact shadow under 2-tile Stardew park bench (30x20 world px)
  px(ctx, x - 15, y, 30, 3, 'rgba(18, 28, 12, 0.35)');
  px(ctx, x - 13, y + 2, 26, 1, 'rgba(18, 28, 12, 0.22)');

  // Left & right carved mahogany-outlined upright rear posts with acorn finials
  for (const pxPos of [x - 14, x + 11]) {
    px(ctx, pxPos, y - 18, 3, 19, '#2D1408');
    px(ctx, pxPos + 1, y - 17, 1, 17, '#9E582A');
    // Carved rounded finial cap
    px(ctx, pxPos - 1, y - 20, 5, 3, '#2D1408');
    px(ctx, pxPos, y - 19, 3, 2, '#C77D44');
    px(ctx, pxPos, y - 19, 2, 1, '#EDAC6F');
  }

  // 3 horizontal timber backrest planks with 1px gaps & rich pixel wood grain
  const backPlanks = [y - 17, y - 13];
  for (const by of backPlanks) {
    px(ctx, x - 12, by, 24, 4, '#2D1408');
    px(ctx, x - 11, by + 1, 22, 2, '#9A5629');
    px(ctx, x - 11, by + 1, 22, 1, '#D38B4D');
    // Subtle pixel wood grain knots & highlights
    px(ctx, x - 7, by + 1, 4, 1, '#E6A669');
    px(ctx, x + 2, by + 1, 5, 1, '#E6A669');
    px(ctx, x - 2, by + 2, 3, 1, '#79401C');
    px(ctx, x + 7, by + 2, 2, 1, '#79401C');
    // Wrought-iron bolt heads where planks join upright posts
    px(ctx, x - 13, by + 1, 1, 2, '#6A7282');
    px(ctx, x + 12, by + 1, 1, 2, '#6A7282');
  }

  // Vertical center back brace peeking through backrest gap
  px(ctx, x - 1, y - 14, 2, 5, '#4A2410');

  // Beveled two-plank timber seat (28px wide)
  px(ctx, x - 14, y - 9, 28, 7, '#2D1408');
  // Rear seat plank
  px(ctx, x - 13, y - 8, 26, 2, '#B66F3B');
  px(ctx, x - 12, y - 8, 24, 1, '#DF9A5D');
  px(ctx, x - 5, y - 8, 5, 1, '#EDB47B');
  // Plank join shadow groove
  px(ctx, x - 13, y - 6, 26, 1, '#4E240F');
  // Front bullnose plank & edge apron
  px(ctx, x - 13, y - 5, 26, 2, '#9B5629');
  px(ctx, x - 12, y - 5, 24, 1, '#E5A467');
  px(ctx, x - 13, y - 3, 26, 1, '#6C3819');

  // Curved carved armrests & sturdy chamfered front legs + lower stretcher rail
  for (const ax of [x - 15, x + 12]) {
    // Armrest cap
    px(ctx, ax, y - 11, 4, 3, '#2D1408');
    px(ctx, ax + 1, y - 10, 2, 1, '#E5A264');
    // Front leg & wrought-iron corner bracket
    px(ctx, ax, y - 8, 3, 9, '#2D1408');
    px(ctx, ax + 1, y - 7, 1, 7, '#8E4E24');
    px(ctx, ax + 1, y - 4, 1, 1, '#6A7282');
  }
  // Lower horizontal stretcher beam connecting legs
  px(ctx, x - 12, y - 2, 24, 2, '#2D1408');
  px(ctx, x - 11, y - 2, 22, 1, '#6E3919');

  // Cozy Stardew detail: folded cream linen cloth, celadon teapot & steaming teacup on right plank
  px(ctx, x + 3, y - 9, 7, 2, '#B99E74');
  px(ctx, x + 3, y - 9, 6, 1, '#F6E8CC');
  // Tiny celadon teapot
  px(ctx, x + 3, y - 12, 4, 3, '#29443A');
  px(ctx, x + 4, y - 12, 2, 2, '#6BA991');
  px(ctx, x + 4, y - 13, 2, 1, '#9BD4BD');
  // Steaming celadon teacup
  px(ctx, x + 8, y - 11, 3, 2, '#29443A');
  px(ctx, x + 9, y - 11, 1, 1, '#9BD4BD');
  const steamOffset = Math.floor(timeSec * 3.5) % 3;
  px(
    ctx,
    x + 9 + (steamOffset === 1 ? 1 : 0),
    y - 13 - steamOffset,
    1,
    1,
    'rgba(255, 252, 240, 0.78)'
  );

  // Clover & grass blades curling around bench feet
  px(ctx, x - 16, y, 2, 1, '#4C8938');
  px(ctx, x - 15, y - 1, 1, 1, '#79C156');
  px(ctx, x + 14, y, 2, 1, '#4C8938');
  px(ctx, x + 15, y - 1, 1, 1, '#79C156');
}

function drawStardewWheatAndPasture(
  ctx: CanvasRenderingContext2D,
  plainTop: number,
  timeSec: number
) {
  // Sunny pasture clearing pad under wheat & grazing sheep
  fillPixelDitheredPatch(ctx, 404, plainTop + 82, 58, 25, '#6CAE52', '#5A9B46');

  // 1) Twin split-plot Stardew golden wheat fields with raised tilled soil berms & scarecrow
  const plots = [
    { x: 356, y: plainTop + 56, w: 38, h: 17 },
    { x: 396, y: plainTop + 61, w: 30, h: 16 },
  ];
  for (let pIdx = 0; pIdx < plots.length; pIdx++) {
    const p = plots[pIdx];
    // Dark tilled earth border & furrowed soil bed
    px(ctx, p.x - 1, p.y - 1, p.w + 2, p.h + 2, '#3D2715');
    px(ctx, p.x, p.y, p.w, p.h, '#6A4728');
    px(ctx, p.x + 1, p.y + 1, p.w - 2, p.h - 2, '#825934');

    // Staggered rows of swaying golden wheat stalks & bearded grain ears
    for (let row = 0; row < 3; row++) {
      const sy = p.y + 3 + row * 4;
      for (let wx = p.x + 2; wx < p.x + p.w - 3; wx += 3) {
        const sway = Math.sin(timeSec * 2.4 + wx * 0.22 + row * 0.8) > 0.45 ? 1 : 0;
        // Stalk shadow & golden stem
        px(ctx, wx, sy + 2, 2, 3, '#A67220');
        px(ctx, wx + sway, sy, 2, 3, '#DDA63A');
        // Ripe golden wheat ear & sunlit tip
        px(ctx, wx + sway, sy - 1, 2, 2, '#F7CE52');
        px(ctx, wx + sway, sy - 1, 1, 1, '#FFF3A8');
      }
    }
  }

  // Tiny Stardew straw scarecrow keeping watch between the two wheat plots
  const scX = 393;
  const scY = plainTop + 67;
  px(ctx, scX - 1, scY - 9, 2, 10, '#4A2B14'); // post
  px(ctx, scX - 4, scY - 7, 8, 2, '#5E381B'); // cross-arms
  px(ctx, scX - 5, scY - 7, 2, 1, '#E8BE54'); // straw sleeve L
  px(ctx, scX + 3, scY - 7, 2, 1, '#E8BE54'); // straw sleeve R
  px(ctx, scX - 2, scY - 7, 4, 4, '#3B6496'); // blue farm shirt
  px(ctx, scX - 1, scY - 10, 2, 3, '#F2D098'); // burlap head
  px(ctx, scX - 3, scY - 11, 6, 1, '#A66B38'); // straw hat brim
  px(ctx, scX - 2, scY - 13, 4, 2, '#C78548'); // hat crown

  // 2) Hand-pixeled stacked & rolled golden hay bales (草垛)
  const hayBales = [
    { x: 434, y: plainTop + 69 },
    { x: 446, y: plainTop + 74 },
    { x: 438, y: plainTop + 61 }, // stacked top bale!
  ];
  for (const h of hayBales) {
    const hx = Math.round(h.x);
    const hy = Math.round(h.y);
    // Ground contact shadow
    px(ctx, hx - 5, hy + 2, 11, 2, 'rgba(28, 32, 16, 0.3)');
    // Crisp dark outline
    px(ctx, hx - 5, hy - 3, 10, 6, '#4A3114');
    px(ctx, hx - 4, hy - 4, 8, 7, '#4A3114');
    // Golden rolled straw body
    px(ctx, hx - 4, hy - 3, 8, 5, '#C48E2E');
    px(ctx, hx - 3, hy - 3, 6, 4, '#E8BC4E');
    px(ctx, hx - 3, hy - 3, 5, 2, '#F8DA74');
    px(ctx, hx - 2, hy - 3, 3, 1, '#FFF3B0');
    // Dark twine binding straps & stray straw wisps
    px(ctx, hx - 2, hy - 3, 1, 5, '#7A4D1E');
    px(ctx, hx + 1, hy - 3, 1, 5, '#7A4D1E');
    px(ctx, hx + 4, hy, 2, 1, '#DDA739');
  }

  // 3) Wooden sheepfold water trough in sunny pasture
  const trX = 345;
  const trY = plainTop + 86;
  px(ctx, trX - 6, trY - 3, 12, 5, '#33170A');
  px(ctx, trX - 5, trY - 2, 10, 3, '#8F522A');
  px(ctx, trX - 4, trY - 2, 8, 2, '#4A93BC');
  px(ctx, trX - 3, trY - 2, 4, 1, '#8ED3F5');

  // 4) Stardew woolly grazing sheep flock (ewe, ram, and tiny lamb)
  const flock: Array<{ x: number; y: number; faceRight: boolean; lamb?: boolean }> = [
    { x: 356, y: plainTop + 99, faceRight: true },
    { x: 374, y: plainTop + 104, faceRight: false },
    { x: 390, y: plainTop + 95, faceRight: true },
    { x: 366, y: plainTop + 94, faceRight: true, lamb: true },
  ];
  for (let i = 0; i < flock.length; i++) {
    const sh = flock[i];
    const sx = Math.round(sh.x);
    const sy = Math.round(sh.y);
    const graze = Math.floor(timeSec * 1.5 + i * 1.3) % 3 === 0 ? 1 : 0;
    const dir = sh.faceRight ? 1 : -1;

    if (sh.lamb) {
      // Tiny spring lamb
      px(ctx, sx - 3, sy + 1, 6, 1, 'rgba(20, 30, 14, 0.25)');
      px(ctx, sx - 3, sy - 3, 6, 4, '#3D322B');
      px(ctx, sx - 2, sy - 2, 4, 2, '#F7F1E5');
      px(ctx, sx - 2, sy - 2, 3, 1, '#FFFFFF');
      px(ctx, sx + dir * 2, sy - 2 + graze, 2, 2, '#4A3931');
      px(ctx, sx - 2, sy + 1, 1, 1, '#3D322B');
      px(ctx, sx + 1, sy + 1, 1, 1, '#3D322B');
    } else {
      // Full-grown Stardew woolly sheep
      px(ctx, sx - 4, sy + 1, 9, 2, 'rgba(20, 30, 14, 0.28)');
      // Tiny legs
      px(ctx, sx - 3, sy, 1, 2, '#3D322B');
      px(ctx, sx + 2, sy, 1, 2, '#3D322B');
      // Fluffy scalloped fleece outline & shading
      px(ctx, sx - 4, sy - 4, 8, 5, '#3D322B');
      px(ctx, sx - 5, sy - 3, 10, 3, '#3D322B');
      px(ctx, sx - 4, sy - 3, 8, 3, '#DFD4C6');
      px(ctx, sx - 3, sy - 4, 6, 3, '#F8F2E7');
      px(ctx, sx - 2, sy - 4, 4, 2, '#FFFFFF');
      // Dark face, ear & eye glint nodding while grazing
      const headX = sx + dir * 3;
      const headY = sy - 2 + graze;
      px(ctx, headX - 1, headY - 1, 3, 3, '#332620');
      px(ctx, headX, headY, 2, 2, '#59453B');
      px(ctx, headX + (dir > 0 ? 1 : 0), headY, 1, 1, '#FFF6E8');
    }
  }
}

function drawStardewRightHillsideFence(ctx: CanvasRenderingContext2D) {
  // Asymmetrical split-rail hardwood Stardew fence following the right hillside contour
  const posts = [
    { x: 304, y: 299 },
    { x: 320, y: 300 },
    { x: 336, y: 301 },
    { x: 352, y: 302 },
    { x: 368, y: 303 },
  ];

  // Continuous shadow beneath fence rails
  px(ctx, 303, 302, 68, 3, 'rgba(20, 28, 14, 0.28)');

  // Double horizontal cedar split rails between posts
  for (let i = 0; i < posts.length - 1; i++) {
    const p1 = posts[i];
    const p2 = posts[i + 1];
    const midY = Math.round((p1.y + p2.y) * 0.5);
    const span = p2.x - p1.x;
    for (const ry of [midY - 7, midY - 3]) {
      px(ctx, p1.x + 2, ry, span, 3, '#32170A');
      px(ctx, p1.x + 2, ry + 1, span, 2, '#8F522A');
      px(ctx, p1.x + 2, ry + 1, span, 1, '#C57D48');
    }
  }

  // Sturdy chamfered Stardew fence posts with iron nails & grass bases
  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    px(ctx, p.x, p.y - 10, 5, 13, '#32170A');
    px(ctx, p.x + 1, p.y - 11, 3, 1, '#32170A');
    px(ctx, p.x + 1, p.y - 9, 3, 11, '#7C431F');
    px(ctx, p.x + 1, p.y - 9, 2, 10, '#A96436');
    // Sunlit chamfered cap
    px(ctx, p.x + 1, p.y - 10, 3, 2, '#D38F55');
    px(ctx, p.x + 1, p.y - 10, 2, 1, '#EBB880');
    // Iron nail rivets
    px(ctx, p.x + 2, p.y - 6, 1, 1, '#585F6E');
    px(ctx, p.x + 2, p.y - 2, 1, 1, '#585F6E');
    // Creeping ivy on first post & grass tufts around bases
    if (i === 0) {
      px(ctx, p.x + 1, p.y - 4, 3, 2, '#4A8239');
      px(ctx, p.x + 2, p.y - 5, 2, 1, '#79C156');
    }
    px(ctx, p.x - 1, p.y + 2, 2, 1, '#4C8436');
    px(ctx, p.x + 4, p.y + 2, 2, 1, '#4C8436');
  }
}

function drawStardewLanternSignpost(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number
) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const flick = Math.sin(timeSec * 6.2) > 0;

  // Soft warm dawn lantern glow halo
  ctx.save();
  ctx.fillStyle = flick ? 'rgba(255, 224, 128, 0.22)' : 'rgba(255, 198, 92, 0.16)';
  ctx.beginPath();
  ctx.arc(x - 6, y - 14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Contact shadow & anchoring mossy base pebbles
  px(ctx, x - 4, y, 10, 3, 'rgba(20, 28, 14, 0.34)');
  px(ctx, x - 4, y - 1, 3, 2, '#6A655C');
  px(ctx, x - 3, y - 1, 2, 1, '#989286');
  px(ctx, x + 2, y, 3, 1, '#4B8238');

  // Sturdy cedar main post with peaked rain-cap
  px(ctx, x - 2, y - 22, 5, 23, '#2E1408');
  px(ctx, x - 1, y - 23, 3, 1, '#2E1408');
  px(ctx, x - 1, y - 21, 3, 21, '#7E4520');
  px(ctx, x - 1, y - 21, 1, 20, '#B36C3B');
  // Peaked timber post cap
  px(ctx, x - 2, y - 23, 5, 2, '#D18D52');
  px(ctx, x - 1, y - 24, 3, 1, '#ECC086');

  // Pointed directional wooden signboard pointing right toward village & Tea House
  px(ctx, x - 3, y - 19, 15, 7, '#2E1408');
  px(ctx, x + 12, y - 18, 2, 5, '#2E1408');
  px(ctx, x + 14, y - 17, 1, 3, '#2E1408');
  px(ctx, x - 2, y - 18, 14, 5, '#B3713B');
  px(ctx, x - 2, y - 18, 13, 1, '#E3A264');
  px(ctx, x + 12, y - 17, 2, 3, '#C78349');
  // Carved dark ink lettering & tiny tea-leaf glyph on board
  px(ctx, x, y - 16, 2, 2, '#4A8239');
  px(ctx, x + 3, y - 16, 4, 1, '#582B12');
  px(ctx, x + 3, y - 14, 6, 1, '#582B12');
  // Iron mounting rivets
  px(ctx, x, y - 18, 1, 1, '#6C7382');
  px(ctx, x, y - 14, 1, 1, '#6C7382');

  // Extended timber lantern bracket arm & diagonal knee brace (projecting left toward road)
  px(ctx, x - 9, y - 21, 8, 3, '#2E1408');
  px(ctx, x - 8, y - 20, 7, 1, '#CF8B52');
  px(ctx, x - 4, y - 18, 2, 2, '#6A381A');

  // Hanging wrought-iron & glass lantern with flickering flame
  const lx = x - 7;
  const ly = y - 18;
  px(ctx, lx, ly, 1, 2, '#3F444F'); // iron chain hook
  px(ctx, lx - 2, ly + 2, 5, 1, '#262220'); // roof cap
  px(ctx, lx - 1, ly + 1, 3, 1, '#565C68');
  px(ctx, lx - 2, ly + 3, 5, 5, '#262220'); // iron lantern cage
  px(ctx, lx - 1, ly + 3, 3, 4, flick ? '#FFD55E' : '#F4B23E'); // warm amber glass
  px(ctx, lx, ly + 4, 1, 2, '#FFF8BE'); // bright flame core
  px(ctx, lx - 2, ly + 7, 5, 1, '#3D424D'); // bottom base plate
}

function drawStardewMossyBoulders(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const x = Math.round(cx);
  const y = Math.round(cy);

  // Soft ground shadow beneath boulder cluster
  px(ctx, x - 11, y + 1, 22, 3, 'rgba(20, 28, 14, 0.34)');

  // 1) Main faceted granite boulder (17x11 px, crisp Stardew outline, zero smooth ovals)
  px(ctx, x - 9, y - 6, 16, 8, '#2B3029');
  px(ctx, x - 8, y - 8, 13, 10, '#2B3029');
  px(ctx, x - 6, y - 9, 9, 11, '#2B3029');

  // Deep lower crevice shade
  px(ctx, x - 8, y - 4, 14, 5, '#595E55');
  // Mid granite body
  px(ctx, x - 8, y - 6, 13, 5, '#7E847A');
  px(ctx, x - 6, y - 8, 9, 6, '#878D82');
  // Sunlit upper-left stone facets & ridge highlights
  px(ctx, x - 7, y - 7, 8, 3, '#A4AAA0');
  px(ctx, x - 5, y - 8, 5, 2, '#C7CEC2');
  px(ctx, x - 4, y - 8, 3, 1, '#DEE5D9');
  // Diagonal granite crack line
  px(ctx, x, y - 5, 2, 1, '#454A42');
  px(ctx, x + 1, y - 4, 2, 2, '#454A42');

  // Lush Stardew emerald moss draped across top-left boulder shoulder
  px(ctx, x - 7, y - 9, 6, 3, '#2D5923');
  px(ctx, x - 8, y - 7, 4, 3, '#2D5923');
  px(ctx, x - 6, y - 8, 5, 2, '#4B8E3C');
  px(ctx, x - 7, y - 7, 3, 2, '#4B8E3C');
  px(ctx, x - 5, y - 8, 3, 1, '#79C458');
  px(ctx, x - 6, y - 7, 2, 1, '#98DC6E');

  // 2) Companion side rock & tiny pebbles on right
  px(ctx, x + 5, y - 3, 7, 5, '#2B3029');
  px(ctx, x + 6, y - 4, 5, 5, '#2B3029');
  px(ctx, x + 6, y - 3, 5, 3, '#7B8177');
  px(ctx, x + 6, y - 3, 3, 2, '#A7ADA2');
  px(ctx, x + 7, y - 3, 2, 1, '#68AF4B');

  // Tiny wild blue rock-flower & grass blades tucked at boulder base
  px(ctx, x - 10, y - 1, 3, 2, '#3D732E');
  px(ctx, x - 9, y - 2, 1, 1, '#8ED3FA');
  px(ctx, x + 11, y, 2, 1, '#4C8637');
}

function drawUnifiedWorldContent(
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  playerWorldY: number,
  playerWalking: boolean,
  walkFrame: number,
  timeSec: number,
  env: Pick<CabinState, 'timeOfDay' | 'weather'>
) {
  const plainTop = Math.round(horizonY + 16);

  // 1) Cached static Stardew meadow hills & clover/moss patches (saves thousands of per-frame dithered rects)
  const meadowBaseCanvas = getCachedLayerCanvas(
    'valley_meadow_base',
    VALLEY_WIDTH + 120,
    300,
    `pt_${plainTop}`,
    (offCtx) => {
      offCtx.save();
      offCtx.translate(60, -plainTop);
      offCtx.fillStyle = '#538E43';
      offCtx.fillRect(-60, plainTop, VALLEY_WIDTH + 120, 300);

      fillPixelDitheredPatch(offCtx, 64, plainTop + 34, 138, 42, '#457C3A', '#538E43');
      fillPixelDitheredPatch(offCtx, 444, plainTop + 26, 136, 38, '#467D3B', '#538E43');
      fillPixelDitheredPatch(offCtx, 256, plainTop + 68, 250, 56, '#629F4B', '#538E43');
      fillPixelDitheredPatch(offCtx, 180, plainTop + 125, 220, 62, '#5C9846', '#538E43');
      fillPixelDitheredPatch(offCtx, 360, plainTop + 135, 210, 58, '#66A44F', '#5C9846');
      fillPixelDitheredPatch(offCtx, 256, plainTop + 185, 320, 72, '#5B9644', '#538E43');

      const mossPatches = [
        { x: 132, y: 294, rx: 32, ry: 13 },
        { x: 268, y: 286, rx: 28, ry: 11 },
        { x: 164, y: 368, rx: 38, ry: 15 },
        { x: 312, y: 356, rx: 36, ry: 14 },
        { x: 96, y: 382, rx: 30, ry: 12 },
        { x: 388, y: 312, rx: 34, ry: 13 },
      ];
      for (const p of mossPatches) {
        fillPixelDitheredPatch(offCtx, p.x, p.y, p.rx, p.ry, '#457D37', '#528C41');
        fillPixelDitheredPatch(offCtx, p.x + 3, p.y + 1, p.rx * 0.56, p.ry * 0.52, '#3B6D2E', '#457D37');
      }

      const sunPatches = [
        { x: 204, y: 352, rx: 30, ry: 13 },
        { x: 256, y: 324, rx: 26, ry: 12 },
        { x: 148, y: 326, rx: 24, ry: 11 },
        { x: 302, y: 332, rx: 27, ry: 11 },
        { x: 230, y: 390, rx: 38, ry: 15 },
      ];
      for (const p of sunPatches) {
        fillPixelDitheredPatch(offCtx, p.x, p.y, p.rx, p.ry, '#6CAE53', '#5E9E47');
        fillPixelDitheredPatch(offCtx, p.x - 2, p.y - 1, p.rx * 0.55, p.ry * 0.5, '#80C461', '#6CAE53');
      }

      // Bake static winding road base, cobblestone patches & road-edge turf into meadow layer
      const roadTopX = getMainRoadX(236);
      offCtx.save();
      offCtx.lineCap = 'round';
      offCtx.lineJoin = 'round';
      offCtx.strokeStyle = '#6A543E';
      offCtx.lineWidth = 11;
      offCtx.beginPath();
      offCtx.moveTo(roadTopX, 236);
      offCtx.quadraticCurveTo(224, 230, 164, 234);
      offCtx.moveTo(roadTopX, 236);
      offCtx.quadraticCurveTo(294, plainTop + 56, 318, plainTop + 56);
      offCtx.stroke();
      offCtx.strokeStyle = '#9C9284';
      offCtx.lineWidth = 7;
      offCtx.stroke();
      offCtx.restore();

      for (let sy = 428; sy >= 234; sy -= 1) {
        const t = clamp01((428 - sy) / (428 - 234));
        const cx = getMainRoadX(sy);
        const halfW = Math.round(24 * Math.pow(1 - t * 0.78, 1.15));
        px(offCtx, cx - halfW - 3, sy, (halfW + 3) * 2, 2, '#6A533C');
        px(offCtx, cx - halfW, sy, halfW * 2, 2, '#968C7F');
      }

      for (let i = 0; i < 54; i++) {
        const t = i / 54;
        const sy = Math.round(420 - t * (420 - 238));
        const cx = getMainRoadX(sy);
        const halfW = 21 * Math.pow(1 - t * 0.76, 1.15);
        const side = i % 3 === 0 ? -0.45 : i % 3 === 1 ? 0.42 : 0.05;
        const sx = Math.round(cx + side * halfW);
        const rx = Math.max(2, Math.round(5.8 * (1 - t * 0.68)));
        const ry = Math.max(1, Math.round(3 * (1 - t * 0.65)));
        fillBlob(offCtx, sx, sy + 1, rx + 1, ry + 1, '#554B41');
        fillBlob(offCtx, sx, sy, rx, ry, '#ABA294');
        px(offCtx, sx - Math.floor(rx * 0.5), sy - Math.max(0, ry - 1), Math.max(2, rx), 1, '#CFC7B8');
      }

      for (let sy = 252; sy <= 416; sy += 13) {
        const t = clamp01((428 - sy) / (428 - 234));
        const cx = getMainRoadX(sy);
        const halfW = Math.round(24 * Math.pow(1 - t * 0.78, 1.15)) + 3;
        const wobL = ((sy * 5) % 3) - 1;
        const wobR = ((sy * 7) % 3) - 1;
        fillBlob(offCtx, cx - halfW + wobL, sy, 3, 2, '#4A8239');
        fillBlob(offCtx, cx + halfW + wobR, sy + 5, 3, 2, '#4A8239');
        px(offCtx, cx - halfW + wobL, sy - 1, 1, 1, '#84C65E');
        px(offCtx, cx + halfW + wobR, sy + 4, 1, 1, '#84C65E');
      }

      offCtx.restore();
    },
    { alpha: false }
  );
  if (meadowBaseCanvas) {
    ctx.drawImage(meadowBaseCanvas, -60, plainTop);
  }

  // Deterministic Stardew grass tufts, clover clumps, pebbles & meadow ferns
  for (let i = 0; i < 310; i++) {
    const seed = i * 37 + 13;
    const gx = 12 + ((seed * 47) % 488);
    const gy = plainTop + 26 + ((seed * 23) % 192);
    const roadCenter = getMainRoadX(gy);
    const roadMargin = gy >= 234 ? 28 - ((420 - gy) / 186) * 16 : 0;
    if (gy >= 234 && Math.abs(gx - roadCenter) < roadMargin) continue;
    if (gx > 348 && gx < 458 && gy > plainTop + 50 && gy < plainTop + 112) continue; // wheat & pasture
    if (gx > 270 && gx < 370 && gy > plainTop + 36 && gy < plainTop + 86) continue; // river/village
    if (gx > 48 && gx < 156 && gy > 300 && gy < 356) continue; // foreground tea rows

    const sway = Math.sin(timeSec * 2.0 + gx * 0.08 + gy * 0.05) > 0.55 ? 1 : 0;
    if (i % 5 === 0) {
      drawCloverAndPebble(ctx, gx, gy, i);
    } else if (i % 4 !== 0) {
      drawValleyGrassTuft(ctx, gx, gy, sway, i % 2 === 0, gy > 300 ? 1.2 : 1);
    } else {
      px(ctx, gx, gy, 2, 1, '#3E6F30');
      px(ctx, gx + 1, gy - 1, 1, 1, '#7EC35F');
    }
  }

  // 2) High-pixel Stardew golden wheat fields, stacked hay bales & woolly grazing sheep flock
  drawStardewWheatAndPasture(ctx, plainTop, timeSec);

  // 3) High-pixel Stardew terraced spring tea plantations hugging left hillside
  drawStardewTeaTerraces(ctx, plainTop, timeSec);

  // 4) Stardew cliff gorge waterfall & turquoise mountain lake, pebble shoals, tiny wooden pier & winding river
  const lakeX = 374;
  const lakeY = plainTop + 26;
  // Lush mossy lakeside basin & damp earth shore
  fillPixelDitheredPatch(ctx, lakeX, lakeY, 31, 12, '#437342', '#528B42');
  fillBlob(ctx, lakeX, lakeY, 27, 9.5, '#594836');
  // Sandy/pebble shoal along south-west shore
  fillBlob(ctx, lakeX - 8, lakeY + 4, 14, 4, '#A89B84');
  // Deep sapphire -> vivid turquoise -> sunlit cerulean lake water
  fillBlob(ctx, lakeX, lakeY, 25, 8.5, '#2E6A94');
  fillBlob(ctx, lakeX - 1, lakeY - 0.5, 22, 7, '#428BB4');
  fillBlob(ctx, lakeX - 2, lakeY - 1, 16, 4.5, '#6AB9DE');
  drawCliffWaterfall(ctx, horizonY, timeSec);

  // Plunge-pool foam ripples directly beneath the cliff waterfall (x=378)
  const poolRip = Math.floor(timeSec * 4) % 2;
  px(ctx, 372 - poolRip, lakeY - 6, 12 + poolRip * 2, 2, '#BDECF9');
  px(ctx, 374, lakeY - 5, 8, 1, '#F0FBFF');

  // Lakeside mossy boulders & swaying cattail reeds
  px(ctx, lakeX - 23, lakeY - 3, 5, 4, '#363C35');
  px(ctx, lakeX - 22, lakeY - 3, 4, 2, '#8B9288');
  px(ctx, lakeX - 22, lakeY - 4, 2, 1, '#5D9B45');
  for (const rx of [lakeX + 16, lakeX + 20, lakeX - 18]) {
    px(ctx, rx, lakeY + 5, 1, 4, '#3C6E2E');
    px(ctx, rx + 2, lakeY + 4, 1, 5, '#4E873B');
    px(ctx, rx + 2, lakeY + 4, 1, 2, '#7C4B28'); // cattail head
  }

  // Tiny wooden lakeside pier & moored cedar rowboat on eastern bay
  px(ctx, lakeX + 18, lakeY - 2, 10, 4, '#3B1E0E');
  px(ctx, lakeX + 19, lakeY - 1, 8, 2, '#A96B3A');
  px(ctx, lakeX + 22, lakeY - 1, 1, 2, '#6E3F1D');
  px(ctx, lakeX + 25, lakeY - 1, 1, 2, '#6E3F1D');
  // Moored rowboat bobbing gently
  const boatBob = Math.round(Math.sin(timeSec * 2.1) * 0.6);
  px(ctx, lakeX + 10, lakeY + 1 + boatBob, 8, 4, '#3B1E0E');
  px(ctx, lakeX + 11, lakeY + 2 + boatBob, 6, 2, '#C7854B');
  px(ctx, lakeX + 12, lakeY + 2 + boatBob, 4, 1, '#7A4522');

  // Winding valley river flowing out from the lake
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#5E4E3B';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(lakeX - 18, lakeY + 3);
  ctx.bezierCurveTo(324, plainTop + 34, 268, plainTop + 42, 286, plainTop + 74);
  ctx.bezierCurveTo(304, plainTop + 102, 404, plainTop + 114, 466, plainTop + 144);
  ctx.stroke();

  ctx.strokeStyle = '#4B6E47';
  ctx.lineWidth = 14;
  ctx.stroke();

  ctx.strokeStyle = '#38769C';
  ctx.lineWidth = 11;
  ctx.stroke();

  ctx.strokeStyle = '#62A8CE';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  // Animated lake & river surface ripples + golden dawn glints
  const glint = Math.floor(timeSec * 3) % 3;
  const riverGlints = [
    { x: 364, y: lakeY + 1 },
    { x: 379, y: lakeY + 3 },
    { x: 332, y: plainTop + 34 },
    { x: 282, y: plainTop + 58 },
    { x: 306, y: plainTop + 90 },
    { x: 382, y: plainTop + 114 },
  ];
  for (let i = 0; i < riverGlints.length; i++) {
    px(ctx, riverGlints[i].x + ((i + glint) % 2), riverGlints[i].y, 4, 1, '#FFEFA8');
    if (env.weather === 'sunny' && Math.sin(timeSec * 4.2 + i * 1.3) > 0.35) {
      px(ctx, riverGlints[i].x + 1, riverGlints[i].y - 1, 1, 3, '#FFFFFF');
    }
  }

  // 5) Cobblestone road already baked in valley_meadow_base layer above.

  // Rainy cobblestone road & village plaza puddles with sky/lantern/player reflections
  if (env.weather === 'rainy') {
    const isNight = env.timeOfDay === 'night';
    const isSunset = env.timeOfDay === 'sunset';
    const rimCol = isNight ? 'rgba(18, 28, 50, 0.52)' : 'rgba(44, 58, 76, 0.44)';
    const baseCol = isNight ? '#273A60' : isSunset ? '#685978' : '#5F84A6';
    const skyCol = isNight ? '#3D588A' : isSunset ? '#9A7880' : '#89AED2';
    const sheenCol = isNight ? '#82A6DA' : isSunset ? '#E4B29B' : '#CEE6FB';

    const roadPuddles = [
      { cx: getMainRoadX(264), cy: 264, rx: 6, ry: 2, warm: false },
      { cx: getMainRoadX(294) + 2, cy: 294, rx: 8, ry: 3, warm: false },
      { cx: getMainRoadX(326) - 2, cy: 326, rx: 10, ry: 4, warm: true },
      { cx: getMainRoadX(360) + 3, cy: 360, rx: 12, ry: 4, warm: false },
      { cx: getMainRoadX(396) - 2, cy: 396, rx: 14, ry: 5, warm: false },
      { cx: 192, cy: plainTop + 56, rx: 7, ry: 3, warm: true },
      { cx: 318, cy: plainTop + 58, rx: 7, ry: 3, warm: true },
    ];
    const pxPlayer = getMainRoadX(playerWorldY);

    for (let i = 0; i < roadPuddles.length; i++) {
      const p = roadPuddles[i];
      fillBlob(ctx, p.cx, p.cy, p.rx + 1.5, p.ry + 1, rimCol);
      fillBlob(ctx, p.cx, p.cy, p.rx, p.ry, baseCol);
      fillBlob(ctx, p.cx - 1, p.cy, Math.max(2, p.rx - 2), Math.max(1, p.ry - 1), skyCol);

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.clip();

      const wobble = Math.round(Math.sin(timeSec * 3.5 + i * 1.7));
      if (p.warm) {
        ctx.fillStyle = isNight || isSunset ? 'rgba(255, 206, 98, 0.48)' : 'rgba(255, 232, 165, 0.24)';
        ctx.fillRect(p.cx - 4 + wobble, p.cy - 1, 8, 2);
      }

      if (Math.abs(pxPlayer - p.cx) < p.rx + 9 && p.cy - playerWorldY >= -8 && p.cy - playerWorldY <= 20) {
        ctx.globalAlpha = isNight ? 0.34 : 0.42;
        ctx.fillStyle = '#4E8285';
        ctx.fillRect(Math.round(pxPlayer) - 3 + wobble, Math.round(p.cy) - 1, 6, 3);
        ctx.fillStyle = '#D8AF72';
        ctx.fillRect(Math.round(pxPlayer) - 3 + wobble, Math.round(p.cy) + 2, 6, 2);
        ctx.globalAlpha = 1;
      }

      const phase = (timeSec * 2.1 + i * 0.39) % 1;
      if (phase < 0.7) {
        const rw = Math.max(1, Math.round((phase / 0.7) * (p.rx - 1)));
        const rh = Math.max(1, Math.round((phase / 0.7) * Math.max(1, p.ry - 0.5)));
        ctx.strokeStyle = sheenCol;
        ctx.globalAlpha = 0.55 * (1 - phase / 0.7);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(p.cx, p.cy, rw, rh, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = sheenCol;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(Math.round(p.cx - p.rx * 0.5), Math.round(p.cy - p.ry + 1), Math.max(2, p.rx), 1);
      ctx.restore();
    }
  }

  // Arched stone river bridge cleanly joining the cobblestone crest to the Tea House road
  const bx = 287;
  const by = plainTop + 56;
  drawOutlinedRect(ctx, bx - 9, by - 4, 18, 7, '#A9A094', '#4B433B');
  px(ctx, bx - 8, by - 5, 16, 2, '#D0C8BC');
  px(ctx, bx - 7, by + 1, 14, 2, '#6E665E');

  // 6) Dense asymmetrical forests on hill flanks & riverbanks
  const bgTrees: Array<{ x: number; y: number; type: 'p' | 'o' | 'b'; s: number }> = [
    { x: 16, y: plainTop + 14, type: 'p', s: 1.0 },
    { x: 32, y: plainTop + 10, type: 'p', s: 0.95 },
    { x: 48, y: plainTop + 18, type: 'o', s: 0.95 },
    { x: 64, y: plainTop + 12, type: 'p', s: 1.0 },
    { x: 82, y: plainTop + 18, type: 'b', s: 0.95 },
    { x: 100, y: plainTop + 13, type: 'p', s: 0.9 },
    { x: 24, y: plainTop + 29, type: 'p', s: 1.1 },
    { x: 44, y: plainTop + 32, type: 'b', s: 1.05 },
    { x: 62, y: plainTop + 30, type: 'p', s: 1.05 },
    { x: 84, y: plainTop + 34, type: 'o', s: 1.0 },
    { x: 14, y: plainTop + 48, type: 'p', s: 1.2 },
    { x: 36, y: plainTop + 52, type: 'o', s: 1.15 },
    { x: 56, y: plainTop + 48, type: 'p', s: 1.1 },
    { x: 28, y: plainTop + 70, type: 'b', s: 1.2 },
    { x: 48, y: plainTop + 82, type: 'p', s: 1.25 },
    { x: 148, y: plainTop + 14, type: 'p', s: 0.85 },
    { x: 166, y: plainTop + 12, type: 'o', s: 0.85 },
    { x: 218, y: plainTop + 13, type: 'b', s: 0.85 },
    { x: 236, y: plainTop + 16, type: 'p', s: 0.85 },
    { x: 254, y: plainTop + 13, type: 'o', s: 0.85 },
    { x: 408, y: plainTop + 14, type: 'p', s: 0.9 },
    { x: 424, y: plainTop + 10, type: 'p', s: 0.95 },
    { x: 442, y: plainTop + 16, type: 'b', s: 0.95 },
    { x: 460, y: plainTop + 12, type: 'p', s: 1.0 },
    { x: 478, y: plainTop + 15, type: 'o', s: 1.0 },
    { x: 496, y: plainTop + 12, type: 'p', s: 1.05 },
    { x: 432, y: plainTop + 30, type: 'p', s: 1.05 },
    { x: 454, y: plainTop + 33, type: 'o', s: 1.05 },
    { x: 476, y: plainTop + 30, type: 'b', s: 1.1 },
    { x: 496, y: plainTop + 34, type: 'p', s: 1.15 },
    { x: 462, y: plainTop + 52, type: 'p', s: 1.15 },
    { x: 484, y: plainTop + 56, type: 'o', s: 1.15 },
    { x: 476, y: plainTop + 82, type: 'b', s: 1.2 },
    { x: 496, y: plainTop + 92, type: 'p', s: 1.25 },
  ];
  for (const t of bgTrees) {
    if (t.type === 'p') drawMiniPine(ctx, t.x, t.y, t.s);
    else if (t.type === 'b') drawMiniBlossom(ctx, t.x, t.y, t.s);
    else drawMiniOak(ctx, t.x, t.y, t.s);
  }

  // 7) Asymmetrical Village: Windmill, Cottages & Tea House
  const wmX = 132;
  const wmY = plainTop + 42;
  drawOutlinedRect(ctx, wmX - 5, wmY - 18, 10, 18, '#E6D6B8', '#4A2C18');
  px(ctx, wmX - 6, wmY - 21, 12, 4, '#A94A38');
  px(ctx, wmX - 4, wmY - 23, 8, 2, '#D1644B');
  px(ctx, wmX - 2, wmY - 6, 4, 6, '#6E3D20');
  ctx.save();
  ctx.translate(wmX, wmY - 17);
  ctx.rotate(timeSec * 0.85);
  ctx.strokeStyle = '#4A2C18';
  ctx.lineWidth = 1.6;
  for (let b = 0; b < 4; b++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = '#FFF3DA';
    ctx.fillRect(1, -13, 3, 9);
  }
  ctx.restore();

  const cottages = [
    { x: 158, y: plainTop + 46, w: 18, h: 12, roof: '#B84B39', wall: '#F5E3C3', smoke: true },
    { x: 186, y: plainTop + 36, w: 16, h: 11, roof: '#4D6D94', wall: '#F2DEC0', smoke: false },
    { x: 208, y: plainTop + 50, w: 20, h: 13, roof: '#8F4D2A', wall: '#FAEAD0', smoke: true },
    { x: 170, y: plainTop + 68, w: 17, h: 11, roof: '#B84B39', wall: '#F4E0C0', smoke: true },
    { x: 306, y: plainTop + 50, w: 26, h: 15, roof: '#375852', wall: '#FBF0D9', smoke: true, teaHouse: true },
    { x: 342, y: plainTop + 52, w: 17, h: 11, roof: '#A45334', wall: '#F2DDC0', smoke: false },
    { x: 324, y: plainTop + 34, w: 16, h: 10, roof: '#4D6D94', wall: '#EFE0C6', smoke: true },
  ];

  for (let i = 0; i < cottages.length; i++) {
    const c = cottages[i];
    px(ctx, c.x - 1, c.y + 1, c.w + 2, 2, 'rgba(24, 32, 18, 0.28)');
    drawOutlinedRect(ctx, c.x, c.y - c.h + 5, c.w, c.h - 5, c.wall, '#4A2B18');
    drawOutlinedRect(ctx, c.x - 2, c.y - c.h, c.w + 4, 7, c.roof, '#3A1F12');
    px(ctx, c.x, c.y - c.h - 2, c.w, 3, c.roof);
    px(ctx, c.x + Math.floor(c.w * 0.45), c.y - 5, 3, 5, '#6B3B1E');
    px(ctx, c.x + 3, c.y - 5, 3, 3, '#FFE082');
    if (c.w >= 20) px(ctx, c.x + c.w - 6, c.y - 5, 3, 3, '#FFE082');
    if (c.teaHouse) {
      px(ctx, c.x + 1, c.y - 6, 2, 2, '#E64238');
      px(ctx, c.x + c.w - 3, c.y - 6, 2, 2, '#E64238');
      drawMiniBlossom(ctx, c.x - 5, c.y + 2, 0.95);
      drawMiniBlossom(ctx, c.x + c.w + 4, c.y + 3, 0.85);
    }
    if (c.smoke) {
      const chX = c.x + c.w - 5;
      const chY = c.y - c.h - 3;
      px(ctx, chX, chY, 3, 4, '#6E5A4F');
      for (let s = 0; s < 3; s++) {
        const phase = (timeSec * 0.5 + s * 0.33 + i * 0.2) % 1;
        const sx = Math.round(chX + 1 + Math.sin(phase * 5 + i) * 2 + phase * 4);
        const sy = Math.round(chY - 2 - phase * 14);
        ctx.fillStyle = `rgba(248, 243, 236, ${(0.55 * (1 - phase)).toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }

  // Stardew Riverside Watermill Cottage & Turning Wooden Paddle Wheel
  const millX = 299;
  const millY = plainTop + 81;
  // Millhouse shadow & fieldstone foundation
  px(ctx, millX - 1, millY + 1, 19, 3, 'rgba(20, 28, 14, 0.32)');
  drawOutlinedRect(ctx, millX, millY - 4, 17, 5, '#867E73', '#3D352E');
  // Timber-framed cream stucco mill wall
  drawOutlinedRect(ctx, millX + 1, millY - 12, 15, 9, '#F3E1C2', '#422412');
  px(ctx, millX + 1, millY - 12, 2, 9, '#7D4421');
  px(ctx, millX + 14, millY - 12, 2, 9, '#7D4421');
  // Warm amber window & mill door + grain sack
  px(ctx, millX + 9, millY - 10, 3, 3, '#FFE082');
  px(ctx, millX + 4, millY - 6, 4, 6, '#6E3B1D');
  px(ctx, millX + 12, millY - 2, 3, 3, '#D7BA8B');
  // Mossy shingled gable roof
  drawOutlinedRect(ctx, millX - 2, millY - 17, 21, 6, '#874B2F', '#361A0C');
  px(ctx, millX, millY - 19, 17, 3, '#A65E3B');
  px(ctx, millX + 2, millY - 17, 5, 2, '#538742'); // roof moss patch

  // Turning 8-blade wooden waterwheel dipping cleanly into the river current
  const wheelX = millX - 4;
  const wheelY = millY - 3;
  ctx.save();
  ctx.translate(wheelX, wheelY);
  // Axle trough & splash shadow
  px(ctx, -1, -1, 5, 3, '#4B2814');
  ctx.rotate(timeSec * 1.45);
  // Outer dark rim & inner warm cedar rim
  ctx.strokeStyle = '#33170A';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#A86434';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // 8 wooden spokes & paddle boards
  for (let b = 0; b < 8; b++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#6E3B1D';
    ctx.fillRect(-0.5, -8, 1.2, 8);
    ctx.fillStyle = '#D99356';
    ctx.fillRect(-1.5, -10, 3, 2);
  }
  // Iron-banded axle hub
  ctx.fillStyle = '#4B505B';
  ctx.fillRect(-2, -2, 4, 4);
  ctx.fillStyle = '#9BA2B2';
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  // Animated water splashes kicked up beneath the bottom paddles
  const splashPhase = Math.floor(timeSec * 7) % 3;
  px(ctx, wheelX - 5, wheelY + 6, 10, 2, '#AEE4FA');
  px(ctx, wheelX - 4 + splashPhase, wheelY + 5, 3, 2, '#FFFFFF');
  px(ctx, wheelX + 1 - splashPhase, wheelY + 4, 2, 2, '#E5F9FF');

  // 8) Stardew 4-petal wildflowers across valley & foreground meadow
  const flowerColors = ['#F79AB8', '#FFF4D2', '#C6B4FA', '#8ED3FA', '#FF788E', '#FFE66B'];
  for (let i = 0; i < 135; i++) {
    const seed = i * 43 + 19;
    const fy = 248 + ((seed * 13) % 162);
    const fx = 16 + ((seed * 31) % 480);
    const roadCenter = getMainRoadX(fy);
    const roadMargin = 28 - ((420 - fy) / 186) * 16;
    if (Math.abs(fx - roadCenter) < roadMargin) continue;
    if (fx > 48 && fx < 196 && fy > 298 && fy < 364) continue; // keep tea terrace, drying rack & bench clear
    if (fx > 346 && fx < 458 && fy > plainTop + 48 && fy < plainTop + 114) continue; // keep wheat & sheep clear
    if (fx > 274 && fx < 308 && fy > 306 && fy < 352) continue; // keep signpost & mossy boulder clear

    const col = flowerColors[i % flowerColors.length];
    const sway = Math.sin(timeSec * 2.2 + i) > 0.65 ? 1 : 0;
    drawValleyWildflower(ctx, fx, fy, col, sway);
  }

  // Fluttering crimson butterfly leading the way ahead of the protagonist!
  const bfT = timeSec * 1.6;
  const bfx = Math.round(getMainRoadX(playerWorldY - 26) + Math.sin(bfT) * 7);
  const bfy = Math.round(playerWorldY - 28 + Math.cos(bfT * 1.7) * 4);
  const wingOpen = Math.floor(timeSec * 9) % 2 === 0;
  if (wingOpen) {
    px(ctx, bfx - 3, bfy - 1, 2, 2, '#E0342E');
    px(ctx, bfx + 1, bfy - 1, 2, 2, '#FF574D');
  } else {
    px(ctx, bfx - 1, bfy - 2, 2, 3, '#E0342E');
  }
  px(ctx, bfx, bfy - 1, 1, 3, '#2A1010');

  // Y-sorted asymmetrical foreground trees, tea-garden crafts, bench, hillside fence, signpost, boulders & protagonist
  const fgProps: Array<{ y: number; draw: () => void }> = [
    // Left overarching sakura grove & tea garden furnishings (unobstructed tea view!)
    { y: 274, draw: () => drawForegroundBlossomTree(ctx, 198, 274, 0.56, timeSec) },
    { y: 294, draw: () => drawForegroundPine(ctx, 108, 294, 0.72) },
    { y: 306, draw: () => drawForegroundBlossomTree(ctx, 186, 306, 0.74, timeSec) },
    { y: 334, draw: () => drawStardewBambooTeaRack(ctx, 170, 334) },
    { y: 340, draw: () => drawWovenTeaBasket(ctx, 146, 340) },
    { y: 358, draw: () => drawStardewWoodenBench(ctx, 180, 358, timeSec) },
    { y: 368, draw: () => drawForegroundBlossomTree(ctx, 102, 368, 1.04, timeSec) },
    { y: 382, draw: () => drawForegroundPine(ctx, 64, 382, 1.15) },
    // Right staggered bluff grove, hillside split-rail fence, lantern signpost & mossy boulders
    { y: 282, draw: () => drawForegroundPine(ctx, 324, 282, 0.6) },
    { y: 302, draw: () => drawStardewRightHillsideFence(ctx) },
    { y: 318, draw: () => drawForegroundBlossomTree(ctx, 346, 318, 0.85, timeSec) },
    { y: 319, draw: () => drawStardewLanternSignpost(ctx, 297, 319, timeSec) },
    { y: 343, draw: () => drawStardewMossyBoulders(ctx, 287, 343) },
    { y: 344, draw: () => drawForegroundPine(ctx, 392, 344, 0.98) },
    { y: 368, draw: () => drawForegroundBlossomTree(ctx, 336, 368, 1.02, timeSec) },
    { y: 382, draw: () => drawForegroundBlossomTree(ctx, 434, 382, 1.15, timeSec) },
    // Protagonist walking along the exact center spline of the cobblestone road
    {
      y: playerWorldY,
      draw: () => {
        const pxX = getMainRoadX(playerWorldY);
        const pState: PlayerState = {
          x: 0,
          y: 0,
          dir: 'up',
          walkFrame,
          isMoving: playerWalking,
          isSitting: false,
          sitTargetId: null,
          targetX: null,
          targetY: null,
          pendingInteractId: null,
          hatOn: true,
          outfitId: 'teal',
        };
        ctx.save();
        ctx.translate(pxX, playerWorldY);
        drawPlayer(ctx, pState, timeSec);
        ctx.restore();
      },
    },
  ];
  fgProps.sort((a, b) => a.y - b.y);
  for (const item of fgProps) {
    item.draw();
  }
}

function drawParticlesAndBirds(
  ctx: CanvasRenderingContext2D,
  pan: number,
  timeSec: number,
  season: SeasonType
) {
  if (season === 'spring' || season === 'summer') {
    // Drifting spring cherry-blossom petals or warm summer golden pollen
    for (let i = 0; i < 24; i++) {
      const pxPos = ((i * 53 + timeSec * (13 + (i % 4) * 4)) % (VALLEY_WIDTH + 30)) - 15;
      const pyPos =
        ((i * 41 + timeSec * (10 + (i % 3) * 3.5) + Math.sin(timeSec * 1.8 + i) * 7) %
          (VALLEY_HEIGHT + 20)) -
        10;
      const col =
        season === 'summer'
          ? i % 3 === 0
            ? '#FFFDF2'
            : i % 2 === 0
              ? '#FFEFA8'
              : '#CBEB9E'
          : i % 5 === 0
            ? '#FFEFA8'
            : i % 3 === 0
              ? '#FFD9E6'
              : '#F7A3BE';
      px(ctx, Math.round(pxPos), Math.round(pyPos), 2, 1, col);
    }
  }

  // Soaring flocks of sky birds with faint shadows projected across the hills below
  if (pan > 0.25) {
    ctx.save();
    const fadeAlpha = clamp01((pan - 0.25) * 1.45);
    const birds = [
      { bx: 152, by: 102, sp: 7.5 },
      { bx: 164, by: 108, sp: 8.0 },
      { bx: 178, by: 98, sp: 7.2 },
      { bx: 392, by: 90, sp: -6.5 },
      { bx: 406, by: 96, sp: -6.0 },
      { bx: 84, by: 76, sp: 14.5 },
      { bx: 96, by: 82, sp: 14.2 },
    ];
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const x = Math.round(
        (((b.bx + timeSec * b.sp) % (VALLEY_WIDTH + 40)) + VALLEY_WIDTH + 40) %
          (VALLEY_WIDTH + 40) -
          20
      );
      const y = Math.round(b.by + Math.sin(timeSec * 2.2 + i) * 3);
      const flap = Math.floor(timeSec * 5.5 + i) % 2 === 0;

      // Faint ground shadow gliding along valley terrain below
      ctx.globalAlpha = fadeAlpha * 0.16;
      const sx = x + 12;
      const sy = Math.min(350, y + 132 + (i % 3) * 8);
      px(ctx, sx - 2, sy, flap ? 4 : 5, 1, '#161C24');
      px(ctx, sx - 1, sy - 1, 2, 2, '#161C24');

      // Pixel bird overhead
      ctx.globalAlpha = fadeAlpha;
      px(ctx, x - 2, y + (flap ? -1 : 0), 2, 1, '#3A2E46');
      px(ctx, x, y, 1, 1, '#3A2E46');
      px(ctx, x + 1, y + (flap ? -1 : 0), 2, 1, '#3A2E46');
    }
    ctx.restore();
  }
}

const VALLEY_AUTUMN_MAPLE_PALETTE: ReadonlyArray<{ body: RGB; tip: RGB; stem: RGB }> = [
  { body: [217, 74, 50], tip: [242, 118, 76], stem: [128, 38, 28] },
  { body: [232, 126, 44], tip: [252, 174, 78], stem: [148, 68, 24] },
  { body: [238, 184, 58], tip: [255, 222, 116], stem: [164, 108, 30] },
  { body: [192, 62, 46], tip: [228, 98, 66], stem: [112, 34, 26] },
  { body: [176, 86, 44], tip: [214, 126, 68], stem: [104, 48, 26] },
];

function drawValleyTumblingMapleLeaf(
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

  // Crisp 3-lobe Stardew pixel-art maple leaf scaled cleanly for 512x384 panorama
  if (frame === 0) {
    px(ctx, x + 2, y, 1, 1, tipCol);
    px(ctx, x + 1, y + 1, 3, 1, bodyCol);
    px(ctx, x, y + 2, 5, 1, bodyCol);
    px(ctx, x + 2, y + 3, 1, 1, stemCol);
  } else if (frame === 1) {
    px(ctx, x, y, 2, 1, tipCol);
    px(ctx, x + 1, y + 1, 3, 1, bodyCol);
    px(ctx, x + 1, y + 2, 2, 1, bodyCol);
    px(ctx, x + 2, y + 3, 1, 1, stemCol);
  } else if (frame === 2) {
    px(ctx, x + 1, y, 2, 1, tipCol);
    px(ctx, x, y + 1, 3, 1, bodyCol);
    px(ctx, x + 3, y + 1, 1, 1, tipCol);
    px(ctx, x + 1, y + 2, 1, 2, stemCol);
  } else {
    px(ctx, x + 2, y, 2, 1, tipCol);
    px(ctx, x + 1, y + 1, 3, 1, bodyCol);
    px(ctx, x, y + 2, 3, 1, bodyCol);
    px(ctx, x + 3, y + 3, 1, 1, stemCol);
  }
}

function drawValleyAutumnFallingMapleLeaves(
  ctx: CanvasRenderingContext2D,
  env: ValleyEnvState,
  timeSec: number,
  season: SeasonType
) {
  if (season !== 'autumn') return;

  const isBreezy = env.weather === 'breezy';
  const isRainy = env.weather === 'rainy';
  const isSunset = env.timeOfDay === 'sunset';
  const isNight = env.timeOfDay === 'night';

  const leafCount = isBreezy ? 38 : isRainy ? 18 : 28;
  const windDrift = isBreezy ? 30 : isRainy ? 11 : 8.5;
  const fallBase = isRainy ? 26 : isBreezy ? 19 : 14;

  const adjustLeafColor = (c: RGB): string => {
    if (isNight) return rgbStr(lerpRgb(c, [46, 36, 58], 0.56));
    if (isSunset) return rgbStr(lerpRgb(c, [255, 166, 92], 0.24));
    return rgbStr(c);
  };

  ctx.save();
  // Subtle settled fallen autumn leaves along meadow terraces and roadside
  for (let s = 0; s < 16; s++) {
    const palette = VALLEY_AUTUMN_MAPLE_PALETTE[s % VALLEY_AUTUMN_MAPLE_PALETTE.length];
    const rustle = isBreezy ? Math.round(Math.sin(timeSec * 3.5 + s * 2.1) * 2) : 0;
    const gx = 36 + ((s * 67 + 23) % (VALLEY_WIDTH - 72)) + rustle;
    const gy = 216 + ((s * 43 + 19) % (VALLEY_HEIGHT - 232));
    ctx.globalAlpha = isNight ? 0.44 : 0.72;
    px(ctx, gx, gy, 3, 1, adjustLeafColor(palette.body));
    px(ctx, gx + 1, gy + 1, 2, 1, adjustLeafColor(palette.tip));
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < leafCount; i++) {
    const seed = i * 2.17 + 0.5;
    const isForeground = i % 3 !== 0;
    const speedScale = isForeground ? 1.1 : 0.76;
    const swayFreq = 1.55 + (i % 4) * 0.32;
    const swayAmp = (isBreezy ? 18 : 13) * (isForeground ? 1.15 : 0.8);

    const swayX = Math.sin(timeSec * swayFreq + seed) * swayAmp;
    const rawX = i * 51.3 + timeSec * (windDrift + (i % 4) * 2.8) * speedScale + swayX;
    const x =
      Math.round(((rawX % (VALLEY_WIDTH + 36)) + (VALLEY_WIDTH + 36)) % (VALLEY_WIDTH + 36)) -
      18;

    const flutterY = Math.cos(timeSec * swayFreq * 1.85 + seed) * 2.6;
    const rawY = i * 37.9 + timeSec * (fallBase + (i % 5) * 2.4) * speedScale + flutterY;
    const y =
      Math.round(((rawY % (VALLEY_HEIGHT + 30)) + (VALLEY_HEIGHT + 30)) % (VALLEY_HEIGHT + 30)) -
      15;

    const palette = VALLEY_AUTUMN_MAPLE_PALETTE[i % VALLEY_AUTUMN_MAPLE_PALETTE.length];
    const tumble = Math.floor(timeSec * (2.6 + (i % 3) * 0.7) + i * 1.4) % 4;
    ctx.globalAlpha = isNight ? 0.78 : isForeground ? 0.96 : 0.82;
    drawValleyTumblingMapleLeaf(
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

function drawValleySummerNightFireflies(
  ctx: CanvasRenderingContext2D,
  env: ValleyEnvState,
  timeSec: number,
  season: SeasonType
) {
  if (season === 'winter') return;

  const isNight = env.timeOfDay === 'night';
  const isSunset = env.timeOfDay === 'sunset';
  const isSummer = season === 'summer';
  const isRainy = env.weather === 'rainy';

  let presence = 0;
  let count = 0;
  if (isSummer) {
    if (isNight) {
      presence = isRainy ? 0.35 : 1.0;
      count = isRainy ? 6 : 32;
    } else if (isSunset && !isRainy) {
      presence = 0.55;
      count = 14;
    }
  } else if (isNight && !isRainy) {
    presence = 0.72;
    count = 10;
  }

  if (count <= 0 || presence <= 0.02) return;

  const windPush = env.weather === 'breezy' ? 16 : 0;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 1.87 + 0.3;
    const anchorX = 32 + ((i * 67 + (i % 3) * 29) % (VALLEY_WIDTH - 64));
    const anchorY = 148 + ((i * 41 + (i % 5) * 19) % (VALLEY_HEIGHT - 172));
    const wanderRx = 18 + (i % 4) * 7;
    const wanderRy = 10 + (i % 3) * 5;

    const getPos = (t: number) => {
      const xRaw =
        anchorX +
        Math.sin(t * (0.62 + (i % 3) * 0.17) + seed) * wanderRx +
        Math.cos(t * 0.35 + seed * 1.6) * (wanderRx * 0.45) +
        t * windPush;
      const x =
        ((xRaw % (VALLEY_WIDTH - 24)) + (VALLEY_WIDTH - 24)) % (VALLEY_WIDTH - 24) + 12;
      const y =
        anchorY +
        Math.cos(t * (0.8 + (i % 4) * 0.15) + seed * 1.3) * wanderRy +
        Math.sin(t * 1.4 + seed) * 3.5;
      return { x, y };
    };

    const cur = getPos(timeSec);
    const prev = getPos(timeSec - 0.12);

    const wave = 0.5 + 0.5 * Math.sin(timeSec * (1.85 + (i % 5) * 0.42) + i * 1.73);
    const pulse = (0.14 + 0.86 * Math.pow(wave, 1.55)) * presence;
    if (pulse < 0.08) continue;

    const isAmber = i % 4 === 0;
    const haloRgb: RGB = isAmber ? [255, 224, 110] : [214, 255, 118];
    const coreCol = isAmber ? '#FFF6C4' : '#F6FFD4';
    const fx = Math.round(cur.x);
    const fy = Math.round(cur.y);

    if (isSummer && i % 2 === 0 && pulse > 0.25) {
      drawRadialGlowSprite(
        ctx,
        fx,
        fy,
        15 + (i % 3) * 3,
        [
          { offset: 0, r: haloRgb[0], g: haloRgb[1], b: haloRgb[2], a: 0.42 },
          { offset: 0.55, r: haloRgb[0], g: haloRgb[1], b: haloRgb[2], a: 0.14 },
          { offset: 1, r: haloRgb[0], g: haloRgb[1], b: haloRgb[2], a: 0 },
        ],
        pulse,
        3
      );
    } else {
      ctx.fillStyle = rgbaStr(haloRgb, 0.25 * pulse);
      ctx.fillRect(fx - 2, fy - 2, 4, 4);
    }

    if (pulse > 0.35) {
      ctx.fillStyle = rgbaStr(haloRgb, 0.3 * pulse);
      ctx.fillRect(Math.round(prev.x), Math.round(prev.y), 2, 1);
    }

    ctx.globalAlpha = Math.min(1, 0.48 + pulse * 0.62);
    px(ctx, fx, fy, 2, 2, coreCol);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawValleyUnifiedWeatherAndTime(
  ctx: CanvasRenderingContext2D,
  env: ValleyEnvState,
  timeSec: number,
  season: SeasonType
) {
  if (env.weather === 'sunny') {
    ctx.save();
    if (env.timeOfDay === 'night') {
      // Clear starry night: serene silver moonlight halo
      drawRadialGlowSprite(
        ctx,
        356,
        86,
        165,
        [
          { offset: 0, r: 205, g: 228, b: 255, a: 0.22 },
          { offset: 0.5, r: 135, g: 178, b: 240, a: 0.08 },
          { offset: 1, r: 100, g: 145, b: 220, a: 0 },
        ],
        1,
        10
      );
    } else {
      const isSunset = env.timeOfDay === 'sunset';
      const pulse = 0.92 + 0.08 * Math.sin(timeSec * 0.9);
      const haloX = 342;
      const haloY = 92;

      // Panoramic solar bloom halo (光晕特效) & diagonal valley sunbeams
      drawRadialGlowSprite(
        ctx,
        haloX,
        haloY,
        240,
        isSunset
          ? [
              { offset: 0, r: 255, g: 206, b: 134, a: 0.28 },
              { offset: 0.45, r: 255, g: 148, b: 86, a: 0.12 },
              { offset: 1, r: 255, g: 210, b: 140, a: 0 },
            ]
          : [
              { offset: 0, r: 255, g: 246, b: 198, a: 0.26 },
              { offset: 0.45, r: 255, g: 224, b: 152, a: 0.10 },
              { offset: 1, r: 255, g: 210, b: 140, a: 0 },
            ],
        pulse,
        12
      );

      const shafts = [
        { x0: 320, x1: 110, wTop: 26, wBot: 76 },
        { x0: 344, x1: 215, wTop: 22, wBot: 66 },
        { x0: 368, x1: 325, wTop: 20, wBot: 60 },
      ];
      ctx.fillStyle = isSunset ? 'rgba(255, 192, 118, 0.07)' : 'rgba(255, 244, 186, 0.07)';
      for (let i = 0; i < shafts.length; i++) {
        const s = shafts[i];
        const drift = Math.sin(timeSec * 0.5 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(s.x0 + drift, 0);
        ctx.lineTo(s.x0 + s.wTop + drift, 0);
        ctx.lineTo(s.x1 + s.wBot + drift, VALLEY_HEIGHT);
        ctx.lineTo(s.x1 + drift, VALLEY_HEIGHT);
        ctx.closePath();
        ctx.fill();
      }

      // Warm golden sunlit pollen motes
      for (let i = 0; i < 16; i++) {
        const mx = Math.round(((i * 59 + timeSec * (7 + (i % 3) * 2)) % (VALLEY_WIDTH - 24)) + 12);
        const my = Math.round(
          ((i * 43 + Math.sin(timeSec * 1.4 + i) * 8 + timeSec * 3) % (VALLEY_HEIGHT - 40)) + 20
        );
        const ma = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * 2.8 + i));
        ctx.fillStyle = `rgba(255, 244, 180, ${ma.toFixed(2)})`;
        ctx.fillRect(mx, my, 2, 1);
      }
    }
    ctx.restore();
  } else if (env.weather === 'breezy') {
    ctx.save();
    // Sweeping translucent wind-gust ribbons across sky & hillsides
    for (let g = 0; g < 6; g++) {
      const baseProg = (timeSec * (0.28 + g * 0.05) + g * 0.23) % 1.45;
      const gx = baseProg * (VALLEY_WIDTH + 90) - 65;
      const gy = 54 + g * 52 + Math.sin(timeSec * 2.1 + g) * 6;
      ctx.fillStyle =
        env.timeOfDay === 'night' ? 'rgba(195, 224, 255, 0.16)' : 'rgba(255, 252, 240, 0.26)';
      for (let seg = 0; seg < 18; seg++) {
        const sy = Math.round(gy + Math.sin(seg * 0.4 + timeSec * 4 + g) * 3);
        ctx.fillRect(Math.round(gx + seg * 3), sy, 3, 1);
      }
    }

    for (let i = 0; i < 24; i++) {
      const pxPos = ((i * 47 + timeSec * (32 + (i % 4) * 6)) % (VALLEY_WIDTH + 30)) - 15;
      const pyPos =
        ((i * 33 + timeSec * (14 + (i % 3) * 4) + Math.sin(timeSec * 2.5 + i) * 7) %
          (VALLEY_HEIGHT + 20)) -
        10;
      const speckCol =
        season === 'autumn'
          ? i % 3 === 0
            ? '#D94E34'
            : i % 2 === 0
              ? '#F2BE42'
              : '#E8822E'
          : season === 'winter'
            ? i % 2 === 0
              ? '#EEF7FF'
              : '#CFE6FA'
            : season === 'summer'
              ? i % 2 === 0
                ? '#FFFDF2'
                : '#FFE888'
              : i % 2 === 0
                ? '#FFD9E6'
                : '#FFEFA8';
      px(ctx, Math.round(pxPos), Math.round(pyPos), 2, 1, speckCol);
    }
    ctx.restore();
  } else if (env.weather === 'rainy') {
    ctx.save();
    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(10, 18, 42, 0.24)' : 'rgba(54, 82, 118, 0.24)';
    ctx.fillRect(0, 0, VALLEY_WIDTH, VALLEY_HEIGHT);

    // Finer distant rain & crisp diagonal foreground raindrops
    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(148, 182, 232, 0.32)' : 'rgba(195, 224, 250, 0.40)';
    for (let i = 0; i < 60; i++) {
      const rx = ((i * 43 + Math.floor(timeSec * 96)) % (VALLEY_WIDTH + 24)) - 12;
      const ry = ((i * 31 + Math.floor(timeSec * 195)) % (VALLEY_HEIGHT + 24)) - 12;
      ctx.fillRect(rx, ry, 1, 3);
    }

    ctx.fillStyle =
      env.timeOfDay === 'night' ? 'rgba(170, 202, 245, 0.46)' : 'rgba(215, 238, 255, 0.60)';
    for (let i = 0; i < 95; i++) {
      const rx = ((i * 37 + Math.floor(timeSec * 130)) % (VALLEY_WIDTH + 24)) - 12;
      const ry = ((i * 29 + Math.floor(timeSec * 240)) % (VALLEY_HEIGHT + 24)) - 12;
      ctx.fillRect(rx, ry, 1, 5);
      ctx.fillRect(rx - 1, ry + 4, 1, 4);
    }

    // Road & meadow raindrop splash sparks
    for (let i = 0; i < 10; i++) {
      const phase = (timeSec * 2.5 + i * 0.47) % 1;
      if (phase < 0.42) {
        const sx = 64 + ((i * 47) % 380);
        const sy = 236 + ((i * 31) % 136);
        const r = Math.max(1, Math.round(phase * 8));
        ctx.fillStyle = `rgba(214, 238, 255, ${(0.45 * (1 - phase / 0.42)).toFixed(2)})`;
        ctx.fillRect(sx - r, sy, 1, 1);
        ctx.fillRect(sx + r, sy, 1, 1);
      }
    }
    ctx.restore();
  }

  drawValleyAutumnFallingMapleLeaves(ctx, env, timeSec, season);

  if (env.timeOfDay === 'afternoon') {
    ctx.fillStyle = getCachedLinearGradient(ctx, 'valley_tod_afternoon', 0, 0, 0, VALLEY_HEIGHT, [
      [0, 'rgba(120, 195, 255, 0.08)'],
      [1, 'rgba(255, 245, 210, 0.03)'],
    ]);
    ctx.fillRect(0, 0, VALLEY_WIDTH, VALLEY_HEIGHT);
  } else if (env.timeOfDay === 'sunset') {
    ctx.fillStyle = getCachedLinearGradient(ctx, 'valley_tod_sunset', 0, 0, 0, VALLEY_HEIGHT, [
      [0, 'rgba(255, 128, 62, 0.24)'],
      [0.55, 'rgba(220, 92, 58, 0.18)'],
      [1, 'rgba(140, 48, 52, 0.20)'],
    ]);
    ctx.fillRect(0, 0, VALLEY_WIDTH, VALLEY_HEIGHT);
  } else if (env.timeOfDay === 'night') {
    ctx.fillStyle = getCachedLinearGradient(ctx, 'valley_tod_night', 0, 0, 0, VALLEY_HEIGHT, [
      [0, 'rgba(12, 20, 56, 0.52)'],
      [1, 'rgba(8, 12, 34, 0.58)'],
    ]);
    ctx.fillRect(0, 0, VALLEY_WIDTH, VALLEY_HEIGHT);
  }

  // Summer night dynamic fireflies rendered above night tint so warm bioluminescent halos shine vividly
  drawValleySummerNightFireflies(ctx, env, timeSec, season);
}

export function renderValleyScene(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  flyoverStarted: boolean,
  flyoverTime: number,
  env: ValleyEnvState = { timeOfDay: 'morning', weather: 'sunny' }
) {
  const season = resolveWindowSeason(env.dayCount ?? 1, new Date(), env.season);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VALLEY_WIDTH, VALLEY_HEIGHT);

  // Slow, cinematic ~11.6s camera path:
  // Beat 1 (0.0s .. 4.2s): protagonist walks leisurely along the winding cobblestone road
  // Beat 2 (2.6s .. 11.4s): slow sweeping diagonal crane lift & panoramic zoom-out
  const walkRatio = flyoverStarted ? easeInOutSine(Math.min(1, flyoverTime / 4.2)) : 0;
  const pan = flyoverStarted ? easeInOutCubic((flyoverTime - 2.6) / 8.8) : 0;

  const isWalking = flyoverStarted && flyoverTime < 4.25;
  const walkFrame = isWalking ? flyoverTime * 19 : 0;
  const playerWorldY = 366 - walkRatio * 70; // walks along road spline from y=366 to overlook y=296

  // Curved sweeping crane camera trajectory:
  // Follows protagonist along the S-curve road (walkRatio 0 -> 1), then sweeps smoothly back & upward to reveal the whole panorama
  const walkCamX = getMainRoadX(playerWorldY);
  const walkCamY = 342 - walkRatio * 42;
  const walkZoom = 2.35 - walkRatio * 0.32;

  const camX = walkCamX * (1 - pan) + 256 * pan;
  const camY = walkCamY * (1 - pan) + 192 * pan;
  const camZoom = walkZoom * (1 - pan) + 1.0 * pan;

  const horizonWorldY = 166;
  const horizonScreenY = VALLEY_HEIGHT / 2 + (horizonWorldY - camY) * camZoom;

  // Parallax Sky & Rising Sun behind unified terrain
  drawSkyBackdrop(ctx, horizonScreenY, camZoom, pan, timeSec, env);
  drawClouds(ctx, horizonScreenY, timeSec, env);

  // Unified world transform: distant mountains, forests, lake/waterfall, river, village, tea terraces, continuous road & protagonist
  ctx.save();
  ctx.translate(VALLEY_WIDTH / 2, VALLEY_HEIGHT / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-camX, -camY);

  drawMountainsAndWaterfall(ctx, horizonWorldY, timeSec);
  drawUnifiedWorldContent(ctx, horizonWorldY, playerWorldY, isWalking, walkFrame, timeSec, env);

  ctx.restore();

  drawParticlesAndBirds(ctx, pan, timeSec, season);
  drawValleyUnifiedWeatherAndTime(ctx, env, timeSec, season);
}
