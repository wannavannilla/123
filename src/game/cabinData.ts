import { CabinState, ClockTimeOfDay, Direction, PlayerState } from './types';

export const VIRTUAL_WIDTH = 256;
export const VIRTUAL_HEIGHT = 224;
export const TILE_SIZE = 16;

export const MAP_COLS = 16; // 256 / 16
export const MAP_ROWS = 14; // 224 / 16

export const INITIAL_CABIN_STATE: CabinState = {
  fireplaceLit: false,
  lampOn: false,
  windowOpen: false,
  bedTidied: false,
  teaWarm: true,
  bookRead: false,
  timeOfDay: 'sunset',
  weather: 'sunny',
};

export const TIME_ORDER: ClockTimeOfDay[] = ['morning', 'noon', 'sunset', 'night'];

export const INITIAL_PLAYER_STATE: PlayerState = {
  x: 11.2,
  y: 7.5,
  dir: 'down',
  moving: false,
  animTime: 0,
  sitting: false,
};

export interface ColliderRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const CABIN_COLLIDERS: ColliderRect[] = [
  // Top-left bed
  { x: 1.0, y: 2.35, w: 2.85, h: 2.85 },
  // Left nightstand
  { x: 1.0, y: 5.55, w: 1.35, h: 1.15 },
  // Center-left fireplace
  { x: 5.4, y: 2.25, w: 3.1, h: 1.45 },
  // Upper-right bookshelf
  { x: 12.15, y: 2.25, w: 2.8, h: 1.4 },
  // Center-right tea table
  { x: 9.75, y: 6.45, w: 2.55, h: 1.45 },
  // Lower-left potted plant
  { x: 1.15, y: 9.95, w: 1.15, h: 1.2 },
  // Lower-right storage chest
  { x: 12.85, y: 9.95, w: 1.85, h: 1.25 },
];

export const TEA_CABIN_STAIRS = {
  x: 1.15,
  y: 2.55,
  w: 2.65,
  h: 4.35,
  interactX: 4.15,
  interactY: 4.75,
  interactRadius: 1.25,
} as const;

export const TEA_CABIN_2F_STAIRS = {
  x: 1.15,
  y: 2.55,
  w: 2.65,
  h: 4.35,
  interactX: 4.15,
  interactY: 4.75,
  interactRadius: 1.25,
} as const;

export const TEA_CABIN_WINDOW = {
  cx: 128,
  topY: 16,
  w: 36,
  h: 22,
  interactX: 8.0,
  interactY: 3.35,
  interactRadius: 1.45,
} as const;

export const TEA_CABIN_CLOCK = {
  cx: 226,
  baseY: 46,
  interactX: 14.1,
  interactY: 3.35,
  interactRadius: 1.35,
} as const;

export const TEA_CABIN_FIREPLACE = {
  cx: 180,
  baseY: 46,
  interactX: 11.25,
  interactY: 3.45,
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

export interface TeaCabinPlantItem {
  id: 'bamboo' | 'camellia' | 'orchid';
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
    cx: 242,
    baseY: 154,
    sortY: 9.62,
    interactX: 14.6,
    interactY: 9.7,
    interactRadius: 1.25,
    description: '青花瓷高盆里栽着一株翠竹，竹节分明，叶片在室内微光下泛着温润的绿意。',
  },
  {
    id: 'camellia',
    cx: 228,
    baseY: 165,
    sortY: 10.31,
    interactX: 14.0,
    interactY: 10.2,
    interactRadius: 1.25,
    description: '紫砂陶盆中的重瓣山茶开得正盛，绯红花瓣层层叠叠，衬得绿叶愈发浓翠。',
  },
  {
    id: 'orchid',
    cx: 243,
    baseY: 168,
    sortY: 10.5,
    interactX: 14.7,
    interactY: 10.4,
    interactRadius: 1.25,
    description: '粗陶浅盆里养着一丛素心兰，剑叶舒展，淡雅花穗正散发着清幽香气。',
  },
] as const;

export interface GameClockInfo {
  hour24: number;
  minute: number;
  formattedTime: string;
  periodLabel: string;
  timeOfDay: ClockTimeOfDay;
}

