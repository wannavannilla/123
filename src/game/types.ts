export type Direction = 'down' | 'up' | 'left' | 'right';

export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherType = 'sunny' | 'breezy' | 'rainy';

export type TvChannel = 'off' | 'weather' | 'cooking' | 'tips';

export type OutfitId = 'teal' | 'crimson' | 'ivory' | 'indigo';

export type TeaCabinTrackId = 'guzheng' | 'pixel_pastoral' | 'pixel_musicbox' | 'pixel_lofi';

export type CatPose = 'sitting' | 'stretching' | 'loafing' | 'grooming' | 'climbing';

export type FurnitureId =
  | 'window_left'
  | 'window_right'
  | 'fireplace'
  | 'clock'
  | 'painting'
  | 'bed'
  | 'lamp'
  | 'tv'
  | 'gramophone'
  | 'bookshelf'
  | 'stove'
  | 'armchair'
  | 'tea_table'
  | 'cat'
  | 'dining_table'
  | 'plant_sunflower'
  | 'plant_fern'
  | 'chest'
  | 'door';

export interface ColliderRect {
  x: number; // in tile units
  y: number;
  w: number;
  h: number;
}

export interface FurnitureItem {
  id: FurnitureId;
  name: string;
  actionHint: string;
  // Visual bounding box in tile units
  x: number;
  y: number;
  w: number;
  h: number;
  // Sort baseline Y (in tile units) for 2.5D depth sorting
  sortY: number;
  // Solid collision box (optional for wall items / floor items)
  collider?: ColliderRect;
  // Interaction zone center & radius in tile units
  interactX: number;
  interactY: number;
  interactRadius: number;
}

export interface PlayerState {
  x: number; // tile units (center of feet)
  y: number;
  dir: Direction;
  walkFrame: number; // continuous animation phase
  isMoving: boolean;
  isSitting: boolean;
  sitTargetId: FurnitureId | null;
  targetX: number | null;
  targetY: number | null;
  pendingInteractId: FurnitureId | null;
  hatOn: boolean;
  outfitId: OutfitId;
}

export interface NpcState {
  id: string;
  name: string;
  x: number;
  y: number;
  dir: Direction;
  walkFrame: number;
  isMoving: boolean;
  dialogueIndex: number;
  portrait?: string;
}

export interface CabinState {
  timeOfDay: TimeOfDay;
  dayProgress: number; // 0..1 continuous daily cycle
  weather: WeatherType;
  season?: SeasonType;
  windowOpen: boolean;
  fireplaceLit: boolean;
  lampOn: boolean;
  tvChannel: TvChannel;
  musicPlaying: boolean;
  stoveCooking: boolean;
  chestOpen: boolean;
  sunflowerWatered: number; // timestamp / stage
  fernWatered: number;
  catHappyUntil: number;
  bookPage: number;
  sleepFade: number; // 0..1 for cozy nap transition
  dressingCurtainClosed: boolean;
  windowCurtainClosed: boolean;
  dayCount: number;
}

export interface Particle {
  id: number;
  x: number; // virtual pixel coords
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'ember' | 'steam' | 'heart' | 'note' | 'water' | 'dust' | 'zzz' | 'sparkle';
  color?: string;
}

export type SceneId =
  | 'cabin'
  | 'courtyard'
  | 'valley'
  | 'tea_cabin'
  | 'tea_cabin_2f'
  | 'street'
  | 'street_east'
  | 'pasture'
  | 'mountain_trail'
  | 'mountain_valley'
  | 'wang_cabin'
  | 'dock'
  | 'deep_forest'
  | 'lake_island'
  | 'flower_greenhouse'
  | 'town_bookstore'
  | 'bakery_workshop'
  | 'lighthouse_island'
  | 'ancient_tea_ruins'
  | 'mountain_hotspring'
  | 'tea_yard'
  | 'sea_market';

export type MissingCowQuestPhase =
  | 'locked'
  | 'given'
  | 'clue_found'
  | 'cow_escorting'
  | 'completed';

export interface EscortCowState {
  x: number;
  y: number;
  dir: 'left' | 'right';
  walkFrame: number;
  isMoving: boolean;
}

export type DockBoatRepairPhase = 'broken' | 'axe_received' | 'repaired';

export type AxeReforgePhase = 'not_started' | 'collecting' | 'completed';

export interface SuanniaoPetState {
  adopted: boolean;
  following: boolean;
  x: number;
  y: number;
  dir: Direction;
  walkFrame: number;
  isMoving: boolean;
  happyUntil: number;
  trail: Array<{ x: number; y: number }>;
}

export interface DialogueState {
  speaker: string;
  text: string;
  subtext?: string;
  npcId?: string;
  npcPortrait?: string;
  playerPortrait?: string;
  isNarration?: boolean;
  shockEffect?: boolean;
  unlockDoorOnClose?: boolean;
  playDownstairsFootsteps?: boolean;
  teleportToTeaCabinCheganEvent?: boolean;
  cheganLeaveOnClose?: boolean;
  cheganTeaCeremonyOnClose?: boolean;
  sickBedRestOnClose?: boolean;
  sickRecoveryFinishOnClose?: boolean;
  position?: 'bottom' | 'top';
}

export interface ShelfStorageItem {
  id: string;
  name: string;
  category: string;
  description: string;
  quantity: number;
  icon: string;
  imageUrl?: string;
}

export interface CaughtFishRecord {
  id: string;
  name: string;
  rarityLabel: '常见' | '稀有' | '珍稀';
  icon: string;
  description: string;
  firstCaughtDate: string;
  catchCount: number;
}

export interface MilkBoxBottle {
  id: string;
  obtainedDay: number;
  spoiled: boolean;
}

