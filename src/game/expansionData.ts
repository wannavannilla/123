import { ColliderRect } from './types';

// ============================================================================
// 1. Flower Greenhouse (花房温室 — 512x384 HIRES, off street_east flower shop)
// ============================================================================

export type GreenhousePotId =
  | 'camellia_spring'
  | 'camellia_summer'
  | 'camellia_autumn'
  | 'camellia_winter'
  | 'herb_mint'
  | 'herb_rosemary';

export type FlowerGreenhouseInteractId =
  | 'exit_street_east'
  | GreenhousePotId
  | 'watering_station';

export interface FlowerGreenhouseInteractSpot {
  id: FlowerGreenhouseInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const FLOWER_GREENHOUSE_COLLIDERS: readonly ColliderRect[] = [
  // Glasshouse perimeter walls
  { x: 0.0, y: 0.0, w: 16.0, h: 2.3 }, // North glass wall & shelving
  { x: 0.0, y: 0.0, w: 1.0, h: 12.0 }, // West glass wall
  { x: 15.0, y: 0.0, w: 1.0, h: 12.0 }, // East glass wall
  { x: 0.0, y: 11.2, w: 7.0, h: 0.8 }, // South-west wall
  { x: 9.0, y: 11.2, w: 7.0, h: 0.8 }, // South-east wall

  // Left potting bench (Spring & Summer Camellias)
  { x: 1.8, y: 3.8, w: 3.4, h: 3.8 },
  // Center-north stone fountain / watering station
  { x: 6.7, y: 2.8, w: 2.6, h: 1.8 },
  // Center-south potting table (Autumn & Winter Camellias)
  { x: 6.3, y: 6.3, w: 3.4, h: 1.9 },
  // Right herb bench (Mint & Rosemary)
  { x: 10.8, y: 3.8, w: 3.4, h: 3.8 },
];

export const FLOWER_GREENHOUSE_INTERACTABLES: readonly FlowerGreenhouseInteractSpot[] = [
  {
    id: 'exit_street_east',
    name: '花房木门',
    actionHint: '返回东街',
    interactX: 8.0,
    interactY: 10.7,
    interactRadius: 1.35,
  },
  {
    id: 'watering_station',
    name: '铜嘴喷壶与蓄水石盆',
    actionHint: '查看花房照料指南',
    interactX: 8.0,
    interactY: 5.0,
    interactRadius: 1.35,
  },
  {
    id: 'camellia_spring',
    name: '春·绯色茶花',
    actionHint: '浇水 / 采摘茶花',
    interactX: 5.7,
    interactY: 4.5,
    interactRadius: 1.35,
  },
  {
    id: 'camellia_summer',
    name: '夏·白玉茶花',
    actionHint: '浇水 / 采摘茶花',
    interactX: 5.7,
    interactY: 6.7,
    interactRadius: 1.35,
  },
  {
    id: 'camellia_autumn',
    name: '秋·金蕊茶花',
    actionHint: '浇水 / 采摘茶花',
    interactX: 7.1,
    interactY: 8.6,
    interactRadius: 1.35,
  },
  {
    id: 'camellia_winter',
    name: '冬·雪瓣茶花',
    actionHint: '浇水 / 采摘茶花',
    interactX: 8.9,
    interactY: 8.6,
    interactRadius: 1.35,
  },
  {
    id: 'herb_mint',
    name: '清凉薄荷盆栽',
    actionHint: '浇水 / 采摘香草',
    interactX: 10.3,
    interactY: 4.5,
    interactRadius: 1.35,
  },
  {
    id: 'herb_rosemary',
    name: '迷迭香盆栽',
    actionHint: '浇水 / 采摘香草',
    interactX: 10.3,
    interactY: 6.7,
    interactRadius: 1.35,
  },
];

// ============================================================================
// 2. Town Bookstore (小镇书屋 — 512x384 HIRES, off street_east postbox/bookstore)
// ============================================================================

export type TownBookstoreInteractId =
  | 'exit_street_east'
  | 'town_chronicle'
  | 'local_almanac'
  | 'maritime_log';

export interface TownBookstoreInteractSpot {
  id: TownBookstoreInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const TOWN_BOOKSTORE_COLLIDERS: readonly ColliderRect[] = [
  { x: 0.0, y: 0.0, w: 16.0, h: 2.5 }, // North bookshelves
  { x: 0.0, y: 0.0, w: 1.2, h: 12.0 }, // West bookshelf wall
  { x: 14.8, y: 0.0, w: 1.2, h: 12.0 }, // East bookshelf wall
  { x: 0.0, y: 11.2, w: 7.0, h: 0.8 }, // South-west wall
  { x: 9.0, y: 11.2, w: 7.0, h: 0.8 }, // South-east wall

  // Left reading table
  { x: 2.4, y: 4.5, w: 3.0, h: 2.0 },
  // Center display lectern (Town Chronicle)
  { x: 6.8, y: 3.4, w: 2.4, h: 1.5 },
  // Right reading table
  { x: 10.6, y: 4.5, w: 3.0, h: 2.0 },
];

export const TOWN_BOOKSTORE_INTERACTABLES: readonly TownBookstoreInteractSpot[] = [
  {
    id: 'exit_street_east',
    name: '书屋木门',
    actionHint: '返回东街',
    interactX: 8.0,
    interactY: 10.7,
    interactRadius: 1.35,
  },
  {
    id: 'town_chronicle',
    name: '《茶谷镇志》',
    actionHint: '翻阅镇志',
    interactX: 8.0,
    interactY: 5.3,
    interactRadius: 1.4,
  },
  {
    id: 'local_almanac',
    name: '《地方风物图鉴》',
    actionHint: '翻阅风物图鉴',
    interactX: 3.9,
    interactY: 6.9,
    interactRadius: 1.4,
  },
  {
    id: 'maritime_log',
    name: '《海上之市航海见闻录》',
    actionHint: '翻阅航海见闻录',
    interactX: 12.1,
    interactY: 6.9,
    interactRadius: 1.4,
  },
];

// ============================================================================
// 3. Bakery Workshop (烘焙工坊 — 512x384 HIRES, off street bakery_shop)
// ============================================================================

export type BakeryWorkshopInteractId =
  | 'exit_street'
  | 'baking_oven'
  | 'mixing_table'
  | 'pastry_counter';

export interface BakeryWorkshopInteractSpot {
  id: BakeryWorkshopInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const BAKERY_WORKSHOP_COLLIDERS: readonly ColliderRect[] = [
  { x: 0.0, y: 0.0, w: 16.0, h: 2.5 }, // North brick wall
  { x: 0.0, y: 0.0, w: 1.0, h: 12.0 }, // West wall
  { x: 15.0, y: 0.0, w: 1.0, h: 12.0 }, // East wall
  { x: 0.0, y: 11.2, w: 7.0, h: 0.8 },
  { x: 9.0, y: 11.2, w: 7.0, h: 0.8 },

  // Brick baking oven (north-center)
  { x: 6.2, y: 2.5, w: 3.6, h: 2.2 },
  // Mixing & kneading table (west)
  { x: 2.0, y: 5.5, w: 3.6, h: 2.2 },
  // Pastry display counter (east)
  { x: 10.4, y: 5.5, w: 3.6, h: 2.2 },
];

export const BAKERY_WORKSHOP_INTERACTABLES: readonly BakeryWorkshopInteractSpot[] = [
  {
    id: 'exit_street',
    name: '工坊木门',
    actionHint: '返回西街',
    interactX: 8.0,
    interactY: 10.7,
    interactRadius: 1.35,
  },
  {
    id: 'baking_oven',
    name: '红砖烤炉',
    actionHint: '用牛奶/鸡蛋/蜂蜜烘焙茶点',
    interactX: 8.0,
    interactY: 5.2,
    interactRadius: 1.4,
  },
  {
    id: 'mixing_table',
    name: '揉面料理台',
    actionHint: '查看烘焙配方',
    interactX: 3.8,
    interactY: 8.1,
    interactRadius: 1.4,
  },
  {
    id: 'pastry_counter',
    name: '点心展示柜',
    actionHint: '查看已制作茶点',
    interactX: 12.2,
    interactY: 8.1,
    interactRadius: 1.4,
  },
];

// ============================================================================
// 4. Misty Lighthouse Island (迷雾灯塔岛 — 512x384 HIRES, north of lake_island)
// ============================================================================

export type LighthouseIslandInteractId =
  | 'return_lake_island'
  | 'lighthouse_tower'
  | 'spiral_steps'
  | 'sea_cliff'
  | 'bay_fishing_spot';

export interface LighthouseIslandInteractSpot {
  id: LighthouseIslandInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const LIGHTHOUSE_ISLAND_COLLIDERS: readonly ColliderRect[] = [
  // Deep sea water borders
  { x: 0.0, y: 0.0, w: 16.0, h: 1.8 },
  { x: 0.0, y: 0.0, w: 2.2, h: 12.0 },
  { x: 13.8, y: 0.0, w: 2.2, h: 12.0 },
  { x: 0.0, y: 10.6, w: 6.8, h: 1.4 },
  { x: 9.2, y: 10.6, w: 6.8, h: 1.4 },

  // Lighthouse tower base
  { x: 6.6, y: 2.0, w: 2.8, h: 2.4 },
  // West sea cliff rocks
  { x: 2.2, y: 2.5, w: 2.0, h: 2.5 },
  // East bay pier / rocks
  { x: 11.4, y: 6.2, w: 2.4, h: 2.0 },
];

export const LIGHTHOUSE_ISLAND_INTERACTABLES: readonly LighthouseIslandInteractSpot[] = [
  {
    id: 'return_lake_island',
    name: '小木船',
    actionHint: '乘船返回湖心岛',
    interactX: 8.0,
    interactY: 10.0,
    interactRadius: 1.45,
  },
  {
    id: 'lighthouse_tower',
    name: '迷雾灯塔',
    actionHint: '仰望灯塔光束',
    interactX: 8.0,
    interactY: 4.8,
    interactRadius: 1.4,
  },
  {
    id: 'spiral_steps',
    name: '螺旋石阶',
    actionHint: '踏上石阶眺望海面',
    interactX: 6.2,
    interactY: 4.9,
    interactRadius: 1.35,
  },
  {
    id: 'sea_cliff',
    name: '海风悬崖',
    actionHint: '吹吹海风',
    interactX: 4.6,
    interactY: 4.2,
    interactRadius: 1.4,
  },
  {
    id: 'bay_fishing_spot',
    name: '海湾专属钓鱼点',
    actionHint: '甩竿垂钓',
    interactX: 11.0,
    interactY: 7.2,
    interactRadius: 1.45,
  },
];

// ============================================================================
// 5. Ancient Tea Garden Ruins (古茶园遗迹 — 512x384 HIRES, west of deep_forest)
// ============================================================================

export type AncientTeaRuinsInteractId =
  | 'east_deep_forest'
  | 'ancient_tea_tree_1'
  | 'ancient_tea_tree_2'
  | 'tea_master_stele';

export interface AncientTeaRuinsInteractSpot {
  id: AncientTeaRuinsInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const ANCIENT_TEA_RUINS_COLLIDERS: readonly ColliderRect[] = [
  { x: 0.0, y: 0.0, w: 16.0, h: 2.2 }, // North mossy cliff
  { x: 0.0, y: 0.0, w: 1.4, h: 12.0 }, // West ancient wall
  { x: 15.35, y: 0.0, w: 0.65, h: 4.15 }, // East cliff cap above path
  { x: 15.35, y: 9.45, w: 0.65, h: 2.55 }, // East bamboo cap below path
  { x: 0.0, y: 10.6, w: 16.0, h: 1.4 }, // South bamboo thicket

  // Stone stele (center-north)
  { x: 7.0, y: 2.8, w: 2.0, h: 1.8 },
  // Ancient tea tree 1 (west)
  { x: 2.6, y: 3.8, w: 2.2, h: 2.0 },
  // Ancient tea tree 2 (south-west)
  { x: 3.4, y: 7.4, w: 2.2, h: 2.0 },
];

export const ANCIENT_TEA_RUINS_INTERACTABLES: readonly AncientTeaRuinsInteractSpot[] = [
  {
    id: 'east_deep_forest',
    name: '林间小径',
    actionHint: '返回深山林区',
    interactX: 14.9,
    interactY: 6.75,
    interactRadius: 1.5,
  },
  {
    id: 'tea_master_stele',
    name: '前代茶主石碑',
    actionHint: '调查石碑铭文',
    interactX: 8.0,
    interactY: 5.0,
    interactRadius: 1.45,
  },
  {
    id: 'ancient_tea_tree_1',
    name: '野生古茶树（北）',
    actionHint: '采摘古树茶青',
    interactX: 5.2,
    interactY: 4.8,
    interactRadius: 1.45,
  },
  {
    id: 'ancient_tea_tree_2',
    name: '野生古茶树（南）',
    actionHint: '采摘古树茶青',
    interactX: 6.0,
    interactY: 8.4,
    interactRadius: 1.45,
  },
];

// ============================================================================
// 6. Mountain Hot Spring (山涧温泉 — 512x384 HIRES, behind Wang's Cabin)
// ============================================================================

export type MountainHotspringInteractId =
  | 'exit_mountain_valley'
  | 'hotspring_pool'
  | 'towel_rack';

export interface MountainHotspringInteractSpot {
  id: MountainHotspringInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const MOUNTAIN_HOTSPRING_COLLIDERS: readonly ColliderRect[] = [
  { x: 0.0, y: 0.0, w: 16.0, h: 2.2 }, // North mountain cliff & waterfall
  { x: 0.0, y: 0.0, w: 1.4, h: 12.0 }, // West bamboo fence
  { x: 14.6, y: 0.0, w: 1.4, h: 12.0 }, // East bamboo fence
  { x: 0.0, y: 10.8, w: 6.8, h: 1.2 },
  { x: 9.2, y: 10.8, w: 6.8, h: 1.2 },

  // Steaming hot spring pool (center)
  { x: 5.0, y: 3.4, w: 6.0, h: 3.8 },
  // Bamboo towel & bucket rack (east)
  { x: 12.0, y: 4.5, w: 1.8, h: 1.6 },
];

export const MOUNTAIN_HOTSPRING_INTERACTABLES: readonly MountainHotspringInteractSpot[] = [
  {
    id: 'exit_mountain_valley',
    name: '山石小径',
    actionHint: '返回王教练木屋前',
    interactX: 8.0,
    interactY: 10.4,
    interactRadius: 1.4,
  },
  {
    id: 'hotspring_pool',
    name: '山涧温泉池',
    actionHint: '泡汤歇息',
    interactX: 8.0,
    interactY: 7.6,
    interactRadius: 1.5,
  },
  {
    id: 'towel_rack',
    name: '竹制木桶与浴巾架',
    actionHint: '查看温泉告示',
    interactX: 11.4,
    interactY: 5.5,
    interactRadius: 1.35,
  },
];

// ============================================================================
// 7. Tea Cabin Backyard / Drying Yard (茶室后院/晒茶坪 — 512x384 HIRES)
// ============================================================================

export type TeaYardInteractId =
  | 'exit_tea_cabin'
  | 'bamboo_trays'
  | 'roasting_wok'
  | 'winnowing_mill';

export interface TeaYardInteractSpot {
  id: TeaYardInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const TEA_YARD_COLLIDERS: readonly ColliderRect[] = [
  { x: 0.0, y: 0.0, w: 16.0, h: 2.2 }, // North bamboo fence
  { x: 0.0, y: 0.0, w: 1.2, h: 12.0 }, // West fence
  { x: 14.8, y: 0.0, w: 1.2, h: 12.0 }, // East fence
  { x: 0.0, y: 11.0, w: 6.8, h: 1.0 },
  { x: 9.2, y: 11.0, w: 6.8, h: 1.0 },

  // Bamboo drying trays (west)
  { x: 2.2, y: 4.0, w: 3.4, h: 3.0 },
  // Iron tea-roasting wok stove (center-north)
  { x: 6.8, y: 3.0, w: 2.4, h: 2.0 },
  // Wooden winnowing mill (east)
  { x: 10.6, y: 4.2, w: 3.0, h: 2.4 },
];

export const TEA_YARD_INTERACTABLES: readonly TeaYardInteractSpot[] = [
  {
    id: 'exit_tea_cabin',
    name: '茶室后门',
    actionHint: '返回茶室一楼',
    interactX: 8.0,
    interactY: 10.5,
    interactRadius: 1.4,
  },
  {
    id: 'bamboo_trays',
    name: '晒茶竹匾',
    actionHint: '摊青萎凋茶青',
    interactX: 6.0,
    interactY: 5.5,
    interactRadius: 1.45,
  },
  {
    id: 'roasting_wok',
    name: '柴火炒茶锅',
    actionHint: '杀青揉捻成茶',
    interactX: 8.0,
    interactY: 5.4,
    interactRadius: 1.4,
  },
  {
    id: 'winnowing_mill',
    name: '木制风车',
    actionHint: '风选成品茶',
    interactX: 10.1,
    interactY: 5.6,
    interactRadius: 1.4,
  },
];

// ============================================================================
// 8. Sea Market (海上之市 — 512x384 HIRES, limited-time route off dock)
// ============================================================================

export type SeaMarketInteractId =
  | 'return_dock'
  | 'spice_stall'
  | 'teaware_stall';

export interface SeaMarketInteractSpot {
  id: SeaMarketInteractId;
  name: string;
  actionHint: string;
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export const SEA_MARKET_COLLIDERS: readonly ColliderRect[] = [
  { x: 0.0, y: 0.0, w: 16.0, h: 2.2 }, // North sea & ship rigging
  { x: 0.0, y: 0.0, w: 1.4, h: 12.0 }, // West gunwale
  { x: 14.6, y: 0.0, w: 1.4, h: 12.0 }, // East gunwale
  { x: 0.0, y: 10.6, w: 6.8, h: 1.4 },
  { x: 9.2, y: 10.6, w: 6.8, h: 1.4 },

  // Spice stall (west)
  { x: 2.4, y: 3.6, w: 3.6, h: 2.2 },
  // Teaware stall (east)
  { x: 10.0, y: 3.6, w: 3.6, h: 2.2 },
];

export const SEA_MARKET_INTERACTABLES: readonly SeaMarketInteractSpot[] = [
  {
    id: 'return_dock',
    name: '商船舷梯',
    actionHint: '乘船返回船坞',
    interactX: 8.0,
    interactY: 10.0,
    interactRadius: 1.45,
  },
  {
    id: 'spice_stall',
    name: '异域香料茶摊',
    actionHint: '逛逛香料摊位',
    interactX: 4.2,
    interactY: 6.2,
    interactRadius: 1.45,
  },
  {
    id: 'teaware_stall',
    name: '琉璃茶器摊位',
    actionHint: '欣赏珍奇茶器',
    interactX: 11.8,
    interactY: 6.2,
    interactRadius: 1.45,
  },
];
