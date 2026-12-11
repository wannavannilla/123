import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ShelfStorageItem } from '../game/types';

interface ShelfStorageModalProps {
  items: ShelfStorageItem[];
  capacity?: number;
  onClose: () => void;
}

const cutoutImageCache = new Map<string, string>();
const cutoutInflight = new Map<string, Promise<string | undefined>>();

function canvasToPngUrl(canvas: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
        } else {
          try {
            resolve(canvas.toDataURL('image/png'));
          } catch (err) {
            reject(err);
          }
        }
      }, 'image/png');
    } else {
      resolve(canvas.toDataURL('image/png'));
    }
  });
}

export function prewarmTransparentSprite(src?: string): Promise<string | undefined> {
  if (!src || typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(src);
  }
  const cached = cutoutImageCache.get(src);
  if (cached) {
    return Promise.resolve(cached);
  }
  const existing = cutoutInflight.get(src);
  if (existing) {
    return existing;
  }

  const promise = new Promise<string | undefined>((resolve) => {
    const img = new Image();
    img.decoding = 'async';

    const processLoadedImage = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          cutoutInflight.delete(src);
          resolve(src);
          return;
        }
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d');
        if (!ctx) {
          cutoutInflight.delete(src);
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const isOuterWhite = (idx: number) => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const a = data[idx + 3];
          return a === 0 || (r >= 235 && g >= 235 && b >= 235);
        };

        // Flood-fill only from image boundaries so white/light-cyan glaze inside the cup stays intact
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const enqueue = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          if (!isOuterWhite(p * 4)) return;
          visited[p] = 1;
          queue[tail++] = p;
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          data[p * 4 + 3] = 0;
          const x = p % w;
          const y = (p - x) / w;
          if (x > 0) enqueue(x - 1, y);
          if (x + 1 < w) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y + 1 < h) enqueue(x, y + 1);
        }

        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 0) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        let targetCanvas: HTMLCanvasElement = off;
        if (maxX >= minX && maxY >= minY) {
          const pad = 2;
          const cw = maxX - minX + 1 + pad * 2;
          const ch = maxY - minY + 1 + pad * 2;
          const cropCanvas = document.createElement('canvas');
          cropCanvas.width = cw;
          cropCanvas.height = ch;
          const cropCtx = cropCanvas.getContext('2d');
          if (cropCtx) {
            cropCtx.drawImage(
              off,
              minX,
              minY,
              maxX - minX + 1,
              maxY - minY + 1,
              pad,
              pad,
              maxX - minX + 1,
              maxY - minY + 1
            );
            targetCanvas = cropCanvas;
          }
        }

        const resultUrl = await canvasToPngUrl(targetCanvas);
        cutoutImageCache.set(src, resultUrl);
        cutoutInflight.delete(src);
        resolve(resultUrl);
      } catch {
        cutoutInflight.delete(src);
        resolve(src);
      }
    };

    img.onload = () => {
      void processLoadedImage();
    };
    img.onerror = () => {
      cutoutInflight.delete(src);
      resolve(src);
    };
    img.src = src;
  });

  cutoutInflight.set(src, promise);
  return promise;
}

