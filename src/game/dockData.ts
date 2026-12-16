import { ColliderRect } from './types';
import { MAP_COLS, MAP_ROWS, PastureFishEntry } from './cabinData';

// ---------------------------------------------------------------------------
// Dock (船坞) — 256x192 (16x12 tiles), east of street_east
// ---------------------------------------------------------------------------

export const DOCK_COLLIDERS: ColliderRect[] = [
  // North treeline & rocky seawall
  { x: 0, y: 0, w: MAP_COLS, h: 3.1 },
  // West border leaving lane opening (y: 4.15..9.45) back to street_east
  { x: 0, y: 0, w: 0.65, h: 4.15 },
  { x: 0, y: 9.45, w: 0.65, h: 2.55 },
  // Boatyard workshop shed (top-left shore)
  { x: 1.4, y: 2.9, w: 3.6, h: 1.45 },
  // Tung oil barrels & rope pile beside shed
  { x: 5.1, y: 3.15, w: 1.1, h: 0.95 },
  // Shore-side damaged / repaired boat hull area (south-left shallows)
  { x: 2.2, y: 8.65, w: 3.4, h: 1.45 },
  // Open water around the pier (pier deck is x: 6.2..13.8, y: 5.55..7.55)
  // North water (east of shore x=7.0)
  { x: 7.0, y: 3.0, w: 9.0, h: 2.55 },
  // South water (east of shore x=7.0)
  { x: 7.0, y: 7.55, w: 9.0, h: 4.45 },
  // East water beyond pier tip
  { x: 13.85, y: 5.4, w: 2.15, h: 2.3 },
  // South sandy shore boundary
  { x: 0, y: 10.65, w: 7.0, h: 1.35 },
  // Fishing lantern post on pier
  { x: 9.4, y: 5.35, w: 0.75, h: 0.65 },
];

export type DockInteractId =
  | 'west_street_east'
  | 'repair_boat'
  | 'jiaozhu_npc'
  | 'fishing_lantern'
  | 'dock_fishing_spot'
  | 'drift_bottle'
  | 'sea_market_ship';

export function isSeaMarketDay(dayCount: number): boolean {
  return dayCount > 0 && dayCount % 4 === 3;
}

