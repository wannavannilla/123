import {
  CABIN_DOOR,
  getGameClockInfo,
  MAP_COLS,
  MAP_ROWS,
  TEA_CABIN_CLOCK,
  TEA_CABIN_FIREPLACE,
  TEA_CABIN_SCREEN,
  TEA_CABIN_STAIRS,
  TEA_CABIN_TEA_SET,
  TEA_CABIN_WINDOW,
  TILE_SIZE,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './cabinData';
import { CabinState, NpcState, Particle, PlayerState } from './types';

export function px(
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

export function drawOutlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#422211'
) {
  px(ctx, x, y, w, h, outline);
  if (w > 2 && h > 2) {
    px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  }
}

function drawFloorAndWalls(ctx: CanvasRenderingContext2D) {
  // Base warm honey-oak wood plank floor across playable room
  const plankColors = ['#E5A869', '#DC9B5A', '#E9B276', '#D49050'];
  for (let row = 2; row < MAP_ROWS - 1; row++) {
    for (let col = 1; col < MAP_COLS - 1; col++) {
      const tx = col * TILE_SIZE;
      const ty = row * TILE_SIZE;
      for (let p = 0; p < 4; p++) {
        const pyPos = ty + p * 4;
        const cIdx = (row * 3 + col * 5 + p) % plankColors.length;
        px(ctx, tx, pyPos, TILE_SIZE, 4, plankColors[cIdx]);
        px(ctx, tx, pyPos + 3, TILE_SIZE, 1, '#B36E38');
        const jointX = tx + ((col * 7 + p * 5 + row * 3) % 12) + 2;
        px(ctx, jointX, pyPos, 1, 3, '#A6612C');
        if ((col + p) % 2 === 0) {
          px(ctx, jointX - 2, pyPos + 1, 1, 1, '#985525');
        }
      }
    }
  }

  // Floor contact shadow along north wall
  px(ctx, 16, 36, (MAP_COLS - 2) * 16, 3, 'rgba(66, 34, 17, 0.22)');

  // North Wall (rows 0..2.25 -> y: 0..36)
  for (let col = 1; col < MAP_COLS - 1; col++) {
    const wx = col * TILE_SIZE;
    px(ctx, wx, 4, 16, 20, col % 2 === 0 ? '#CE8648' : '#C67E41');
    for (let sx = 0; sx < 16; sx += 4) {
      px(ctx, wx + sx, 4, 1, 20, '#A5612D');
    }
  }
  // Top ceiling log beam
  px(ctx, 0, 0, VIRTUAL_WIDTH, 5, '#592F17');
  px(ctx, 12, 1, VIRTUAL_WIDTH - 24, 2, '#8A4E25');
  px(ctx, 0, 4, VIRTUAL_WIDTH, 1, '#3B1D0D');

  // Wainscoting lower wall panel (y: 24..36)
  px(ctx, 16, 24, VIRTUAL_WIDTH - 32, 2, '#7D421E');
  px(ctx, 16, 25, VIRTUAL_WIDTH - 32, 1, '#E8C594');
  px(ctx, 16, 26, VIRTUAL_WIDTH - 32, 9, '#B7723B');
  for (let wx = 16; wx < VIRTUAL_WIDTH - 16; wx += 8) {
    px(ctx, wx, 26, 1, 9, '#915225');
    px(ctx, wx + 2, 27, 5, 7, '#C58047');
  }
  // Baseboard trim
  px(ctx, 16, 34, VIRTUAL_WIDTH - 32, 2, '#6A3617');
  px(ctx, 16, 36, VIRTUAL_WIDTH - 32, 1, '#3B1D0D');

  // Left & Right timber side walls
  for (let y = 0; y < VIRTUAL_HEIGHT; y += 16) {
    px(ctx, 0, y, 16, 16, '#4C2712');
    px(ctx, 2, y, 11, 16, '#7C431E');
    px(ctx, 4, y + 1, 7, 14, '#945429');
    px(ctx, 13, y, 2, 16, '#5E3016');
    px(ctx, 15, y, 1, 16, '#3B1D0D');

    px(ctx, VIRTUAL_WIDTH - 16, y, 16, 16, '#4C2712');
    px(ctx, VIRTUAL_WIDTH - 13, y, 11, 16, '#7C431E');
    px(ctx, VIRTUAL_WIDTH - 11, y + 1, 7, 14, '#945429');
    px(ctx, VIRTUAL_WIDTH - 15, y, 2, 16, '#5E3016');
    px(ctx, VIRTUAL_WIDTH - 16, y, 1, 16, '#3B1D0D');
  }

  // South front wall border (y: 174..192)
  px(ctx, 0, 174, VIRTUAL_WIDTH, 18, '#4C2712');
  px(ctx, 12, 175, VIRTUAL_WIDTH - 24, 15, '#7C431E');
  px(ctx, 16, 176, VIRTUAL_WIDTH - 32, 12, '#96562B');
  px(ctx, 16, 174, VIRTUAL_WIDTH - 32, 1, '#3B1D0D');
}

type WalkFrameIndex = 0 | 1 | 2 | 3;

interface WalkPose {
  frame: WalkFrameIndex;
  bob: number; // 0 on stride contact, 1 on passing lift
  stride: -1 | 0 | 1; // -1: left/near leg forward, 0: passing, +1: right/far leg forward
  breath: number; // 0 or 1 subtle idle breathing
  hairSway: number; // -1, 0, or 1 secondary hair/cloth follow-through
}

function getWalkPose(
  walkFrame: number,
  isMoving: boolean,
  timeSec: number,
  breathSpeed = 1.5
): WalkPose {
  if (!isMoving) {
    const breath = Math.floor(timeSec * breathSpeed) % 2 === 1 ? 1 : 0;
    const hairSway = Math.floor(timeSec * 0.9) % 4 === 2 ? 1 : 0;
    return {
      frame: 0,
      bob: 0,
      stride: 0,
      breath,
      hairSway,
    };
  }

  const frame = (Math.floor(Math.abs(walkFrame) / 3) % 4) as WalkFrameIndex;
  const stride: -1 | 0 | 1 = frame === 1 ? -1 : frame === 3 ? 1 : 0;
  const bob = frame === 0 || frame === 2 ? 1 : 0;
  const hairSway = frame === 1 ? 1 : frame === 3 ? -1 : 0;

  return {
    frame,
    bob,
    stride,
    breath: 0,
    hairSway,
  };
}

function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcState,
  timeSec: number
) {
  const cx = Math.round(npc.x * TILE_SIZE);
  const cy = Math.round(npc.y * TILE_SIZE);
  const pose = getWalkPose(npc.walkFrame, npc.isMoving, timeSec, 1.45);

  const isSide = npc.dir === 'left' || npc.dir === 'right';
  const facingLeft = npc.dir === 'left';
  const dirSign = facingLeft ? -1 : 1;

  // Dynamic soft ground shadow
  const shadowW = isSide ? (pose.stride !== 0 ? 11 : 9) : pose.bob ? 10 : 12;
  px(ctx, cx - Math.floor(shadowW / 2), cy - 2, shadowW, 4, 'rgba(54, 28, 12, 0.28)');

  const baseY = cy - 22;
  const legBaseY = baseY - pose.bob;
  const upperY = baseY - pose.bob - pose.breath;
  const bodyX = cx - 7;

  const HAIR = '#261B1D';
  const HAIR_LIGHT = '#433134';
  const HAIR_DARK = '#160E10';
  const SKIN = '#FFD0A4';
  const SKIN_SHADE = '#E3A474';
  const ROBE = '#961F24';
  const ROBE_HIGHLIGHT = '#B52C30';
  const ROBE_DARK = '#661216';
  const ROBE_OUTLINE = '#291012';
  const SILVER = '#DDE2E8';
  const SILVER_DIM = '#A2AAB8';
  const TIE_RED = '#D93030';
  const BOOT_MAIN = '#261B1E';
  const BOOT_BACK = '#171012';
  const BOOT_LIGHT = '#453237';

  const blink = Math.floor(timeSec * 1.1) % 8 === 0 && (timeSec * 1.1) % 1 < 0.14;

  // Back hair layer behind shoulders for front view (with subtle stride sway)
  if (npc.dir === 'down') {
    const sway = npc.isMoving ? pose.hairSway : 0;
    px(ctx, bodyX + 1, upperY + 5, 13, 12, HAIR_DARK);
    px(ctx, bodyX + 2, upperY + 5, 11, 11, HAIR);
    px(ctx, bodyX + 2 + sway, upperY + 15, 2, 3, HAIR_DARK);
    px(ctx, bodyX + 11 + sway, upperY + 15, 2, 3, HAIR_DARK);
  }

  if (isSide) {
    // 4-frame side profile boots & lower stride
    const footCx = bodyX + 6;
    if (!npc.isMoving) {
      px(ctx, footCx, cy - 3, 3, 3, BOOT_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), cy - 3, 1, 1, BOOT_LIGHT);
    } else if (pose.frame === 0) {
      px(ctx, footCx - dirSign, legBaseY + 18, 3, 3, BOOT_BACK);
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), legBaseY + 19, 1, 1, BOOT_LIGHT);
    } else if (pose.frame === 1) {
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_MAIN);
      px(
        ctx,
        footCx + dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 19,
        1,
        1,
        BOOT_LIGHT
      );
    } else if (pose.frame === 2) {
      px(ctx, footCx, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx + dirSign, legBaseY + 18, 3, 3, BOOT_MAIN);
    } else {
      px(ctx, footCx + dirSign * 2, legBaseY + 19, 3, 3, BOOT_BACK);
      px(ctx, footCx - dirSign * 2, legBaseY + 18, 3, 3, BOOT_MAIN);
      px(
        ctx,
        footCx - dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 18,
        1,
        1,
        BOOT_LIGHT
      );
    }

    // Far sleeve peeking forward when near arm swings back
    if (npc.isMoving && pose.frame === 1) {
      const farX = facingLeft ? bodyX + 2 : bodyX + 10;
      px(ctx, farX, upperY + 12, 3, 5, ROBE_OUTLINE);
      px(ctx, farX + (facingLeft ? 1 : 0), upperY + 12, 2, 4, ROBE_DARK);
      px(ctx, farX + (facingLeft ? 0 : 2), upperY + 16, 1, 1, SKIN_SHADE);
    }

    // Side profile crimson robe torso & flowing hem slit
    drawOutlinedRect(ctx, bodyX + 4, upperY + 11, 7, 9, ROBE, ROBE_OUTLINE);
    px(ctx, bodyX + 5, upperY + 12, 5, 2, ROBE_HIGHLIGHT);
    px(ctx, bodyX + 5, upperY + 17, 5, 2, ROBE_DARK);
    if (pose.stride !== 0) {
      // Dynamic hem billow on wide stride
      px(ctx, bodyX + 7 - dirSign, upperY + 18, 2, 2, ROBE_DARK);
      px(ctx, facingLeft ? bodyX + 3 : bodyX + 11, upperY + 16, 1, 3, ROBE_DARK);
    }

    // Silver side sash accent
    const sx = facingLeft ? bodyX + 5 : bodyX + 9;
    px(ctx, sx, upperY + 12, 1, 2, SILVER);
    px(ctx, sx, upperY + 15, 1, 2, SILVER_DIM);

    // Swinging near crimson sleeve + silver cuff + hand
    const armOffsetX =
      !npc.isMoving ? 0 : pose.frame === 1 ? -dirSign * 2 : pose.frame === 3 ? dirSign * 2 : 0;
    const armY = upperY + 12 + (npc.isMoving && pose.frame === 3 ? 1 : 0);
    const armX = bodyX + 6 + armOffsetX;
    px(ctx, armX, armY, 3, 6, ROBE_OUTLINE);
    px(ctx, armX + (facingLeft ? 1 : 0), armY, 2, 5, ROBE);
    px(ctx, armX + (facingLeft ? 1 : 0), armY + 4, 2, 1, SILVER_DIM);
    px(ctx, armX + (facingLeft ? 0 : 1), armY + 5, 2, 1, SKIN);
  } else {
    // Front / Back 4-frame boot stride
    const isUp = npc.dir === 'up';
    let leftBootY = cy - 3;
    let rightBootY = cy - 3;
    let leftColor = BOOT_MAIN;
    let rightColor = BOOT_MAIN;

    if (npc.isMoving) {
      if (pose.frame === 0) {
        leftBootY = legBaseY + 19;
        rightBootY = legBaseY + 18;
        rightColor = BOOT_BACK;
      } else if (pose.frame === 1) {
        leftBootY = isUp ? legBaseY + 18 : legBaseY + 20;
        rightBootY = isUp ? legBaseY + 20 : legBaseY + 18;
        leftColor = isUp ? BOOT_BACK : BOOT_MAIN;
        rightColor = isUp ? BOOT_MAIN : BOOT_BACK;
      } else if (pose.frame === 2) {
        leftBootY = legBaseY + 18;
        rightBootY = legBaseY + 19;
        leftColor = BOOT_BACK;
      } else {
        leftBootY = isUp ? legBaseY + 20 : legBaseY + 18;
        rightBootY = isUp ? legBaseY + 18 : legBaseY + 20;
        leftColor = isUp ? BOOT_MAIN : BOOT_BACK;
        rightColor = isUp ? BOOT_BACK : BOOT_MAIN;
      }
    }

    px(ctx, bodyX + 4, leftBootY, 3, 3, leftColor);
    px(ctx, bodyX + 8, rightBootY, 3, 3, rightColor);
    if (pose.frame === 1 && !isUp) {
      px(ctx, bodyX + 4, leftBootY, 2, 1, BOOT_LIGHT);
    } else if (pose.frame === 3 && !isUp) {
      px(ctx, bodyX + 9, rightBootY, 2, 1, BOOT_LIGHT);
    }

    // Crimson robes torso & flowing lower hem
    const hemShift = npc.isMoving ? pose.stride : 0;
    drawOutlinedRect(ctx, bodyX + 3, upperY + 11, 9, 9, ROBE, ROBE_OUTLINE);
    px(ctx, bodyX + 4, upperY + 12, 7, 2, ROBE_HIGHLIGHT);
    px(ctx, bodyX + 4, upperY + 17, 7, 2, ROBE_DARK);
    if (hemShift !== 0) {
      px(ctx, bodyX + 6 + hemShift, upperY + 17, 3, 2, ROBE);
    }

    // Flowing crimson sleeves with opposite arm swing
    const leftArmForward = npc.isMoving && pose.frame === 3;
    const leftArmBack = npc.isMoving && pose.frame === 1;
    const rightArmForward = npc.isMoving && pose.frame === 1;
    const rightArmBack = npc.isMoving && pose.frame === 3;

    const lArmY = upperY + 12 + (leftArmForward ? 1 : leftArmBack ? -1 : 0);
    const lArmH = leftArmBack ? 5 : 6;
    px(ctx, bodyX + 1, lArmY, 3, lArmH, ROBE_OUTLINE);
    px(ctx, bodyX + 2, lArmY, 2, lArmH - 1, leftArmBack ? ROBE_DARK : ROBE);
    if (leftArmForward) {
      px(ctx, bodyX + 2, lArmY + lArmH - 1, 1, 1, SKIN);
    }

    const rArmY = upperY + 12 + (rightArmForward ? 1 : rightArmBack ? -1 : 0);
    const rArmH = rightArmBack ? 5 : 6;
    px(ctx, bodyX + 11, rArmY, 3, rArmH, ROBE_OUTLINE);
    px(ctx, bodyX + 11, rArmY, 2, rArmH - 1, rightArmBack ? ROBE_DARK : ROBE);
    if (rightArmForward) {
      px(ctx, bodyX + 12, rArmY + rArmH - 1, 1, 1, SKIN);
    }

    if (npc.dir === 'down') {
      // Dark inner collar, silver ornamental necklace, and diagonal silver sash
      px(ctx, bodyX + 6, upperY + 11, 3, 3, '#241719');
      px(ctx, bodyX + 5, upperY + 11, 1, 2, SILVER);
      px(ctx, bodyX + 9, upperY + 11, 1, 2, SILVER);
      px(ctx, bodyX + 6, upperY + 13, 3, 1, SILVER);
      px(ctx, bodyX + 7, upperY + 14, 1, 2, SILVER_DIM);
      px(ctx, bodyX + 5, upperY + 13, 1, 2, SILVER_DIM);
      px(ctx, bodyX + 9, upperY + 13, 1, 2, SILVER_DIM);
      // Diagonal silver robe trim
      px(ctx, bodyX + 9, upperY + 15, 1, 1, SILVER_DIM);
      px(ctx, bodyX + 8, upperY + 16, 1, 1, SILVER);
      px(ctx, bodyX + 7, upperY + 17, 1, 1, SILVER_DIM);
    }
  }

  // Head & Face (hair locks follow stride inertia gently)
  const lockSway = npc.isMoving ? pose.hairSway : 0;
  const trailShift = npc.isMoving && pose.stride !== 0 ? -dirSign : 0;

  if (npc.dir === 'up') {
    px(ctx, bodyX + 2, upperY + 1, 11, 9, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 1, 9, 3, HAIR);
    px(ctx, bodyX + 4, upperY + 0, 7, 2, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 2, HAIR);
    px(ctx, bodyX + 5, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 2, upperY + 6, 11, 11, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 6, 9, 10, HAIR);
    px(ctx, bodyX + 3 + lockSway, upperY + 15, 9, 2, HAIR_DARK);
    px(ctx, bodyX + 5, upperY + 8, 1, 6, HAIR_LIGHT);
    px(ctx, bodyX + 9, upperY + 7, 1, 7, HAIR_LIGHT);
    px(ctx, bodyX + 3 + lockSway, upperY + 13, 2, 2, TIE_RED);
  } else if (npc.dir === 'left') {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 8, 7, SKIN, ROBE_OUTLINE);
    px(ctx, bodyX + 4, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 3, upperY + 0, 8, 4, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 5, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 8 + trailShift, upperY + 4, 5, 13, HAIR_DARK);
    px(ctx, bodyX + 8 + trailShift, upperY + 4, 4, 12, HAIR);
    px(ctx, bodyX + 3, upperY + 3, 2, 3, HAIR);
    px(ctx, bodyX + 7, upperY + 5, 2, 5, HAIR);
    px(ctx, bodyX + 4, upperY + 6, 2, 1, HAIR_DARK);
    if (!blink) {
      px(ctx, bodyX + 4, upperY + 7, 2, 2, '#7D1E16');
      px(ctx, bodyX + 4, upperY + 8, 1, 1, '#D94B30');
    }
  } else if (npc.dir === 'right') {
    drawOutlinedRect(ctx, bodyX + 4, upperY + 4, 8, 7, SKIN, ROBE_OUTLINE);
    px(ctx, bodyX + 7, upperY + 10, 4, 1, SKIN_SHADE);
    px(ctx, bodyX + 4, upperY + 0, 8, 4, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 6, upperY + 2, 4, 1, HAIR_LIGHT);
    px(ctx, bodyX + 2 + trailShift, upperY + 4, 5, 13, HAIR_DARK);
    px(ctx, bodyX + 3 + trailShift, upperY + 4, 4, 12, HAIR);
    px(ctx, bodyX + 7, upperY + 5, 1, 1, '#181215');
    px(ctx, bodyX + 8, upperY + 6, 1, 1, '#181215');
    px(ctx, bodyX + 9, upperY + 7, 2, 2, '#181215');
    px(ctx, bodyX + 6, upperY + 5, 2, 11, HAIR);
    px(ctx, bodyX + 6, upperY + 12, 2, 2, TIE_RED);
  } else {
    drawOutlinedRect(ctx, bodyX + 3, upperY + 4, 9, 7, SKIN, ROBE_OUTLINE);
    px(ctx, bodyX + 5, upperY + 10, 5, 1, SKIN_SHADE);
    px(ctx, bodyX + 3, upperY + 0, 9, 3, HAIR_DARK);
    px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
    px(ctx, bodyX + 5, upperY + 1, 2, 1, HAIR_LIGHT);
    px(ctx, bodyX + 9, upperY + 2, 2, 1, HAIR_LIGHT);
    px(ctx, bodyX + 2, upperY + 2, 3, 4, HAIR);
    px(ctx, bodyX + 10, upperY + 2, 3, 4, HAIR);
    px(ctx, bodyX + 2, upperY + 6, 2, 11, HAIR_DARK);
    px(ctx, bodyX + 3, upperY + 6, 1, 10, HAIR);
    px(ctx, bodyX + 2, upperY + 12, 2, 2, TIE_RED);
    px(ctx, bodyX + 11, upperY + 6, 2, 10, HAIR_DARK);
    px(ctx, bodyX + 11, upperY + 6, 1, 9, HAIR);
    px(ctx, bodyX + 4, upperY + 7, 3, 2, '#181215');
    px(ctx, bodyX + 7, upperY + 6, 1, 1, '#181215');
    px(ctx, bodyX + 8, upperY + 5, 1, 1, '#181215');
    px(ctx, bodyX + 8, upperY + 6, 3, 1, HAIR_DARK);
    if (!blink) {
      px(ctx, bodyX + 9, upperY + 7, 2, 2, '#7D1E16');
      px(ctx, bodyX + 9, upperY + 8, 1, 1, '#E05338');
    }
  }
}

