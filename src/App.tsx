import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import {
  BLANK_MAP_COLLIDERS,
  CABIN_DOOR,
  CHEGAN_MASTER_CUP_IMAGE_PATH,
  CHEGAN_PORTRAIT_PATH,
  COURTYARD_COLLIDERS,
  COURTYARD_INTERACTABLES,
  CourtyardInteractId,
  getGameClockInfo,
  MOUNTAIN_TRAIL_COLLIDERS,
  MOUNTAIN_TRAIL_INTERACTABLES,
  MountainTrailInteractId,
  MOUNTAIN_VALLEY_COLLIDERS,
  MOUNTAIN_VALLEY_INTERACTABLES,
  MountainValleyInteractId,
  OUTFIT_LIST,
  OUTFIT_META,
  JIAOZHU_PORTRAIT_PATH,
  JIAOZHU_TEA_CANISTER_IMAGE_PATH,
  NAIBA_PORTRAIT_PATH,
  PASTURE_CHEGAN_SPAWN,
  PASTURE_COLLIDERS,
  PASTURE_COWBELL_GIFT_IMAGE_PATH,
  PASTURE_INTERACTABLES,
  PASTURE_NAIBA_SPAWN,
  PastureFishEntry,
  PastureInteractId,
  PLAYER_PORTRAIT_MAP,
  resolveNpcPortrait,
  resolvePlayerPortrait,
  STREET_COLLIDERS,
  STREET_EAST_COLLIDERS,
  STREET_EAST_INTERACTABLES,
  StreetEastInteractId,
  STREET_INTERACTABLES,
  StreetInteractId,
  TEA_CABIN_CHEGAN_SETTLED,
  TEA_CABIN_CHEGAN_SPAWN,
  TEA_CABIN_2F_BED,
  TEA_CABIN_2F_CAT,
  TEA_CABIN_2F_CAT_FLOOR_COLLIDER,
  TEA_CABIN_2F_CAT_TREE,
  TEA_CABIN_2F_CLOTHES_RACK,
  TEA_CABIN_2F_COLLIDERS,
  TEA_CABIN_2F_CURTAIN,
  TEA_CABIN_2F_DRESSING_CURTAIN_BARRIER,
  TEA_CABIN_2F_FLOOR_LAMP,
  TEA_CABIN_2F_MIRROR,
  TEA_CABIN_2F_NIGHTSTAND,
  TEA_CABIN_2F_NOTEBOOK,
  TEA_CABIN_2F_READING_NOOK,
  TEA_CABIN_2F_WARDROBE,
  TEA_CABIN_2F_WINDOW_CURTAIN,
  TEA_CABIN_BACK_DOOR,
  TEA_CABIN_CLOCK,
  TEA_CABIN_COLLIDERS,
  TEA_CABIN_FIREPLACE,
  TEA_CABIN_GRAMOPHONE,
  TEA_CABIN_PLANTS,
  TEA_CABIN_SCREEN,
  TEA_CABIN_SHELF,
  TEA_CABIN_STAIRS,
  TEA_CABIN_TEA_SET,
  TEA_CABIN_TRACKS,
  TEA_CABIN_WINDOW,
  TeaCabinPlantId,
  getSceneCanvasDimensions,
  HIRES_WIDTH,
  TILE_SIZE,
  TIME_ORDER,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  WALL_COLLIDERS,
  WANG_CABIN_COLLIDERS,
  WANG_CABIN_INTERACTABLES,
  WANG_CABIN_NPC_SPAWN,
  WANG_PORTRAIT_PATH,
  WANG_STEEL_AXE_EMBLEM_IMAGE_PATH,
  WangCabinInteractId,
  WEATHER_ORDER,
} from './game/cabinData';
import { BakeryMinigameModal, BakeryRecipeId } from './components/BakeryMinigameModal';
import { ChoppingMinigameModal } from './components/ChoppingMinigameModal';
import { FishingDexModal } from './components/FishingDexModal';
import { FishingQteModal } from './components/FishingQteModal';
import { JiaozhuTradeModal } from './components/JiaozhuTradeModal';
import { MangaIntroCutscene } from './components/MangaIntroCutscene';
import { MilkBoxModal } from './components/MilkBoxModal';
import {
  FLOWER_GREENHOUSE_COLLIDERS,
  FLOWER_GREENHOUSE_INTERACTABLES,
  FlowerGreenhouseInteractId,
  GreenhousePotId,
  TOWN_BOOKSTORE_COLLIDERS,
  TOWN_BOOKSTORE_INTERACTABLES,
  TownBookstoreInteractId,
  BAKERY_WORKSHOP_COLLIDERS,
  BAKERY_WORKSHOP_INTERACTABLES,
  BakeryWorkshopInteractId,
  LIGHTHOUSE_ISLAND_COLLIDERS,
  LIGHTHOUSE_ISLAND_INTERACTABLES,
  LighthouseIslandInteractId,
  ANCIENT_TEA_RUINS_COLLIDERS,
  ANCIENT_TEA_RUINS_INTERACTABLES,
  AncientTeaRuinsInteractId,
  MOUNTAIN_HOTSPRING_COLLIDERS,
  MOUNTAIN_HOTSPRING_INTERACTABLES,
  MountainHotspringInteractId,
  TEA_YARD_COLLIDERS,
  TEA_YARD_INTERACTABLES,
  TeaYardInteractId,
  SEA_MARKET_COLLIDERS,
  SEA_MARKET_INTERACTABLES,
  SeaMarketInteractId,
} from './game/expansionData';
import {
  GreenhousePotVisualState,
  renderFlowerGreenhouseScene,
  renderTownBookstoreScene,
  renderBakeryWorkshopScene,
  renderLighthouseIslandScene,
  renderAncientTeaRuinsScene,
  renderMountainHotspringScene,
  renderTeaYardScene,
  renderSeaMarketScene,
} from './game/expansionRenderer';
import {
  ShelfStorageModal,
  prewarmTransparentSprite,
  upsertShelfItem,
} from './components/ShelfStorageModal';
import {
  AchievementCounters,
  AchievementDefinition,
  evaluateAchievements,
  formatAchievementDate,
  loadAchievementCounters,
  saveAchievementCounters,
} from './game/achievementsData';
import { runTieredAssetPreload } from './game/assetLoader';
import { StardewTitleOverlay } from './components/StardewTitleOverlay';
import { SuanniaoInteractModal } from './components/SuanniaoInteractModal';
import {
  DEEP_FOREST_COLLIDERS,
  DEEP_FOREST_INTERACTABLES,
  DEEP_FOREST_MISSING_COW_COLLIDER,
  DeepForestInteractId,
  DOCK_COLLIDERS,
  DOCK_FISH_POOL,
  DOCK_INTERACTABLES,
  DockInteractId,
  DRIFT_BOTTLE_MESSAGES,
  isJiaozhuDockDay,
  LAKE_ISLAND_COLLIDERS,
  LAKE_ISLAND_INTERACTABLES,
  LakeIslandInteractId,
  TEA_CABIN_2F_SUANNIAO_HOME,
} from './game/dockData';
import {
  drawEscortCowInScene,
  drawSuanniaoInScene,
  renderDeepForestScene,
  renderDockScene,
  renderLakeIslandScene,
} from './game/dockRenderer';
import {
  getQuestHighlightState,
  isCowMissingFromPasture,
  renderMountainTrailScene,
  renderMountainValleyScene,
  renderWangCabinScene,
} from './game/mountainRenderer';
import {
  renderCourtyardScene,
  renderPastureScene,
  renderStreetEastScene,
  renderStreetScene,
} from './game/nextAreaRenderer';
import {
  renderCabinScene,
  renderTeaCabin2FScene,
  renderTeaCabinScene,
  resolveWindowSeason,
} from './game/pixelRenderer';
import { renderValleyScene } from './game/valleyRenderer';
import {
  AxeReforgePhase,
  CabinState,
  CatPose,
  CaughtFishRecord,
  ColliderRect,
  DialogueState,
  Direction,
  DockBoatRepairPhase,
  EscortCowState,
  MissingCowQuestPhase,
  TeaCabinTrackId,
  MilkBoxBottle,
  NpcState,
  Particle,
  PlayerState,
  SceneId,
  SeasonType,
  ShelfStorageItem,
  SuanniaoPetState,
  TimeOfDay,
  WeatherType,
} from './game/types';

const PLAYER_SPEED = 4.2; // tiles per second
const HITBOX_HALF_W = 0.28;
const HITBOX_TOP = 0.24;
const HITBOX_BOTTOM = 0.14;
const NPC_INTERACT_RADIUS = 1.45;
const STARDEW_DAY_SECONDS = 840; // 星露谷标准日长：每10游戏分钟=7现实秒（20小时=14分钟）
const WEATHER_MIN_INTERVAL_SEC = 420; // 天气至少持续 7 分钟（约半个星露谷日）
const WEATHER_MAX_INTERVAL_SEC = 840; // 最长持续 14 分钟（一整天）
const TEA_HOT_LIMIT = 5;
const TEA_COOLDOWN_MS = 5 * 60 * 1000; // 5 分钟冷却时间
const CAT_INTERACT_LIMIT = 3;
const CAT_COOLDOWN_MS = 20 * 60 * 1000; // 20 分钟冷却时间

function nextWeatherDurationSec(): number {
  return (
    WEATHER_MIN_INTERVAL_SEC +
    Math.random() * (WEATHER_MAX_INTERVAL_SEC - WEATHER_MIN_INTERVAL_SEC)
  );
}

const FISHING_DEX_STORAGE_KEY = 'tea_cabin_pasture_fishing_dex_v1';

function formatCatchDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadFishingDexRecords(): Record<string, CaughtFishRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(FISHING_DEX_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CaughtFishRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

type StartTarget = 'intro' | SceneId;
// 每次修改某个场景后，默认直接从该场景进入；如需完整重头体验可通过 ?scene=intro 进入
const DEFAULT_START_SCENE: StartTarget = 'tea_cabin';

function resolveStartTarget(): StartTarget {
  if (typeof window === 'undefined') return DEFAULT_START_SCENE;
  const param = new URLSearchParams(window.location.search).get('scene');
  if (
    param === 'intro' ||
    param === 'cabin' ||
    param === 'courtyard' ||
    param === 'valley' ||
    param === 'tea_cabin' ||
    param === 'tea_cabin_2f' ||
    param === 'street' ||
    param === 'street_east' ||
    param === 'dock' ||
    param === 'deep_forest' ||
    param === 'lake_island' ||
    param === 'flower_greenhouse' ||
    param === 'town_bookstore' ||
    param === 'bakery_workshop' ||
    param === 'lighthouse_island' ||
    param === 'ancient_tea_ruins' ||
    param === 'mountain_hotspring' ||
    param === 'tea_yard' ||
    param === 'sea_market' ||
    param === 'pasture' ||
    param === 'mountain_trail' ||
    param === 'mountain_valley' ||
    param === 'wang_cabin'
  ) {
    return param;
  }
  return DEFAULT_START_SCENE;
}

interface NpcDialogueStep {
  speaker: 'npc' | 'player' | 'narration';
  text: string;
  isNarration?: boolean;
  shockEffect?: boolean;
}

const HUACHENG_DIALOGUE_SCRIPT: NpcDialogueStep[] = [
  // 第一回合
  { speaker: 'npc', text: '“蒜泥？”' },
  { speaker: 'player', text: '“我去居然是活的花城！”', shockEffect: true },
  // 第二回合
  { speaker: 'npc', text: '“你果然来了。”' },
  { speaker: 'player', text: '“这里是什么地方？”' },
  // 第三回合
  { speaker: 'npc', text: '“不知道，也许是真实存在的，也许只是你的一场梦。”' },
  // 第四回合
  { speaker: 'narration', text: '花城抬头看向四周。', isNarration: true },
];

const CHEGAN_DIALOGUE_SCRIPT: NpcDialogueStep[] = [
  { speaker: 'npc', text: '“社长，奶爸又给我们送了新鲜的牛奶，一起去拿吧！”' },
  { speaker: 'player', text: '“噢噢，好......”' },
  { speaker: 'player', text: '（这是谁，茶屋的成员吗？）' },
];

const INTRO_MONOLOGUE_LINES = [
  '“头好晕，刚才那是…红色的蝴蝶？”',
  '“这里是……什么地方？四周怎么全被灰蒙蒙的雾气笼罩着……”',
  '“前面雾里好像隐约站着一个人……先过去看看吧。”',
];

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  b: ColliderRect
): boolean {
  return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

function collidesAt(
  x: number,
  y: number,
  npc: NpcState,
  scene: SceneId,
  dressingCurtainClosed = false,
  catOnFloor = true,
  extraNpcs: NpcState[] = [],
  deepForestCowPresent = false
): boolean {
  const pxLeft = x - HITBOX_HALF_W;
  const pxTop = y - HITBOX_TOP;
  const pxW = HITBOX_HALF_W * 2;
  const pxH = HITBOX_TOP + HITBOX_BOTTOM;

  const colliders =
    scene === 'tea_cabin'
      ? TEA_CABIN_COLLIDERS
      : scene === 'tea_cabin_2f'
      ? TEA_CABIN_2F_COLLIDERS
      : scene === 'cabin'
      ? WALL_COLLIDERS
      : scene === 'courtyard'
      ? COURTYARD_COLLIDERS
      : scene === 'street'
      ? STREET_COLLIDERS
      : scene === 'street_east'
      ? STREET_EAST_COLLIDERS
      : scene === 'dock'
      ? DOCK_COLLIDERS
      : scene === 'deep_forest'
      ? DEEP_FOREST_COLLIDERS
      : scene === 'lake_island'
      ? LAKE_ISLAND_COLLIDERS
      : scene === 'flower_greenhouse'
      ? FLOWER_GREENHOUSE_COLLIDERS
      : scene === 'town_bookstore'
      ? TOWN_BOOKSTORE_COLLIDERS
      : scene === 'bakery_workshop'
      ? BAKERY_WORKSHOP_COLLIDERS
      : scene === 'lighthouse_island'
      ? LIGHTHOUSE_ISLAND_COLLIDERS
      : scene === 'ancient_tea_ruins'
      ? ANCIENT_TEA_RUINS_COLLIDERS
      : scene === 'mountain_hotspring'
      ? MOUNTAIN_HOTSPRING_COLLIDERS
      : scene === 'tea_yard'
      ? TEA_YARD_COLLIDERS
      : scene === 'sea_market'
      ? SEA_MARKET_COLLIDERS
      : scene === 'pasture'
      ? PASTURE_COLLIDERS
      : scene === 'mountain_trail'
      ? MOUNTAIN_TRAIL_COLLIDERS
      : scene === 'mountain_valley'
      ? MOUNTAIN_VALLEY_COLLIDERS
      : scene === 'wang_cabin'
      ? WANG_CABIN_COLLIDERS
      : BLANK_MAP_COLLIDERS;
  for (const wall of colliders) {
    if (rectsOverlap(pxLeft, pxTop, pxW, pxH, wall)) return true;
  }

  if (scene === 'deep_forest' && deepForestCowPresent) {
    if (rectsOverlap(pxLeft, pxTop, pxW, pxH, DEEP_FOREST_MISSING_COW_COLLIDER)) {
      return true;
    }
  }

  if (scene === 'tea_cabin_2f' && catOnFloor) {
    if (rectsOverlap(pxLeft, pxTop, pxW, pxH, TEA_CABIN_2F_CAT_FLOOR_COLLIDER)) {
      return true;
    }
  }

  if (scene === 'tea_cabin_2f' && dressingCurtainClosed) {
    if (rectsOverlap(pxLeft, pxTop, pxW, pxH, TEA_CABIN_2F_DRESSING_CURTAIN_BARRIER)) {
      return true;
    }
  }

  if (scene === 'tea_cabin' || scene === 'pasture' || scene === 'wang_cabin') {
    for (const extraNpc of extraNpcs) {
      const npcCollider: ColliderRect = {
        x: extraNpc.x - 0.34,
        y: extraNpc.y - 0.3,
        w: 0.68,
        h: 0.48,
      };
      if (rectsOverlap(pxLeft, pxTop, pxW, pxH, npcCollider)) {
        return true;
      }
    }
  }

  if (scene === 'cabin') {
    // NPC foot collider in the center of the room
    const npcCollider: ColliderRect = {
      x: npc.x - 0.34,
      y: npc.y - 0.3,
      w: 0.68,
      h: 0.48,
    };
    if (rectsOverlap(pxLeft, pxTop, pxW, pxH, npcCollider)) {
      return true;
    }
  }

  return false;
}

function directionToward(fromX: number, fromY: number, toX: number, toY: number): Direction {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}

function timeFromProgress(dp: number): TimeOfDay {
  if (dp < 0.24) return 'morning';
  if (dp < 0.56) return 'afternoon';
  if (dp < 0.78) return 'sunset';
  return 'night';
}

function pickRandomWeather(exclude?: WeatherType): WeatherType {
  const pool = exclude ? WEATHER_ORDER.filter((w) => w !== exclude) : WEATHER_ORDER;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function App() {
  const initialTargetRef = useRef<StartTarget | null>(null);
  if (initialTargetRef.current === null) {
    initialTargetRef.current = resolveStartTarget();
  }
  const initialTarget = initialTargetRef.current;
  const initialScene: SceneId = initialTarget === 'intro' ? 'cabin' : initialTarget;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const canvasCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  const playerRef = useRef<PlayerState>({
    x:
      initialScene === 'tea_cabin_2f'
        ? 3.85
        : initialScene === 'street'
        ? 4.5
        : initialScene === 'street_east' || initialScene === 'dock'
        ? 1.45
        : initialScene === 'mountain_trail' || initialScene === 'deep_forest'
        ? 14.35
        : initialScene === 'pasture' ||
          initialScene === 'mountain_valley' ||
          initialScene === 'wang_cabin' ||
          initialScene === 'lake_island'
        ? 8.0
        : 8.0,
    y:
      initialScene === 'tea_cabin_2f'
        ? 9.8
        : initialScene === 'tea_cabin'
        ? 6.6
        : initialScene === 'courtyard' || initialScene === 'street'
        ? 4.05
        : initialScene === 'street_east' ||
          initialScene === 'dock' ||
          initialScene === 'mountain_trail' ||
          initialScene === 'deep_forest'
        ? 6.75
        : initialScene === 'pasture'
        ? 3.25
        : initialScene === 'mountain_valley'
        ? 10.35
        : initialScene === 'wang_cabin'
        ? 9.95
        : initialScene === 'lake_island'
        ? 9.0
        : initialScene === 'valley'
        ? 8.5
        : 8.8,
    dir:
      initialScene === 'tea_cabin_2f' || initialScene === 'street_east' || initialScene === 'dock'
        ? 'right'
        : initialScene === 'mountain_trail' || initialScene === 'deep_forest'
        ? 'left'
        : initialScene === 'tea_cabin' ||
          initialScene === 'courtyard' ||
          initialScene === 'street' ||
          initialScene === 'pasture'
        ? 'down'
        : 'up',
    walkFrame: 0,
    isMoving: false,
    isSitting: false,
    sitTargetId: null,
    targetX: null,
    targetY: null,
    pendingInteractId: null,
    hatOn: true,
    outfitId: 'teal',
  });

  const npcRef = useRef<NpcState>({
    id: 'cabin_npc',
    name: '花城',
    x: 8.0,
    y: 6.2,
    dir: 'down',
    walkFrame: 0,
    isMoving: false,
    dialogueIndex: 0,
    portrait: '/assets/huacheng_portrait.png',
  });

  const cabinRef = useRef<CabinState>({
    timeOfDay: 'morning',
    dayProgress: 0.1,
    weather: pickRandomWeather(),
    windowOpen: false,
    fireplaceLit: true,
    lampOn: true,
    tvChannel: 'off',
    musicPlaying: false,
    stoveCooking: false,
    chestOpen: false,
    sunflowerWatered: 0,
    fernWatered: 0,
    catHappyUntil: 0,
    bookPage: 0,
    sleepFade: 0,
    dressingCurtainClosed: false,
    windowCurtainClosed: false,
    dayCount: 1,
    season: 'spring',
  });
  const weatherTimerRef = useRef(nextWeatherDurationSec());

  const particlesRef = useRef<Particle[]>([]);
  const nextParticleId = useRef(1);
  const keysRef = useRef<Set<string>>(new Set());
  const stepSoundTimer = useRef(0);
  const pendingTalkRef = useRef(false);
  const pendingExitDoorRef = useRef(false);
  const pendingWindowRef = useRef(false);
  const pendingStairsRef = useRef(false);
  const pendingClockRef = useRef(false);
  const pendingGramophoneRef = useRef(false);
  const teaTrackRef = useRef<TeaCabinTrackId>('guzheng');
  const pendingFireplaceRef = useRef(false);
  const pendingShelfRef = useRef(false);
  const pendingTeaTableRef = useRef(false);
  const pendingReadingNookRef = useRef(false);
  const pendingNotebookRef = useRef(false);
  const pendingClothesRackRef = useRef(false);
  const pendingWardrobeRef = useRef(false);
  const pendingMirrorRef = useRef(false);
  const pendingCurtainRef = useRef(false);
  const pendingWindowCurtainRef = useRef(false);
  const pendingFloorLampRef = useRef(false);
  const pendingNightstandRef = useRef(false);
  const pendingBedRef = useRef(false);
  const pendingCatRef = useRef(false);
  const pendingCatTreeRef = useRef(false);
  const catPoseRef = useRef<CatPose>('sitting');
  const catPoseTimerRef = useRef(2.8);
  const catPoseElapsedRef = useRef(0);
  const catPoseDurationRef = useRef(2.8);
  const catWasNearRef = useRef(false);
  const catLastSoundTimeRef = useRef(-10);
  const catPetCountRef = useRef(0);
  const catInteractCountRef = useRef(0);
  const catCooldownUntilRef = useRef(0);
  const catTreeBatTimerRef = useRef(0);
  const dressingCurtainProgressRef = useRef(0);
  const windowCurtainProgressRef = useRef(0);
  const mirrorGlintTimerRef = useRef(0);
  const pendingPlantRef = useRef<TeaCabinPlantId | null>(null);
  const teaInteractCountRef = useRef(0);
  const teaCooldownUntilRef = useRef(0);
  const clockChimeTimerRef = useRef(0);
  const midnightChimedRef = useRef(false);
  const rainPlayingRef = useRef(false);
  const rainWindowOpenRef = useRef(false);
  const teaBgmTimeRef = useRef<TimeOfDay>('morning');
  const teaBgmWeatherRef = useRef<WeatherType>(cabinRef.current.weather);
  const teaBgmWindowRef = useRef(false);
  const pendingCourtyardSpotRef = useRef<CourtyardInteractId | null>(null);
  const pendingStreetSpotRef = useRef<StreetInteractId | null>(null);
  const pendingStreetEastSpotRef = useRef<StreetEastInteractId | null>(null);
  const pendingFlowerGreenhouseSpotRef = useRef<FlowerGreenhouseInteractId | null>(null);
  const pendingTownBookstoreSpotRef = useRef<TownBookstoreInteractId | null>(null);
  const pendingBakeryWorkshopSpotRef = useRef<BakeryWorkshopInteractId | null>(null);
  const pendingLighthouseIslandSpotRef = useRef<LighthouseIslandInteractId | null>(null);
  const pendingAncientTeaRuinsSpotRef = useRef<AncientTeaRuinsInteractId | null>(null);
  const pendingMountainHotspringSpotRef = useRef<MountainHotspringInteractId | null>(null);
  const pendingTeaYardSpotRef = useRef<TeaYardInteractId | null>(null);
  const pendingSeaMarketSpotRef = useRef<SeaMarketInteractId | null>(null);
  const witheredTeaCountRef = useRef<number>(0);
  const finishedTeaCountRef = useRef<number>(0);
  const harvestedAncientTreesRef = useRef<Record<'ancient_tea_tree_1' | 'ancient_tea_tree_2', number | null>>({
    ancient_tea_tree_1: null,
    ancient_tea_tree_2: null,
  });
  const freshTeaLeafCountRef = useRef<number>(0);
  const eggCountRef = useRef<number>(2);
  const honeyCountRef = useRef<number>(1);
  const bakedPastryCountRef = useRef<number>(0);
  const lastEggHarvestDayRef = useRef<number>(-1);
  const lastHoneyHarvestDayRef = useRef<number>(-1);
  const greenhousePotStatesRef = useRef<Record<GreenhousePotId, GreenhousePotVisualState>>({
    camellia_spring: { wateredDay: null, harvestedDay: null },
    camellia_summer: { wateredDay: null, harvestedDay: null },
    camellia_autumn: { wateredDay: null, harvestedDay: null },
    camellia_winter: { wateredDay: null, harvestedDay: null },
    herb_mint: { wateredDay: null, harvestedDay: null },
    herb_rosemary: { wateredDay: null, harvestedDay: null },
  });
  const pendingDockSpotRef = useRef<DockInteractId | null>(null);
  const pendingDeepForestSpotRef = useRef<DeepForestInteractId | null>(null);
  const pendingLakeIslandSpotRef = useRef<LakeIslandInteractId | null>(null);
  const pendingSuanniaoInteractRef = useRef(false);
  const pendingPastureSpotRef = useRef<PastureInteractId | null>(null);
  const pendingMountainTrailSpotRef = useRef<MountainTrailInteractId | null>(null);
  const pendingMountainValleySpotRef = useRef<MountainValleyInteractId | null>(null);
  const pendingWangCabinSpotRef = useRef<WangCabinInteractId | null>(null);
  const pendingWangTalkRef = useRef(false);
  const pendingTeaCabinDoorRef = useRef(false);
  const pendingTeaCabinBackDoorRef = useRef(false);
  const dockBoatInspectedRef = useRef(false);
  const dockBoatPhaseRef = useRef<DockBoatRepairPhase>('broken');
  const hasAxeRef = useRef(false);
  const axeReforgePhaseRef = useRef<AxeReforgePhase>('not_started');
  const hasDeepHardwoodRef = useRef(false);
  const hasRiversideOreRef = useRef(false);
  const hasSteelAxeRef = useRef(false);
  const [hasSteelAxe, setHasSteelAxe] = useState(false);
  const woodCountRef = useRef(0);
  const choppedTreeIdsRef = useRef<string[]>([]);
  const dockLanternLitRef = useRef(true);
  const lastBottleDayRef = useRef<number | null>(null);
  const suanniaoRef = useRef<SuanniaoPetState>({
    adopted: false,
    following: false,
    x: TEA_CABIN_2F_SUANNIAO_HOME.x,
    y: TEA_CABIN_2F_SUANNIAO_HOME.y,
    dir: 'down',
    walkFrame: 0,
    isMoving: false,
    happyUntil: 0,
    trail: [],
  });
  const npcTurnTimerRef = useRef(0);
  const npcLookAroundTimerRef = useRef(0);
  const fogIntensityRef = useRef(initialScene === 'cabin' && initialTarget === 'cabin' ? 1 : 0);
  const fogClearingRef = useRef(false);
  const dialogueQueueRef = useRef<DialogueState[]>([]);
  const monologueTimerRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const playerShockTimerRef = useRef(0);
  const screenShakeTimerRef = useRef(0);
  const portraitShockTimerRef = useRef<number | null>(null);
  const sceneRef = useRef<SceneId>(initialScene);
  const doorUnlockedRef = useRef(initialScene === 'courtyard' || initialScene === 'valley');
  const doorAppearProgressRef = useRef(
    initialScene === 'courtyard' || initialScene === 'valley' ? 1 : 0
  );
  const pendingDoorUnlockRef = useRef(false);
  const isTransitioningRef = useRef(false);
  const isSleepingInBedRef = useRef(false);
  const isSickInBedRef = useRef(false);
  const [isSickInBedState, setIsSickInBedState] = useState(false);
  const pendingSickBedRestRef = useRef(false);
  const pendingSickRecoveryFinishRef = useRef(false);
  const lastCannotLeaveBedNoticeRef = useRef(0);
  const pendingSleepTransitionRef = useRef(false);
  const sleepPreFadeTimerRef = useRef<number | null>(null);
  const sleepBlackHoldTimerRef = useRef<number | null>(null);
  const sleepWakeDoneTimerRef = useRef<number | null>(null);
  const sleepZzzTimerRef = useRef(0);
  const sceneTransitionTimerRef = useRef<number | null>(null);
  const areaBannerTimerRef = useRef<number | null>(null);
  const courtyardVisitedRef = useRef(initialScene === 'courtyard');
  const valleyFlyoverStartedRef = useRef(initialScene === 'valley');
  const valleyFlyoverTimeRef = useRef(0);
  const valleyTitleShownRef = useRef(false);
  const valleyAutoTransitionedRef = useRef(false);
  const teaCabinDoorUnlockedRef = useRef(
    initialScene !== 'cabin' &&
      initialScene !== 'courtyard' &&
      initialScene !== 'valley' &&
      initialScene !== 'tea_cabin' &&
      initialScene !== 'tea_cabin_2f'
  );
  const notebookStoryTriggeredRef = useRef(false);
  const pendingTeleportToCheganRef = useRef(false);
  const pendingCheganLeaveRef = useRef(false);
  const pendingCheganTalkRef = useRef(false);
  const cheganPhaseRef = useRef<
    'none' | 'entering' | 'waiting' | 'talking' | 'leaving' | 'gone' | 'settled'
  >('none');
  const cheganNpcRef = useRef<NpcState>({
    id: 'chegan_npc',
    name: '车干',
    x: TEA_CABIN_CHEGAN_SPAWN.x,
    y: TEA_CABIN_CHEGAN_SPAWN.y,
    dir: TEA_CABIN_CHEGAN_SPAWN.dir,
    walkFrame: 0,
    isMoving: false,
    dialogueIndex: 0,
    portrait: CHEGAN_PORTRAIT_PATH,
  });
  const cheganLeaveAlphaRef = useRef(1);
  const cheganDoorOpenProgressRef = useRef(0);
  const cheganDoorSoundPlayedRef = useRef(false);
  const cheganStepTimerRef = useRef(0);
  const cheganAutoStartTimerRef = useRef<number | null>(null);
  const pastureIntroDoneRef = useRef(false);
  const pasturePhaseRef = useRef<'idle' | 'entering' | 'talking' | 'chegan_leaving' | 'done'>(
    'idle'
  );
  const pastureNaibaRef = useRef<NpcState>({
    id: 'naiba_npc',
    name: '奶爸',
    x: PASTURE_NAIBA_SPAWN.x,
    y: PASTURE_NAIBA_SPAWN.y,
    dir: PASTURE_NAIBA_SPAWN.dir,
    walkFrame: 0,
    isMoving: false,
    dialogueIndex: 0,
    portrait: NAIBA_PORTRAIT_PATH,
  });
  const pastureCheganRef = useRef<NpcState>({
    id: 'chegan_npc',
    name: '车干',
    x: PASTURE_CHEGAN_SPAWN.x,
    y: PASTURE_CHEGAN_SPAWN.y,
    dir: PASTURE_CHEGAN_SPAWN.dir,
    walkFrame: 0,
    isMoving: false,
    dialogueIndex: 0,
    portrait: CHEGAN_PORTRAIT_PATH,
  });
  const pastureCheganAlphaRef = useRef(0);
  const pastureCheganStepTimerRef = useRef(0);
  const pastureAutoStartTimerRef = useRef<number | null>(null);
  const pendingPastureNaibaTalkRef = useRef(false);
  const lastMilkClaimDayRef = useRef<number | null>(null);
  const lastPastureGiftDayRef = useRef<number | null>(null);
  const totalMilkClaimedRef = useRef(0);
  const missingCowQuestPhaseRef = useRef<MissingCowQuestPhase>('locked');
  const escortCowRef = useRef<EscortCowState>({
    x: 6.4,
    y: 7.9,
    dir: 'right',
    walkFrame: 0,
    isMoving: false,
  });
  const wangCabinNpcRef = useRef<NpcState>({
    id: 'wang_npc',
    name: '王教练',
    x: WANG_CABIN_NPC_SPAWN.x,
    y: WANG_CABIN_NPC_SPAWN.y,
    dir: WANG_CABIN_NPC_SPAWN.dir,
    walkFrame: 0,
    isMoving: false,
    dialogueIndex: 0,
    portrait: WANG_PORTRAIT_PATH,
  });

  const [activeSceneState, setActiveSceneState] = useState<SceneId>(initialScene);
  const [timeOfDayState, setTimeOfDayState] = useState<TimeOfDay>(cabinRef.current.timeOfDay);
  const [seasonState, setSeasonState] = useState<SeasonType>(cabinRef.current.season ?? 'spring');
  const [showValleyTitle, setShowValleyTitle] = useState(false);
  const [showIntro, setShowIntro] = useState(initialTarget === 'intro');
  const [wakeFadeOpacity, setWakeFadeOpacity] = useState(0);
  const [slowFadeTransition, setSlowFadeTransition] = useState(false);
  const [shelfStorageOpen, setShelfStorageOpen] = useState(false);
  const shelfStorageOpenRef = useRef(false);
  const [fishingQteOpen, setFishingQteOpen] = useState(false);
  const fishingQteOpenRef = useRef(false);
  const [fishingSource, setFishingSource] = useState<'pasture' | 'dock'>('pasture');
  const [fishingDexOpen, setFishingDexOpen] = useState(false);
  const fishingDexOpenRef = useRef(false);
  const [milkBoxOpen, setMilkBoxOpen] = useState(false);
  const milkBoxOpenRef = useRef(false);
  const [milkBoxBottles, setMilkBoxBottles] = useState<MilkBoxBottle[]>([]);
  const milkBoxBottlesRef = useRef<MilkBoxBottle[]>([]);
  const [teaBoxCount, setTeaBoxCount] = useState(0);
  const teaBoxCountRef = useRef(0);
  const [jiaozhuTeaTradeCount, setJiaozhuTeaTradeCount] = useState(0);
  const jiaozhuTeaTradeCountRef = useRef(0);
  const [jiaozhuOldFriendDone, setJiaozhuOldFriendDone] = useState(false);
  const jiaozhuOldFriendDoneRef = useRef(false);
  const [jiaozhuTradeOpen, setJiaozhuTradeOpen] = useState(false);
  const jiaozhuTradeOpenRef = useRef(false);
  const [choppingTreeId, setChoppingTreeId] = useState<string | null>(null);
  const choppingTreeIdRef = useRef<string | null>(null);
  const [bakeryGameOpen, setBakeryGameOpen] = useState(false);
  const bakeryGameOpenRef = useRef(false);
  const lastPracticeBakeDayRef = useRef<number>(-1);
  const [suanniaoMenuOpen, setSuanniaoMenuOpen] = useState(false);
  const suanniaoMenuOpenRef = useRef(false);
  const [fishingDexRecords, setFishingDexRecords] = useState<Record<string, CaughtFishRecord>>(() =>
    loadFishingDexRecords()
  );
  const fishingDexRecordsRef = useRef<Record<string, CaughtFishRecord>>(fishingDexRecords);
  const achievementCountersRef = useRef<AchievementCounters>(
    loadAchievementCounters(initialScene, 'teal', Object.keys(fishingDexRecords))
  );
  const [achievementToastQueue, setAchievementToastQueue] = useState<AchievementDefinition[]>([]);
  const achievementToastTimerRef = useRef<number | null>(null);
  const [shelfItems, setShelfItems] = useState<ShelfStorageItem[]>([]);
  const cheganCupClaimedRef = useRef(false);
  const pendingCheganTeaCeremonyRef = useRef(false);
  const teaCeremonyTimersRef = useRef<number[]>([]);
  const [blackScreenCaption, setBlackScreenCaption] = useState<string | null>(null);
  const showIntroRef = useRef(initialTarget === 'intro');
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [visibleChars, setVisibleChars] = useState(0);
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);
  const [portraitShock, setPortraitShock] = useState(false);
  const [areaBanner, setAreaBanner] = useState<string | null>(
    initialScene === 'tea_cabin_2f'
      ? '茶之屋 · 二楼'
      : initialScene === 'tea_cabin'
      ? '茶之屋 · 木屋'
      : initialScene === 'street'
      ? '青石茶巷 · 街道'
      : initialScene === 'street_east'
      ? '青石茶巷 · 前街'
      : initialScene === 'dock'
      ? '青石船坞 · 码头'
      : initialScene === 'deep_forest'
      ? '深山林区'
      : initialScene === 'lake_island'
      ? '湖心岛'
      : initialScene === 'pasture'
      ? '奶爸的牧场'
      : initialScene === 'mountain_trail'
      ? '青石山道 · 溪谷'
      : initialScene === 'mountain_valley'
      ? '苍翠山谷 · 木屋前'
      : initialScene === 'wang_cabin'
      ? '山谷木屋 · 室内'
      : initialScene === 'courtyard'
      ? '迷雾红枫林 · 屋外空地'
      : initialTarget === 'cabin'
      ? '神秘木屋'
      : null
  );

  useEffect(() => {
    showIntroRef.current = showIntro;
  }, [showIntro]);

  useEffect(() => {
    shelfStorageOpenRef.current = shelfStorageOpen;
  }, [shelfStorageOpen]);

  useEffect(() => {
    fishingQteOpenRef.current = fishingQteOpen;
  }, [fishingQteOpen]);

  useEffect(() => {
    fishingDexOpenRef.current = fishingDexOpen;
  }, [fishingDexOpen]);

  useEffect(() => {
    milkBoxOpenRef.current = milkBoxOpen;
  }, [milkBoxOpen]);

  useEffect(() => {
    teaBoxCountRef.current = teaBoxCount;
  }, [teaBoxCount]);

  useEffect(() => {
    jiaozhuTeaTradeCountRef.current = jiaozhuTeaTradeCount;
  }, [jiaozhuTeaTradeCount]);

  useEffect(() => {
    jiaozhuOldFriendDoneRef.current = jiaozhuOldFriendDone;
  }, [jiaozhuOldFriendDone]);

  useEffect(() => {
    jiaozhuTradeOpenRef.current = jiaozhuTradeOpen;
  }, [jiaozhuTradeOpen]);

  useEffect(() => {
    choppingTreeIdRef.current = choppingTreeId;
  }, [choppingTreeId]);

  useEffect(() => {
    bakeryGameOpenRef.current = bakeryGameOpen;
  }, [bakeryGameOpen]);

  useEffect(() => {
    suanniaoMenuOpenRef.current = suanniaoMenuOpen;
  }, [suanniaoMenuOpen]);

  const recordAchievementProgress = useCallback(
    (updater: (prev: AchievementCounters) => AchievementCounters) => {
      const updated = updater(achievementCountersRef.current);
      const { nextCounters, newlyUnlocked } = evaluateAchievements(
        updated,
        formatAchievementDate()
      );
      achievementCountersRef.current = nextCounters;
      saveAchievementCounters(nextCounters);
      if (newlyUnlocked.length > 0) {
        soundEngine.playAchievementUnlock();
        setAchievementToastQueue((prev) => [...prev, ...newlyUnlocked]);
      }
    },
    []
  );

  useEffect(() => {
    const { nextCounters } = evaluateAchievements(
      achievementCountersRef.current,
      formatAchievementDate()
    );
    if (nextCounters !== achievementCountersRef.current) {
      achievementCountersRef.current = nextCounters;
      saveAchievementCounters(nextCounters);
    }
  }, []);

  useEffect(() => {
    if (achievementToastQueue.length === 0) return;
    if (achievementToastTimerRef.current !== null) {
      clearTimeout(achievementToastTimerRef.current);
    }
    achievementToastTimerRef.current = window.setTimeout(() => {
      achievementToastTimerRef.current = null;
      setAchievementToastQueue((prev) => prev.slice(1));
    }, 3800);
    return () => {
      if (achievementToastTimerRef.current !== null) {
        clearTimeout(achievementToastTimerRef.current);
        achievementToastTimerRef.current = null;
      }
    };
  }, [achievementToastQueue]);

  const updateMilkBoxBottles = useCallback(
    (updater: (prev: MilkBoxBottle[]) => MilkBoxBottle[]) => {
      setMilkBoxBottles((prev) => {
        const next = updater(prev);
        milkBoxBottlesRef.current = next;
        return next;
      });
    },
    []
  );

  const rollDailyMilkSpoilage = useCallback(
    (newDayCount: number) => {
      updateMilkBoxBottles((prev) =>
        prev.map((bottle) => {
          if (bottle.spoiled || bottle.obtainedDay >= newDayCount) {
            return bottle;
          }
          const ageDays = newDayCount - bottle.obtainedDay;
          if (ageDays >= 2 || Math.random() < 0.65) {
            return { ...bottle, spoiled: true };
          }
          return bottle;
        })
      );
    },
    [updateMilkBoxBottles]
  );

  useEffect(() => {
    fishingDexRecordsRef.current = fishingDexRecords;
    try {
      window.localStorage.setItem(FISHING_DEX_STORAGE_KEY, JSON.stringify(fishingDexRecords));
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, [fishingDexRecords]);

  useEffect(() => {
    if (
      initialTarget === 'tea_cabin' ||
      initialTarget === 'tea_cabin_2f' ||
      initialTarget === 'street' ||
      initialTarget === 'street_east' ||
      initialTarget === 'dock' ||
      initialTarget === 'deep_forest' ||
      initialTarget === 'lake_island' ||
      initialTarget === 'pasture' ||
      initialTarget === 'mountain_trail' ||
      initialTarget === 'mountain_valley' ||
      initialTarget === 'wang_cabin' ||
      initialTarget === 'courtyard' ||
      initialTarget === 'cabin'
    ) {
      areaBannerTimerRef.current = window.setTimeout(() => {
        areaBannerTimerRef.current = null;
        setAreaBanner(null);
      }, 2800);
    }
    if (
      initialTarget === 'tea_cabin' ||
      initialTarget === 'tea_cabin_2f' ||
      initialTarget === 'street' ||
      initialTarget === 'street_east' ||
      initialTarget === 'dock' ||
      initialTarget === 'deep_forest' ||
      initialTarget === 'lake_island' ||
      initialTarget === 'pasture' ||
      initialTarget === 'mountain_trail' ||
      initialTarget === 'mountain_valley' ||
      initialTarget === 'wang_cabin'
    ) {
      const unlockAudio = () => {
        soundEngine.resumeAudio();
        if (sceneRef.current === 'tea_cabin') {
          teaBgmTimeRef.current = cabinRef.current.timeOfDay;
          teaBgmWeatherRef.current = cabinRef.current.weather;
          teaBgmWindowRef.current = cabinRef.current.windowOpen;
          soundEngine.startTeaCabinMusic(
            cabinRef.current.timeOfDay,
            cabinRef.current.weather,
            cabinRef.current.windowOpen,
            1.8
          );
        } else if (
          sceneRef.current === 'tea_cabin_2f' ||
          sceneRef.current === 'street' ||
          sceneRef.current === 'street_east' ||
          sceneRef.current === 'dock' ||
          sceneRef.current === 'deep_forest' ||
          sceneRef.current === 'lake_island' ||
          sceneRef.current === 'pasture' ||
          sceneRef.current === 'mountain_trail' ||
          sceneRef.current === 'mountain_valley' ||
          sceneRef.current === 'wang_cabin'
        ) {
          soundEngine.startMusic();
        }
        if (
          (sceneRef.current === 'tea_cabin' ||
            sceneRef.current === 'tea_cabin_2f' ||
            sceneRef.current === 'street' ||
            sceneRef.current === 'street_east' ||
            sceneRef.current === 'dock' ||
            sceneRef.current === 'deep_forest' ||
            sceneRef.current === 'lake_island' ||
            sceneRef.current === 'pasture' ||
            sceneRef.current === 'mountain_trail' ||
            sceneRef.current === 'mountain_valley' ||
            sceneRef.current === 'wang_cabin') &&
          cabinRef.current.weather === 'rainy'
        ) {
          const rainOpen =
            sceneRef.current === 'street' ||
            sceneRef.current === 'street_east' ||
            sceneRef.current === 'dock' ||
            sceneRef.current === 'deep_forest' ||
            sceneRef.current === 'lake_island' ||
            sceneRef.current === 'pasture' ||
            sceneRef.current === 'mountain_trail' ||
            sceneRef.current === 'mountain_valley'
              ? true
              : sceneRef.current === 'wang_cabin'
              ? false
              : cabinRef.current.windowOpen;
          rainPlayingRef.current = true;
          rainWindowOpenRef.current = rainOpen;
          soundEngine.setRainAmbience(true, rainOpen);
        }
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
      };
      window.addEventListener('pointerdown', unlockAudio, { once: true });
      window.addEventListener('keydown', unlockAudio, { once: true });
      return () => {
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
      };
    }
  }, [initialTarget]);

  useEffect(() => {
    const criticalSrcs: string[] = [
      resolvePlayerPortrait(playerRef.current.outfitId),
      '/assets/huacheng_portrait.png',
    ];
    if (initialTarget === 'intro') {
      criticalSrcs.push(
        '/assets/aistudio/1_b9f47019.png',
        '/assets/aistudio/2_7e3a0c39.png',
        '/assets/aistudio/3_99c0f93b.png'
      );
    }
    const idleSrcs: string[] = [
      CHEGAN_PORTRAIT_PATH,
      NAIBA_PORTRAIT_PATH,
      WANG_PORTRAIT_PATH,
      ...Object.values(PLAYER_PORTRAIT_MAP),
      CHEGAN_MASTER_CUP_IMAGE_PATH,
    ];
    return runTieredAssetPreload(criticalSrcs, idleSrcs, [
      () => prewarmTransparentSprite(CHEGAN_MASTER_CUP_IMAGE_PATH),
    ]);
  }, [initialTarget]);

  useEffect(() => {
    return () => {
      if (monologueTimerRef.current !== null) {
        clearTimeout(monologueTimerRef.current);
      }
      if (portraitShockTimerRef.current !== null) {
        clearTimeout(portraitShockTimerRef.current);
      }
      if (sceneTransitionTimerRef.current !== null) {
        clearTimeout(sceneTransitionTimerRef.current);
      }
      if (areaBannerTimerRef.current !== null) {
        clearTimeout(areaBannerTimerRef.current);
      }
      if (sleepPreFadeTimerRef.current !== null) {
        clearTimeout(sleepPreFadeTimerRef.current);
      }
      if (sleepBlackHoldTimerRef.current !== null) {
        clearTimeout(sleepBlackHoldTimerRef.current);
      }
      if (sleepWakeDoneTimerRef.current !== null) {
        clearTimeout(sleepWakeDoneTimerRef.current);
      }
      if (cheganAutoStartTimerRef.current !== null) {
        clearTimeout(cheganAutoStartTimerRef.current);
      }
      if (pastureAutoStartTimerRef.current !== null) {
        clearTimeout(pastureAutoStartTimerRef.current);
      }
      for (const timerId of teaCeremonyTimersRef.current) {
        clearTimeout(timerId);
      }
      teaCeremonyTimersRef.current = [];
    };
  }, []);

  const handleIntroComplete = useCallback(() => {
    fogIntensityRef.current = 1;
    fogClearingRef.current = false;
    setSlowFadeTransition(false);
    setWakeFadeOpacity(1);
    setShowIntro(false);
    keysRef.current.clear();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setWakeFadeOpacity(0);
      });
    });
    if (monologueTimerRef.current !== null) {
      clearTimeout(monologueTimerRef.current);
    }
    monologueTimerRef.current = window.setTimeout(() => {
      monologueTimerRef.current = null;
      soundEngine.playClick();
      dialogueQueueRef.current = INTRO_MONOLOGUE_LINES.slice(1).map((line) => ({
        speaker: '我',
        text: line,
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      }));
      setDialogue({
        speaker: '我',
        text: INTRO_MONOLOGUE_LINES[0],
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      });
    }, 650);
  }, []);
  const dialogueRef = useRef<DialogueState | null>(null);
  const visibleCharsRef = useRef(0);

  useEffect(() => {
    dialogueRef.current = dialogue;
  }, [dialogue]);

  useEffect(() => {
    visibleCharsRef.current = visibleChars;
  }, [visibleChars]);

  useEffect(() => {
    if (!dialogue) {
      setVisibleChars(0);
      return;
    }

    setVisibleChars(0);
    let current = 0;
    const total = dialogue.text.length;
    let timerId: number | null = null;

    const step = () => {
      current++;
      setVisibleChars(current);

      const ch = dialogue.text[current - 1];
      if (ch && !/[\s“”「」，。？！、…]/u.test(ch) && current % 2 === 1) {
        soundEngine.playDialogueBlip();
      }

      if (current < total) {
        const isPauseChar = ch && /[，。？！…]/u.test(ch);
        timerId = window.setTimeout(step, isPauseChar ? 125 : 42);
      }
    };

    timerId = window.setTimeout(step, 42);
    return () => {
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [dialogue]);

  const spawnParticle = useCallback(
    (
      x: number,
      y: number,
      kind: Particle['kind'],
      vx = 0,
      vy = -12,
      maxLife = 1.1,
      color?: string
    ) => {
      particlesRef.current.push({
        id: nextParticleId.current++,
        x,
        y,
        vx,
        vy,
        life: maxLife,
        maxLife,
        kind,
        color,
      });
    },
    []
  );

  const triggerPlayerShock = useCallback(() => {
    playerShockTimerRef.current = 1.35;
    screenShakeTimerRef.current = 0.45;
    soundEngine.playShockPop();

    setPortraitShock(true);
    if (portraitShockTimerRef.current !== null) {
      clearTimeout(portraitShockTimerRef.current);
    }
    portraitShockTimerRef.current = window.setTimeout(() => {
      portraitShockTimerRef.current = null;
      setPortraitShock(false);
    }, 320);

    const player = playerRef.current;
    const originX = player.x * TILE_SIZE;
    const originY = player.y * TILE_SIZE - 14;
    const sparkColors = ['#FFE066', '#FF594F', '#FFF3D6', '#FF8266'];
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.25;
      const speed = 26 + Math.random() * 18;
      spawnParticle(
        originX,
        originY,
        'sparkle',
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 8,
        0.48,
        sparkColors[i % sparkColors.length]
      );
    }
  }, [spawnParticle]);

  const showAreaBanner = useCallback((label: string, durationMs = 2800) => {
    setAreaBanner(label);
    if (areaBannerTimerRef.current !== null) {
      clearTimeout(areaBannerTimerRef.current);
    }
    areaBannerTimerRef.current = window.setTimeout(() => {
      areaBannerTimerRef.current = null;
      setAreaBanner(null);
    }, durationMs);
  }, []);

  const unlockCabinExitDoor = useCallback(() => {
    if (doorUnlockedRef.current) return;
    doorUnlockedRef.current = true;
    doorAppearProgressRef.current = 0;
    soundEngine.playDoorAppear();

    const originX = CABIN_DOOR.x * TILE_SIZE;
    const originY = 174;
    const sparkColors = ['#FFF1BA', '#F2C94C', '#FFD0A4', '#E55B4D'];
    for (let i = 0; i < 12; i++) {
      const vx = (Math.random() - 0.5) * 44;
      const vy = -10 - Math.random() * 26;
      spawnParticle(
        originX + (Math.random() - 0.5) * 20,
        originY - Math.random() * 4,
        'sparkle',
        vx,
        vy,
        0.75,
        sparkColors[i % sparkColors.length]
      );
    }
  }, [spawnParticle]);

  const enterScene = useCallback(
    (nextScene: SceneId) => {
      if (isTransitioningRef.current) return;
      isTransitioningRef.current = true;
      const prevScene = sceneRef.current;
      const isValleyToTeaCabin = prevScene === 'valley' && nextScene === 'tea_cabin';
      const isStairsTransition =
        (prevScene === 'tea_cabin' && nextScene === 'tea_cabin_2f') ||
        (prevScene === 'tea_cabin_2f' && nextScene === 'tea_cabin');
      if (isStairsTransition) {
        soundEngine.playFootstep();
        window.setTimeout(() => soundEngine.playFootstep(), 140);
      } else {
        soundEngine.playDoorOpen();
      }
      keysRef.current.clear();
      pendingTalkRef.current = false;
      pendingExitDoorRef.current = false;
      pendingWindowRef.current = false;
      pendingStairsRef.current = false;
      pendingClockRef.current = false;
      pendingGramophoneRef.current = false;
      pendingFireplaceRef.current = false;
      pendingShelfRef.current = false;
      pendingTeaTableRef.current = false;
      pendingReadingNookRef.current = false;
      pendingNotebookRef.current = false;
      pendingClothesRackRef.current = false;
      pendingWardrobeRef.current = false;
      pendingMirrorRef.current = false;
      pendingCurtainRef.current = false;
      pendingWindowCurtainRef.current = false;
      pendingFloorLampRef.current = false;
      pendingNightstandRef.current = false;
      pendingBedRef.current = false;
      pendingCatRef.current = false;
      pendingCatTreeRef.current = false;
      pendingCheganTalkRef.current = false;
      pendingTeleportToCheganRef.current = false;
      pendingCheganLeaveRef.current = false;
      isSleepingInBedRef.current = false;
      isSickInBedRef.current = false;
      setIsSickInBedState(false);
      pendingSickBedRestRef.current = false;
      pendingSickRecoveryFinishRef.current = false;
      pendingSleepTransitionRef.current = false;
      pendingCheganTeaCeremonyRef.current = false;
      for (const timerId of teaCeremonyTimersRef.current) {
        clearTimeout(timerId);
      }
      teaCeremonyTimersRef.current = [];
      setBlackScreenCaption(null);
      if (cheganAutoStartTimerRef.current !== null) {
        clearTimeout(cheganAutoStartTimerRef.current);
        cheganAutoStartTimerRef.current = null;
      }
      if (
        prevScene === 'tea_cabin' &&
        nextScene !== 'tea_cabin' &&
        cheganPhaseRef.current !== 'none' &&
        cheganPhaseRef.current !== 'settled'
      ) {
        cheganPhaseRef.current = 'gone';
        cheganDoorOpenProgressRef.current = 0;
        cheganNpcRef.current.isMoving = false;
      }
      if (sleepPreFadeTimerRef.current !== null) {
        clearTimeout(sleepPreFadeTimerRef.current);
        sleepPreFadeTimerRef.current = null;
      }
      if (sleepBlackHoldTimerRef.current !== null) {
        clearTimeout(sleepBlackHoldTimerRef.current);
        sleepBlackHoldTimerRef.current = null;
      }
      if (sleepWakeDoneTimerRef.current !== null) {
        clearTimeout(sleepWakeDoneTimerRef.current);
        sleepWakeDoneTimerRef.current = null;
      }
      catWasNearRef.current = false;
      pendingPlantRef.current = null;
      pendingCourtyardSpotRef.current = null;
      pendingStreetSpotRef.current = null;
      pendingStreetEastSpotRef.current = null;
      pendingDockSpotRef.current = null;
      pendingDeepForestSpotRef.current = null;
      pendingLakeIslandSpotRef.current = null;
      pendingSuanniaoInteractRef.current = false;
      pendingPastureSpotRef.current = null;
      pendingMountainTrailSpotRef.current = null;
      pendingMountainValleySpotRef.current = null;
      pendingWangCabinSpotRef.current = null;
      pendingWangTalkRef.current = false;
      pendingPastureNaibaTalkRef.current = false;
      pendingTeaCabinDoorRef.current = false;
      pendingTeaCabinBackDoorRef.current = false;
      if (pastureAutoStartTimerRef.current !== null) {
        clearTimeout(pastureAutoStartTimerRef.current);
        pastureAutoStartTimerRef.current = null;
      }
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      playerRef.current.isMoving = false;
      playerRef.current.walkFrame = 0;
      setShelfStorageOpen(false);
      setFishingQteOpen(false);
      setFishingDexOpen(false);
      setMilkBoxOpen(false);
      setJiaozhuTradeOpen(false);
      setChoppingTreeId(null);
      setBakeryGameOpen(false);
      setSuanniaoMenuOpen(false);
      setSlowFadeTransition(isValleyToTeaCabin);
      setWakeFadeOpacity(1);

      if (sceneTransitionTimerRef.current !== null) {
        clearTimeout(sceneTransitionTimerRef.current);
      }
      const blackHoldMs = isValleyToTeaCabin ? 2200 : 450;
      sceneTransitionTimerRef.current = window.setTimeout(() => {
        sceneTransitionTimerRef.current = null;
        if (canvasRef.current) {
          const dims = getSceneCanvasDimensions(nextScene);
          canvasRef.current.width = dims.width;
          canvasRef.current.height = dims.height;
        }
        sceneRef.current = nextScene;
        setActiveSceneState(nextScene);
        recordAchievementProgress((prev) =>
          prev.visitedScenes.includes(nextScene)
            ? prev
            : { ...prev, visitedScenes: [...prev.visitedScenes, nextScene] }
        );
        particlesRef.current = [];
        const player = playerRef.current;

        if (nextScene === 'courtyard') {
          soundEngine.stopTeaCabinMusic(0.5);
          player.x = 8.0;
          player.y = 4.05;
          player.dir = 'down';
          showAreaBanner('迷雾红枫林 · 屋外空地');
        } else if (nextScene === 'valley') {
          soundEngine.stopTeaCabinMusic(0.5);
          player.x = 8.0;
          player.y = 8.5;
          player.dir = 'up';
          valleyFlyoverStartedRef.current = false;
          valleyFlyoverTimeRef.current = 0;
          valleyTitleShownRef.current = false;
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          if (areaBannerTimerRef.current !== null) {
            clearTimeout(areaBannerTimerRef.current);
            areaBannerTimerRef.current = null;
          }
          setAreaBanner(null);
        } else if (nextScene === 'tea_cabin') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          soundEngine.stopMusic();
          teaBgmTimeRef.current = cabinRef.current.timeOfDay;
          teaBgmWeatherRef.current = cabinRef.current.weather;
          teaBgmWindowRef.current = cabinRef.current.windowOpen;
          soundEngine.startTeaCabinMusic(
            cabinRef.current.timeOfDay,
            cabinRef.current.weather,
            cabinRef.current.windowOpen,
            isValleyToTeaCabin ? 2.4 : 1.8
          );
          if (totalMilkClaimedRef.current > 0) {
            const chegan = cheganNpcRef.current;
            chegan.x = TEA_CABIN_CHEGAN_SETTLED.x;
            chegan.y = TEA_CABIN_CHEGAN_SETTLED.y;
            chegan.dir = TEA_CABIN_CHEGAN_SETTLED.dir;
            chegan.walkFrame = 0;
            chegan.isMoving = false;
            cheganLeaveAlphaRef.current = 1;
            cheganDoorOpenProgressRef.current = 0;
            cheganDoorSoundPlayedRef.current = false;
            cheganPhaseRef.current = 'settled';
          }
          if (
            prevScene !== 'valley' &&
            cheganPhaseRef.current !== 'entering' &&
            cheganPhaseRef.current !== 'waiting' &&
            cheganPhaseRef.current !== 'talking'
          ) {
            teaCabinDoorUnlockedRef.current = true;
          }
          if (prevScene === 'tea_cabin_2f') {
            player.x = 3.85;
            player.y = 9.8;
            player.dir = 'right';
          } else if (prevScene === 'tea_yard') {
            player.x = 1.95;
            player.y = 5.5;
            player.dir = 'right';
          } else if (prevScene === 'street') {
            player.x = 8.0;
            player.y = 9.95;
            player.dir = 'up';
          } else {
            player.x = 8.0;
            player.y = 6.6;
            player.dir = 'down';
          }
          showAreaBanner('茶之屋 · 木屋', isValleyToTeaCabin ? 4000 : 2800);
        } else if (nextScene === 'tea_cabin_2f') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          soundEngine.stopTeaCabinMusic(0.5);
          if (prevScene === 'valley') {
            soundEngine.stopMusic();
          }
          soundEngine.startMusic();
          player.x = 3.85;
          player.y = 9.8;
          player.dir = 'right';
          showAreaBanner('茶之屋 · 二楼');
        } else if (nextScene === 'street') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          if (prevScene === 'street_east') {
            player.x = 14.35;
            player.y = 6.75;
            player.dir = 'left';
          } else if (prevScene === 'mountain_trail') {
            player.x = 1.45;
            player.y = 6.75;
            player.dir = 'right';
          } else if (prevScene === 'bakery_workshop') {
            player.x = 13.85;
            player.y = 4.1;
            player.dir = 'down';
          } else {
            player.x = 4.5;
            player.y = 4.05;
            player.dir = 'down';
          }
          showAreaBanner('青石茶巷 · 街道');
        } else if (nextScene === 'mountain_trail') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          if (prevScene === 'mountain_valley') {
            player.x = 3.25;
            player.y = 3.05;
            player.dir = 'down';
          } else {
            player.x = 14.35;
            player.y = 6.75;
            player.dir = 'left';
          }
          showAreaBanner('青石山道 · 溪谷');
        } else if (nextScene === 'mountain_valley') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          if (prevScene === 'wang_cabin') {
            player.x = 8.0;
            player.y = 6.15;
            player.dir = 'down';
          } else if (prevScene === 'deep_forest') {
            player.x = 1.45;
            player.y = 7.45;
            player.dir = 'right';
          } else if (prevScene === 'mountain_hotspring') {
            player.x = 13.6;
            player.y = 5.3;
            player.dir = 'down';
          } else {
            player.x = 8.0;
            player.y = 10.35;
            player.dir = 'up';
          }
          showAreaBanner('苍翠山谷 · 木屋前');
        } else if (nextScene === 'wang_cabin') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.95;
          player.dir = 'up';
          wangCabinNpcRef.current.dir = WANG_CABIN_NPC_SPAWN.dir;
          showAreaBanner('山谷木屋 · 室内');
        } else if (nextScene === 'flower_greenhouse') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.8;
          player.dir = 'up';
          showAreaBanner('东街 · 花房温室');
        } else if (nextScene === 'town_bookstore') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.8;
          player.dir = 'up';
          showAreaBanner('东街 · 小镇书屋');
        } else if (nextScene === 'bakery_workshop') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.8;
          player.dir = 'up';
          showAreaBanner('西街 · 烘焙工坊');
        } else if (nextScene === 'lighthouse_island') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.4;
          player.dir = 'up';
          showAreaBanner('迷雾灯塔岛');
        } else if (nextScene === 'ancient_tea_ruins') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 14.2;
          player.y = 6.75;
          player.dir = 'left';
          showAreaBanner('古茶园遗迹');
        } else if (nextScene === 'mountain_hotspring') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.6;
          player.dir = 'up';
          showAreaBanner('山涧温泉');
        } else if (nextScene === 'tea_yard') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.6;
          player.dir = 'up';
          showAreaBanner('茶室后院 · 晒茶坪');
        } else if (nextScene === 'sea_market') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.4;
          player.dir = 'up';
          showAreaBanner('远海 · 海上之市');
        } else if (nextScene === 'street_east') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          if (prevScene === 'pasture') {
            player.x = 8.0;
            player.y = 10.35;
            player.dir = 'up';
          } else if (prevScene === 'dock') {
            player.x = 14.35;
            player.y = 6.75;
            player.dir = 'left';
          } else if (prevScene === 'flower_greenhouse') {
            player.x = 5.85;
            player.y = 4.15;
            player.dir = 'down';
          } else if (prevScene === 'town_bookstore') {
            player.x = 14.85;
            player.y = 4.2;
            player.dir = 'down';
          } else {
            player.x = 1.45;
            player.y = 6.75;
            player.dir = 'right';
          }
          showAreaBanner('青石茶巷 · 前街');
        } else if (nextScene === 'dock') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          if (prevScene === 'lake_island') {
            player.x = 4.65;
            player.y = 7.4;
            player.dir = 'down';
          } else {
            player.x = 1.45;
            player.y = 6.75;
            player.dir = 'right';
          }
          showAreaBanner('青石船坞 · 码头');
        } else if (nextScene === 'deep_forest') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          if (prevScene === 'ancient_tea_ruins') {
            player.x = 1.65;
            player.y = 6.75;
            player.dir = 'right';
          } else {
            player.x = 14.35;
            player.y = 6.75;
            player.dir = 'left';
          }
          showAreaBanner('深山林区');
        } else if (nextScene === 'lake_island') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 9.0;
          player.dir = 'up';
          showAreaBanner('湖心岛');
        } else if (nextScene === 'pasture') {
          valleyAutoTransitionedRef.current = false;
          setShowValleyTitle(false);
          fogIntensityRef.current = 0;
          fogClearingRef.current = false;
          teaCabinDoorUnlockedRef.current = true;
          soundEngine.stopTeaCabinMusic(0.5);
          soundEngine.startMusic();
          player.x = 8.0;
          player.y = 3.25;
          player.dir = 'down';

          const naiba = pastureNaibaRef.current;
          naiba.x = PASTURE_NAIBA_SPAWN.x;
          naiba.y = PASTURE_NAIBA_SPAWN.y;
          naiba.isMoving = false;
          naiba.walkFrame = 0;

          if (!pastureIntroDoneRef.current) {
            naiba.dir = 'up';
            const pastureChegan = pastureCheganRef.current;
            pastureChegan.x = PASTURE_CHEGAN_SPAWN.x;
            pastureChegan.y = PASTURE_CHEGAN_SPAWN.y;
            pastureChegan.dir = PASTURE_CHEGAN_SPAWN.dir;
            pastureChegan.isMoving = false;
            pastureChegan.walkFrame = 0;
            pastureCheganAlphaRef.current = 1;
            pasturePhaseRef.current = 'entering';

            if (pastureAutoStartTimerRef.current !== null) {
              clearTimeout(pastureAutoStartTimerRef.current);
            }
            pastureAutoStartTimerRef.current = window.setTimeout(() => {
              pastureAutoStartTimerRef.current = null;
              if (sceneRef.current === 'pasture' && pasturePhaseRef.current === 'entering') {
                playerRef.current.targetX = PASTURE_CHEGAN_SPAWN.playerMeetX;
                playerRef.current.targetY = PASTURE_CHEGAN_SPAWN.playerMeetY;
              }
            }, 460);
          } else {
            naiba.dir = PASTURE_NAIBA_SPAWN.dir;
            pastureCheganAlphaRef.current = 0;
            pasturePhaseRef.current = 'done';
          }

          showAreaBanner('奶爸的牧场');
        } else {
          soundEngine.stopTeaCabinMusic(0.5);
          player.x = 8.0;
          player.y = 10.15;
          player.dir = 'up';
          showAreaBanner('神秘木屋');
        }

        const sn = suanniaoRef.current;
        if (sn.adopted && sn.following && nextScene !== 'valley') {
          sn.x = Math.max(1.2, Math.min(14.8, player.x - 0.75));
          sn.y = Math.max(2.5, Math.min(10.8, player.y + 0.12));
          sn.dir = player.dir;
          sn.isMoving = false;
          sn.walkFrame = 0;
        }

        if (
          missingCowQuestPhaseRef.current === 'cow_escorting' &&
          (nextScene === 'deep_forest' ||
            nextScene === 'mountain_valley' ||
            nextScene === 'mountain_trail' ||
            nextScene === 'street' ||
            nextScene === 'street_east' ||
            nextScene === 'pasture')
        ) {
          const cowOffsetX = player.dir === 'right' ? -1.05 : player.dir === 'left' ? 1.05 : -0.45;
          const cowOffsetY = player.dir === 'down' ? -0.85 : player.dir === 'up' ? 0.85 : 0.18;
          const ec = escortCowRef.current;
          ec.x = Math.max(1.5, Math.min(14.5, player.x + cowOffsetX));
          ec.y = Math.max(2.9, Math.min(10.3, player.y + cowOffsetY));
          ec.dir = player.x >= ec.x ? 'right' : 'left';
          ec.isMoving = false;
          ec.walkFrame = 0;
        }

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setWakeFadeOpacity(0);
            isTransitioningRef.current = false;
          });
        });

        if (nextScene === 'courtyard' && !courtyardVisitedRef.current) {
          courtyardVisitedRef.current = true;
          if (monologueTimerRef.current !== null) {
            clearTimeout(monologueTimerRef.current);
          }
          monologueTimerRef.current = window.setTimeout(() => {
            monologueTimerRef.current = null;
            soundEngine.playClick();
            setDialogue({
              speaker: '蒜泥',
              text: '“门外居然是一片红枫与轻雾笼罩的林间空地……前面似乎还能继续往前走。”',
              playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
            });
          }, 600);
        } else if (nextScene === 'valley') {
          if (monologueTimerRef.current !== null) {
            clearTimeout(monologueTimerRef.current);
          }
          monologueTimerRef.current = window.setTimeout(() => {
            monologueTimerRef.current = null;
            soundEngine.playClick();
            dialogueQueueRef.current = [
              {
                speaker: '蒜泥',
                text: '“继续前进吧。”',
                playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
              },
            ];
            setDialogue({
              speaker: '蒜泥',
              text: '“回去的路似乎消失了。”',
              playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
            });
          }, 550);
        }
      }, blackHoldMs);
    },
    [showAreaBanner]
  );

  const interactCourtyard = useCallback(
    (spotId: CourtyardInteractId) => {
      if (spotId === 'cabin_door') {
        enterScene('cabin');
        return;
      }
      if (spotId === 'south_gate') {
        enterScene('valley');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'stone_lantern') {
        setDialogue({
          speaker: '旁白',
          text: '石灯笼内微弱的灯火在灰雾间轻轻摇曳，不知是谁早已将它点亮。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      } else if (spotId === 'red_butterfly') {
        setDialogue({
          speaker: '蒜泥',
          text: '“又是这只赤红色的蝴蝶……难道一直在指引着我往林子深处走吗？”',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        });
      }
    },
    [enterScene]
  );

  const interactStreet = useCallback(
    (spotId: StreetInteractId) => {
      if (spotId === 'west_mountain') {
        enterScene('mountain_trail');
        return;
      }
      if (spotId === 'tea_cabin_door') {
        enterScene('tea_cabin');
        return;
      }
      if (spotId === 'east_street') {
        enterScene('street_east');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'milk_crate') {
        playerRef.current.dir = 'up';
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        keysRef.current.clear();
        soundEngine.playClick();
        setMilkBoxOpen(true);
        return;
      } else if (spotId === 'street_sign') {
        playerRef.current.dir = 'down';
        setDialogue({
          speaker: '旁白',
          text: '木制路牌上刻着“青石茶巷”——往东通往镇上市集与牧场，往西沿着青石山道则可进山去往苍翠山谷。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      } else if (spotId === 'bakery_shop') {
        enterScene('bakery_workshop');
      }
    },
    [enterScene]
  );

  const interactMountainTrail = useCallback(
    (spotId: MountainTrailInteractId) => {
      if (spotId === 'east_street') {
        enterScene('street');
        return;
      }
      if (spotId === 'north_valley') {
        enterScene('mountain_valley');
        return;
      }
      soundEngine.playClick();
      const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
      if (spotId === 'stream_bridge') {
        playerRef.current.dir = 'left';
        setDialogue({
          speaker: '旁白',
          text: '老松木搭成的溪谷小桥横跨在清冽山泉上，桥栏边的风灯在山风中轻轻晃动，桥下溪水叮咚作响。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'mountain_shrine') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '苔藓石灯笼旁的进山木牌上用红漆写着：“西北石阶通往苍翠山谷 · 王教练木屋”。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'trail_tracks') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text:
            missingCowQuestPhaseRef.current === 'given' ||
            missingCowQuestPhaseRef.current === 'clue_found'
              ? '溪西边松软的泥道上印着一串深浅不一的牛蹄印，一路往西北石阶上的「苍翠山谷」延伸而去……顺着山谷往西走多半就能找到线索。'
              : '山道旁的湿润泥土上偶尔能看见野生动物与牛羊经过时留下的浅浅蹄印。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'riverside_ore') {
        if (axeReforgePhaseRef.current !== 'collecting' || hasRiversideOreRef.current) return;
        hasRiversideOreRef.current = true;
        playerRef.current.dir = 'down';
        soundEngine.playOrePickUp();
        for (let i = 0; i < 5; i++) {
          spawnParticle(
            9.75 * TILE_SIZE + (Math.random() - 0.5) * 12,
            8.3 * TILE_SIZE - Math.random() * 8,
            'sparkle',
            (Math.random() - 0.5) * 14,
            -16 - Math.random() * 8,
            0.95,
            i % 2 === 0 ? '#8CE0FF' : '#FFF1A6'
          );
        }
        const bothCollected = hasDeepHardwoodRef.current;
        setDialogue({
          speaker: '旁白',
          text: bothCollected
            ? '从溪畔卵石滩捡起一块泛着冷冽蓝光的【河边矿石】！深山硬木与河边矿石都已集齐（2/2），快回山谷木屋找王教练重铸斧头吧！'
            : '从溪畔卵石滩捡起一块泛着冷冽蓝光的【河边矿石】！（重铸材料 1/2，还需前往「深山林区」拾取深山硬木）',
          playerPortrait,
          isNarration: true,
        });
      }
    },
    [enterScene, spawnParticle]
  );

  const interactMountainValley = useCallback(
    (spotId: MountainValleyInteractId) => {
      if (spotId === 'south_trail') {
        enterScene('mountain_trail');
        return;
      }
      if (spotId === 'west_deep_forest') {
        enterScene('deep_forest');
        return;
      }
      if (spotId === 'north_hotspring') {
        enterScene('mountain_hotspring');
        return;
      }
      if (spotId === 'wang_cabin_door') {
        enterScene('wang_cabin');
        return;
      }
      const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
      if (spotId === 'firewood_pile') {
        soundEngine.playClick();
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '木屋左侧码着齐整干燥的白桦劈柴，树桩上还牢牢楔着一柄擦得锃亮的伐木斧，看来木屋主人十分勤快。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'mail_lantern_post') {
        soundEngine.playClick();
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '门廊右侧的松木灯柱上挂着一块刻字木牌——“山谷木屋 · 王教练居所”，铜提灯在山雾中暖融融地亮着。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'valley_tracks') {
        playerRef.current.dir = 'left';
        const phase = missingCowQuestPhaseRef.current;
        if (phase === 'given' || phase === 'clue_found') {
          if (phase === 'given') {
            missingCowQuestPhaseRef.current = 'clue_found';
          }
          soundEngine.playCowbellClink();
          spawnParticle(4.5 * TILE_SIZE, 7.2 * TILE_SIZE, 'sparkle');
          setDialogue({
            speaker: '旁白',
            text: '山谷西侧的泥路上印着一串新鲜的偶蹄印，草丛里还勾着一小截牧场红绳与嚼碎的三叶草！蹄印笔直往西通进了「深山林区」，风里似乎还飘来一声轻轻的“哞——”。',
            playerPortrait,
            isNarration: true,
          });
        } else {
          soundEngine.playClick();
        }
      } else if (spotId === 'valley_overlook') {
        playerRef.current.dir = 'right';
        const phase = missingCowQuestPhaseRef.current;
        if (phase === 'given' || phase === 'clue_found') {
          if (phase === 'given') {
            missingCowQuestPhaseRef.current = 'clue_found';
          }
          soundEngine.playCowbellClink();
          spawnParticle(13.1 * TILE_SIZE, 8.2 * TILE_SIZE, 'sparkle');
          setDialogue({
            speaker: '旁白',
            text: '木栅栏边留着一撮被嚼过的鲜嫩高山草叶与清晰的牛蹄印，顺着泥路折向西边——看来那头贪玩的奶牛正是从这里跑进「深山林区」去了！',
            playerPortrait,
            isNarration: true,
          });
        } else {
          soundEngine.playClick();
          setDialogue({
            speaker: '旁白',
            text: '站在木栅栏旁向下俯瞰，层叠的苍翠松林与青石山道尽收眼底，阵阵山风带着松脂清香拂面而来。',
            playerPortrait,
            isNarration: true,
          });
        }
      }
    },
    [enterScene, spawnParticle]
  );

  const interactWangCoach = useCallback(() => {
    const player = playerRef.current;
    const wang = wangCabinNpcRef.current;
    player.targetX = null;
    player.targetY = null;
    player.isMoving = false;
    player.walkFrame = 0;
    player.dir = directionToward(player.x, player.y, wang.x, wang.y);
    wang.dir = directionToward(wang.x, wang.y, player.x, player.y);

    const playerPortrait = resolvePlayerPortrait(player.outfitId);
    const phase = missingCowQuestPhaseRef.current;
    soundEngine.playClick();

    if (phase === 'given' || phase === 'clue_found') {
      if (phase === 'given') {
        missingCowQuestPhaseRef.current = 'clue_found';
      }
      const entries: DialogueState[] = [
        {
          speaker: '蒜泥',
          text: '“王教练！镇上牧场的奶爸有一头黑白花奶牛走丢了，脚印一路进山到了山谷这边，您最近有看见过它吗？”',
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '王教练',
          text: '“哦，是青石茶巷的蒜泥呀！我早上出去巡山时，正好在木屋前的山谷崖边看见一串新鲜牛蹄印，一路往西边林间小路过去了。”',
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '王教练',
          text: '“那头奶牛十有八九钻进山谷西边的「深山林区」啃嫩蕨草去了！我这根结实的草编牵牛绳先借给你，顺着山谷西口的脚印去找找看吧。”',
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '王教练',
          text: '“找到小家伙后顺手帮它套上绳子，一路慢慢牵回牧场交给奶爸就行，别急着赶它！”',
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
        },
      ];
      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
      return;
    }

    if (phase === 'cow_escorting') {
      soundEngine.playCowbellClink();
      setDialogue({
        speaker: '王教练',
        text: '“哈哈，果然是在「深山林区」找到它了！瞧这小家伙多黏你，快带着它沿着山道下山回牧场向奶爸复命吧，奶爸可等着送你谢礼呢！”',
        npcId: wang.id,
        npcPortrait: WANG_PORTRAIT_PATH,
        playerPortrait,
      });
      return;
    }

    if (phase === 'completed' && dockBoatInspectedRef.current && !hasAxeRef.current) {
      hasAxeRef.current = true;
      dockBoatPhaseRef.current = 'axe_received';
      soundEngine.playNapChime();
      const entries: DialogueState[] = [
        {
          speaker: '蒜泥',
          text: '“王教练！船坞那边有艘木壳旧船破了个大洞，我想借把结实的伐木斧进山砍几根松木修船！”',
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '王教练',
          text: '“修船可是件大好事！这把锋利的伐木斧你拿去用吧，往山谷西边的林间小路走就是深山林区，那里有不少上好的老松树，砍够三根木头就够修补船身了。”',
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '旁白',
          text: '获得了【王教练的伐木斧】！现在可以从山谷木屋前向西前往「深山林区」砍伐松木了。',
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
          isNarration: true,
        },
      ];
      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
      return;
    }

    if (hasAxeRef.current) {
      const reforgePhase = axeReforgePhaseRef.current;
      if (reforgePhase === 'not_started') {
        axeReforgePhaseRef.current = 'collecting';
        const entries: DialogueState[] = [
          {
            speaker: '王教练',
            text: '“对了，刚才借给你的那把老伐木斧跟我进山好些年，斧刃早就崩了个小口子。山林里的老松木硬得很，用旧斧头劈起来费手腕。”',
            npcId: wang.id,
            npcPortrait: WANG_PORTRAIT_PATH,
            playerPortrait,
          },
          {
            speaker: '王教练',
            text: '“如果你顺路能帮我找来两样料子——「深山林区」西侧林地里的【深山硬木】做新斧柄，还有「山间小路」溪边滩上的【河边矿石】熔钢开刃……”',
            npcId: wang.id,
            npcPortrait: WANG_PORTRAIT_PATH,
            playerPortrait,
          },
          {
            speaker: '王教练',
            text: '“我就在这铸铁火炉旁把这柄老斧重铸成「精钢伐木斧」！以后砍树落斧又宽又稳，省力得多！”',
            npcId: wang.id,
            npcPortrait: WANG_PORTRAIT_PATH,
            playerPortrait,
          },
        ];
        dialogueQueueRef.current = entries.slice(1);
        setDialogue(entries[0]);
        return;
      }

      if (reforgePhase === 'collecting') {
        if (hasDeepHardwoodRef.current && hasRiversideOreRef.current) {
          axeReforgePhaseRef.current = 'completed';
          hasSteelAxeRef.current = true;
          setHasSteelAxe(true);
          soundEngine.playAnvilForgeChime();
          for (let i = 0; i < 8; i++) {
            spawnParticle(
              (i % 2 === 0 ? wang.x : 3.05) * TILE_SIZE + (Math.random() - 0.5) * 14,
              (i % 2 === 0 ? wang.y - 0.5 : 2.9) * TILE_SIZE - Math.random() * 8,
              'sparkle',
              (Math.random() - 0.5) * 18,
              -18 - Math.random() * 10,
              1.05,
              i % 2 === 0 ? '#FFE87D' : '#8CE0FF'
            );
          }
          setShelfItems((prev) =>
            upsertShelfItem(prev, {
              id: 'wang_steel_axe_emblem',
              name: '精钢试锋斧徽礼盒',
              category: '赠礼 · 纪念',
              description:
                '王教练用深山硬木与河边矿石将旧斧重铸为精钢伐木斧后，顺手雕琢的胡桃木试锋斧徽。',
              icon: '🪓',
              imageUrl: WANG_STEEL_AXE_EMBLEM_IMAGE_PATH,
            })
          );
          recordAchievementProgress((prev) =>
            prev.steelAxeForged ? prev : { ...prev, steelAxeForged: true }
          );

          const entries: DialogueState[] = [
            {
              speaker: '王教练',
              text: '“好料！深山硬木纹路紧实，河边矿石含铁又纯！站稳了，看我开炉锻打——叮、叮、叮！”',
              npcId: wang.id,
              npcPortrait: WANG_PORTRAIT_PATH,
              playerPortrait,
            },
            {
              speaker: '王教练',
              text: '“淬火收锋！你瞧这新打出来的【精钢伐木斧】，青钢开刃、木柄趁手，再去深山砍松树时判定区间可比老斧宽出一大截！”',
              npcId: wang.id,
              npcPortrait: WANG_PORTRAIT_PATH,
              playerPortrait,
            },
            {
              speaker: '王教练',
              text: '“这块顺手锻出来的【精钢试锋斧徽礼盒】也送给你，摆在茶屋博古架上留个纪念！”',
              npcId: wang.id,
              npcPortrait: WANG_PORTRAIT_PATH,
              playerPortrait,
            },
          ];
          dialogueQueueRef.current = entries.slice(1);
          setDialogue(entries[0]);
          return;
        }

        const hardwoodText = hasDeepHardwoodRef.current ? '已拾取 ✓' : '待收集（深山林区西侧空地）';
        const oreText = hasRiversideOreRef.current ? '已拾取 ✓' : '待收集（山间小路溪畔东南岸）';
        setDialogue({
          speaker: '王教练',
          text: `“火炉炭火已经旺着啦！重铸材料进度：深山硬木（${hardwoodText}）、河边矿石（${oreText}）。集齐后拿来木屋找我重铸吧！”`,
          npcId: wang.id,
          npcPortrait: WANG_PORTRAIT_PATH,
          playerPortrait,
        });
        return;
      }

      setDialogue({
        speaker: '王教练',
        text: '“那柄【精钢伐木斧】使着还趁手吧？林子里的老松树再粗，在精钢利刃下也不过几斧子的事！”',
        npcId: wang.id,
        npcPortrait: WANG_PORTRAIT_PATH,
        playerPortrait,
      });
      return;
    }

    if (phase === 'completed') {
      setDialogue({
        speaker: '王教练',
        text: '“那头黑白花奶牛已经乖乖待回牧场了吧？山里风大露重，平时进山走动记得多添件衣裳，可别感冒了。”',
        npcId: wang.id,
        npcPortrait: WANG_PORTRAIT_PATH,
        playerPortrait,
      });
      return;
    }

    setDialogue({
      speaker: '王教练',
      text: '“欢迎来山谷木屋坐坐！外头山风有点凉，先到火炉旁烤烤火暖和一下吧。要是茶屋或牧场有什么要帮忙的，随时进山来找我。”',
      npcId: wang.id,
      npcPortrait: WANG_PORTRAIT_PATH,
      playerPortrait,
    });
  }, [recordAchievementProgress, spawnParticle]);

  const interactWangCabin = useCallback(
    (spotId: WangCabinInteractId) => {
      if (spotId === 'south_door') {
        enterScene('mountain_valley');
        return;
      }
      const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
      if (spotId === 'woodstove') {
        playerRef.current.dir = 'up';
        soundEngine.playTeaKettleSimmer(1.15, 'iron');
        setDialogue({
          speaker: '旁白',
          text: '铸铁山林火炉里木炭劈啪作响，炉面上煮着一壶热气腾腾的山泉水，旁边的藤篮里整整齐齐码着白桦木柴。',
          playerPortrait,
          isNarration: true,
        });
      } else {
        soundEngine.playClick();
      }
      if (spotId === 'mountain_window') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '透过擦得明亮的原木窗格，能望见远方随晨昏变换光影的层峦山影与苍翠针叶林。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'map_desk') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '松木桌面上铺开着一张手绘的山谷地形图，几枚红头图钉仔仔细细标注着溪流木桥与牧场边界的位置，一旁还亮着暖黄铜油灯。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'gear_rack') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '杉木壁挂架上整整齐齐放着红色条纹保温壶、望远镜与行军睡垫，底下还盘着结实的麻绳和登山手杖，看来主人经常进山巡行。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'bunk_bed') {
        playerRef.current.dir = 'left';
        setDialogue({
          speaker: '旁白',
          text: '原木削制的小床铺着暖和的红格羊毛毯，与王教练脖子上那条鲜红围巾一样，让人看着就觉得暖融融的。',
          playerPortrait,
          isNarration: true,
        });
      }
    },
    [enterScene]
  );

  const interactSeaMarket = useCallback(
    (spotId: SeaMarketInteractId) => {
      if (spotId === 'return_dock') {
        enterScene('dock');
        return;
      }
      if (spotId === 'spice_stall') {
        soundEngine.playClick();
        setDialogue({
          speaker: '远洋香料商',
          text: jiaozhuOldFriendDoneRef.current
            ? '“呀，原来您就是教主念叨了好些年的茶屋故交！听说主舱暗格里那只青瓷纪念茶罐终于物归原主了——下回带些茶谷蜂蜜来，我一定把压箱底的肉桂花茶留给您！”'
            : '“远道而来的客人！这船上有肉桂、豆蔻与海盐焦糖花茶，都是顺着季风从南洋带来的稀罕货！”',
          isNarration: true,
        });
      } else if (spotId === 'teaware_stall') {
        soundEngine.playTeawareStallChime();
        setDialogue({
          speaker: '琉璃茶器商',
          text: jiaozhuOldFriendDoneRef.current
            ? '“原来茶之屋就是教主当年避雨品茗的地方呀！教主送您的那只海雾青瓷茶罐，釉色和这只海蓝琉璃公道杯出自同一窑口呢，摆在博古架上一定相得益彰。”'
            : '“瞧瞧这只海蓝琉璃公道杯，在阳光下会折射出浪花般的光影，配你们茶谷的古树茶最合适不过！”',
          isNarration: true,
        });
      }
    },
    [enterScene]
  );

  const interactTeaYard = useCallback(
    (spotId: TeaYardInteractId) => {
      if (spotId === 'exit_tea_cabin') {
        enterScene('tea_cabin');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'bamboo_trays') {
        if (freshTeaLeafCountRef.current > 0) {
          const count = freshTeaLeafCountRef.current;
          freshTeaLeafCountRef.current = 0;
          witheredTeaCountRef.current += count;
          spawnParticle(4.2 * TILE_SIZE, 5.0 * TILE_SIZE, 'sparkle');
          setDialogue({
            speaker: '旁白',
            text: `将 ${count} 份古树茶青均匀摊在竹匾上晒青萎凋，散发出一阵清冽的青草茶香！（待炒制茶青：${witheredTeaCountRef.current} 份）`,
            isNarration: true,
          });
        } else {
          setDialogue({
            speaker: '旁白',
            text: `竹匾上干爽洁净。去深山「古茶园遗迹」采些野生古树茶青再来摊青吧！（待炒制：${witheredTeaCountRef.current} 份，成品茶：${finishedTeaCountRef.current} 份）`,
            isNarration: true,
          });
        }
      } else if (spotId === 'roasting_wok') {
        if (witheredTeaCountRef.current > 0) {
          const count = witheredTeaCountRef.current;
          witheredTeaCountRef.current = 0;
          finishedTeaCountRef.current += count;
          recordAchievementProgress((prev) => ({
            ...prev,
            finishedTeaTotal: prev.finishedTeaTotal + count,
          }));
          spawnParticle(8.0 * TILE_SIZE, 4.0 * TILE_SIZE, 'steam');
          setDialogue({
            speaker: '旁白',
            text: `柴火旺起，双手在铁锅中反复杀青揉捻，${count} 份萎凋茶青化作了醇香的【古树成品茶】！（现有成品茶：${finishedTeaCountRef.current} 份）`,
            isNarration: true,
          });
        } else {
          setDialogue({
            speaker: '旁白',
            text: '柴火炒茶锅还温热着，先把茶青放在竹匾上摊青萎凋再来炒制吧！',
            isNarration: true,
          });
        }
      } else if (spotId === 'winnowing_mill') {
        setDialogue({
          speaker: '木制风车',
          text: `摇动风车扇叶，将茶梗与碎末筛净。当前茶屋已存有【古树成品茶】${finishedTeaCountRef.current} 份，随时可在茶室冲泡！`,
          isNarration: true,
        });
      }
    },
    [enterScene, spawnParticle]
  );

  const interactMountainHotspring = useCallback(
    (spotId: MountainHotspringInteractId) => {
      if (spotId === 'exit_mountain_valley') {
        enterScene('mountain_valley');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'towel_rack') {
        setDialogue({
          speaker: '温泉告示',
          text: '“山涧引自天然地热泉眼，傍晚或雨天泡汤最能驱散寒意、恢复体力，偶尔还能遇见刚练完拳的王教练。”',
          isNarration: true,
        });
        return;
      }
      if (spotId === 'hotspring_pool') {
        const { timeOfDay, weather } = cabinRef.current;
        for (let i = 0; i < 8; i++) {
          spawnParticle(8.0 * TILE_SIZE, 5.5 * TILE_SIZE, 'steam');
        }
        if (timeOfDay === 'sunset' || weather === 'rainy') {
          setDialogue({
            speaker: '王教练',
            text: '“哈哈，你也挑这个点来泡汤啊！傍晚山风凉，下点小雨泡进热汤里，浑身筋骨都舒展开了——体力瞬间回满，明天继续精神满满！”',
            npcId: 'wang',
            npcPortrait: WANG_PORTRAIT_PATH,
          });
        } else {
          setDialogue({
            speaker: '旁白',
            text: '温热的山泉水漫过肩头，水汽氤氲中听着远处山涧流水声，疲惫一扫而空，体力渐渐恢复了。',
            isNarration: true,
          });
        }
      }
    },
    [enterScene, spawnParticle]
  );

  const interactAncientTeaRuins = useCallback(
    (spotId: AncientTeaRuinsInteractId) => {
      if (spotId === 'east_deep_forest') {
        enterScene('deep_forest');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'tea_master_stele') {
        setDialogue({
          speaker: '前代茶主石碑',
          text: '“昔年余于山腰筑茶屋，引山泉、栽古茶，望后世居者惜此林间清风，每逢春露秋霜，采青制茶，莫负山川。”',
          isNarration: true,
        });
        return;
      }
      const day = cabinRef.current.dayCount;
      if (harvestedAncientTreesRef.current[spotId] !== day) {
        harvestedAncientTreesRef.current[spotId] = day;
        freshTeaLeafCountRef.current += 2;
        const spot = ANCIENT_TEA_RUINS_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          for (let i = 0; i < 6; i++) {
            spawnParticle(spot.interactX * TILE_SIZE, (spot.interactY - 0.5) * TILE_SIZE, 'sparkle');
          }
        }
        setDialogue({
          speaker: '旁白',
          text: `采摘了 2 份鲜嫩的【野生古树茶青】！（当前持有茶青：${freshTeaLeafCountRef.current} 份，可带回茶屋后院晒制炒茶）`,
          isNarration: true,
        });
      } else {
        setDialogue({
          speaker: '旁白',
          text: '这株古茶树的嫩芽今天已经采摘过了，明天清晨会再抽出新芽。',
          isNarration: true,
        });
      }
    },
    [enterScene, spawnParticle]
  );

  const interactLighthouseIsland = useCallback(
    (spotId: LighthouseIslandInteractId) => {
      if (spotId === 'return_lake_island') {
        enterScene('lake_island');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'lighthouse_tower') {
        setDialogue({
          speaker: '旁白',
          text: '高耸的红白灯塔在海雾中缓缓旋转着光束，为远航的商船与归来的小舟指引方向。',
          isNarration: true,
        });
      } else if (spotId === 'spiral_steps') {
        setDialogue({
          speaker: '旁白',
          text: '沿着苔痕斑驳的螺旋石阶登高，海风迎面吹来，能望见整片翠湖与远处的船坞灯火。',
          isNarration: true,
        });
      } else if (spotId === 'sea_cliff') {
        setDialogue({
          speaker: '旁白',
          text: '海风悬崖下浪花拍岸，咸湿的海风带着自由的气息，让人精神一振。',
          isNarration: true,
        });
      } else if (spotId === 'bay_fishing_spot') {
        keysRef.current.clear();
        setFishingSource('dock');
        setFishingQteOpen(true);
      }
    },
    [enterScene]
  );

  const handleCompleteBakeryGame = useCallback(
    (recipeId: BakeryRecipeId, perfect: boolean) => {
      const currentDay = cabinRef.current.dayCount;
      let earned = perfect ? 2 : 1;
      let treatLabel = '茶点';

      if (recipeId === 'milk_pudding') {
        const freshIdx = milkBoxBottlesRef.current.findIndex((b) => !b.spoiled);
        if (freshIdx !== -1) {
          milkBoxBottlesRef.current.splice(freshIdx, 1);
          setMilkBoxBottles([...milkBoxBottlesRef.current]);
          treatLabel = '鲜奶布丁';
        } else {
          earned = 0;
        }
      } else if (recipeId === 'egg_tart') {
        if (eggCountRef.current > 0) {
          eggCountRef.current -= 1;
          treatLabel = '金黄蛋挞';
        } else {
          earned = 0;
        }
      } else if (recipeId === 'honey_pancake') {
        if (honeyCountRef.current > 0) {
          honeyCountRef.current -= 1;
          treatLabel = '蜂蜜松饼';
        } else {
          earned = 0;
        }
      } else {
        treatLabel = '麦香小圆包';
        if (lastPracticeBakeDayRef.current !== currentDay) {
          lastPracticeBakeDayRef.current = currentDay;
          earned = 1;
        } else {
          earned = 0;
        }
      }

      if (earned > 0) {
        bakedPastryCountRef.current += earned;
      }
      recordAchievementProgress((prev) => ({
        ...prev,
        bakesCompleted: prev.bakesCompleted + 1,
      }));
      setBakeryGameOpen(false);
      spawnParticle(8.0 * TILE_SIZE, 4.2 * TILE_SIZE, 'sparkle');
      soundEngine.playClick();

      if (recipeId === 'wheat_bun' && earned === 0) {
        setDialogue({
          speaker: '旁白',
          text: `刚出炉的【麦香小圆包】圆润可爱，揉面和控火的手感又纯熟了几分！（今日免费茶点份额已领取，现有茶点 ${bakedPastryCountRef.current} 份）`,
          isNarration: true,
        });
      } else if (earned > 0) {
        setDialogue({
          speaker: '旁白',
          text: `${perfect ? '火候绝佳，金黄酥香！' : '稳稳出炉！'}你烤好了 ${earned} 份【${treatLabel}】，已收作茶屋茶点（现有茶点 ${bakedPastryCountRef.current} 份）。`,
          isNarration: true,
        });
      }
    },
    [spawnParticle]
  );

  const interactBakeryWorkshop = useCallback(
    (spotId: BakeryWorkshopInteractId) => {
      if (spotId === 'exit_street') {
        enterScene('street');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'mixing_table') {
        setDialogue({
          speaker: '烘焙配方手札',
          text: '“鲜牛奶可烤【鲜奶布丁】，散养鸡蛋可做【金黄蛋挞】，野花蜜可烙【蜂蜜松饼】。走到红砖烤炉前就可以亲自擀面控火啦！”',
          isNarration: true,
        });
        return;
      }
      if (spotId === 'pastry_counter') {
        setDialogue({
          speaker: '点心展示柜',
          text: `当前已烘焙茶点：${bakedPastryCountRef.current} 份。（背包余料：鲜牛奶 ${milkBoxBottlesRef.current.filter((b) => !b.spoiled).length} 瓶、鸡蛋 ${eggCountRef.current} 枚、野花蜜 ${honeyCountRef.current} 罐）`,
          isNarration: true,
        });
        return;
      }
      if (spotId === 'baking_oven') {
        setBakeryGameOpen(true);
      }
    },
    [enterScene]
  );

  const interactTownBookstore = useCallback(
    (spotId: TownBookstoreInteractId) => {
      if (spotId === 'exit_street_east') {
        enterScene('street_east');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'town_chronicle') {
        setDialogue({
          speaker: '《茶谷镇志》',
          text: '“茶谷三面环山，南临翠湖。百年前先民在山腰古茶园筑屋采青，后沿溪建起东、西两街与船坞，遂成今日烟火小镇。”',
          isNarration: true,
        });
      } else if (spotId === 'local_almanac') {
        setDialogue({
          speaker: '《地方风物图鉴》',
          text: '“花房四季茶花各具神韵，牧场鲜奶与野花蜜最宜佐茶；深山古茶园遗迹尚存野生茶树，湖心翠岛则栖息着灵巧的算鸟。”',
          isNarration: true,
        });
      } else if (spotId === 'maritime_log') {
        setDialogue({
          speaker: '《海上之市航海见闻录》',
          text: '“每逢船坞教主启程离开后的第 3 天，远海雾散之际，商船便会引路前往『海上之市』——那里聚集着来自四海的珍奇香料与茶器。”',
          isNarration: true,
        });
      }
    },
    [enterScene]
  );

  const interactFlowerGreenhouse = useCallback(
    (spotId: FlowerGreenhouseInteractId) => {
      if (spotId === 'exit_street_east') {
        enterScene('street_east');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'watering_station') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '花房照料指南',
          text: '温室里培植着四季茶花与清凉香草。先为盆栽浇水润土，待花叶舒展后再轻手采摘；每日清晨都会重新抽芽。',
          isNarration: true,
        });
        return;
      }
      const potNames: Record<GreenhousePotId, { name: string; item: string }> = {
        camellia_spring: { name: '春·绯色茶花', item: '绯色茶花' },
        camellia_summer: { name: '夏·白玉茶花', item: '白玉茶花' },
        camellia_autumn: { name: '秋·金蕊茶花', item: '金蕊茶花' },
        camellia_winter: { name: '冬·雪瓣茶花', item: '雪瓣茶花' },
        herb_mint: { name: '清凉薄荷盆栽', item: '鲜薄荷叶' },
        herb_rosemary: { name: '迷迭香盆栽', item: '迷迭香枝' },
      };
      const info = potNames[spotId];
      const day = cabinRef.current.dayCount;
      const st = greenhousePotStatesRef.current[spotId];
      if (st.wateredDay !== day) {
        st.wateredDay = day;
        soundEngine.playClick();
        const spot = FLOWER_GREENHOUSE_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          for (let i = 0; i < 6; i++) {
            spawnParticle(spot.interactX * TILE_SIZE, (spot.interactY - 0.5) * TILE_SIZE, 'water');
          }
        }
        setDialogue({
          speaker: '旁白',
          text: `为【${info.name}】浇了清泉水，花叶舒展开来，散发着淡淡幽香！再次互动即可采摘【${info.item}】。`,
          isNarration: true,
        });
      } else if (st.harvestedDay !== day) {
        st.harvestedDay = day;
        soundEngine.playClick();
        recordAchievementProgress((prev) => ({
          ...prev,
          greenhouseHarvests: prev.greenhouseHarvests + 1,
        }));
        const spot = FLOWER_GREENHOUSE_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          for (let i = 0; i < 6; i++) {
            spawnParticle(spot.interactX * TILE_SIZE, (spot.interactY - 0.5) * TILE_SIZE, 'sparkle');
          }
        }
        setDialogue({
          speaker: '旁白',
          text: `轻手采摘了一束新鲜的【${info.item}】！可以带回茶屋泡制花茶或点缀茶席。`,
          isNarration: true,
        });
      } else {
        setDialogue({
          speaker: '旁白',
          text: `今天已经采摘过【${info.name}】了，让它好好吸收温室的阳光，明天再来照料吧。`,
          isNarration: true,
        });
      }
    },
    [enterScene, spawnParticle]
  );

  const interactStreetEast = useCallback(
    (spotId: StreetEastInteractId) => {
      if (spotId === 'west_street') {
        enterScene('street');
        return;
      }
      if (spotId === 'east_dock') {
        enterScene('dock');
        return;
      }
      if (spotId === 'south_pasture') {
        enterScene('pasture');
        return;
      }
      if (spotId === 'enter_greenhouse') {
        enterScene('flower_greenhouse');
        return;
      }
      if (spotId === 'enter_bookstore') {
        enterScene('town_bookstore');
        return;
      }
      soundEngine.playClick();
      if (spotId === 'flower_stall') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '木摊上摆满向日葵、淡粉月季与薰衣草，晨露还停在花瓣尖上，整条街角都飘着清甜的花香。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      } else if (spotId === 'fountain') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '石砌小喷泉里的清泉正叮咚涌动，水波映着街巷天光轻轻荡漾，伸手还能感受到细碎的清凉水汽。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      } else if (spotId === 'postbox') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '木制公告栏上贴着集市告示，旁边的墨绿邮筒漆面崭新，里面似乎还等着接收街坊寄出的信件。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      }
    },
    [enterScene]
  );

  const interactSuanniao = useCallback(() => {
    const sn = suanniaoRef.current;
    if (!sn.adopted) return;
    playerRef.current.targetX = null;
    playerRef.current.targetY = null;
    playerRef.current.isMoving = false;
    playerRef.current.walkFrame = 0;
    playerRef.current.dir = directionToward(playerRef.current.x, playerRef.current.y, sn.x, sn.y);
    sn.dir = directionToward(sn.x, sn.y, playerRef.current.x, playerRef.current.y);
    keysRef.current.clear();
    soundEngine.playClick();
    setSuanniaoMenuOpen(true);
  }, []);

  const handlePetSuanniao = useCallback(() => {
    const sn = suanniaoRef.current;
    sn.happyUntil = Date.now() + 2500;
    setSuanniaoMenuOpen(false);
    soundEngine.playNapChime();
    for (let i = 0; i < 4; i++) {
      spawnParticle(
        sn.x * TILE_SIZE + (Math.random() - 0.5) * 12,
        sn.y * TILE_SIZE - 14 - Math.random() * 6,
        'heart',
        (Math.random() - 0.5) * 10,
        -14 - Math.random() * 6,
        0.95,
        '#F46A84'
      );
    }
  }, [spawnParticle]);

  const handleToggleSuanniaoFollow = useCallback(() => {
    const sn = suanniaoRef.current;
    if (!sn.adopted) return;
    setSuanniaoMenuOpen(false);
    soundEngine.playClick();
    if (sn.following) {
      sn.following = false;
      sn.x = TEA_CABIN_2F_SUANNIAO_HOME.x;
      sn.y = TEA_CABIN_2F_SUANNIAO_HOME.y;
      sn.dir = 'down';
      sn.isMoving = false;
      sn.walkFrame = 0;
      setDialogue({
        speaker: '旁白',
        text: '蒜鸟乖巧地扑棱着小翅膀，飞回茶屋二楼床边的小窝休息去了。',
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        isNarration: true,
      });
    } else {
      sn.following = true;
      sn.x = Math.max(1.2, Math.min(14.8, playerRef.current.x - 0.75));
      sn.y = Math.max(2.5, Math.min(10.8, playerRef.current.y + 0.12));
      sn.dir = playerRef.current.dir;
      sn.happyUntil = Date.now() + 2000;
      setDialogue({
        speaker: '旁白',
        text: '蒜鸟开心地叫了一声，圆滚滚地跟在了你的身后！',
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        isNarration: true,
      });
    }
  }, []);

  const triggerJiaozhuOldFriendStory = useCallback(
    (isReplay = false) => {
      const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
      setJiaozhuTradeOpen(false);
      playerRef.current.dir = 'up';

      if (!isReplay) {
        jiaozhuOldFriendDoneRef.current = true;
        setJiaozhuOldFriendDone(true);

        const bonusTeaTotal = teaBoxCountRef.current + 1;
        teaBoxCountRef.current = bonusTeaTotal;
        setTeaBoxCount(bonusTeaTotal);

        setShelfItems((prev) =>
          upsertShelfItem(prev, {
            id: 'jiaozhu_sea_tea_canister',
            name: '海雾青瓷纪念茶罐',
            category: '海上之市故交礼',
            description:
              '海上之市教主珍藏多年的封蜡青瓷茶罐，罐身绘有海浪与山茶枝纹样，纪念着昔日秋雨夜里茶屋与商船结缘的旧事。陈列在博古架上可点击查看大图。',
            icon: '🏺',
            imageUrl: JIAOZHU_TEA_CANISTER_IMAGE_PATH,
          })
        );

        recordAchievementProgress((prev) => ({
          ...prev,
          jiaozhuTeaTrades: Math.max(prev.jiaozhuTeaTrades, jiaozhuTeaTradeCountRef.current, 5),
          jiaozhuOldFriendDone: true,
        }));

        soundEngine.playCanisterGiftChime();
        for (let i = 0; i < 8; i++) {
          spawnParticle(
            8.15 * TILE_SIZE + (Math.random() - 0.5) * 20,
            5.35 * TILE_SIZE - Math.random() * 12,
            i % 2 === 0 ? 'sparkle' : 'heart',
            (Math.random() - 0.5) * 14,
            -14 - Math.random() * 8,
            1.15,
            i % 2 === 0 ? '#9BE8D8' : '#FFE484'
          );
        }
      } else {
        soundEngine.playPorcelainClink('inspect');
      }

      const entries: DialogueState[] = [
        {
          speaker: '教主',
          text: '“五盒春茶——数得整整齐齐。蒜泥，算起来这鲜奶换好茶的买卖，我们已经在栈桥做了足足五回了。”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '教主',
          text: '“其实从你头一回带着茶谷清气走上木栈桥时，我就在想……这股温和沉静的泡茶心性，莫非你便是迷雾红枫林畔那座『茶之屋』如今的守屋人？”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '蒜泥',
          text: '“诶？教主先生以前也来过我们那座茶之屋吗？”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '教主',
          text: '“哈哈，何止来过。很多年前茶屋刚搭好木梁那会儿，碰上一场连绵十来日的秋雨冲断了山道，新采的春茶全积在谷里运不出去，茶屋差点周转不过来。”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '教主',
          text: '“那夜我顺着石灯笼的微光进谷避雨，喝了茶屋主人亲手煮的一盏热茶，当即拍板包下整批茶叶，沿着『海上之市』的航线替茶屋打开了远海销路——我连湖心岛那盏指路石灯，也是那年顺道立下的。”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '旁白',
          text: '教主笑着拍了拍船舷，从随身锦囊中捧出一只封着朱红火漆的青釉瓷茶罐，罐肩刻着细腻的浪云与山茶枝桠。',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
          isNarration: true,
        },
        {
          speaker: '教主',
          text: '“当年茶屋主人赠我一撮头采春茶作信物，我便请海上之市的窑工烧了这只【海雾青瓷纪念茶罐】，一直锁在主船暗格里。今日见你把茶屋打理得炉暖猫懒、宾客满堂，这件旧物也该物归原主啦！”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '蒜泥',
          text: '“原来茶屋还有过这样一段被海上之市托举的往事……谢谢教主先生！我一定会把茶罐珍藏在博古架上！”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '教主',
          text: isReplay
            ? '“往后只要船坞渔灯还亮着，海上之市的商船就永远为茶屋留着舱位。想再去海上之市逛逛，随时来货摊找我上船便是！”'
            : '“哈哈，收下吧！以后只要栈桥渔灯还亮着，海上之市就永远是茶屋的故交。我再多送你一盒上船珍藏的春茶，有空也常乘我的船去『海上之市』和老伙计们叙叙旧！”',
          npcId: 'jiaozhu_npc',
          npcPortrait: JIAOZHU_PORTRAIT_PATH,
          playerPortrait,
        },
        ...(isReplay
          ? []
          : [
              {
                speaker: '旁白',
                text: '解锁长线剧情奖励【海上之市故交】！获得了专属纪念珍品【海雾青瓷纪念茶罐】（已收入茶屋一楼博古架，点击可查看大图），并额外获赠【海上春茶礼盒 ×1】！日后在教主货摊随时可乘船前往「海上之市」。',
                playerPortrait,
                isNarration: true,
              },
            ]),
      ];

      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
    },
    [recordAchievementProgress, spawnParticle]
  );

  const handleTradeTea = useCallback(() => {
    const freshBottles = milkBoxBottlesRef.current.filter((b) => !b.spoiled);
    if (freshBottles.length < 2) return;
    const toConsume = new Set(freshBottles.slice(0, 2).map((b) => b.id));
    updateMilkBoxBottles((prev) => prev.filter((b) => !toConsume.has(b.id)));
    const nextCount = teaBoxCountRef.current + 1;
    teaBoxCountRef.current = nextCount;
    setTeaBoxCount(nextCount);

    const nextTradeCount = jiaozhuTeaTradeCountRef.current + 1;
    jiaozhuTeaTradeCountRef.current = nextTradeCount;
    setJiaozhuTeaTradeCount(nextTradeCount);

    recordAchievementProgress((prev) => ({
      ...prev,
      jiaozhuTeaTrades: Math.max(prev.jiaozhuTeaTrades + 1, nextTradeCount),
    }));

    if (nextTradeCount >= 5 && !jiaozhuOldFriendDoneRef.current) {
      triggerJiaozhuOldFriendStory(false);
      return;
    }

    soundEngine.playSipOrEat();
    spawnParticle(
      8.15 * TILE_SIZE + (Math.random() - 0.5) * 10,
      5.2 * TILE_SIZE,
      'sparkle',
      0,
      -10,
      0.85,
      '#A8E6CE'
    );
  }, [recordAchievementProgress, spawnParticle, triggerJiaozhuOldFriendStory, updateMilkBoxBottles]);

  const handleTradeSuanniao = useCallback(() => {
    if (suanniaoRef.current.adopted) return;
    const freshBottles = milkBoxBottlesRef.current.filter((b) => !b.spoiled);
    if (freshBottles.length < 5) return;
    const toConsume = new Set(freshBottles.slice(0, 5).map((b) => b.id));
    updateMilkBoxBottles((prev) => prev.filter((b) => !toConsume.has(b.id)));
    const sn = suanniaoRef.current;
    sn.adopted = true;
    sn.following = true;
    sn.x = Math.max(1.2, Math.min(14.8, playerRef.current.x - 0.75));
    sn.y = Math.max(2.5, Math.min(10.8, playerRef.current.y + 0.12));
    sn.dir = 'right';
    sn.happyUntil = Date.now() + 2500;
    setJiaozhuTradeOpen(false);
    recordAchievementProgress((prev) =>
      prev.suanniaoAdopted ? prev : { ...prev, suanniaoAdopted: true }
    );
    soundEngine.playNapChime();
    for (let i = 0; i < 5; i++) {
      spawnParticle(
        sn.x * TILE_SIZE + (Math.random() - 0.5) * 14,
        sn.y * TILE_SIZE - 14 - Math.random() * 6,
        'heart',
        (Math.random() - 0.5) * 10,
        -14 - Math.random() * 6,
        1.0,
        '#F46A84'
      );
    }
    setDialogue({
      speaker: '教主',
      text: '“哈哈，这只叫‘蒜鸟’的小家伙可喜欢新鲜牛奶了！从今往后就由它陪着你游历茶屋与山水吧——按 E 键或点击它就能随时抚摸或让它回二楼休息。”',
      npcId: 'jiaozhu_npc',
      npcPortrait: JIAOZHU_PORTRAIT_PATH,
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
    });
  }, [recordAchievementProgress, spawnParticle, updateMilkBoxBottles]);

  const handleChopSuccess = useCallback(() => {
    const treeId = choppingTreeIdRef.current;
    setChoppingTreeId(null);
    if (!treeId || choppedTreeIdsRef.current.includes(treeId)) return;
    choppedTreeIdsRef.current = [...choppedTreeIdsRef.current, treeId];
    woodCountRef.current += 1;
    soundEngine.playChestToggle(true);
    const total = woodCountRef.current;
    setDialogue({
      speaker: '旁白',
      text:
        total >= 3
          ? '获得了【山林松木 ×1】！已经集齐 3 根修船所需的木头，可以回船坞修好小船了！'
          : `获得了【山林松木 ×1】（当前 ${total}/3 根）。`,
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const interactDock = useCallback(
    (spotId: DockInteractId) => {
      if (spotId === 'west_street_east') {
        enterScene('street_east');
        return;
      }
      if (spotId === 'fishing_lantern') {
        dockLanternLitRef.current = !dockLanternLitRef.current;
        playerRef.current.dir = 'up';
        soundEngine.playLampSwitch(dockLanternLitRef.current);
        return;
      }
      if (spotId === 'dock_fishing_spot') {
        playerRef.current.dir = 'right';
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        keysRef.current.clear();
        setFishingSource('dock');
        setFishingQteOpen(true);
        return;
      }
      if (spotId === 'jiaozhu_npc') {
        if (!isJiaozhuDockDay(cabinRef.current.dayCount)) return;
        playerRef.current.dir = 'up';
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        keysRef.current.clear();
        soundEngine.playClick();
        setJiaozhuTradeOpen(true);
        return;
      }
      if (spotId === 'drift_bottle') {
        const day = cabinRef.current.dayCount;
        if (lastBottleDayRef.current === day) return;
        lastBottleDayRef.current = day;
        playerRef.current.dir = 'down';
        soundEngine.playWaterSplash();
        const msg = DRIFT_BOTTLE_MESSAGES[(day - 1) % DRIFT_BOTTLE_MESSAGES.length];
        if (msg.bonusTea) {
          const nextTea = teaBoxCountRef.current + 1;
          teaBoxCountRef.current = nextTea;
          setTeaBoxCount(nextTea);
        }
        setDialogue({
          speaker: '旁白',
          text: `【${msg.title}】${msg.body}`,
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
        return;
      }
      if (spotId === 'repair_boat') {
        playerRef.current.dir = 'up';
        const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
        if (dockBoatPhaseRef.current === 'repaired') {
          enterScene('lake_island');
          return;
        }
        dockBoatInspectedRef.current = true;
        if (woodCountRef.current >= 3) {
          dockBoatPhaseRef.current = 'repaired';
          recordAchievementProgress((prev) =>
            prev.boatRepaired ? prev : { ...prev, boatRepaired: true }
          );
          soundEngine.playDoorAppear();
          setDialogue({
            speaker: '旁白',
            text: '你用集齐的 3 根山林松木仔细修补好了船底漏洞并刷上桐油！小船焕然一新地浮在水面上，现在可以划船前往「湖心岛」了。',
            playerPortrait,
            isNarration: true,
          });
          return;
        }
        soundEngine.playClick();
        if (!hasAxeRef.current) {
          setDialogue({
            speaker: '旁白',
            text:
              missingCowQuestPhaseRef.current === 'completed'
                ? '这艘木壳旧船的船底破了个大洞，需要 3 根结实的木头才能修好。奶爸牧场的事已经解决了，或许可以去山谷木屋找王教练借把伐木斧。'
                : '这艘木壳旧船的船底破了个大洞，需要 3 根结实的木头才能修好。听说山谷木屋的王教练有伐木斧，不过得先把牧场失踪奶牛的事帮奶爸解决才行。',
            playerPortrait,
            isNarration: true,
          });
        } else {
          setDialogue({
            speaker: '旁白',
            text: `船底还差 ${3 - woodCountRef.current} 根松木才能修好（当前已有 ${woodCountRef.current}/3 根）。从山谷木屋前向西进入「深山林区」砍伐松树吧！`,
            playerPortrait,
            isNarration: true,
          });
        }
      }
    },
    [enterScene]
  );

  const interactDeepForest = useCallback(
    (spotId: DeepForestInteractId) => {
      if (spotId === 'east_valley') {
        enterScene('mountain_valley');
        return;
      }
      if (spotId === 'west_tea_ruins') {
        enterScene('ancient_tea_ruins');
        return;
      }
      const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
      if (spotId === 'forest_tracks') {
        if (!getQuestHighlightState(missingCowQuestPhaseRef.current)) return;
        if (missingCowQuestPhaseRef.current === 'given') {
          missingCowQuestPhaseRef.current = 'clue_found';
        }
        playerRef.current.dir = 'left';
        soundEngine.playCowbellClink();
        spawnParticle(12.6 * TILE_SIZE, 6.9 * TILE_SIZE, 'sparkle');
        setDialogue({
          speaker: '旁白',
          text: '林间湿润的苔藓泥土上留下了清晰的牛蹄印与被啃出缺口的嫩蕨叶！顺着脚印往前那片林间空地走过去，就能看见那头贪吃的小奶牛了。',
          playerPortrait,
          isNarration: true,
        });
        return;
      }
      if (spotId === 'missing_cow') {
        if (!getQuestHighlightState(missingCowQuestPhaseRef.current)) return;
        playerRef.current.dir = directionToward(
          playerRef.current.x,
          playerRef.current.y,
          6.4,
          7.9
        );
        missingCowQuestPhaseRef.current = 'cow_escorting';
        escortCowRef.current = {
          x: 6.4,
          y: 7.9,
          dir: playerRef.current.x >= 6.4 ? 'right' : 'left',
          walkFrame: 0,
          isMoving: false,
        };
        soundEngine.playGentleMoo();
        window.setTimeout(() => soundEngine.playCowbellClink(), 240);
        for (let i = 0; i < 4; i++) {
          spawnParticle(
            6.4 * TILE_SIZE + (Math.random() - 0.5) * 14,
            7.4 * TILE_SIZE - Math.random() * 8,
            i % 2 === 0 ? 'heart' : 'sparkle',
            (Math.random() - 0.5) * 10,
            -14 - Math.random() * 6,
            0.95 + Math.random() * 0.2,
            i % 2 === 0 ? '#F46A84' : '#FFE885'
          );
        }
        const entries: DialogueState[] = [
          {
            speaker: '旁白',
            text: '拨开松林蕨丛，终于在林间阳光空地找到了奶爸走失的黑白花奶牛！它正惬意地嚼着野三叶草，脖子上木牌写着“奶爸牧场 · 小花”。',
            playerPortrait,
            isNarration: true,
          },
          {
            speaker: '蒜泥',
            text: '“好哇小花，原来你跑到这么深的松林里乘凉吃草啦，可把奶爸急坏了！乖，跟我一起回牧场吧！”',
            playerPortrait,
          },
          {
            speaker: '旁白',
            text: '【小花】温顺地蹭了蹭你的掌心，“哞”了一声乖乖跟在你身后！现在带着它一路返回「奶爸的牧场」向奶爸复命吧。',
            playerPortrait,
            isNarration: true,
          },
        ];
        dialogueQueueRef.current = entries.slice(1);
        setDialogue(entries[0]);
        return;
      }
      if (spotId === 'deep_hardwood') {
        if (axeReforgePhaseRef.current !== 'collecting' || hasDeepHardwoodRef.current) return;
        hasDeepHardwoodRef.current = true;
        playerRef.current.dir = 'down';
        soundEngine.playChestToggle(true);
        for (let i = 0; i < 5; i++) {
          spawnParticle(
            2.8 * TILE_SIZE + (Math.random() - 0.5) * 14,
            8.0 * TILE_SIZE - Math.random() * 8,
            'sparkle',
            (Math.random() - 0.5) * 14,
            -16 - Math.random() * 8,
            0.95,
            i % 2 === 0 ? '#FFE87D' : '#F4B85C'
          );
        }
        const bothCollected = hasRiversideOreRef.current;
        setDialogue({
          speaker: '旁白',
          text: bothCollected
            ? '在西侧林间空地拾取了一段质地紧实的【深山硬木】！深山硬木与河边矿石都已集齐（2/2），快回山谷木屋找王教练重铸斧头吧！'
            : '在西侧林间空地拾取了一段质地紧实的【深山硬木】！（重铸材料 1/2，还需前往「山间小路」溪畔拾取河边矿石）',
          playerPortrait,
          isNarration: true,
        });
        return;
      }
      if (choppedTreeIdsRef.current.includes(spotId)) return;
      playerRef.current.dir = 'up';
      if (!hasAxeRef.current) {
        soundEngine.playClick();
        setDialogue({
          speaker: '旁白',
          text: '这棵老松树十分粗壮，徒手可砍不动。需要先把船坞破船调查过、并完成奶爸的奶牛委托后，去找王教练借来伐木斧才行。',
          playerPortrait,
          isNarration: true,
        });
        return;
      }
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      keysRef.current.clear();
      soundEngine.playClick();
      setChoppingTreeId(spotId);
    },
    [enterScene, spawnParticle]
  );

  const interactLakeIsland = useCallback(
    (spotId: LakeIslandInteractId) => {
      if (spotId === 'return_dock') {
        enterScene('dock');
        return;
      }
      soundEngine.playClick();
      const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
      if (spotId === 'island_pavilion') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '湖心岛上的六角青瓦亭四面环水，微风拂过湖面带来清凉水汽，站在这里能望见远处青石茶巷的轮廓。',
          playerPortrait,
          isNarration: true,
        });
      } else if (spotId === 'north_boat') {
        enterScene('lighthouse_island');
        return;
      } else if (spotId === 'island_lantern') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '长满青苔的湖心石灯笼静静亮着暖光，据说这是海上之市的教主早年游历到此立下的指路灯。',
          playerPortrait,
          isNarration: true,
        });
      }
    },
    [enterScene]
  );

  const handleCatchFish = useCallback(
    (fish: PastureFishEntry) => {
      const today = formatCatchDate(new Date());
      setFishingDexRecords((prev) => {
        const existing = prev[fish.id];
        return {
          ...prev,
          [fish.id]: {
            id: fish.id,
            name: fish.name,
            rarityLabel: fish.rarityLabel,
            icon: fish.icon,
            description: fish.description,
            firstCaughtDate: existing ? existing.firstCaughtDate : today,
            catchCount: existing ? existing.catchCount + 1 : 1,
          },
        };
      });
      recordAchievementProgress((prev) => ({
        ...prev,
        totalFishCaught: prev.totalFishCaught + 1,
        uniqueFishIds: prev.uniqueFishIds.includes(fish.id)
          ? prev.uniqueFishIds
          : [...prev.uniqueFishIds, fish.id],
      }));
    },
    [recordAchievementProgress]
  );

  const startPastureArrivalDialogue = useCallback(() => {
    if (pasturePhaseRef.current === 'talking' || pastureIntroDoneRef.current) return;
    if (pastureAutoStartTimerRef.current !== null) {
      clearTimeout(pastureAutoStartTimerRef.current);
      pastureAutoStartTimerRef.current = null;
    }
    const player = playerRef.current;
    const naiba = pastureNaibaRef.current;
    const chegan = pastureCheganRef.current;

    pasturePhaseRef.current = 'talking';
    player.targetX = null;
    player.targetY = null;
    player.isMoving = false;
    player.walkFrame = 0;
    player.dir = 'down';
    naiba.dir = 'up';
    chegan.dir = 'up';

    const playerPortrait = resolvePlayerPortrait(player.outfitId);
    const entries: DialogueState[] = [
      {
        speaker: '奶爸',
        text: '“社长，干，你们来了！”',
        npcId: 'naiba_npc',
        npcPortrait: NAIBA_PORTRAIT_PATH,
        playerPortrait,
      },
      {
        speaker: '车干',
        text: '“又来品鉴奶爸的好奶了（喜）。”',
        npcId: 'chegan_npc',
        npcPortrait: CHEGAN_PORTRAIT_PATH,
        playerPortrait,
      },
      {
        speaker: '蒜泥',
        text: '（好大的牧场）',
        npcId: 'naiba_npc',
        npcPortrait: NAIBA_PORTRAIT_PATH,
        playerPortrait,
      },
      {
        speaker: '奶爸',
        text: '“以后每天都可以来我这领取一瓶鲜奶哦，别忘了。”',
        npcId: 'naiba_npc',
        npcPortrait: NAIBA_PORTRAIT_PATH,
        playerPortrait,
      },
    ];

    soundEngine.playClick();
    dialogueQueueRef.current = entries.slice(1);
    setDialogue(entries[0]);
  }, []);

  const beginPastureCheganDeparture = useCallback(() => {
    pastureIntroDoneRef.current = true;
    pastureNaibaRef.current.dir = PASTURE_NAIBA_SPAWN.dir;
    if (pasturePhaseRef.current === 'chegan_leaving' || pasturePhaseRef.current === 'done') {
      return;
    }
    const chegan = pastureCheganRef.current;
    pasturePhaseRef.current = 'chegan_leaving';
    chegan.dir = 'up';
    chegan.isMoving = true;
    chegan.walkFrame = 0;
    pastureCheganAlphaRef.current = 1;
    pastureCheganStepTimerRef.current = 0.2;
  }, []);

  const interactPastureNaiba = useCallback(() => {
    const player = playerRef.current;
    const naiba = pastureNaibaRef.current;
    player.dir = directionToward(player.x, player.y, naiba.x, naiba.y);
    naiba.dir = directionToward(naiba.x, naiba.y, player.x, player.y);

    const playerPortrait = resolvePlayerPortrait(player.outfitId);
    const currentDay = cabinRef.current.dayCount;

    if (missingCowQuestPhaseRef.current === 'cow_escorting') {
      missingCowQuestPhaseRef.current = 'completed';
      lastPastureGiftDayRef.current = currentDay;
      eggCountRef.current += 2;
      honeyCountRef.current += 1;
      totalMilkClaimedRef.current += 2;
      updateMilkBoxBottles((prev) => [
        ...prev,
        {
          id: `milk-reward-1-${currentDay}-${Date.now()}`,
          obtainedDay: currentDay,
          spoiled: false,
        },
        {
          id: `milk-reward-2-${currentDay}-${Date.now()}`,
          obtainedDay: currentDay,
          spoiled: false,
        },
      ]);
      setShelfItems((prev) =>
        upsertShelfItem(prev, {
          id: 'pasture_golden_cowbell',
          name: '小花的金漆铜铃礼盒',
          category: '牧场特别谢礼',
          description:
            '奶爸为答谢你从深山林区平安带回小奶牛“小花”而精心准备的谢礼——系着红绸的金漆黄铜牛铃、醇香牧场黄金奶酪与特浓鲜奶，陈列在博古架上可点击查看大图。',
          icon: '🔔',
          imageUrl: PASTURE_COWBELL_GIFT_IMAGE_PATH,
        })
      );
      recordAchievementProgress((prev) =>
        prev.missingCowCompleted ? prev : { ...prev, missingCowCompleted: true }
      );
      soundEngine.playCowbellClink();
      window.setTimeout(() => soundEngine.playNapChime(), 220);
      for (let i = 0; i < 6; i++) {
        spawnParticle(
          naiba.x * TILE_SIZE + (Math.random() - 0.5) * 18,
          naiba.y * TILE_SIZE - 16 - Math.random() * 8,
          i % 2 === 0 ? 'heart' : 'sparkle',
          (Math.random() - 0.5) * 12,
          -14 - Math.random() * 6,
          1.05 + Math.random() * 0.2,
          i % 2 === 0 ? '#F46A84' : '#FFE885'
        );
      }
      const entries: DialogueState[] = [
        {
          speaker: '蒜泥',
          text: '“奶爸，我顺着山谷和深山林区的脚印，把贪玩的小花平安带回来啦！”',
          npcId: 'naiba_npc',
          npcPortrait: NAIBA_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '奶爸',
          text: '“哎呀真是太好啦！！小花一点也没瘦，还在林子里吃饱了野草呢！真是多亏了蒜泥翻山越岭跑这一趟。”',
          npcId: 'naiba_npc',
          npcPortrait: NAIBA_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '奶爸',
          text: '“我特意给小花戴上了新打的金漆黄铜牛铃，以后走到哪儿都能听见响声。这份【牧场特别谢礼】你一定得收下！”',
          npcId: 'naiba_npc',
          npcPortrait: NAIBA_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '旁白',
          text: '解锁【牧场特别谢礼】！获得了陈列纪念礼【小花的金漆铜铃礼盒】（已收进茶屋博古架）、【牧场鲜奶 ×2】（已送入奶箱）、【牧场鸡蛋 ×2】与【野花蜜 ×1】！此外，牧场北侧饮水槽旁常驻了【牧场特别谢礼篮】，明日起每天都可额外领取一份牧场补给。',
          npcId: 'naiba_npc',
          npcPortrait: NAIBA_PORTRAIT_PATH,
          playerPortrait,
          isNarration: true,
        },
      ];
      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
      return;
    }

    if (lastMilkClaimDayRef.current !== currentDay) {
      lastMilkClaimDayRef.current = currentDay;
      totalMilkClaimedRef.current += 1;
      recordAchievementProgress((prev) => ({
        ...prev,
        milkClaimed: prev.milkClaimed + 1,
      }));

      updateMilkBoxBottles((prev) => [
        ...prev,
        {
          id: `milk-day-${currentDay}-${totalMilkClaimedRef.current}`,
          obtainedDay: currentDay,
          spoiled: false,
        },
      ]);

      soundEngine.playSipOrEat();
      for (let i = 0; i < 4; i++) {
        spawnParticle(
          naiba.x * TILE_SIZE + (Math.random() - 0.5) * 14,
          naiba.y * TILE_SIZE - 18 - Math.random() * 6,
          i % 2 === 0 ? 'sparkle' : 'heart',
          (Math.random() - 0.5) * 10,
          -14 - Math.random() * 6,
          0.95 + Math.random() * 0.2,
          i % 2 === 0 ? '#FFE885' : '#F46A84'
        );
      }

      const entries: DialogueState[] = [
        {
          speaker: '奶爸',
          text: `“早呀，蒜泥！这是第 ${currentDay} 天刚挤好装瓶的牧场鲜奶，我已经帮你放到茶屋门口的奶箱里啦，记得及时去取哦！”`,
          npcId: 'naiba_npc',
          npcPortrait: NAIBA_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '旁白',
          text: `今日的【牧场现挤鲜奶 ×1】已存入街道茶屋门口的奶箱（累计领取 ${totalMilkClaimedRef.current} 瓶；不会摆在博古架上，若未及时取走隔日可能会变质）。`,
          npcId: 'naiba_npc',
          npcPortrait: NAIBA_PORTRAIT_PATH,
          playerPortrait,
          isNarration: true,
        },
      ];

      if (totalMilkClaimedRef.current >= 3 && missingCowQuestPhaseRef.current === 'locked') {
        missingCowQuestPhaseRef.current = 'given';
        entries.push(
          {
            speaker: '奶爸',
            text: '“哎呀，差点忘了跟你说一件十万火急的事！今天一早清点牛群时，我发现牧场西边那头最爱乱跑的黑白花奶牛居然失踪了……”',
            npcId: 'naiba_npc',
            npcPortrait: NAIBA_PORTRAIT_PATH,
            playerPortrait,
          },
          {
            speaker: '蒜泥',
            text: '“怎么会突然走丢了？会不会顺着牧场外的山路跑到深山里去了？”',
            npcId: 'naiba_npc',
            npcPortrait: NAIBA_PORTRAIT_PATH,
            playerPortrait,
          },
          {
            speaker: '奶爸',
            text: '“我也瞧见泥地上有一串往镇子西边去的蹄印！可牧场这边实在抽不开身——能拜托你从茶屋那条街道往西进山，沿途顺着「苍翠山谷」与「深山林区」的脚印线索去找找它吗？也可以去山谷木屋向王教练打听消息！”',
            npcId: 'naiba_npc',
            npcPortrait: NAIBA_PORTRAIT_PATH,
            playerPortrait,
          },
          {
            speaker: '蒜泥',
            text: '“交给我吧！我现在就回青石茶巷街道往西进山，顺着脚印线索把小花安全带回来！”',
            npcId: 'naiba_npc',
            npcPortrait: NAIBA_PORTRAIT_PATH,
            playerPortrait,
          }
        );
      }

      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
      return;
    }

    if (missingCowQuestPhaseRef.current === 'given') {
      soundEngine.playClick();
      setDialogue({
        speaker: '奶爸',
        text: '“失踪的那头黑白花奶牛还没找到……从茶屋门口的青石街道一直往西进山，留意山道、山谷和深山林区里的牛蹄印线索，或者去找王教练问问看，拜托你啦！”',
        npcId: 'naiba_npc',
        npcPortrait: NAIBA_PORTRAIT_PATH,
        playerPortrait,
      });
      return;
    }

    if (missingCowQuestPhaseRef.current === 'clue_found') {
      soundEngine.playClick();
      setDialogue({
        speaker: '奶爸',
        text: '“听说脚印一路往「深山林区」里头去了？那里林子深草也茂盛，小花说不定就在林间空地歇脚呢，找到它一定要慢慢带回来呀！”',
        npcId: 'naiba_npc',
        npcPortrait: NAIBA_PORTRAIT_PATH,
        playerPortrait,
      });
      return;
    }

    soundEngine.playClick();
    setDialogue({
      speaker: '奶爸',
      text: `“第 ${currentDay} 天的鲜奶我已经送到你茶屋门口的奶箱里啦！记得早点回去喝，放久了可是会变质的。”`,
      npcId: 'naiba_npc',
      npcPortrait: NAIBA_PORTRAIT_PATH,
      playerPortrait,
    });
  }, [recordAchievementProgress, spawnParticle, updateMilkBoxBottles]);

  const interactPasture = useCallback(
    (spotId: PastureInteractId) => {
      if (spotId === 'north_street') {
        enterScene('street_east');
        return;
      }
      if (spotId === 'fishing_pond') {
        playerRef.current.dir = 'left';
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        keysRef.current.clear();
        setFishingSource('pasture');
        setFishingQteOpen(true);
        return;
      }
      if (spotId === 'chicken_coop') {
        const day = cabinRef.current.dayCount;
        if (lastEggHarvestDayRef.current !== day) {
          lastEggHarvestDayRef.current = day;
          eggCountRef.current += 2;
          recordAchievementProgress((prev) => ({
            ...prev,
            eggHarvests: prev.eggHarvests + 1,
          }));
          spawnParticle(13.6 * TILE_SIZE, 5.2 * TILE_SIZE, 'sparkle');
          setDialogue({
            speaker: '旁白',
            text: `散养母鸡咯咯叫着让开了窝，你收获了 2 枚温热的【牧场鸡蛋】！（当前持有：${eggCountRef.current} 枚，可去西街烘焙工坊制作茶点）`,
            isNarration: true,
          });
        } else {
          setDialogue({
            speaker: '旁白',
            text: '今天的鸡蛋已经收完啦，母鸡们正在草地上悠闲啄食，明天再来吧。',
            isNarration: true,
          });
        }
        return;
      }
      if (spotId === 'beehive_box') {
        const day = cabinRef.current.dayCount;
        if (lastHoneyHarvestDayRef.current !== day) {
          lastHoneyHarvestDayRef.current = day;
          honeyCountRef.current += 1;
          recordAchievementProgress((prev) => ({
            ...prev,
            honeyHarvests: prev.honeyHarvests + 1,
          }));
          spawnParticle(13.6 * TILE_SIZE, 8.0 * TILE_SIZE, 'sparkle');
          setDialogue({
            speaker: '旁白',
            text: `打开木质蜂箱，采集了 1 罐金黄清甜的【野花蜜】！（当前持有：${honeyCountRef.current} 罐，可去西街烘焙工坊制作茶点）`,
            isNarration: true,
          });
        } else {
          setDialogue({
            speaker: '旁白',
            text: '蜜蜂们还在辛勤采蜜，今天已经取过野花蜜了，明天再来收获吧。',
            isNarration: true,
          });
        }
        return;
      }
      if (spotId === 'gift_basket') {
        if (missingCowQuestPhaseRef.current !== 'completed') return;
        const day = cabinRef.current.dayCount;
        playerRef.current.dir = 'up';
        if (lastPastureGiftDayRef.current !== day) {
          lastPastureGiftDayRef.current = day;
          eggCountRef.current += 1;
          honeyCountRef.current += 1;
          updateMilkBoxBottles((prev) => [
            ...prev,
            {
              id: `milk-gift-${day}-${Date.now()}`,
              obtainedDay: day,
              spoiled: false,
            },
          ]);
          soundEngine.playCowbellClink();
          for (let i = 0; i < 4; i++) {
            spawnParticle(
              10.05 * TILE_SIZE + (Math.random() - 0.5) * 10,
              4.3 * TILE_SIZE - Math.random() * 6,
              'sparkle',
              (Math.random() - 0.5) * 8,
              -12 - Math.random() * 6,
              0.95 + Math.random() * 0.2,
              '#FFE885'
            );
          }
          setDialogue({
            speaker: '旁白',
            text: `打开系着红绸的【牧场特别谢礼篮】，收获了今日专属牧场补给：【牧场鲜奶 ×1】（已送入奶箱）、【牧场鸡蛋 ×1】与【野花蜜 ×1】！`,
            playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
            isNarration: true,
          });
        } else {
          soundEngine.playClick();
          setDialogue({
            speaker: '旁白',
            text: '今天的【牧场特别谢礼篮】已经领过啦！小花正摇着金漆黄铜牛铃在草地上打盹，明天再来看看新送来的谢礼吧。',
            playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
            isNarration: true,
          });
        }
        return;
      }
      if (spotId === 'fishing_board') {
        playerRef.current.dir = 'up';
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        keysRef.current.clear();
        soundEngine.playClick();
        setFishingDexOpen(true);
        return;
      }
      if (spotId === 'dairy_cow') {
        const cowMissing = isCowMissingFromPasture(missingCowQuestPhaseRef.current);
        if (cowMissing && playerRef.current.x < 8.5) {
          playerRef.current.dir = 'up';
          soundEngine.playClick();
          setDialogue({
            speaker: '旁白',
            text: '草地上原本站在西侧的那头黑白花奶牛果然不在了，松软的草泥上只留下一串向北边牧场门外延伸的凌乱蹄印。',
            playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
            isNarration: true,
          });
          return;
        }
        playerRef.current.dir = 'up';
        if (missingCowQuestPhaseRef.current === 'completed' && playerRef.current.x < 8.5) {
          soundEngine.playGentleMoo();
          window.setTimeout(() => soundEngine.playCowbellClink(), 200);
        } else {
          soundEngine.playNapChime();
        }
        for (let i = 0; i < 3; i++) {
          spawnParticle(
            84 + (Math.random() - 0.5) * 14,
            106 - Math.random() * 6,
            'heart',
            (Math.random() - 0.5) * 8,
            -12 - Math.random() * 6,
            0.95 + Math.random() * 0.2,
            '#F46A84'
          );
        }
        setDialogue({
          speaker: '旁白',
          text:
            missingCowQuestPhaseRef.current === 'completed' && playerRef.current.x < 8.5
              ? '平安回到牧场的“小花”脖子上的金漆黄铜牛铃发出叮铃清响，它亲昵地甩了甩尾巴，开心地啃着嫩草。'
              : '黑白花纹的奶牛温顺地甩了甩尾巴，嘴里慢悠悠嚼着鲜嫩青草。茶屋每天清晨喝到的浓醇鲜奶，多半就来自这群小家伙。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
        return;
      }
      soundEngine.playClick();
      if (spotId === 'milk_cans') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '红木牛棚廊前码着几只冰凉的不锈钢大奶桶与玻璃瓶箱，桶身上贴着“奶爸牧场 · 每日现挤”的小标签，正散发着淡淡乳香。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      } else if (spotId === 'barn_door') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '刷着亮红木漆的谷仓与挤奶棚打扫得干干净净，门檐下挂着一只黄铜小牛铃，里面堆满松软干燥的垫草。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      } else if (spotId === 'hay_bales') {
        playerRef.current.dir = 'up';
        setDialogue({
          speaker: '旁白',
          text: '清冽的山泉水顺着竹筒注满木制饮水槽，一旁的金黄干草垛晒得暖烘烘的，散发出阳光与青草混合的甜香。',
          playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
          isNarration: true,
        });
      }
    },
    [enterScene, recordAchievementProgress, spawnParticle, updateMilkBoxBottles]
  );

  const talkToNpc = useCallback(
    (targetNpc?: NpcState) => {
      const npc = targetNpc ?? npcRef.current;
      const player = playerRef.current;
      player.dir = directionToward(player.x, player.y, npc.x, npc.y);
      const nextNpcDir = directionToward(npc.x, npc.y, player.x, player.y);
      if (npc.dir !== nextNpcDir) {
        npc.dir = nextNpcDir;
        npc.walkFrame = 3;
        npc.isMoving = true;
        npcTurnTimerRef.current = 0.34;
      }

      const npcPortrait = resolveNpcPortrait(npc);
      const isFollowUp = npc.dialogueIndex >= 1;
      const entries: DialogueState[] = isFollowUp
        ? [
            {
              speaker: npc.name,
              text: '“如果想知道这里究竟是什么地方，不妨出去看看吧。”',
              npcId: npc.id,
              npcPortrait,
              playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
              unlockDoorOnClose: !doorUnlockedRef.current,
            },
          ]
        : HUACHENG_DIALOGUE_SCRIPT.map((step) => ({
            speaker:
              step.speaker === 'npc'
                ? npc.name
                : step.speaker === 'player'
                ? '蒜泥'
                : '旁白',
            text: step.text,
            npcId: npc.id,
            npcPortrait,
            playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
            isNarration: step.isNarration,
            shockEffect: step.shockEffect,
          }));

      if (entries[0]?.unlockDoorOnClose) {
        pendingDoorUnlockRef.current = true;
      }

      npc.dialogueIndex++;
      if (entries[0]?.shockEffect) {
        triggerPlayerShock();
      } else {
        soundEngine.playClick();
      }
      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
    },
    [triggerPlayerShock]
  );

  const beginNightToMorningSleep = useCallback(
    (fromSickRecovery = false) => {
      pendingSleepTransitionRef.current = false;
      isTransitioningRef.current = true;
      keysRef.current.clear();
      setSlowFadeTransition(false);
      setWakeFadeOpacity(1);

      if (sleepBlackHoldTimerRef.current !== null) {
        clearTimeout(sleepBlackHoldTimerRef.current);
      }
      if (sleepWakeDoneTimerRef.current !== null) {
        clearTimeout(sleepWakeDoneTimerRef.current);
      }

      sleepBlackHoldTimerRef.current = window.setTimeout(() => {
        sleepBlackHoldTimerRef.current = null;
        const cabin = cabinRef.current;
        const player = playerRef.current;

        cabin.dayCount += 1;
        recordAchievementProgress((prev) => ({
          ...prev,
          nightsSlept: prev.nightsSlept + 1,
        }));
        if (cabin.dayCount > 1 && (cabin.dayCount - 1) % 7 === 0) {
          cabin.season = resolveWindowSeason(cabin.dayCount);
          setSeasonState(cabin.season);
        }
        rollDailyMilkSpoilage(cabin.dayCount);
        cabin.dayProgress = 0.02; // Next morning ~06:12 AM
        cabin.timeOfDay = timeFromProgress(cabin.dayProgress);
        setTimeOfDayState(cabin.timeOfDay);
        midnightChimedRef.current = false;
        cabin.weather = pickRandomWeather();
        weatherTimerRef.current = nextWeatherDurationSec();

        // Fresh morning resets daily tiredness cooldowns
        catCooldownUntilRef.current = 0;
        catInteractCountRef.current = 0;
        teaCooldownUntilRef.current = 0;
        teaInteractCountRef.current = 0;

        isSleepingInBedRef.current = false;
        isSickInBedRef.current = false;
        setIsSickInBedState(false);
        player.x = TEA_CABIN_2F_BED.walkX;
        player.y = TEA_CABIN_2F_BED.walkY;
        player.dir = 'down';
        player.targetX = null;
        player.targetY = null;
        player.isMoving = false;
        player.walkFrame = 0;

        showAreaBanner(
          fromSickRecovery
            ? `第 ${cabin.dayCount} 天 · 清晨（大病初愈）`
            : `第 ${cabin.dayCount} 天 · 清晨`,
          3200
        );
        setWakeFadeOpacity(0);

        sleepWakeDoneTimerRef.current = window.setTimeout(() => {
          sleepWakeDoneTimerRef.current = null;
          isTransitioningRef.current = false;
          if (fromSickRecovery) {
            soundEngine.playNapChime();
            setDialogue({
              speaker: '蒜泥',
              text: '“呼——在床上好好修养了一整天，肚子总算完全恢复了！以后一定记得及时从门口奶箱取走鲜奶，再也不喝变质的奶了。”',
              playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
            });
          }
        }, 550);
      }, 850);
    },
    [rollDailyMilkSpoilage, showAreaBanner]
  );

  const enterSickBedRestDay = useCallback(() => {
    pendingSickBedRestRef.current = false;
    isTransitioningRef.current = true;
    keysRef.current.clear();
    setMilkBoxOpen(false);
    setSlowFadeTransition(false);
    setWakeFadeOpacity(1);

    if (sceneTransitionTimerRef.current !== null) {
      clearTimeout(sceneTransitionTimerRef.current);
    }
    sceneTransitionTimerRef.current = window.setTimeout(() => {
      sceneTransitionTimerRef.current = null;
      if (canvasRef.current) {
        canvasRef.current.width = VIRTUAL_WIDTH;
        canvasRef.current.height = VIRTUAL_HEIGHT;
      }
      sceneRef.current = 'tea_cabin_2f';
      setActiveSceneState('tea_cabin_2f');
      particlesRef.current = [];
      soundEngine.stopTeaCabinMusic(0.5);
      soundEngine.startMusic();

      const cabin = cabinRef.current;
      cabin.dayProgress = 0.08;
      cabin.timeOfDay = 'morning';
      setTimeOfDayState('morning');

      const player = playerRef.current;
      player.x = TEA_CABIN_2F_BED.walkX;
      player.y = TEA_CABIN_2F_BED.walkY;
      player.dir = 'down';
      player.targetX = null;
      player.targetY = null;
      player.isMoving = false;
      player.walkFrame = 0;

      isSleepingInBedRef.current = true;
      isSickInBedRef.current = true;
      setIsSickInBedState(true);
      sleepZzzTimerRef.current = 0.9;

      showAreaBanner('生病中 · 在床上修养一天', 3400);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWakeFadeOpacity(0);
          isTransitioningRef.current = false;
          const playerPortrait = resolvePlayerPortrait(player.outfitId);
          const entries: DialogueState[] = [
            {
              speaker: '旁白',
              text: '你捂着翻腾作痛的肚子回到茶室二楼，额头上敷了条凉丝丝的湿毛巾，虚弱地钻进了被窝里。',
              playerPortrait,
              isNarration: true,
            },
            {
              speaker: '蒜泥',
              text: '“好难受……今天看来必须在床上修养一天了，现在完全没有力气下床。”',
              playerPortrait,
            },
          ];
          soundEngine.playStomachRumble();
          dialogueQueueRef.current = entries.slice(1);
          setDialogue(entries[0]);
        });
      });
    }, 520);
  }, [showAreaBanner]);

  const showCannotLeaveBedNotice = useCallback(() => {
    const now = performance.now();
    if (now - lastCannotLeaveBedNoticeRef.current < 900) return;
    lastCannotLeaveBedNoticeRef.current = now;
    soundEngine.playStomachRumble();
    setDialogue({
      speaker: '蒜泥',
      text: '“唔……现在还在生病拉肚子，浑身一点力气也没有，修养期间无法下床……先点击床铺或按 E 键继续在床上休息吧。”',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
    });
  }, []);

  const advanceSickBedRestStory = useCallback(() => {
    if (!isSickInBedRef.current || isTransitioningRef.current || dialogueRef.current) return;
    const cabin = cabinRef.current;
    cabin.dayProgress = 0.66;
    cabin.timeOfDay = 'sunset';
    setTimeOfDayState('sunset');

    const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
    pendingSickRecoveryFinishRef.current = true;
    const entries: DialogueState[] = [
      {
        speaker: '旁白',
        text: '漫长的午后慢慢滑向黄昏。三花小猫轻手轻脚跃上床尾蜷成一团陪着你；车干得知消息后，也悄悄在门口留了一壶温水与几片苏打饼干。',
        playerPortrait,
        isNarration: true,
      },
      {
        speaker: '车干',
        text: '“社长，喝了变质的奶最伤肠胃，今天就安心在床上躺一整天吧！铺子里的事交给我和奶爸照看就好。”',
        npcId: 'chegan_npc',
        npcPortrait: CHEGAN_PORTRAIT_PATH,
        playerPortrait,
      },
      {
        speaker: '旁白',
        text: '夜色温柔地漫进窗棂，喝完温水后腹部的绞痛终于逐渐消散。你在松软的棉被中沉沉睡去，直到次日清晨……',
        playerPortrait,
        isNarration: true,
        sickRecoveryFinishOnClose: true,
      },
    ];
    soundEngine.playClick();
    dialogueQueueRef.current = entries.slice(1);
    setDialogue(entries[0]);
  }, []);

  const handleDrinkMilkBottle = useCallback(
    (bottleId: string) => {
      const target = milkBoxBottlesRef.current.find((b) => b.id === bottleId);
      if (!target) return;
      updateMilkBoxBottles((prev) => prev.filter((b) => b.id !== bottleId));
      setMilkBoxOpen(false);

      const player = playerRef.current;
      const playerPortrait = resolvePlayerPortrait(player.outfitId);

      if (!target.spoiled) {
        soundEngine.playSipOrEat();
        for (let i = 0; i < 4; i++) {
          spawnParticle(
            player.x * TILE_SIZE + (Math.random() - 0.5) * 12,
            player.y * TILE_SIZE - 16 - Math.random() * 6,
            i % 2 === 0 ? 'heart' : 'sparkle',
            (Math.random() - 0.5) * 8,
            -12 - Math.random() * 6,
            0.9,
            i % 2 === 0 ? '#F46A84' : '#FFF4B8'
          );
        }
        setDialogue({
          speaker: '蒜泥',
          text: `“咕咚咕咚——第 ${target.obtainedDay} 天的牧场鲜奶还是那么香醇冰凉，喝完瞬间觉得神清气爽！”`,
          playerPortrait,
        });
        return;
      }

      // Drinking spoiled milk carries a probabilistic risk of getting sick & diarrhea
      const gotSick = Math.random() < 0.65;
      soundEngine.playStomachRumble();
      triggerPlayerShock();

      if (!gotSick) {
        setDialogue({
          speaker: '蒜泥',
          text: '“噗……好酸好怪的味道！肚子咕噜咕噜抗议了好半天，幸好好像勉强扛过去了……下次绝对不能再喝变质的奶了！”',
          playerPortrait,
          shockEffect: true,
        });
        return;
      }

      pendingSickBedRestRef.current = true;
      const entries: DialogueState[] = [
        {
          speaker: '旁白',
          text: '喝下这瓶已经变质的牛奶后没过多久，腹中忽然涌起一阵剧烈的绞痛，冷汗瞬间浸湿了额角……',
          playerPortrait,
          isNarration: true,
        },
        {
          speaker: '蒜泥',
          text: '“唔——糟糕！吃坏肚子闹起拉肚子来了，浑身软绵绵的一点力气也没有……得赶紧回茶室二楼躺下修养才行！”',
          playerPortrait,
          shockEffect: true,
          sickBedRestOnClose: true,
        },
      ];
      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
    },
    [spawnParticle, triggerPlayerShock, updateMilkBoxBottles]
  );

  const handleDiscardMilkBottle = useCallback(
    (bottleId: string) => {
      updateMilkBoxBottles((prev) => prev.filter((b) => b.id !== bottleId));
      setMilkBoxOpen(false);
      soundEngine.playWaterSplash();
      setDialogue({
        speaker: '旁白',
        text: '把发酸变质的牛奶妥善倒掉了，以后每日从牧场领完鲜奶可要记得尽早回来喝掉哦。',
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        isNarration: true,
      });
    },
    [updateMilkBoxBottles]
  );

  const startCheganDialogue = useCallback(() => {
    if (
      cheganPhaseRef.current === 'talking' ||
      cheganPhaseRef.current === 'leaving' ||
      cheganPhaseRef.current === 'gone'
    ) {
      return;
    }
    if (cheganAutoStartTimerRef.current !== null) {
      clearTimeout(cheganAutoStartTimerRef.current);
      cheganAutoStartTimerRef.current = null;
    }
    const chegan = cheganNpcRef.current;
    const player = playerRef.current;
    cheganPhaseRef.current = 'talking';
    player.targetX = null;
    player.targetY = null;
    player.isMoving = false;
    player.walkFrame = 0;
    player.dir = directionToward(player.x, player.y, chegan.x, chegan.y);
    chegan.dir = directionToward(chegan.x, chegan.y, player.x, player.y);

    const playerPortrait = resolvePlayerPortrait(player.outfitId);
    const entries: DialogueState[] = CHEGAN_DIALOGUE_SCRIPT.map((step, index) => ({
      speaker:
        step.speaker === 'npc'
          ? chegan.name
          : step.speaker === 'player'
          ? '蒜泥'
          : '旁白',
      text: step.text,
      npcId: chegan.id,
      npcPortrait: CHEGAN_PORTRAIT_PATH,
      playerPortrait,
      isNarration: step.isNarration,
      cheganLeaveOnClose: index === CHEGAN_DIALOGUE_SCRIPT.length - 1,
    }));

    pendingCheganLeaveRef.current = Boolean(entries[0]?.cheganLeaveOnClose);
    chegan.dialogueIndex += 1;
    soundEngine.playClick();
    dialogueQueueRef.current = entries.slice(1);
    setDialogue(entries[0]);
  }, []);

  const beginCheganDeparture = useCallback(() => {
    if (
      cheganPhaseRef.current === 'leaving' ||
      cheganPhaseRef.current === 'gone' ||
      cheganPhaseRef.current === 'settled'
    ) {
      return;
    }
    const chegan = cheganNpcRef.current;
    cheganPhaseRef.current = 'leaving';
    chegan.dir = 'down';
    chegan.isMoving = true;
    chegan.walkFrame = 0;
    cheganLeaveAlphaRef.current = 1;
    cheganDoorSoundPlayedRef.current = false;
    cheganStepTimerRef.current = 0.22;
  }, []);

  const startCheganTeaCeremony = useCallback(() => {
    pendingCheganTeaCeremonyRef.current = false;
    cheganCupClaimedRef.current = true;
    recordAchievementProgress((prev) =>
      prev.hasCheganCup ? prev : { ...prev, hasCheganCup: true }
    );
    isTransitioningRef.current = true;
    keysRef.current.clear();

    setShelfItems((prev) =>
      upsertShelfItem(prev, {
        id: 'chegan_master_cup',
        name: '车干的主人杯',
        category: '纪念品',
        description:
          '青花云纹描金边瓷杯，杯壁绘有翻涌浪云纹样。车干赠予你的茶屋纪念品，陈列在博古架上可点击查看大图。',
        icon: '🍵',
        imageUrl: CHEGAN_MASTER_CUP_IMAGE_PATH,
      })
    );

    for (const timerId of teaCeremonyTimersRef.current) {
      clearTimeout(timerId);
    }
    teaCeremonyTimersRef.current = [];

    setSlowFadeTransition(false);
    setWakeFadeOpacity(1);

    const tShowCaption = window.setTimeout(() => {
      setBlackScreenCaption('愉快地品茗，众宾欢也。');
      soundEngine.playTeaPourAndCupClink();
    }, 460);

    const tFadeBack = window.setTimeout(() => {
      setBlackScreenCaption(null);
      setWakeFadeOpacity(0);
    }, 2950);

    const tFinish = window.setTimeout(() => {
      teaCeremonyTimersRef.current = [];
      isTransitioningRef.current = false;
      cheganNpcRef.current.dir = TEA_CABIN_CHEGAN_SETTLED.dir;
      soundEngine.playNapChime();
      setDialogue({
        speaker: '',
        text: '获得“车干的主人杯”',
        isNarration: true,
      });
    }, 3480);

    teaCeremonyTimersRef.current = [tShowCaption, tFadeBack, tFinish];
  }, []);

  const interactSettledChegan = useCallback(() => {
    if (cheganPhaseRef.current !== 'settled') return;
    const chegan = cheganNpcRef.current;
    const player = playerRef.current;
    player.targetX = null;
    player.targetY = null;
    player.isMoving = false;
    player.walkFrame = 0;
    player.dir = directionToward(player.x, player.y, chegan.x, chegan.y);
    chegan.dir = directionToward(chegan.x, chegan.y, player.x, player.y);

    const playerPortrait = resolvePlayerPortrait(player.outfitId);
    if (!cheganCupClaimedRef.current) {
      const entries: DialogueState[] = [
        {
          speaker: '车干',
          text: '“社长，泡茶吗？”',
          npcId: chegan.id,
          npcPortrait: CHEGAN_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '蒜泥',
          text: '“泡！今天喝什么？”',
          npcId: chegan.id,
          npcPortrait: CHEGAN_PORTRAIT_PATH,
          playerPortrait,
        },
        {
          speaker: '车干',
          text: '“就喝乌东单丛吧，这是大家的最爱啊。”',
          npcId: chegan.id,
          npcPortrait: CHEGAN_PORTRAIT_PATH,
          playerPortrait,
          cheganTeaCeremonyOnClose: true,
        },
      ];
      pendingCheganTeaCeremonyRef.current = false;
      soundEngine.playClick();
      dialogueQueueRef.current = entries.slice(1);
      setDialogue(entries[0]);
      return;
    }

    soundEngine.playPorcelainClink('select');
    setDialogue({
      speaker: '车干',
      text: '“那只青花主人杯就摆在博古架上，社长想仔细端详花纹的话，随时打开博古架查看大图就好。”',
      npcId: chegan.id,
      npcPortrait: CHEGAN_PORTRAIT_PATH,
      playerPortrait,
    });
  }, []);

  const teleportToTeaCabinCheganEvent = useCallback(() => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    notebookStoryTriggeredRef.current = true;
    pendingTeleportToCheganRef.current = false;
    pendingCheganLeaveRef.current = false;
    pendingCheganTalkRef.current = false;
    keysRef.current.clear();

    soundEngine.playFootstep();
    window.setTimeout(() => soundEngine.playFootstep(), 140);

    setShelfStorageOpen(false);
    setFishingQteOpen(false);
    setFishingDexOpen(false);
    setSlowFadeTransition(false);
    setWakeFadeOpacity(1);

    if (sceneTransitionTimerRef.current !== null) {
      clearTimeout(sceneTransitionTimerRef.current);
    }
    if (cheganAutoStartTimerRef.current !== null) {
      clearTimeout(cheganAutoStartTimerRef.current);
      cheganAutoStartTimerRef.current = null;
    }

    sceneTransitionTimerRef.current = window.setTimeout(() => {
      sceneTransitionTimerRef.current = null;
      if (canvasRef.current) {
        canvasRef.current.width = VIRTUAL_WIDTH;
        canvasRef.current.height = VIRTUAL_HEIGHT;
      }
      sceneRef.current = 'tea_cabin';
      setActiveSceneState('tea_cabin');
      particlesRef.current = [];
      soundEngine.stopMusic();
      teaBgmTimeRef.current = cabinRef.current.timeOfDay;
      teaBgmWeatherRef.current = cabinRef.current.weather;
      teaBgmWindowRef.current = cabinRef.current.windowOpen;
      soundEngine.startTeaCabinMusic(
        cabinRef.current.timeOfDay,
        cabinRef.current.weather,
        cabinRef.current.windowOpen,
        1.6
      );

      const player = playerRef.current;
      player.x = 3.85;
      player.y = 9.8;
      player.dir = 'right';
      player.targetX = null;
      player.targetY = null;
      player.isMoving = false;
      player.walkFrame = 0;

      const chegan = cheganNpcRef.current;
      chegan.x = TEA_CABIN_CHEGAN_SPAWN.x;
      chegan.y = TEA_CABIN_CHEGAN_SPAWN.y;
      chegan.dir = TEA_CABIN_CHEGAN_SPAWN.dir;
      chegan.walkFrame = 0;
      chegan.isMoving = false;
      cheganLeaveAlphaRef.current = 1;
      cheganDoorOpenProgressRef.current = 0;
      cheganDoorSoundPlayedRef.current = false;
      cheganPhaseRef.current = 'entering';

      showAreaBanner('茶之屋 · 木屋');

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWakeFadeOpacity(0);
          isTransitioningRef.current = false;
        });
      });

      cheganAutoStartTimerRef.current = window.setTimeout(() => {
        cheganAutoStartTimerRef.current = null;
        if (sceneRef.current === 'tea_cabin' && cheganPhaseRef.current === 'entering') {
          playerRef.current.targetX = TEA_CABIN_CHEGAN_SPAWN.playerMeetX;
          playerRef.current.targetY = TEA_CABIN_CHEGAN_SPAWN.playerMeetY;
        }
      }, 480);
    }, 450);
  }, [showAreaBanner]);

  const closeDialogue = useCallback(() => {
    dialogueQueueRef.current = [];
    npcLookAroundTimerRef.current = 0;
    screenShakeTimerRef.current = 0;
    if (stageRef.current) {
      stageRef.current.style.transform = '';
    }
    setDialogue(null);
    if (fogIntensityRef.current > 0) {
      fogClearingRef.current = true;
    }
    if (pendingDoorUnlockRef.current) {
      pendingDoorUnlockRef.current = false;
      unlockCabinExitDoor();
    }
    if (pendingSleepTransitionRef.current) {
      beginNightToMorningSleep();
    }
    if (pendingSickBedRestRef.current) {
      enterSickBedRestDay();
    }
    if (pendingSickRecoveryFinishRef.current) {
      pendingSickRecoveryFinishRef.current = false;
      beginNightToMorningSleep(true);
    }
    if (pendingTeleportToCheganRef.current) {
      pendingTeleportToCheganRef.current = false;
      teleportToTeaCabinCheganEvent();
    }
    if (pendingCheganLeaveRef.current || cheganPhaseRef.current === 'talking') {
      pendingCheganLeaveRef.current = false;
      beginCheganDeparture();
    }
    if (pendingCheganTeaCeremonyRef.current) {
      startCheganTeaCeremony();
    } else if (cheganPhaseRef.current === 'settled') {
      cheganNpcRef.current.dir = TEA_CABIN_CHEGAN_SETTLED.dir;
    }
    if (pasturePhaseRef.current === 'talking') {
      beginPastureCheganDeparture();
    }
    if (sceneRef.current === 'valley' && !valleyFlyoverStartedRef.current) {
      valleyFlyoverStartedRef.current = true;
      valleyFlyoverTimeRef.current = 0;
      soundEngine.startEpicDawnMusic();
    }
  }, [
    beginCheganDeparture,
    beginNightToMorningSleep,
    beginPastureCheganDeparture,
    enterSickBedRestDay,
    startCheganTeaCeremony,
    teleportToTeaCabinCheganEvent,
    unlockCabinExitDoor,
  ]);

  const advanceDialogue = useCallback(() => {
    const active = dialogueRef.current;
    if (!active) return;
    if (visibleCharsRef.current < active.text.length) {
      setVisibleChars(active.text.length);
      soundEngine.playClick();
    } else if (dialogueQueueRef.current.length > 0) {
      const [nextEntry, ...rest] = dialogueQueueRef.current;
      dialogueQueueRef.current = rest;
      if (nextEntry.isNarration && sceneRef.current === 'cabin') {
        npcLookAroundTimerRef.current = 1.65;
      }
      if (nextEntry.unlockDoorOnClose) {
        pendingDoorUnlockRef.current = true;
      }
      if (nextEntry.teleportToTeaCabinCheganEvent) {
        pendingTeleportToCheganRef.current = true;
      }
      if (nextEntry.cheganLeaveOnClose) {
        pendingCheganLeaveRef.current = true;
      }
      if (nextEntry.cheganTeaCeremonyOnClose) {
        pendingCheganTeaCeremonyRef.current = true;
      }
      if (nextEntry.sickBedRestOnClose) {
        pendingSickBedRestRef.current = true;
      }
      if (nextEntry.sickRecoveryFinishOnClose) {
        pendingSickRecoveryFinishRef.current = true;
      }
      if (nextEntry.playDownstairsFootsteps) {
        notebookStoryTriggeredRef.current = true;
        soundEngine.playDownstairsFootsteps();
      } else if (nextEntry.shockEffect) {
        triggerPlayerShock();
      } else {
        soundEngine.playClick();
      }
      setDialogue(nextEntry);
    } else {
      closeDialogue();
      soundEngine.playClick();
    }
  }, [closeDialogue, triggerPlayerShock]);

  const findNearestSeaMarketSpot = (pxX: number, pxY: number): SeaMarketInteractId | null => {
    let best: SeaMarketInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of SEA_MARKET_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestTeaYardSpot = (pxX: number, pxY: number): TeaYardInteractId | null => {
    let best: TeaYardInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of TEA_YARD_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestMountainHotspringSpot = (
    pxX: number,
    pxY: number
  ): MountainHotspringInteractId | null => {
    let best: MountainHotspringInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of MOUNTAIN_HOTSPRING_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestAncientTeaRuinsSpot = (
    pxX: number,
    pxY: number
  ): AncientTeaRuinsInteractId | null => {
    let best: AncientTeaRuinsInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of ANCIENT_TEA_RUINS_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestLighthouseIslandSpot = (
    pxX: number,
    pxY: number
  ): LighthouseIslandInteractId | null => {
    let best: LighthouseIslandInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of LIGHTHOUSE_ISLAND_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestBakeryWorkshopSpot = (
    pxX: number,
    pxY: number
  ): BakeryWorkshopInteractId | null => {
    let best: BakeryWorkshopInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of BAKERY_WORKSHOP_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestTownBookstoreSpot = (
    pxX: number,
    pxY: number
  ): TownBookstoreInteractId | null => {
    let best: TownBookstoreInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of TOWN_BOOKSTORE_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestFlowerGreenhouseSpot = (
    pxX: number,
    pxY: number
  ): FlowerGreenhouseInteractId | null => {
    let best: FlowerGreenhouseInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of FLOWER_GREENHOUSE_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.interactX, pxY - spot.interactY);
      if (d <= spot.interactRadius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestCourtyardSpot = (pxX: number, pxY: number): CourtyardInteractId | null => {
    let best: CourtyardInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of COURTYARD_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestStreetSpot = (pxX: number, pxY: number): StreetInteractId | null => {
    let best: StreetInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of STREET_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestStreetEastSpot = (pxX: number, pxY: number): StreetEastInteractId | null => {
    let best: StreetEastInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of STREET_EAST_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestDockSpot = (pxX: number, pxY: number): DockInteractId | null => {
    let best: DockInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of DOCK_INTERACTABLES) {
      if (spot.id === 'jiaozhu_npc' && !isJiaozhuDockDay(cabinRef.current.dayCount)) continue;
      if (spot.id === 'drift_bottle' && lastBottleDayRef.current === cabinRef.current.dayCount) continue;
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestDeepForestSpot = (pxX: number, pxY: number): DeepForestInteractId | null => {
    let best: DeepForestInteractId | null = null;
    let bestDist = Infinity;
    const cowQuestClueActive = getQuestHighlightState(missingCowQuestPhaseRef.current);
    const hardwoodAvailable = axeReforgePhaseRef.current === 'collecting' && !hasDeepHardwoodRef.current;
    for (const spot of DEEP_FOREST_INTERACTABLES) {
      if (spot.id !== 'east_valley' && choppedTreeIdsRef.current.includes(spot.id)) continue;
      if ((spot.id === 'forest_tracks' || spot.id === 'missing_cow') && !cowQuestClueActive) continue;
      if (spot.id === 'deep_hardwood' && !hardwoodAvailable) continue;
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestLakeIslandSpot = (pxX: number, pxY: number): LakeIslandInteractId | null => {
    let best: LakeIslandInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of LAKE_ISLAND_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestPastureSpot = (pxX: number, pxY: number): PastureInteractId | null => {
    let best: PastureInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of PASTURE_INTERACTABLES) {
      if (spot.id === 'gift_basket' && missingCowQuestPhaseRef.current !== 'completed') continue;
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestMountainTrailSpot = (
    pxX: number,
    pxY: number
  ): MountainTrailInteractId | null => {
    let best: MountainTrailInteractId | null = null;
    let bestDist = Infinity;
    const oreAvailable = axeReforgePhaseRef.current === 'collecting' && !hasRiversideOreRef.current;
    for (const spot of MOUNTAIN_TRAIL_INTERACTABLES) {
      if (spot.id === 'riverside_ore' && !oreAvailable) continue;
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestMountainValleySpot = (
    pxX: number,
    pxY: number
  ): MountainValleyInteractId | null => {
    let best: MountainValleyInteractId | null = null;
    let bestDist = Infinity;
    const cowQuestClueActive = getQuestHighlightState(missingCowQuestPhaseRef.current);
    for (const spot of MOUNTAIN_VALLEY_INTERACTABLES) {
      if (spot.id === 'valley_tracks' && !cowQuestClueActive) continue;
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestWangCabinSpot = (pxX: number, pxY: number): WangCabinInteractId | null => {
    let best: WangCabinInteractId | null = null;
    let bestDist = Infinity;
    for (const spot of WANG_CABIN_INTERACTABLES) {
      const d = Math.hypot(pxX - spot.x, pxY - spot.y);
      if (d <= spot.radius && d < bestDist) {
        best = spot.id;
        bestDist = d;
      }
    }
    return best;
  };

  const findNearestTeaCabinPlant = (
    pxX: number,
    pxY: number
  ): { id: TeaCabinPlantId; dist: number } | null => {
    let best: { id: TeaCabinPlantId; dist: number } | null = null;
    for (const plant of TEA_CABIN_PLANTS) {
      const d = Math.hypot(pxX - plant.interactX, pxY - plant.interactY);
      if (d <= plant.interactRadius && (!best || d < best.dist)) {
        best = { id: plant.id, dist: d };
      }
    }
    return best;
  };

  const toggleTeaCabinWindow = useCallback(() => {
    const cabin = cabinRef.current;
    cabin.windowOpen = !cabin.windowOpen;
    playerRef.current.dir = 'up';
    if (cabin.windowOpen) {
      soundEngine.playDoorOpen();
    } else {
      soundEngine.playClick();
    }
  }, []);

  const toggleTeaCabinFireplace = useCallback(() => {
    const cabin = cabinRef.current;
    cabin.fireplaceLit = !cabin.fireplaceLit;
    playerRef.current.dir = 'up';
    soundEngine.playFireToggle(cabin.fireplaceLit);
    if (cabin.fireplaceLit) {
      for (let i = 0; i < 6; i++) {
        spawnParticle(
          TEA_CABIN_FIREPLACE.cx + (Math.random() - 0.5) * 8,
          34 - Math.random() * 4,
          'ember',
          (Math.random() - 0.5) * 10,
          -14 - Math.random() * 10,
          0.65,
          i % 2 === 0 ? '#FFE47D' : '#FF8A2E'
        );
      }
    }
  }, [spawnParticle]);

  const inspectTeaCabinClock = useCallback(() => {
    playerRef.current.dir = 'up';
    const info = getGameClockInfo(cabinRef.current.dayProgress);
    if (info.isMidnight) {
      soundEngine.playClockChime();
      clockChimeTimerRef.current = 2.0;
    } else {
      soundEngine.playClick();
    }
    setDialogue({
      speaker: '旁白',
      text: '古老的胡桃木黄铜座钟，只是安静地立在这里，守望时间。',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const toggleTeaCabinGramophone = useCallback(() => {
    playerRef.current.dir = 'right';
    soundEngine.resumeAudio();
    soundEngine.playGramophoneSwitch();

    const currentIdx = TEA_CABIN_TRACKS.findIndex((t) => t.id === teaTrackRef.current);
    const nextTrack = TEA_CABIN_TRACKS[(currentIdx + 1) % TEA_CABIN_TRACKS.length];
    teaTrackRef.current = nextTrack.id;
    soundEngine.setTeaCabinTrack(nextTrack.id);
    if (!soundEngine.isMuted()) {
      soundEngine.startTeaCabinMusic(
        cabinRef.current.timeOfDay,
        cabinRef.current.weather,
        cabinRef.current.windowOpen,
        0.5
      );
    }

    for (let i = 0; i < 3; i++) {
      spawnParticle(
        TEA_CABIN_GRAMOPHONE.cx - 4 + (Math.random() - 0.5) * 6,
        TEA_CABIN_GRAMOPHONE.baseY - 26 - i * 3,
        'note',
        (Math.random() - 0.5) * 8,
        -12 - Math.random() * 6,
        1.05,
        '#FFE58F'
      );
    }

    setAreaBanner(`♪ 留声机：${nextTrack.title}`);
    if (areaBannerTimerRef.current !== null) {
      clearTimeout(areaBannerTimerRef.current);
    }
    areaBannerTimerRef.current = window.setTimeout(() => {
      areaBannerTimerRef.current = null;
      setAreaBanner(null);
    }, 2600);
  }, [spawnParticle]);

  const inspectTeaCabinScreen = useCallback(() => {
    playerRef.current.dir = 'up';
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: '匠心制作的紫檀红木屏风，从左往右依次为——通景山水、苍松红梅、翠竹太湖石、朱文印章',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const inspectTeaCabinTable = useCallback(() => {
    const now = performance.now();
    if (now < teaCooldownUntilRef.current) {
      return;
    }
    playerRef.current.dir = 'up';
    if (teaInteractCountRef.current >= TEA_HOT_LIMIT) {
      teaInteractCountRef.current = 0;
      teaCooldownUntilRef.current = now + TEA_COOLDOWN_MS;
      soundEngine.playPorcelainClink('hot');
      setDialogue({
        speaker: '旁白',
        text: '你感觉盖碗有点烫手，休息一下吧。',
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        isNarration: true,
      });
      return;
    }
    teaInteractCountRef.current += 1;
    recordAchievementProgress((prev) => ({
      ...prev,
      teaBrews: prev.teaBrews + 1,
    }));
    soundEngine.playTeaTableBrew(teaInteractCountRef.current);
    for (let i = 0; i < 6; i++) {
      spawnParticle(
        TEA_CABIN_TEA_SET.table.cx + (Math.random() - 0.5) * 14,
        127 - Math.random() * 4,
        'steam',
        (Math.random() - 0.5) * 5,
        -10 - Math.random() * 7,
        0.95 + Math.random() * 0.4,
        '#FFF8E8'
      );
    }
  }, [spawnParticle]);

  const inspectTeaCabinMasterChair = useCallback(() => {
    playerRef.current.dir = 'down';
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: '雕花紫檀太师椅，铺着绛红织锦软垫，坐上去一定十分舒坦。',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const inspectTeaCabinPlant = useCallback((plantId: TeaCabinPlantId) => {
    const plant = TEA_CABIN_PLANTS.find((p) => p.id === plantId);
    if (!plant) return;
    playerRef.current.dir = directionToward(
      playerRef.current.x,
      playerRef.current.y,
      plant.cx / TILE_SIZE,
      plant.baseY / TILE_SIZE
    );
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: plant.description,
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const openTeaCabinShelf = useCallback(() => {
    playerRef.current.dir = 'up';
    keysRef.current.clear();
    soundEngine.playPorcelainShelfToggle(true);
    setShelfStorageOpen(true);
  }, []);

  const closeTeaCabinShelf = useCallback(() => {
    soundEngine.playPorcelainShelfToggle(false);
    setShelfStorageOpen(false);
  }, []);

  const inspectTeaCabin2FReadingNook = useCallback(() => {
    playerRef.current.dir = 'up';
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: '堆放着几本古籍的静谧角落，在这里读会儿书或许不错。',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const inspectTeaCabin2FNotebook = useCallback(() => {
    playerRef.current.dir = directionToward(
      playerRef.current.x,
      playerRef.current.y,
      TEA_CABIN_2F_NOTEBOOK.cx / TILE_SIZE,
      TEA_CABIN_2F_NOTEBOOK.baseY / TILE_SIZE
    );
    soundEngine.playClick();
    const playerPortrait = resolvePlayerPortrait(playerRef.current.outfitId);
    if (!notebookStoryTriggeredRef.current && totalMilkClaimedRef.current === 0) {
      dialogueQueueRef.current = [
        {
          speaker: '旁白',
          text: '楼下忽然传来几声脚步声，似乎有人推门走了进来。你合上思绪，决定下楼看看。',
          playerPortrait,
          isNarration: true,
          playDownstairsFootsteps: true,
          teleportToTeaCabinCheganEvent: true,
        },
      ];
    }
    setDialogue({
      speaker: '旁白',
      text: '摊开在地上的笔记本，字迹隽永：“我似乎穿越到了另一个时空，在这里，我是这座美丽茶屋的主理人......”',
      playerPortrait,
      isNarration: true,
    });
  }, []);

  const toggleTeaCabin2FCurtain = useCallback(() => {
    const cabin = cabinRef.current;
    cabin.dressingCurtainClosed = !cabin.dressingCurtainClosed;
    playerRef.current.dir = playerRef.current.y < 9.5 ? 'down' : 'up';
    soundEngine.playCurtainToggle(cabin.dressingCurtainClosed);
  }, []);

  const toggleTeaCabin2FWindowCurtain = useCallback(() => {
    const cabin = cabinRef.current;
    cabin.windowCurtainClosed = !cabin.windowCurtainClosed;
    playerRef.current.dir = 'up';
    soundEngine.playCurtainToggle(cabin.windowCurtainClosed);
  }, []);

  const interactTeaCabin2FWardrobe = useCallback(() => {
    const player = playerRef.current;
    const idx = OUTFIT_LIST.indexOf(player.outfitId);
    const nextOutfit = OUTFIT_LIST[(idx + 1) % OUTFIT_LIST.length];
    player.outfitId = nextOutfit;
    player.dir = 'up';
    recordAchievementProgress((prev) =>
      prev.outfitsWorn.includes(nextOutfit)
        ? prev
        : { ...prev, outfitsWorn: [...prev.outfitsWorn, nextOutfit] }
    );
    soundEngine.playWardrobeChange();

    const originX = player.x * TILE_SIZE;
    const originY = player.y * TILE_SIZE - 12;
    const sparkColors = ['#FFF3D6', '#FFE066', '#D4EDE8'];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6;
      spawnParticle(
        originX,
        originY,
        'sparkle',
        Math.cos(angle) * 20,
        Math.sin(angle) * 16 - 6,
        0.52,
        sparkColors[i % sparkColors.length]
      );
    }

    const meta = OUTFIT_META[nextOutfit];
    setDialogue({
      speaker: '旁白',
      text: `从紫檀衣柜中换上了一袭「${meta.name}」，衣料间浮动着${meta.scent}。`,
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, [spawnParticle]);

  const interactTeaCabin2FClothesRack = useCallback(() => {
    const player = playerRef.current;
    player.hatOn = !player.hatOn;
    player.dir = 'up';
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: player.hatOn
        ? '从实木衣架上取回素绢团扇，架旁还整整齐齐挂着亚麻外氅与竹编斗笠。'
        : '将素绢团扇轻轻挂回实木衣架，微风拂过挂着的织锦披帛与长衫。',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const interactTeaCabin2FMirror = useCallback(() => {
    const player = playerRef.current;
    player.dir = 'left';
    mirrorGlintTimerRef.current = 1.1;
    soundEngine.playClick();

    for (let i = 0; i < 4; i++) {
      spawnParticle(
        TEA_CABIN_2F_MIRROR.cx + (Math.random() - 0.5) * 6,
        TEA_CABIN_2F_MIRROR.baseY - 22 + Math.random() * 12,
        'sparkle',
        (Math.random() - 0.5) * 8,
        -8 - Math.random() * 6,
        0.48,
        '#FFF8D4'
      );
    }

    const meta = OUTFIT_META[player.outfitId];
    setDialogue({
      speaker: '旁白',
      text: `古铜穿衣镜清亮地映出此刻的身影——${meta.mirrorDesc}${
        player.hatOn ? '手执素绢团扇，更添几分温婉风雅。' : '衣袖轻盈舒展，显得自在闲适。'
      }`,
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, [spawnParticle]);

  const toggleTeaCabin2FFloorLamp = useCallback(() => {
    const cabin = cabinRef.current;
    cabin.lampOn = !cabin.lampOn;
    playerRef.current.dir = 'up';
    soundEngine.playLampSwitch(cabin.lampOn);
  }, []);

  const inspectTeaCabin2FNightstand = useCallback(() => {
    playerRef.current.dir = 'up';
    soundEngine.playPorcelainClink('select');
    setDialogue({
      speaker: '旁白',
      text: '实木床头柜上放着一只青瓷温茶杯与翻到一半的睡前闲书，柜身还带着温和的木蜡香。',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const interactTeaCabin2FBed = useCallback(() => {
    if (isTransitioningRef.current || isSleepingInBedRef.current) return;
    const cabin = cabinRef.current;
    const player = playerRef.current;

    if (cabin.timeOfDay !== 'night') {
      player.dir = 'right';
      soundEngine.playClick();
      setDialogue({
        speaker: '旁白',
        text: '现在天色还早，床只有到了晚上才可以睡。',
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        isNarration: true,
      });
      return;
    }

    const wasRainy = cabin.weather === 'rainy';
    isSleepingInBedRef.current = true;
    sleepZzzTimerRef.current = 0.7;
    keysRef.current.clear();
    player.targetX = null;
    player.targetY = null;
    player.isMoving = false;
    player.walkFrame = 0;
    pendingBedRef.current = false;

    soundEngine.playNapChime();
    for (let i = 0; i < 3; i++) {
      spawnParticle(
        TEA_CABIN_2F_BED.cx - 8 + (Math.random() - 0.5) * 8,
        TEA_CABIN_2F_BED.topY + 10 - Math.random() * 4,
        'zzz',
        (Math.random() - 0.5) * 5,
        -10 - Math.random() * 5,
        1.15,
        '#FFF5D8'
      );
    }

    if (wasRainy) {
      pendingSleepTransitionRef.current = true;
      setDialogue({
        speaker: '旁白',
        text: '你听着窗外淅淅沥沥的雨声，睡得更加安稳了。',
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        isNarration: true,
      });
    } else {
      isTransitioningRef.current = true;
      if (sleepPreFadeTimerRef.current !== null) {
        clearTimeout(sleepPreFadeTimerRef.current);
      }
      sleepPreFadeTimerRef.current = window.setTimeout(() => {
        sleepPreFadeTimerRef.current = null;
        beginNightToMorningSleep();
      }, 850);
    }
  }, [beginNightToMorningSleep, spawnParticle]);

  const inspectTeaCabin2FCatTree = useCallback(() => {
    playerRef.current.dir = 'up';
    catTreeBatTimerRef.current = 1.8;
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: '手工打磨的实木猫爬架，粗麻抓柱上吊着一只轻晃的小毛球，顶层软垫正好能让小猫俯瞰整间茶室。',
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, []);

  const interactTeaCabin2FCat = useCallback(() => {
    const now = performance.now();
    if (now < catCooldownUntilRef.current) {
      return;
    }
    const isClimbing = catPoseRef.current === 'climbing';
    const targetTileX = (isClimbing ? TEA_CABIN_2F_CAT_TREE.cx : TEA_CABIN_2F_CAT.cx) / TILE_SIZE;
    const targetTileY =
      (isClimbing ? TEA_CABIN_2F_CAT_TREE.baseY - 12 : TEA_CABIN_2F_CAT.baseY) / TILE_SIZE;
    const player = playerRef.current;
    player.dir = directionToward(player.x, player.y, targetTileX, targetTileY);
    if (catInteractCountRef.current >= CAT_INTERACT_LIMIT) {
      catInteractCountRef.current = 0;
      catCooldownUntilRef.current = now + CAT_COOLDOWN_MS;
      catPoseRef.current = 'loafing';
      catPoseElapsedRef.current = 0;
      catPoseDurationRef.current = 6.0;
      catPoseTimerRef.current = 6.0;
      soundEngine.playClick();
      setDialogue({
        speaker: '旁白',
        text: '小猫舒服地缩成一团，不再理会你的挑逗，似乎有些困意。让它休息吧。',
        playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
        isNarration: true,
      });
      return;
    }
    catInteractCountRef.current += 1;
    const nowSec = now / 1000;
    cabinRef.current.catHappyUntil = nowSec + 2.8;
    catLastSoundTimeRef.current = nowSec;
    soundEngine.playCatPetPurr();

    if (catPoseRef.current === 'loafing') {
      catPoseRef.current = 'stretching';
      catPoseElapsedRef.current = 0;
      catPoseDurationRef.current = 2.6;
      catPoseTimerRef.current = 2.6;
    } else if (isClimbing) {
      catTreeBatTimerRef.current = 1.6;
    }

    const heartX = isClimbing ? TEA_CABIN_2F_CAT_TREE.cx - 4 : TEA_CABIN_2F_CAT.cx;
    const heartY = isClimbing ? TEA_CABIN_2F_CAT_TREE.baseY - 38 : TEA_CABIN_2F_CAT.baseY - 17;
    for (let i = 0; i < 3; i++) {
      spawnParticle(
        heartX + (Math.random() - 0.5) * 10,
        heartY - Math.random() * 4,
        'heart',
        (Math.random() - 0.5) * 8,
        -12 - Math.random() * 6,
        0.95 + Math.random() * 0.25,
        '#F46A84'
      );
    }

    const lines = isClimbing
      ? ['站在猫爬架顶层的小猫顺着你的指尖蹭了蹭，爪子还轻轻拨弄着晃悠的小毛球。']
      : [
          '橘白小猫眯起眼睛蹭了蹭你的指尖，喉咙里滚出轻柔暖融的呼噜声。',
          '小猫慵懒地舒展前爪伸了个长长的懒腰，脖颈上的小金铃跟着清脆轻响。',
          '它把毛茸茸的尾巴轻轻搭在你的脚边，乖巧地陪在软垫书架旁晒暖。',
        ];
    const line = lines[catPetCountRef.current % lines.length];
    catPetCountRef.current += 1;
    recordAchievementProgress((prev) => ({
      ...prev,
      catPets: prev.catPets + 1,
    }));
    setDialogue({
      speaker: '旁白',
      text: line,
      playerPortrait: resolvePlayerPortrait(playerRef.current.outfitId),
      isNarration: true,
    });
  }, [recordAchievementProgress, spawnParticle]);

  const triggerInteraction = useCallback(() => {
    if (
      isTransitioningRef.current ||
      fishingQteOpenRef.current ||
      fishingDexOpenRef.current ||
      milkBoxOpenRef.current ||
      jiaozhuTradeOpenRef.current ||
      choppingTreeIdRef.current !== null ||
      bakeryGameOpenRef.current ||
      suanniaoMenuOpenRef.current
    )
      return;
    if (shelfStorageOpenRef.current) {
      closeTeaCabinShelf();
      return;
    }
    if (dialogueRef.current) {
      advanceDialogue();
      return;
    }
    if (isSickInBedRef.current) {
      advanceSickBedRestStory();
      return;
    }
    if (isSleepingInBedRef.current) return;
    const player = playerRef.current;
    const sn = suanniaoRef.current;
    const snVisibleInScene =
      sn.adopted &&
      sceneRef.current !== 'valley' &&
      (sn.following || sceneRef.current === 'tea_cabin_2f');
    if (snVisibleInScene && Math.hypot(player.x - sn.x, player.y - sn.y) <= 1.35) {
      interactSuanniao();
      return;
    }
    if (sceneRef.current === 'cabin') {
      const npc = npcRef.current;
      const distNpc = Math.hypot(player.x - npc.x, player.y - npc.y);
      if (distNpc <= NPC_INTERACT_RADIUS) {
        talkToNpc();
        return;
      }
      if (
        doorUnlockedRef.current &&
        Math.hypot(player.x - CABIN_DOOR.interactX, player.y - CABIN_DOOR.interactY) <=
          CABIN_DOOR.interactRadius
      ) {
        enterScene('courtyard');
      }
    } else if (sceneRef.current === 'courtyard') {
      const spotId = findNearestCourtyardSpot(player.x, player.y);
      if (spotId) {
        interactCourtyard(spotId);
      }
    } else if (sceneRef.current === 'street') {
      const spotId = findNearestStreetSpot(player.x, player.y);
      if (spotId) {
        interactStreet(spotId);
      }
    } else if (sceneRef.current === 'street_east') {
      const spotId = findNearestStreetEastSpot(player.x, player.y);
      if (spotId) {
        interactStreetEast(spotId);
      }
    } else if (sceneRef.current === 'dock') {
      const spotId = findNearestDockSpot(player.x, player.y);
      if (spotId) {
        interactDock(spotId);
      }
    } else if (sceneRef.current === 'deep_forest') {
      const spotId = findNearestDeepForestSpot(player.x, player.y);
      if (spotId) {
        interactDeepForest(spotId);
      }
    } else if (sceneRef.current === 'lake_island') {
      const spotId = findNearestLakeIslandSpot(player.x, player.y);
      if (spotId) {
        interactLakeIsland(spotId);
      }
    } else if (sceneRef.current === 'flower_greenhouse') {
      const spotId = findNearestFlowerGreenhouseSpot(player.x, player.y);
      if (spotId) {
        interactFlowerGreenhouse(spotId);
      }
    } else if (sceneRef.current === 'town_bookstore') {
      const spotId = findNearestTownBookstoreSpot(player.x, player.y);
      if (spotId) {
        interactTownBookstore(spotId);
      }
    } else if (sceneRef.current === 'bakery_workshop') {
      const spotId = findNearestBakeryWorkshopSpot(player.x, player.y);
      if (spotId) {
        interactBakeryWorkshop(spotId);
      }
    } else if (sceneRef.current === 'lighthouse_island') {
      const spotId = findNearestLighthouseIslandSpot(player.x, player.y);
      if (spotId) {
        interactLighthouseIsland(spotId);
      }
    } else if (sceneRef.current === 'ancient_tea_ruins') {
      const spotId = findNearestAncientTeaRuinsSpot(player.x, player.y);
      if (spotId) {
        interactAncientTeaRuins(spotId);
      }
    } else if (sceneRef.current === 'mountain_hotspring') {
      const spotId = findNearestMountainHotspringSpot(player.x, player.y);
      if (spotId) {
        interactMountainHotspring(spotId);
      }
    } else if (sceneRef.current === 'tea_yard') {
      const spotId = findNearestTeaYardSpot(player.x, player.y);
      if (spotId) {
        interactTeaYard(spotId);
      }
    } else if (sceneRef.current === 'sea_market') {
      const spotId = findNearestSeaMarketSpot(player.x, player.y);
      if (spotId) {
        interactSeaMarket(spotId);
      }
    } else if (sceneRef.current === 'pasture') {
      const naiba = pastureNaibaRef.current;
      const distNaiba = Math.hypot(player.x - naiba.x, player.y - naiba.y);
      const spotId = findNearestPastureSpot(player.x, player.y);
      const spotObj = spotId ? PASTURE_INTERACTABLES.find((s) => s.id === spotId) : null;
      const distSpot = spotObj ? Math.hypot(player.x - spotObj.x, player.y - spotObj.y) : Infinity;

      if (distNaiba <= PASTURE_NAIBA_SPAWN.interactRadius && distNaiba <= distSpot) {
        interactPastureNaiba();
      } else if (spotId) {
        interactPasture(spotId);
      }
    } else if (sceneRef.current === 'mountain_trail') {
      const spotId = findNearestMountainTrailSpot(player.x, player.y);
      if (spotId) {
        interactMountainTrail(spotId);
      }
    } else if (sceneRef.current === 'mountain_valley') {
      const spotId = findNearestMountainValleySpot(player.x, player.y);
      if (spotId) {
        interactMountainValley(spotId);
      }
    } else if (sceneRef.current === 'wang_cabin') {
      const wang = wangCabinNpcRef.current;
      const distWang = Math.hypot(player.x - wang.x, player.y - wang.y);
      const spotId = findNearestWangCabinSpot(player.x, player.y);
      const spotObj = spotId ? WANG_CABIN_INTERACTABLES.find((s) => s.id === spotId) : null;
      const distSpot = spotObj ? Math.hypot(player.x - spotObj.x, player.y - spotObj.y) : Infinity;

      if (distWang <= WANG_CABIN_NPC_SPAWN.interactRadius && distWang <= distSpot) {
        interactWangCoach();
      } else if (spotId) {
        interactWangCabin(spotId);
      }
    } else if (sceneRef.current === 'tea_cabin') {
      if (
        cheganPhaseRef.current === 'waiting' &&
        Math.hypot(player.x - cheganNpcRef.current.x, player.y - cheganNpcRef.current.y) <=
          TEA_CABIN_CHEGAN_SPAWN.interactRadius
      ) {
        startCheganDialogue();
        return;
      }
      if (
        cheganPhaseRef.current === 'settled' &&
        Math.hypot(player.x - cheganNpcRef.current.x, player.y - cheganNpcRef.current.y) <=
          TEA_CABIN_CHEGAN_SETTLED.interactRadius
      ) {
        interactSettledChegan();
        return;
      }
      if (
        teaCabinDoorUnlockedRef.current &&
        cheganPhaseRef.current !== 'entering' &&
        cheganPhaseRef.current !== 'talking' &&
        Math.hypot(player.x - CABIN_DOOR.interactX, player.y - CABIN_DOOR.interactY) <=
          CABIN_DOOR.interactRadius
      ) {
        enterScene('street');
        return;
      }
      if (
        teaCabinDoorUnlockedRef.current &&
        cheganPhaseRef.current !== 'entering' &&
        cheganPhaseRef.current !== 'talking' &&
        Math.hypot(
          player.x - TEA_CABIN_BACK_DOOR.interactX,
          player.y - TEA_CABIN_BACK_DOOR.interactY
        ) <= TEA_CABIN_BACK_DOOR.interactRadius
      ) {
        enterScene('tea_yard');
        return;
      }
      if (
        Math.hypot(player.x - TEA_CABIN_STAIRS.interactX, player.y - TEA_CABIN_STAIRS.interactY) <=
        TEA_CABIN_STAIRS.interactRadius
      ) {
        enterScene('tea_cabin_2f');
        return;
      }
      if (
        Math.hypot(
          player.x - TEA_CABIN_FIREPLACE.interactX,
          player.y - TEA_CABIN_FIREPLACE.interactY
        ) <= TEA_CABIN_FIREPLACE.interactRadius
      ) {
        toggleTeaCabinFireplace();
        return;
      }
      if (
        Math.hypot(player.x - TEA_CABIN_SHELF.interactX, player.y - TEA_CABIN_SHELF.interactY) <=
        TEA_CABIN_SHELF.interactRadius
      ) {
        openTeaCabinShelf();
        return;
      }
      if (
        Math.hypot(player.x - TEA_CABIN_CLOCK.interactX, player.y - TEA_CABIN_CLOCK.interactY) <=
        TEA_CABIN_CLOCK.interactRadius
      ) {
        inspectTeaCabinClock();
        return;
      }
      if (
        Math.hypot(
          player.x - TEA_CABIN_GRAMOPHONE.interactX,
          player.y - TEA_CABIN_GRAMOPHONE.interactY
        ) <= TEA_CABIN_GRAMOPHONE.interactRadius
      ) {
        toggleTeaCabinGramophone();
        return;
      }
      if (
        Math.hypot(player.x - TEA_CABIN_WINDOW.interactX, player.y - TEA_CABIN_WINDOW.interactY) <=
        TEA_CABIN_WINDOW.interactRadius
      ) {
        toggleTeaCabinWindow();
        return;
      }
      if (
        Math.hypot(player.x - TEA_CABIN_SCREEN.interactX, player.y - TEA_CABIN_SCREEN.interactY) <=
        TEA_CABIN_SCREEN.interactRadius
      ) {
        inspectTeaCabinScreen();
        return;
      }
      const plantMatch = findNearestTeaCabinPlant(player.x, player.y);
      const teaOnCooldown = performance.now() < teaCooldownUntilRef.current;
      const tableDist = Math.hypot(
        player.x - TEA_CABIN_TEA_SET.table.interactX,
        player.y - TEA_CABIN_TEA_SET.table.interactY
      );
      const tableInRange = !teaOnCooldown && tableDist <= TEA_CABIN_TEA_SET.table.interactRadius;
      if (plantMatch && (!tableInRange || plantMatch.dist <= tableDist)) {
        inspectTeaCabinPlant(plantMatch.id);
        return;
      }
      if (tableInRange) {
        inspectTeaCabinTable();
        return;
      }
      if (
        Math.hypot(
          player.x - TEA_CABIN_TEA_SET.chairTop.interactX,
          player.y - TEA_CABIN_TEA_SET.chairTop.interactY
        ) <= TEA_CABIN_TEA_SET.chairTop.interactRadius
      ) {
        inspectTeaCabinMasterChair();
      }
    } else if (sceneRef.current === 'tea_cabin_2f') {
      if (
        Math.hypot(player.x - TEA_CABIN_STAIRS.interactX, player.y - TEA_CABIN_STAIRS.interactY) <=
        TEA_CABIN_STAIRS.interactRadius
      ) {
        enterScene('tea_cabin');
        return;
      }
      const candidates: Array<{ dist: number; run: () => void }> = [];
      const nookDist = Math.hypot(
        player.x - TEA_CABIN_2F_READING_NOOK.interactX,
        player.y - TEA_CABIN_2F_READING_NOOK.interactY
      );
      if (nookDist <= TEA_CABIN_2F_READING_NOOK.interactRadius) {
        candidates.push({ dist: nookDist, run: inspectTeaCabin2FReadingNook });
      }
      const notebookDist = Math.hypot(
        player.x - TEA_CABIN_2F_NOTEBOOK.interactX,
        player.y - TEA_CABIN_2F_NOTEBOOK.interactY
      );
      if (notebookDist <= TEA_CABIN_2F_NOTEBOOK.interactRadius) {
        candidates.push({ dist: notebookDist, run: inspectTeaCabin2FNotebook });
      }
      const curtainDist = Math.hypot(
        player.x - TEA_CABIN_2F_CURTAIN.interactX,
        player.y - TEA_CABIN_2F_CURTAIN.interactY
      );
      if (curtainDist <= TEA_CABIN_2F_CURTAIN.interactRadius) {
        candidates.push({ dist: curtainDist, run: toggleTeaCabin2FCurtain });
      }
      const windowCurtainDist = Math.hypot(
        player.x - TEA_CABIN_2F_WINDOW_CURTAIN.interactX,
        player.y - TEA_CABIN_2F_WINDOW_CURTAIN.interactY
      );
      if (windowCurtainDist <= TEA_CABIN_2F_WINDOW_CURTAIN.interactRadius) {
        candidates.push({ dist: windowCurtainDist, run: toggleTeaCabin2FWindowCurtain });
      }
      const wardrobeDist = Math.hypot(
        player.x - TEA_CABIN_2F_WARDROBE.interactX,
        player.y - TEA_CABIN_2F_WARDROBE.interactY
      );
      if (wardrobeDist <= TEA_CABIN_2F_WARDROBE.interactRadius) {
        candidates.push({ dist: wardrobeDist, run: interactTeaCabin2FWardrobe });
      }
      const rackDist = Math.hypot(
        player.x - TEA_CABIN_2F_CLOTHES_RACK.interactX,
        player.y - TEA_CABIN_2F_CLOTHES_RACK.interactY
      );
      if (rackDist <= TEA_CABIN_2F_CLOTHES_RACK.interactRadius) {
        candidates.push({ dist: rackDist, run: interactTeaCabin2FClothesRack });
      }
      const mirrorDist = Math.hypot(
        player.x - TEA_CABIN_2F_MIRROR.interactX,
        player.y - TEA_CABIN_2F_MIRROR.interactY
      );
      if (mirrorDist <= TEA_CABIN_2F_MIRROR.interactRadius) {
        candidates.push({ dist: mirrorDist, run: interactTeaCabin2FMirror });
      }
      const floorLampDist = Math.hypot(
        player.x - TEA_CABIN_2F_FLOOR_LAMP.interactX,
        player.y - TEA_CABIN_2F_FLOOR_LAMP.interactY
      );
      if (floorLampDist <= TEA_CABIN_2F_FLOOR_LAMP.interactRadius) {
        candidates.push({ dist: floorLampDist, run: toggleTeaCabin2FFloorLamp });
      }
      const nightstandDist = Math.hypot(
        player.x - TEA_CABIN_2F_NIGHTSTAND.interactX,
        player.y - TEA_CABIN_2F_NIGHTSTAND.interactY
      );
      if (nightstandDist <= TEA_CABIN_2F_NIGHTSTAND.interactRadius) {
        candidates.push({ dist: nightstandDist, run: inspectTeaCabin2FNightstand });
      }
      const bedDist = Math.hypot(
        player.x - TEA_CABIN_2F_BED.interactX,
        player.y - TEA_CABIN_2F_BED.interactY
      );
      if (bedDist <= TEA_CABIN_2F_BED.interactRadius) {
        candidates.push({ dist: bedDist, run: interactTeaCabin2FBed });
      }
      const catClimbingActive =
        catPoseRef.current === 'climbing' &&
        catPoseElapsedRef.current > 0.08 * catPoseDurationRef.current &&
        catPoseElapsedRef.current < 0.92 * catPoseDurationRef.current;
      const catInteractX = catClimbingActive
        ? TEA_CABIN_2F_CAT.climbInteractX
        : TEA_CABIN_2F_CAT.interactX;
      const catInteractY = catClimbingActive
        ? TEA_CABIN_2F_CAT.climbInteractY
        : TEA_CABIN_2F_CAT.interactY;
      const catDist = Math.hypot(player.x - catInteractX, player.y - catInteractY);
      if (
        catDist <= TEA_CABIN_2F_CAT.interactRadius &&
        performance.now() >= catCooldownUntilRef.current
      ) {
        candidates.push({ dist: catDist, run: interactTeaCabin2FCat });
      }
      const catTreeDist = Math.hypot(
        player.x - TEA_CABIN_2F_CAT_TREE.interactX,
        player.y - TEA_CABIN_2F_CAT_TREE.interactY
      );
      if (catTreeDist <= TEA_CABIN_2F_CAT_TREE.interactRadius) {
        candidates.push({ dist: catTreeDist + 0.12, run: inspectTeaCabin2FCatTree });
      }
      if (candidates.length > 0) {
        candidates.sort((a, b) => a.dist - b.dist);
        candidates[0].run();
      }
    }
  }, [
    advanceDialogue,
    advanceSickBedRestStory,
    closeTeaCabinShelf,
    enterScene,
    inspectTeaCabin2FCatTree,
    inspectTeaCabin2FNightstand,
    inspectTeaCabin2FNotebook,
    inspectTeaCabin2FReadingNook,
    inspectTeaCabinClock,
    inspectTeaCabinMasterChair,
    inspectTeaCabinPlant,
    inspectTeaCabinScreen,
    inspectTeaCabinTable,
    interactCourtyard,
    interactDeepForest,
    interactDock,
    interactLakeIsland,
    interactMountainTrail,
    interactMountainValley,
    interactPasture,
    interactPastureNaiba,
    interactSettledChegan,
    interactStreet,
    interactStreetEast,
    interactSuanniao,
    interactTeaCabin2FBed,
    interactTeaCabin2FCat,
    interactTeaCabin2FClothesRack,
    interactTeaCabin2FMirror,
    interactTeaCabin2FWardrobe,
    interactWangCabin,
    interactWangCoach,
    openTeaCabinShelf,
    startCheganDialogue,
    talkToNpc,
    toggleTeaCabin2FCurtain,
    toggleTeaCabin2FFloorLamp,
    toggleTeaCabin2FWindowCurtain,
    toggleTeaCabinFireplace,
    toggleTeaCabinWindow,
  ]);

  const toggleHat = useCallback(() => {
    playerRef.current.hatOn = !playerRef.current.hatOn;
    soundEngine.playClick();
  }, []);

  const selectTimeOfDay = useCallback((nextTime: TimeOfDay) => {
    const progressStarts: Record<TimeOfDay, number> = {
      morning: 0.1,
      afternoon: 0.35,
      sunset: 0.62,
      night: 0.88,
    };
    cabinRef.current.timeOfDay = nextTime;
    cabinRef.current.dayProgress = progressStarts[nextTime];
    midnightChimedRef.current = false;
    setTimeOfDayState(nextTime);
    if (sceneRef.current === 'tea_cabin') {
      teaBgmTimeRef.current = nextTime;
      soundEngine.updateTeaCabinMusic(nextTime, cabinRef.current.weather, cabinRef.current.windowOpen);
    }
    soundEngine.playClick();
  }, []);

  const selectSeason = useCallback((nextSeason: SeasonType) => {
    cabinRef.current.season = nextSeason;
    setSeasonState(nextSeason);
    soundEngine.playClick();
  }, []);

  const cycleTimeOfDay = useCallback(() => {
    const idx = TIME_ORDER.indexOf(cabinRef.current.timeOfDay);
    const nextTime = TIME_ORDER[(idx + 1) % TIME_ORDER.length];
    selectTimeOfDay(nextTime);
  }, [selectTimeOfDay]);

  const cycleWeather = useCallback(() => {
    const idx = WEATHER_ORDER.indexOf(cabinRef.current.weather);
    cabinRef.current.weather = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    weatherTimerRef.current = nextWeatherDurationSec();
    soundEngine.playClick();
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      if (
        showIntroRef.current ||
        fishingQteOpenRef.current ||
        fishingDexOpenRef.current ||
        milkBoxOpenRef.current ||
        jiaozhuTradeOpenRef.current ||
        choppingTreeIdRef.current !== null ||
        bakeryGameOpenRef.current ||
        suanniaoMenuOpenRef.current
      ) {
        return;
      }
      if (key === 'e' || key === ' ' || key === 'enter') {
        if (!e.repeat) {
          triggerInteraction();
        }
        return;
      }
      if (key === 'escape') {
        if (shelfStorageOpenRef.current) {
          closeTeaCabinShelf();
          return;
        }
        closeDialogue();
        return;
      }
      if (isSickInBedRef.current) {
        if (
          !e.repeat &&
          !dialogueRef.current &&
          ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)
        ) {
          showCannotLeaveBedNotice();
        }
        return;
      }
      if (
        shelfStorageOpenRef.current ||
        isSleepingInBedRef.current ||
        isTransitioningRef.current
      ) {
        return;
      }
      if (key === 'h' && !e.repeat) {
        toggleHat();
        return;
      }
      if (key === 't' && !e.repeat) {
        cycleTimeOfDay();
        return;
      }
      if (key === 'r' && !e.repeat) {
        cycleWeather();
        return;
      }
      keysRef.current.add(key);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      soundEngine.stopMusic();
      soundEngine.stopTeaCabinMusic(0.15);
      soundEngine.setRainAmbience(false);
    };
  }, [
    closeDialogue,
    closeTeaCabinShelf,
    cycleTimeOfDay,
    cycleWeather,
    showCannotLeaveBedNotice,
    toggleHat,
    triggerInteraction,
  ]);

  // Main 60fps Game & Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const player = playerRef.current;
      const npc = npcRef.current;
      const cabin = cabinRef.current;
      const keys = keysRef.current;

      const cutsceneLocked =
        (sceneRef.current === 'tea_cabin' &&
          (cheganPhaseRef.current === 'entering' || cheganPhaseRef.current === 'talking')) ||
        (sceneRef.current === 'pasture' &&
          (pasturePhaseRef.current === 'entering' || pasturePhaseRef.current === 'talking'));

      let moveX = 0;
      let moveY = 0;
      if (
        !isTransitioningRef.current &&
        !isSleepingInBedRef.current &&
        !shelfStorageOpenRef.current &&
        !fishingQteOpenRef.current &&
        !fishingDexOpenRef.current &&
        !milkBoxOpenRef.current &&
        !jiaozhuTradeOpenRef.current &&
        choppingTreeIdRef.current === null &&
        !bakeryGameOpenRef.current &&
        !suanniaoMenuOpenRef.current &&
        !cutsceneLocked &&
        sceneRef.current !== 'valley'
      ) {
        if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
        if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
        if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;
      }

      if (moveX !== 0 || moveY !== 0) {
        player.targetX = null;
        player.targetY = null;
        pendingTalkRef.current = false;
        pendingCheganTalkRef.current = false;
        pendingPastureNaibaTalkRef.current = false;
        pendingExitDoorRef.current = false;
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingGramophoneRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingTeaTableRef.current = false;
        pendingReadingNookRef.current = false;
        pendingNotebookRef.current = false;
        pendingClothesRackRef.current = false;
        pendingWardrobeRef.current = false;
        pendingMirrorRef.current = false;
        pendingCurtainRef.current = false;
        pendingWindowCurtainRef.current = false;
        pendingFloorLampRef.current = false;
        pendingNightstandRef.current = false;
        pendingBedRef.current = false;
        pendingCatRef.current = false;
        pendingCatTreeRef.current = false;
        pendingPlantRef.current = null;
        pendingCourtyardSpotRef.current = null;
        pendingStreetSpotRef.current = null;
        pendingStreetEastSpotRef.current = null;
        pendingDockSpotRef.current = null;
        pendingDeepForestSpotRef.current = null;
        pendingLakeIslandSpotRef.current = null;
        pendingSuanniaoInteractRef.current = false;
        pendingPastureSpotRef.current = null;
        pendingMountainTrailSpotRef.current = null;
        pendingMountainValleySpotRef.current = null;
        pendingWangCabinSpotRef.current = null;
        pendingWangTalkRef.current = false;
        pendingTeaCabinDoorRef.current = false;
        pendingTeaCabinBackDoorRef.current = false;
        if (dialogueRef.current) {
          closeDialogue();
        }
      } else if (
        !isTransitioningRef.current &&
        !shelfStorageOpenRef.current &&
        !fishingQteOpenRef.current &&
        !fishingDexOpenRef.current &&
        !milkBoxOpenRef.current &&
        !jiaozhuTradeOpenRef.current &&
        choppingTreeIdRef.current === null &&
        !bakeryGameOpenRef.current &&
        !suanniaoMenuOpenRef.current &&
        player.targetX !== null &&
        player.targetY !== null
      ) {
        const dx = player.targetX - player.x;
        const dy = player.targetY - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.14) {
          player.targetX = null;
          player.targetY = null;
          if (pendingTalkRef.current) {
            pendingTalkRef.current = false;
            talkToNpc();
          } else if (
            sceneRef.current === 'tea_cabin' &&
            cheganPhaseRef.current === 'entering'
          ) {
            startCheganDialogue();
          } else if (
            sceneRef.current === 'pasture' &&
            pasturePhaseRef.current === 'entering'
          ) {
            startPastureArrivalDialogue();
          } else if (pendingCheganTalkRef.current) {
            pendingCheganTalkRef.current = false;
            if (cheganPhaseRef.current === 'settled') {
              interactSettledChegan();
            } else {
              startCheganDialogue();
            }
          } else if (pendingPastureNaibaTalkRef.current) {
            pendingPastureNaibaTalkRef.current = false;
            interactPastureNaiba();
          } else if (pendingExitDoorRef.current) {
            pendingExitDoorRef.current = false;
            enterScene('courtyard');
          } else if (pendingWindowRef.current) {
            pendingWindowRef.current = false;
            toggleTeaCabinWindow();
          } else if (pendingStairsRef.current) {
            pendingStairsRef.current = false;
            enterScene(sceneRef.current === 'tea_cabin' ? 'tea_cabin_2f' : 'tea_cabin');
          } else if (pendingClockRef.current) {
            pendingClockRef.current = false;
            inspectTeaCabinClock();
          } else if (pendingGramophoneRef.current) {
            pendingGramophoneRef.current = false;
            toggleTeaCabinGramophone();
          } else if (pendingFireplaceRef.current) {
            pendingFireplaceRef.current = false;
            toggleTeaCabinFireplace();
          } else if (pendingShelfRef.current) {
            pendingShelfRef.current = false;
            openTeaCabinShelf();
          } else if (pendingTeaTableRef.current) {
            pendingTeaTableRef.current = false;
            inspectTeaCabinTable();
          } else if (pendingReadingNookRef.current) {
            pendingReadingNookRef.current = false;
            inspectTeaCabin2FReadingNook();
          } else if (pendingNotebookRef.current) {
            pendingNotebookRef.current = false;
            inspectTeaCabin2FNotebook();
          } else if (pendingClothesRackRef.current) {
            pendingClothesRackRef.current = false;
            interactTeaCabin2FClothesRack();
          } else if (pendingWardrobeRef.current) {
            pendingWardrobeRef.current = false;
            interactTeaCabin2FWardrobe();
          } else if (pendingMirrorRef.current) {
            pendingMirrorRef.current = false;
            interactTeaCabin2FMirror();
          } else if (pendingCurtainRef.current) {
            pendingCurtainRef.current = false;
            toggleTeaCabin2FCurtain();
          } else if (pendingWindowCurtainRef.current) {
            pendingWindowCurtainRef.current = false;
            toggleTeaCabin2FWindowCurtain();
          } else if (pendingFloorLampRef.current) {
            pendingFloorLampRef.current = false;
            toggleTeaCabin2FFloorLamp();
          } else if (pendingNightstandRef.current) {
            pendingNightstandRef.current = false;
            inspectTeaCabin2FNightstand();
          } else if (pendingBedRef.current) {
            pendingBedRef.current = false;
            interactTeaCabin2FBed();
          } else if (pendingCatRef.current) {
            pendingCatRef.current = false;
            interactTeaCabin2FCat();
          } else if (pendingCatTreeRef.current) {
            pendingCatTreeRef.current = false;
            inspectTeaCabin2FCatTree();
          } else if (pendingPlantRef.current) {
            const plantId = pendingPlantRef.current;
            pendingPlantRef.current = null;
            inspectTeaCabinPlant(plantId);
          } else if (pendingCourtyardSpotRef.current) {
            const spotId = pendingCourtyardSpotRef.current;
            pendingCourtyardSpotRef.current = null;
            interactCourtyard(spotId);
          } else if (pendingTeaCabinDoorRef.current) {
            pendingTeaCabinDoorRef.current = false;
            enterScene('street');
          } else if (pendingTeaCabinBackDoorRef.current) {
            pendingTeaCabinBackDoorRef.current = false;
            enterScene('tea_yard');
          } else if (pendingStreetSpotRef.current) {
            const spotId = pendingStreetSpotRef.current;
            pendingStreetSpotRef.current = null;
            interactStreet(spotId);
          } else if (pendingSuanniaoInteractRef.current) {
            pendingSuanniaoInteractRef.current = false;
            interactSuanniao();
          } else if (pendingStreetEastSpotRef.current) {
            const spotId = pendingStreetEastSpotRef.current;
            pendingStreetEastSpotRef.current = null;
            interactStreetEast(spotId);
          } else if (pendingDockSpotRef.current) {
            const spotId = pendingDockSpotRef.current;
            pendingDockSpotRef.current = null;
            interactDock(spotId);
          } else if (pendingDeepForestSpotRef.current) {
            const spotId = pendingDeepForestSpotRef.current;
            pendingDeepForestSpotRef.current = null;
            interactDeepForest(spotId);
          } else if (pendingLakeIslandSpotRef.current) {
            const spotId = pendingLakeIslandSpotRef.current;
            pendingLakeIslandSpotRef.current = null;
            interactLakeIsland(spotId);
          } else if (pendingPastureSpotRef.current) {
            const spotId = pendingPastureSpotRef.current;
            pendingPastureSpotRef.current = null;
            interactPasture(spotId);
          } else if (pendingMountainTrailSpotRef.current) {
            const spotId = pendingMountainTrailSpotRef.current;
            pendingMountainTrailSpotRef.current = null;
            interactMountainTrail(spotId);
          } else if (pendingMountainValleySpotRef.current) {
            const spotId = pendingMountainValleySpotRef.current;
            pendingMountainValleySpotRef.current = null;
            interactMountainValley(spotId);
          } else if (pendingWangTalkRef.current) {
            pendingWangTalkRef.current = false;
            interactWangCoach();
          } else if (pendingWangCabinSpotRef.current) {
            const spotId = pendingWangCabinSpotRef.current;
            pendingWangCabinSpotRef.current = null;
            interactWangCabin(spotId);
          }
        } else {
          moveX = dx / dist;
          moveY = dy / dist;
        }
      }

      const mag = Math.hypot(moveX, moveY);
      if (mag > 0.01) {
        const nx = moveX / mag;
        const ny = moveY / mag;

        if (Math.abs(nx) > Math.abs(ny)) {
          player.dir = nx > 0 ? 'right' : 'left';
        } else {
          player.dir = ny > 0 ? 'down' : 'up';
        }

        const stepX = nx * PLAYER_SPEED * dt;
        const stepY = ny * PLAYER_SPEED * dt;
        const activeScene = sceneRef.current;
        const catOnFloor =
          catPoseRef.current !== 'climbing' ||
          catPoseElapsedRef.current < 0.08 * catPoseDurationRef.current ||
          catPoseElapsedRef.current > 0.92 * catPoseDurationRef.current;
        const blockingExtraNpcs: NpcState[] =
          activeScene === 'tea_cabin' &&
          (cheganPhaseRef.current === 'waiting' ||
            cheganPhaseRef.current === 'talking' ||
            cheganPhaseRef.current === 'settled')
            ? [cheganNpcRef.current]
            : activeScene === 'pasture'
            ? [
                pastureNaibaRef.current,
                ...(pasturePhaseRef.current === 'entering' ||
                pasturePhaseRef.current === 'talking'
                  ? [pastureCheganRef.current]
                  : []),
              ]
            : activeScene === 'wang_cabin'
            ? [wangCabinNpcRef.current]
            : [];

        const deepForestCowPresent = getQuestHighlightState(missingCowQuestPhaseRef.current);
        let moved = false;
        if (
          !collidesAt(
            player.x + stepX,
            player.y,
            npc,
            activeScene,
            cabin.dressingCurtainClosed,
            catOnFloor,
            blockingExtraNpcs,
            deepForestCowPresent
          )
        ) {
          player.x += stepX;
          moved = true;
        }
        if (
          !collidesAt(
            player.x,
            player.y + stepY,
            npc,
            activeScene,
            cabin.dressingCurtainClosed,
            catOnFloor,
            blockingExtraNpcs,
            deepForestCowPresent
          )
        ) {
          player.y += stepY;
          moved = true;
        }

        if (moved) {
          if (!player.isMoving) {
            player.walkFrame = 3;
          }
          player.isMoving = true;
          player.walkFrame += dt * 22;
          stepSoundTimer.current += dt;
          if (stepSoundTimer.current >= 0.27) {
            stepSoundTimer.current = 0;
            soundEngine.playFootstep();
            if (activeScene !== 'valley') {
              spawnParticle(
                player.x * TILE_SIZE + (Math.random() - 0.5) * 4,
                player.y * TILE_SIZE,
                'dust',
                -nx * 6,
                -4,
                0.38
              );
            }
          }
        } else {
          player.isMoving = false;
          player.walkFrame = 0;
          if (
            activeScene === 'cabin' &&
            pendingTalkRef.current &&
            Math.hypot(player.x - npc.x, player.y - npc.y) <= NPC_INTERACT_RADIUS
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingTalkRef.current = false;
            talkToNpc();
          } else if (
            activeScene === 'cabin' &&
            pendingExitDoorRef.current &&
            Math.hypot(player.x - CABIN_DOOR.interactX, player.y - CABIN_DOOR.interactY) <=
              CABIN_DOOR.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingExitDoorRef.current = false;
            enterScene('courtyard');
          } else if (
            activeScene === 'tea_cabin' &&
            pendingWindowRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_WINDOW.interactX,
              player.y - TEA_CABIN_WINDOW.interactY
            ) <= TEA_CABIN_WINDOW.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingWindowRef.current = false;
            toggleTeaCabinWindow();
          } else if (
            (activeScene === 'tea_cabin' || activeScene === 'tea_cabin_2f') &&
            pendingStairsRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_STAIRS.interactX,
              player.y - TEA_CABIN_STAIRS.interactY
            ) <= TEA_CABIN_STAIRS.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingStairsRef.current = false;
            enterScene(activeScene === 'tea_cabin' ? 'tea_cabin_2f' : 'tea_cabin');
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingReadingNookRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_READING_NOOK.interactX,
              player.y - TEA_CABIN_2F_READING_NOOK.interactY
            ) <= TEA_CABIN_2F_READING_NOOK.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingReadingNookRef.current = false;
            inspectTeaCabin2FReadingNook();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingNotebookRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_NOTEBOOK.interactX,
              player.y - TEA_CABIN_2F_NOTEBOOK.interactY
            ) <= TEA_CABIN_2F_NOTEBOOK.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingNotebookRef.current = false;
            inspectTeaCabin2FNotebook();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingClothesRackRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_CLOTHES_RACK.interactX,
              player.y - TEA_CABIN_2F_CLOTHES_RACK.interactY
            ) <= TEA_CABIN_2F_CLOTHES_RACK.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingClothesRackRef.current = false;
            interactTeaCabin2FClothesRack();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingWardrobeRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_WARDROBE.interactX,
              player.y - TEA_CABIN_2F_WARDROBE.interactY
            ) <= TEA_CABIN_2F_WARDROBE.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingWardrobeRef.current = false;
            interactTeaCabin2FWardrobe();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingMirrorRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_MIRROR.interactX,
              player.y - TEA_CABIN_2F_MIRROR.interactY
            ) <= TEA_CABIN_2F_MIRROR.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingMirrorRef.current = false;
            interactTeaCabin2FMirror();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingCurtainRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_CURTAIN.interactX,
              player.y - TEA_CABIN_2F_CURTAIN.interactY
            ) <= TEA_CABIN_2F_CURTAIN.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingCurtainRef.current = false;
            toggleTeaCabin2FCurtain();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingWindowCurtainRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_WINDOW_CURTAIN.interactX,
              player.y - TEA_CABIN_2F_WINDOW_CURTAIN.interactY
            ) <= TEA_CABIN_2F_WINDOW_CURTAIN.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingWindowCurtainRef.current = false;
            toggleTeaCabin2FWindowCurtain();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingFloorLampRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_FLOOR_LAMP.interactX,
              player.y - TEA_CABIN_2F_FLOOR_LAMP.interactY
            ) <= TEA_CABIN_2F_FLOOR_LAMP.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingFloorLampRef.current = false;
            toggleTeaCabin2FFloorLamp();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingNightstandRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_NIGHTSTAND.interactX,
              player.y - TEA_CABIN_2F_NIGHTSTAND.interactY
            ) <= TEA_CABIN_2F_NIGHTSTAND.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingNightstandRef.current = false;
            inspectTeaCabin2FNightstand();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingBedRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_BED.interactX,
              player.y - TEA_CABIN_2F_BED.interactY
            ) <= TEA_CABIN_2F_BED.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingBedRef.current = false;
            interactTeaCabin2FBed();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingCatRef.current &&
            Math.hypot(
              player.x -
                (catPoseRef.current === 'climbing'
                  ? TEA_CABIN_2F_CAT.climbInteractX
                  : TEA_CABIN_2F_CAT.interactX),
              player.y -
                (catPoseRef.current === 'climbing'
                  ? TEA_CABIN_2F_CAT.climbInteractY
                  : TEA_CABIN_2F_CAT.interactY)
            ) <= TEA_CABIN_2F_CAT.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingCatRef.current = false;
            interactTeaCabin2FCat();
          } else if (
            activeScene === 'tea_cabin_2f' &&
            pendingCatTreeRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_2F_CAT_TREE.interactX,
              player.y - TEA_CABIN_2F_CAT_TREE.interactY
            ) <= TEA_CABIN_2F_CAT_TREE.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingCatTreeRef.current = false;
            inspectTeaCabin2FCatTree();
          } else if (
            activeScene === 'tea_cabin' &&
            pendingClockRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_CLOCK.interactX,
              player.y - TEA_CABIN_CLOCK.interactY
            ) <= TEA_CABIN_CLOCK.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingClockRef.current = false;
            inspectTeaCabinClock();
          } else if (
            activeScene === 'tea_cabin' &&
            pendingGramophoneRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_GRAMOPHONE.interactX,
              player.y - TEA_CABIN_GRAMOPHONE.interactY
            ) <= TEA_CABIN_GRAMOPHONE.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingGramophoneRef.current = false;
            toggleTeaCabinGramophone();
          } else if (
            activeScene === 'tea_cabin' &&
            pendingFireplaceRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_FIREPLACE.interactX,
              player.y - TEA_CABIN_FIREPLACE.interactY
            ) <= TEA_CABIN_FIREPLACE.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingFireplaceRef.current = false;
            toggleTeaCabinFireplace();
          } else if (
            activeScene === 'tea_cabin' &&
            pendingShelfRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_SHELF.interactX,
              player.y - TEA_CABIN_SHELF.interactY
            ) <= TEA_CABIN_SHELF.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingShelfRef.current = false;
            openTeaCabinShelf();
          } else if (
            activeScene === 'tea_cabin' &&
            pendingTeaTableRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_TEA_SET.table.interactX,
              player.y - TEA_CABIN_TEA_SET.table.interactY
            ) <= TEA_CABIN_TEA_SET.table.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingTeaTableRef.current = false;
            inspectTeaCabinTable();
          } else if (activeScene === 'tea_cabin' && pendingPlantRef.current) {
            const plant = TEA_CABIN_PLANTS.find((p) => p.id === pendingPlantRef.current);
            if (
              plant &&
              Math.hypot(player.x - plant.interactX, player.y - plant.interactY) <=
                plant.interactRadius
            ) {
              const plantId = plant.id;
              player.targetX = null;
              player.targetY = null;
              pendingPlantRef.current = null;
              inspectTeaCabinPlant(plantId);
            }
          } else if (
            activeScene === 'tea_cabin' &&
            pendingCheganTalkRef.current &&
            ((cheganPhaseRef.current === 'waiting' &&
              Math.hypot(player.x - cheganNpcRef.current.x, player.y - cheganNpcRef.current.y) <=
                TEA_CABIN_CHEGAN_SPAWN.interactRadius) ||
              (cheganPhaseRef.current === 'settled' &&
                Math.hypot(player.x - cheganNpcRef.current.x, player.y - cheganNpcRef.current.y) <=
                  TEA_CABIN_CHEGAN_SETTLED.interactRadius))
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingCheganTalkRef.current = false;
            if (cheganPhaseRef.current === 'settled') {
              interactSettledChegan();
            } else {
              startCheganDialogue();
            }
          } else if (
            activeScene === 'tea_cabin' &&
            pendingTeaCabinDoorRef.current &&
            teaCabinDoorUnlockedRef.current &&
            Math.hypot(player.x - CABIN_DOOR.interactX, player.y - CABIN_DOOR.interactY) <=
              CABIN_DOOR.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingTeaCabinDoorRef.current = false;
            enterScene('street');
          } else if (
            activeScene === 'tea_cabin' &&
            pendingTeaCabinBackDoorRef.current &&
            teaCabinDoorUnlockedRef.current &&
            Math.hypot(
              player.x - TEA_CABIN_BACK_DOOR.interactX,
              player.y - TEA_CABIN_BACK_DOOR.interactY
            ) <= TEA_CABIN_BACK_DOOR.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingTeaCabinBackDoorRef.current = false;
            enterScene('tea_yard');
          } else if (activeScene === 'courtyard' && pendingCourtyardSpotRef.current) {
            const spot = COURTYARD_INTERACTABLES.find(
              (s) => s.id === pendingCourtyardSpotRef.current
            );
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingCourtyardSpotRef.current = null;
              interactCourtyard(spotId);
            }
          } else if (activeScene === 'street' && pendingStreetSpotRef.current) {
            const spot = STREET_INTERACTABLES.find((s) => s.id === pendingStreetSpotRef.current);
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingStreetSpotRef.current = null;
              interactStreet(spotId);
            }
          } else if (
            pendingSuanniaoInteractRef.current &&
            Math.hypot(player.x - suanniaoRef.current.x, player.y - suanniaoRef.current.y) <= 1.35
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingSuanniaoInteractRef.current = false;
            interactSuanniao();
          } else if (activeScene === 'street_east' && pendingStreetEastSpotRef.current) {
            const spot = STREET_EAST_INTERACTABLES.find(
              (s) => s.id === pendingStreetEastSpotRef.current
            );
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingStreetEastSpotRef.current = null;
              interactStreetEast(spotId);
            }
          } else if (activeScene === 'dock' && pendingDockSpotRef.current) {
            const spot = DOCK_INTERACTABLES.find((s) => s.id === pendingDockSpotRef.current);
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingDockSpotRef.current = null;
              interactDock(spotId);
            }
          } else if (activeScene === 'deep_forest' && pendingDeepForestSpotRef.current) {
            const spot = DEEP_FOREST_INTERACTABLES.find(
              (s) => s.id === pendingDeepForestSpotRef.current
            );
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingDeepForestSpotRef.current = null;
              interactDeepForest(spotId);
            }
          } else if (activeScene === 'lake_island' && pendingLakeIslandSpotRef.current) {
            const spot = LAKE_ISLAND_INTERACTABLES.find(
              (s) => s.id === pendingLakeIslandSpotRef.current
            );
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingLakeIslandSpotRef.current = null;
              interactLakeIsland(spotId);
            }
          } else if (activeScene === 'flower_greenhouse' && pendingFlowerGreenhouseSpotRef.current) {
            const spot = FLOWER_GREENHOUSE_INTERACTABLES.find(
              (s) => s.id === pendingFlowerGreenhouseSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingFlowerGreenhouseSpotRef.current = null;
              interactFlowerGreenhouse(spotId);
            }
          } else if (activeScene === 'town_bookstore' && pendingTownBookstoreSpotRef.current) {
            const spot = TOWN_BOOKSTORE_INTERACTABLES.find(
              (s) => s.id === pendingTownBookstoreSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingTownBookstoreSpotRef.current = null;
              interactTownBookstore(spotId);
            }
          } else if (activeScene === 'bakery_workshop' && pendingBakeryWorkshopSpotRef.current) {
            const spot = BAKERY_WORKSHOP_INTERACTABLES.find(
              (s) => s.id === pendingBakeryWorkshopSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingBakeryWorkshopSpotRef.current = null;
              interactBakeryWorkshop(spotId);
            }
          } else if (activeScene === 'lighthouse_island' && pendingLighthouseIslandSpotRef.current) {
            const spot = LIGHTHOUSE_ISLAND_INTERACTABLES.find(
              (s) => s.id === pendingLighthouseIslandSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingLighthouseIslandSpotRef.current = null;
              interactLighthouseIsland(spotId);
            }
          } else if (activeScene === 'ancient_tea_ruins' && pendingAncientTeaRuinsSpotRef.current) {
            const spot = ANCIENT_TEA_RUINS_INTERACTABLES.find(
              (s) => s.id === pendingAncientTeaRuinsSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingAncientTeaRuinsSpotRef.current = null;
              interactAncientTeaRuins(spotId);
            }
          } else if (
            activeScene === 'mountain_hotspring' &&
            pendingMountainHotspringSpotRef.current
          ) {
            const spot = MOUNTAIN_HOTSPRING_INTERACTABLES.find(
              (s) => s.id === pendingMountainHotspringSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingMountainHotspringSpotRef.current = null;
              interactMountainHotspring(spotId);
            }
          } else if (activeScene === 'tea_yard' && pendingTeaYardSpotRef.current) {
            const spot = TEA_YARD_INTERACTABLES.find(
              (s) => s.id === pendingTeaYardSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingTeaYardSpotRef.current = null;
              interactTeaYard(spotId);
            }
          } else if (activeScene === 'sea_market' && pendingSeaMarketSpotRef.current) {
            const spot = SEA_MARKET_INTERACTABLES.find(
              (s) => s.id === pendingSeaMarketSpotRef.current
            );
            if (
              spot &&
              Math.hypot(player.x - spot.interactX, player.y - spot.interactY) <=
                spot.interactRadius
            ) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingSeaMarketSpotRef.current = null;
              interactSeaMarket(spotId);
            }
          } else if (activeScene === 'pasture' && pendingPastureSpotRef.current) {
            const spot = PASTURE_INTERACTABLES.find((s) => s.id === pendingPastureSpotRef.current);
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingPastureSpotRef.current = null;
              interactPasture(spotId);
            }
          } else if (activeScene === 'mountain_trail' && pendingMountainTrailSpotRef.current) {
            const spot = MOUNTAIN_TRAIL_INTERACTABLES.find(
              (s) => s.id === pendingMountainTrailSpotRef.current
            );
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingMountainTrailSpotRef.current = null;
              interactMountainTrail(spotId);
            }
          } else if (activeScene === 'mountain_valley' && pendingMountainValleySpotRef.current) {
            const spot = MOUNTAIN_VALLEY_INTERACTABLES.find(
              (s) => s.id === pendingMountainValleySpotRef.current
            );
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingMountainValleySpotRef.current = null;
              interactMountainValley(spotId);
            }
          } else if (
            activeScene === 'wang_cabin' &&
            pendingWangTalkRef.current &&
            Math.hypot(player.x - wangCabinNpcRef.current.x, player.y - wangCabinNpcRef.current.y) <=
              WANG_CABIN_NPC_SPAWN.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingWangTalkRef.current = false;
            interactWangCoach();
          } else if (activeScene === 'wang_cabin' && pendingWangCabinSpotRef.current) {
            const spot = WANG_CABIN_INTERACTABLES.find(
              (s) => s.id === pendingWangCabinSpotRef.current
            );
            if (spot && Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius) {
              const spotId = spot.id;
              player.targetX = null;
              player.targetY = null;
              pendingWangCabinSpotRef.current = null;
              interactWangCabin(spotId);
            }
          }
        }
      } else {
        player.isMoving = false;
        player.walkFrame = 0;
      }

      // Advance NPC step / look-around animation
      if (npcLookAroundTimerRef.current > 0) {
        npcLookAroundTimerRef.current = Math.max(0, npcLookAroundTimerRef.current - dt);
        const phase = 1.65 - npcLookAroundTimerRef.current;
        const lookDirs: Direction[] = ['up', 'left', 'right', 'up'];
        const targetDir = lookDirs[Math.min(3, Math.floor(phase / 0.42))];
        if (npc.dir !== targetDir) {
          npc.dir = targetDir;
          npc.walkFrame = 3;
          npcTurnTimerRef.current = 0.22;
        }
      }

      if (npcTurnTimerRef.current > 0) {
        npcTurnTimerRef.current = Math.max(0, npcTurnTimerRef.current - dt);
        npc.isMoving = npcTurnTimerRef.current > 0;
        if (npc.isMoving) {
          npc.walkFrame += dt * 22;
        } else {
          npc.walkFrame = 0;
        }
      } else {
        npc.isMoving = false;
        npc.walkFrame = 0;
      }

      // Advance Che Gan 1F doorway departure animation
      if (sceneRef.current === 'tea_cabin') {
        const chegan = cheganNpcRef.current;
        if (cheganPhaseRef.current === 'leaving') {
          chegan.dir = 'down';
          chegan.isMoving = true;
          chegan.walkFrame += dt * 16;
          chegan.y += 2.35 * dt;

          cheganStepTimerRef.current += dt;
          if (cheganStepTimerRef.current >= 0.28) {
            cheganStepTimerRef.current = 0;
            soundEngine.playFootstep();
            spawnParticle(
              chegan.x * TILE_SIZE + (Math.random() - 0.5) * 4,
              chegan.y * TILE_SIZE,
              'dust',
              0,
              -4,
              0.36
            );
          }

          if (chegan.y >= 10.42) {
            if (!cheganDoorSoundPlayedRef.current) {
              cheganDoorSoundPlayedRef.current = true;
              soundEngine.playDoorOpen();
            }
            cheganDoorOpenProgressRef.current = Math.min(
              1,
              cheganDoorOpenProgressRef.current + dt * 4.5
            );
          }

          if (chegan.y >= 10.72) {
            cheganLeaveAlphaRef.current = Math.max(0, 1 - (chegan.y - 10.72) / 0.42);
          }

          if (chegan.y >= TEA_CABIN_CHEGAN_SPAWN.exitY) {
            chegan.isMoving = false;
            chegan.walkFrame = 0;
            cheganLeaveAlphaRef.current = 0;
            cheganPhaseRef.current = 'gone';
            teaCabinDoorUnlockedRef.current = true;
          }
        } else if (cheganPhaseRef.current === 'gone' && cheganDoorOpenProgressRef.current > 0) {
          cheganDoorOpenProgressRef.current = Math.max(
            0,
            cheganDoorOpenProgressRef.current - dt * 3.4
          );
        }
      }

      // Advance Che Gan north-gate departure animation in pasture
      if (sceneRef.current === 'pasture' && pasturePhaseRef.current === 'chegan_leaving') {
        const pastureChegan = pastureCheganRef.current;
        pastureChegan.dir = 'up';
        pastureChegan.isMoving = true;
        pastureChegan.walkFrame += dt * 16;
        pastureChegan.y -= 2.25 * dt;

        pastureCheganStepTimerRef.current += dt;
        if (pastureCheganStepTimerRef.current >= 0.28) {
          pastureCheganStepTimerRef.current = 0;
          soundEngine.playFootstep();
          spawnParticle(
            pastureChegan.x * TILE_SIZE + (Math.random() - 0.5) * 4,
            pastureChegan.y * TILE_SIZE,
            'dust',
            0,
            4,
            0.36
          );
        }

        if (pastureChegan.y <= 3.35) {
          pastureCheganAlphaRef.current = Math.max(0, (pastureChegan.y - 2.35) / 1.0);
        }

        if (pastureChegan.y <= PASTURE_CHEGAN_SPAWN.exitY) {
          pastureChegan.isMoving = false;
          pastureChegan.walkFrame = 0;
          pastureCheganAlphaRef.current = 0;
          pasturePhaseRef.current = 'done';
        }
      }

      // Update particles
      if (particlesRef.current.length > 0) {
        const alive: Particle[] = [];
        for (const p of particlesRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life > 0) alive.push(p);
        }
        particlesRef.current = alive;
      }

      if (fogClearingRef.current && fogIntensityRef.current > 0) {
        fogIntensityRef.current = Math.max(0, fogIntensityRef.current - dt * 0.55);
        if (fogIntensityRef.current === 0) {
          fogClearingRef.current = false;
        }
      }

      if (playerShockTimerRef.current > 0) {
        playerShockTimerRef.current = Math.max(0, playerShockTimerRef.current - dt);
      }

      if (screenShakeTimerRef.current > 0) {
        screenShakeTimerRef.current = Math.max(0, screenShakeTimerRef.current - dt);
      }

      if (stageRef.current) {
        if (screenShakeTimerRef.current > 0) {
          const ratio = screenShakeTimerRef.current / 0.45;
          const amp = 7 * ratio;
          const dx = Math.round(
            Math.sin(timeSec * 85) * amp + (Math.random() - 0.5) * amp * 0.6
          );
          const dy = Math.round(
            Math.cos(timeSec * 72) * amp * 0.8 + (Math.random() - 0.5) * amp * 0.5
          );
          stageRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
        } else if (stageRef.current.style.transform) {
          stageRef.current.style.transform = '';
        }
      }

      if (doorUnlockedRef.current && doorAppearProgressRef.current < 1) {
        doorAppearProgressRef.current = Math.min(1, doorAppearProgressRef.current + dt * 1.6);
      }

      if (sceneRef.current === 'courtyard' && Math.random() < dt * 2.2) {
        const activeSeason = resolveWindowSeason(cabin.dayCount, new Date(), cabin.season);
        if (activeSeason !== 'summer' || cabin.timeOfDay !== 'night') {
          const sparkColor =
            activeSeason === 'autumn'
              ? Math.random() < 0.45
                ? '#D94E34'
                : Math.random() < 0.75
                  ? '#E8822E'
                  : '#F2BE42'
              : activeSeason === 'winter'
                ? '#EEF7FF'
                : activeSeason === 'summer'
                  ? '#FFEFA8'
                  : Math.random() < 0.65
                    ? '#E65E44'
                    : '#F4C7CE';
          spawnParticle(
            (2 + Math.random() * 12) * TILE_SIZE,
            (1 + Math.random() * 3) * TILE_SIZE,
            'sparkle',
            -6 + Math.random() * 4,
            10 + Math.random() * 8,
            2.2,
            sparkColor
          );
        }
      }

      if (!showIntroRef.current) {
        // Unified global time-of-day & weather across all map scenes (Stardew pace: 7s per 10m = 840s/day)
        const nextProgress = cabin.dayProgress + dt / STARDEW_DAY_SECONDS;
        if (nextProgress >= 1) {
          cabin.dayCount += 1;
          if (cabin.dayCount > 1 && (cabin.dayCount - 1) % 7 === 0) {
            cabin.season = resolveWindowSeason(cabin.dayCount);
            setSeasonState(cabin.season);
          }
          rollDailyMilkSpoilage(cabin.dayCount);
        }
        cabin.dayProgress = nextProgress % 1;
        const computedTime = timeFromProgress(cabin.dayProgress);
        if (computedTime !== cabin.timeOfDay) {
          cabin.timeOfDay = computedTime;
          setTimeOfDayState(computedTime);
        }

        const clockInfo = getGameClockInfo(cabin.dayProgress);

        // Strike the corner clock once every day at midnight 12:00 (00:00)
        if (clockInfo.isMidnight) {
          if (!midnightChimedRef.current) {
            midnightChimedRef.current = true;
            clockChimeTimerRef.current = 2.4;
            if (sceneRef.current === 'tea_cabin' || sceneRef.current === 'tea_cabin_2f') {
              soundEngine.playClockChime();
            }
          }
        } else {
          midnightChimedRef.current = false;
        }

        weatherTimerRef.current -= dt;
        if (weatherTimerRef.current <= 0) {
          cabin.weather = pickRandomWeather(cabin.weather);
          weatherTimerRef.current = nextWeatherDurationSec();
        }
      }

      if (clockChimeTimerRef.current > 0) {
        clockChimeTimerRef.current = Math.max(0, clockChimeTimerRef.current - dt);
      }

      const snState = suanniaoRef.current;
      if (snState.adopted && snState.following && sceneRef.current !== 'valley') {
        const followOffsetX = player.dir === 'right' ? -0.85 : player.dir === 'left' ? 0.85 : 0;
        const followOffsetY = player.dir === 'down' ? -0.75 : player.dir === 'up' ? 0.75 : 0.1;
        const targetSnX = Math.max(1.0, Math.min(15.0, player.x + followOffsetX));
        const targetSnY = Math.max(2.4, Math.min(10.8, player.y + followOffsetY));
        const sdx = targetSnX - snState.x;
        const sdy = targetSnY - snState.y;
        const sdist = Math.hypot(sdx, sdy);
        if (sdist > 0.22) {
          const step = Math.min(sdist, 3.8 * dt);
          snState.x += (sdx / sdist) * step;
          snState.y += (sdy / sdist) * step;
          snState.dir = directionToward(snState.x, snState.y, targetSnX, targetSnY);
          snState.isMoving = true;
          snState.walkFrame += dt * 18;
        } else {
          snState.isMoving = false;
          snState.walkFrame = 0;
        }
      } else {
        snState.isMoving = false;
        snState.walkFrame = 0;
      }

      const escortCow = escortCowRef.current;
      const onEscortRoute =
        sceneRef.current === 'deep_forest' ||
        sceneRef.current === 'mountain_valley' ||
        sceneRef.current === 'mountain_trail' ||
        sceneRef.current === 'street' ||
        sceneRef.current === 'street_east' ||
        sceneRef.current === 'pasture';
      if (missingCowQuestPhaseRef.current === 'cow_escorting' && onEscortRoute) {
        const followOffsetX = player.dir === 'right' ? -1.15 : player.dir === 'left' ? 1.15 : 0.35;
        const followOffsetY = player.dir === 'down' ? -0.95 : player.dir === 'up' ? 0.95 : 0.25;
        const targetCowX = Math.max(1.0, Math.min(15.0, player.x + followOffsetX));
        const targetCowY = Math.max(2.4, Math.min(10.8, player.y + followOffsetY));
        const cdx = targetCowX - escortCow.x;
        const cdy = targetCowY - escortCow.y;
        const cdist = Math.hypot(cdx, cdy);
        if (cdist > 0.28) {
          const step = Math.min(cdist, 3.35 * dt);
          escortCow.x += (cdx / cdist) * step;
          escortCow.y += (cdy / cdist) * step;
          if (Math.abs(cdx) > 0.04) {
            escortCow.dir = cdx >= 0 ? 'right' : 'left';
          }
          escortCow.isMoving = true;
          escortCow.walkFrame += dt * 15;
        } else {
          escortCow.isMoving = false;
          escortCow.walkFrame = 0;
        }
      } else {
        escortCow.isMoving = false;
        escortCow.walkFrame = 0;
      }

      const shouldPlayRain =
        !showIntroRef.current &&
        (sceneRef.current === 'tea_cabin' ||
          sceneRef.current === 'tea_cabin_2f' ||
          sceneRef.current === 'street' ||
          sceneRef.current === 'street_east' ||
          sceneRef.current === 'dock' ||
          sceneRef.current === 'deep_forest' ||
          sceneRef.current === 'lake_island' ||
          sceneRef.current === 'pasture' ||
          sceneRef.current === 'mountain_trail' ||
          sceneRef.current === 'mountain_valley' ||
          sceneRef.current === 'wang_cabin') &&
        cabin.weather === 'rainy';
      const rainOpen =
        sceneRef.current === 'street' ||
        sceneRef.current === 'street_east' ||
        sceneRef.current === 'dock' ||
        sceneRef.current === 'deep_forest' ||
        sceneRef.current === 'lake_island' ||
        sceneRef.current === 'pasture' ||
        sceneRef.current === 'mountain_trail' ||
        sceneRef.current === 'mountain_valley'
          ? true
          : sceneRef.current === 'wang_cabin'
          ? false
          : cabin.windowOpen;
      if (
        shouldPlayRain !== rainPlayingRef.current ||
        (shouldPlayRain && rainOpen !== rainWindowOpenRef.current)
      ) {
        rainPlayingRef.current = shouldPlayRain;
        rainWindowOpenRef.current = rainOpen;
        soundEngine.setRainAmbience(shouldPlayRain, rainOpen);
      }

      if (
        !showIntroRef.current &&
        sceneRef.current === 'tea_cabin' &&
        (cabin.timeOfDay !== teaBgmTimeRef.current ||
          cabin.weather !== teaBgmWeatherRef.current ||
          cabin.windowOpen !== teaBgmWindowRef.current)
      ) {
        teaBgmTimeRef.current = cabin.timeOfDay;
        teaBgmWeatherRef.current = cabin.weather;
        teaBgmWindowRef.current = cabin.windowOpen;
        soundEngine.updateTeaCabinMusic(cabin.timeOfDay, cabin.weather, cabin.windowOpen);
      }

      if (
        (sceneRef.current === 'tea_cabin' ||
          (sceneRef.current === 'tea_cabin_2f' && !cabin.windowCurtainClosed)) &&
        cabin.windowOpen
      ) {
        const winSpawnLeft = sceneRef.current === 'tea_cabin_2f' ? 112 : 48;
        if (cabin.weather === 'breezy' && Math.random() < dt * 1.8) {
          spawnParticle(
            winSpawnLeft + Math.random() * 32,
            21 + Math.random() * 3,
            'sparkle',
            6 + Math.random() * 9,
            10 + Math.random() * 8,
            1.15,
            cabin.timeOfDay === 'night'
              ? '#D4EAFF'
              : Math.random() < 0.65
              ? '#F4C5CE'
              : '#FFF4C2'
          );
        } else if (cabin.weather === 'rainy' && Math.random() < dt * 2.8) {
          spawnParticle(
            winSpawnLeft - 2 + Math.random() * 36,
            24,
            'water',
            (Math.random() - 0.5) * 6,
            14 + Math.random() * 8,
            0.42,
            '#A9D2F5'
          );
        }
      }

      if (sceneRef.current === 'tea_cabin' && cabin.fireplaceLit && Math.random() < dt * 2.4) {
        spawnParticle(
          TEA_CABIN_FIREPLACE.cx + (Math.random() - 0.5) * 9,
          34 - Math.random() * 4,
          'ember',
          (Math.random() - 0.5) * 6,
          -9 - Math.random() * 8,
          0.55,
          Math.random() < 0.5 ? '#FFE47D' : '#FF8A2E'
        );
      }

      if (sceneRef.current === 'wang_cabin' && Math.random() < dt * 1.9) {
        spawnParticle(
          47 + (Math.random() - 0.5) * 7,
          36 - Math.random() * 3,
          'ember',
          (Math.random() - 0.5) * 4,
          -8 - Math.random() * 6,
          0.5,
          Math.random() < 0.5 ? '#FFE47D' : '#FF8A2E'
        );
      }

      const canTalkToNpc =
        sceneRef.current === 'cabin' &&
        Math.hypot(player.x - npc.x, player.y - npc.y) <= NPC_INTERACT_RADIUS &&
        !dialogueRef.current;

      const nearCabinDoor =
        sceneRef.current === 'cabin' &&
        doorUnlockedRef.current &&
        !dialogueRef.current &&
        Math.hypot(player.x - CABIN_DOOR.interactX, player.y - CABIN_DOOR.interactY) <=
          CABIN_DOOR.interactRadius;

      const nearCourtyardSpot =
        sceneRef.current === 'courtyard' && !dialogueRef.current
          ? findNearestCourtyardSpot(player.x, player.y)
          : null;

      const nearStreetSpot =
        sceneRef.current === 'street' && !dialogueRef.current
          ? findNearestStreetSpot(player.x, player.y)
          : null;

      const nearStreetEastSpot =
        sceneRef.current === 'street_east' && !dialogueRef.current
          ? findNearestStreetEastSpot(player.x, player.y)
          : null;

      const pastureCutsceneActive =
        pasturePhaseRef.current === 'entering' || pasturePhaseRef.current === 'talking';
      const rawNearPastureSpot =
        sceneRef.current === 'pasture' &&
        !pastureCutsceneActive &&
        !dialogueRef.current &&
        !fishingQteOpenRef.current &&
        !fishingDexOpenRef.current
          ? findNearestPastureSpot(player.x, player.y)
          : null;
      const distToPastureNaiba = Math.hypot(
        player.x - pastureNaibaRef.current.x,
        player.y - pastureNaibaRef.current.y
      );
      const rawSpotObj = rawNearPastureSpot
        ? PASTURE_INTERACTABLES.find((s) => s.id === rawNearPastureSpot)
        : null;
      const distToRawSpot = rawSpotObj
        ? Math.hypot(player.x - rawSpotObj.x, player.y - rawSpotObj.y)
        : Infinity;
      const nearPastureNaiba =
        sceneRef.current === 'pasture' &&
        !pastureCutsceneActive &&
        !dialogueRef.current &&
        !fishingQteOpenRef.current &&
        !fishingDexOpenRef.current &&
        distToPastureNaiba <= PASTURE_NAIBA_SPAWN.interactRadius &&
        distToPastureNaiba <= distToRawSpot;
      const nearPastureSpot = nearPastureNaiba ? null : rawNearPastureSpot;

      const nearMountainTrailSpot =
        sceneRef.current === 'mountain_trail' && !dialogueRef.current
          ? findNearestMountainTrailSpot(player.x, player.y)
          : null;

      const nearMountainValleySpot =
        sceneRef.current === 'mountain_valley' && !dialogueRef.current
          ? findNearestMountainValleySpot(player.x, player.y)
          : null;

      const nearDockSpot =
        sceneRef.current === 'dock' && !dialogueRef.current && !jiaozhuTradeOpenRef.current
          ? findNearestDockSpot(player.x, player.y)
          : null;

      const nearDeepForestSpot =
        sceneRef.current === 'deep_forest' && !dialogueRef.current && choppingTreeIdRef.current === null
          ? findNearestDeepForestSpot(player.x, player.y)
          : null;

      const nearLakeIslandSpot =
        sceneRef.current === 'lake_island' && !dialogueRef.current
          ? findNearestLakeIslandSpot(player.x, player.y)
          : null;

      const rawNearWangCabinSpot =
        sceneRef.current === 'wang_cabin' && !dialogueRef.current
          ? findNearestWangCabinSpot(player.x, player.y)
          : null;
      const distToWangNpc = Math.hypot(
        player.x - wangCabinNpcRef.current.x,
        player.y - wangCabinNpcRef.current.y
      );
      const rawWangSpotObj = rawNearWangCabinSpot
        ? WANG_CABIN_INTERACTABLES.find((s) => s.id === rawNearWangCabinSpot)
        : null;
      const distToRawWangSpot = rawWangSpotObj
        ? Math.hypot(player.x - rawWangSpotObj.x, player.y - rawWangSpotObj.y)
        : Infinity;
      const nearWangNpc =
        sceneRef.current === 'wang_cabin' &&
        !dialogueRef.current &&
        distToWangNpc <= WANG_CABIN_NPC_SPAWN.interactRadius &&
        distToWangNpc <= distToRawWangSpot;
      const nearWangCabinSpot = nearWangNpc ? null : rawNearWangCabinSpot;

      const nearTeaCabinDoor =
        sceneRef.current === 'tea_cabin' &&
        teaCabinDoorUnlockedRef.current &&
        cheganPhaseRef.current !== 'entering' &&
        cheganPhaseRef.current !== 'talking' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(player.x - CABIN_DOOR.interactX, player.y - CABIN_DOOR.interactY) <=
          CABIN_DOOR.interactRadius;

      const nearTeaCabinBackDoor =
        sceneRef.current === 'tea_cabin' &&
        teaCabinDoorUnlockedRef.current &&
        cheganPhaseRef.current !== 'entering' &&
        cheganPhaseRef.current !== 'talking' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(
          player.x - TEA_CABIN_BACK_DOOR.interactX,
          player.y - TEA_CABIN_BACK_DOOR.interactY
        ) <= TEA_CABIN_BACK_DOOR.interactRadius;

      const nearTeaCabinWindow =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(player.x - TEA_CABIN_WINDOW.interactX, player.y - TEA_CABIN_WINDOW.interactY) <=
          TEA_CABIN_WINDOW.interactRadius;

      const nearTeaCabinStairs =
        (sceneRef.current === 'tea_cabin' || sceneRef.current === 'tea_cabin_2f') &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(player.x - TEA_CABIN_STAIRS.interactX, player.y - TEA_CABIN_STAIRS.interactY) <=
          TEA_CABIN_STAIRS.interactRadius;

      const curtainTarget = cabin.dressingCurtainClosed ? 1 : 0;
      if (Math.abs(dressingCurtainProgressRef.current - curtainTarget) > 0.005) {
        const dir = curtainTarget > dressingCurtainProgressRef.current ? 1 : -1;
        dressingCurtainProgressRef.current = Math.max(
          0,
          Math.min(1, dressingCurtainProgressRef.current + dir * dt * 4.2)
        );
      } else {
        dressingCurtainProgressRef.current = curtainTarget;
      }

      const windowCurtainTarget = cabin.windowCurtainClosed ? 1 : 0;
      if (Math.abs(windowCurtainProgressRef.current - windowCurtainTarget) > 0.005) {
        const dir = windowCurtainTarget > windowCurtainProgressRef.current ? 1 : -1;
        windowCurtainProgressRef.current = Math.max(
          0,
          Math.min(1, windowCurtainProgressRef.current + dir * dt * 4.4)
        );
      } else {
        windowCurtainProgressRef.current = windowCurtainTarget;
      }

      if (mirrorGlintTimerRef.current > 0) {
        mirrorGlintTimerRef.current = Math.max(0, mirrorGlintTimerRef.current - dt);
      }

      if (cabin.sleepFade > 0) {
        cabin.sleepFade = Math.max(0, cabin.sleepFade - dt * 0.9);
      }

      if (sceneRef.current === 'tea_cabin_2f' && isSleepingInBedRef.current) {
        sleepZzzTimerRef.current -= dt;
        if (sleepZzzTimerRef.current <= 0) {
          sleepZzzTimerRef.current = 0.85;
          spawnParticle(
            TEA_CABIN_2F_BED.cx - 8 + (Math.random() - 0.5) * 6,
            TEA_CABIN_2F_BED.topY + 10,
            'zzz',
            (Math.random() - 0.5) * 4,
            -9 - Math.random() * 4,
            1.1,
            '#FFF5D8'
          );
        }
      }

      if (catTreeBatTimerRef.current > 0) {
        catTreeBatTimerRef.current = Math.max(0, catTreeBatTimerRef.current - dt);
      }

      const catOnCooldown = now < catCooldownUntilRef.current;

      if (sceneRef.current === 'tea_cabin_2f') {
        catPoseElapsedRef.current += dt;
        catPoseTimerRef.current -= dt;
        if (catOnCooldown) {
          if (catPoseRef.current !== 'loafing') {
            catPoseRef.current = 'loafing';
            catPoseElapsedRef.current = 0;
            catPoseDurationRef.current = 6.0;
            catPoseTimerRef.current = 6.0;
          } else if (catPoseTimerRef.current <= 0) {
            catPoseElapsedRef.current = 0;
            catPoseTimerRef.current = 6.0;
          }
        } else if (catPoseTimerRef.current <= 0) {
          const playerOverlapsCatFloor = rectsOverlap(
            player.x - HITBOX_HALF_W,
            player.y - HITBOX_TOP,
            HITBOX_HALF_W * 2,
            HITBOX_TOP + HITBOX_BOTTOM,
            TEA_CABIN_2F_CAT_FLOOR_COLLIDER
          );
          if (catPoseRef.current === 'climbing' && playerOverlapsCatFloor) {
            // Keep playing on top perch until player steps away from floor landing spot
            catPoseElapsedRef.current = catPoseDurationRef.current * 0.45;
            catPoseTimerRef.current = 1.6;
          } else {
            const allPoses: CatPose[] = [
              'sitting',
              'stretching',
              'loafing',
              'grooming',
              'climbing',
            ];
            const nextPool = allPoses.filter((p) => p !== catPoseRef.current);
            const nextPose = nextPool[Math.floor(Math.random() * nextPool.length)];
            const durationMap: Record<CatPose, number> = {
              sitting: 3.4 + Math.random() * 1.4,
              stretching: 2.6,
              loafing: 3.8 + Math.random() * 1.4,
              grooming: 2.8 + Math.random() * 0.9,
              climbing: 4.8,
            };
            catPoseRef.current = nextPose;
            catPoseElapsedRef.current = 0;
            catPoseDurationRef.current = durationMap[nextPose];
            catPoseTimerRef.current = durationMap[nextPose];
          }
        }

        const catIsOnTree =
          catPoseRef.current === 'climbing' &&
          catPoseElapsedRef.current > 0.08 * catPoseDurationRef.current &&
          catPoseElapsedRef.current < 0.92 * catPoseDurationRef.current;
        const catBodyTileX = (catIsOnTree ? TEA_CABIN_2F_CAT_TREE.cx : TEA_CABIN_2F_CAT.cx) / TILE_SIZE;
        const catBodyTileY =
          (catIsOnTree ? TEA_CABIN_2F_CAT_TREE.baseY - 12 : TEA_CABIN_2F_CAT.baseY) / TILE_SIZE;
        const catBodyDist = Math.hypot(player.x - catBodyTileX, player.y - catBodyTileY);
        const inCatProximity =
          !isTransitioningRef.current &&
          !showIntroRef.current &&
          catBodyDist <= TEA_CABIN_2F_CAT.proximityRadius;
        if (inCatProximity && !catWasNearRef.current && !catOnCooldown) {
          if (timeSec - catLastSoundTimeRef.current >= 4.0) {
            catLastSoundTimeRef.current = timeSec;
            soundEngine.playCatProximityChirp();
            cabin.catHappyUntil = timeSec + 1.8;
            spawnParticle(
              (catIsOnTree ? TEA_CABIN_2F_CAT_TREE.cx - 4 : TEA_CABIN_2F_CAT.cx) +
                (Math.random() - 0.5) * 6,
              catIsOnTree ? TEA_CABIN_2F_CAT_TREE.baseY - 36 : TEA_CABIN_2F_CAT.baseY - 17,
              'note',
              (Math.random() - 0.5) * 5,
              -10,
              0.9,
              '#FFE58F'
            );
            if (catPoseRef.current === 'loafing') {
              catPoseRef.current = 'stretching';
              catPoseElapsedRef.current = 0;
              catPoseDurationRef.current = 2.6;
              catPoseTimerRef.current = 2.6;
            }
          }
        }
        catWasNearRef.current = inCatProximity;
      }

      const readingNookDist = Math.hypot(
        player.x - TEA_CABIN_2F_READING_NOOK.interactX,
        player.y - TEA_CABIN_2F_READING_NOOK.interactY
      );
      const notebookDist = Math.hypot(
        player.x - TEA_CABIN_2F_NOTEBOOK.interactX,
        player.y - TEA_CABIN_2F_NOTEBOOK.interactY
      );
      const catIsPerched =
        catPoseRef.current === 'climbing' &&
        catPoseElapsedRef.current > 0.08 * catPoseDurationRef.current &&
        catPoseElapsedRef.current < 0.92 * catPoseDurationRef.current;
      const catDist = Math.hypot(
        player.x - (catIsPerched ? TEA_CABIN_2F_CAT.climbInteractX : TEA_CABIN_2F_CAT.interactX),
        player.y - (catIsPerched ? TEA_CABIN_2F_CAT.climbInteractY : TEA_CABIN_2F_CAT.interactY)
      );
      const catTreeDist = Math.hypot(
        player.x - TEA_CABIN_2F_CAT_TREE.interactX,
        player.y - TEA_CABIN_2F_CAT_TREE.interactY
      );
      const clothesRackDist = Math.hypot(
        player.x - TEA_CABIN_2F_CLOTHES_RACK.interactX,
        player.y - TEA_CABIN_2F_CLOTHES_RACK.interactY
      );
      const wardrobeDist = Math.hypot(
        player.x - TEA_CABIN_2F_WARDROBE.interactX,
        player.y - TEA_CABIN_2F_WARDROBE.interactY
      );
      const mirrorDist = Math.hypot(
        player.x - TEA_CABIN_2F_MIRROR.interactX,
        player.y - TEA_CABIN_2F_MIRROR.interactY
      );
      const curtainDist = Math.hypot(
        player.x - TEA_CABIN_2F_CURTAIN.interactX,
        player.y - TEA_CABIN_2F_CURTAIN.interactY
      );
      const windowCurtainDist = Math.hypot(
        player.x - TEA_CABIN_2F_WINDOW_CURTAIN.interactX,
        player.y - TEA_CABIN_2F_WINDOW_CURTAIN.interactY
      );
      const floorLampDist = Math.hypot(
        player.x - TEA_CABIN_2F_FLOOR_LAMP.interactX,
        player.y - TEA_CABIN_2F_FLOOR_LAMP.interactY
      );
      const nightstandDist = Math.hypot(
        player.x - TEA_CABIN_2F_NIGHTSTAND.interactX,
        player.y - TEA_CABIN_2F_NIGHTSTAND.interactY
      );
      const bedDist = Math.hypot(
        player.x - TEA_CABIN_2F_BED.interactX,
        player.y - TEA_CABIN_2F_BED.interactY
      );

      type Target2FId =
        | 'nook'
        | 'notebook'
        | 'cat'
        | 'catTree'
        | 'rack'
        | 'wardrobe'
        | 'mirror'
        | 'curtain'
        | 'windowCurtain'
        | 'lamp'
        | 'nightstand'
        | 'bed';
      let nearest2FTarget: Target2FId | null = null;
      if (
        sceneRef.current === 'tea_cabin_2f' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        !isSleepingInBedRef.current
      ) {
        const inRange: Array<{ id: Target2FId; d: number }> = [];
        if (readingNookDist <= TEA_CABIN_2F_READING_NOOK.interactRadius) {
          inRange.push({ id: 'nook', d: readingNookDist });
        }
        if (notebookDist <= TEA_CABIN_2F_NOTEBOOK.interactRadius) {
          inRange.push({ id: 'notebook', d: notebookDist });
        }
        if (catDist <= TEA_CABIN_2F_CAT.interactRadius && !catOnCooldown) {
          inRange.push({ id: 'cat', d: catDist });
        }
        if (catTreeDist <= TEA_CABIN_2F_CAT_TREE.interactRadius) {
          inRange.push({ id: 'catTree', d: catTreeDist + 0.12 });
        }
        if (clothesRackDist <= TEA_CABIN_2F_CLOTHES_RACK.interactRadius) {
          inRange.push({ id: 'rack', d: clothesRackDist });
        }
        if (wardrobeDist <= TEA_CABIN_2F_WARDROBE.interactRadius) {
          inRange.push({ id: 'wardrobe', d: wardrobeDist });
        }
        if (mirrorDist <= TEA_CABIN_2F_MIRROR.interactRadius) {
          inRange.push({ id: 'mirror', d: mirrorDist });
        }
        if (curtainDist <= TEA_CABIN_2F_CURTAIN.interactRadius) {
          inRange.push({ id: 'curtain', d: curtainDist });
        }
        if (windowCurtainDist <= TEA_CABIN_2F_WINDOW_CURTAIN.interactRadius) {
          inRange.push({ id: 'windowCurtain', d: windowCurtainDist });
        }
        if (floorLampDist <= TEA_CABIN_2F_FLOOR_LAMP.interactRadius) {
          inRange.push({ id: 'lamp', d: floorLampDist });
        }
        if (nightstandDist <= TEA_CABIN_2F_NIGHTSTAND.interactRadius) {
          inRange.push({ id: 'nightstand', d: nightstandDist });
        }
        if (bedDist <= TEA_CABIN_2F_BED.interactRadius) {
          inRange.push({ id: 'bed', d: bedDist });
        }
        if (inRange.length > 0) {
          inRange.sort((a, b) => a.d - b.d);
          nearest2FTarget = inRange[0].id;
        }
      }

      const nearTeaCabin2FReadingNook = nearest2FTarget === 'nook';
      const nearTeaCabin2FNotebook = nearest2FTarget === 'notebook';
      const nearTeaCabin2FCat = nearest2FTarget === 'cat';
      const nearTeaCabin2FCatTree = nearest2FTarget === 'catTree';
      const nearTeaCabin2FClothesRack = nearest2FTarget === 'rack';
      const nearTeaCabin2FWardrobe = nearest2FTarget === 'wardrobe';
      const nearTeaCabin2FMirror = nearest2FTarget === 'mirror';
      const nearTeaCabin2FCurtain = nearest2FTarget === 'curtain';
      const nearTeaCabin2FWindowCurtain = nearest2FTarget === 'windowCurtain';
      const nearTeaCabin2FFloorLamp = nearest2FTarget === 'lamp';
      const nearTeaCabin2FNightstand = nearest2FTarget === 'nightstand';
      const nearTeaCabin2FBed = nearest2FTarget === 'bed';

      const nearTeaCabinClock =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(player.x - TEA_CABIN_CLOCK.interactX, player.y - TEA_CABIN_CLOCK.interactY) <=
          TEA_CABIN_CLOCK.interactRadius;

      const nearTeaCabinGramophone =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(
          player.x - TEA_CABIN_GRAMOPHONE.interactX,
          player.y - TEA_CABIN_GRAMOPHONE.interactY
        ) <= TEA_CABIN_GRAMOPHONE.interactRadius;

      const nearTeaCabinFireplace =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(
          player.x - TEA_CABIN_FIREPLACE.interactX,
          player.y - TEA_CABIN_FIREPLACE.interactY
        ) <= TEA_CABIN_FIREPLACE.interactRadius;

      const nearTeaCabinShelf =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(player.x - TEA_CABIN_SHELF.interactX, player.y - TEA_CABIN_SHELF.interactY) <=
          TEA_CABIN_SHELF.interactRadius;

      const nearTeaCabinScreen =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(
          player.x - TEA_CABIN_SCREEN.interactX,
          player.y - TEA_CABIN_SCREEN.interactY
        ) <= TEA_CABIN_SCREEN.interactRadius;

      const nearestPlantMatch =
        sceneRef.current === 'tea_cabin' && !dialogueRef.current && !nearTeaCabinDoor
          ? findNearestTeaCabinPlant(player.x, player.y)
          : null;

      const teaOnCooldown = now < teaCooldownUntilRef.current;
      const teaTableDist = Math.hypot(
        player.x - TEA_CABIN_TEA_SET.table.interactX,
        player.y - TEA_CABIN_TEA_SET.table.interactY
      );
      const teaTableInRange =
        !teaOnCooldown && teaTableDist <= TEA_CABIN_TEA_SET.table.interactRadius;
      const nearTeaCabinPlant: TeaCabinPlantId | null =
        nearestPlantMatch && (!teaTableInRange || nearestPlantMatch.dist <= teaTableDist)
          ? nearestPlantMatch.id
          : null;

      const nearTeaCabinTable =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        nearTeaCabinPlant === null &&
        teaTableInRange;

      const nearTeaCabinMasterChair =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        Math.hypot(
          player.x - TEA_CABIN_TEA_SET.chairTop.interactX,
          player.y - TEA_CABIN_TEA_SET.chairTop.interactY
        ) <= TEA_CABIN_TEA_SET.chairTop.interactRadius;

      if (sceneRef.current === 'valley' && valleyFlyoverStartedRef.current) {
        valleyFlyoverTimeRef.current += dt;
        if (valleyFlyoverTimeRef.current < 4.15) {
          stepSoundTimer.current += dt;
          if (stepSoundTimer.current >= 0.34) {
            stepSoundTimer.current = 0;
            soundEngine.playFootstep();
          }
        }
        if (valleyFlyoverTimeRef.current >= 11.3 && !valleyTitleShownRef.current) {
          valleyTitleShownRef.current = true;
          setShowValleyTitle(true);
        }
        if (valleyFlyoverTimeRef.current >= 14.8 && !valleyAutoTransitionedRef.current) {
          valleyAutoTransitionedRef.current = true;
          enterScene('tea_cabin');
        }
      }

      // Render frame
      const canvas = canvasRef.current;
      if (canvas) {
        if (canvasElRef.current !== canvas || !canvasCtxRef.current) {
          canvasElRef.current = canvas;
          canvasCtxRef.current = canvas.getContext('2d');
        }
        const ctx = canvasCtxRef.current;
        if (ctx) {
          if (sceneRef.current === 'cabin') {
            renderCabinScene(
              ctx,
              player,
              npc,
              cabin,
              particlesRef.current,
              canTalkToNpc,
              timeSec,
              fogIntensityRef.current,
              playerShockTimerRef.current,
              {
                unlocked: doorUnlockedRef.current,
                appearProgress: doorAppearProgressRef.current,
                nearDoor: nearCabinDoor,
              }
            );
          } else if (sceneRef.current === 'courtyard') {
            renderCourtyardScene(
              ctx,
              player,
              particlesRef.current,
              nearCourtyardSpot,
              timeSec,
              cabin
            );
          } else if (sceneRef.current === 'street') {
            const bottles = milkBoxBottlesRef.current;
            const freshCount = bottles.filter((b) => !b.spoiled).length;
            const spoiledCount = bottles.length - freshCount;
            renderStreetScene(
              ctx,
              player,
              particlesRef.current,
              nearStreetSpot,
              timeSec,
              cabin,
              { freshCount, spoiledCount }
            );
          } else if (sceneRef.current === 'street_east') {
            renderStreetEastScene(
              ctx,
              player,
              particlesRef.current,
              nearStreetEastSpot,
              timeSec,
              cabin
            );
          } else if (sceneRef.current === 'dock') {
            renderDockScene(
              ctx,
              player,
              particlesRef.current,
              nearDockSpot,
              timeSec,
              cabin,
              {
                jiaozhuPresent: isJiaozhuDockDay(cabin.dayCount),
                boatPhase: dockBoatPhaseRef.current,
                woodCount: woodCountRef.current,
                lanternLit: dockLanternLitRef.current,
                bottleAvailable: lastBottleDayRef.current !== cabin.dayCount,
                isFishing: fishingQteOpenRef.current,
                suanniao: suanniaoRef.current,
              }
            );
          } else if (sceneRef.current === 'deep_forest') {
            renderDeepForestScene(
              ctx,
              player,
              particlesRef.current,
              nearDeepForestSpot,
              timeSec,
              cabin,
              choppedTreeIdsRef.current,
              suanniaoRef.current,
              getQuestHighlightState(missingCowQuestPhaseRef.current),
              missingCowQuestPhaseRef.current === 'cow_escorting' ? escortCowRef.current : undefined,
              axeReforgePhaseRef.current === 'collecting' && !hasDeepHardwoodRef.current
            );
          } else if (sceneRef.current === 'lake_island') {
            renderLakeIslandScene(
              ctx,
              player,
              particlesRef.current,
              nearLakeIslandSpot,
              timeSec,
              cabin,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'flower_greenhouse') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestFlowerGreenhouseSpot(player.x, player.y)
                : null;
            renderFlowerGreenhouseScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              cabin.dayCount,
              greenhousePotStatesRef.current,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'town_bookstore') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestTownBookstoreSpot(player.x, player.y)
                : null;
            renderTownBookstoreScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'bakery_workshop') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestBakeryWorkshopSpot(player.x, player.y)
                : null;
            renderBakeryWorkshopScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              bakedPastryCountRef.current,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'lighthouse_island') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestLighthouseIslandSpot(player.x, player.y)
                : null;
            renderLighthouseIslandScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'ancient_tea_ruins') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestAncientTeaRuinsSpot(player.x, player.y)
                : null;
            renderAncientTeaRuinsScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              cabin.dayCount,
              harvestedAncientTreesRef.current,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'mountain_hotspring') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestMountainHotspringSpot(player.x, player.y)
                : null;
            renderMountainHotspringScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'tea_yard') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestTeaYardSpot(player.x, player.y)
                : null;
            renderTeaYardScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              freshTeaLeafCountRef.current,
              witheredTeaCountRef.current,
              finishedTeaCountRef.current,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'sea_market') {
            const hlSpot =
              !dialogueRef.current
                ? findNearestSeaMarketSpot(player.x, player.y)
                : null;
            renderSeaMarketScene(
              ctx,
              player,
              particlesRef.current,
              timeSec,
              cabin,
              hlSpot,
              suanniaoRef.current
            );
          } else if (sceneRef.current === 'pasture') {
            const pastureCheganVisible =
              pasturePhaseRef.current === 'entering' ||
              pasturePhaseRef.current === 'talking' ||
              pasturePhaseRef.current === 'chegan_leaving';
            renderPastureScene(
              ctx,
              player,
              particlesRef.current,
              nearPastureSpot,
              timeSec,
              cabin,
              fishingQteOpenRef.current,
              Object.keys(fishingDexRecordsRef.current).length,
              {
                naiba: pastureNaibaRef.current,
                chegan: pastureCheganRef.current,
                cheganVisible: pastureCheganVisible,
                cheganOpacity: pastureCheganAlphaRef.current,
                nearNaiba: nearPastureNaiba,
                dailyMilkAvailable:
                  pastureIntroDoneRef.current &&
                  lastMilkClaimDayRef.current !== cabin.dayCount,
              },
              isCowMissingFromPasture(missingCowQuestPhaseRef.current),
              missingCowQuestPhaseRef.current === 'completed',
              missingCowQuestPhaseRef.current === 'completed' &&
                lastPastureGiftDayRef.current !== cabin.dayCount
            );
          } else if (sceneRef.current === 'mountain_trail') {
            renderMountainTrailScene(
              ctx,
              player,
              particlesRef.current,
              nearMountainTrailSpot,
              timeSec,
              cabin,
              getQuestHighlightState(missingCowQuestPhaseRef.current),
              axeReforgePhaseRef.current === 'collecting' && !hasRiversideOreRef.current
            );
          } else if (sceneRef.current === 'mountain_valley') {
            renderMountainValleyScene(
              ctx,
              player,
              particlesRef.current,
              nearMountainValleySpot,
              timeSec,
              cabin,
              getQuestHighlightState(missingCowQuestPhaseRef.current)
            );
          } else if (sceneRef.current === 'wang_cabin') {
            renderWangCabinScene(
              ctx,
              player,
              wangCabinNpcRef.current,
              cabin,
              particlesRef.current,
              nearWangCabinSpot,
              nearWangNpc,
              timeSec
            );
          } else if (sceneRef.current === 'tea_cabin') {
            const cheganVisible =
              cheganPhaseRef.current === 'entering' ||
              cheganPhaseRef.current === 'waiting' ||
              cheganPhaseRef.current === 'talking' ||
              cheganPhaseRef.current === 'leaving' ||
              cheganPhaseRef.current === 'settled';
            const nearCheganNpc =
              !dialogueRef.current &&
              !shelfStorageOpenRef.current &&
              ((cheganPhaseRef.current === 'waiting' &&
                Math.hypot(player.x - cheganNpcRef.current.x, player.y - cheganNpcRef.current.y) <=
                  TEA_CABIN_CHEGAN_SPAWN.interactRadius) ||
                (cheganPhaseRef.current === 'settled' &&
                  Math.hypot(player.x - cheganNpcRef.current.x, player.y - cheganNpcRef.current.y) <=
                    TEA_CABIN_CHEGAN_SETTLED.interactRadius));
            renderTeaCabinScene(
              ctx,
              player,
              cabin,
              particlesRef.current,
              timeSec,
              nearTeaCabinWindow,
              nearTeaCabinStairs,
              nearTeaCabinClock,
              clockChimeTimerRef.current,
              nearTeaCabinFireplace,
              nearTeaCabinScreen,
              nearTeaCabinTable,
              nearTeaCabinMasterChair,
              nearTeaCabinPlant,
              nearTeaCabinShelf,
              {
                npc: cheganNpcRef.current,
                visible: cheganVisible,
                opacity: cheganLeaveAlphaRef.current,
                doorOpenProgress: cheganDoorOpenProgressRef.current,
                nearNpc: nearCheganNpc,
              },
              nearTeaCabinDoor,
              teaCabinDoorUnlockedRef.current,
              nearTeaCabinGramophone,
              teaTrackRef.current,
              nearTeaCabinBackDoor
            );
          } else if (sceneRef.current === 'tea_cabin_2f') {
            const catPoseProgress =
              catPoseDurationRef.current > 0
                ? Math.min(1, catPoseElapsedRef.current / catPoseDurationRef.current)
                : 0;
            renderTeaCabin2FScene(
              ctx,
              player,
              cabin,
              particlesRef.current,
              timeSec,
              nearTeaCabinStairs,
              nearTeaCabin2FReadingNook,
              nearTeaCabin2FClothesRack,
              nearTeaCabin2FWardrobe,
              nearTeaCabin2FMirror,
              nearTeaCabin2FCurtain,
              dressingCurtainProgressRef.current,
              mirrorGlintTimerRef.current,
              nearTeaCabin2FFloorLamp,
              nearTeaCabin2FNightstand,
              nearTeaCabin2FBed,
              catPoseRef.current,
              catPoseProgress,
              nearTeaCabin2FCat,
              nearTeaCabin2FCatTree,
              catTreeBatTimerRef.current,
              isSleepingInBedRef.current,
              windowCurtainProgressRef.current,
              nearTeaCabin2FWindowCurtain,
              nearTeaCabin2FNotebook,
              isSickInBedRef.current
            );
          } else {
            renderValleyScene(
              ctx,
              timeSec,
              valleyFlyoverStartedRef.current,
              valleyFlyoverTimeRef.current,
              cabin
            );
          }
          if (
            sceneRef.current !== 'dock' &&
            sceneRef.current !== 'deep_forest' &&
            sceneRef.current !== 'lake_island'
          ) {
            const isHiresScene = getSceneCanvasDimensions(sceneRef.current).width === HIRES_WIDTH;
            drawSuanniaoInScene(ctx, suanniaoRef.current, sceneRef.current, timeSec, isHiresScene);
          }
          if (
            missingCowQuestPhaseRef.current === 'cow_escorting' &&
            (sceneRef.current === 'mountain_valley' ||
              sceneRef.current === 'mountain_trail' ||
              sceneRef.current === 'street' ||
              sceneRef.current === 'street_east' ||
              sceneRef.current === 'pasture')
          ) {
            const isHiresScene = getSceneCanvasDimensions(sceneRef.current).width === HIRES_WIDTH;
            drawEscortCowInScene(ctx, escortCowRef.current, timeSec, isHiresScene);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    closeDialogue,
    enterScene,
    inspectTeaCabin2FCatTree,
    inspectTeaCabin2FNightstand,
    inspectTeaCabin2FNotebook,
    inspectTeaCabin2FReadingNook,
    inspectTeaCabinClock,
    toggleTeaCabinGramophone,
    inspectTeaCabinMasterChair,
    inspectTeaCabinPlant,
    inspectTeaCabinScreen,
    inspectTeaCabinTable,
    interactCourtyard,
    interactDeepForest,
    interactDock,
    interactLakeIsland,
    interactMountainTrail,
    interactMountainValley,
    interactPasture,
    interactPastureNaiba,
    interactSettledChegan,
    interactStreet,
    interactStreetEast,
    interactSuanniao,
    interactTeaCabin2FBed,
    interactTeaCabin2FCat,
    interactTeaCabin2FClothesRack,
    interactTeaCabin2FMirror,
    interactTeaCabin2FWardrobe,
    interactWangCabin,
    interactWangCoach,
    openTeaCabinShelf,
    rollDailyMilkSpoilage,
    spawnParticle,
    startCheganDialogue,
    startPastureArrivalDialogue,
    talkToNpc,
    toggleTeaCabin2FCurtain,
    toggleTeaCabin2FFloorLamp,
    toggleTeaCabin2FWindowCurtain,
    toggleTeaCabinFireplace,
    toggleTeaCabinWindow,
  ]);

  const getTileCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const tx = ((e.clientX - rect.left) / rect.width) * (VIRTUAL_WIDTH / TILE_SIZE);
    const ty = ((e.clientY - rect.top) / rect.height) * (VIRTUAL_HEIGHT / TILE_SIZE);
    return { tx, ty };
  };

  const isPointOnNpc = (tx: number, ty: number) => {
    const npc = npcRef.current;
    return tx >= npc.x - 0.65 && tx <= npc.x + 0.65 && ty >= npc.y - 1.5 && ty <= npc.y + 0.25;
  };

  const isPointOnCabinDoor = (tx: number, ty: number) => {
    return (
      doorUnlockedRef.current &&
      tx >= CABIN_DOOR.x - 1.0 &&
      tx <= CABIN_DOOR.x + 1.0 &&
      ty >= 10.25 &&
      ty <= 12.0
    );
  };

  const isPointOnTeaCabinWindow = (tx: number, ty: number) => {
    return tx >= 2.25 && tx <= 5.75 && ty >= 0.2 && ty <= 2.35;
  };

  const isPointOnTeaCabinStairs = (tx: number, ty: number) => {
    return tx >= 1.0 && tx <= 3.35 && ty >= 7.0 && ty <= 10.85;
  };

  const isPointOnTeaCabinClock = (tx: number, ty: number) => {
    return tx >= 13.3 && tx <= 14.85 && ty >= 0.55 && ty <= 2.85;
  };

  const isPointOnTeaCabinGramophone = (tx: number, ty: number) => {
    return tx >= 13.65 && tx <= 14.95 && ty >= 4.2 && ty <= 6.55;
  };

  const isPointOnTeaCabinFireplace = (tx: number, ty: number) => {
    return tx >= 9.7 && tx <= 12.75 && ty >= 0.25 && ty <= 2.9;
  };

  const isPointOnTeaCabinShelf = (tx: number, ty: number) => {
    return tx >= 6.4 && tx <= 9.0 && ty >= 0.25 && ty <= 2.85;
  };

  const isPointOnTeaCabinTable = (tx: number, ty: number) => {
    return tx >= 11.85 && tx <= 13.65 && ty >= 7.85 && ty <= 9.2;
  };

  const isPointOnTeaCabin2FReadingNook = (tx: number, ty: number) => {
    return tx >= 1.15 && tx <= 3.75 && ty >= 0.7 && ty <= 4.35;
  };

  const isPointOnTeaCabin2FNotebook = (tx: number, ty: number) => {
    return tx >= 2.25 && tx <= 3.40 && ty >= 4.40 && ty <= 5.45;
  };

  const isPointOnTeaCabin2FCatTree = (tx: number, ty: number) => {
    return tx >= 3.82 && tx <= 5.58 && ty >= 0.65 && ty <= 3.05;
  };

  const isPointOnTeaCabin2FCat = (tx: number, ty: number) => {
    if (performance.now() < catCooldownUntilRef.current) {
      return false;
    }
    const catOnTree =
      catPoseRef.current === 'climbing' &&
      catPoseElapsedRef.current > 0.08 * catPoseDurationRef.current &&
      catPoseElapsedRef.current < 0.92 * catPoseDurationRef.current;
    if (catOnTree) {
      return tx >= 3.9 && tx <= 5.15 && ty >= 0.25 && ty <= 1.85;
    }
    return tx >= 3.78 && tx <= 4.78 && ty >= 2.85 && ty <= 4.18;
  };

  const isPointOnTeaCabin2FFloorLamp = (tx: number, ty: number) => {
    return tx >= 10.0 && tx <= 10.85 && ty >= 0.65 && ty <= 2.95;
  };

  const isPointOnTeaCabin2FNightstand = (tx: number, ty: number) => {
    return tx >= 10.85 && tx <= 11.88 && ty >= 1.35 && ty <= 2.95;
  };

  const isPointOnTeaCabin2FBed = (tx: number, ty: number) => {
    return tx >= 11.95 && tx <= 14.85 && ty >= 0.8 && ty <= 4.15;
  };

  const isPointOnTeaCabin2FClothesRack = (tx: number, ty: number) => {
    return tx >= 9.2 && tx <= 10.65 && ty >= 5.2 && ty <= 7.5;
  };

  const isPointOnTeaCabin2FWardrobe = (tx: number, ty: number) => {
    return tx >= 10.7 && tx <= 12.65 && ty >= 4.8 && ty <= 7.45;
  };

  const isPointOnTeaCabin2FMirror = (tx: number, ty: number) => {
    return tx >= 9.5 && tx <= 10.55 && ty >= 7.65 && ty <= 9.9;
  };

  const isPointOnTeaCabin2FCurtain = (tx: number, ty: number) => {
    if (cabinRef.current.dressingCurtainClosed) {
      return tx >= 12.75 && tx <= 14.95 && ty >= 7.3 && ty <= 9.85;
    }
    const onTopRail = tx >= 12.75 && tx <= 14.95 && ty >= 7.3 && ty <= 8.35;
    const onLeftPanel = tx >= 12.75 && tx <= 13.35 && ty >= 7.3 && ty <= 9.85;
    const onRightPanel = tx >= 14.35 && tx <= 14.95 && ty >= 7.3 && ty <= 9.85;
    return onTopRail || onLeftPanel || onRightPanel;
  };

  const isPointOnTeaCabin2FWindowCurtain = (tx: number, ty: number) => {
    return tx >= 6.2 && tx <= 9.8 && ty >= 0.1 && ty <= 2.35;
  };

  const getTeaCabinClickedPlant = (tx: number, ty: number): TeaCabinPlantId | null => {
    const pxX = tx * TILE_SIZE;
    const pxY = ty * TILE_SIZE;
    for (let i = TEA_CABIN_PLANTS.length - 1; i >= 0; i--) {
      const p = TEA_CABIN_PLANTS[i];
      const halfW = p.id === 'orchid' ? 8 : 7;
      const topH = p.id === 'bamboo' ? 35 : p.id === 'camellia' ? 23 : 21;
      if (pxX >= p.cx - halfW && pxX <= p.cx + halfW && pxY >= p.baseY - topH && pxY <= p.baseY + 2) {
        return p.id;
      }
    }
    return null;
  };

  const isPointOnTeaCabinChegan = (tx: number, ty: number) => {
    if (cheganPhaseRef.current !== 'waiting' && cheganPhaseRef.current !== 'settled') {
      return false;
    }
    const chegan = cheganNpcRef.current;
    return (
      tx >= chegan.x - 0.65 &&
      tx <= chegan.x + 0.65 &&
      ty >= chegan.y - 1.5 &&
      ty <= chegan.y + 0.25
    );
  };

  const isPointOnPastureNaiba = (tx: number, ty: number) => {
    if (pasturePhaseRef.current === 'entering' || pasturePhaseRef.current === 'talking') {
      return false;
    }
    const naiba = pastureNaibaRef.current;
    return (
      tx >= naiba.x - 0.65 &&
      tx <= naiba.x + 0.65 &&
      ty >= naiba.y - 1.5 &&
      ty <= naiba.y + 0.25
    );
  };

  const isPointOnTeaCabinDoor = (tx: number, ty: number) => {
    return (
      teaCabinDoorUnlockedRef.current &&
      cheganPhaseRef.current !== 'entering' &&
      cheganPhaseRef.current !== 'talking' &&
      tx >= CABIN_DOOR.x - 1.0 &&
      tx <= CABIN_DOOR.x + 1.0 &&
      ty >= 10.25 &&
      ty <= 12.0
    );
  };

  const isPointOnTeaCabinBackDoor = (tx: number, ty: number) => {
    return (
      teaCabinDoorUnlockedRef.current &&
      cheganPhaseRef.current !== 'entering' &&
      cheganPhaseRef.current !== 'talking' &&
      tx >= 0.0 &&
      tx <= 1.75 &&
      ty >= 4.35 &&
      ty <= 6.55
    );
  };

  const getCourtyardClickedSpot = (tx: number, ty: number): CourtyardInteractId | null => {
    if (tx >= 7.1 && tx <= 8.9 && ty >= 1.9 && ty <= 3.55) return 'cabin_door';
    if (tx >= 3.6 && tx <= 4.8 && ty >= 4.4 && ty <= 6.2) return 'stone_lantern';
    if (tx >= 11.4 && tx <= 12.8 && ty >= 5.5 && ty <= 7.2) return 'red_butterfly';
    if (tx >= 6.7 && tx <= 9.3 && ty >= 10.3 && ty <= 11.9) return 'south_gate';
    return null;
  };

  const getStreetClickedSpot = (tx: number, ty: number): StreetInteractId | null => {
    if (tx >= 0.0 && tx <= 2.0 && ty >= 4.4 && ty <= 9.2) return 'west_mountain';
    if (tx >= 3.7 && tx <= 5.3 && ty >= 1.7 && ty <= 3.65) return 'tea_cabin_door';
    if (tx >= 6.0 && tx <= 7.2 && ty >= 2.8 && ty <= 3.9) return 'milk_crate';
    if (tx >= 1.5 && tx <= 2.85 && ty >= 7.65 && ty <= 9.35) return 'street_sign';
    if (tx >= 10.3 && tx <= 15.2 && ty >= 1.2 && ty <= 3.6) return 'bakery_shop';
    if (tx >= 14.0 && tx <= 16.0 && ty >= 4.4 && ty <= 9.2) return 'east_street';
    return null;
  };

  const getSeaMarketClickedSpot = (tx: number, ty: number): SeaMarketInteractId | null => {
    if (tx >= 7.0 && tx <= 9.0 && ty >= 9.6 && ty <= 11.8) return 'return_dock';
    if (tx >= 2.4 && tx <= 6.0 && ty >= 3.4 && ty <= 6.0) return 'spice_stall';
    if (tx >= 10.0 && tx <= 13.6 && ty >= 3.4 && ty <= 6.0) return 'teaware_stall';
    return null;
  };

  const getTeaYardClickedSpot = (tx: number, ty: number): TeaYardInteractId | null => {
    if (tx >= 7.0 && tx <= 9.0 && ty >= 10.2 && ty <= 12.0) return 'exit_tea_cabin';
    if (tx >= 2.2 && tx <= 5.6 && ty >= 4.0 && ty <= 7.0) return 'bamboo_trays';
    if (tx >= 6.8 && tx <= 9.2 && ty >= 3.0 && ty <= 5.0) return 'roasting_wok';
    if (tx >= 10.6 && tx <= 13.6 && ty >= 4.2 && ty <= 6.6) return 'winnowing_mill';
    return null;
  };

  const getMountainHotspringClickedSpot = (
    tx: number,
    ty: number
  ): MountainHotspringInteractId | null => {
    if (tx >= 7.0 && tx <= 9.0 && ty >= 10.2 && ty <= 12.0) return 'exit_mountain_valley';
    if (tx >= 5.0 && tx <= 11.0 && ty >= 3.2 && ty <= 7.2) return 'hotspring_pool';
    if (tx >= 11.8 && tx <= 14.0 && ty >= 4.4 && ty <= 6.2) return 'towel_rack';
    return null;
  };

  const getAncientTeaRuinsClickedSpot = (
    tx: number,
    ty: number
  ): AncientTeaRuinsInteractId | null => {
    if (tx >= 14.0 && tx <= 16.0 && ty >= 4.8 && ty <= 8.8) return 'east_deep_forest';
    if (tx >= 7.0 && tx <= 9.0 && ty >= 2.6 && ty <= 4.8) return 'tea_master_stele';
    if (tx >= 2.6 && tx <= 4.8 && ty >= 3.4 && ty <= 5.8) return 'ancient_tea_tree_1';
    if (tx >= 3.4 && tx <= 5.6 && ty >= 7.0 && ty <= 9.4) return 'ancient_tea_tree_2';
    return null;
  };

  const getLighthouseIslandClickedSpot = (
    tx: number,
    ty: number
  ): LighthouseIslandInteractId | null => {
    if (tx >= 7.0 && tx <= 9.0 && ty >= 9.6 && ty <= 11.5) return 'return_lake_island';
    if (tx >= 6.6 && tx <= 9.4 && ty >= 1.5 && ty <= 4.4) return 'lighthouse_tower';
    if (tx >= 5.2 && tx <= 6.8 && ty >= 3.6 && ty <= 5.4) return 'spiral_steps';
    if (tx >= 2.2 && tx <= 4.5 && ty >= 2.4 && ty <= 5.0) return 'sea_cliff';
    if (tx >= 11.0 && tx <= 13.8 && ty >= 6.0 && ty <= 8.4) return 'bay_fishing_spot';
    return null;
  };

  const getBakeryWorkshopClickedSpot = (
    tx: number,
    ty: number
  ): BakeryWorkshopInteractId | null => {
    if (tx >= 7.0 && tx <= 9.0 && ty >= 10.6 && ty <= 12.0) return 'exit_street';
    if (tx >= 6.2 && tx <= 9.8 && ty >= 2.4 && ty <= 4.8) return 'baking_oven';
    if (tx >= 2.0 && tx <= 5.6 && ty >= 5.4 && ty <= 7.8) return 'mixing_table';
    if (tx >= 10.4 && tx <= 14.0 && ty >= 5.4 && ty <= 7.8) return 'pastry_counter';
    return null;
  };

  const getTownBookstoreClickedSpot = (
    tx: number,
    ty: number
  ): TownBookstoreInteractId | null => {
    if (tx >= 7.0 && tx <= 9.0 && ty >= 10.6 && ty <= 12.0) return 'exit_street_east';
    if (tx >= 6.8 && tx <= 9.2 && ty >= 3.2 && ty <= 5.0) return 'town_chronicle';
    if (tx >= 2.4 && tx <= 5.4 && ty >= 4.4 && ty <= 6.6) return 'local_almanac';
    if (tx >= 10.6 && tx <= 13.6 && ty >= 4.4 && ty <= 6.6) return 'maritime_log';
    return null;
  };

  const getFlowerGreenhouseClickedSpot = (
    tx: number,
    ty: number
  ): FlowerGreenhouseInteractId | null => {
    if (tx >= 7.0 && tx <= 9.0 && ty >= 10.6 && ty <= 12.0) return 'exit_street_east';
    if (tx >= 6.7 && tx <= 9.3 && ty >= 2.6 && ty <= 4.6) return 'watering_station';
    if (tx >= 1.8 && tx <= 5.2 && ty >= 3.6 && ty <= 5.6) return 'camellia_spring';
    if (tx >= 1.8 && tx <= 5.2 && ty >= 5.7 && ty <= 7.6) return 'camellia_summer';
    if (tx >= 6.3 && tx <= 8.0 && ty >= 6.1 && ty <= 8.2) return 'camellia_autumn';
    if (tx >= 8.0 && tx <= 9.7 && ty >= 6.1 && ty <= 8.2) return 'camellia_winter';
    if (tx >= 10.8 && tx <= 14.2 && ty >= 3.6 && ty <= 5.6) return 'herb_mint';
    if (tx >= 10.8 && tx <= 14.2 && ty >= 5.7 && ty <= 7.6) return 'herb_rosemary';
    return null;
  };

  const getStreetEastClickedSpot = (tx: number, ty: number): StreetEastInteractId | null => {
    if (tx >= 0.0 && tx <= 2.0 && ty >= 4.4 && ty <= 9.2) return 'west_street';
    if (tx >= 14.0 && tx <= 16.0 && ty >= 4.4 && ty <= 9.2) return 'east_dock';
    if (tx >= 2.2 && tx <= 5.3 && ty >= 1.8 && ty <= 4.1) return 'flower_stall';
    if (tx >= 5.3 && tx <= 6.8 && ty >= 1.6 && ty <= 4.1) return 'enter_greenhouse';
    if (
      (tx >= 14.35 && tx <= 15.6 && ty >= 1.4 && ty <= 4.1) ||
      (tx >= 12.0 && tx <= 14.35 && ty >= 1.1 && ty <= 2.5)
    ) {
      return 'enter_bookstore';
    }
    if (tx >= 7.8 && tx <= 10.7 && ty >= 2.4 && ty <= 4.6) return 'fountain';
    if (tx >= 12.2 && tx <= 14.35 && ty >= 2.5 && ty <= 4.1) return 'postbox';
    if (tx >= 6.8 && tx <= 9.2 && ty >= 9.6 && ty <= 12.0) return 'south_pasture';
    return null;
  };

  const getPastureClickedSpot = (tx: number, ty: number): PastureInteractId | null => {
    if (tx >= 6.8 && tx <= 9.2 && ty >= 0.0 && ty <= 3.1) return 'north_street';
    if (tx >= 1.1 && tx <= 5.5 && ty >= 0.8 && ty <= 4.15) return 'barn_door';
    if (tx >= 5.6 && tx <= 6.85 && ty >= 2.8 && ty <= 4.1) return 'milk_cans';
    if (
      missingCowQuestPhaseRef.current === 'completed' &&
      tx >= 9.4 &&
      tx <= 10.7 &&
      ty >= 3.7 &&
      ty <= 4.9
    ) {
      return 'gift_basket';
    }
    if (tx >= 10.6 && tx <= 14.5 && ty >= 2.9 && ty <= 4.5) return 'hay_bales';
    if (tx >= 1.4 && tx <= 4.8 && ty >= 8.2 && ty <= 10.3) return 'fishing_pond';
    if (tx >= 6.0 && tx <= 7.65 && ty >= 8.35 && ty <= 10.05) return 'fishing_board';
    if (tx >= 12.6 && tx <= 15.0 && ty >= 4.4 && ty <= 6.8) return 'chicken_coop';
    if (tx >= 12.6 && tx <= 15.0 && ty >= 7.2 && ty <= 9.6) return 'beehive_box';
    if (
      (tx >= 4.2 && tx <= 6.2 && ty >= 6.3 && ty <= 7.8) ||
      (tx >= 10.5 && tx <= 12.3 && ty >= 6.8 && ty <= 8.2)
    ) {
      return 'dairy_cow';
    }
    return null;
  };

  const getMountainTrailClickedSpot = (tx: number, ty: number): MountainTrailInteractId | null => {
    if (tx >= 14.0 && tx <= 16.0 && ty >= 4.4 && ty <= 9.2) return 'east_street';
    if (tx >= 2.0 && tx <= 4.5 && ty >= 0.0 && ty <= 3.6) return 'north_valley';
    if (tx >= 7.3 && tx <= 9.5 && ty >= 5.6 && ty <= 7.8) return 'stream_bridge';
    if (tx >= 10.7 && tx <= 12.6 && ty >= 2.3 && ty <= 4.4) return 'mountain_shrine';
    if (tx >= 3.7 && tx <= 6.3 && ty >= 5.2 && ty <= 7.6) return 'trail_tracks';
    if (
      axeReforgePhaseRef.current === 'collecting' &&
      !hasRiversideOreRef.current &&
      tx >= 8.9 &&
      tx <= 10.6 &&
      ty >= 7.6 &&
      ty <= 9.3
    ) {
      return 'riverside_ore';
    }
    return null;
  };

  const getMountainValleyClickedSpot = (tx: number, ty: number): MountainValleyInteractId | null => {
    if (tx >= 6.8 && tx <= 9.2 && ty >= 10.0 && ty <= 12.0) return 'south_trail';
    if (tx >= 0.0 && tx <= 1.8 && ty >= 5.2 && ty <= 9.6) return 'west_deep_forest';
    if (tx >= 12.7 && tx <= 14.5 && ty >= 3.4 && ty <= 5.4) return 'north_hotspring';
    if (tx >= 7.0 && tx <= 9.0 && ty >= 2.5 && ty <= 5.65) return 'wang_cabin_door';
    if (tx >= 3.0 && tx <= 4.8 && ty >= 4.2 && ty <= 5.6) return 'firewood_pile';
    if (tx >= 11.0 && tx <= 12.5 && ty >= 3.9 && ty <= 5.75) return 'mail_lantern_post';
    if (tx >= 12.1 && tx <= 15.1 && ty >= 7.0 && ty <= 8.7) return 'valley_overlook';
    if (
      getQuestHighlightState(missingCowQuestPhaseRef.current) &&
      tx >= 3.4 &&
      tx <= 5.6 &&
      ty >= 6.4 &&
      ty <= 8.4
    ) {
      return 'valley_tracks';
    }
    return null;
  };

  const getWangCabinClickedSpot = (tx: number, ty: number): WangCabinInteractId | null => {
    if (tx >= 7.1 && tx <= 8.9 && ty >= 10.4 && ty <= 12.0) return 'south_door';
    if (tx >= 1.8 && tx <= 4.3 && ty >= 0.8 && ty <= 3.25) return 'woodstove';
    if (tx >= 6.9 && tx <= 9.1 && ty >= 0.5 && ty <= 2.2) return 'mountain_window';
    if (tx >= 10.4 && tx <= 12.9 && ty >= 3.1 && ty <= 5.0) return 'map_desk';
    if (tx >= 12.8 && tx <= 14.8 && ty >= 0.7 && ty <= 3.0) return 'gear_rack';
    if (tx >= 1.4 && tx <= 3.5 && ty >= 7.3 && ty <= 9.5) return 'bunk_bed';
    return null;
  };

  const isPointOnWangNpc = (tx: number, ty: number) => {
    const wang = wangCabinNpcRef.current;
    return tx >= wang.x - 0.65 && tx <= wang.x + 0.65 && ty >= wang.y - 1.5 && ty <= wang.y + 0.25;
  };

  const getDockClickedSpot = (tx: number, ty: number): DockInteractId | null => {
    if (tx >= 0.0 && tx <= 1.8 && ty >= 4.8 && ty <= 8.8) return 'west_street_east';
    if (tx >= 2.3 && tx <= 5.6 && ty >= 7.3 && ty <= 9.8) return 'repair_boat';
    if (
      isJiaozhuDockDay(cabinRef.current.dayCount) &&
      tx >= 7.3 &&
      tx <= 9.0 &&
      ty >= 4.3 &&
      ty <= 6.2
    ) {
      return 'jiaozhu_npc';
    }
    if (tx >= 9.0 && tx <= 10.5 && ty >= 4.8 && ty <= 6.8) return 'fishing_lantern';
    if (tx >= 12.2 && tx <= 14.5 && ty >= 5.2 && ty <= 7.8) return 'dock_fishing_spot';
    if (
      lastBottleDayRef.current !== cabinRef.current.dayCount &&
      tx >= 5.6 &&
      tx <= 7.3 &&
      ty >= 8.4 &&
      ty <= 10.4
    ) {
      return 'drift_bottle';
    }
    return null;
  };

  const getDeepForestClickedSpot = (tx: number, ty: number): DeepForestInteractId | null => {
    if (tx >= 14.2 && tx <= 16.0 && ty >= 4.8 && ty <= 8.8) return 'east_valley';
    if (tx >= 0.0 && tx <= 1.8 && ty >= 4.8 && ty <= 8.8) return 'west_tea_ruins';
    if (getQuestHighlightState(missingCowQuestPhaseRef.current)) {
      if (tx >= 11.6 && tx <= 13.6 && ty >= 6.2 && ty <= 8.0) return 'forest_tracks';
      if (tx >= 5.4 && tx <= 7.4 && ty >= 6.8 && ty <= 8.6) return 'missing_cow';
    }
    if (!choppedTreeIdsRef.current.includes('pine_tree_1') && tx >= 3.0 && tx <= 5.2 && ty >= 2.2 && ty <= 5.8) {
      return 'pine_tree_1';
    }
    if (!choppedTreeIdsRef.current.includes('pine_tree_2') && tx >= 7.0 && tx <= 9.2 && ty >= 1.8 && ty <= 5.4) {
      return 'pine_tree_2';
    }
    if (!choppedTreeIdsRef.current.includes('pine_tree_3') && tx >= 10.2 && tx <= 12.4 && ty >= 4.4 && ty <= 8.0) {
      return 'pine_tree_3';
    }
    if (
      axeReforgePhaseRef.current === 'collecting' &&
      !hasDeepHardwoodRef.current &&
      tx >= 1.9 &&
      tx <= 3.7 &&
      ty >= 7.3 &&
      ty <= 9.0
    ) {
      return 'deep_hardwood';
    }
    return null;
  };

  const getLakeIslandClickedSpot = (tx: number, ty: number): LakeIslandInteractId | null => {
    if (tx >= 6.8 && tx <= 9.2 && ty >= 8.6 && ty <= 11.2) return 'return_dock';
    if (tx >= 6.2 && tx <= 9.8 && ty >= 2.2 && ty <= 5.6) return 'island_pavilion';
    if (tx >= 10.8 && tx <= 12.3 && ty >= 4.5 && ty <= 6.8) return 'island_lantern';
    if (tx >= 6.8 && tx <= 9.2 && ty >= 1.5 && ty <= 3.6) return 'north_boat';
    return null;
  };

  const isPointOnSuanniao = (tx: number, ty: number) => {
    const sn = suanniaoRef.current;
    if (!sn.adopted || sceneRef.current === 'valley') return false;
    if (!sn.following && sceneRef.current !== 'tea_cabin_2f') return false;
    return tx >= sn.x - 0.55 && tx <= sn.x + 0.55 && ty >= sn.y - 0.85 && ty <= sn.y + 0.35;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (
      isTransitioningRef.current ||
      shelfStorageOpenRef.current ||
      fishingQteOpenRef.current ||
      fishingDexOpenRef.current ||
      milkBoxOpenRef.current ||
      jiaozhuTradeOpenRef.current ||
      choppingTreeIdRef.current !== null ||
      suanniaoMenuOpenRef.current
    )
      return;
    if (dialogue) {
      advanceDialogue();
      return;
    }
    if (isSickInBedRef.current) {
      const sickCoords = getTileCoords(e);
      if (sickCoords && isPointOnTeaCabin2FBed(sickCoords.tx, sickCoords.ty)) {
        advanceSickBedRestStory();
      } else {
        showCannotLeaveBedNotice();
      }
      return;
    }
    if (isSleepingInBedRef.current) return;
    const coords = getTileCoords(e);
    if (!coords) return;

    const player = playerRef.current;

    if (sceneRef.current === 'cabin') {
      const npc = npcRef.current;
      if (isPointOnNpc(coords.tx, coords.ty)) {
        pendingExitDoorRef.current = false;
        const dist = Math.hypot(player.x - npc.x, player.y - npc.y);
        if (dist <= NPC_INTERACT_RADIUS) {
          talkToNpc();
        } else {
          player.targetX = npc.x;
          player.targetY = npc.y + 0.95;
          pendingTalkRef.current = true;
        }
        return;
      }

      if (isPointOnCabinDoor(coords.tx, coords.ty)) {
        pendingTalkRef.current = false;
        const dist = Math.hypot(
          player.x - CABIN_DOOR.interactX,
          player.y - CABIN_DOOR.interactY
        );
        if (dist <= CABIN_DOOR.interactRadius) {
          enterScene('courtyard');
        } else {
          player.targetX = CABIN_DOOR.interactX;
          player.targetY = CABIN_DOOR.interactY;
          pendingExitDoorRef.current = true;
        }
        return;
      }

      pendingTalkRef.current = false;
      pendingExitDoorRef.current = false;
      player.targetX = Math.max(1.25, Math.min(14.75, coords.tx));
      player.targetY = Math.max(2.5, Math.min(10.65, coords.ty));
      return;
    }

    if (sceneRef.current === 'valley') {
      return;
    }

    if (sceneRef.current === 'tea_cabin') {
      if (cheganPhaseRef.current === 'entering') return;
      if (isPointOnTeaCabinDoor(coords.tx, coords.ty)) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingTeaTableRef.current = false;
        pendingCheganTalkRef.current = false;
        pendingTeaCabinBackDoorRef.current = false;
        pendingPlantRef.current = null;
        const dist = Math.hypot(
          player.x - CABIN_DOOR.interactX,
          player.y - CABIN_DOOR.interactY
        );
        if (dist <= CABIN_DOOR.interactRadius) {
          enterScene('street');
        } else {
          player.targetX = CABIN_DOOR.interactX;
          player.targetY = CABIN_DOOR.interactY;
          pendingTeaCabinDoorRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinBackDoor(coords.tx, coords.ty)) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingTeaTableRef.current = false;
        pendingCheganTalkRef.current = false;
        pendingTeaCabinDoorRef.current = false;
        pendingPlantRef.current = null;
        const dist = Math.hypot(
          player.x - TEA_CABIN_BACK_DOOR.interactX,
          player.y - TEA_CABIN_BACK_DOOR.interactY
        );
        if (dist <= TEA_CABIN_BACK_DOOR.interactRadius) {
          enterScene('tea_yard');
        } else {
          player.targetX = TEA_CABIN_BACK_DOOR.interactX;
          player.targetY = TEA_CABIN_BACK_DOOR.interactY;
          pendingTeaCabinBackDoorRef.current = true;
        }
        return;
      }
      pendingTeaCabinDoorRef.current = false;
      pendingTeaCabinBackDoorRef.current = false;
      if (isPointOnTeaCabinChegan(coords.tx, coords.ty)) {
        pendingTeaCabinDoorRef.current = false;
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingTeaTableRef.current = false;
        pendingPlantRef.current = null;
        const dist = Math.hypot(
          player.x - cheganNpcRef.current.x,
          player.y - cheganNpcRef.current.y
        );
        if (cheganPhaseRef.current === 'settled') {
          if (dist <= TEA_CABIN_CHEGAN_SETTLED.interactRadius) {
            interactSettledChegan();
          } else {
            player.targetX = TEA_CABIN_CHEGAN_SETTLED.meetX;
            player.targetY = TEA_CABIN_CHEGAN_SETTLED.meetY;
            pendingCheganTalkRef.current = true;
          }
        } else if (dist <= TEA_CABIN_CHEGAN_SPAWN.interactRadius) {
          startCheganDialogue();
        } else {
          player.targetX = TEA_CABIN_CHEGAN_SPAWN.playerMeetX;
          player.targetY = TEA_CABIN_CHEGAN_SPAWN.playerMeetY;
          pendingCheganTalkRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinStairs(coords.tx, coords.ty)) {
        pendingWindowRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        const dist = Math.hypot(
          player.x - TEA_CABIN_STAIRS.interactX,
          player.y - TEA_CABIN_STAIRS.interactY
        );
        if (dist <= TEA_CABIN_STAIRS.interactRadius) {
          enterScene('tea_cabin_2f');
        } else {
          player.targetX = TEA_CABIN_STAIRS.interactX;
          player.targetY = TEA_CABIN_STAIRS.interactY;
          pendingStairsRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinShelf(coords.tx, coords.ty)) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingTeaTableRef.current = false;
        pendingPlantRef.current = null;
        const dist = Math.hypot(
          player.x - TEA_CABIN_SHELF.interactX,
          player.y - TEA_CABIN_SHELF.interactY
        );
        if (dist <= TEA_CABIN_SHELF.interactRadius) {
          openTeaCabinShelf();
        } else {
          player.targetX = TEA_CABIN_SHELF.interactX;
          player.targetY = TEA_CABIN_SHELF.interactY;
          pendingShelfRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinFireplace(coords.tx, coords.ty)) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingShelfRef.current = false;
        const dist = Math.hypot(
          player.x - TEA_CABIN_FIREPLACE.interactX,
          player.y - TEA_CABIN_FIREPLACE.interactY
        );
        if (dist <= TEA_CABIN_FIREPLACE.interactRadius) {
          toggleTeaCabinFireplace();
        } else {
          player.targetX = TEA_CABIN_FIREPLACE.interactX;
          player.targetY = TEA_CABIN_FIREPLACE.interactY;
          pendingFireplaceRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinClock(coords.tx, coords.ty)) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingGramophoneRef.current = false;
        const dist = Math.hypot(
          player.x - TEA_CABIN_CLOCK.interactX,
          player.y - TEA_CABIN_CLOCK.interactY
        );
        if (dist <= TEA_CABIN_CLOCK.interactRadius) {
          inspectTeaCabinClock();
        } else {
          player.targetX = TEA_CABIN_CLOCK.interactX;
          player.targetY = TEA_CABIN_CLOCK.interactY;
          pendingClockRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinGramophone(coords.tx, coords.ty)) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        const dist = Math.hypot(
          player.x - TEA_CABIN_GRAMOPHONE.interactX,
          player.y - TEA_CABIN_GRAMOPHONE.interactY
        );
        if (dist <= TEA_CABIN_GRAMOPHONE.interactRadius) {
          toggleTeaCabinGramophone();
        } else {
          player.targetX = TEA_CABIN_GRAMOPHONE.interactX;
          player.targetY = TEA_CABIN_GRAMOPHONE.interactY;
          pendingGramophoneRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinWindow(coords.tx, coords.ty)) {
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        const dist = Math.hypot(
          player.x - TEA_CABIN_WINDOW.interactX,
          player.y - TEA_CABIN_WINDOW.interactY
        );
        if (dist <= TEA_CABIN_WINDOW.interactRadius) {
          toggleTeaCabinWindow();
        } else {
          player.targetX = TEA_CABIN_WINDOW.interactX;
          player.targetY = TEA_CABIN_WINDOW.interactY;
          pendingWindowRef.current = true;
        }
        return;
      }
      if (
        isPointOnTeaCabinTable(coords.tx, coords.ty) &&
        performance.now() >= teaCooldownUntilRef.current
      ) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingPlantRef.current = null;
        const dist = Math.hypot(
          player.x - TEA_CABIN_TEA_SET.table.interactX,
          player.y - TEA_CABIN_TEA_SET.table.interactY
        );
        if (dist <= TEA_CABIN_TEA_SET.table.interactRadius) {
          inspectTeaCabinTable();
        } else {
          player.targetX = TEA_CABIN_TEA_SET.table.interactX;
          player.targetY = TEA_CABIN_TEA_SET.table.interactY;
          pendingTeaTableRef.current = true;
        }
        return;
      }
      const clickedPlantId = getTeaCabinClickedPlant(coords.tx, coords.ty);
      if (clickedPlantId) {
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingTeaTableRef.current = false;
        const plant = TEA_CABIN_PLANTS.find((p) => p.id === clickedPlantId);
        if (plant) {
          const dist = Math.hypot(player.x - plant.interactX, player.y - plant.interactY);
          if (dist <= plant.interactRadius) {
            inspectTeaCabinPlant(clickedPlantId);
          } else {
            player.targetX = plant.interactX;
            player.targetY = plant.interactY;
            pendingPlantRef.current = clickedPlantId;
          }
          return;
        }
      }
      pendingWindowRef.current = false;
      pendingStairsRef.current = false;
      pendingClockRef.current = false;
      pendingFireplaceRef.current = false;
      pendingShelfRef.current = false;
      pendingTeaTableRef.current = false;
      pendingCheganTalkRef.current = false;
      pendingTeaCabinDoorRef.current = false;
      pendingTeaCabinBackDoorRef.current = false;
      pendingPlantRef.current = null;
      player.targetX = Math.max(1.25, Math.min(14.75, coords.tx));
      player.targetY = Math.max(2.5, Math.min(10.65, coords.ty));
      return;
    }

    if (sceneRef.current === 'tea_cabin_2f') {
      const clear2FPending = () => {
        pendingStairsRef.current = false;
        pendingReadingNookRef.current = false;
        pendingNotebookRef.current = false;
        pendingClothesRackRef.current = false;
        pendingWardrobeRef.current = false;
        pendingMirrorRef.current = false;
        pendingCurtainRef.current = false;
        pendingWindowCurtainRef.current = false;
        pendingFloorLampRef.current = false;
        pendingNightstandRef.current = false;
        pendingBedRef.current = false;
        pendingCatRef.current = false;
        pendingCatTreeRef.current = false;
      };
      if (isPointOnTeaCabin2FWindowCurtain(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_WINDOW_CURTAIN.interactX,
          player.y - TEA_CABIN_2F_WINDOW_CURTAIN.interactY
        );
        if (dist <= TEA_CABIN_2F_WINDOW_CURTAIN.interactRadius) {
          toggleTeaCabin2FWindowCurtain();
        } else {
          player.targetX = TEA_CABIN_2F_WINDOW_CURTAIN.interactX;
          player.targetY = TEA_CABIN_2F_WINDOW_CURTAIN.interactY;
          pendingWindowCurtainRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabinStairs(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_STAIRS.interactX,
          player.y - TEA_CABIN_STAIRS.interactY
        );
        if (dist <= TEA_CABIN_STAIRS.interactRadius) {
          enterScene('tea_cabin');
        } else {
          player.targetX = TEA_CABIN_STAIRS.interactX;
          player.targetY = TEA_CABIN_STAIRS.interactY;
          pendingStairsRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FCat(coords.tx, coords.ty)) {
        clear2FPending();
        const catOnTree =
          catPoseRef.current === 'climbing' &&
          catPoseElapsedRef.current > 0.08 * catPoseDurationRef.current &&
          catPoseElapsedRef.current < 0.92 * catPoseDurationRef.current;
        const targetX = catOnTree ? TEA_CABIN_2F_CAT.climbInteractX : TEA_CABIN_2F_CAT.interactX;
        const targetY = catOnTree ? TEA_CABIN_2F_CAT.climbInteractY : TEA_CABIN_2F_CAT.interactY;
        const dist = Math.hypot(player.x - targetX, player.y - targetY);
        if (dist <= TEA_CABIN_2F_CAT.interactRadius) {
          interactTeaCabin2FCat();
        } else {
          player.targetX = targetX;
          player.targetY = targetY;
          pendingCatRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FCatTree(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_CAT_TREE.interactX,
          player.y - TEA_CABIN_2F_CAT_TREE.interactY
        );
        if (dist <= TEA_CABIN_2F_CAT_TREE.interactRadius) {
          inspectTeaCabin2FCatTree();
        } else {
          player.targetX = TEA_CABIN_2F_CAT_TREE.interactX;
          player.targetY = TEA_CABIN_2F_CAT_TREE.interactY;
          pendingCatTreeRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FNotebook(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_NOTEBOOK.interactX,
          player.y - TEA_CABIN_2F_NOTEBOOK.interactY
        );
        if (dist <= TEA_CABIN_2F_NOTEBOOK.interactRadius) {
          inspectTeaCabin2FNotebook();
        } else {
          player.targetX = TEA_CABIN_2F_NOTEBOOK.interactX;
          player.targetY = TEA_CABIN_2F_NOTEBOOK.interactY;
          pendingNotebookRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FReadingNook(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_READING_NOOK.interactX,
          player.y - TEA_CABIN_2F_READING_NOOK.interactY
        );
        if (dist <= TEA_CABIN_2F_READING_NOOK.interactRadius) {
          inspectTeaCabin2FReadingNook();
        } else {
          player.targetX = TEA_CABIN_2F_READING_NOOK.interactX;
          player.targetY = TEA_CABIN_2F_READING_NOOK.interactY;
          pendingReadingNookRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FFloorLamp(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_FLOOR_LAMP.interactX,
          player.y - TEA_CABIN_2F_FLOOR_LAMP.interactY
        );
        if (dist <= TEA_CABIN_2F_FLOOR_LAMP.interactRadius) {
          toggleTeaCabin2FFloorLamp();
        } else {
          player.targetX = TEA_CABIN_2F_FLOOR_LAMP.interactX;
          player.targetY = TEA_CABIN_2F_FLOOR_LAMP.interactY;
          pendingFloorLampRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FNightstand(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_NIGHTSTAND.interactX,
          player.y - TEA_CABIN_2F_NIGHTSTAND.interactY
        );
        if (dist <= TEA_CABIN_2F_NIGHTSTAND.interactRadius) {
          inspectTeaCabin2FNightstand();
        } else {
          player.targetX = TEA_CABIN_2F_NIGHTSTAND.interactX;
          player.targetY = TEA_CABIN_2F_NIGHTSTAND.interactY;
          pendingNightstandRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FBed(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_BED.interactX,
          player.y - TEA_CABIN_2F_BED.interactY
        );
        if (dist <= TEA_CABIN_2F_BED.interactRadius) {
          interactTeaCabin2FBed();
        } else {
          player.targetX = TEA_CABIN_2F_BED.walkX;
          player.targetY = TEA_CABIN_2F_BED.walkY;
          pendingBedRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FCurtain(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_CURTAIN.interactX,
          player.y - TEA_CABIN_2F_CURTAIN.interactY
        );
        if (dist <= TEA_CABIN_2F_CURTAIN.interactRadius) {
          toggleTeaCabin2FCurtain();
        } else {
          player.targetX = TEA_CABIN_2F_CURTAIN.walkX;
          player.targetY = TEA_CABIN_2F_CURTAIN.walkY;
          pendingCurtainRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FWardrobe(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_WARDROBE.interactX,
          player.y - TEA_CABIN_2F_WARDROBE.interactY
        );
        if (dist <= TEA_CABIN_2F_WARDROBE.interactRadius) {
          interactTeaCabin2FWardrobe();
        } else {
          player.targetX = TEA_CABIN_2F_WARDROBE.interactX;
          player.targetY = TEA_CABIN_2F_WARDROBE.interactY;
          pendingWardrobeRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FClothesRack(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_CLOTHES_RACK.interactX,
          player.y - TEA_CABIN_2F_CLOTHES_RACK.interactY
        );
        if (dist <= TEA_CABIN_2F_CLOTHES_RACK.interactRadius) {
          interactTeaCabin2FClothesRack();
        } else {
          player.targetX = TEA_CABIN_2F_CLOTHES_RACK.interactX;
          player.targetY = TEA_CABIN_2F_CLOTHES_RACK.interactY;
          pendingClothesRackRef.current = true;
        }
        return;
      }
      if (isPointOnTeaCabin2FMirror(coords.tx, coords.ty)) {
        clear2FPending();
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_MIRROR.interactX,
          player.y - TEA_CABIN_2F_MIRROR.interactY
        );
        if (dist <= TEA_CABIN_2F_MIRROR.interactRadius) {
          interactTeaCabin2FMirror();
        } else {
          player.targetX = TEA_CABIN_2F_MIRROR.interactX;
          player.targetY = TEA_CABIN_2F_MIRROR.interactY;
          pendingMirrorRef.current = true;
        }
        return;
      }
      clear2FPending();
      player.targetX = Math.max(1.25, Math.min(14.75, coords.tx));
      player.targetY = Math.max(2.5, Math.min(10.65, coords.ty));
      return;
    }

    if (sceneRef.current === 'street') {
      const spotId = getStreetClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = STREET_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactStreet(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingStreetSpotRef.current = spotId;
          }
          return;
        }
      }

      pendingStreetSpotRef.current = null;
      player.targetX = Math.max(0.95, Math.min(15.05, coords.tx));
      player.targetY = Math.max(3.65, Math.min(9.55, coords.ty));
      return;
    }

    if (isPointOnSuanniao(coords.tx, coords.ty)) {
      const sn = suanniaoRef.current;
      const dist = Math.hypot(player.x - sn.x, player.y - sn.y);
      if (dist <= 1.35) {
        interactSuanniao();
      } else {
        player.targetX = sn.x;
        player.targetY = sn.y + 0.6;
        pendingSuanniaoInteractRef.current = true;
      }
      return;
    }

    if (sceneRef.current === 'street_east') {
      const spotId = getStreetEastClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = STREET_EAST_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactStreetEast(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingStreetEastSpotRef.current = spotId;
          }
          return;
        }
      }

      pendingStreetEastSpotRef.current = null;
      if (coords.tx >= 7.0 && coords.tx <= 9.0 && coords.ty > 9.55) {
        player.targetX = Math.max(7.3, Math.min(8.7, coords.tx));
        player.targetY = Math.min(11.15, coords.ty);
      } else {
        player.targetX = Math.max(0.95, Math.min(15.05, coords.tx));
        player.targetY = Math.max(3.65, Math.min(9.55, coords.ty));
      }
      return;
    }

    if (sceneRef.current === 'dock') {
      const spotId = getDockClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = DOCK_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactDock(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingDockSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingDockSpotRef.current = null;
      player.targetX = Math.max(1.0, Math.min(13.6, coords.tx));
      player.targetY = Math.max(5.5, Math.min(9.2, coords.ty));
      return;
    }

    if (sceneRef.current === 'deep_forest') {
      const spotId = getDeepForestClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = DEEP_FOREST_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactDeepForest(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingDeepForestSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingDeepForestSpotRef.current = null;
      player.targetX = Math.max(0.95, Math.min(15.0, coords.tx));
      player.targetY = Math.max(4.4, Math.min(10.0, coords.ty));
      return;
    }

    if (sceneRef.current === 'lake_island') {
      const spotId = getLakeIslandClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = LAKE_ISLAND_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactLakeIsland(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingLakeIslandSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingLakeIslandSpotRef.current = null;
      player.targetX = Math.max(3.6, Math.min(12.4, coords.tx));
      player.targetY = Math.max(4.8, Math.min(9.6, coords.ty));
      return;
    }

    if (sceneRef.current === 'flower_greenhouse') {
      const spotId = getFlowerGreenhouseClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = FLOWER_GREENHOUSE_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactFlowerGreenhouse(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingFlowerGreenhouseSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingFlowerGreenhouseSpotRef.current = null;
      player.targetX = Math.max(1.2, Math.min(14.8, coords.tx));
      player.targetY = Math.max(2.5, Math.min(10.8, coords.ty));
      return;
    }

    if (sceneRef.current === 'town_bookstore') {
      const spotId = getTownBookstoreClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = TOWN_BOOKSTORE_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactTownBookstore(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingTownBookstoreSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingTownBookstoreSpotRef.current = null;
      player.targetX = Math.max(1.4, Math.min(14.6, coords.tx));
      player.targetY = Math.max(2.6, Math.min(10.8, coords.ty));
      return;
    }

    if (sceneRef.current === 'bakery_workshop') {
      const spotId = getBakeryWorkshopClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = BAKERY_WORKSHOP_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactBakeryWorkshop(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingBakeryWorkshopSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingBakeryWorkshopSpotRef.current = null;
      player.targetX = Math.max(1.2, Math.min(14.8, coords.tx));
      player.targetY = Math.max(2.6, Math.min(10.8, coords.ty));
      return;
    }

    if (sceneRef.current === 'lighthouse_island') {
      const spotId = getLighthouseIslandClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = LIGHTHOUSE_ISLAND_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactLighthouseIsland(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingLighthouseIslandSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingLighthouseIslandSpotRef.current = null;
      player.targetX = Math.max(2.4, Math.min(13.6, coords.tx));
      player.targetY = Math.max(2.0, Math.min(10.4, coords.ty));
      return;
    }

    if (sceneRef.current === 'ancient_tea_ruins') {
      const spotId = getAncientTeaRuinsClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = ANCIENT_TEA_RUINS_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactAncientTeaRuins(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingAncientTeaRuinsSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingAncientTeaRuinsSpotRef.current = null;
      player.targetX = Math.max(1.6, Math.min(15.2, coords.tx));
      player.targetY = Math.max(2.4, Math.min(10.4, coords.ty));
      return;
    }

    if (sceneRef.current === 'mountain_hotspring') {
      const spotId = getMountainHotspringClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = MOUNTAIN_HOTSPRING_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactMountainHotspring(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingMountainHotspringSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingMountainHotspringSpotRef.current = null;
      player.targetX = Math.max(1.6, Math.min(14.4, coords.tx));
      player.targetY = Math.max(2.4, Math.min(10.6, coords.ty));
      return;
    }

    if (sceneRef.current === 'tea_yard') {
      const spotId = getTeaYardClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = TEA_YARD_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactTeaYard(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingTeaYardSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingTeaYardSpotRef.current = null;
      player.targetX = Math.max(1.4, Math.min(14.6, coords.tx));
      player.targetY = Math.max(2.4, Math.min(10.6, coords.ty));
      return;
    }

    if (sceneRef.current === 'sea_market') {
      const spotId = getSeaMarketClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = SEA_MARKET_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.interactX, player.y - spot.interactY);
          if (dist <= spot.interactRadius) {
            interactSeaMarket(spotId);
          } else {
            player.targetX = spot.interactX;
            player.targetY = spot.interactY;
            pendingSeaMarketSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingSeaMarketSpotRef.current = null;
      player.targetX = Math.max(1.6, Math.min(14.4, coords.tx));
      player.targetY = Math.max(2.4, Math.min(10.4, coords.ty));
      return;
    }

    if (sceneRef.current === 'pasture') {
      if (pasturePhaseRef.current === 'entering' || pasturePhaseRef.current === 'talking') return;
      if (isPointOnPastureNaiba(coords.tx, coords.ty)) {
        pendingPastureSpotRef.current = null;
        const naiba = pastureNaibaRef.current;
        const dist = Math.hypot(player.x - naiba.x, player.y - naiba.y);
        if (dist <= PASTURE_NAIBA_SPAWN.interactRadius) {
          interactPastureNaiba();
        } else {
          player.targetX = naiba.x;
          player.targetY = naiba.y + 0.9;
          pendingPastureNaibaTalkRef.current = true;
        }
        return;
      }

      const spotId = getPastureClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        pendingPastureNaibaTalkRef.current = false;
        const spot = PASTURE_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactPasture(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingPastureSpotRef.current = spotId;
          }
          return;
        }
      }

      pendingPastureNaibaTalkRef.current = false;
      pendingPastureSpotRef.current = null;
      player.targetX = Math.max(1.15, Math.min(14.85, coords.tx));
      player.targetY = Math.max(2.65, Math.min(10.65, coords.ty));
      return;
    }

    if (sceneRef.current === 'mountain_trail') {
      const spotId = getMountainTrailClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = MOUNTAIN_TRAIL_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactMountainTrail(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingMountainTrailSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingMountainTrailSpotRef.current = null;
      if (coords.tx >= 2.2 && coords.tx <= 4.3 && coords.ty < 3.65) {
        player.targetX = Math.max(2.45, Math.min(4.05, coords.tx));
        player.targetY = Math.max(2.05, coords.ty);
      } else {
        player.targetX = Math.max(1.45, Math.min(15.05, coords.tx));
        player.targetY = Math.max(3.65, Math.min(9.45, coords.ty));
      }
      return;
    }

    if (sceneRef.current === 'mountain_valley') {
      const spotId = getMountainValleyClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        const spot = MOUNTAIN_VALLEY_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactMountainValley(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingMountainValleySpotRef.current = spotId;
          }
          return;
        }
      }
      pendingMountainValleySpotRef.current = null;
      if (coords.tx >= 7.0 && coords.tx <= 9.0 && coords.ty > 10.55) {
        player.targetX = Math.max(7.25, Math.min(8.75, coords.tx));
        player.targetY = Math.min(11.15, coords.ty);
      } else {
        player.targetX = Math.max(1.55, Math.min(14.45, coords.tx));
        player.targetY = Math.max(4.55, Math.min(10.55, coords.ty));
      }
      return;
    }

    if (sceneRef.current === 'wang_cabin') {
      if (isPointOnWangNpc(coords.tx, coords.ty)) {
        pendingWangCabinSpotRef.current = null;
        const wang = wangCabinNpcRef.current;
        const dist = Math.hypot(player.x - wang.x, player.y - wang.y);
        if (dist <= WANG_CABIN_NPC_SPAWN.interactRadius) {
          interactWangCoach();
        } else {
          player.targetX = wang.x;
          player.targetY = wang.y + 0.95;
          pendingWangTalkRef.current = true;
        }
        return;
      }

      const spotId = getWangCabinClickedSpot(coords.tx, coords.ty);
      if (spotId) {
        pendingWangTalkRef.current = false;
        const spot = WANG_CABIN_INTERACTABLES.find((s) => s.id === spotId);
        if (spot) {
          const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
          if (dist <= spot.radius) {
            interactWangCabin(spotId);
          } else {
            player.targetX = spot.x;
            player.targetY = spot.y;
            pendingWangCabinSpotRef.current = spotId;
          }
          return;
        }
      }
      pendingWangTalkRef.current = false;
      pendingWangCabinSpotRef.current = null;
      player.targetX = Math.max(1.25, Math.min(14.75, coords.tx));
      player.targetY = Math.max(2.5, Math.min(10.65, coords.ty));
      return;
    }

    // Courtyard click handling
    const spotId = getCourtyardClickedSpot(coords.tx, coords.ty);
    if (spotId) {
      const spot = COURTYARD_INTERACTABLES.find((s) => s.id === spotId);
      if (spot) {
        const dist = Math.hypot(player.x - spot.x, player.y - spot.y);
        if (dist <= spot.radius) {
          interactCourtyard(spotId);
        } else {
          player.targetX = spot.x;
          player.targetY = spot.y;
          pendingCourtyardSpotRef.current = spotId;
        }
        return;
      }
    }

    pendingCourtyardSpotRef.current = null;
    player.targetX = Math.max(1.7, Math.min(14.3, coords.tx));
    player.targetY = Math.max(3.6, Math.min(10.85, coords.ty));
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (
      shelfStorageOpenRef.current ||
      fishingQteOpenRef.current ||
      fishingDexOpenRef.current ||
      milkBoxOpenRef.current ||
      jiaozhuTradeOpenRef.current ||
      choppingTreeIdRef.current !== null ||
      suanniaoMenuOpenRef.current
    ) {
      setIsHoveringInteractive(false);
      return;
    }
    const coords = getTileCoords(e);
    if (!coords) return;
    if (isPointOnSuanniao(coords.tx, coords.ty)) {
      setIsHoveringInteractive(true);
      return;
    }
    if (sceneRef.current === 'cabin') {
      setIsHoveringInteractive(
        isPointOnNpc(coords.tx, coords.ty) || isPointOnCabinDoor(coords.tx, coords.ty)
      );
    } else if (sceneRef.current === 'courtyard') {
      setIsHoveringInteractive(getCourtyardClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'street') {
      setIsHoveringInteractive(getStreetClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'street_east') {
      setIsHoveringInteractive(getStreetEastClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'dock') {
      setIsHoveringInteractive(getDockClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'deep_forest') {
      setIsHoveringInteractive(getDeepForestClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'lake_island') {
      setIsHoveringInteractive(getLakeIslandClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'flower_greenhouse') {
      setIsHoveringInteractive(getFlowerGreenhouseClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'town_bookstore') {
      setIsHoveringInteractive(getTownBookstoreClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'bakery_workshop') {
      setIsHoveringInteractive(getBakeryWorkshopClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'lighthouse_island') {
      setIsHoveringInteractive(getLighthouseIslandClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'ancient_tea_ruins') {
      setIsHoveringInteractive(getAncientTeaRuinsClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'mountain_hotspring') {
      setIsHoveringInteractive(getMountainHotspringClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'tea_yard') {
      setIsHoveringInteractive(getTeaYardClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'sea_market') {
      setIsHoveringInteractive(getSeaMarketClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'pasture') {
      setIsHoveringInteractive(
        isPointOnPastureNaiba(coords.tx, coords.ty) ||
          getPastureClickedSpot(coords.tx, coords.ty) !== null
      );
    } else if (sceneRef.current === 'mountain_trail') {
      setIsHoveringInteractive(getMountainTrailClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'mountain_valley') {
      setIsHoveringInteractive(getMountainValleyClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'wang_cabin') {
      setIsHoveringInteractive(
        isPointOnWangNpc(coords.tx, coords.ty) ||
          getWangCabinClickedSpot(coords.tx, coords.ty) !== null
      );
    } else if (sceneRef.current === 'tea_cabin') {
      setIsHoveringInteractive(
        isPointOnTeaCabinDoor(coords.tx, coords.ty) ||
          isPointOnTeaCabinBackDoor(coords.tx, coords.ty) ||
          isPointOnTeaCabinChegan(coords.tx, coords.ty) ||
          isPointOnTeaCabinWindow(coords.tx, coords.ty) ||
          isPointOnTeaCabinStairs(coords.tx, coords.ty) ||
          isPointOnTeaCabinShelf(coords.tx, coords.ty) ||
          isPointOnTeaCabinClock(coords.tx, coords.ty) ||
          isPointOnTeaCabinGramophone(coords.tx, coords.ty) ||
          isPointOnTeaCabinFireplace(coords.tx, coords.ty) ||
          (isPointOnTeaCabinTable(coords.tx, coords.ty) &&
            performance.now() >= teaCooldownUntilRef.current) ||
          getTeaCabinClickedPlant(coords.tx, coords.ty) !== null
      );
    } else if (sceneRef.current === 'tea_cabin_2f') {
      setIsHoveringInteractive(
        isPointOnTeaCabinStairs(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FReadingNook(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FNotebook(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FCat(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FCatTree(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FFloorLamp(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FNightstand(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FBed(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FCurtain(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FWindowCurtain(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FWardrobe(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FClothesRack(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FMirror(coords.tx, coords.ty)
      );
    } else {
      setIsHoveringInteractive(false);
    }
  };

  const holdDirection = (key: string, down: boolean) => {
    if (down && isSickInBedRef.current) {
      if (!dialogueRef.current) {
        showCannotLeaveBedNotice();
      }
      return;
    }
    if (down) {
      keysRef.current.add(key);
    } else {
      keysRef.current.delete(key);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#2b180e] overflow-hidden">
      <main className="relative flex-1 flex items-center justify-center p-2 sm:p-3 overflow-hidden">
        {/* 临时场景传送编辑器 */}
        <div className="absolute top-2 left-2 z-50 flex flex-col gap-1 bg-[#1e110a]/90 border-2 border-[#8b5228] rounded px-2.5 py-2 text-[#f7e7c8] shadow-lg backdrop-blur-sm">
          <div className="text-[11px] font-bold tracking-wider text-[#f3c669]">
            场景传送编辑器 (临时)
          </div>
          <div className="flex flex-wrap gap-1 max-w-[260px]">
            {(
              [
                { id: 'cabin', label: '初遇木屋' },
                { id: 'courtyard', label: '庭院' },
                { id: 'valley', label: '山谷' },
                { id: 'tea_cabin', label: '茶室 1F' },
                { id: 'tea_cabin_2f', label: '茶室 2F' },
                { id: 'street', label: '街道' },
                { id: 'street_east', label: '下段街道' },
                { id: 'dock', label: '船坞' },
                { id: 'lake_island', label: '湖心岛' },
                { id: 'flower_greenhouse', label: '花房温室' },
                { id: 'town_bookstore', label: '小镇书屋' },
                { id: 'bakery_workshop', label: '烘焙工坊' },
                { id: 'lighthouse_island', label: '迷雾灯塔岛' },
                { id: 'ancient_tea_ruins', label: '古茶园遗迹' },
                { id: 'mountain_hotspring', label: '山涧温泉' },
                { id: 'tea_yard', label: '晒茶坪' },
                { id: 'sea_market', label: '海上之市' },
                { id: 'pasture', label: '奶爸牧场' },
                { id: 'mountain_trail', label: '青石山道' },
                { id: 'mountain_valley', label: '山谷木屋前' },
                { id: 'deep_forest', label: '深山林区' },
                { id: 'wang_cabin', label: '王教练木屋' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => enterScene(s.id)}
                className={`px-2 py-0.5 text-[11px] rounded border transition-colors cursor-pointer ${
                  activeSceneState === s.id
                    ? 'bg-[#b86b2b] border-[#f3c669] text-white font-semibold'
                    : 'bg-[#361e12] border-[#6b3d1e] text-[#e8d2b0] hover:bg-[#4d2b1a]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="mt-1 pt-1.5 border-t border-[#6b3d1e]/70 flex flex-col gap-1">
            <div className="text-[11px] font-bold tracking-wider text-[#f3c669]">
              时间调节
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'morning', label: '早上' },
                  { id: 'afternoon', label: '下午' },
                  { id: 'night', label: '晚上' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    selectTimeOfDay(t.id);
                  }}
                  className={`px-2 py-0.5 text-[11px] rounded border transition-colors cursor-pointer ${
                    timeOfDayState === t.id
                      ? 'bg-[#b86b2b] border-[#f3c669] text-white font-semibold'
                      : 'bg-[#361e12] border-[#6b3d1e] text-[#e8d2b0] hover:bg-[#4d2b1a]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1 pt-1.5 border-t border-[#6b3d1e]/70 flex flex-col gap-1">
            <div className="text-[11px] font-bold tracking-wider text-[#f3c669]">
              季节调节
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'spring', label: '春' },
                  { id: 'summer', label: '夏' },
                  { id: 'autumn', label: '秋' },
                  { id: 'winter', label: '冬' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    selectSeason(s.id);
                  }}
                  className={`px-2 py-0.5 text-[11px] rounded border transition-colors cursor-pointer ${
                    seasonState === s.id
                      ? 'bg-[#b86b2b] border-[#f3c669] text-white font-semibold'
                      : 'bg-[#361e12] border-[#6b3d1e] text-[#e8d2b0] hover:bg-[#4d2b1a]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          ref={stageRef}
          className="relative flex items-center justify-center w-full"
          style={{
            maxWidth: 'min(1240px, calc((100vh - 24px) * 4 / 3))',
            aspectRatio: `${VIRTUAL_WIDTH} / ${VIRTUAL_HEIGHT}`,
          }}
        >
          <canvas
            ref={canvasRef}
            width={getSceneCanvasDimensions(activeSceneState).width}
            height={getSceneCanvasDimensions(activeSceneState).height}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMouseMove}
            onMouseLeave={() => setIsHoveringInteractive(false)}
            className={`pixel-canvas w-full h-full rounded-sm border-4 border-[#5a2f15] shadow-[0_14px_40px_rgba(0,0,0,0.65)] bg-[#4c2712] ${
              showIntro || activeSceneState === 'valley'
                ? 'cursor-default'
                : isHoveringInteractive
                ? 'cursor-pointer'
                : 'cursor-crosshair'
            }`}
          />

          {showIntro && <MangaIntroCutscene onComplete={handleIntroComplete} />}

          {!showIntro && activeSceneState === 'valley' && (
            <StardewTitleOverlay visible={showValleyTitle} />
          )}

          {!showIntro && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-[#080508] transition-opacity z-40 ${
                slowFadeTransition ? 'duration-[1600ms] ease-in-out' : 'duration-500'
              }`}
              style={{ opacity: wakeFadeOpacity }}
            />
          )}

          {!showIntro && blackScreenCaption && (
            <div className="pointer-events-none absolute inset-0 z-[45] flex items-center justify-center px-6">
              <p className="text-base sm:text-xl font-medium tracking-[0.18em] text-white text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                {blackScreenCaption}
              </p>
            </div>
          )}

          {!showIntro && areaBanner && !(dialogue?.position === 'top') && (
            <div className="pointer-events-none absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-30 stardew-panel px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold tracking-wider text-[#5b2a10] shadow-md">
              {areaBanner}
            </div>
          )}

          {/* Stardew Valley Parchment Dialogue Box with Top-Left NPC & Top-Right Protagonist Portraits */}
          {!showIntro && dialogue && (
            <div
              role="dialog"
              aria-live="polite"
              onClick={advanceDialogue}
              className={`absolute left-1/2 -translate-x-1/2 w-[92%] max-w-xl cursor-pointer z-30 ${
                dialogue.position === 'top' ? 'top-3.5' : 'bottom-3'
              }`}
            >
              {dialogue.position !== 'top' && dialogue.npcPortrait && (
                <img
                  src={dialogue.npcPortrait}
                  alt={`${dialogue.speaker}立绘`}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="pixel-canvas pointer-events-none absolute bottom-[calc(100%-3px)] left-3 sm:left-4 h-28 sm:h-36 w-auto object-contain drop-shadow-[2px_3px_0_rgba(40,18,8,0.45)] z-10"
                />
              )}
              {dialogue.position !== 'top' && (dialogue.playerPortrait || dialogue.npcId) && (
                <img
                  src={dialogue.playerPortrait ?? resolvePlayerPortrait(playerRef.current.outfitId)}
                  alt="主角立绘"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className={`pixel-canvas pointer-events-none absolute bottom-[calc(100%-3px)] right-3 sm:right-4 h-28 sm:h-36 w-auto object-contain drop-shadow-[2px_3px_0_rgba(40,18,8,0.45)] z-10 transition-transform duration-150 ${
                    portraitShock ? '-translate-y-2.5 scale-105' : 'translate-y-0 scale-100'
                  }`}
                />
              )}
              <div className="relative z-20 stardew-panel px-5 py-3.5 rounded-sm">
                {dialogue.speaker && (
                  <div className="mb-1.5">
                    <span
                      className={`text-sm sm:text-base font-bold ${
                        dialogue.isNarration ? 'text-[#6e4b30]' : 'text-[#7c3816]'
                      }`}
                    >
                      {dialogue.speaker}
                    </span>
                  </div>
                )}
                <p
                  className={`text-sm sm:text-base leading-relaxed pr-4 ${
                    dialogue.isNarration ? 'text-[#5b3820] italic' : 'text-[#3d200d]'
                  }`}
                >
                  <span>{dialogue.text.slice(0, visibleChars)}</span>
                  <span aria-hidden="true" className="opacity-0 select-none">
                    {dialogue.text.slice(visibleChars)}
                  </span>
                </p>
                {visibleChars >= dialogue.text.length && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2.5 right-3.5 text-xs text-[#8b451c] animate-bounce"
                  >
                    ▼
                  </span>
                )}
              </div>
            </div>
          )}

          {!showIntro && activeSceneState === 'tea_cabin' && shelfStorageOpen && (
            <ShelfStorageModal items={shelfItems} onClose={closeTeaCabinShelf} />
          )}

          {!showIntro && activeSceneState === 'street' && milkBoxOpen && (
            <MilkBoxModal
              bottles={milkBoxBottles}
              onDrinkBottle={handleDrinkMilkBottle}
              onDiscardBottle={handleDiscardMilkBottle}
              onClose={() => setMilkBoxOpen(false)}
            />
          )}

          {!showIntro && activeSceneState === 'tea_cabin_2f' && isSickInBedState && !dialogue && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 stardew-panel px-4 py-2 rounded-sm flex flex-wrap items-center justify-center gap-3 shadow-lg">
              <span className="text-xs sm:text-sm font-bold text-[#6e2e11]">
                🤒 生病卧床修养中 · 今日无法下床
              </span>
              <button
                type="button"
                onClick={advanceSickBedRestStory}
                className="stardew-btn px-3 py-1 rounded-sm text-xs font-bold text-[#4d260e] cursor-pointer whitespace-nowrap"
              >
                继续在床上修养
              </button>
            </div>
          )}

          {!showIntro &&
            (activeSceneState === 'pasture' || activeSceneState === 'dock') &&
            fishingQteOpen && (
              <FishingQteModal
                weather={cabinRef.current.weather}
                unlockedFishIds={Object.keys(fishingDexRecords)}
                fishPool={fishingSource === 'dock' ? DOCK_FISH_POOL : undefined}
                title={fishingSource === 'dock' ? '船坞栈桥垂钓' : undefined}
                onCatchFish={handleCatchFish}
                onClose={() => setFishingQteOpen(false)}
              />
            )}

          {!showIntro && activeSceneState === 'pasture' && fishingDexOpen && (
            <FishingDexModal
              records={fishingDexRecords}
              onClose={() => setFishingDexOpen(false)}
            />
          )}

          {!showIntro && activeSceneState === 'dock' && jiaozhuTradeOpen && (
            <JiaozhuTradeModal
              freshMilkCount={milkBoxBottles.filter((b) => !b.spoiled).length}
              teaBoxCount={teaBoxCount}
              jiaozhuTeaTradeCount={jiaozhuTeaTradeCount}
              oldFriendStoryDone={jiaozhuOldFriendDone}
              hasSuanniaoPet={suanniaoRef.current.adopted}
              onTradeTea={handleTradeTea}
              onTradeSuanniao={handleTradeSuanniao}
              onReplayOldFriendStory={() => triggerJiaozhuOldFriendStory(true)}
              onBoardSeaMarket={() => {
                setJiaozhuTradeOpen(false);
                enterScene('sea_market');
              }}
              onClose={() => setJiaozhuTradeOpen(false)}
            />
          )}

          {!showIntro && activeSceneState === 'deep_forest' && choppingTreeId !== null && (
            <ChoppingMinigameModal
              treeLabel="山林老松树"
              isSteelAxe={hasSteelAxe}
              onSuccess={handleChopSuccess}
              onClose={() => setChoppingTreeId(null)}
            />
          )}

          {!showIntro && activeSceneState === 'bakery_workshop' && bakeryGameOpen && (
            <BakeryMinigameModal
              freshMilkCount={milkBoxBottles.filter((b) => !b.spoiled).length}
              eggCount={eggCountRef.current}
              honeyCount={honeyCountRef.current}
              bakedPastryCount={bakedPastryCountRef.current}
              practiceBonusAvailable={lastPracticeBakeDayRef.current !== cabinRef.current.dayCount}
              onCompleteBake={handleCompleteBakeryGame}
              onClose={() => setBakeryGameOpen(false)}
            />
          )}

          {!showIntro && suanniaoMenuOpen && (
            <SuanniaoInteractModal
              following={suanniaoRef.current.following}
              onPet={handlePetSuanniao}
              onToggleFollow={handleToggleSuanniaoFollow}
              onClose={() => setSuanniaoMenuOpen(false)}
            />
          )}

          {!showIntro && achievementToastQueue.length > 0 && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 z-40 stardew-panel px-4 py-2 rounded-sm flex items-center gap-3 shadow-xl max-w-[90%]"
            >
              <svg
                viewBox="0 0 16 16"
                className="w-6 h-6 shrink-0"
                shapeRendering="crispEdges"
                aria-hidden="true"
              >
                <rect x="7" y="1" width="2" height="3" fill="#FFE873" />
                <rect x="5" y="4" width="6" height="2" fill="#F5BF38" />
                <rect x="2" y="6" width="12" height="3" fill="#F2B830" />
                <rect x="4" y="9" width="8" height="2" fill="#DE9320" />
                <rect x="3" y="11" width="4" height="3" fill="#DE9320" />
                <rect x="9" y="11" width="4" height="3" fill="#DE9320" />
                <rect x="7" y="5" width="2" height="3" fill="#FFF7C8" />
              </svg>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#62260d] truncate">
                  成就解锁 · {achievementToastQueue[0].title}
                </div>
                <div className="text-[11px] text-[#734222] truncate">
                  {achievementToastQueue[0].description}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Touch D-Pad for Mobile / Small Screens */}
        {!showIntro && activeSceneState !== 'valley' && (
          <div className="sm:hidden fixed bottom-4 left-4 grid grid-cols-3 gap-1 z-30 opacity-90">
            <div />
            <button
              type="button"
              aria-label="向上移动"
              onPointerDown={() => holdDirection('arrowup', true)}
              onPointerUp={() => holdDirection('arrowup', false)}
              onPointerLeave={() => holdDirection('arrowup', false)}
              className="stardew-btn w-11 h-11 rounded flex items-center justify-center text-[#4d260e]"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <div />
            <button
              type="button"
              aria-label="向左移动"
              onPointerDown={() => holdDirection('arrowleft', true)}
              onPointerUp={() => holdDirection('arrowleft', false)}
              onPointerLeave={() => holdDirection('arrowleft', false)}
              className="stardew-btn w-11 h-11 rounded flex items-center justify-center text-[#4d260e]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="向下移动"
              onPointerDown={() => holdDirection('arrowdown', true)}
              onPointerUp={() => holdDirection('arrowdown', false)}
              onPointerLeave={() => holdDirection('arrowdown', false)}
              className="stardew-btn w-11 h-11 rounded flex items-center justify-center text-[#4d260e]"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="向右移动"
              onPointerDown={() => holdDirection('arrowright', true)}
              onPointerUp={() => holdDirection('arrowright', false)}
              onPointerLeave={() => holdDirection('arrowright', false)}
              className="stardew-btn w-11 h-11 rounded flex items-center justify-center text-[#4d260e]"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