function useTransparentSpriteSrc(src?: string): string | undefined {
  const [resolved, setResolved] = useState<string | undefined>(() =>
    src ? cutoutImageCache.get(src) ?? src : undefined
  );

  useEffect(() => {
    if (!src) {
      setResolved(undefined);
      return;
    }
    const cached = cutoutImageCache.get(src);
    if (cached) {
      setResolved(cached);
      return;
    }

    let cancelled = false;
    void prewarmTransparentSprite(src).then((resultUrl) => {
      if (!cancelled && resultUrl) {
        setResolved(resultUrl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  return resolved;
}

export function upsertShelfItem(
  items: ShelfStorageItem[],
  nextItem: Omit<ShelfStorageItem, 'quantity'> & { quantity?: number }
): ShelfStorageItem[] {
  const addQty = nextItem.quantity ?? 1;
  const existingIdx = items.findIndex((item) => item.id === nextItem.id);
  if (existingIdx >= 0) {
    return items.map((item, idx) =>
      idx === existingIdx ? { ...item, quantity: item.quantity + addQty } : item
    );
  }
  return [...items, { ...nextItem, quantity: addQty }];
}

// High-pixel virtual resolution for authentic crisp pixel-art refinement
const SHELF_W = 440;
const SHELF_H = 300;

interface SlotAnchor {
  cx: number;
  shelfY: number;
  w: number;
  h: number;
}

// 26 display anchors mapped directly onto the 4 wooden shelf planks matching the reference layout
const SHELF_SLOT_ANCHORS: readonly SlotAnchor[] = [
  // Tier 1 (shelfY = 92): center-left bay (2), center-right bay (1), right moon-arch bay (1)
  { cx: 172, shelfY: 92, w: 40, h: 40 },
  { cx: 222, shelfY: 92, w: 40, h: 40 },
  { cx: 272, shelfY: 92, w: 38, h: 40 },
  { cx: 322, shelfY: 92, w: 38, h: 38 },
  // Tier 2 (shelfY = 143): left wing (4) + right wing (4)
  { cx: 92, shelfY: 143, w: 34, h: 38 },
  { cx: 128, shelfY: 143, w: 34, h: 38 },
  { cx: 164, shelfY: 143, w: 34, h: 38 },
  { cx: 198, shelfY: 143, w: 32, h: 38 },
  { cx: 242, shelfY: 143, w: 32, h: 38 },
  { cx: 276, shelfY: 143, w: 34, h: 38 },
  { cx: 312, shelfY: 143, w: 34, h: 38 },
  { cx: 348, shelfY: 143, w: 34, h: 38 },
  // Tier 3 (shelfY = 194): outer-left (1), mid-left (2), mid-right (3), outer-right (1)
  { cx: 88, shelfY: 194, w: 36, h: 38 },
  { cx: 146, shelfY: 194, w: 38, h: 38 },
  { cx: 192, shelfY: 194, w: 38, h: 38 },
  { cx: 242, shelfY: 194, w: 32, h: 38 },
  { cx: 274, shelfY: 194, w: 32, h: 38 },
  { cx: 306, shelfY: 194, w: 32, h: 38 },
  { cx: 352, shelfY: 194, w: 36, h: 38 },
  // Tier 4 (shelfY = 244): left bay (2), center bay (2), right bay (3)
  { cx: 100, shelfY: 244, w: 40, h: 36 },
  { cx: 142, shelfY: 244, w: 38, h: 36 },
  { cx: 194, shelfY: 244, w: 36, h: 36 },
  { cx: 238, shelfY: 244, w: 36, h: 36 },
  { cx: 290, shelfY: 244, w: 34, h: 36 },
  { cx: 324, shelfY: 244, w: 34, h: 36 },
  { cx: 356, shelfY: 244, w: 34, h: 36 },
];

const C_OUTLINE = '#260E07';
const C_DARK = '#4C1B0E';
const C_MID = '#7B321D';
const C_LIGHT = '#A64D2D';
const C_HIGHLIGHT = '#CA7346';

function px(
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

function drawPixelTextCollection(ctx: CanvasRenderingContext2D, cx: number, y: number) {
  // Crisp 5x7 pixel bitmap font for "COLLECTION" inside the carved signboard
  const glyphs: Record<string, string[]> = {
    C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  };
  const word = 'COLLECTION';
  const charW = 5;
  const gap = 3;
  const totalW = word.length * charW + (word.length - 1) * gap;
  let startX = Math.round(cx - totalW / 2);

  for (const ch of word) {
    const rows = glyphs[ch];
    if (rows) {
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          if (rows[r][c] === '1') {
            px(ctx, startX + c, y + r + 1, 1, 1, 'rgba(92, 34, 14, 0.22)');
            px(ctx, startX + c, y + r, 1, 1, '#58200F');
          }
        }
      }
    }
    startX += charW + gap;
  }
}

function drawFretworkBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  alignRight: boolean
) {
  // 12x11 high-pixel carved Chinese Que-Ti (雀替) cloud-scroll bracket
  const rows = [
    '111111111111',
    '133333333321',
    '132211222121',
    '132100121010',
    '132211221100',
    '133222110000',
    '132211000000',
    '122100000000',
    '121000000000',
    '110000000000',
  ];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const code = rows[r][c];
      if (code === '0') continue;
      const drawX = alignRight ? x - c : x + c;
      const color =
        code === '1' ? C_OUTLINE : code === '3' ? C_LIGHT : C_MID;
      px(ctx, drawX, y + r, 1, 1, color);
    }
  }
}

function archDist(dx: number, dy: number, rx: number, ry: number): number {
  return Math.pow(Math.pow(Math.abs(dx / rx), 2.35) + Math.pow(Math.abs(dy / ry), 2.35), 1 / 2.35);
}

function archInnerTopY(x: number, cx: number, cy: number, rx: number, ry: number): number {
  const ratio = Math.min(0.935, Math.abs(x - cx) / rx);
  const innerLimit = Math.pow(0.94, 2.35);
  const rem = Math.max(0, innerLimit - Math.pow(ratio, 2.35));
  return Math.round(cy - ry * Math.pow(rem, 1 / 2.35));
}

function drawSpandrelScrollwork(
  ctx: CanvasRenderingContext2D,
  isRight: boolean,
  cx: number,
  cy: number,
  rx: number,
  ry: number
) {
  // Handcrafted crisp symmetrical openwork carved trefoil/cloud lattice inside top spandrels
  const xMin = isRight ? cx + 12 : 48;
  const xMax = isRight ? 392 : cx - 12;

  for (let y = 46; y < 144; y++) {
    for (let x = xMin; x < xMax; x++) {
      const d = archDist(x - cx, y - cy, rx, ry);
      if (d <= 0.995) continue;

      // Shadowed hollow depth behind fretwork
      px(ctx, x, y, 1, 1, '#1D0904');

      // Mirror coordinates relative to outer top corner (0..135, 0..98)
      const lx = isRight ? 391 - x : x - 48;
      const ly = y - 46;

      // Outer border strip + interlocking cloud rings & diagonals
      const nearFrame = lx < 3 || ly < 3;
      const r1 = Math.hypot(lx - 18, ly - 18);
      const r2 = Math.hypot(lx - 42, ly - 16);
      const r3 = Math.hypot(lx - 16, ly - 44);
      const r4 = Math.hypot(lx - 34, ly - 36);
      const r5 = Math.hypot(lx - 64, ly - 12);
      const r6 = Math.hypot(lx - 12, ly - 70);

      const onRing =
        Math.abs(r1 - 11) < 2.2 ||
        Math.abs(r2 - 9) < 2.1 ||
        Math.abs(r3 - 9) < 2.1 ||
        Math.abs(r4 - 8) < 2.0 ||
        Math.abs(r5 - 7) < 1.9 ||
        Math.abs(r6 - 7) < 1.9;
      const onStem =
        Math.abs(lx - ly) < 2.1 ||
        (ly < 24 && Math.abs(lx - 29) < 1.8) ||
        (lx < 24 && Math.abs(ly - 29) < 1.8);

      if (nearFrame || onRing || onStem) {
        const isTopRim = (lx + ly) % 5 === 0 || ly < 2;
        px(ctx, x, y, 1, 1, isTopRim ? C_LIGHT : C_MID);
      }
    }
  }
}

function drawDetailedLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleIdx: number,
  bright = false
) {
  // Crisp 7x5 pixel leaf shapes angled naturally along vines
  const shapes: string[][] = [
    ['011100', '133210', '122221', '011110'],
    ['001110', '012331', '122221', '011110'],
    ['0110', '1321', '1221', '1221', '0110'],
    ['0110', '1231', '1221', '1221', '0110'],
  ];
  const pat = shapes[angleIdx % shapes.length];
  for (let r = 0; r < pat.length; r++) {
    for (let c = 0; c < pat[r].length; c++) {
      const ch = pat[r][c];
      if (ch === '0') continue;
      const color =
        ch === '1'
          ? '#172C11'
          : ch === '3'
          ? bright
            ? '#97DF55'
            : '#7BC543'
          : bright
          ? '#5AA336'
          : '#3F7E28';
      px(ctx, x + c, y + r, 1, 1, color);
    }
  }
}

function drawWhiteBlossom(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  // Delicate 7x7 5-petal pixel blossom with warm golden stamen
  const pat = [
    '0011100',
    '0122210',
    '1223221',
    '1234321',
    '1223221',
    '0122210',
    '0011100',
  ];
  for (let r = 0; r < pat.length; r++) {
    for (let c = 0; c < pat[r].length; c++) {
      const ch = pat[r][c];
      if (ch === '0') continue;
      const color =
        ch === '1'
          ? '#243A19'
          : ch === '2'
          ? '#EBE2C3'
          : ch === '3'
          ? '#FFFDF3'
          : '#F2C143';
      px(ctx, cx - 3 + c, cy - 3 + r, 1, 1, color);
    }
  }
}

function drawClassicalBoguCabinet(ctx: CanvasRenderingContext2D) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SHELF_W, SHELF_H);

  // 1. Soft floor & rear contact shadow
  px(ctx, 30, 286, 380, 9, 'rgba(12, 4, 1, 0.36)');
  px(ctx, 42, 289, 356, 7, 'rgba(10, 3, 1, 0.28)');

  // 2. Cabinet recessed wood interior backing (subtle vertical panel planks)
  px(ctx, 46, 44, 348, 206, '#39150C');
  px(ctx, 48, 46, 344, 202, '#471B10');
  for (let bx = 76; bx < 380; bx += 32) {
    px(ctx, bx, 46, 1, 202, 'rgba(24, 8, 3, 0.34)');
  }

  // 3. Upper-left & upper-right openwork lattice spandrels
  const archCx = 220;
  const archCy = 146;
  const archRx = 171;
  const archRy = 102;
  drawSpandrelScrollwork(ctx, false, archCx, archCy, archRx, archRy);
  drawSpandrelScrollwork(ctx, true, archCx, archCy, archRx, archRy);

  // 4. Four horizontal rosewood shelf planks (7px tall) + ambient drop shadow underneath
  const drawShelf = (x1: number, x2: number, y: number) => {
    const w = x2 - x1;
    // Ambient shadow under shelf
    px(ctx, x1, y + 7, w, 4, 'rgba(18, 6, 2, 0.38)');
    px(ctx, x1, y + 7, w, 2, 'rgba(14, 4, 1, 0.45)');
    // Top sunlit bevel + wood plank thickness
    px(ctx, x1, y, w, 7, C_OUTLINE);
    px(ctx, x1, y + 1, w, 1, C_HIGHLIGHT);
    px(ctx, x1, y + 2, w, 2, C_LIGHT);
    px(ctx, x1, y + 4, w, 2, C_MID);
  };

  drawShelf(62, 378, 92);
  drawShelf(48, 392, 143);
  drawShelf(48, 392, 194);
  drawShelf(44, 396, 244);

  // 5. Vertical shelf dividers
  const drawDivider = (x: number, y1: number, y2: number) => {
    px(ctx, x - 3, y1, 7, y2 - y1, C_OUTLINE);
    px(ctx, x - 2, y1, 5, y2 - y1, C_MID);
    px(ctx, x - 2, y1, 1, y2 - y1, C_HIGHLIGHT);
    px(ctx, x - 1, y1, 1, y2 - y1, C_LIGHT);
    px(ctx, x + 2, y1, 1, y2 - y1, C_DARK);
  };

  // Tier 1 dividers clipped cleanly to the inner curve of the Moon Arch
  const d144Top = Math.max(46, archInnerTopY(144, archCx, archCy, archRx, archRy) - 2);
  const d248Top = Math.max(46, archInnerTopY(248, archCx, archCy, archRx, archRy) - 2);
  const d296Top = Math.max(46, archInnerTopY(296, archCx, archCy, archRx, archRy) - 2);
  drawDivider(144, d144Top, 92);
  drawDivider(248, d248Top, 92);
  drawDivider(296, d296Top, 92);
  // Tier 2 center divider
  drawDivider(220, 99, 143);
  // Tier 3 dividers
  drawDivider(114, 150, 194);
  drawDivider(220, 150, 194);
  drawDivider(326, 150, 194);
  // Tier 4 dividers
  drawDivider(166, 201, 244);
  drawDivider(266, 201, 244);

  // Carved fretwork brackets on every shelf/post junction
  const brackets: Array<[number, number, boolean]> = [
    // Tier 1 top junctions
    [148, Math.max(46, archInnerTopY(148, archCx, archCy, archRx, archRy) + 1), false],
    [244, Math.max(46, archInnerTopY(244, archCx, archCy, archRx, archRy) + 1), true],
    [252, Math.max(46, archInnerTopY(252, archCx, archCy, archRx, archRy) + 1), false],
    [292, Math.max(46, archInnerTopY(292, archCx, archCy, archRx, archRy) + 1), true],
    [300, Math.max(46, archInnerTopY(300, archCx, archCy, archRx, archRy) + 1), false],
    // Tier 2 top junctions
    [216, 99, true],
    [224, 99, false],
    // Tier 3 top junctions
    [110, 150, true],
    [118, 150, false],
    [216, 150, true],
    [224, 150, false],
    [322, 150, true],
    [330, 150, false],
    // Tier 4 top junctions
    [162, 201, true],
    [170, 201, false],
    [262, 201, true],
    [270, 201, false],
  ];
  for (const [bx, by, alignRight] of brackets) {
    drawFretworkBracket(ctx, bx, by, alignRight);
  }

  // Hanging carved cloud-drop finial under Tier 1's x=248 divider
  px(ctx, 244, 99, 9, 11, C_OUTLINE);
  px(ctx, 245, 99, 7, 9, C_MID);
  px(ctx, 246, 99, 2, 8, C_LIGHT);
  px(ctx, 247, 108, 3, 4, C_OUTLINE);
  px(ctx, 248, 108, 1, 3, C_LIGHT);

  // 6. Great Circular Moon Arch Ring (smooth high-res pixel ring framing all 4 tiers)
  for (let y = 42; y <= 248; y++) {
    for (let x = 44; x <= 396; x++) {
      const d = archDist(x - archCx, y - archCy, archRx, archRy);
      if (d >= 0.935 && d <= 1.005) {
        if (d < 0.946 || d > 0.994) {
          px(ctx, x, y, 1, 1, C_OUTLINE);
        } else if (d < 0.96) {
          px(ctx, x, y, 1, 1, C_HIGHLIGHT);
        } else if (d < 0.976) {
          px(ctx, x, y, 1, 1, C_LIGHT);
        } else if (d < 0.986) {
          px(ctx, x, y, 1, 1, C_MID);
        } else {
          px(ctx, x, y, 1, 1, C_DARK);
        }
      }
    }
  }

  // 7. Outer rectangular carved pillars (left & right)
  const drawOuterPillar = (pxStart: number) => {
    px(ctx, pxStart, 44, 14, 208, C_OUTLINE);
    px(ctx, pxStart + 1, 45, 12, 206, C_MID);
    px(ctx, pxStart + 2, 45, 3, 206, C_LIGHT);
    px(ctx, pxStart + 3, 45, 1, 206, C_HIGHLIGHT);
    px(ctx, pxStart + 10, 45, 3, 206, C_DARK);
  };
  drawOuterPillar(34);
  drawOuterPillar(392);

  // 8. Top header cornice beam + sweeping upturned eaves
  px(ctx, 26, 33, 388, 13, C_OUTLINE);
  px(ctx, 27, 34, 386, 11, C_MID);
  px(ctx, 27, 34, 386, 2, C_HIGHLIGHT);
  px(ctx, 27, 36, 386, 2, C_LIGHT);
  px(ctx, 27, 42, 386, 3, C_DARK);

  const drawSweepingEave = (isRight: boolean) => {
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const lift = Math.round(t * t * 18);
      const thick = Math.max(4, Math.round(12 - t * 8));
      const ex = isRight ? 406 + i : 33 - i;
      const ey = 33 - lift;
      px(ctx, ex, ey, 2, thick, C_OUTLINE);
      px(ctx, ex, ey + 1, 1, Math.max(2, thick - 2), C_MID);
      px(ctx, ex, ey + 1, 1, 2, C_HIGHLIGHT);
    }
  };
  drawSweepingEave(false);
  drawSweepingEave(true);

  // 9. Top carved wooden signboard with warm parchment plate & "COLLECTION"
  px(ctx, 146, 5, 148, 30, C_OUTLINE);
  px(ctx, 147, 6, 146, 28, C_MID);
  px(ctx, 148, 7, 144, 2, C_HIGHLIGHT);
  px(ctx, 148, 31, 144, 2, C_DARK);
  px(ctx, 152, 10, 136, 20, C_OUTLINE);
  px(ctx, 153, 11, 134, 18, '#F4CB7D');
  px(ctx, 155, 13, 130, 14, '#FBE2A4');

  // Symmetrical corner scroll flourishes inside parchment corners
  const drawPlaqueScroll = (sx: number, sy: number, flipX: boolean, flipY: boolean) => {
    const dots = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [0, 1],
      [2, 1],
      [0, 2],
      [1, 2],
      [4, 1],
      [1, 4],
    ];
    for (const [dx, dy] of dots) {
      px(ctx, flipX ? sx - dx : sx + dx, flipY ? sy - dy : sy + dy, 1, 1, '#9A5130');
    }
  };
  drawPlaqueScroll(155, 12, false, false);
  drawPlaqueScroll(284, 12, true, false);
  drawPlaqueScroll(155, 27, false, true);
  drawPlaqueScroll(284, 27, true, true);
  drawPixelTextCollection(ctx, 220, 16);

  // 10. Lower-left and lower-right riveted brass corner brackets
  const drawBrassPlate = (bx: number, by: number, mirror: boolean) => {
    px(ctx, bx, by, 22, 22, C_OUTLINE);
    px(ctx, bx + 1, by + 1, 20, 20, '#BA7227');
    px(ctx, bx + 2, by + 2, 18, 18, '#E3A442');
    px(ctx, bx + 2, by + 2, 18, 2, '#F7CD6E');
    // Cut out inner L-notch
    if (!mirror) {
      px(ctx, bx + 9, by, 14, 12, '#471B10');
      px(ctx, bx + 8, by + 11, 14, 2, C_OUTLINE);
      px(ctx, bx + 8, by, 2, 12, C_OUTLINE);
      // Rivets
      px(ctx, bx + 3, by + 4, 2, 2, '#562111');
      px(ctx, bx + 3, by + 16, 2, 2, '#562111');
      px(ctx, bx + 16, by + 16, 2, 2, '#562111');
    } else {
      px(ctx, bx - 1, by, 14, 12, '#471B10');
      px(ctx, bx, by + 11, 14, 2, C_OUTLINE);
      px(ctx, bx + 12, by, 2, 12, C_OUTLINE);
      // Rivets
      px(ctx, bx + 17, by + 4, 2, 2, '#562111');
      px(ctx, bx + 17, by + 16, 2, 2, '#562111');
      px(ctx, bx + 4, by + 16, 2, 2, '#562111');
    }
  };
  drawBrassPlate(34, 230, false);
  drawBrassPlate(384, 230, true);

  // 11. Lower carved plinth apron & 4 curled key-fret legs (y: 252..293)
  px(ctx, 26, 251, 388, 27, C_OUTLINE);
  px(ctx, 27, 252, 386, 25, C_MID);
  px(ctx, 27, 252, 386, 3, C_HIGHLIGHT);
  px(ctx, 27, 255, 386, 2, C_LIGHT);
  px(ctx, 27, 273, 386, 4, C_DARK);

  // Three recessed fretwork panels along the plinth
  const panels: Array<[number, number]> = [
    [48, 138],
    [152, 288],
    [302, 392],
  ];
  for (const [p1, p2] of panels) {
    const pw = p2 - p1;
    px(ctx, p1, 258, pw, 14, C_OUTLINE);
    px(ctx, p1 + 1, 259, pw - 2, 12, '#3C140A');
    // Carved horizontal scroll rails & inner spirals
    px(ctx, p1 + 4, 263, pw - 8, 4, C_MID);
    px(ctx, p1 + 4, 263, pw - 8, 1, C_LIGHT);
    px(ctx, p1 + 10, 261, 8, 8, C_LIGHT);
    px(ctx, p1 + 12, 263, 4, 4, '#3C140A');
    px(ctx, p2 - 18, 261, 8, 8, C_LIGHT);
    px(ctx, p2 - 16, 263, 4, 4, '#3C140A');
    // Center floral cloud medallion inside each panel
    const pm = Math.round((p1 + p2) / 2);
    px(ctx, pm - 7, 261, 14, 8, C_OUTLINE);
    px(ctx, pm - 6, 262, 12, 6, C_LIGHT);
    px(ctx, pm - 2, 263, 4, 4, C_HIGHLIGHT);
  }

  // Four curled key-fret legs underneath the plinth
  const drawKeyFretFoot = (fx: number, flip: boolean) => {
    px(ctx, fx, 278, 24, 14, C_OUTLINE);
    px(ctx, fx + 1, 278, 22, 12, C_MID);
    px(ctx, fx + 2, 278, 20, 2, C_LIGHT);
    // Inward key-fret spiral cutout
    const notchX = flip ? fx + 6 : fx + 8;
    px(ctx, notchX, 283, 10, 5, C_OUTLINE);
    px(ctx, notchX + 2, 285, 6, 7, '#2A0F08');
  };
  drawKeyFretFoot(34, false);
  drawKeyFretFoot(132, true);
  drawKeyFretFoot(284, false);
  drawKeyFretFoot(382, true);

  // 12. Lush pixel-art climbing green vines & tiny 5-petal white blossoms
  // Left vine cascading from left eave down left pillar
  const drawVineSegment = (pts: Array<[number, number]>) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let s = 0; s <= steps; s++) {
        const x = Math.round(x0 + ((x1 - x0) * s) / Math.max(1, steps));
        const y = Math.round(y0 + ((y1 - y0) * s) / Math.max(1, steps));
        px(ctx, x - 1, y - 1, 3, 3, '#192F12');
        px(ctx, x, y, 2, 2, '#3D7828');
      }
    }
  };

  drawVineSegment([
    [16, 28],
    [36, 36],
    [68, 39],
  ]);
  drawVineSegment([
    [32, 34],
    [29, 76],
    [33, 118],
    [30, 162],
    [34, 212],
  ]);
  const leftLeaves: Array<[number, number, number, boolean]> = [
    [18, 27, 0, true],
    [26, 33, 1, false],
    [41, 32, 0, true],
    [54, 38, 1, false],
    [66, 36, 0, true],
    [25, 48, 2, false],
    [34, 58, 3, true],
    [24, 72, 2, true],
    [33, 86, 3, false],
    [25, 102, 2, true],
    [34, 118, 3, false],
    [25, 134, 2, true],
    [32, 150, 3, false],
    [27, 166, 2, true],
    [34, 182, 3, false],
    [29, 198, 2, true],
  ];
  for (const [lx, ly, ang, br] of leftLeaves) {
    drawDetailedLeaf(ctx, lx, ly, ang, br);
  }
  drawWhiteBlossom(ctx, 51, 36);
  drawWhiteBlossom(ctx, 29, 109);
  drawWhiteBlossom(ctx, 32, 174);

  // Right vine draping over top-right eave & curving down the right pillar and moon arch
  drawVineSegment([
    [302, 36],
    [346, 33],
    [392, 40],
    [420, 29],
  ]);
  drawVineSegment([
    [388, 40],
    [400, 74],
    [406, 116],
    [396, 158],
    [386, 182],
  ]);
  const rightLeaves: Array<[number, number, number, boolean]> = [
    [306, 33, 0, true],
    [322, 30, 1, false],
    [338, 34, 0, true],
    [354, 28, 1, true],
    [372, 34, 0, false],
    [396, 35, 1, true],
    [412, 28, 0, true],
    [386, 52, 2, false],
    [402, 62, 3, true],
    [392, 76, 2, true],
    [405, 90, 3, false],
    [397, 106, 2, true],
    [407, 122, 3, false],
    [394, 138, 2, true],
    [401, 154, 3, false],
    [386, 168, 2, true],
  ];
  for (const [lx, ly, ang, br] of rightLeaves) {
    drawDetailedLeaf(ctx, lx, ly, ang, br);
  }
  drawWhiteBlossom(ctx, 362, 32);
  drawWhiteBlossom(ctx, 403, 98);

  // Lower-right trailing vine creeping along the bottom rail & brass corner bracket
  drawVineSegment([
    [252, 245],
    [294, 246],
    [344, 242],
    [384, 224],
    [396, 198],
  ]);
  const bottomLeaves: Array<[number, number, number, boolean]> = [
    [256, 243, 0, true],
    [274, 241, 1, false],
    [292, 245, 0, true],
    [310, 240, 1, true],
    [328, 243, 0, false],
    [346, 238, 1, true],
    [364, 233, 0, false],
    [378, 222, 2, true],
    [390, 210, 3, false],
    [394, 196, 2, true],
  ];
  for (const [lx, ly, ang, br] of bottomLeaves) {
    drawDetailedLeaf(ctx, lx, ly, ang, br);
  }
  drawWhiteBlossom(ctx, 356, 239);
}

