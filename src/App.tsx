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
  COURTYARD_COLLIDERS,
  COURTYARD_INTERACTABLES,
  CourtyardInteractId,
  getGameClockInfo,
  OUTFIT_LIST,
  OUTFIT_META,
  PLAYER_PORTRAIT_PATH,
  resolveNpcPortrait,
  TEA_CABIN_2F_BED,
  TEA_CABIN_2F_CAT,
  TEA_CABIN_2F_CLOTHES_RACK,
  TEA_CABIN_2F_COLLIDERS,
  TEA_CABIN_2F_CURTAIN,
  TEA_CABIN_2F_DRESSING_CURTAIN_BARRIER,
  TEA_CABIN_2F_FLOOR_LAMP,
  TEA_CABIN_2F_MIRROR,
  TEA_CABIN_2F_NIGHTSTAND,
  TEA_CABIN_2F_READING_NOOK,
  TEA_CABIN_2F_WARDROBE,
  TEA_CABIN_CLOCK,
  TEA_CABIN_COLLIDERS,
  TEA_CABIN_FIREPLACE,
  TEA_CABIN_PLANTS,
  TEA_CABIN_SCREEN,
  TEA_CABIN_SHELF,
  TEA_CABIN_STAIRS,
  TEA_CABIN_TEA_SET,
  TEA_CABIN_WINDOW,
  TeaCabinPlantId,
  TILE_SIZE,
  TIME_ORDER,
  VALLEY_HEIGHT,
  VALLEY_WIDTH,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  WALL_COLLIDERS,
  WEATHER_ORDER,
} from './game/cabinData';
import { MangaIntroCutscene } from './components/MangaIntroCutscene';
import { ShelfStorageModal } from './components/ShelfStorageModal';
import { StardewTitleOverlay } from './components/StardewTitleOverlay';
import { renderCourtyardScene } from './game/nextAreaRenderer';
import { renderCabinScene, renderTeaCabin2FScene, renderTeaCabinScene } from './game/pixelRenderer';
import { renderValleyScene } from './game/valleyRenderer';
import {
  CabinState,
  CatPose,
  ColliderRect,
  DialogueState,
  Direction,
  NpcState,
  Particle,
  PlayerState,
  SceneId,
  ShelfStorageItem,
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
    param === 'tea_cabin_2f'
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
  dressingCurtainClosed = false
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
      : BLANK_MAP_COLLIDERS;
  for (const wall of colliders) {
    if (rectsOverlap(pxLeft, pxTop, pxW, pxH, wall)) return true;
  }

  if (scene === 'tea_cabin_2f' && dressingCurtainClosed) {
    if (rectsOverlap(pxLeft, pxTop, pxW, pxH, TEA_CABIN_2F_DRESSING_CURTAIN_BARRIER)) {
      return true;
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

  const playerRef = useRef<PlayerState>({
    x: initialScene === 'tea_cabin_2f' ? 3.85 : 8.0,
    y:
      initialScene === 'tea_cabin_2f'
        ? 9.8
        : initialScene === 'tea_cabin'
        ? 6.6
        : initialScene === 'courtyard'
        ? 4.05
        : initialScene === 'valley'
        ? 8.5
        : 8.8,
    dir:
      initialScene === 'tea_cabin_2f'
        ? 'right'
        : initialScene === 'tea_cabin' || initialScene === 'courtyard'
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
  const pendingFireplaceRef = useRef(false);
  const pendingShelfRef = useRef(false);
  const pendingTeaTableRef = useRef(false);
  const pendingReadingNookRef = useRef(false);
  const pendingClothesRackRef = useRef(false);
  const pendingWardrobeRef = useRef(false);
  const pendingMirrorRef = useRef(false);
  const pendingCurtainRef = useRef(false);
  const pendingFloorLampRef = useRef(false);
  const pendingNightstandRef = useRef(false);
  const pendingBedRef = useRef(false);
  const pendingCatRef = useRef(false);
  const catPoseRef = useRef<CatPose>('sitting');
  const catPoseTimerRef = useRef(3.6);
  const catPoseElapsedRef = useRef(0);
  const catPoseDurationRef = useRef(3.6);
  const catWasNearRef = useRef(false);
  const catLastSoundTimeRef = useRef(-10);
  const catPetCountRef = useRef(0);
  const catInteractCountRef = useRef(0);
  const catCooldownUntilRef = useRef(0);
  const dressingCurtainProgressRef = useRef(0);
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
  const sceneTransitionTimerRef = useRef<number | null>(null);
  const areaBannerTimerRef = useRef<number | null>(null);
  const courtyardVisitedRef = useRef(initialScene === 'courtyard');
  const valleyFlyoverStartedRef = useRef(initialScene === 'valley');
  const valleyFlyoverTimeRef = useRef(0);
  const valleyTitleShownRef = useRef(false);
  const valleyAutoTransitionedRef = useRef(false);

  const [activeSceneState, setActiveSceneState] = useState<SceneId>(initialScene);
  const [showValleyTitle, setShowValleyTitle] = useState(false);
  const [showIntro, setShowIntro] = useState(initialTarget === 'intro');
  const [wakeFadeOpacity, setWakeFadeOpacity] = useState(0);
  const [slowFadeTransition, setSlowFadeTransition] = useState(false);
  const [shelfStorageOpen, setShelfStorageOpen] = useState(false);
  const shelfStorageOpenRef = useRef(false);
  const [shelfItems, _setShelfItems] = useState<ShelfStorageItem[]>([]);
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
    if (
      initialTarget === 'tea_cabin' ||
      initialTarget === 'tea_cabin_2f' ||
      initialTarget === 'courtyard' ||
      initialTarget === 'cabin'
    ) {
      areaBannerTimerRef.current = window.setTimeout(() => {
        areaBannerTimerRef.current = null;
        setAreaBanner(null);
      }, 2800);
    }
    if (initialTarget === 'tea_cabin' || initialTarget === 'tea_cabin_2f') {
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
        } else if (sceneRef.current === 'tea_cabin_2f') {
          soundEngine.startMusic();
        }
        if (
          (sceneRef.current === 'tea_cabin' || sceneRef.current === 'tea_cabin_2f') &&
          cabinRef.current.weather === 'rainy'
        ) {
          rainPlayingRef.current = true;
          rainWindowOpenRef.current = cabinRef.current.windowOpen;
          soundEngine.setRainAmbience(true, cabinRef.current.windowOpen);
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
        playerPortrait: PLAYER_PORTRAIT_PATH,
      }));
      setDialogue({
        speaker: '我',
        text: INTRO_MONOLOGUE_LINES[0],
        playerPortrait: PLAYER_PORTRAIT_PATH,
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
      pendingFireplaceRef.current = false;
      pendingShelfRef.current = false;
      pendingTeaTableRef.current = false;
      pendingReadingNookRef.current = false;
      pendingClothesRackRef.current = false;
      pendingWardrobeRef.current = false;
      pendingMirrorRef.current = false;
      pendingCurtainRef.current = false;
      pendingFloorLampRef.current = false;
      pendingNightstandRef.current = false;
      pendingBedRef.current = false;
      pendingCatRef.current = false;
      catWasNearRef.current = false;
      pendingPlantRef.current = null;
      pendingCourtyardSpotRef.current = null;
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      playerRef.current.isMoving = false;
      playerRef.current.walkFrame = 0;
      setShelfStorageOpen(false);
      setSlowFadeTransition(isValleyToTeaCabin);
      setWakeFadeOpacity(1);

      if (sceneTransitionTimerRef.current !== null) {
        clearTimeout(sceneTransitionTimerRef.current);
      }
      const blackHoldMs = isValleyToTeaCabin ? 2200 : 450;
      sceneTransitionTimerRef.current = window.setTimeout(() => {
        sceneTransitionTimerRef.current = null;
        if (canvasRef.current) {
          canvasRef.current.width = nextScene === 'valley' ? VALLEY_WIDTH : VIRTUAL_WIDTH;
          canvasRef.current.height = nextScene === 'valley' ? VALLEY_HEIGHT : VIRTUAL_HEIGHT;
        }
        sceneRef.current = nextScene;
        setActiveSceneState(nextScene);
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
          if (prevScene === 'tea_cabin_2f') {
            player.x = 3.85;
            player.y = 9.8;
            player.dir = 'right';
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
        } else {
          soundEngine.stopTeaCabinMusic(0.5);
          player.x = 8.0;
          player.y = 10.15;
          player.dir = 'up';
          showAreaBanner('神秘木屋');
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
              playerPortrait: PLAYER_PORTRAIT_PATH,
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
                playerPortrait: PLAYER_PORTRAIT_PATH,
              },
            ];
            setDialogue({
              speaker: '蒜泥',
              text: '“回去的路似乎消失了。”',
              playerPortrait: PLAYER_PORTRAIT_PATH,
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
          playerPortrait: PLAYER_PORTRAIT_PATH,
          isNarration: true,
        });
      } else if (spotId === 'red_butterfly') {
        setDialogue({
          speaker: '蒜泥',
          text: '“又是这只赤红色的蝴蝶……难道一直在指引着我往林子深处走吗？”',
          playerPortrait: PLAYER_PORTRAIT_PATH,
        });
      }
    },
    [enterScene]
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
              playerPortrait: PLAYER_PORTRAIT_PATH,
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
            playerPortrait: PLAYER_PORTRAIT_PATH,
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
    if (sceneRef.current === 'valley' && !valleyFlyoverStartedRef.current) {
      valleyFlyoverStartedRef.current = true;
      valleyFlyoverTimeRef.current = 0;
      soundEngine.startEpicDawnMusic();
    }
  }, [unlockCabinExitDoor]);

  const advanceDialogue = useCallback(() => {
    const active = dialogueRef.current;
    if (!active) return;
    if (visibleCharsRef.current < active.text.length) {
      setVisibleChars(active.text.length);
      soundEngine.playClick();
    } else if (dialogueQueueRef.current.length > 0) {
      const [nextEntry, ...rest] = dialogueQueueRef.current;
      dialogueQueueRef.current = rest;
      if (nextEntry.isNarration) {
        npcLookAroundTimerRef.current = 1.65;
      }
      if (nextEntry.unlockDoorOnClose) {
        pendingDoorUnlockRef.current = true;
      }
      if (nextEntry.shockEffect) {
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
      playerPortrait: PLAYER_PORTRAIT_PATH,
      isNarration: true,
    });
  }, []);

  const inspectTeaCabinScreen = useCallback(() => {
    playerRef.current.dir = 'up';
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: '匠心制作的紫檀红木屏风，从左往右依次为——通景山水、苍松红梅、翠竹太湖石、朱文印章',
      playerPortrait: PLAYER_PORTRAIT_PATH,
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
      soundEngine.playClick();
      setDialogue({
        speaker: '旁白',
        text: '你感觉盖碗有点烫手，休息一下吧。',
        playerPortrait: PLAYER_PORTRAIT_PATH,
        isNarration: true,
      });
      return;
    }
    teaInteractCountRef.current += 1;
    soundEngine.playTeaPour();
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
      playerPortrait: PLAYER_PORTRAIT_PATH,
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
      playerPortrait: PLAYER_PORTRAIT_PATH,
      isNarration: true,
    });
  }, []);

  const openTeaCabinShelf = useCallback(() => {
    playerRef.current.dir = 'up';
    keysRef.current.clear();
    soundEngine.playChestToggle(true);
    setShelfStorageOpen(true);
  }, []);

  const closeTeaCabinShelf = useCallback(() => {
    soundEngine.playChestToggle(false);
    setShelfStorageOpen(false);
  }, []);

  const inspectTeaCabin2FReadingNook = useCallback(() => {
    playerRef.current.dir = 'up';
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: '堆放着几本古籍的静谧角落，在这里读会儿书或许不错。',
      playerPortrait: PLAYER_PORTRAIT_PATH,
      isNarration: true,
    });
  }, []);

  const toggleTeaCabin2FCurtain = useCallback(() => {
    const cabin = cabinRef.current;
    cabin.dressingCurtainClosed = !cabin.dressingCurtainClosed;
    playerRef.current.dir = playerRef.current.y < 9.5 ? 'down' : 'up';
    soundEngine.playCurtainToggle(cabin.dressingCurtainClosed);
  }, []);

  const interactTeaCabin2FWardrobe = useCallback(() => {
    const player = playerRef.current;
    const idx = OUTFIT_LIST.indexOf(player.outfitId);
    const nextOutfit = OUTFIT_LIST[(idx + 1) % OUTFIT_LIST.length];
    player.outfitId = nextOutfit;
    player.dir = 'up';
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
      playerPortrait: PLAYER_PORTRAIT_PATH,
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
      playerPortrait: PLAYER_PORTRAIT_PATH,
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
      playerPortrait: PLAYER_PORTRAIT_PATH,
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
    soundEngine.playClick();
    setDialogue({
      speaker: '旁白',
      text: '实木床头柜上放着一只青瓷温茶杯与翻到一半的睡前闲书，柜身还带着温和的木蜡香。',
      playerPortrait: PLAYER_PORTRAIT_PATH,
      isNarration: true,
    });
  }, []);

  const interactTeaCabin2FBed = useCallback(() => {
    playerRef.current.dir = 'right';
    cabinRef.current.sleepFade = 0.72;
    soundEngine.playNapChime();
    for (let i = 0; i < 3; i++) {
      spawnParticle(
        TEA_CABIN_2F_BED.cx - 4 + (Math.random() - 0.5) * 10,
        TEA_CABIN_2F_BED.topY + 14 - Math.random() * 4,
        'zzz',
        (Math.random() - 0.5) * 6,
        -11 - Math.random() * 6,
        1.1,
        '#FFF5D8'
      );
    }
    setDialogue({
      speaker: '旁白',
      text: '陷进晒过暖阳的松软被褥里小憩片刻，醒来时只觉茶香萦绕，周身轻快惬意。',
      playerPortrait: PLAYER_PORTRAIT_PATH,
      isNarration: true,
    });
  }, [spawnParticle]);

  const interactTeaCabin2FCat = useCallback(() => {
    const now = performance.now();
    if (now < catCooldownUntilRef.current) {
      return;
    }
    const player = playerRef.current;
    player.dir = directionToward(
      player.x,
      player.y,
      TEA_CABIN_2F_CAT.cx / TILE_SIZE,
      TEA_CABIN_2F_CAT.baseY / TILE_SIZE
    );
    if (catInteractCountRef.current >= CAT_INTERACT_LIMIT) {
      catInteractCountRef.current = 0;
      catCooldownUntilRef.current = now + CAT_COOLDOWN_MS;
      soundEngine.playClick();
      setDialogue({
        speaker: '旁白',
        text: '小猫舒服地缩成一团，不再理会你的挑逗，似乎有些困意。让它休息吧。',
        playerPortrait: PLAYER_PORTRAIT_PATH,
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
    }

    for (let i = 0; i < 3; i++) {
      spawnParticle(
        TEA_CABIN_2F_CAT.cx + (Math.random() - 0.5) * 10,
        TEA_CABIN_2F_CAT.baseY - 17 - Math.random() * 4,
        'heart',
        (Math.random() - 0.5) * 8,
        -12 - Math.random() * 6,
        0.95 + Math.random() * 0.25,
        '#F46A84'
      );
    }

    const lines = [
      '橘白小猫眯起眼睛蹭了蹭你的指尖，喉咙里滚出轻柔暖融的呼噜声。',
      '小猫慵懒地舒展前爪伸了个长长的懒腰，脖颈上的小金铃跟着清脆轻响。',
      '它把毛茸茸的尾巴轻轻搭在你的脚边，乖巧地陪在软垫书架旁晒暖。',
    ];
    const line = lines[catPetCountRef.current % lines.length];
    catPetCountRef.current += 1;
    setDialogue({
      speaker: '旁白',
      text: line,
      playerPortrait: PLAYER_PORTRAIT_PATH,
      isNarration: true,
    });
  }, [spawnParticle]);

  const triggerInteraction = useCallback(() => {
    if (isTransitioningRef.current) return;
    if (shelfStorageOpenRef.current) {
      closeTeaCabinShelf();
      return;
    }
    if (dialogueRef.current) {
      advanceDialogue();
      return;
    }
    const player = playerRef.current;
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
    } else if (sceneRef.current === 'tea_cabin') {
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
      const curtainDist = Math.hypot(
        player.x - TEA_CABIN_2F_CURTAIN.interactX,
        player.y - TEA_CABIN_2F_CURTAIN.interactY
      );
      if (curtainDist <= TEA_CABIN_2F_CURTAIN.interactRadius) {
        candidates.push({ dist: curtainDist, run: toggleTeaCabin2FCurtain });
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
      const catDist = Math.hypot(
        player.x - TEA_CABIN_2F_CAT.interactX,
        player.y - TEA_CABIN_2F_CAT.interactY
      );
      if (catDist <= TEA_CABIN_2F_CAT.interactRadius) {
        candidates.push({ dist: catDist, run: interactTeaCabin2FCat });
      }
      if (candidates.length > 0) {
        candidates.sort((a, b) => a.dist - b.dist);
        candidates[0].run();
      }
    }
  }, [
    advanceDialogue,
    closeTeaCabinShelf,
    enterScene,
    inspectTeaCabin2FNightstand,
    inspectTeaCabin2FReadingNook,
    inspectTeaCabinClock,
    inspectTeaCabinMasterChair,
    inspectTeaCabinPlant,
    inspectTeaCabinScreen,
    inspectTeaCabinTable,
    interactCourtyard,
    interactTeaCabin2FBed,
    interactTeaCabin2FCat,
    interactTeaCabin2FClothesRack,
    interactTeaCabin2FMirror,
    interactTeaCabin2FWardrobe,
    openTeaCabinShelf,
    talkToNpc,
    toggleTeaCabin2FCurtain,
    toggleTeaCabin2FFloorLamp,
    toggleTeaCabinFireplace,
    toggleTeaCabinWindow,
  ]);

  const toggleHat = useCallback(() => {
    playerRef.current.hatOn = !playerRef.current.hatOn;
    soundEngine.playClick();
  }, []);

  const cycleTimeOfDay = useCallback(() => {
    const idx = TIME_ORDER.indexOf(cabinRef.current.timeOfDay);
    const nextTime = TIME_ORDER[(idx + 1) % TIME_ORDER.length];
    cabinRef.current.timeOfDay = nextTime;
    const progressStarts: Record<TimeOfDay, number> = {
      morning: 0.1,
      afternoon: 0.35,
      sunset: 0.62,
      night: 0.88,
    };
    cabinRef.current.dayProgress = progressStarts[nextTime];
    midnightChimedRef.current = false;
    if (sceneRef.current === 'tea_cabin') {
      teaBgmTimeRef.current = nextTime;
      soundEngine.updateTeaCabinMusic(nextTime, cabinRef.current.weather, cabinRef.current.windowOpen);
    }
    soundEngine.playClick();
  }, []);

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
      if (showIntroRef.current) {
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
      if (shelfStorageOpenRef.current) {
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
  }, [closeDialogue, closeTeaCabinShelf, cycleTimeOfDay, cycleWeather, toggleHat, triggerInteraction]);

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

      let moveX = 0;
      let moveY = 0;
      if (!isTransitioningRef.current && !shelfStorageOpenRef.current && sceneRef.current !== 'valley') {
        if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
        if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
        if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;
      }

      if (moveX !== 0 || moveY !== 0) {
        player.targetX = null;
        player.targetY = null;
        pendingTalkRef.current = false;
        pendingExitDoorRef.current = false;
        pendingWindowRef.current = false;
        pendingStairsRef.current = false;
        pendingClockRef.current = false;
        pendingFireplaceRef.current = false;
        pendingShelfRef.current = false;
        pendingTeaTableRef.current = false;
        pendingReadingNookRef.current = false;
        pendingClothesRackRef.current = false;
        pendingWardrobeRef.current = false;
        pendingMirrorRef.current = false;
        pendingCurtainRef.current = false;
        pendingFloorLampRef.current = false;
        pendingNightstandRef.current = false;
        pendingBedRef.current = false;
        pendingCatRef.current = false;
        pendingPlantRef.current = null;
        pendingCourtyardSpotRef.current = null;
        if (dialogueRef.current) {
          closeDialogue();
        }
      } else if (
        !isTransitioningRef.current &&
        !shelfStorageOpenRef.current &&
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
          } else if (pendingPlantRef.current) {
            const plantId = pendingPlantRef.current;
            pendingPlantRef.current = null;
            inspectTeaCabinPlant(plantId);
          } else if (pendingCourtyardSpotRef.current) {
            const spotId = pendingCourtyardSpotRef.current;
            pendingCourtyardSpotRef.current = null;
            interactCourtyard(spotId);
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

        let moved = false;
        if (!collidesAt(player.x + stepX, player.y, npc, activeScene, cabin.dressingCurtainClosed)) {
          player.x += stepX;
          moved = true;
        }
        if (!collidesAt(player.x, player.y + stepY, npc, activeScene, cabin.dressingCurtainClosed)) {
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
              player.x - TEA_CABIN_2F_CAT.interactX,
              player.y - TEA_CABIN_2F_CAT.interactY
            ) <= TEA_CABIN_2F_CAT.interactRadius
          ) {
            player.targetX = null;
            player.targetY = null;
            pendingCatRef.current = false;
            interactTeaCabin2FCat();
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

      // Update particles
      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life > 0) alive.push(p);
      }
      particlesRef.current = alive;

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
        spawnParticle(
          (2 + Math.random() * 12) * TILE_SIZE,
          (1 + Math.random() * 3) * TILE_SIZE,
          'sparkle',
          -6 + Math.random() * 4,
          10 + Math.random() * 8,
          2.2,
          Math.random() < 0.65 ? '#E65E44' : '#F4C7CE'
        );
      }

      if (!showIntroRef.current) {
        // Unified global time-of-day & weather across all map scenes (Stardew pace: 7s per 10m = 840s/day)
        cabin.dayProgress = (cabin.dayProgress + dt / STARDEW_DAY_SECONDS) % 1;
        cabin.timeOfDay = timeFromProgress(cabin.dayProgress);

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

      const shouldPlayRain =
        !showIntroRef.current &&
        (sceneRef.current === 'tea_cabin' || sceneRef.current === 'tea_cabin_2f') &&
        cabin.weather === 'rainy';
      if (
        shouldPlayRain !== rainPlayingRef.current ||
        (shouldPlayRain && cabin.windowOpen !== rainWindowOpenRef.current)
      ) {
        rainPlayingRef.current = shouldPlayRain;
        rainWindowOpenRef.current = cabin.windowOpen;
        soundEngine.setRainAmbience(shouldPlayRain, cabin.windowOpen);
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
        (sceneRef.current === 'tea_cabin' || sceneRef.current === 'tea_cabin_2f') &&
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

      if (mirrorGlintTimerRef.current > 0) {
        mirrorGlintTimerRef.current = Math.max(0, mirrorGlintTimerRef.current - dt);
      }

      if (cabin.sleepFade > 0) {
        cabin.sleepFade = Math.max(0, cabin.sleepFade - dt * 0.9);
      }

      if (sceneRef.current === 'tea_cabin_2f') {
        catPoseElapsedRef.current += dt;
        catPoseTimerRef.current -= dt;
        if (catPoseTimerRef.current <= 0) {
          const allPoses: CatPose[] = ['sitting', 'stretching', 'loafing', 'grooming'];
          const nextPool = allPoses.filter((p) => p !== catPoseRef.current);
          const nextPose = nextPool[Math.floor(Math.random() * nextPool.length)];
          const durationMap: Record<CatPose, number> = {
            sitting: 3.8 + Math.random() * 1.6,
            stretching: 2.6,
            loafing: 4.2 + Math.random() * 1.6,
            grooming: 2.8 + Math.random() * 1.0,
          };
          catPoseRef.current = nextPose;
          catPoseElapsedRef.current = 0;
          catPoseDurationRef.current = durationMap[nextPose];
          catPoseTimerRef.current = durationMap[nextPose];
        }

        const catBodyDist = Math.hypot(
          player.x - TEA_CABIN_2F_CAT.cx / TILE_SIZE,
          player.y - TEA_CABIN_2F_CAT.baseY / TILE_SIZE
        );
        const inCatProximity =
          !isTransitioningRef.current &&
          !showIntroRef.current &&
          catBodyDist <= TEA_CABIN_2F_CAT.proximityRadius;
        if (inCatProximity && !catWasNearRef.current) {
          if (timeSec - catLastSoundTimeRef.current >= 4.0) {
            catLastSoundTimeRef.current = timeSec;
            soundEngine.playCatProximityChirp();
            cabin.catHappyUntil = timeSec + 1.8;
            spawnParticle(
              TEA_CABIN_2F_CAT.cx + (Math.random() - 0.5) * 6,
              TEA_CABIN_2F_CAT.baseY - 17,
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
      const catDist = Math.hypot(
        player.x - TEA_CABIN_2F_CAT.interactX,
        player.y - TEA_CABIN_2F_CAT.interactY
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
        | 'cat'
        | 'rack'
        | 'wardrobe'
        | 'mirror'
        | 'curtain'
        | 'lamp'
        | 'nightstand'
        | 'bed';
      let nearest2FTarget: Target2FId | null = null;
      if (sceneRef.current === 'tea_cabin_2f' && !dialogueRef.current && !shelfStorageOpenRef.current) {
        const inRange: Array<{ id: Target2FId; d: number }> = [];
        if (readingNookDist <= TEA_CABIN_2F_READING_NOOK.interactRadius) {
          inRange.push({ id: 'nook', d: readingNookDist });
        }
        if (
          catDist <= TEA_CABIN_2F_CAT.interactRadius &&
          performance.now() >= catCooldownUntilRef.current
        ) {
          inRange.push({ id: 'cat', d: catDist });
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
      const nearTeaCabin2FCat = nearest2FTarget === 'cat';
      const nearTeaCabin2FClothesRack = nearest2FTarget === 'rack';
      const nearTeaCabin2FWardrobe = nearest2FTarget === 'wardrobe';
      const nearTeaCabin2FMirror = nearest2FTarget === 'mirror';
      const nearTeaCabin2FCurtain = nearest2FTarget === 'curtain';
      const nearTeaCabin2FFloorLamp = nearest2FTarget === 'lamp';
      const nearTeaCabin2FNightstand = nearest2FTarget === 'nightstand';
      const nearTeaCabin2FBed = nearest2FTarget === 'bed';

      const nearTeaCabinClock =
        sceneRef.current === 'tea_cabin' &&
        !dialogueRef.current &&
        !shelfStorageOpenRef.current &&
        Math.hypot(player.x - TEA_CABIN_CLOCK.interactX, player.y - TEA_CABIN_CLOCK.interactY) <=
          TEA_CABIN_CLOCK.interactRadius;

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
        sceneRef.current === 'tea_cabin' && !dialogueRef.current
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
        const ctx = canvas.getContext('2d');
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
          } else if (sceneRef.current === 'tea_cabin') {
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
              nearTeaCabinShelf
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
              nearTeaCabin2FCat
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
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    closeDialogue,
    enterScene,
    inspectTeaCabin2FNightstand,
    inspectTeaCabin2FReadingNook,
    inspectTeaCabinClock,
    inspectTeaCabinMasterChair,
    inspectTeaCabinPlant,
    inspectTeaCabinScreen,
    inspectTeaCabinTable,
    interactCourtyard,
    interactTeaCabin2FBed,
    interactTeaCabin2FCat,
    interactTeaCabin2FClothesRack,
    interactTeaCabin2FMirror,
    interactTeaCabin2FWardrobe,
    openTeaCabinShelf,
    spawnParticle,
    talkToNpc,
    toggleTeaCabin2FCurtain,
    toggleTeaCabin2FFloorLamp,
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
    return tx >= 1.15 && tx <= 4.18 && ty >= 0.7 && ty <= 4.8;
  };

  const isPointOnTeaCabin2FCat = (tx: number, ty: number) => {
    return tx >= 4.18 && tx <= 5.38 && ty >= 2.55 && ty <= 4.05;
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

  const getCourtyardClickedSpot = (tx: number, ty: number): CourtyardInteractId | null => {
    if (tx >= 7.1 && tx <= 8.9 && ty >= 1.9 && ty <= 3.55) return 'cabin_door';
    if (tx >= 3.6 && tx <= 4.8 && ty >= 4.4 && ty <= 6.2) return 'stone_lantern';
    if (tx >= 11.4 && tx <= 12.8 && ty >= 5.5 && ty <= 7.2) return 'red_butterfly';
    if (tx >= 6.7 && tx <= 9.3 && ty >= 10.3 && ty <= 11.9) return 'south_gate';
    return null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isTransitioningRef.current || shelfStorageOpenRef.current) return;
    const coords = getTileCoords(e);
    if (!coords) return;

    if (dialogue) {
      advanceDialogue();
      return;
    }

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
      pendingPlantRef.current = null;
      player.targetX = Math.max(1.25, Math.min(14.75, coords.tx));
      player.targetY = Math.max(2.5, Math.min(10.65, coords.ty));
      return;
    }

    if (sceneRef.current === 'tea_cabin_2f') {
      const clear2FPending = () => {
        pendingStairsRef.current = false;
        pendingReadingNookRef.current = false;
        pendingClothesRackRef.current = false;
        pendingWardrobeRef.current = false;
        pendingMirrorRef.current = false;
        pendingCurtainRef.current = false;
        pendingFloorLampRef.current = false;
        pendingNightstandRef.current = false;
        pendingBedRef.current = false;
        pendingCatRef.current = false;
      };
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
        const dist = Math.hypot(
          player.x - TEA_CABIN_2F_CAT.interactX,
          player.y - TEA_CABIN_2F_CAT.interactY
        );
        if (dist <= TEA_CABIN_2F_CAT.interactRadius) {
          interactTeaCabin2FCat();
        } else {
          player.targetX = TEA_CABIN_2F_CAT.interactX;
          player.targetY = TEA_CABIN_2F_CAT.interactY;
          pendingCatRef.current = true;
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
    if (shelfStorageOpenRef.current) {
      setIsHoveringInteractive(false);
      return;
    }
    const coords = getTileCoords(e);
    if (!coords) return;
    if (sceneRef.current === 'cabin') {
      setIsHoveringInteractive(
        isPointOnNpc(coords.tx, coords.ty) || isPointOnCabinDoor(coords.tx, coords.ty)
      );
    } else if (sceneRef.current === 'courtyard') {
      setIsHoveringInteractive(getCourtyardClickedSpot(coords.tx, coords.ty) !== null);
    } else if (sceneRef.current === 'tea_cabin') {
      setIsHoveringInteractive(
        isPointOnTeaCabinWindow(coords.tx, coords.ty) ||
          isPointOnTeaCabinStairs(coords.tx, coords.ty) ||
          isPointOnTeaCabinShelf(coords.tx, coords.ty) ||
          isPointOnTeaCabinClock(coords.tx, coords.ty) ||
          isPointOnTeaCabinFireplace(coords.tx, coords.ty) ||
          (isPointOnTeaCabinTable(coords.tx, coords.ty) &&
            performance.now() >= teaCooldownUntilRef.current) ||
          getTeaCabinClickedPlant(coords.tx, coords.ty) !== null
      );
    } else if (sceneRef.current === 'tea_cabin_2f') {
      setIsHoveringInteractive(
        isPointOnTeaCabinStairs(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FReadingNook(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FCat(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FFloorLamp(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FNightstand(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FBed(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FCurtain(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FWardrobe(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FClothesRack(coords.tx, coords.ty) ||
          isPointOnTeaCabin2FMirror(coords.tx, coords.ty)
      );
    } else {
      setIsHoveringInteractive(false);
    }
  };

  const holdDirection = (key: string, down: boolean) => {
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
            width={activeSceneState === 'valley' ? VALLEY_WIDTH : VIRTUAL_WIDTH}
            height={activeSceneState === 'valley' ? VALLEY_HEIGHT : VIRTUAL_HEIGHT}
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
                  referrerPolicy="no-referrer"
                  className="pixel-canvas pointer-events-none absolute bottom-[calc(100%-3px)] left-3 sm:left-4 h-28 sm:h-36 w-auto object-contain drop-shadow-[2px_3px_0_rgba(40,18,8,0.45)] z-10"
                />
              )}
              {dialogue.position !== 'top' && (dialogue.playerPortrait || dialogue.npcId) && (
                <img
                  src={dialogue.playerPortrait ?? PLAYER_PORTRAIT_PATH}
                  alt="主角立绘"
                  referrerPolicy="no-referrer"
                  className={`pixel-canvas pointer-events-none absolute bottom-[calc(100%-3px)] right-3 sm:right-4 h-28 sm:h-36 w-auto object-contain drop-shadow-[2px_3px_0_rgba(40,18,8,0.45)] z-10 transition-transform duration-150 ${
                    portraitShock ? '-translate-y-2.5 scale-105' : 'translate-y-0 scale-100'
                  }`}
                />
              )}
              <div className="relative z-20 stardew-panel px-5 py-3.5 rounded-sm">
                <div className="mb-1.5">
                  <span
                    className={`text-sm sm:text-base font-bold ${
                      dialogue.isNarration ? 'text-[#6e4b30]' : 'text-[#7c3816]'
                    }`}
                  >
                    {dialogue.speaker}
                  </span>
                </div>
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
