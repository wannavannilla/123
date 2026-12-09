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