export const ShelfStorageModal: React.FC<ShelfStorageModalProps> = ({
  items,
  capacity = SHELF_SLOT_ANCHORS.length,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    items.length > 0 ? items[0].id : null
  );
  const [previewItem, setPreviewItem] = useState<ShelfStorageItem | null>(null);

  const selectedIdx = Math.max(0, items.findIndex((i) => i.id === selectedId));
  const selectedItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;
  const activeSpriteSrc = useTransparentSpriteSrc(
    previewItem?.imageUrl ?? selectedItem?.imageUrl
  );

  useEffect(() => {
    if (!selectedId && items.length > 0) {
      setSelectedId(items[0].id);
    }
  }, [items, selectedId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'escape' && previewItem) {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playPorcelainClink('place', selectedIdx);
        setPreviewItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [previewItem, selectedIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawClassicalBoguCabinet(ctx);
  }, []);

  const visibleSlots = SHELF_SLOT_ANCHORS.slice(0, capacity);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="古典博古展示架储藏格"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/42 backdrop-blur-[3px] p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[700px] select-none"
        style={{ aspectRatio: `${SHELF_W} / ${SHELF_H}` }}
      >
        <canvas
          ref={canvasRef}
          width={SHELF_W}
          height={SHELF_H}
          className="pixel-canvas w-full h-full block drop-shadow-[0_14px_26px_rgba(12,5,2,0.72)]"
        />

        {/* Top-right pixel-styled wood & brass exit button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="退出展示架"
          className="absolute top-[1.5%] right-[1.5%] z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] active:translate-y-[1px] border-2 border-[#260e07] shadow-[inset_0_1px_0_rgba(255,222,164,0.48),0_3px_0_rgba(20,7,2,0.7)] flex items-center justify-center text-[#fff2d2] cursor-pointer transition-colors"
        >
          <X className="w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[2.7]" />
        </button>

        {/* Interactive storage slots aligned directly onto the 4 Bogu shelf planks */}
        {visibleSlots.map((slot, idx) => {
          const item = items[idx] ?? null;
          const isSelected = Boolean(item && selectedId === item.id);
          const leftPct = ((slot.cx - slot.w / 2) / SHELF_W) * 100;
          const topPct = ((slot.shelfY - slot.h) / SHELF_H) * 100;
          const widthPct = (slot.w / SHELF_W) * 100;
          const heightPct = (slot.h / SHELF_H) * 100;

          return (
            <button
              key={item ? item.id : `bogu-slot-${idx}`}
              type="button"
              title={item?.imageUrl ? `${item.name}（点击查看大图）` : item?.name}
              onClick={() => {
                if (!item) {
                  soundEngine.playShelfWoodTap();
                  return;
                }
                if (isSelected && item.imageUrl) {
                  soundEngine.playPorcelainClink('inspect', idx);
                  setPreviewItem(item);
                } else {
                  soundEngine.playPorcelainClink('select', idx);
                  setSelectedId(item.id);
                }
              }}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${widthPct}%`,
                height: `${heightPct}%`,
              }}
              className={`group absolute z-10 flex items-end justify-center pb-[2.5%] rounded-t-sm transition-all ${
                item
                  ? isSelected
                    ? 'bg-[#ffd88a]/16 ring-1 ring-[#f2c166]/80 shadow-[inset_0_-3px_8px_rgba(255,210,120,0.28)] cursor-pointer'
                    : 'hover:bg-[#ffe1a6]/12 cursor-pointer'
                  : 'hover:bg-[#ffd692]/8 cursor-default'
              }`}
            >
              {item ? (
                <div className="relative flex items-center justify-center">
                  {item.imageUrl ? (
                    <ShelfSlotImage
                      src={item.imageUrl}
                      alt={item.name}
                    />
                  ) : (
                    <span className="text-lg sm:text-2xl md:text-[26px] leading-none drop-shadow-[0_2px_1px_rgba(20,7,2,0.85)] transition-transform group-hover:-translate-y-0.5">
                      {item.icon}
                    </span>
                  )}
                  {item.quantity > 1 && (
                    <span className="absolute -bottom-1 -right-2 px-1 rounded-xs text-[10px] font-bold bg-[#fff3d6] text-[#4d200a] border border-[#5c2b12] leading-tight">
                      {item.quantity}
                    </span>
                  )}
                </div>
              ) : null}
            </button>
          );
        })}

        {selectedItem && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 max-w-[92%] rounded-sm border-2 border-[#4d2410] bg-[#fff3d6]/95 px-3 py-1.5 text-[11px] sm:text-xs text-[#4a220d] shadow-lg flex items-center gap-2">
            {selectedItem.imageUrl ? (
              <img
                src={activeSpriteSrc ?? selectedItem.imageUrl}
                alt=""
                aria-hidden="true"
                className="pixel-canvas w-5 h-5 object-contain shrink-0"
              />
            ) : (
              <span>{selectedItem.icon}</span>
            )}
            <span className="font-bold whitespace-nowrap">{selectedItem.name}</span>
            <span className="text-[#7d4923] whitespace-nowrap">×{selectedItem.quantity}</span>
            <span className="hidden sm:inline text-[#6a4124] truncate">
              — {selectedItem.description}
            </span>
            {selectedItem.imageUrl && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPorcelainClink('inspect', selectedIdx);
                  setPreviewItem(selectedItem);
                }}
                className="stardew-btn ml-1 px-2 py-0.5 rounded-sm text-[11px] font-bold text-[#4d260e] cursor-pointer whitespace-nowrap inline-flex items-center gap-1 shrink-0"
              >
                <Maximize2 className="w-3 h-3" />
                查看大图
              </button>
            )}
          </div>
        )}
      </div>

      {/* Large Souvenir Inspection Modal */}
      {previewItem && previewItem.imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewItem.name} 纪念品大图`}
          onClick={(e) => {
            e.stopPropagation();
            soundEngine.playPorcelainClink('place', selectedIdx);
            setPreviewItem(null);
          }}
          className="absolute inset-0 z-50 flex items-center justify-center bg-[#120703]/72 backdrop-blur-[3px] p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="stardew-panel relative w-full max-w-[380px] rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <h4 className="text-base sm:text-lg font-bold text-[#6e2e11] truncate">
                  {previewItem.name}
                </h4>
                <span className="text-xs font-semibold text-[#8c5429] whitespace-nowrap">
                  · {previewItem.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPorcelainClink('place', selectedIdx);
                  setPreviewItem(null);
                }}
                aria-label="关闭大图"
                className="w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4 stroke-[2.6]" />
              </button>
            </div>

            <div className="mt-3 rounded-sm border-2 border-[#7b3a1c] bg-gradient-to-b from-[#4a2212] to-[#32150a] p-6 flex flex-col items-center justify-center shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)]">
              <div className="w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center rounded-sm bg-[radial-gradient(circle,rgba(255,232,184,0.22)_0%,rgba(255,232,184,0)_72%)]">
                <img
                  src={activeSpriteSrc ?? previewItem.imageUrl}
                  alt={previewItem.name}
                  className="pixel-canvas w-36 h-36 sm:w-44 sm:h-44 object-contain drop-shadow-[0_6px_8px_rgba(12,4,1,0.75)]"
                />
              </div>
            </div>

            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#522e16]">
              {previewItem.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const ShelfSlotImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const spriteSrc = useTransparentSpriteSrc(src);
  return (
    <img
      src={spriteSrc ?? src}
      alt={alt}
      className="pixel-canvas w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10 object-contain drop-shadow-[0_2px_1px_rgba(20,7,2,0.85)] transition-transform group-hover:-translate-y-0.5"
    />
  );
};
