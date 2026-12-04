import { ColliderRect, NpcState, OutfitId, TimeOfDay, WeatherType } from './types';

export const TILE_SIZE = 16;
export const MAP_COLS = 16;
export const MAP_ROWS = 12;
export const VIRTUAL_WIDTH = MAP_COLS * TILE_SIZE; // 256
export const VIRTUAL_HEIGHT = MAP_ROWS * TILE_SIZE; // 192

export const VALLEY_WIDTH = 512;
export const VALLEY_HEIGHT = 384;

export const PLAYER_PORTRAIT_PATH = '/assets/player_portrait.png';

export const NPC_PORTRAIT_MAP: Record<string, string> = {
  cabin_npc: '/assets/huacheng_portrait.png',
};

export function resolveNpcPortrait(npc: Pick<NpcState, 'id' | 'portrait'>): string | undefined {
  return npc.portrait ?? NPC_PORTRAIT_MAP[npc.id];
}

export const TIME_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'sunset', 'night'];

export const WEATHER_ORDER: WeatherType[] = ['sunny', 'breezy', 'rainy'];

export const CABIN_DOOR = {
  x: 8.0,
  y: 11.0,
  interactX: 8.0,
  interactY: 10.45,
  interactRadius: 1.35,
} as const;

export const TEA_CABIN_WINDOW = {
  x: 4.0,
  y: 1.4,
  interactX: 4.0,
  interactY: 2.75,
  interactRadius: 1.35,
} as const;

export const TEA_CABIN_STAIRS = {
  x: 2.15,
  y: 8.95,
  interactX: 3.75,
  interactY: 9.85,
  interactRadius: 1.45,
} as const;

export const TEA_CABIN_CLOCK = {
  cx: 225,
  baseY: 43,
  interactX: 13.9,
  interactY: 3.15,
  interactRadius: 1.45,
} as const;

export const TEA_CABIN_FIREPLACE = {
  cx: 179,
  baseY: 45,
  interactX: 11.19,
  interactY: 3.35,
  interactRadius: 1.55,
} as const;

export const TEA_CABIN_SHELF = {
  cx: 123,
  baseY: 44,
  sortY: 2.75,
  interactX: 7.7,
  interactY: 3.3,
  interactRadius: 1.45,
} as const;

export const TEA_CABIN_2F_READING_NOOK = {
  cx: 36,
  baseY: 45,
  sortY: 2.81,
  matX: 20,
  matY: 48,
  matW: 48,
  matH: 28,
  interactX: 3.1,
  interactY: 3.85,
  interactRadius: 1.65,
} as const;

export const TEA_CABIN_2F_CAT = {
  cx: 76,
  baseY: 60,
  sortY: 3.75,
  interactX: 4.75,
  interactY: 4.35,
  interactRadius: 1.25,
  proximityRadius: 1.95,
} as const;

export const TEA_CABIN_2F_BED_RUG = {
  x: 161,
  y: 38,
  w: 76,
  h: 37,
} as const;

export const TEA_CABIN_2F_FLOOR_LAMP = {
  cx: 167,
  baseY: 46,
  sortY: 2.88,
  interactX: 10.45,
  interactY: 3.55,
  interactRadius: 1.25,
} as const;

export const TEA_CABIN_2F_NIGHTSTAND = {
  cx: 182,
  baseY: 46,
  sortY: 2.88,
  interactX: 11.35,
  interactY: 3.55,
  interactRadius: 1.2,
} as const;

export const TEA_CABIN_2F_BED = {
  cx: 214,
  baseY: 65,
  w: 44,
  topY: 16,
  sortY: 4.06,
  interactX: 12.25,
  interactY: 4.15,
  walkX: 11.45,
  walkY: 3.85,
  interactRadius: 1.75,
} as const;

export const OUTFIT_LIST: readonly OutfitId[] = ['teal', 'crimson', 'ivory', 'indigo'] as const;

export const OUTFIT_META: Record<
  OutfitId,
  { name: string; scent: string; mirrorDesc: string }
> = {
  teal: {
    name: '青瓷旗袍',
    scent: '淡淡的松烟与茶花清气',
    mirrorDesc: '一袭清雅青瓷色旗袍，发间丝绦轻垂，宛如雨后春山。',
  },
  crimson: {
    name: '朱砂云纹裙',
    scent: '温润的沉香与红梅余韵',
    mirrorDesc: '一袭明艳朱砂红绣云纹裙，衬得眉目生辉，暖意融融。',
  },
  ivory: {
    name: '月白素纱裳',
    scent: '晒过秋阳般的皂角与白兰香',
    mirrorDesc: '一袭月白素纱长裙，配以浅青丝带，飘逸如林间轻雾。',
  },
  indigo: {
    name: '黛青茶叙衫',
    scent: '陈年普洱与雪松木盒的静气',
    mirrorDesc: '一袭沉静黛青茶叙常服，端庄雅致，最宜静坐品茗。',
  },
};

export const TEA_CABIN_2F_DRESSING_RUG = {
  x: 148,
  y: 112,
  w: 90,
  h: 60,
} as const;