function drawSilkFan(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number
) {
  // Wooden handle
  px(ctx, fx + 2, fy + 4, 1, 3, '#965A22');
  px(ctx, fx + 2, fy + 6, 1, 1, '#5E3412');
  // Circular rim + warm-grey silk body
  px(ctx, fx + 1, fy + 0, 3, 5, '#785436');
  px(ctx, fx + 0, fy + 1, 5, 3, '#785436');
  px(ctx, fx + 1, fy + 1, 3, 3, '#B8AFA5');
  // Floral embroidery (cream blossom + sage leaf)
  px(ctx, fx + 1, fy + 1, 1, 1, '#FFF8E8');
  px(ctx, fx + 2, fy + 2, 1, 1, '#E8BE5A');
  px(ctx, fx + 3, fy + 2, 1, 1, '#FFF8E8');
  px(ctx, fx + 1, fy + 3, 1, 1, '#6D8C63');
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  timeSec: number,
  hopY = 0
) {
  const cx = Math.round(player.x * TILE_SIZE);
  const cy = Math.round(player.y * TILE_SIZE);
  const pose = getWalkPose(player.walkFrame, player.isMoving, timeSec, 1.55);

  const isSide = player.dir === 'left' || player.dir === 'right';
  const facingLeft = player.dir === 'left';
  const dirSign = facingLeft ? -1 : 1;

  // Dynamic soft ground shadow (narrow slightly when startled into the air)
  const shadowW =
    hopY > 1 ? 8 : isSide ? (pose.stride !== 0 ? 10 : 8) : pose.bob ? 9 : 11;
  px(ctx, cx - Math.floor(shadowW / 2), cy - 2, shadowW, 4, 'rgba(54, 28, 12, 0.28)');

  const baseY = cy - 21 - hopY;
  const legBaseY = baseY - pose.bob;
  const upperY = baseY - pose.bob - pose.breath;
  const bodyX = cx - 7;

  const HAIR = '#2F1D21';
  const HAIR_LIGHT = '#4E3338';
  const HAIR_DARK = '#1A0E11';
  const BOW = '#146973';
  const BOW_LIGHT = '#208892';
  const BOW_DARK = '#0B434A';
  const DRESS = '#0E5861';
  const DRESS_LIGHT = '#1A7680';
  const DRESS_DARK = '#083940';
  const OUTLINE = '#1E1114';
  const SKIN = '#FFD2A6';
  const SKIN_SHADE = '#E3A474';
  const SILVER = '#DCE2E8';
  const SILVER_DIM = '#9BA6B2';
  const SHOE_MAIN = '#26171A';
  const SHOE_BACK = '#170D10';
  const SHOE_TRIM = '#1A7680';

  const blink = Math.floor(timeSec * 1.4) % 7 === 0 && (timeSec * 1.4) % 1 < 0.14;
  const lockSway = player.isMoving ? pose.hairSway : 0;
  const trailShift = player.isMoving && pose.stride !== 0 ? -dirSign : 0;

  if (isSide) {
    // True 4-frame side profile locomotion
    const footCx = bodyX + 6;
    if (!player.isMoving) {
      px(ctx, footCx, cy - 3, 3, 3, SHOE_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), cy - 3, 1, 1, SHOE_TRIM);
    } else if (pose.frame === 0) {
      px(ctx, footCx - dirSign, legBaseY + 17, 3, 3, SHOE_BACK);
      px(ctx, footCx, legBaseY + 18, 3, 3, SHOE_MAIN);
      px(ctx, footCx + (facingLeft ? 0 : 2), legBaseY + 18, 1, 1, SHOE_TRIM);
    } else if (pose.frame === 1) {
      px(ctx, footCx - dirSign * 2, legBaseY + 17, 3, 3, SHOE_BACK);
      px(ctx, footCx + dirSign * 2, legBaseY + 18, 3, 3, SHOE_MAIN);
      px(
        ctx,
        footCx + dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 18,
        1,
        1,
        SHOE_TRIM
      );
    } else if (pose.frame === 2) {
      px(ctx, footCx, legBaseY + 18, 3, 3, SHOE_BACK);
      px(ctx, footCx + dirSign, legBaseY + 17, 3, 3, SHOE_MAIN);
    } else {
      px(ctx, footCx + dirSign * 2, legBaseY + 18, 3, 3, SHOE_BACK);
      px(ctx, footCx - dirSign * 2, legBaseY + 17, 3, 3, SHOE_MAIN);
      px(
        ctx,
        footCx - dirSign * 2 + (facingLeft ? 0 : 2),
        legBaseY + 17,
        1,
        1,
        SHOE_TRIM
      );
    }

    // Far bare arm peeking forward on stride A (frame 1)
    if (player.isMoving && pose.frame === 1) {
      const farArmX = facingLeft ? bodyX + 3 : bodyX + 10;
      px(ctx, farArmX, upperY + 11, 2, 5, SKIN_SHADE);
    }

    // When facing right, hold fan subtly on far (left) hand in front edge
    if (!facingLeft && player.hatOn) {
      const fanBob = player.isMoving && pose.frame === 1 ? -1 : 0;
      drawSilkFan(ctx, bodyX + 10, upperY + 11 + fanBob);
    }

    // Side-profile sleeveless teal cheongsam / qipao
    drawOutlinedRect(ctx, bodyX + 4, upperY + 10, 7, 9, DRESS, OUTLINE);
    // Mandarin stand collar & cap sleeve highlight
    px(ctx, bodyX + 5, upperY + 10, 5, 1, DRESS_LIGHT);
    px(ctx, facingLeft ? bodyX + 5 : bodyX + 9, upperY + 10, 1, 2, DRESS_LIGHT);
    px(ctx, bodyX + 5, upperY + 16, 5, 2, DRESS_DARK);
    if (pose.stride !== 0) {
      px(ctx, bodyX + 7 - dirSign, upperY + 17, 2, 2, DRESS_DARK);
    }
    // Delicate silver necklace hint on chest side
    const neckX = facingLeft ? bodyX + 5 : bodyX + 9;
    px(ctx, neckX, upperY + 11, 1, 2, SILVER);
    px(ctx, neckX, upperY + 13, 1, 1, SILVER_DIM);

    // Near bare arm swinging cleanly along side
    const armOffsetX =
      !player.isMoving ? 0 : pose.frame === 1 ? -dirSign * 2 : pose.frame === 3 ? dirSign * 2 : 0;
    const armY = upperY + 11 + (player.isMoving && pose.frame === 3 ? 1 : 0);
    const armX = bodyX + 6 + armOffsetX;
    px(ctx, armX, armY, 2, 1, DRESS_LIGHT); // cap sleeve edge
    px(ctx, armX, armY + 1, 2, 5, SKIN);
    px(ctx, armX + (facingLeft ? 1 : 0), armY + 2, 1, 3, SKIN_SHADE);

    // When facing left, near (left) hand holds the round floral silk fan prominently
    if (facingLeft && player.hatOn) {
      drawSilkFan(ctx, armX - 3, armY + 1);
    }

    // Side-profile head, wispy bangs, amber eye, teal ribbon bow & cascading wavy curls
    if (facingLeft) {
      drawOutlinedRect(ctx, bodyX + 3, upperY + 3, 8, 7, SKIN, OUTLINE);
      px(ctx, bodyX + 4, upperY + 9, 4, 1, SKIN_SHADE);
      // Voluminous crown & forehead bangs
      px(ctx, bodyX + 3, upperY + 0, 8, 4, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
      px(ctx, bodyX + 5, upperY + 1, 4, 1, HAIR_LIGHT);
      px(ctx, bodyX + 3, upperY + 3, 2, 2, HAIR);
      // Back wavy curls trailing subtly on stride
      px(ctx, bodyX + 8 + trailShift, upperY + 3, 5, 11, HAIR_DARK);
      px(ctx, bodyX + 8 + trailShift, upperY + 4, 4, 9, HAIR);
      px(ctx, bodyX + 9 + trailShift, upperY + 6, 2, 5, HAIR_LIGHT);
      // Amber-brown eye & warm blush
      if (!blink) {
        px(ctx, bodyX + 4, upperY + 6, 2, 2, '#4A200E');
        px(ctx, bodyX + 4, upperY + 7, 1, 1, '#B86E24');
      }
      px(ctx, bodyX + 4, upperY + 8, 1, 1, '#F59B8C');
    } else {
      drawOutlinedRect(ctx, bodyX + 4, upperY + 3, 8, 7, SKIN, OUTLINE);
      px(ctx, bodyX + 7, upperY + 9, 4, 1, SKIN_SHADE);
      // Voluminous crown & forehead bangs
      px(ctx, bodyX + 4, upperY + 0, 8, 4, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
      px(ctx, bodyX + 6, upperY + 1, 4, 1, HAIR_LIGHT);
      px(ctx, bodyX + 10, upperY + 3, 2, 2, HAIR);
      // Teal ribbon bow on her right side (visible in right profile)
      px(ctx, bodyX + 3 + trailShift, upperY + 5, 2, 3, BOW_DARK);
      px(ctx, bodyX + 4 + trailShift, upperY + 5, 1, 2, BOW_LIGHT);
      // Cascading wavy side ponytail over right shoulder
      px(ctx, bodyX + 2 + trailShift, upperY + 4, 5, 12, HAIR_DARK);
      px(ctx, bodyX + 3 + trailShift, upperY + 4, 4, 11, HAIR);
      px(ctx, bodyX + 4 + trailShift, upperY + 7, 2, 5, HAIR_LIGHT);
      px(ctx, bodyX + 5 + trailShift, upperY + 7, 2, 7, HAIR);
      // Amber-brown eye & warm blush
      if (!blink) {
        px(ctx, bodyX + 9, upperY + 6, 2, 2, '#4A200E');
        px(ctx, bodyX + 10, upperY + 7, 1, 1, '#B86E24');
      }
      px(ctx, bodyX + 10, upperY + 8, 1, 1, '#F59B8C');
    }
  } else {
    // Front / Back 4-frame stride
    const isUp = player.dir === 'up';
    let leftShoeY = cy - 3;
    let rightShoeY = cy - 3;
    let leftColor = SHOE_MAIN;
    let rightColor = SHOE_MAIN;

    if (player.isMoving) {
      if (pose.frame === 0) {
        leftShoeY = legBaseY + 18;
        rightShoeY = legBaseY + 17;
        rightColor = SHOE_BACK;
      } else if (pose.frame === 1) {
        leftShoeY = isUp ? legBaseY + 17 : legBaseY + 19;
        rightShoeY = isUp ? legBaseY + 19 : legBaseY + 17;
        leftColor = isUp ? SHOE_BACK : SHOE_MAIN;
        rightColor = isUp ? SHOE_MAIN : SHOE_BACK;
      } else if (pose.frame === 2) {
        leftShoeY = legBaseY + 17;
        rightShoeY = legBaseY + 18;
        leftColor = SHOE_BACK;
      } else {
        leftShoeY = isUp ? legBaseY + 19 : legBaseY + 17;
        rightShoeY = isUp ? legBaseY + 17 : legBaseY + 19;
        leftColor = isUp ? SHOE_MAIN : SHOE_BACK;
        rightColor = isUp ? SHOE_BACK : SHOE_MAIN;
      }
    }

    // Back hair / side ponytail layer behind shoulders in front view
    if (!isUp) {
      px(ctx, bodyX + 2, upperY + 5, 11, 6, HAIR_DARK);
      px(ctx, bodyX + 3, upperY + 5, 9, 5, HAIR);
    }

    // Shoes
    px(ctx, bodyX + 4, leftShoeY, 3, 3, leftColor);
    px(ctx, bodyX + 8, rightShoeY, 3, 3, rightColor);
    if (pose.frame === 1 && !isUp) {
      px(ctx, bodyX + 4, leftShoeY, 2, 1, SHOE_TRIM);
    } else if (pose.frame === 3 && !isUp) {
      px(ctx, bodyX + 9, rightShoeY, 2, 1, SHOE_TRIM);
    }

    // Sleeveless deep teal cheongsam / qipao torso & skirt
    const hemShift = player.isMoving ? pose.stride : 0;
    drawOutlinedRect(ctx, bodyX + 4, upperY + 10, 7, 9, DRESS, OUTLINE);
    px(ctx, bodyX + 5, upperY + 11, 5, 2, DRESS_LIGHT);
    px(ctx, bodyX + 5, upperY + 16, 5, 2, DRESS_DARK);
    if (hemShift !== 0) {
      px(ctx, bodyX + 6 + hemShift, upperY + 16, 3, 2, DRESS);
    }
    // Mandarin stand collar & cap shoulders
    px(ctx, bodyX + 6, upperY + 9, 3, 2, DRESS_DARK);
    px(ctx, bodyX + 6, upperY + 10, 3, 1, DRESS_LIGHT);
    px(ctx, bodyX + 3, upperY + 10, 2, 2, DRESS);
    px(ctx, bodyX + 10, upperY + 10, 2, 2, DRESS);

    if (!isUp) {
      // Silver ring pendant necklace on chest
      px(ctx, bodyX + 6, upperY + 11, 1, 1, SILVER);
      px(ctx, bodyX + 8, upperY + 11, 1, 1, SILVER);
      px(ctx, bodyX + 7, upperY + 12, 1, 2, SILVER);
      px(ctx, bodyX + 7, upperY + 13, 1, 1, SILVER_DIM);
    }

    // Bare arms with 4-frame opposite swing
    const leftArmForward = player.isMoving && pose.frame === 3;
    const leftArmBack = player.isMoving && pose.frame === 1;
    const rightArmForward = player.isMoving && pose.frame === 1;
    const rightArmBack = player.isMoving && pose.frame === 3;

    const lArmY = upperY + 11 + (leftArmForward ? 1 : leftArmBack ? -1 : 0);
    const lArmH = leftArmBack ? 4 : 5;
    px(ctx, bodyX + 2, lArmY, 2, lArmH, leftArmBack ? SKIN_SHADE : SKIN);

    const rArmY = upperY + 11 + (rightArmForward ? 1 : rightArmBack ? -1 : 0);
    const rArmH = rightArmBack ? 4 : 5;
    px(ctx, bodyX + 11, rArmY, 2, rArmH, rightArmBack ? SKIN_SHADE : SKIN);

    // Round floral silk fan held in her left hand (viewer's right)
    if (player.hatOn) {
      drawSilkFan(ctx, bodyX + 10, rArmY);
    }

    // Head, bangs, bow & cascading wavy ponytail
    if (isUp) {
      // Back of head: full wavy espresso hair gathered to right shoulder with teal bow
      px(ctx, bodyX + 3, upperY + 0, 9, 10, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 9, HAIR);
      px(ctx, bodyX + 5, upperY + 2, 4, 2, HAIR_LIGHT);
      px(ctx, bodyX + 3, upperY + 7, 9, 4, HAIR);
      // Teal ribbon bow on right side of back hair
      px(ctx, bodyX + 10, upperY + 5, 3, 3, BOW_DARK);
      px(ctx, bodyX + 10, upperY + 6, 2, 2, BOW_LIGHT);
      px(ctx, bodyX + 11, upperY + 7, 1, 1, BOW);
      // Cascading wavy curls over right shoulder
      px(ctx, bodyX + 9 + lockSway, upperY + 8, 4, 8, HAIR_DARK);
      px(ctx, bodyX + 10 + lockSway, upperY + 8, 3, 7, HAIR);
      px(ctx, bodyX + 10 + lockSway, upperY + 10, 2, 3, HAIR_LIGHT);
    } else {
      // Front face & wavy bangs
      drawOutlinedRect(ctx, bodyX + 3, upperY + 3, 9, 7, SKIN, OUTLINE);
      px(ctx, bodyX + 5, upperY + 9, 5, 1, SKIN_SHADE);
      // Voluminous wavy hair crown & wispy bangs
      px(ctx, bodyX + 3, upperY + 0, 9, 4, HAIR_DARK);
      px(ctx, bodyX + 4, upperY + 1, 7, 3, HAIR);
      px(ctx, bodyX + 5, upperY + 1, 2, 1, HAIR_LIGHT);
      px(ctx, bodyX + 8, upperY + 2, 2, 1, HAIR_LIGHT);
      px(ctx, bodyX + 3, upperY + 3, 2, 2, HAIR);
      px(ctx, bodyX + 6, upperY + 3, 2, 1, HAIR);
      px(ctx, bodyX + 10, upperY + 3, 2, 2, HAIR);
      // Teal ribbon bow at side behind her right ear (viewer's left)
      px(ctx, bodyX + 1, upperY + 4, 2, 4, BOW_DARK);
      px(ctx, bodyX + 1, upperY + 5, 2, 2, BOW_LIGHT);
      // Cascading wavy side ponytail over her right shoulder (viewer's left)
      px(ctx, bodyX + 1 + lockSway, upperY + 7, 3, 9, HAIR_DARK);
      px(ctx, bodyX + 2 + lockSway, upperY + 7, 2, 8, HAIR);
      px(ctx, bodyX + 2 + lockSway, upperY + 9, 1, 4, HAIR_LIGHT);
      // Subtle wispy curl on viewer's right cheek
      px(ctx, bodyX + 11, upperY + 5, 1, 4, HAIR_DARK);
      // Warm amber-brown eyes & soft blush
      if (!blink) {
        px(ctx, bodyX + 5, upperY + 6, 1, 2, '#4A200E');
        px(ctx, bodyX + 5, upperY + 7, 1, 1, '#B86E24');
        px(ctx, bodyX + 9, upperY + 6, 1, 2, '#4A200E');
        px(ctx, bodyX + 9, upperY + 7, 1, 1, '#B86E24');
      }
      px(ctx, bodyX + 4, upperY + 8, 1, 1, '#F59B8C');
      px(ctx, bodyX + 10, upperY + 8, 1, 1, '#F59B8C');
    }
  }
}

export function drawPromptBubble(
  ctx: CanvasRenderingContext2D,
  pxX: number,
  baseY: number,
  timeSec: number
) {
  const bob = Math.round(Math.sin(timeSec * 5) * 1.5);
  const x = Math.round(pxX);
  const y = Math.round(baseY + bob);

  drawOutlinedRect(ctx, x - 7, y - 5, 14, 10, '#FFF5DC', '#4D260E');
  px(ctx, x - 1, y + 5, 2, 2, '#4D260E');
  px(ctx, x - 1, y + 4, 2, 1, '#FFF5DC');
  // Pixel 'E' letter inside
  px(ctx, x - 2, y - 3, 4, 1, '#5C2C12');
  px(ctx, x - 2, y - 2, 1, 5, '#5C2C12');
  px(ctx, x - 1, y - 1, 2, 1, '#5C2C12');
  px(ctx, x - 2, y + 2, 4, 1, '#5C2C12');
}

function drawNpcPrompt(ctx: CanvasRenderingContext2D, npc: NpcState, timeSec: number) {
  drawPromptBubble(ctx, npc.x * TILE_SIZE, npc.y * TILE_SIZE - 28, timeSec);
}

function drawSouthExitDoorMat(
  ctx: CanvasRenderingContext2D,
  appearProgress: number,
  timeSec: number
) {
  if (appearProgress <= 0.01) return;
  const cx = Math.round(CABIN_DOOR.x * TILE_SIZE); // 128

  ctx.save();
  ctx.globalAlpha = Math.min(1, appearProgress);

  // Soft warm light spill on oak floor planks in front of newly revealed door
  const pulse = 0.22 + Math.sin(timeSec * 2.4) * 0.05;
  ctx.fillStyle = `rgba(255, 232, 178, ${(pulse * appearProgress).toFixed(3)})`;
  ctx.fillRect(cx - 13, 160, 26, 14);

  // Woven Stardew doormat at threshold (x: 115..141, y: 165..173)
  drawOutlinedRect(ctx, cx - 13, 165, 26, 8, '#A9493C', '#4D2318');
  px(ctx, cx - 11, 167, 22, 4, '#C8644B');
  px(ctx, cx - 9, 168, 18, 2, '#DF8B5E');
  // Subtle mat fringe ticks
  for (let fx = cx - 10; fx <= cx + 8; fx += 4) {
    px(ctx, fx, 166, 2, 1, '#7D2F26');
    px(ctx, fx, 171, 2, 1, '#7D2F26');
  }

  ctx.restore();
}

function drawSouthExitDoorFrame(
  ctx: CanvasRenderingContext2D,
  appearProgress: number,
  timeSec: number,
  showExitArrow = true
) {
  if (appearProgress <= 0.01) return;
  const cx = Math.round(CABIN_DOOR.x * TILE_SIZE); // 128

  ctx.save();
  ctx.globalAlpha = Math.min(1, appearProgress);

  // Carved timber threshold & doorframe cutting through south wall (y: 173..191)
  px(ctx, cx - 15, 173, 30, 19, '#3B1D0D');
  // Outer carved jambs & lintel
  px(ctx, cx - 14, 173, 28, 3, '#D19152');
  px(ctx, cx - 13, 174, 26, 1, '#F2C78D');
  px(ctx, cx - 14, 175, 3, 16, '#8F4E24');
  px(ctx, cx + 11, 175, 3, 16, '#8F4E24');

  // Door inner recess / wooden door leaf seen from top-down front angle
  px(ctx, cx - 11, 176, 22, 15, '#592B14');
  px(ctx, cx - 10, 177, 20, 13, '#7C401D');
  // Vertical plank grooves & highlights
  px(ctx, cx - 6, 177, 1, 13, '#4B220F');
  px(ctx, cx - 1, 177, 2, 13, '#4B220F');
  px(ctx, cx + 5, 177, 1, 13, '#4B220F');
  px(ctx, cx - 9, 178, 2, 11, '#9A542B');
  px(ctx, cx + 2, 178, 2, 11, '#9A542B');

  // Warm outdoor breeze / mist glow seeping along threshold crack
  const glow = 0.65 + Math.sin(timeSec * 3.1) * 0.2;
  ctx.fillStyle = `rgba(255, 240, 196, ${glow.toFixed(2)})`;
  ctx.fillRect(cx - 10, 176, 20, 1);

  // Brass doorknob & keyhole plate
  px(ctx, cx + 7, 182, 2, 3, '#3B1D0D');
  px(ctx, cx + 7, 182, 2, 2, '#F2C94C');
  px(ctx, cx + 7, 182, 1, 1, '#FFF3B0');

  // Subtle downward exit arrow on stone doorstep when ready
  if (showExitArrow && appearProgress > 0.85) {
    const stepBob = Math.floor(timeSec * 2.5) % 2;
    px(ctx, cx - 1, 186 + stepBob, 2, 2, '#F6DFB0');
    px(ctx, cx - 2, 187 + stepBob, 4, 1, '#F6DFB0');
  }

  ctx.restore();
}

function drawPlayerShockEmote(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  shockTimeLeft: number
) {
  if (shockTimeLeft <= 0) return;

  const total = 1.35;
  const elapsed = Math.max(0, total - shockTimeLeft);
  const popOffset = elapsed < 0.16 ? Math.round(Math.sin((elapsed / 0.16) * Math.PI) * 3) : 0;
  const jitterX = elapsed < 0.3 ? (Math.floor(elapsed * 45) % 2 === 0 ? 1 : -1) : 0;
  const fadeAlpha = shockTimeLeft < 0.18 ? Math.max(0, shockTimeLeft / 0.18) : 1;

  const pxX = Math.round(player.x * TILE_SIZE) + jitterX;
  const pxY = Math.round(player.y * TILE_SIZE - 30 - popOffset);

  ctx.save();
  ctx.globalAlpha = fadeAlpha;

  // Speech bubble with crisp dark outline
  drawOutlinedRect(ctx, pxX - 6, pxY - 7, 12, 12, '#FFF7E4', '#4D260E');
  px(ctx, pxX - 1, pxY + 5, 2, 2, '#4D260E');
  px(ctx, pxX - 1, pxY + 4, 2, 1, '#FFF7E4');

  // Bold crimson-red '!' exclamation mark inside bubble
  px(ctx, pxX - 1, pxY - 5, 2, 5, '#D92020');
  px(ctx, pxX - 1, pxY - 5, 1, 2, '#FF6B5E');
  px(ctx, pxX - 1, pxY + 1, 2, 2, '#D92020');

  // Radiating comic shock ticks around bubble during initial burst
  if (elapsed < 0.55) {
    const spread = Math.round(Math.min(3, elapsed * 10));
    px(ctx, pxX - 9 - spread, pxY - 6 - spread, 2, 2, '#FF4D42');
    px(ctx, pxX + 7 + spread, pxY - 6 - spread, 2, 2, '#FF4D42');
    px(ctx, pxX - 10 - spread, pxY - 1, 2, 1, '#FFE066');
    px(ctx, pxX + 8 + spread, pxY - 1, 2, 1, '#FFE066');
  }

  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    px(ctx, Math.round(p.x), Math.round(p.y), 2, 1, p.color || '#E6C295');
    ctx.restore();
  }
}

