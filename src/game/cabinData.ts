import {
  ColliderRect,
  FurnitureId,
  FurnitureItem,
  NpcState,
  TimeOfDay,
  TvChannel,
  WeatherType,
} from './types';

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
  花城: '/assets/huacheng_portrait.png',
};

export function resolveNpcPortrait(
  npc: Pick<NpcState, 'id' | 'name' | 'portrait'>
): string | undefined {
  return npc.portrait ?? NPC_PORTRAIT_MAP[npc.id] ?? NPC_PORTRAIT_MAP[npc.name];
}

export const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: '清晨微光',
  afternoon: '暖阳午后',
  sunset: '橘色黄昏',
  night: '星夜壁炉',
};

export const TIME_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'sunset', 'night'];

export const WEATHER_LABELS: Record<WeatherType, string> = {
  sunny: '晴朗',
  breezy: '微风',
  rainy: '细雨',
};

export const WEATHER_ORDER: WeatherType[] = ['sunny', 'breezy', 'rainy'];

export const TV_CHANNEL_ORDER: TvChannel[] = ['weather', 'cooking', 'tips', 'off'];

export const TV_MESSAGES: Record<Exclude<TvChannel, 'off'>, { speaker: string; text: string }> = {
  weather: {
    speaker: '电视 · 天气预报',
    text: '“明天山谷依然是晴朗温暖的好天气，微风轻拂，很适合晒被子或去林间散步哦！”',
  },
  cooking: {
    speaker: '电视 · 酱料女皇',
    text: '“今天分享蜂蜜烤南瓜派：把金黄南瓜泥拌入肉桂与野花蜜，烤到屋子飘满甜香！”',
  },
  tips: {
    speaker: '电视 · 离地生活',
    text: '“生活小贴士：经常给室内的向日葵和绿植浇水，木屋的空气会一直清新明亮。”',
  },
};

export const BOOK_ENTRIES = [
  '《星露谷木屋手记》：“最好的日子，就是听着壁炉木柴噼啪作响，手里捧着一杯热茶。”',
  '《山谷四季植物志》：“向日葵总是追随着窗边的阳光，记得每天看一看它的叶片。”',
  '《暖心家常食谱》：“一锅热腾腾的南瓜浓汤配上刚出炉的黄油面包，能治愈所有疲惫。”',
  '《橘猫观察日记》：“阿橘最喜欢趴在壁炉旁的软垫上打盹，顺毛摸三下就会发出咕噜声。”',
];

export const CABIN_DOOR = {
  x: 8.0,
  y: 10.85,
  interactX: 8.0,
  interactY: 10.45,
  interactRadius: 1.4,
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

export interface GameClockInfo {
  hour24: number;
  minute: number;
  hour12: number;
  period: string;
  formatted: string;
  isMidnight: boolean;
  hourAngle: number;
  minuteAngle: number;
}

export function getGameClockInfo(dayProgress: number): GameClockInfo {
  const dp = ((dayProgress % 1) + 1) % 1;
  // 20-hour Stardew day: 06:00 (dp=0) -> 02:00 next day (dp=1), stepped in 10-minute increments
  const rawMinutes = dp * 20 * 60;
  const snapped10Min = Math.floor(rawMinutes / 10) * 10;
  const absMinutes = (6 * 60 + snapped10Min) % (24 * 60);
  const hour24 = Math.floor(absMinutes / 60);
  const minute = absMinutes % 60;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  let period = '上午';
  if (hour24 === 0 && minute === 0) {
    period = '午夜';
  } else if (hour24 < 6) {
    period = '凌晨';
  } else if (hour24 < 12) {
    period = '上午';
  } else if (hour24 < 18) {
    period = '下午';
  } else {
    period = '晚上';
  }

  const mm = minute < 10 ? `0${minute}` : `${minute}`;
  const formatted = `${period} ${hour12}:${mm}`;
  const isMidnight = hour24 === 0 && minute === 0;

  const minuteAngle = (minute / 60) * Math.PI * 2 - Math.PI / 2;
  const hourAngle = (((hour24 % 12) + minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;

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
  // North wall boundary
  { x: 0, y: 0, w: 16, h: 2.25 },
  // Left wall boundary
  { x: 0, y: 0, w: 0.95, h: 12 },
  // Right wall boundary
  { x: 15.05, y: 0, w: 0.95, h: 12 },
  // South wall boundary
  { x: 0, y: 10.85, w: 16, h: 1.15 },
];

export const TEA_CABIN_COLLIDERS: ColliderRect[] = [
  ...WALL_COLLIDERS,
  // Front-left wooden staircase body & balustrade
  { x: 1.0, y: 7.05, w: 2.18, h: 3.7 },
  // Stone & brick fireplace left of corner clock
  { x: 9.75, y: 2.05, w: 2.95, h: 0.78 },
  // Top-right corner mantel/pedestal clock
  { x: 13.35, y: 2.05, w: 1.5, h: 0.72 },
  // Center Chinese classical folding screen (horizontal, facing entrance)
  { x: 6.45, y: 6.7, w: 3.1, h: 0.6 },
  // Lower-right tea table & three wooden chairs
  { x: 11.95, y: 8.45, w: 1.6, h: 0.75 },
  { x: 11.0, y: 8.65, w: 0.75, h: 0.55 },
  { x: 13.75, y: 8.65, w: 0.75, h: 0.55 },
  { x: 12.35, y: 7.75, w: 0.8, h: 0.55 },
];

export const COURTYARD_COLLIDERS: ColliderRect[] = [
  // North cabin facade & pine trees
  { x: 0, y: 0, w: 16, h: 3.35 },
  // Left maple & forest border
  { x: 0, y: 0, w: 1.45, h: 12 },
  // Right forest border
  { x: 14.55, y: 0, w: 1.45, h: 12 },
  // South boundary hedges/fence (leaving path end walkable down to y=10.9)
  { x: 0, y: 11.1, w: 16, h: 0.9 },
  // Ancient stone lantern (center-left)
  { x: 3.7, y: 5.55, w: 1.0, h: 0.85 },
  // Red maple tree trunk (right)
  { x: 11.7, y: 4.5, w: 1.2, h: 1.1 },
];

export const BLANK_MAP_COLLIDERS: ColliderRect[] = [
  { x: 0, y: 0, w: 16, h: 1.55 },
  { x: 0, y: 0, w: 0.55, h: 12 },
  { x: 15.45, y: 0, w: 0.55, h: 12 },
  { x: 0, y: 11.45, w: 16, h: 0.55 },
];

export type CourtyardInteractId = 'cabin_door' | 'stone_lantern' | 'red_butterfly' | 'south_gate';

export interface CourtyardInteractSpot {
  id: CourtyardInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const COURTYARD_INTERACTABLES: CourtyardInteractSpot[] = [
  { id: 'cabin_door', x: 8.0, y: 3.55, radius: 1.3, promptYOffset: -24 },
  { id: 'stone_lantern', x: 4.2, y: 6.1, radius: 1.35, promptYOffset: -26 },
  { id: 'red_butterfly', x: 12.1, y: 6.9, radius: 1.45, promptYOffset: -24 },
  { id: 'south_gate', x: 8.0, y: 10.7, radius: 1.35, promptYOffset: -20 },
];

export const FURNITURE_ITEMS: FurnitureItem[] = [];

export function getFurnitureById(id: FurnitureId): FurnitureItem | undefined {
  return FURNITURE_ITEMS.find((item) => item.id === id);
}