export const TEA_CABIN_2F_CLOTHES_RACK = {
  cx: 158,
  baseY: 118,
  sortY: 7.38,
  interactX: 9.9,
  interactY: 7.95,
  interactRadius: 1.25,
} as const;

export const TEA_CABIN_2F_WARDROBE = {
  cx: 187,
  baseY: 116,
  sortY: 7.25,
  interactX: 11.7,
  interactY: 7.85,
  interactRadius: 1.35,
} as const;

export const TEA_CABIN_2F_MIRROR = {
  cx: 160,
  baseY: 156,
  sortY: 9.75,
  interactX: 10.95,
  interactY: 9.6,
  interactRadius: 1.25,
} as const;

export const TEA_CABIN_2F_CURTAIN = {
  x: 205,
  topY: 118,
  baseY: 156,
  w: 33,
  sortY: 9.75,
  interiorSortY: 8.45,
  interactX: 13.85,
  interactY: 9.85,
  walkX: 13.85,
  walkY: 10.25,
  interactRadius: 1.48,
} as const;

export const TEA_CABIN_2F_DRESSING_CURTAIN_BARRIER: ColliderRect = {
  x: 13.08,
  y: 9.45,
  w: 1.92,
  h: 0.35,
};

export const TEA_CABIN_SCREEN = {
  cx: 128,
  baseY: 116,
  sortY: 7.25,
  interactX: 8.0,
  interactY: 7.75,
  interactRadius: 1.5,
} as const;

export const TEA_CABIN_TEA_SET = {
  table: {
    cx: 204,
    baseY: 146,
    sortY: 9.12,
    interactX: 12.75,
    interactY: 9.65,
    interactRadius: 1.35,
  },
  chairLeft: { cx: 182, baseY: 146, sortY: 9.12 },
  chairRight: { cx: 226, baseY: 146, sortY: 9.12 },
  chairTop: {
    cx: 204,
    baseY: 132,
    sortY: 8.25,
    interactX: 12.75,
    interactY: 7.45,
    interactRadius: 1.2,
  },
} as const;

export type TeaCabinPlantId = 'bamboo' | 'camellia' | 'orchid';

export interface TeaCabinPlantItem {
  id: TeaCabinPlantId;
  cx: number;
  baseY: number;
  sortY: number;
  interactX: number;
  interactY: number;
  interactRadius: number;
  description: string;
}

export const TEA_CABIN_PLANTS: readonly TeaCabinPlantItem[] = [
  {
    id: 'bamboo',
    cx: 104,
    baseY: 171,
    sortY: 10.69,
    interactX: 6.5,
    interactY: 9.85,
    interactRadius: 1.15,
    description: '青花瓷高盆里栽着一株翠竹，竹节清雅挺拔，叶片在茶屋微光下泛着温润的绿意。',
  },
  {
    id: 'camellia',
    cx: 223,
    baseY: 170,
    sortY: 10.625,
    interactX: 13.9,
    interactY: 9.95,
    interactRadius: 1.1,
    description: '紫砂六方盆中的重瓣山茶开得正盛，绯红花瓣层层叠叠，衬得油亮绿叶愈发浓翠。',
  },
  {
    id: 'orchid',
    cx: 205,
    baseY: 171,
    sortY: 10.69,
    interactX: 12.8,
    interactY: 9.95,
    interactRadius: 1.05,
    description: '素烧浅盆里养着一丛素心春兰，长叶舒展如带，淡雅花穗正散发着清幽茶香般的兰韵。',
  },
] as const;

export interface GameClockInfo {
  hour24: number;
  minute: number;
  hour12: number;
  period: '上午' | '下午' | '凌晨';
  formatted: string;
  isMidnight: boolean;
  hourAngle: number;
  minuteAngle: number;
}