export function getGameClockInfo(gameMinutes: number): GameClockInfo {
  const normalized = ((Math.floor(gameMinutes) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const formattedTime = `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  let timeOfDay: ClockTimeOfDay = 'morning';
  let periodLabel = '清晨';

  if (hour24 >= 6 && hour24 < 11) {
    timeOfDay = 'morning';
    periodLabel = '清晨';
  } else if (hour24 >= 11 && hour24 < 16) {
    timeOfDay = 'noon';
    periodLabel = '正午';
  } else if (hour24 >= 16 && hour24 < 19) {
    timeOfDay = 'sunset';
    periodLabel = '黄昏';
  } else {
    timeOfDay = 'night';
    periodLabel = '夜晚';
  }

  return {
    hour24,
    minute,
    formattedTime,
    periodLabel,
    timeOfDay,
  };
}

export const TEA_CABIN_COLLIDERS: ColliderRect[] = [
  // Left wall staircase to 2F
  { x: 1.0, y: 2.35, w: 2.8, h: 4.55 },
  // Center-right wall stone fireplace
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
  // Lower-right decorative potted plants (bamboo, camellia, orchid)
  { x: 14.75, y: 9.25, w: 0.7, h: 0.55 },
  { x: 13.9, y: 9.95, w: 0.7, h: 0.5 },
  { x: 14.8, y: 10.15, w: 0.7, h: 0.5 },
];

export const COURTYARD_COLLIDERS: ColliderRect[] = [
  // Cabin house exterior body & porch
  { x: 3.8, y: 0.0, w: 8.4, h: 5.55 },
  // Front-left porch flower box
  { x: 4.55, y: 5.3, w: 2.05, h: 0.7 },
  // Front-right porch flower box
  { x: 9.4, y: 5.3, w: 2.05, h: 0.7 },
  // Left apple tree trunk
  { x: 1.75, y: 3.3, w: 1.25, h: 1.15 },
  // Right cherry blossom tree trunk
  { x: 13.0, y: 3.55, w: 1.25, h: 1.15 },
  // Stone well on right
  { x: 12.15, y: 6.85, w: 2.15, h: 1.6 },
  // Garden raised vegetable plot on left
  { x: 1.45, y: 7.65, w: 3.7, h: 2.4 },
  // Wooden bench near bottom-right pond
  { x: 11.2, y: 10.1, w: 2.45, h: 0.9 },
];

export const TEA_CABIN_2F_COLLIDERS: ColliderRect[] = [
  // Left wall staircase down to 1F
  { x: 1.0, y: 2.35, w: 2.8, h: 4.55 },
];

export interface InteractiveZone {
  id:
    | 'bed'
    | 'fireplace'
    | 'bookshelf'
    | 'tea_table'
    | 'window'
    | 'lamp'
    | 'plant'
    | 'chest'
    | 'door';
  label: string;
  x: number;
  y: number;
  radius: number;
  faceDir: Direction;
}

export const INTERACTIVE_ZONES: InteractiveZone[] = [
  {
    id: 'bed',
    label: '温暖木床',
    x: 4.2,
    y: 3.8,
    radius: 1.25,
    faceDir: 'left',
  },
  {
    id: 'lamp',
    label: '黄铜床头灯',
    x: 2.75,
    y: 6.1,
    radius: 1.15,
    faceDir: 'left',
  },
  {
    id: 'fireplace',
    label: '红砖壁炉',
    x: 6.95,
    y: 4.15,
    radius: 1.45,
    faceDir: 'up',
  },
  {
    id: 'window',
    label: '木格窗棂',
    x: 10.35,
    y: 3.85,
    radius: 1.35,
    faceDir: 'up',
  },
  {
    id: 'bookshelf',
    label: '橡木书架',
    x: 13.5,
    y: 4.1,
    radius: 1.35,
    faceDir: 'up',
  },
  {
    id: 'tea_table',
    label: '原木茶桌',
    x: 11.0,
    y: 8.35,
    radius: 1.45,
    faceDir: 'up',
  },
  {
    id: 'plant',
    label: '龟背竹盆栽',
    x: 2.65,
    y: 10.45,
    radius: 1.25,
    faceDir: 'left',
  },
  {
    id: 'chest',
    label: '旧木收纳箱',
    x: 13.7,
    y: 9.5,
    radius: 1.35,
    faceDir: 'down',
  },
  {
    id: 'door',
    label: '木屋大门',
    x: 8.0,
    y: 11.75,
    radius: 1.35,
    faceDir: 'down',
  },
];