const FOG_SCALE = 2;
const FOG_W = VIRTUAL_WIDTH / FOG_SCALE; // 128
const FOG_H = VIRTUAL_HEIGHT / FOG_SCALE; // 96

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

// 5-tier slate-silver pixel mist palette (RGBA packed for little-endian Uint32Array? Use byte writes for endian safety)
const FOG_PALETTE: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0, 0, 0], // 0: clear
  [192, 197, 208, 170], // 1: pale silver crest
  [152, 158, 170, 212], // 2: cool mist
  [114, 120, 132, 236], // 3: slate-gray fog
  [84, 89, 102, 248], // 4: deep ash shadow
  [60, 64, 76, 255], // 5: dense outer veil
];

let fogCanvas: HTMLCanvasElement | null = null;
let fogCtx: CanvasRenderingContext2D | null = null;
let fogImgData: ImageData | null = null;

function ensureFogBuffer() {
  if (typeof document === 'undefined') return null;
  if (!fogCanvas) {
    fogCanvas = document.createElement('canvas');
    fogCanvas.width = FOG_W;
    fogCanvas.height = FOG_H;
    fogCtx = fogCanvas.getContext('2d');
    if (fogCtx) {
      fogImgData = fogCtx.createImageData(FOG_W, FOG_H);
    }
  }
  if (!fogCanvas || !fogCtx || !fogImgData) return null;
  return { canvas: fogCanvas, ctx: fogCtx, imgData: fogImgData };
}