export function getGameClockInfo(dayProgress: number): GameClockInfo {
  const normalized = ((dayProgress % 1) + 1) % 1;
  // Stardew 20-hour day cycle: 06:00 AM -> 02:00 AM (1200 game minutes)
  const totalMinutesFromSixAm = normalized * 1200;
  const totalMinutes = (360 + Math.floor(totalMinutesFromSixAm)) % 1440;
  const hour24 = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const period: GameClockInfo['period'] =
    hour24 < 6 ? '凌晨' : hour24 < 12 ? '上午' : '下午';
  const formatted = `${period} ${hour12}:${String(minute).padStart(2, '0')}`;
  const isMidnight = hour24 === 0 && minute < 5;

  const smoothMinutes = (360 + totalMinutesFromSixAm) % 1440;
  const minuteAngle = ((smoothMinutes % 60) / 60) * Math.PI * 2 - Math.PI / 2;
  const hourAngle = (((smoothMinutes / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2;

  return {
    hour24,
    minute,
    hour12,
    period,
    formatted,
    isMidnight,
    hourAngle,
    minuteAngle,
  };
}

export const WALL_COLLIDERS: ColliderRect[] = [
  // North wall
  { x: 0, y: 0, w: MAP_COLS, h: 2.25 },
  // South wall
  { x: 0, y: 10.88, w: MAP_COLS, h: 1.12 },
  // West wall
  { x: 0, y: 0, w: 1.0, h: MAP_ROWS },
  // East wall
  { x: 15.0, y: 0, w: 1.0, h: MAP_ROWS },
];

export const TEA_CABIN_COLLIDERS: ColliderRect[] = [
  ...WALL_COLLIDERS,
  // Front-left staircase to/from 2F (x: 17..51px, y: 112..173px)
  { x: 1.0, y: 7.05, w: 2.18, h: 3.7 },
  // North wall wooden moon-shaped tea display shelf (left of fireplace)
  { x: 6.45, y: 2.05, w: 2.5, h: 0.78 },
  // Center-right wall stone fireplace
  { x: 9.75, y: 2.05, w: 2.95, h: 0.78 },
  // Top-right corner mantel/pedestal clock
  { x: 13.35, y: 2.05, w: 1.5, h: 0.72 },
  // Center Chinese classical folding screen
  { x: 6.45, y: 6.7, w: 3.1, h: 0.6 },
  // Lower-right tea table & three wooden chairs
  { x: 11.95, y: 8.45, w: 1.6, h: 0.75 },
  { x: 11.0, y: 8.65, w: 0.75, h: 0.55 },
  { x: 13.75, y: 8.65, w: 0.75, h: 0.55 },
  { x: 12.35, y: 7.75, w: 0.8, h: 0.55 },
  // Potted plants: bamboo (left of south door), camellia & orchid (bottom-right corner)
  { x: 6.1, y: 10.18, w: 0.8, h: 0.55 },
  { x: 13.5, y: 10.15, w: 0.85, h: 0.52 },
  { x: 12.38, y: 10.22, w: 0.85, h: 0.5 },
];

export const TEA_CABIN_2F_COLLIDERS: ColliderRect[] = [
  ...WALL_COLLIDERS,
  // Front-left stairwell descending to 1F
  { x: 1.0, y: 7.05, w: 2.18, h: 3.7 },
  // Top-left reading nook simple wooden bookshelf & companion cat
  { x: 1.25, y: 2.05, w: 2.05, h: 0.85 },
  { x: 4.38, y: 3.38, w: 0.74, h: 0.48 },
  // Top-right bedroom area: floor lamp, wooden nightstand, and oak bed
  { x: 10.05, y: 2.25, w: 0.75, h: 0.65 },
  { x: 10.9, y: 2.25, w: 0.9, h: 0.65 },
  { x: 12.0, y: 2.05, w: 2.75, h: 2.02 },
  // Lower-right dressing area: wooden clothes rack
  { x: 9.35, y: 6.8, w: 1.05, h: 0.58 },
  // Lower-right dressing area: rosewood double-door wardrobe
  { x: 10.85, y: 6.5, w: 1.7, h: 0.75 },
  // Lower-right dressing area: standing cheval mirror
  { x: 9.55, y: 9.25, w: 0.85, h: 0.5 },
  // Lower-right dressing area: curtain booth back wall & left wooden pillar
  { x: 12.85, y: 7.8, w: 2.15, h: 0.72 },
  { x: 12.8, y: 8.5, w: 0.3, h: 1.25 },
];

export const COURTYARD_COLLIDERS: ColliderRect[] = [
  // North cabin exterior & pines
  { x: 0, y: 0, w: MAP_COLS, h: 3.25 },
  // West & East map borders
  { x: 0, y: 0, w: 1.35, h: MAP_ROWS },
  { x: 14.65, y: 0, w: 1.35, h: MAP_ROWS },
  // South border fences (leaving central gate opening x: 6.75..9.25)
  { x: 0, y: 11.05, w: 6.75, h: 0.95 },
  { x: 9.25, y: 11.05, w: 6.75, h: 0.95 },
  { x: 6.75, y: 11.65, w: 2.5, h: 0.35 },
  // Stone lantern on left
  { x: 3.75, y: 5.5, w: 0.9, h: 0.65 },
  // Right red maple trunk
  { x: 11.8, y: 4.85, w: 0.85, h: 0.75 },
];

export const BLANK_MAP_COLLIDERS: ColliderRect[] = [...WALL_COLLIDERS];

export type CourtyardInteractId =
  | 'cabin_door'
  | 'stone_lantern'
  | 'red_butterfly'
  | 'south_gate';

export interface CourtyardInteractSpot {
  id: CourtyardInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const COURTYARD_INTERACTABLES: CourtyardInteractSpot[] = [
  {
    id: 'cabin_door',
    x: 8.0,
    y: 3.65,
    radius: 1.35,
    promptYOffset: -22,
  },
  {
    id: 'stone_lantern',
    x: 4.2,
    y: 6.45,
    radius: 1.35,
    promptYOffset: -34,
  },
  {
    id: 'red_butterfly',
    x: 12.1,
    y: 7.2,
    radius: 1.35,
    promptYOffset: -28,
  },
  {
    id: 'south_gate',
    x: 8.0,
    y: 11.1,
    radius: 1.35,
    promptYOffset: -22,
  },
];