export interface DockInteractSpot {
  id: DockInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const DOCK_INTERACTABLES: readonly DockInteractSpot[] = [
  {
    id: 'west_street_east',
    x: 0.85,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
  {
    id: 'repair_boat',
    x: 3.9,
    y: 8.25,
    radius: 1.55,
    promptYOffset: -28,
  },
  {
    id: 'jiaozhu_npc',
    x: 8.15,
    y: 5.85,
    radius: 1.55,
    promptYOffset: -30,
  },
  {
    id: 'fishing_lantern',
    x: 9.75,
    y: 6.25,
    radius: 1.25,
    promptYOffset: -28,
  },
  {
    id: 'dock_fishing_spot',
    x: 13.25,
    y: 6.55,
    radius: 1.45,
    promptYOffset: -26,
  },
  {
    id: 'drift_bottle',
    x: 6.45,
    y: 9.35,
    radius: 1.45,
    promptYOffset: -24,
  },
] as const;

/** 教主 appears at the dock every 3 days (Day 1, 4, 7, 10...) */
export function isJiaozhuDockDay(dayCount: number): boolean {
  const normalized = Math.max(1, Math.floor(dayCount || 1));
  return (normalized - 1) % 3 === 0;
}

export const DOCK_FISH_POOL: readonly PastureFishEntry[] = [
  {
    id: 'dock_silver_fish',
    name: '太湖银鱼',
    category: '鲜鱼',
    description: '通体晶莹剔透的细长银鱼，成群在木栈桥阴影下穿梭游动。',
    icon: '🐟',
    weight: 34,
    rarityLabel: '常见',
  },
  {
    id: 'dock_river_bass',
    name: '青背江鲈',
    category: '鲜鱼',
    description: '栖息在码头深水区的健硕江鲈，背脊泛着青灰光泽，咬钩十分有力。',
    icon: '🐠',
    weight: 26,
    rarityLabel: '常见',
  },
  {
    id: 'dock_blue_crab',
    name: '码头青蟹',
    category: '鲜鱼',
    description: '顺着木桩攀爬觅食的青壳河蟹，挥舞着一对饱满的大钳子。',
    icon: '🦀',
    weight: 20,
    rarityLabel: '稀有',
  },
  {
    id: 'dock_tide_puffer',
    name: '潮汐星鲀',
    category: '鲜鱼',
    description: '跟着海上潮汛游进港湾的小河豚，背上点缀着细碎的星点花纹。',
    icon: '🐡',
    weight: 13,
    rarityLabel: '稀有',
  },
  {
    id: 'dock_moon_pomfret',
    name: '月影金鲳',
    category: '鲜鱼',
    description: '来自海上之市航道深处的珍稀金鲳，鱼鳍如月光织成的薄纱般闪烁。',
    icon: '🐋',
    weight: 7,
    rarityLabel: '珍稀',
  },
] as const;

export interface DriftBottleLetter {
  title: string;
  body: string;
  bonusTea?: boolean;
}

export const DRIFT_BOTTLE_MESSAGES: readonly DriftBottleLetter[] = [
  {
    title: '海上之市的货运便笺',
    body: '“今日顺风，商船满载青瓷罐与春茶启航。若见岸边渔灯长明，便是教主又去茶屋送茶叶了。”',
    bonusTea: true,
  },
  {
    title: '褪色的航海涂鸦',
    body: '纸卷上画着一只头顶绿芽的圆滚滚小鸟，旁边歪歪扭扭写着：“蒜鸟，蒜鸟，风浪这么大，先喝口热茶吧。”',
  },
  {
    title: '湖心岛的旧船票',
    body: '“听说只要把旧木船修好，顺着栈桥外的水道划过去，就能看见湖心岛上那座安静的石亭。”',
  },
  {
    title: '牧场奶爸的漂流记事',
    body: '“昨晚把牛奶瓶放在栈桥边冰镇，结果涨潮漂走了……希望捡到它的人别笑话我。”',
  },
  {
    title: '深山伐木人的提醒',
    body: '“山谷西边林子里的老松木最适合做船板，不过没有趁手的好斧头可砍不动它们。”',
  },
  {
    title: '海上之市集市传单',
    body: '“海上之市每逢三日开一次小集，教主掌柜偏爱牧场的新鲜牛奶——记住，变质的牛奶可换不到好茶叶哦。”',
  },
] as const;

// ---------------------------------------------------------------------------
// Deep Forest (深山林区) — 512x384 (HIRES, west of mountain_valley)
// ---------------------------------------------------------------------------

export const DEEP_FOREST_COLLIDERS: ColliderRect[] = [
  // North dense mountain cliff & pines
  { x: 0, y: 0, w: MAP_COLS, h: 3.35 },
  // West forest wall leaving path opening (y: 4.15..9.45) toward ancient_tea_ruins
  { x: 0, y: 0, w: 0.65, h: 4.15 },
  { x: 0, y: 9.45, w: 0.65, h: 2.55 },
  // East forest wall leaving path opening (y: 4.15..9.45) back to mountain_valley
  { x: 15.35, y: 0, w: 0.65, h: 4.15 },
  { x: 15.35, y: 9.45, w: 0.65, h: 2.55 },
  // South ravine & shrubs
  { x: 0, y: 9.9, w: MAP_COLS, h: 2.1 },
  // Three harvestable mountain pine trunks
  { x: 3.4, y: 4.2, w: 1.4, h: 1.2 },
  { x: 7.4, y: 3.8, w: 1.4, h: 1.2 },
  { x: 10.6, y: 6.4, w: 1.4, h: 1.2 },
];

export const DEEP_FOREST_MISSING_COW_COLLIDER: ColliderRect = {
  x: 5.65,
  y: 7.15,
  w: 1.5,
  h: 0.95,
};

export type DeepForestInteractId =
  | 'east_valley'
  | 'pine_tree_1'
  | 'pine_tree_2'
  | 'pine_tree_3'
  | 'forest_tracks'
  | 'missing_cow'
  | 'deep_hardwood'
  | 'west_tea_ruins';

export interface DeepForestInteractSpot {
  id: DeepForestInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const DEEP_FOREST_INTERACTABLES: readonly DeepForestInteractSpot[] = [
  {
    id: 'east_valley',
    x: 15.15,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
  {
    id: 'west_tea_ruins',
    x: 0.85,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
  {
    id: 'pine_tree_1',
    x: 4.1,
    y: 5.75,
    radius: 1.45,
    promptYOffset: -34,
  },
  {
    id: 'pine_tree_2',
    x: 8.1,
    y: 5.35,
    radius: 1.45,
    promptYOffset: -34,
  },
  {
    id: 'pine_tree_3',
    x: 11.3,
    y: 7.95,
    radius: 1.45,
    promptYOffset: -34,
  },
  {
    id: 'forest_tracks',
    x: 12.6,
    y: 7.1,
    radius: 1.45,
    promptYOffset: -20,
  },
  {
    id: 'missing_cow',
    x: 6.4,
    y: 8.1,
    radius: 1.6,
    promptYOffset: -30,
  },
  {
    id: 'deep_hardwood',
    x: 2.8,
    y: 8.2,
    radius: 1.45,
    promptYOffset: -20,
  },
] as const;

// ---------------------------------------------------------------------------
// Lake Island (湖心岛) — 256x192, reached by rowing the repaired boat
// ---------------------------------------------------------------------------

export const LAKE_ISLAND_COLLIDERS: ColliderRect[] = [
  // Surrounding lake water borders
  { x: 0, y: 0, w: MAP_COLS, h: 2.6 },
  { x: 0, y: 0, w: 1.8, h: MAP_ROWS },
  { x: 14.2, y: 0, w: 1.8, h: MAP_ROWS },
  { x: 0, y: 9.8, w: MAP_COLS, h: 2.2 },
  // Central stone pavilion & tea table
  { x: 6.8, y: 3.5, w: 2.4, h: 1.5 },
  // Island stone lantern
  { x: 11.1, y: 5.2, w: 0.9, h: 0.75 },
];

export type LakeIslandInteractId =
  | 'return_dock'
  | 'island_pavilion'
  | 'island_lantern'
  | 'north_boat';

export interface LakeIslandInteractSpot {
  id: LakeIslandInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const LAKE_ISLAND_INTERACTABLES: readonly LakeIslandInteractSpot[] = [
  {
    id: 'return_dock',
    x: 8.0,
    y: 9.5,
    radius: 1.5,
    promptYOffset: -26,
  },
  {
    id: 'north_boat',
    x: 8.0,
    y: 3.1,
    radius: 1.5,
    promptYOffset: -26,
  },
  {
    id: 'island_pavilion',
    x: 8.0,
    y: 5.35,
    radius: 1.45,
    promptYOffset: -30,
  },
  {
    id: 'island_lantern',
    x: 11.55,
    y: 6.2,
    radius: 1.35,
    promptYOffset: -28,
  },
] as const;

// ---------------------------------------------------------------------------
// Suanniao (蒜鸟) Tea Cabin 2F Home Bedside Spot
// ---------------------------------------------------------------------------

export const TEA_CABIN_2F_SUANNIAO_HOME = {
  x: 11.55,
  y: 4.35,
  interactRadius: 1.4,
} as const;