function drawGrayFogOverlay(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  fogIntensity: number,
  timeSec: number
) {
  if (fogIntensity <= 0.01) return;

  const buf = ensureFogBuffer();
  if (!buf) return;

  const cx = (player.x * TILE_SIZE) / FOG_SCALE;
  const cy = (player.y * TILE_SIZE - 9) / FOG_SCALE;

  const clearR = 8.2 + (1 - fogIntensity) * 46;
  const band = 12.5 + (1 - fogIntensity) * 14;
  const drift1 = timeSec * 5.0;
  const drift2 = timeSec * 2.4;

  const data = buf.imgData.data;

  for (let gy = 0; gy < FOG_H; gy++) {
    const dy = (gy - cy) * 1.12;
    const dySq = dy * dy;
    const bayerRow = (gy & 3) * 4;
    const sinY = Math.sin((gy + drift2 * 0.4) * 0.17);
    const cosY = Math.cos((gy - drift2 * 0.55) * 0.21);

    for (let gx = 0; gx < FOG_W; gx++) {
      const dx = gx - cx;
      const dist = Math.sqrt(dx * dx + dySq);

      // Multi-octave pixel mist curl field
      const waveA =
        Math.sin((gx - drift1) * 0.115 + sinY * 1.35) +
        Math.cos((gx - drift1 * 0.65) * 0.08 + cosY * 1.1);
      const waveB = Math.sin(gx * 0.22 + drift1 * 0.85 + gy * 0.14) * 0.45;
      const mistNoise = (waveA + waveB) * 0.22;

      const rawRadial = (dist - clearR + mistNoise * 3.6) / band;
      const radial = rawRadial <= 0 ? 0 : rawRadial >= 1 ? 1 : rawRadial;

      const idx = (gy * FOG_W + gx) * 4;
      if (radial <= 0) {
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = 0;
        continue;
      }

      const mask = radial * fogIntensity;
      // Add subtle drifting silver crests across dense outer fog
      const toneFloat = Math.max(0, mask * 4.75 + mistNoise * 0.95);
      const baseTone = Math.floor(toneFloat);
      const frac = toneFloat - baseTone;
      const threshold = (BAYER_4X4[bayerRow + (gx & 3)] + 0.5) / 16;

      let tone = baseTone + (frac > threshold ? 1 : 0);
      if (tone > 5) tone = 5;

      const col = FOG_PALETTE[tone];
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

export interface CabinDoorRenderState {
  unlocked: boolean;
  appearProgress: number;
  nearDoor: boolean;
}

export function renderCabinScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  npc: NpcState,
  cabin: CabinState,
  particles: Particle[],
  canTalkToNpc: boolean,
  timeSec: number,
  fogIntensity = 0,
  playerShockTimeLeft = 0,
  doorState: CabinDoorRenderState = { unlocked: false, appearProgress: 0, nearDoor: false }
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawFloorAndWalls(ctx);

  if (doorState.unlocked) {
    drawSouthExitDoorMat(ctx, doorState.appearProgress, timeSec);
  }

  const shockElapsed = playerShockTimeLeft > 0 ? Math.max(0, 1.35 - playerShockTimeLeft) : 0;
  const hopY =
    playerShockTimeLeft > 0 && shockElapsed < 0.24
      ? Math.round(Math.sin((shockElapsed / 0.24) * Math.PI) * 4)
      : 0;

  // Y-sort NPC and Player so walking behind or in front of the NPC overlaps naturally
  if (player.y < npc.y) {
    drawPlayer(ctx, player, timeSec, hopY);
    drawNpc(ctx, npc, timeSec);
  } else {
    drawNpc(ctx, npc, timeSec);
    drawPlayer(ctx, player, timeSec, hopY);
  }

  if (doorState.unlocked) {
    drawSouthExitDoorFrame(ctx, doorState.appearProgress, timeSec);
  }

  drawParticles(ctx, particles);

  // Global ambient light overlay simulating outdoor time-of-day shifts
  ctx.save();
  const ambientGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  if (cabin.timeOfDay === 'morning') {
    ambientGrad.addColorStop(0, 'rgba(255, 248, 215, 0.12)');
    ambientGrad.addColorStop(1, 'rgba(210, 235, 255, 0.04)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (cabin.timeOfDay === 'afternoon') {
    ambientGrad.addColorStop(0, 'rgba(255, 240, 185, 0.08)');
    ambientGrad.addColorStop(1, 'rgba(255, 220, 160, 0.02)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (cabin.timeOfDay === 'sunset') {
    ambientGrad.addColorStop(0, 'rgba(255, 148, 66, 0.24)');
    ambientGrad.addColorStop(0.6, 'rgba(235, 108, 48, 0.20)');
    ambientGrad.addColorStop(1, 'rgba(165, 62, 42, 0.22)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else {
    ambientGrad.addColorStop(0, 'rgba(18, 26, 64, 0.46)');
    ambientGrad.addColorStop(1, 'rgba(10, 14, 38, 0.62)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
  if (cabin.weather === 'rainy' && cabin.timeOfDay !== 'night') {
    ctx.fillStyle = 'rgba(72, 104, 145, 0.14)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
  ctx.restore();

  drawGrayFogOverlay(ctx, player, fogIntensity, timeSec);

  // Brief comic flash when shocked
  if (playerShockTimeLeft > 0 && shockElapsed < 0.15) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 250, 240, ${(0.34 * (1 - shockElapsed / 0.15)).toFixed(3)})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.restore();
  }

  if (playerShockTimeLeft > 0) {
    drawPlayerShockEmote(ctx, player, playerShockTimeLeft);
  }

  if (canTalkToNpc && fogIntensity < 0.35) {
    drawNpcPrompt(ctx, npc, timeSec);
  }

  if (doorState.unlocked && doorState.nearDoor && doorState.appearProgress > 0.75) {
    drawPromptBubble(ctx, CABIN_DOOR.x * TILE_SIZE, 158, timeSec);
  }
}

function drawWindowFloorLight(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  cx = Math.round(TEA_CABIN_WINDOW.x * TILE_SIZE)
) {
  const openBoost = cabin.windowOpen ? 1.25 : 1.0;

  let rgb = '255, 238, 175';
  let alpha = 0.22;
  if (cabin.weather === 'rainy') {
    if (cabin.timeOfDay === 'night') {
      rgb = '118, 150, 210';
      alpha = 0.1;
    } else if (cabin.timeOfDay === 'sunset') {
      rgb = '195, 145, 145';
      alpha = 0.12;
    } else {
      rgb = '175, 208, 240';
      alpha = 0.13;
    }
  } else if (cabin.timeOfDay === 'morning') {
    rgb = '255, 246, 200';
    alpha = 0.21;
  } else if (cabin.timeOfDay === 'afternoon') {
    rgb = '255, 236, 165';
    alpha = 0.25;
  } else if (cabin.timeOfDay === 'sunset') {
    rgb = '255, 155, 82';
    alpha = 0.24;
  } else {
    rgb = '155, 192, 255';
    alpha = 0.16;
  }

  const finalAlpha = Math.min(0.36, alpha * openBoost);
  ctx.save();
  const grad = ctx.createLinearGradient(cx, 37, cx, 82);
  grad.addColorStop(0, `rgba(${rgb}, ${finalAlpha.toFixed(3)})`);
  grad.addColorStop(0.65, `rgba(${rgb}, ${(finalAlpha * 0.55).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;

  if (cabin.windowOpen) {
    ctx.beginPath();
    ctx.moveTo(cx - 20, 37);
    ctx.lineTo(cx + 20, 37);
    ctx.lineTo(cx + 27, 82);
    ctx.lineTo(cx - 27, 82);
    ctx.closePath();
    ctx.fill();
  } else {
    // Twin pane sunbeams separated by the central meeting stile
    ctx.beginPath();
    ctx.moveTo(cx - 19, 37);
    ctx.lineTo(cx - 2, 37);
    ctx.lineTo(cx - 2, 80);
    ctx.lineTo(cx - 25, 80);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + 2, 37);
    ctx.lineTo(cx + 19, 37);
    ctx.lineTo(cx + 25, 80);
    ctx.lineTo(cx + 2, 80);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDoubleCasementWindow(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  nearWindow: boolean,
  cx = Math.round(TEA_CABIN_WINDOW.x * TILE_SIZE)
) {
  const frameX = cx - 24; // 40
  const frameY = 6;
  const frameW = 48; // x: 40..88
  const frameH = 19; // y: 6..25
  const glassX = cx - 20; // 44
  const glassY = 8;
  const glassW = 40; // x: 44..84
  const glassH = 16; // y: 8..24

  // Wall drop shadow behind frame and sill
  px(ctx, frameX - 2, 27, frameW + 4, 2, 'rgba(59, 29, 13, 0.34)');
  px(ctx, frameX + frameW, 7, 2, 20, 'rgba(59, 29, 13, 0.24)');

  // Outer carved cedar frame
  drawOutlinedRect(ctx, frameX, frameY, frameW, frameH, '#8B4921', '#3B1D0D');
  // Inner warm oak jamb bevels
  px(ctx, frameX + 1, frameY + 1, frameW - 2, 1, '#C88146');
  px(ctx, frameX + 1, frameY + 1, 2, frameH - 2, '#A76030');
  px(ctx, frameX + frameW - 3, frameY + 1, 2, frameH - 2, '#A76030');
  px(ctx, frameX + 3, frameY + 1, 1, frameH - 2, '#3B1D0D');
  px(ctx, frameX + frameW - 4, frameY + 1, 1, frameH - 2, '#3B1D0D');

  // Top stepped cornice header molding (x: 38..90, y: 4..8)
  px(ctx, frameX - 2, 4, frameW + 4, 4, '#3B1D0D');
  px(ctx, frameX - 1, 5, frameW + 2, 2, '#A76030');
  px(ctx, frameX - 1, 5, frameW + 2, 1, '#E6B778');
  px(ctx, frameX + 1, 7, frameW - 2, 1, '#6E3718');
  // Subtle wood dowel pegs at header corners
  px(ctx, frameX + 1, 5, 1, 1, '#5A2C12');
  px(ctx, frameX + frameW - 2, 5, 1, 1, '#5A2C12');

  // Thick projecting window sill resting along dado rail (x: 38..90, y: 24..28)
  px(ctx, frameX - 2, 24, frameW + 4, 4, '#3B1D0D');
  px(ctx, frameX - 1, 24, frameW + 2, 1, '#ECC288');
  px(ctx, frameX - 1, 25, frameW + 2, 1, '#C88146');
  px(ctx, frameX, 26, frameW, 1, '#82431E');

  // --- Outdoor Time & Weather Viewport (x: 44..84, y: 8..24) ---
  ctx.save();
  ctx.beginPath();
  ctx.rect(glassX, glassY, glassW, glassH);
  ctx.clip();

  // 1. Sky bands by timeOfDay + weather
  let skyBands: [string, string, string, string];
  if (cabin.weather === 'rainy') {
    if (cabin.timeOfDay === 'morning') {
      skyBands = ['#667B94', '#7C93AC', '#96ACC0', '#B0C2D1'];
    } else if (cabin.timeOfDay === 'afternoon') {
      skyBands = ['#506B8A', '#6784A3', '#809CB9', '#99B3CC'];
    } else if (cabin.timeOfDay === 'sunset') {
      skyBands = ['#453B5E', '#6B526E', '#926774', '#B07F7C'];
    } else {
      skyBands = ['#091024', '#121C38', '#1A294C', '#24355E'];
    }
  } else if (cabin.timeOfDay === 'morning') {
    skyBands = ['#64A6DE', '#8AC2EC', '#BCE0F7', '#F9DFB0'];
  } else if (cabin.timeOfDay === 'afternoon') {
    skyBands = ['#3B8FD9', '#5FAEEB', '#90CAF5', '#C6E8FC'];
  } else if (cabin.timeOfDay === 'sunset') {
    skyBands = ['#4D3873', '#A34B54', '#DF7B48', '#F7BE6B'];
  } else {
    skyBands = ['#0C132E', '#15214A', '#1F3063', '#2D427A'];
  }

  for (let i = 0; i < 4; i++) {
    px(ctx, glassX, glassY + i * 4, glassW, 4, skyBands[i]);
  }

  // 2. Sun, Sunset Sun, or Crescent Moon + Twinkling Stars (moves smoothly with dayProgress)
  const dp = cabin.dayProgress;
  if (cabin.timeOfDay === 'night') {
    const stars = [
      { x: glassX + 5, y: glassY + 2, s: 2.4 },
      { x: glassX + 12, y: glassY + 5, s: 1.9 },
      { x: glassX + 17, y: glassY + 2, s: 3.1 },
      { x: glassX + 24, y: glassY + 4, s: 2.2 },
      { x: glassX + 35, y: glassY + 6, s: 2.8 },
    ];
    for (let i = 0; i < stars.length; i++) {
      const tw = 0.45 + 0.55 * Math.sin(timeSec * stars[i].s + i * 1.7);
      if (cabin.weather !== 'rainy' || tw > 0.85) {
        ctx.fillStyle = `rgba(255, 250, 214, ${(tw * (cabin.weather === 'rainy' ? 0.35 : 0.95)).toFixed(2)})`;
        ctx.fillRect(stars[i].x, stars[i].y, 1, 1);
      }
    }
    if (cabin.weather !== 'rainy') {
      const nt = Math.max(0, Math.min(1, (dp - 0.78) / 0.22));
      const moonX = Math.round(cx + 12 - nt * 22);
      const moonY = Math.round(glassY + 6 - Math.sin(nt * Math.PI) * 4);
      // Crescent moon
      px(ctx, moonX, moonY, 3, 4, '#FFF9D6');
      px(ctx, moonX - 1, moonY + 1, 1, 2, '#FFF9D6');
      px(ctx, moonX + 1, moonY, 2, 3, skyBands[0]);
    }
  } else if (cabin.weather !== 'rainy') {
    if (cabin.timeOfDay === 'morning') {
      const mt = Math.max(0, Math.min(1, dp / 0.24));
      const sunX = Math.round(cx + 13 - mt * 5);
      const sunY = Math.round(glassY + 10 - mt * 6);
      px(ctx, sunX - 1, sunY - 1, 4, 4, 'rgba(255, 244, 175, 0.35)');
      px(ctx, sunX, sunY, 2, 2, '#FFF7C8');
    } else if (cabin.timeOfDay === 'afternoon') {
      const at = Math.max(0, Math.min(1, (dp - 0.24) / 0.32));
      const sunX = Math.round(cx + 8 - at * 15);
      const sunY = Math.round(glassY + 3 - Math.sin(at * Math.PI) * 1.5);
      px(ctx, sunX - 1, sunY - 1, 5, 5, 'rgba(255, 246, 185, 0.32)');
      px(ctx, sunX, sunY, 3, 3, '#FFDF6D');
      px(ctx, sunX + 1, sunY, 2, 2, '#FFF9CF');
    } else if (cabin.timeOfDay === 'sunset') {
      const st = Math.max(0, Math.min(1, (dp - 0.56) / 0.22));
      const sunX = Math.round(cx - 7 - st * 4);
      const sunY = Math.round(glassY + 4 + st * 7);
      px(ctx, sunX - 1, sunY - 1, 6, 5, 'rgba(255, 190, 95, 0.36)');
      px(ctx, sunX, sunY, 4, 4, '#FF9B4B');
      px(ctx, sunX + 1, sunY, 2, 2, '#FFE084');
    }
  }

  // 3. Drifting layered pixel clouds
  const cloudSpeed = cabin.weather === 'breezy' ? 2.8 : cabin.weather === 'rainy' ? 2.1 : 1.05;
  const cloudColorTop =
    cabin.weather === 'rainy'
      ? cabin.timeOfDay === 'night'
        ? '#26385E'
        : '#899DB3'
      : cabin.timeOfDay === 'sunset'
      ? '#FFE0B5'
      : cabin.timeOfDay === 'night'
      ? '#344A7E'
      : '#FFFFFF';
  const cloudColorBottom =
    cabin.weather === 'rainy'
      ? cabin.timeOfDay === 'night'
        ? '#1A2745'
        : '#5D7188'
      : cabin.timeOfDay === 'sunset'
      ? '#C87B72'
      : cabin.timeOfDay === 'night'
      ? '#22325A'
      : '#D7E8F6';

  const drawCloud = (baseX: number, y: number, w: number) => {
    const ox = glassX + Math.round(((baseX + timeSec * cloudSpeed) % (glassW + 20)) - 12);
    px(ctx, ox + 2, y, w - 4, 1, cloudColorTop);
    px(ctx, ox + 1, y + 1, w - 2, 1, cloudColorTop);
    px(ctx, ox, y + 2, w, 1, cloudColorBottom);
  };
  drawCloud(6, glassY + 2, 10);
  drawCloud(28, glassY + 4, 12);
  if (cabin.weather === 'rainy') {
    drawCloud(16, glassY + 1, 14);
  }

  // 4. Distant rolling mountain ridge & tree crowns
  const hillFar =
    cabin.weather === 'rainy'
      ? cabin.timeOfDay === 'night'
        ? '#111B33'
        : '#4A686E'
      : cabin.timeOfDay === 'sunset'
      ? '#5C4366'
      : cabin.timeOfDay === 'night'
      ? '#17264A'
      : '#669C7D';
  const hillNear =
    cabin.weather === 'rainy'
      ? cabin.timeOfDay === 'night'
        ? '#0B1224'
        : '#355052'
      : cabin.timeOfDay === 'sunset'
      ? '#3B2A47'
      : cabin.timeOfDay === 'night'
      ? '#0F1B36'
      : '#427A54';

  // Stepped ridge silhouette across bottom of viewport
  const ridgeHeights = [10, 10, 11, 11, 12, 12, 11, 11, 10, 11, 12, 13, 13, 12, 11, 10, 10, 11, 11, 12];
  for (let i = 0; i < ridgeHeights.length; i++) {
    const ry = glassY + ridgeHeights[i];
    px(ctx, glassX + i * 2, ry, 2, glassY + glassH - ry, hillFar);
  }

  // Swaying foreground treetops along horizon
  const swayAmp = cabin.weather === 'breezy' ? 1 : cabin.weather === 'rainy' ? 0.6 : 0;
  for (let tx = 0; tx < glassW; tx += 5) {
    const treeH = 3 + ((tx * 7) % 3);
    const sway = swayAmp > 0 ? Math.round(Math.sin(timeSec * 3.6 + tx * 0.4) * swayAmp) : 0;
    const baseY = glassY + glassH - treeH;
    px(ctx, glassX + tx + sway, baseY + 1, 4, treeH - 1, hillNear);
    px(ctx, glassX + tx + 1 + sway, baseY, 2, 1, hillNear);
  }
  px(ctx, glassX, glassY + glassH - 2, glassW, 2, hillNear);

  // Distant warm valley lantern spark at night
  if (cabin.timeOfDay === 'night') {
    const lanternGlow = 0.65 + 0.35 * Math.sin(timeSec * 4.2);
    ctx.fillStyle = `rgba(255, 214, 102, ${lanternGlow.toFixed(2)})`;
    ctx.fillRect(glassX + 10, glassY + glassH - 3, 1, 1);
  }

  // 5. Weather particle animations inside the window view
  if (cabin.weather === 'breezy') {
    for (let i = 0; i < 4; i++) {
      const pxPos = glassX + Math.round(((timeSec * 11 + i * 11.5) % (glassW + 8)) - 4);
      const pyPos =
        glassY + 2 + Math.round(((timeSec * 4.5 + i * 4.2 + Math.sin(timeSec * 2 + i) * 2) % 12));
      px(
        ctx,
        pxPos,
        pyPos,
        1,
        1,
        cabin.timeOfDay === 'night' ? '#D6ECFF' : i % 2 === 0 ? '#F4C5CE' : '#FFF4C2'
      );
    }
  } else if (cabin.weather === 'rainy') {
    ctx.fillStyle =
      cabin.timeOfDay === 'night' ? 'rgba(155, 192, 240, 0.55)' : 'rgba(220, 240, 255, 0.72)';
    for (let i = 0; i < 12; i++) {
      const rx = glassX + ((i * 7 + Math.floor(timeSec * 18)) % glassW);
      const ry = glassY + ((i * 5 + Math.floor(timeSec * 36)) % glassH);
      ctx.fillRect(rx, ry, 1, 3);
      ctx.fillRect(rx - 1, ry + 2, 1, 2);
    }
  }

  ctx.restore();

  // --- Double Casement Window Doors (双开窗扇) ---
  if (!cabin.windowOpen) {
    // Left casement sash (x: 44..63, y: 8..23)
    px(ctx, glassX, glassY, 1, glassH, '#7A3E1D');
    px(ctx, glassX, glassY, 20, 1, '#7A3E1D');
    px(ctx, glassX, glassY + glassH - 1, 20, 1, '#5E2D13');
    px(ctx, cx - 2, glassY, 2, glassH, '#8B4921');
    px(ctx, cx - 2, glassY + 1, 1, glassH - 2, '#C88146');

    // Right casement sash (x: 64..83, y: 8..23)
    px(ctx, glassX + glassW - 1, glassY, 1, glassH, '#7A3E1D');
    px(ctx, cx, glassY, 20, 1, '#7A3E1D');
    px(ctx, cx, glassY + glassH - 1, 20, 1, '#5E2D13');
    px(ctx, cx, glassY, 2, glassH, '#8B4921');
    px(ctx, cx + 1, glassY + 1, 1, glassH - 2, '#C88146');

    // Crisp dark vertical center seam between the two hinged doors
    px(ctx, cx - 1, glassY, 2, glassH, '#3B1D0D');

    // Slim cottage horizontal muntin crossbars (y = 15)
    px(ctx, glassX + 1, glassY + 7, 17, 1, '#6E381A');
    px(ctx, cx + 2, glassY + 7, 17, 1, '#6E381A');

    // Diagonal glass specular glint streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(glassX + 3, glassY + 2, 2, 1);
    ctx.fillRect(glassX + 2, glassY + 3, 2, 1);
    ctx.fillRect(glassX + 2, glassY + 4, 1, 1);
    ctx.fillRect(glassX + 4, glassY + 10, 2, 1);
    ctx.fillRect(glassX + 3, glassY + 11, 2, 1);

    ctx.fillRect(cx + 4, glassY + 2, 2, 1);
    ctx.fillRect(cx + 3, glassY + 3, 2, 1);
    ctx.fillRect(cx + 3, glassY + 4, 1, 1);
    ctx.fillRect(cx + 5, glassY + 10, 2, 1);
    ctx.fillRect(cx + 4, glassY + 11, 2, 1);

    // Central twin brass casement latches
    px(ctx, cx - 2, glassY + 6, 4, 3, '#3B1D0D');
    px(ctx, cx - 2, glassY + 6, 1, 3, '#D89F34');
    px(ctx, cx + 1, glassY + 6, 1, 3, '#D89F34');
    px(ctx, cx - 2, glassY + 6, 1, 1, '#FFF5B8');
    px(ctx, cx + 1, glassY + 6, 1, 1, '#FFF5B8');
  } else {
    // Open state: two hinged casement doors swung outward to left & right sides
    // Left open wing (x: 36..44, y: 7..25)
    px(ctx, frameX - 4, frameY + 1, 8, frameH - 1, '#3B1D0D');
    px(ctx, frameX - 3, frameY + 2, 6, frameH - 3, '#9A5628');
    px(ctx, frameX - 3, frameY + 2, 1, frameH - 3, '#D59352');
    ctx.fillStyle = 'rgba(186, 226, 255, 0.45)';
    ctx.fillRect(frameX - 2, frameY + 3, 4, 5);
    ctx.fillRect(frameX - 2, frameY + 10, 4, 6);
    px(ctx, frameX - 2, frameY + 9, 4, 1, '#7A3E1D');
    // Swung-open brass handle on outer edge
    px(ctx, frameX - 4, frameY + 9, 1, 2, '#F2C94C');

    // Right open wing (x: 84..92, y: 7..25)
    px(ctx, frameX + frameW - 4, frameY + 1, 8, frameH - 1, '#3B1D0D');
    px(ctx, frameX + frameW - 3, frameY + 2, 6, frameH - 3, '#9A5628');
    px(ctx, frameX + frameW + 2, frameY + 2, 1, frameH - 3, '#D59352');
    ctx.fillStyle = 'rgba(186, 226, 255, 0.45)';
    ctx.fillRect(frameX + frameW - 2, frameY + 3, 4, 5);
    ctx.fillRect(frameX + frameW - 2, frameY + 10, 4, 6);
    px(ctx, frameX + frameW - 2, frameY + 9, 4, 1, '#7A3E1D');
    // Swung-open brass handle on outer edge
    px(ctx, frameX + frameW + 3, frameY + 9, 1, 2, '#F2C94C');
  }

  // Outer brass barrel hinges on jambs
  px(ctx, frameX + 2, glassY + 2, 2, 2, '#523314');
  px(ctx, frameX + 2, glassY + 2, 1, 1, '#FCE068');
  px(ctx, frameX + 2, glassY + 12, 2, 2, '#523314');
  px(ctx, frameX + 2, glassY + 12, 1, 1, '#FCE068');

  px(ctx, frameX + frameW - 4, glassY + 2, 2, 2, '#523314');
  px(ctx, frameX + frameW - 3, glassY + 2, 1, 1, '#FCE068');
  px(ctx, frameX + frameW - 4, glassY + 12, 2, 2, '#523314');
  px(ctx, frameX + frameW - 3, glassY + 12, 1, 1, '#FCE068');

  if (nearWindow) {
    drawPromptBubble(ctx, cx, 33, timeSec);
  }
}

function drawStardewUpstairsStaircase(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearStairs: boolean
) {
  // Front-left carved oak staircase ascending to 2F (x: 17..51, y: 112..173)
  // Soft floor contact shadows
  px(ctx, 17, 114, 36, 59, 'rgba(54, 24, 10, 0.22)');
  px(ctx, 50, 117, 3, 55, 'rgba(54, 24, 10, 0.24)');

  // Outer timber casing & upper stairwell alcove leading up into 2F ceiling
  drawOutlinedRect(ctx, 17, 112, 32, 16, '#4A2411', '#3B1D0D');
  px(ctx, 18, 113, 30, 3, '#A76030');
  px(ctx, 18, 113, 30, 1, '#ECC288');
  // Recessed deep upper stairwell shadow
  px(ctx, 20, 116, 26, 12, '#2B1308');
  px(ctx, 21, 117, 24, 5, '#1D0C05');
  // Warm subtle sconce glow inside stairwell mouth
  const sconceGlow = 0.14 + Math.sin(timeSec * 3.8) * 0.03;
  ctx.fillStyle = `rgba(255, 210, 122, ${sconceGlow.toFixed(3)})`;
  ctx.fillRect(20, 117, 16, 10);
  // Tiny brass wall bracket lantern on inner left cheek
  px(ctx, 20, 119, 2, 3, '#523314');
  px(ctx, 21, 120, 2, 2, '#FFE47D');

  // Left inner stair skirt along timber wall
  px(ctx, 17, 126, 3, 31, '#5E2E14');
  px(ctx, 18, 126, 1, 31, '#9A5628');

  // 6 ascending carved oak steps (y: 126..156, 5px pitch each)
  const treadColors = ['#BC753B', '#C78044', '#D18B4D', '#DA9657', '#E09F60', '#E5A869'];
  for (let i = 0; i < 6; i++) {
    const sy = 126 + i * 5;
    // Step tread surface
    px(ctx, 20, sy, 26, 3, treadColors[i]);
    // Bullnose sunlit step lip
    px(ctx, 20, sy + 2, 26, 1, i >= 3 ? '#F2C68D' : '#DBA164');
    // Step plank grain ticks
    px(ctx, 22 + ((i * 5) % 4), sy + 1, 2, 1, '#A6612C');
    px(ctx, 41 + (i % 2), sy + 1, 2, 1, '#A6612C');
    // Vertical shadowed riser face
    px(ctx, 20, sy + 3, 26, 2, '#6A3617');
    px(ctx, 20, sy + 4, 26, 1, '#47210D');

    // Woven terracotta Stardew stair runner carpet down the center (x: 26..40)
    px(ctx, 26, sy, 14, 3, '#9E3A30');
    px(ctx, 27, sy, 12, 3, '#C45947');
    px(ctx, 28, sy, 1, 3, '#E8B178');
    px(ctx, 37, sy, 1, 3, '#E8B178');
    // Runner shadow on riser
    px(ctx, 26, sy + 3, 14, 2, '#63221C');
    // Brass stair rod tucked neatly into step crease
    px(ctx, 25, sy, 16, 1, '#E2B23E');
    px(ctx, 26, sy, 4, 1, '#FFF3B0');
    px(ctx, 36, sy, 3, 1, '#FFF3B0');
  }

  // Open right-facing bottom entry landing platform (y: 156..172, x: 17..52)
  px(ctx, 17, 156, 35, 17, '#3B1D0D');
  px(ctx, 18, 157, 33, 13, '#E5A869');
  // Oak landing plank grooves
  px(ctx, 18, 161, 33, 1, '#B36E38');
  px(ctx, 18, 166, 33, 1, '#B36E38');
  px(ctx, 21, 159, 1, 2, '#A6612C');
  px(ctx, 44, 163, 1, 3, '#A6612C');
  // Welcoming right-edge bullnose step & front riser trim
  px(ctx, 50, 157, 1, 13, '#F4CC96');
  px(ctx, 51, 157, 1, 14, '#7D421E');
  px(ctx, 18, 170, 33, 2, '#7D421E');
  px(ctx, 18, 171, 33, 1, '#542912');

  // Runner carpet ending neatly on bottom landing with cream fringe
  px(ctx, 26, 157, 14, 9, '#9E3A30');
  px(ctx, 27, 157, 12, 8, '#C45947');
  px(ctx, 28, 157, 1, 8, '#E8B178');
  px(ctx, 37, 157, 1, 8, '#E8B178');
  for (let fx = 27; fx <= 38; fx += 2) {
    px(ctx, fx, 166, 1, 2, '#F4DFB8');
  }

  // Right-side turned oak balustrade & sloped handrail (x: 45..51, y: 112..161)
  // Upper corner post
  drawOutlinedRect(ctx, 45, 112, 6, 15, '#8B4921', '#3B1D0D');
  px(ctx, 46, 113, 2, 13, '#C88146');
  px(ctx, 46, 112, 4, 2, '#ECC288');

  // Sloped stringer & balusters connecting top post (y=114) to bottom newel post (y=151)
  for (let s = 0; s < 5; s++) {
    const bx = 46;
    const by = 123 + s * 6;
    px(ctx, bx, by, 4, 7, '#3B1D0D');
    px(ctx, bx + 1, by + 1, 2, 5, '#9A5628');
    px(ctx, bx + 1, by + 1, 1, 4, '#D59352');
  }
  // Continuous handrail spine
  px(ctx, 45, 120, 5, 34, '#3B1D0D');
  px(ctx, 46, 121, 3, 32, '#A76030');
  px(ctx, 46, 121, 1, 32, '#ECC288');

  // Bottom turned newel post with brass collar & carved finial ball
  drawOutlinedRect(ctx, 45, 149, 7, 13, '#8B4921', '#3B1D0D');
  px(ctx, 46, 150, 2, 11, '#C88146');
  px(ctx, 46, 148, 5, 2, '#3B1D0D');
  px(ctx, 47, 148, 3, 1, '#ECC288');
  px(ctx, 46, 151, 5, 1, '#E8B740'); // brass collar

  // Subtle glowing step glint when standing beside stairs
  if (nearStairs) {
    const arrowBob = Math.floor(timeSec * 3) % 2;
    px(ctx, 54 + arrowBob, 162, 2, 3, '#FFF3B8');
    px(ctx, 53 + arrowBob, 163, 1, 1, '#FFF3B8');
    drawPromptBubble(ctx, TEA_CABIN_STAIRS.x * TILE_SIZE + 14, 140, timeSec);
  }
}

function drawStardewDownstairsStairwell(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearStairs: boolean
) {
  // Front-left descending stairwell on 2F (x: 17..52, y: 112..173)
  px(ctx, 17, 114, 36, 59, 'rgba(54, 24, 10, 0.22)');

  // Stairwell recess cut into 2F floorboards (x: 19..46, y: 118..158)
  px(ctx, 18, 117, 29, 43, '#3B1D0D');
  // Warm bounce light coming up from 1F stairwell
  const warmSteps = ['#34180B', '#4B2411', '#693419', '#8A4923', '#AD6333', '#CC7F46'];
  for (let i = 0; i < 6; i++) {
    const sy = 120 + i * 6;
    px(ctx, 20, sy, 25, 4, warmSteps[i]);
    px(ctx, 20, sy + 3, 25, 1, i >= 3 ? '#E09F60' : '#7C421E');
    px(ctx, 20, sy + 4, 25, 2, '#2B1308');
    // Runner carpet descending into the warm glow
    const rugCols = ['#5E211C', '#782B24', '#94362C', '#AD4336', '#BC5141', '#C45947'];
    px(ctx, 26, sy, 13, 4, rugCols[i]);
    px(ctx, 27, sy, 1, 4, '#B5804D');
    px(ctx, 37, sy, 1, 4, '#B5804D');
  }

  // Open right-facing landing at bottom (y: 156..172)
  px(ctx, 17, 156, 35, 17, '#3B1D0D');
  px(ctx, 18, 157, 33, 13, '#E5A869');
  px(ctx, 18, 161, 33, 1, '#B36E38');
  px(ctx, 18, 166, 33, 1, '#B36E38');
  px(ctx, 50, 157, 1, 13, '#F4CC96');
  px(ctx, 51, 157, 1, 14, '#7D421E');
  px(ctx, 18, 170, 33, 2, '#7D421E');

  // Runner carpet ending cleanly on 2F landing
  px(ctx, 26, 157, 13, 9, '#9E3A30');
  px(ctx, 27, 157, 11, 8, '#C45947');
  px(ctx, 28, 157, 1, 8, '#E8B178');
  px(ctx, 36, 157, 1, 8, '#E8B178');
  for (let fx = 27; fx <= 37; fx += 2) {
    px(ctx, fx, 166, 1, 2, '#F4DFB8');
  }

  // Protective 3-sided Stardew oak balustrade around stairwell opening
  // North horizontal rail (x: 17..50, y: 111..120)
  px(ctx, 17, 111, 33, 8, '#3B1D0D');
  px(ctx, 18, 112, 31, 3, '#A76030');
  px(ctx, 18, 112, 31, 1, '#ECC288');
  for (let bx = 22; bx <= 42; bx += 5) {
    px(ctx, bx, 115, 2, 4, '#8B4921');
  }
  // Right vertical balustrade (x: 45..51, y: 114..161)
  px(ctx, 45, 114, 5, 38, '#3B1D0D');
  px(ctx, 46, 115, 3, 36, '#A76030');
  px(ctx, 46, 115, 1, 36, '#ECC288');
  // Corner & bottom turned newel posts
  drawOutlinedRect(ctx, 45, 111, 6, 10, '#8B4921', '#3B1D0D');
  px(ctx, 46, 111, 4, 2, '#ECC288');
  drawOutlinedRect(ctx, 45, 149, 7, 13, '#8B4921', '#3B1D0D');
  px(ctx, 46, 150, 2, 11, '#C88146');
  px(ctx, 47, 148, 3, 1, '#ECC288');
  px(ctx, 46, 151, 5, 1, '#E8B740');

  if (nearStairs) {
    drawPromptBubble(ctx, TEA_CABIN_STAIRS.x * TILE_SIZE + 14, 140, timeSec);
  }
}

let hearthRugCanvas: HTMLCanvasElement | null = null;

function ensureHearthRugCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (hearthRugCanvas) return hearthRugCanvas;

  const w = 88;
  const h = 56;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const rctx = off.getContext('2d');
  if (!rctx) return null;
  rctx.imageSmoothingEnabled = false;

  const cx = 44;
  const cy = 27;
  const rx = 41;
  const ry = 24.5;

  // 1. Soft woven contact shadow shifted 1px down
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - (cy + 1);
      const d = Math.hypot(dx / (rx + 1.2), dy / (ry + 1.0));
      if (d <= 1.0) {
        px(rctx, x, y, 1, 1, 'rgba(54, 24, 10, 0.22)');
      }
    }
  }

  // 2. Main circular/2.5D-foreshortened woven rug & retro pixel pattern rings
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx / rx, dy / ry);
      const angle = Math.atan2(dy / ry, dx / rx);
      const weave = (x + y) % 2 === 0;

      // Subtle fringe tassels along left, right & front-bottom edge
      if (d > 1.0 && d <= 1.07 && dy > -6) {
        const seg = Math.round(((angle + Math.PI) / (Math.PI * 2)) * 40);
        if (seg % 2 === 0) {
          px(rctx, x, y, 1, 1, weave ? '#F2DFBA' : '#D4B686');
        }
        continue;
      }

      if (d > 1.0) continue;

      if (d > 0.95) {
        // Dark espresso-burgundy Stardew outline
        px(rctx, x, y, 1, 1, '#4A1E17');
      } else if (d > 0.83) {
        // Cream & ochre braided scalloped outer border
        const braidStep = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 32);
        if (d > 0.88 && d < 0.92 && braidStep % 2 === 0) {
          px(rctx, x, y, 1, 1, braidStep % 4 === 0 ? '#C98332' : '#9E3830');
        } else {
          px(rctx, x, y, 1, 1, weave ? '#EBD6AF' : '#DCC090');
        }
      } else if (d > 0.79) {
        // Inner warm espresso stitching ring
        px(rctx, x, y, 1, 1, '#5D241C');
      } else if (d > 0.54) {
        // Heritage terracotta-crimson woven field
        const weft = (x * 3 + y) % 5 === 0;
        px(rctx, x, y, 1, 1, weft ? '#95322A' : weave ? '#B8473D' : '#A63A32');
      } else if (d > 0.505) {
        // Outer golden-thread piping
        px(rctx, x, y, 1, 1, '#DCA444');
      } else if (d > 0.42) {
        // Retro olive-sage band with cream cross-stitch dots
        const dotStep = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 24);
        if (d > 0.445 && d < 0.48 && dotStep % 2 === 0) {
          px(rctx, x, y, 1, 1, '#EFE0BE');
        } else {
          px(rctx, x, y, 1, 1, weave ? '#70864D' : '#5E723F');
        }
      } else if (d > 0.385) {
        // Inner golden-thread piping
        px(rctx, x, y, 1, 1, '#E2B24E');
      } else {
        // Warm oatmeal-ivory center medallion
        px(rctx, x, y, 1, 1, weave ? '#F2DFBA' : '#E7CFA4');
      }
    }
  }

  // 3. Eight retro cross-stitch floral/diamond motifs around the crimson ring
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const fx = Math.round(cx + Math.cos(a) * rx * 0.67);
    const fy = Math.round(cy + Math.sin(a) * ry * 0.67);
    px(rctx, fx, fy - 1, 1, 3, '#F2C96B');
    px(rctx, fx - 2, fy, 5, 1, '#F2C96B');
    px(rctx, fx - 1, fy, 3, 1, '#FFF1C7');
    px(rctx, fx, fy, 1, 1, '#688244');
  }

  // 4. Center retro 8-point Stardew pixel star / compass rose medallion
  // Outer sage corner tips
  for (const [sx, sy] of [
    [-5, -3],
    [5, -3],
    [-5, 3],
    [5, 3],
  ]) {
    px(rctx, cx + sx, cy + sy, 1, 1, '#5E7540');
  }
  // Golden diagonal petals
  px(rctx, cx - 3, cy - 2, 2, 1, '#D89C3C');
  px(rctx, cx + 2, cy - 2, 2, 1, '#D89C3C');
  px(rctx, cx - 3, cy + 2, 2, 1, '#D89C3C');
  px(rctx, cx + 2, cy + 2, 2, 1, '#D89C3C');
  // Crimson cardinal diamond arms
  px(rctx, cx - 1, cy - 5, 3, 11, '#A83B32');
  px(rctx, cx - 8, cy - 1, 17, 3, '#A83B32');
  px(rctx, cx - 5, cy - 2, 11, 5, '#B8473D');
  px(rctx, cx - 3, cy - 3, 7, 7, '#A83B32');
  // Bright cream & gold inner star highlight
  px(rctx, cx, cy - 3, 1, 7, '#E8BA62');
  px(rctx, cx - 4, cy, 9, 1, '#E8BA62');
  px(rctx, cx - 1, cy - 1, 3, 3, '#D89C3C');
  px(rctx, cx, cy, 1, 1, '#FFF5D6');

  hearthRugCanvas = off;
  return hearthRugCanvas;
}

function drawStardewHearthRug(ctx: CanvasRenderingContext2D) {
  const rug = ensureHearthRugCanvas();
  if (!rug) return;
  // Centered beneath fireplace (cx=179) & wrapping around corner clock (cx=225)
  ctx.drawImage(rug, 196 - 44, 63 - 27);
}

function drawFireplaceFloorGlow(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number
) {
  if (!cabin.fireplaceLit) return;
  const cx = TEA_CABIN_FIREPLACE.cx;
  const cy = TEA_CABIN_FIREPLACE.baseY - 2;
  const flicker = 0.92 + Math.sin(timeSec * 7.2) * 0.05 + Math.cos(timeSec * 11.5) * 0.03;
  const nightBoost = cabin.timeOfDay === 'night' ? 1.35 : cabin.timeOfDay === 'sunset' ? 1.15 : 0.85;
  const alpha = Math.min(0.42, 0.22 * flicker * nightBoost);

  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy + 12, 46);
  grad.addColorStop(0, `rgba(255, 198, 96, ${alpha.toFixed(3)})`);
  grad.addColorStop(0.45, `rgba(255, 134, 52, ${(alpha * 0.55).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(255, 96, 32, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - 48, 36, 96, 56);
  ctx.restore();
}

function drawStardewFireplace(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  nearFireplace: boolean
) {
  const cx = TEA_CABIN_FIREPLACE.cx; // 179
  const baseY = TEA_CABIN_FIREPLACE.baseY; // 45

  // Soft hearth contact shadow on floorboards
  px(ctx, cx - 25, baseY - 2, 50, 4, 'rgba(54, 24, 10, 0.28)');
  px(ctx, cx + 21, 18, 2, 24, 'rgba(42, 18, 8, 0.22)');

  // Chimney breast rising seamlessly into ceiling log beam (x: cx-12..cx+12, y: 4..18)
  drawOutlinedRect(ctx, cx - 12, 4, 24, 15, '#7C6B60', '#3B1D0D');
  px(ctx, cx - 11, 5, 22, 13, '#8F7C6F');
  // Individual shaded chimney stones
  const chimneyStones = [
    { x: cx - 10, y: 6, w: 9, h: 4, c: '#A39082', hi: '#C2B1A3' },
    { x: cx + 0, y: 6, w: 10, h: 4, c: '#8B786B', hi: '#B09F91' },
    { x: cx - 10, y: 11, w: 6, h: 5, c: '#887568', hi: '#AC9B8D' },
    { x: cx - 3, y: 11, w: 8, h: 5, c: '#A89587', hi: '#C8B8AA' },
    { x: cx + 6, y: 11, w: 4, h: 5, c: '#7D6A5E', hi: '#9C8A7D' },
  ];
  for (const s of chimneyStones) {
    px(ctx, s.x, s.y, s.w, s.h, s.c);
    px(ctx, s.x, s.y, s.w - 1, 1, s.hi);
    px(ctx, s.x, s.y + s.h - 1, s.w, 1, '#58473E');
  }

  // Main masonry surround body (x: cx-19..cx+19, y: 21..41)
  drawOutlinedRect(ctx, cx - 19, 21, 38, 20, '#5E4B41', '#3B1D0D');
  px(ctx, cx - 18, 22, 36, 18, '#7A675B');

  // Hand-placed Stardew river-stone & warm terracotta-brick surround blocks
  const surroundStones = [
    // Left pillar stones
    { x: cx - 18, y: 22, w: 8, h: 4, c: '#A69385', hi: '#C7B7A8' },
    { x: cx - 18, y: 27, w: 5, h: 4, c: '#9C5C42', hi: '#BD7758' },
    { x: cx - 12, y: 27, w: 4, h: 4, c: '#8F7D70', hi: '#B4A294' },
    { x: cx - 18, y: 32, w: 7, h: 4, c: '#998779', hi: '#BDAC9E' },
    { x: cx - 18, y: 37, w: 8, h: 3, c: '#867367', hi: '#A89689' },
    // Right pillar stones
    { x: cx + 10, y: 22, w: 8, h: 4, c: '#948275', hi: '#B7A698' },
    { x: cx + 8, y: 27, w: 4, h: 4, c: '#9C5C42', hi: '#BC7557' },
    { x: cx + 13, y: 27, w: 5, h: 4, c: '#A39183', hi: '#C2B2A4' },
    { x: cx + 11, y: 32, w: 7, h: 4, c: '#8D7B6E', hi: '#B09E90' },
    { x: cx + 10, y: 37, w: 8, h: 3, c: '#9C5C42', hi: '#BC7557' },
    // Arch lintel stones above firebox
    { x: cx - 9, y: 22, w: 6, h: 3, c: '#9B5A40', hi: '#BC7658' },
    { x: cx - 2, y: 22, w: 6, h: 3, c: '#AC998B', hi: '#CCC0B2' },
    { x: cx + 5, y: 22, w: 5, h: 3, c: '#8C7A6D', hi: '#AF9D90' },
  ];
  for (const s of surroundStones) {
    px(ctx, s.x, s.y, s.w, s.h, s.c);
    px(ctx, s.x, s.y, s.w - 1, 1, s.hi);
    px(ctx, s.x, s.y + s.h, s.w, 1, '#4A3830');
  }

  // Extended flagstone hearth apron on floor (x: cx-23..cx+23, y: 40..45)
  drawOutlinedRect(ctx, cx - 23, 40, 46, 5, '#736155', '#3B1D0D');
  px(ctx, cx - 22, 41, 14, 2, '#B09E90');
  px(ctx, cx - 7, 41, 15, 2, '#9E8C7E');
  px(ctx, cx + 9, 41, 13, 2, '#A89688');
  px(ctx, cx - 22, 41, 44, 1, '#CFC0B2');
  // Flagstone joints & beveled front stone lip
  px(ctx, cx - 8, 41, 1, 3, '#4E3D34');
  px(ctx, cx + 8, 41, 1, 3, '#4E3D34');
  px(ctx, cx - 22, 43, 44, 1, '#635147');

  // Arched recessed soot firebox (x: cx-9..cx+9, y: 26..40)
  px(ctx, cx - 9, 26, 18, 14, '#24140D');
  px(ctx, cx - 8, 25, 16, 1, '#24140D');
  px(ctx, cx - 7, 26, 14, 13, '#170B06');
  // Subtle brick fireback inner texture
  px(ctx, cx - 6, 27, 12, 8, cabin.fireplaceLit ? '#4E2212' : '#261814');
  if (cabin.fireplaceLit) {
    const wallGlow = 0.25 + Math.sin(timeSec * 8) * 0.06;
    ctx.fillStyle = `rgba(255, 142, 54, ${wallGlow.toFixed(3)})`;
    ctx.fillRect(cx - 6, 27, 12, 10);
  }

  // Wrought-iron fireplace grate & split oak firewood logs
  px(ctx, cx - 7, 38, 14, 2, '#2B221E');
  px(ctx, cx - 5, 39, 1, 1, '#4C3E38');
  px(ctx, cx + 4, 39, 1, 1, '#4C3E38');
  // Crossed logs
  px(ctx, cx - 6, 35, 11, 3, '#5C2C14');
  px(ctx, cx - 5, 35, 9, 1, '#9A5628');
  px(ctx, cx - 4, 34, 10, 2, '#4A220E');
  px(ctx, cx - 2, 34, 7, 1, '#854520');
  // Glowing log ends
  px(ctx, cx - 6, 36, 2, 1, cabin.fireplaceLit ? '#FF6A1A' : '#5E534D');
  px(ctx, cx + 4, 35, 2, 1, cabin.fireplaceLit ? '#FF8F2E' : '#5E534D');

  if (cabin.fireplaceLit) {
    // Glowing coal bed & animated multi-layer Stardew flames
    px(ctx, cx - 5, 37, 10, 1, '#D93B18');
    px(ctx, cx - 3, 37, 6, 1, '#FFB73B');

    const f1 = Math.round(Math.sin(timeSec * 10.5) * 1.2);
    const f2 = Math.round(Math.cos(timeSec * 13.0) * 1.1);
    const f3 = Math.round(Math.sin(timeSec * 8.5 + 1.4) * 1.0);

    // Outer crimson-orange flame tongues
    px(ctx, cx - 5, 32 + (f1 > 0 ? 0 : 1), 3, 5, '#E84418');
    px(ctx, cx - 2, 29 + f2, 5, 8, '#F25B1D');
    px(ctx, cx + 2, 31 + f3, 3, 6, '#E84418');

    // Mid amber flames
    px(ctx, cx - 4, 33 + f1, 2, 3, '#FF9E2C');
    px(ctx, cx - 1, 31 + f2, 3, 5, '#FFA834');
    px(ctx, cx + 2, 33 + f3, 2, 3, '#FF9E2C');

    // Bright yellow-cream inner core
    px(ctx, cx - 1, 33 + (f2 > 0 ? 1 : 0), 2, 3, '#FFE76B');
    px(ctx, cx, 34, 1, 2, '#FFF9D4');

    // Dancing single spark above flame
    const sparkY = 27 + ((Math.floor(timeSec * 5) + 1) % 3);
    px(ctx, cx + f1, sparkY, 1, 1, '#FFE47D');
  } else {
    // Cool ash specks on unlit logs
    px(ctx, cx - 3, 37, 2, 1, '#6E6660');
    px(ctx, cx + 1, 37, 3, 1, '#58514C');
  }

  // Carved solid oak mantelpiece beam (x: cx-22..cx+22, y: 17..22)
  drawOutlinedRect(ctx, cx - 22, 17, 44, 5, '#8B4921', '#3B1D0D');
  px(ctx, cx - 21, 18, 42, 1, '#ECC288');
  px(ctx, cx - 21, 19, 42, 1, '#B6703B');
  px(ctx, cx - 21, 20, 42, 1, '#683315');

  // Cozy Stardew mantel ornaments sitting on top of the wooden shelf
  // 1) Left brass candlestick & warm taper candle
  px(ctx, cx - 17, 15, 4, 2, '#523314');
  px(ctx, cx - 16, 15, 2, 2, '#E2B23E');
  px(ctx, cx - 16, 12, 2, 3, '#FFF6DE');
  if (cabin.fireplaceLit) {
    const cFlick = Math.floor(timeSec * 6) % 2;
    px(ctx, cx - 16, 10 + cFlick, 2, 2, '#FFAE34');
    px(ctx, cx - 15, 10, 1, 1, '#FFF8C8');
  }

  // 2) Center tiny framed alpine painting resting on mantel
  drawOutlinedRect(ctx, cx - 4, 11, 8, 7, '#D89F34', '#3B1D0D');
  px(ctx, cx - 3, 12, 6, 3, '#89C5EB');
  px(ctx, cx - 3, 14, 6, 3, '#579644');
  px(ctx, cx - 1, 13, 3, 2, '#737F94');

  // 3) Right miniature terracotta potted succulent / fern
  px(ctx, cx + 12, 14, 5, 3, '#3B1D0D');
  px(ctx, cx + 13, 14, 3, 3, '#B85B3B');
  px(ctx, cx + 13, 14, 3, 1, '#DA7F57');
  px(ctx, cx + 12, 12, 5, 2, '#4B8E3C');
  px(ctx, cx + 13, 11, 3, 2, '#78C257');
  px(ctx, cx + 14, 11, 1, 1, '#A5E376');

  if (nearFireplace) {
    drawPromptBubble(ctx, cx, 14, timeSec);
  }
}

function drawStardewCornerClock(
  ctx: CanvasRenderingContext2D,
  cabin: CabinState,
  timeSec: number,
  nearClock: boolean,
  chimeTimer: number
) {
  const cx = TEA_CABIN_CLOCK.cx; // 225
  const baseY = TEA_CABIN_CLOCK.baseY; // 43
  const clockInfo = getGameClockInfo(cabin.dayProgress);
  const chimeWave = chimeTimer > 0 ? Math.sin(timeSec * 22) * Math.min(1, chimeTimer / 0.8) : 0;
  const chimeShake = Math.round(chimeWave * 0.65);

  // Soft floor contact shadow & wall drop shadow
  px(ctx, cx - 10, baseY - 2, 21, 4, 'rgba(54, 24, 10, 0.28)');
  px(ctx, cx + 8, 17, 2, 25, 'rgba(42, 18, 8, 0.24)');

  // Carved walnut bun feet (y: 41..43)
  px(ctx, cx - 9, baseY - 2, 4, 2, '#3B1D0D');
  px(ctx, cx - 8, baseY - 2, 2, 1, '#7A3E1D');
  px(ctx, cx + 5, baseY - 2, 4, 2, '#3B1D0D');
  px(ctx, cx + 6, baseY - 2, 2, 1, '#7A3E1D');

  // Stepped pedestal plinth base (y: 37..41)
  drawOutlinedRect(ctx, cx - 10, 37, 20, 5, '#7A3E1D', '#3B1D0D');
  px(ctx, cx - 9, 37, 18, 1, '#D59352');
  px(ctx, cx - 9, 38, 2, 3, '#A76030');
  // Brass corner studs on plinth
  px(ctx, cx - 9, 40, 1, 1, '#E2B23E');
  px(ctx, cx + 8, 40, 1, 1, '#E2B23E');

  // Walnut clock cabinet body (y: 15..37)
  drawOutlinedRect(ctx, cx - 8 + chimeShake, 15, 16, 22, '#8B4921', '#3B1D0D');
  px(ctx, cx - 7 + chimeShake, 16, 2, 20, '#C88146');
  px(ctx, cx + 5 + chimeShake, 16, 2, 20, '#622F14');

  // Arched crown hood & turned brass spire finial (y: 9..15)
  px(ctx, cx - 7 + chimeShake, 14, 14, 2, '#3B1D0D');
  px(ctx, cx - 6 + chimeShake, 14, 12, 1, '#C88146');
  px(ctx, cx - 5 + chimeShake, 13, 10, 1, '#3B1D0D');
  px(ctx, cx - 4 + chimeShake, 13, 8, 1, '#ECC288');
  px(ctx, cx - 3 + chimeShake, 12, 6, 1, '#3B1D0D');
  px(ctx, cx - 2 + chimeShake, 12, 4, 1, '#A76030');
  // Brass finial at crown peak
  px(ctx, cx - 1 + chimeShake, 10, 2, 2, '#D89F34');
  px(ctx, cx + chimeShake, 9, 1, 2, '#FFF5B8');

  // Lower recessed glass pendulum chamber (y: 28..35)
  drawOutlinedRect(ctx, cx - 4 + chimeShake, 28, 8, 7, '#220F07', '#3B1D0D');
  px(ctx, cx - 3 + chimeShake, 28, 6, 1, '#D89F34');
  // Swinging brass pendulum
  const swingAmp = chimeTimer > 0 ? 1.8 : 1.3;
  const pendDx = Math.round(Math.sin(timeSec * Math.PI) * swingAmp);
  px(ctx, cx + chimeShake, 29, 1, 2, '#C98C2B');
  px(ctx, cx + chimeShake + Math.round(pendDx * 0.5), 31, 1, 1, '#C98C2B');
  px(ctx, cx - 1 + chimeShake + pendDx, 32, 2, 2, '#E8B740');
  px(ctx, cx - 1 + chimeShake + pendDx, 32, 1, 1, '#FFF5B8');

  // Burnished brass dial bezel & cream enamel face (centered at cx, dialCy=21)
  const dialCx = cx + chimeShake;
  const dialCy = 21;
  px(ctx, dialCx - 5, dialCy - 5, 11, 11, '#523314');
  px(ctx, dialCx - 4, dialCy - 6, 9, 13, '#523314');
  px(ctx, dialCx - 6, dialCy - 4, 13, 9, '#523314');

  px(ctx, dialCx - 4, dialCy - 5, 9, 11, '#D89F34');
  px(ctx, dialCx - 5, dialCy - 4, 11, 9, '#D89F34');
  px(ctx, dialCx - 4, dialCy - 5, 3, 1, '#FCE068');
  px(ctx, dialCx - 5, dialCy - 3, 1, 2, '#FCE068');

  // Enamel dial face
  px(ctx, dialCx - 3, dialCy - 4, 7, 9, '#F3E3BD');
  px(ctx, dialCx - 4, dialCy - 3, 9, 7, '#F3E3BD');
  px(ctx, dialCx - 3, dialCy - 3, 7, 6, '#FFF9E8');
  px(ctx, dialCx - 3, dialCy + 3, 7, 1, '#DEC492');

  // Crisp cardinal tick marks (12, 3, 6, 9)
  px(ctx, dialCx, dialCy - 4, 1, 1, '#4D2812');
  px(ctx, dialCx, dialCy + 4, 1, 1, '#4D2812');
  px(ctx, dialCx - 4, dialCy, 1, 1, '#4D2812');
  px(ctx, dialCx + 4, dialCy, 1, 1, '#4D2812');

  // Dynamic pixel hour & minute hands driven by dayProgress
  const plotHand = (angle: number, length: number, color: string) => {
    const steps = Math.ceil(length * 2);
    for (let s = 1; s <= steps; s++) {
      const r = (s / steps) * length;
      const hx = Math.round(dialCx + Math.cos(angle) * r);
      const hy = Math.round(dialCy + Math.sin(angle) * r);
      px(ctx, hx, hy, 1, 1, color);
    }
  };
  plotHand(clockInfo.minuteAngle, 3.6, '#7E291B');
  plotHand(clockInfo.hourAngle, 2.3, '#2E1609');
  // Center brass pivot pin
  px(ctx, dialCx, dialCy, 1, 1, '#E2B23E');

  // Subtle midnight chime golden halo & pixel musical note
  if (chimeTimer > 0) {
    const pulse = Math.min(1, chimeTimer / 1.4);
    ctx.fillStyle = `rgba(255, 228, 125, ${(0.28 * pulse).toFixed(3)})`;
    ctx.fillRect(dialCx - 7, dialCy - 7, 15, 15);
    const noteY = Math.round(7 - (2.4 - chimeTimer) * 3.5);
    const noteX = cx + Math.round(Math.sin(timeSec * 5) * 2);
    if (noteY >= 1) {
      px(ctx, noteX, noteY, 2, 2, '#FFF5B8');
      px(ctx, noteX + 1, Math.max(0, noteY - 3), 1, 4, '#FCE068');
      px(ctx, noteX + 2, Math.max(0, noteY - 3), 2, 1, '#FCE068');
    }
  }

  if (nearClock) {
    drawPromptBubble(ctx, cx - 14, 18, timeSec);
  }
}

function drawStardewChineseScreen(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  nearScreen = false
) {
  const cx = TEA_CABIN_SCREEN.cx; // 128
  const baseY = TEA_CABIN_SCREEN.baseY; // 128

  // 4-panel folding screen: 4 panels of 12px each + 1px overlap/hinge = 50px total width
  const panelW = 12;
  const panelH = 38;
  const totalW = 50;
  const startX = cx - Math.floor(totalW / 2); // 103

  // Soft floor shadow under the folding screen
  ctx.fillStyle = 'rgba(20, 10, 6, 0.30)';
  ctx.fillRect(startX + 1, baseY - 2, totalW - 2, 4);
  ctx.fillStyle = 'rgba(20, 10, 6, 0.16)';
  ctx.fillRect(startX - 1, baseY - 1, totalW + 2, 3);

  // Subtle zigzag fold offsets for 2.5D perspective: outer panels slightly higher/angled
  const panelOffsets = [
    { dx: 0, dy: -1 },
    { dx: 12, dy: 0 },
    { dx: 25, dy: 0 },
    { dx: 38, dy: -1 },
  ];

  // Draw each of the 4 rosewood panels
  for (let i = 0; i < 4; i++) {
    const pxX = startX + panelOffsets[i].dx;
    const pyY = baseY - panelH - 4 + panelOffsets[i].dy;

    // Outer dark pixel outline (Stardew style)
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(pxX, pyY, panelW, panelH);

    // Rosewood frame body
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(pxX + 1, pyY + 1, panelW - 2, panelH - 2);

    // Warm mahogany top/left highlight
    ctx.fillStyle = '#8b4931';
    ctx.fillRect(pxX + 1, pyY + 1, panelW - 3, 1);
    ctx.fillRect(pxX + 1, pyY + 1, 1, panelH - 3);

    // Inner mid-tone wood bevel
    ctx.fillStyle = '#723a25';
    ctx.fillRect(pxX + 2, pyY + 2, panelW - 4, 1);

    // Carved bottom apron & twin legs
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(pxX + 1, pyY + panelH, 3, 4);
    ctx.fillRect(pxX + panelW - 4, pyY + panelH, 3, 4);
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(pxX + 2, pyY + panelH, 1, 3);
    ctx.fillRect(pxX + panelW - 3, pyY + panelH, 1, 3);
    // Brass foot caps
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(pxX + 2, pyY + panelH + 2, 1, 1);
    ctx.fillRect(pxX + panelW - 3, pyY + panelH + 2, 1, 1);

    // Carved fretwork cutout in lower wood rail
    ctx.fillStyle = '#3b1c12';
    ctx.fillRect(pxX + 3, pyY + panelH - 4, panelW - 6, 2);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(pxX + 4, pyY + panelH - 4, 1, 1);
    ctx.fillRect(pxX + panelW - 5, pyY + panelH - 4, 1, 1);

    // Silk / rice-paper inner panel
    const silkX = pxX + 2;
    const silkY = pyY + 3;
    const silkW = panelW - 4; // 8px
    const silkH = panelH - 9; // 29px

    // Aged brocade border
    ctx.fillStyle = '#c89b54';
    ctx.fillRect(silkX, silkY, silkW, silkH);

    // Warm ivory silk surface
    ctx.fillStyle = '#f2e4c6';
    ctx.fillRect(silkX + 1, silkY + 1, silkW - 2, silkH - 2);

    // Subtle vertical silk sheen
    ctx.fillStyle = '#f8eed8';
    ctx.fillRect(silkX + 2, silkY + 2, 2, silkH - 4);

    // --- Continuous Classical Chinese Landscape & Plum Blossom Painting ---
    if (i === 0) {
      // Panel 1 (Left): Bamboo shoots, mist, and red artist seal
      ctx.fillStyle = '#9aa8aa'; // distant mist
      ctx.fillRect(silkX + 1, silkY + 9, 6, 2);
      ctx.fillStyle = '#4c7c44'; // bamboo stalks
      ctx.fillRect(silkX + 2, silkY + 14, 1, 12);
      ctx.fillRect(silkX + 4, silkY + 16, 1, 10);
      ctx.fillStyle = '#6ca358'; // bamboo leaves
      ctx.fillRect(silkX + 1, silkY + 14, 2, 1);
      ctx.fillRect(silkX + 3, silkY + 15, 3, 1);
      ctx.fillRect(silkX + 4, silkY + 18, 2, 1);
      // Red artist seal stamp (朱文印章)
      ctx.fillStyle = '#c83e37';
      ctx.fillRect(silkX + 2, silkY + silkH - 4, 2, 2);
    } else if (i === 1) {
      // Panel 2 (Center-Left): Ink-wash mountain peak & plum branch tip
      ctx.fillStyle = '#8b9aa0';
      ctx.fillRect(silkX + 1, silkY + 8, 6, 4);
      ctx.fillStyle = '#687a82';
      ctx.fillRect(silkX + 2, silkY + 6, 4, 3);
      ctx.fillRect(silkX + 3, silkY + 5, 2, 2);
      // Extending plum twig
      ctx.fillStyle = '#4a3228';
      ctx.fillRect(silkX + 4, silkY + 14, 3, 1);
      ctx.fillRect(silkX + 2, silkY + 15, 3, 1);
      // Plum blossoms
      ctx.fillStyle = '#d94e5a';
      ctx.fillRect(silkX + 2, silkY + 13, 2, 2);
      ctx.fillStyle = '#f5a3ab';
      ctx.fillRect(silkX + 2, silkY + 13, 1, 1);
      ctx.fillStyle = '#d94e5a';
      ctx.fillRect(silkX + 5, silkY + 12, 1, 2);
    } else if (i === 2) {
      // Panel 3 (Center-Right): Main mountain & gnarled plum trunk
      ctx.fillStyle = '#7f9096';
      ctx.fillRect(silkX + 1, silkY + 7, 6, 5);
      ctx.fillStyle = '#5e7078';
      ctx.fillRect(silkX + 1, silkY + 5, 3, 3);
      // Gnarled plum branch
      ctx.fillStyle = '#4a3228';
      ctx.fillRect(silkX + 1, silkY + 13, 4, 1);
      ctx.fillRect(silkX + 3, silkY + 12, 4, 2);
      ctx.fillRect(silkX + 5, silkY + 10, 2, 3);
      // Blossoms
      ctx.fillStyle = '#d94e5a';
      ctx.fillRect(silkX + 2, silkY + 11, 2, 2);
      ctx.fillRect(silkX + 4, silkY + 9, 2, 2);
      ctx.fillStyle = '#fff0f2';
      ctx.fillRect(silkX + 4, silkY + 9, 1, 1);
    } else {
      // Panel 4 (Right): Pine/plum base & tranquil rock
      ctx.fillStyle = '#4a3228';
      ctx.fillRect(silkX + 1, silkY + 11, 2, 4);
      ctx.fillRect(silkX + 2, silkY + 14, 3, 11);
      ctx.fillStyle = '#3b6e4c'; // pine needles
      ctx.fillRect(silkX + 1, silkY + 8, 5, 2);
      ctx.fillStyle = '#589462';
      ctx.fillRect(silkX + 2, silkY + 7, 3, 1);
      // Scholar's rock at base
      ctx.fillStyle = '#7a8488';
      ctx.fillRect(silkX + 1, silkY + 23, 5, 3);
      ctx.fillStyle = '#5a6368';
      ctx.fillRect(silkX + 2, silkY + 22, 3, 2);
    }
  }

  // Brass hinges connecting adjacent panels
  const hingeXs = [startX + 11, startX + 24, startX + 37];
  const hingeY1 = baseY - panelH + 4;
  const hingeY2 = baseY - 12;
  ctx.fillStyle = '#e8b84b';
  for (const hx of hingeXs) {
    ctx.fillRect(hx, hingeY1, 2, 2);
    ctx.fillRect(hx, hingeY2, 2, 2);
  }

  if (nearScreen) {
    drawPromptBubble(ctx, cx, baseY - panelH - 12, timeSec);
  }
}

function drawStardewWoodenChair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  facing: 'down' | 'left' | 'right',
  timeSec = 0,
  nearChair = false
) {
  // Soft floor shadow
  ctx.fillStyle = 'rgba(20, 10, 6, 0.28)';
  ctx.fillRect(cx - 5, baseY - 2, 10, 3);

  if (facing === 'down') {
    // Master's armchair (主人椅 / 太师椅): wider, taller carved backrest, armrests & crimson cushion
    ctx.fillStyle = 'rgba(20, 10, 6, 0.30)';
    ctx.fillRect(cx - 6, baseY - 2, 12, 3);

    // Tall carved backrest with flared crown rail (搭脑)
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 6, baseY - 20, 12, 13);
    ctx.fillRect(cx - 7, baseY - 19, 14, 2);
    ctx.fillStyle = '#683422';
    ctx.fillRect(cx - 5, baseY - 19, 10, 11);
    ctx.fillStyle = '#8b4931';
    ctx.fillRect(cx - 6, baseY - 19, 12, 1);
    // Gold/brass medallion inlay on backrest
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(cx - 1, baseY - 16, 2, 2);
    // Carved vertical splats
    ctx.fillStyle = '#4a2417';
    ctx.fillRect(cx - 3, baseY - 16, 1, 7);
    ctx.fillRect(cx + 2, baseY - 16, 1, 7);

    // Seat frame
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 6, baseY - 9, 12, 6);
    ctx.fillStyle = '#7a3f29';
    ctx.fillRect(cx - 5, baseY - 8, 10, 4);

    // Plush crimson brocade cushion with gold trim
    ctx.fillStyle = '#a83232';
    ctx.fillRect(cx - 4, baseY - 9, 8, 3);
    ctx.fillStyle = '#c94a4a';
    ctx.fillRect(cx - 3, baseY - 9, 6, 2);
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(cx - 4, baseY - 7, 8, 1);

    // Curved wooden armrests on both sides
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 7, baseY - 12, 2, 6);
    ctx.fillRect(cx + 5, baseY - 12, 2, 6);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(cx - 6, baseY - 12, 1, 4);
    ctx.fillRect(cx + 5, baseY - 12, 1, 4);

    // Front legs with brass foot caps
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 6, baseY - 4, 2, 4);
    ctx.fillRect(cx + 4, baseY - 4, 2, 4);
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(cx - 5, baseY - 4, 1, 3);
    ctx.fillRect(cx + 4, baseY - 4, 1, 3);
    ctx.fillStyle = '#d4a24c';
    ctx.fillRect(cx - 5, baseY - 1, 1, 1);
    ctx.fillRect(cx + 4, baseY - 1, 1, 1);

    if (nearChair) {
      drawPromptBubble(ctx, cx, baseY - 26, timeSec);
    }
  } else {
    // Side-facing chair ('right' or 'left')
    const backX = facing === 'right' ? cx - 5 : cx + 2;
    const frontX = facing === 'right' ? cx + 3 : cx - 5;

    // Backrest post
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(backX, baseY - 16, 3, 16);
    ctx.fillStyle = '#723a25';
    ctx.fillRect(backX + 1, baseY - 15, 1, 14);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(backX + 1, baseY - 15, 1, 2);

    // Seat
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(cx - 5, baseY - 8, 10, 4);
    ctx.fillStyle = '#9c5638';
    ctx.fillRect(cx - 4, baseY - 7, 8, 2);
    ctx.fillStyle = '#b86c49';
    ctx.fillRect(cx - 4, baseY - 7, 8, 1);

    // Front leg & stretcher
    ctx.fillStyle = '#2d1610';
    ctx.fillRect(frontX, baseY - 5, 2, 5);
    ctx.fillStyle = '#562c1e';
    ctx.fillRect(frontX + (facing === 'right' ? 0 : 1), baseY - 5, 1, 4);
    ctx.fillStyle = '#3d1e14';
    ctx.fillRect(cx - 3, baseY - 3, 6, 1);
  }
}

function drawStardewTeaTable(
  ctx: CanvasRenderingContext2D,
  timeSec = 0,
  nearTable = false
) {
  const { cx, baseY } = TEA_CABIN_TEA_SET.table; // 204, 146
  const w = 26;
  const h = 15;
  const left = cx - Math.floor(w / 2); // 191
  const top = baseY - h - 4; // 127

  // Floor shadow
  ctx.fillStyle = 'rgba(20, 10, 6, 0.30)';
  ctx.fillRect(left + 1, baseY - 2, w - 2, 4);

  // Four carved legs
  ctx.fillStyle = '#2d1610';
  ctx.fillRect(left + 1, baseY - 7, 3, 7);
  ctx.fillRect(left + w - 4, baseY - 7, 3, 7);
  ctx.fillStyle = '#562c1e';
  ctx.fillRect(left + 2, baseY - 7, 1, 6);
  ctx.fillRect(left + w - 3, baseY - 7, 1, 6);

  // Table apron
  ctx.fillStyle = '#2d1610';
  ctx.fillRect(left + 2, baseY - 9, w - 4, 4);
  ctx.fillStyle = '#562c1e';
  ctx.fillRect(left + 3, baseY - 8, w - 6, 2);

  // Tabletop outer outline
  ctx.fillStyle = '#2d1610';
  ctx.fillRect(left, top, w, 11);

  // Mahogany tabletop surface
  ctx.fillStyle = '#7a3f29';
  ctx.fillRect(left + 1, top + 1, w - 2, 9);
  // Top bevel highlight
  ctx.fillStyle = '#9c5638';
  ctx.fillRect(left + 1, top + 1, w - 2, 2);
  ctx.fillStyle = '#b46948';
  ctx.fillRect(left + 2, top + 1, w - 4, 1);

  // Woven linen tea runner in center
  ctx.fillStyle = '#d9c398';
  ctx.fillRect(cx - 6, top + 2, 12, 7);
  ctx.fillStyle = '#efe0be';
  ctx.fillRect(cx - 5, top + 3, 10, 5);

  // Celadon porcelain teapot
  ctx.fillStyle = '#2f4b4b';
  ctx.fillRect(cx - 4, top + 2, 5, 5);
  ctx.fillStyle = '#5b8a8a';
  ctx.fillRect(cx - 3, top + 3, 3, 3);
  ctx.fillStyle = '#8cbab6'; // lid & highlight
  ctx.fillRect(cx - 3, top + 2, 2, 1);
  // Teapot spout
  ctx.fillStyle = '#5b8a8a';
  ctx.fillRect(cx - 5, top + 4, 1, 1);

  // Two tiny porcelain teacups with warm tea
  ctx.fillStyle = '#e8f0ec';
  ctx.fillRect(cx + 2, top + 3, 2, 2);
  ctx.fillRect(cx + 1, top + 6, 2, 2);
  ctx.fillStyle = '#8a5a36';
  ctx.fillRect(cx + 2, top + 3, 1, 1);
  ctx.fillRect(cx + 1, top + 6, 1, 1);

  if (nearTable) {
    drawPromptBubble(ctx, cx, top - 8, timeSec);
  }
}

function drawCabinAmbientLight(ctx: CanvasRenderingContext2D, cabin: CabinState) {
  ctx.save();
  const ambientGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  if (cabin.timeOfDay === 'morning') {
    ambientGrad.addColorStop(0, 'rgba(255, 248, 215, 0.12)');
    ambientGrad.addColorStop(1, 'rgba(210, 235, 255, 0.04)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (cabin.timeOfDay === 'afternoon') {
    ambientGrad.addColorStop(0, 'rgba(255, 240, 185, 0.08)');
    ambientGrad.addColorStop(1, 'rgba(255, 220, 160, 0.02)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else if (cabin.timeOfDay === 'sunset') {
    ambientGrad.addColorStop(0, 'rgba(255, 148, 66, 0.24)');
    ambientGrad.addColorStop(0.6, 'rgba(235, 108, 48, 0.20)');
    ambientGrad.addColorStop(1, 'rgba(165, 62, 42, 0.22)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else {
    ambientGrad.addColorStop(0, 'rgba(18, 26, 64, 0.46)');
    ambientGrad.addColorStop(1, 'rgba(10, 14, 38, 0.62)');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  if (cabin.weather === 'rainy' && cabin.timeOfDay !== 'night') {
    ctx.fillStyle = 'rgba(72, 104, 145, 0.14)';
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
  ctx.restore();
}

export function renderTeaCabinScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  cabin: CabinState,
  particles: Particle[],
  timeSec: number,
  nearWindow = false,
  nearStairs = false,
  nearClock = false,
  clockChimeTimer = 0,
  nearFireplace = false,
  nearScreen = false,
  nearTeaTable = false,
  nearMasterChair = false
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawFloorAndWalls(ctx);
  drawStardewHearthRug(ctx);
  drawWindowFloorLight(ctx, cabin);
  drawFireplaceFloorGlow(ctx, cabin, timeSec);
  drawDoubleCasementWindow(ctx, cabin, timeSec, nearWindow);
  drawSouthExitDoorMat(ctx, 1, timeSec);

  const depthDrawables: Array<{ y: number; draw: () => void }> = [
    {
      y: 2.69,
      draw: () => drawStardewCornerClock(ctx, cabin, timeSec, nearClock, clockChimeTimer),
    },
    {
      y: 2.81,
      draw: () => drawStardewFireplace(ctx, cabin, timeSec, nearFireplace),
    },
    {
      y: 7.15,
      draw: () => drawStardewUpstairsStaircase(ctx, timeSec, nearStairs),
    },
    {
      y: TEA_CABIN_SCREEN.sortY,
      draw: () => drawStardewChineseScreen(ctx, timeSec, nearScreen),
    },
    {
      y: TEA_CABIN_TEA_SET.chairTop.sortY,
      draw: () =>
        drawStardewWoodenChair(
          ctx,
          TEA_CABIN_TEA_SET.chairTop.cx,
          TEA_CABIN_TEA_SET.chairTop.baseY,
          'down',
          timeSec,
          nearMasterChair
        ),
    },
    {
      y: TEA_CABIN_TEA_SET.chairLeft.sortY,
      draw: () =>
        drawStardewWoodenChair(
          ctx,
          TEA_CABIN_TEA_SET.chairLeft.cx,
          TEA_CABIN_TEA_SET.chairLeft.baseY,
          'right'
        ),
    },
    {
      y: TEA_CABIN_TEA_SET.table.sortY,
      draw: () => drawStardewTeaTable(ctx, timeSec, nearTeaTable),
    },
    {
      y: TEA_CABIN_TEA_SET.chairRight.sortY,
      draw: () =>
        drawStardewWoodenChair(
          ctx,
          TEA_CABIN_TEA_SET.chairRight.cx,
          TEA_CABIN_TEA_SET.chairRight.baseY,
          'left'
        ),
    },
    {
      y: player.y,
      draw: () => drawPlayer(ctx, player, timeSec, 0),
    },
  ];
  depthDrawables.sort((a, b) => a.y - b.y);
  for (const item of depthDrawables) {
    item.draw();
  }

  drawSouthExitDoorFrame(ctx, 1, timeSec, false);
  drawParticles(ctx, particles);
  drawCabinAmbientLight(ctx, cabin);
}

export function renderTeaCabin2FScene(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  cabin: CabinState,
  particles: Particle[],
  timeSec: number,
  nearStairs = false
) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  drawFloorAndWalls(ctx);

  // Subtle 2F loft timber wall beams flanking the centered attic casement window
  for (const bx of [32, 218]) {
    px(ctx, bx, 4, 6, 32, '#4A2411');
    px(ctx, bx + 1, 5, 4, 30, '#8B4921');
    px(ctx, bx + 1, 5, 2, 29, '#B6703B');
  }

  // Centered 2F double-casement window reflecting the exact same unified world weather & time
  drawWindowFloorLight(ctx, cabin, 128);
  drawDoubleCasementWindow(ctx, cabin, timeSec, false, 128);

  if (player.y < 7.15) {
    drawPlayer(ctx, player, timeSec, 0);
    drawStardewDownstairsStairwell(ctx, timeSec, nearStairs);
  } else {
    drawStardewDownstairsStairwell(ctx, timeSec, nearStairs);
    drawPlayer(ctx, player, timeSec, 0);
  }

  drawParticles(ctx, particles);
  drawCabinAmbientLight(ctx, cabin);
}
