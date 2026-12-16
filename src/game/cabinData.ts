import {
  ColliderRect,
  NpcState,
  OutfitId,
  SceneId,
  ShelfStorageItem,
  TeaCabinTrackId,
  TimeOfDay,
  WeatherType,
} from './types';

export const TILE_SIZE = 16;
export const MAP_COLS = 16;
export const MAP_ROWS = 12;
export const VIRTUAL_WIDTH = MAP_COLS * TILE_SIZE; // 256
export const VIRTUAL_HEIGHT = MAP_ROWS * TILE_SIZE; // 192

export const VALLEY_WIDTH = 512;
export const VALLEY_HEIGHT = 384;
export const HIRES_PIXEL_SCALE = 2;
export const HIRES_WIDTH = VIRTUAL_WIDTH * HIRES_PIXEL_SCALE; // 512
export const HIRES_HEIGHT = VIRTUAL_HEIGHT * HIRES_PIXEL_SCALE; // 384

export function getSceneCanvasDimensions(scene: SceneId): { width: number; height: number } {
  if (scene === 'valley') {
    return { width: VALLEY_WIDTH, height: VALLEY_HEIGHT };
  }
  if (
    scene === 'courtyard' ||
    scene === 'street' ||
    scene === 'street_east' ||
    scene === 'pasture' ||
    scene === 'mountain_trail' ||
    scene === 'mountain_valley' ||
    scene === 'wang_cabin' ||
    scene === 'deep_forest' ||
    scene === 'dock' ||
    scene === 'lake_island' ||
    scene === 'flower_greenhouse' ||
    scene === 'town_bookstore' ||
    scene === 'bakery_workshop' ||
    scene === 'lighthouse_island' ||
    scene === 'ancient_tea_ruins' ||
    scene === 'mountain_hotspring' ||
    scene === 'tea_yard' ||
    scene === 'sea_market'
  ) {
    return { width: HIRES_WIDTH, height: HIRES_HEIGHT };
  }
  return { width: VIRTUAL_WIDTH, height: VIRTUAL_HEIGHT };
}

export const PLAYER_PORTRAIT_PATH = '/assets/player_portrait.png';

export const PLAYER_PORTRAIT_MAP: Record<OutfitId, string> = {
  teal: '/assets/player_portrait.png',
  crimson: '/assets/player_portrait_crimson.png',
  ivory: '/assets/player_portrait_ivory.png',
  indigo: '/assets/player_portrait_indigo.png',
};

export function resolvePlayerPortrait(outfitId: OutfitId = 'teal'): string {
  return PLAYER_PORTRAIT_MAP[outfitId] ?? PLAYER_PORTRAIT_PATH;
}

export const CHEGAN_PORTRAIT_PATH = '/assets/chegan_portrait.png';
export const NAIBA_PORTRAIT_PATH = '/assets/naiba_portrait.png';
export const WANG_PORTRAIT_PATH = '/assets/aistudio/_______34e1a6d0.png';
export const JIAOZHU_PORTRAIT_PATH = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" shape-rendering="crispEdges">
    <rect x="16" y="6" width="16" height="4" fill="#112933"/>
    <rect x="17" y="7" width="14" height="3" fill="#235169"/>
    <rect x="19" y="7" width="10" height="1" fill="#377796"/>
    <rect x="13" y="10" width="22" height="4" fill="#112933"/>
    <rect x="14" y="11" width="20" height="2" fill="#173647"/>
    <rect x="22" y="10" width="4" height="2" fill="#F2C94C"/>
    <rect x="23" y="10" width="2" height="1" fill="#FFF0A8"/>
    <rect x="14" y="14" width="20" height="14" fill="#2E1A12"/>
    <rect x="15" y="14" width="18" height="13" fill="#F6CEAE"/>
    <rect x="15" y="14" width="18" height="2" fill="#DFAD88"/>
    <rect x="14" y="16" width="2" height="6" fill="#3B2922"/>
    <rect x="32" y="16" width="2" height="6" fill="#3B2922"/>
    <rect x="18" y="18" width="3" height="1" fill="#2E1A12"/>
    <rect x="27" y="18" width="3" height="1" fill="#2E1A12"/>
    <rect x="19" y="20" width="2" height="3" fill="#241610"/>
    <rect x="27" y="20" width="2" height="3" fill="#241610"/>
    <rect x="19" y="20" width="1" height="1" fill="#FFFFFF"/>
    <rect x="27" y="20" width="1" height="1" fill="#FFFFFF"/>
    <rect x="21" y="24" width="6" height="1" fill="#C97B63"/>
    <rect x="22" y="25" width="4" height="1" fill="#F2A38F"/>
    <rect x="21" y="27" width="6" height="3" fill="#DFAD88"/>
    <rect x="10" y="30" width="28" height="18" fill="#112933"/>
    <rect x="11" y="31" width="26" height="17" fill="#1E5B6B"/>
    <rect x="13" y="31" width="22" height="3" fill="#2B7D91"/>
    <rect x="19" y="30" width="2" height="8" fill="#D9A74A"/>
    <rect x="27" y="30" width="2" height="8" fill="#D9A74A"/>
    <rect x="20" y="31" width="8" height="5" fill="#F5E6C8"/>
    <rect x="12" y="39" width="24" height="3" fill="#D9A74A"/>
    <rect x="21" y="39" width="6" height="9" fill="#F5CE6B"/>
    <rect x="22" y="40" width="4" height="2" fill="#FFF0A8"/>
    <rect x="12" y="42" width="6" height="6" fill="#184A57"/>
    <rect x="30" y="42" width="6" height="6" fill="#184A57"/>
  </svg>`
)}`;
export const CHEGAN_MASTER_CUP_IMAGE_PATH = '/assets/aistudio/image_27499e32.png';
export const PASTURE_COWBELL_GIFT_IMAGE_PATH = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" shape-rendering="crispEdges">
    <rect x="4" y="23" width="24" height="5" fill="#3B1E0D"/>
    <rect x="5" y="24" width="22" height="3" fill="#9E6235"/>
    <rect x="6" y="24" width="20" height="1" fill="#CFA068"/>
    <rect x="8" y="8" width="8" height="2" fill="#3B1E0D"/>
    <rect x="9" y="9" width="6" height="1" fill="#F2C85B"/>
    <rect x="7" y="10" width="10" height="10" fill="#3B1E0D"/>
    <rect x="8" y="11" width="8" height="8" fill="#E3AE3D"/>
    <rect x="9" y="11" width="3" height="7" fill="#FFE68C"/>
    <rect x="6" y="19" width="12" height="3" fill="#3B1E0D"/>
    <rect x="7" y="20" width="10" height="1" fill="#F2C85B"/>
    <rect x="11" y="22" width="2" height="2" fill="#7A4C18"/>
    <rect x="8" y="8" width="8" height="3" fill="#D93B32"/>
    <rect x="7" y="7" width="3" height="2" fill="#F25C54"/>
    <rect x="14" y="7" width="3" height="2" fill="#F25C54"/>
    <rect x="11" y="8" width="2" height="2" fill="#FFE084"/>
    <rect x="18" y="15" width="9" height="8" fill="#3B1E0D"/>
    <rect x="19" y="16" width="7" height="6" fill="#F5C84B"/>
    <rect x="20" y="16" width="5" height="2" fill="#FFE88A"/>
    <rect x="22" y="19" width="2" height="2" fill="#D99826"/>
    <rect x="20" y="8" width="5" height="7" fill="#3B1E0D"/>
    <rect x="21" y="9" width="3" height="1" fill="#D93B32"/>
    <rect x="21" y="10" width="3" height="4" fill="#FFFDF7"/>
    <rect x="22" y="11" width="1" height="2" fill="#9FD6EE"/>
  </svg>`
)}`;

export const JIAOZHU_TEA_CANISTER_IMAGE_PATH = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" shape-rendering="crispEdges">
    <!-- Carved rosewood display stand -->
    <rect x="5" y="25" width="22" height="4" fill="#2A1208"/>
    <rect x="6" y="26" width="20" height="2" fill="#7B321D"/>
    <rect x="7" y="26" width="18" height="1" fill="#CA7346"/>
    <rect x="7" y="29" width="3" height="1" fill="#2A1208"/>
    <rect x="22" y="29" width="3" height="1" fill="#2A1208"/>
    <!-- Jade finial knob & gilded brass lid -->
    <rect x="14" y="4" width="4" height="3" fill="#173836"/>
    <rect x="15" y="5" width="2" height="1" fill="#8CD1C5"/>
    <rect x="10" y="7" width="12" height="3" fill="#3B1E0D"/>
    <rect x="11" y="8" width="10" height="1" fill="#FFE48F"/>
    <rect x="9" y="9" width="14" height="3" fill="#173836"/>
    <rect x="10" y="10" width="12" height="1" fill="#D9A74A"/>
    <!-- Celadon porcelain canister body -->
    <rect x="8" y="12" width="16" height="13" fill="#173836"/>
    <rect x="9" y="12" width="14" height="12" fill="#468A84"/>
    <rect x="10" y="13" width="12" height="10" fill="#5CA39C"/>
    <!-- Left luminous celadon glaze highlight -->
    <rect x="10" y="13" width="3" height="9" fill="#8CD1C5"/>
    <rect x="11" y="14" width="1" height="6" fill="#CBEFE6"/>
    <!-- Incised golden wave & sea-cloud rim -->
    <rect x="9" y="13" width="14" height="1" fill="#E8C266"/>
    <rect x="9" y="22" width="14" height="1" fill="#2A5455"/>
    <rect x="11" y="20" width="3" height="1" fill="#8CD1C5"/>
    <rect x="15" y="21" width="3" height="1" fill="#8CD1C5"/>
    <rect x="19" y="20" width="3" height="1" fill="#8CD1C5"/>
    <!-- Red wax seal & crimson silk cord -->
    <rect x="13" y="10" width="6" height="2" fill="#A82626"/>
    <rect x="14" y="12" width="4" height="5" fill="#7A1818"/>
    <rect x="14" y="13" width="4" height="4" fill="#D93B32"/>
    <rect x="15" y="14" width="2" height="2" fill="#FFE084"/>
    <rect x="15" y="17" width="1" height="3" fill="#D93B32"/>
    <rect x="16" y="17" width="1" height="2" fill="#F25C54"/>
    <!-- Camellia leaf emblem -->
    <rect x="19" y="15" width="3" height="2" fill="#2A5455"/>
    <rect x="20" y="16" width="2" height="2" fill="#FFE084"/>
  </svg>`
)}`;

export const WANG_STEEL_AXE_EMBLEM_IMAGE_PATH = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" shape-rendering="crispEdges">
    <!-- Dark walnut carved keepsake plaque -->
    <rect x="4" y="24" width="24" height="5" fill="#2A1208"/>
    <rect x="5" y="25" width="22" height="3" fill="#6E391E"/>
    <rect x="6" y="25" width="20" height="1" fill="#B67648"/>
    <rect x="8" y="26" width="16" height="1" fill="#D9A74A"/>
    <!-- Hickory wood axe handle -->
    <rect x="13" y="6" width="4" height="19" fill="#2B1409"/>
    <rect x="14" y="7" width="2" height="17" fill="#9E5A31"/>
    <rect x="14" y="8" width="1" height="14" fill="#CE8753"/>
    <!-- Brass pommel cap & collar wrap -->
    <rect x="13" y="22" width="4" height="2" fill="#D9A74A"/>
    <rect x="13" y="13" width="4" height="2" fill="#A82626"/>
    <!-- Forged blue-steel double-bevel axe head -->
    <rect x="8" y="7" width="16" height="7" fill="#182734"/>
    <rect x="9" y="8" width="14" height="5" fill="#3B627D"/>
    <rect x="11" y="9" width="10" height="3" fill="#5D92B5"/>
    <!-- Gleaming honed steel cutting edge & sparks -->
    <rect x="8" y="8" width="2" height="5" fill="#BEE8FF"/>
    <rect x="22" y="8" width="2" height="5" fill="#BEE8FF"/>
    <rect x="8" y="9" width="1" height="3" fill="#FFFFFF"/>
    <rect x="23" y="9" width="1" height="3" fill="#FFFFFF"/>
    <!-- Brass rivet & top crest -->
    <rect x="14" y="9" width="2" height="2" fill="#FFE084"/>
    <rect x="6" y="5" width="2" height="2" fill="#FFE68C"/>
    <rect x="25" y="6" width="1" height="1" fill="#FFF8D2"/>
  </svg>`
)}`;

export const NPC_PORTRAIT_MAP: Record<string, string> = {
  cabin_npc: '/assets/huacheng_portrait.png',
  chegan_npc: CHEGAN_PORTRAIT_PATH,
  naiba_npc: NAIBA_PORTRAIT_PATH,
  wang_npc: WANG_PORTRAIT_PATH,
  jiaozhu_npc: JIAOZHU_PORTRAIT_PATH,
};

export const TEA_CABIN_CHEGAN_SPAWN = {
  x: 8.0,
  y: 10.15,
  dir: 'left' as const,
  playerMeetX: 6.55,
  playerMeetY: 9.95,
  exitY: 11.15,
  interactRadius: 1.5,
} as const;

export const TEA_CABIN_CHEGAN_SETTLED = {
  x: 2.05,
  y: 3.25,
  dir: 'down' as const,
  meetX: 3.05,
  meetY: 3.45,
  interactRadius: 1.55,
} as const;

export const PASTURE_NAIBA_SPAWN = {
  x: 7.25,
  y: 5.55,
  dir: 'down' as const,
  interactRadius: 1.5,
} as const;

export const PASTURE_CHEGAN_SPAWN = {
  x: 8.75,
  y: 5.55,
  dir: 'up' as const,
  playerMeetX: 8.0,
  playerMeetY: 4.55,
  exitY: 2.35,
} as const;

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

export const TEA_CABIN_BACK_DOOR = {
  x: 0.5,
  y: 5.5,
  cx: 12,
  cy: 88,
  interactX: 1.65,
  interactY: 5.5,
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

export const TEA_CABIN_GRAMOPHONE = {
  cx: 229,
  baseY: 102,
  sortY: 6.38,
  interactX: 13.35,
  interactY: 6.35,
  interactRadius: 1.35,
} as const;

export interface TeaCabinTrackInfo {
  id: TeaCabinTrackId;
  title: string;
  subtitle: string;
}

export const TEA_CABIN_TRACKS: readonly TeaCabinTrackInfo[] = [
  {
    id: 'guzheng',
    title: '林间茶韵 · 古筝',
    subtitle: '随晨昏流转的原声古筝与林间鸟鸣虫吟',
  },
  {
    id: 'pixel_pastoral',
    title: '星露茶肆 · 8-Bit 牧歌',
    subtitle: '轻快温暖的像素风八位机田园小调',
  },
  {
    id: 'pixel_musicbox',
    title: '月影八音盒 · 像素风',
    subtitle: '清澈灵动的复古像素八音盒旋律',
  },
  {
    id: 'pixel_lofi',
    title: '松烟暖炉 · 复古唱片',
    subtitle: '慵懒舒缓的像素风黑胶爵士和弦',
  },
] as const;

export const TEA_CABIN_2F_READING_NOOK = {
  cx: 36,
  baseY: 45,
  sortY: 2.81,
  matX: 20,
  matY: 48,
  matW: 48,
  matH: 28,
  interactX: 2.35,
  interactY: 3.55,
  interactRadius: 1.45,
} as const;

export const TEA_CABIN_2F_NOTEBOOK = {
  cx: 45,
  baseY: 82,
  interactX: 2.81,
  interactY: 5.15,
  interactRadius: 1.25,
} as const;

export const TEA_CABIN_2F_CAT_TREE = {
  cx: 75,
  baseY: 48,
  sortY: 3.0,
  interactX: 4.85,
  interactY: 3.5,
  interactRadius: 1.3,
} as const;

export const TEA_CABIN_2F_CAT = {
  cx: 68,
  baseY: 64,
  sortY: 4.0,
  interactX: 4.25,
  interactY: 4.55,
  climbInteractX: 4.7,
  climbInteractY: 3.45,
  interactRadius: 1.25,
  proximityRadius: 2.0,
} as const;

export const TEA_CABIN_2F_CAT_FLOOR_COLLIDER: ColliderRect = {
  x: 3.9,
  y: 3.65,
  w: 0.72,
  h: 0.45,
};

export const TEA_CABIN_2F_WINDOW_CURTAIN = {
  cx: 128,
  y: 1.4,
  interactX: 8.0,
  interactY: 2.95,
  interactRadius: 1.45,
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
  // East wall retro gramophone pedestal
  { x: 13.75, y: 5.55, w: 1.2, h: 0.9 },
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
  // Top-left reading nook simple wooden bookshelf & wooden cat climbing tree
  { x: 1.25, y: 2.05, w: 2.05, h: 0.85 },
  { x: 3.9, y: 2.05, w: 1.6, h: 0.95 },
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

export const STREET_COLLIDERS: ColliderRect[] = [
  // North buildings: Tea Cabin exterior (left) & neighboring corner shop (right)
  { x: 0, y: 0, w: MAP_COLS, h: 3.35 },
  // Wooden milk crate beside Tea Cabin entrance
  { x: 6.15, y: 3.2, w: 0.9, h: 0.65 },
  // Cast-iron streetlamp base
  { x: 8.4, y: 3.2, w: 0.8, h: 0.65 },
  // Shopfront wooden bench
  { x: 11.4, y: 3.3, w: 1.8, h: 0.65 },
  // West & East lane borders (west opens at y: 4.15..9.45 toward the mountain trail)
  { x: 0, y: 0, w: 0.65, h: 4.15 },
  { x: 0, y: 9.45, w: 0.65, h: 2.55 },
  { x: 15.35, y: 0, w: 0.65, h: MAP_ROWS },
  // South stone balustrade & shrub verge
  { x: 0, y: 9.75, w: MAP_COLS, h: 2.25 },
  // Wooden street signpost
  { x: 1.75, y: 8.6, w: 0.75, h: 0.65 },
];

export type StreetInteractId =
  | 'west_mountain'
  | 'tea_cabin_door'
  | 'milk_crate'
  | 'street_sign'
  | 'bakery_shop'
  | 'east_street';

export interface StreetInteractSpot {
  id: StreetInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const STREET_INTERACTABLES: readonly StreetInteractSpot[] = [
  {
    id: 'west_mountain',
    x: 0.85,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
  {
    id: 'tea_cabin_door',
    x: 4.5,
    y: 3.85,
    radius: 1.35,
    promptYOffset: -24,
  },
  {
    id: 'milk_crate',
    x: 6.6,
    y: 4.05,
    radius: 1.25,
    promptYOffset: -20,
  },
  {
    id: 'street_sign',
    x: 2.1,
    y: 8.45,
    radius: 1.25,
    promptYOffset: -28,
  },
  {
    id: 'bakery_shop',
    x: 13.85,
    y: 4.05,
    radius: 1.4,
    promptYOffset: -26,
  },
  {
    id: 'east_street',
    x: 15.15,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
] as const;

export const STREET_EAST_COLLIDERS: ColliderRect[] = [
  // North buildings & market terrace border
  { x: 0, y: 0, w: MAP_COLS, h: 3.35 },
  // Flower stall awning & blossom buckets
  { x: 2.5, y: 3.2, w: 3.0, h: 0.78 },
  // Stone plaza fountain
  { x: 8.1, y: 3.25, w: 2.3, h: 1.28 },
  // Town noticeboard & painted postbox
  { x: 12.6, y: 3.2, w: 1.85, h: 0.78 },
  // West & East lane borders (east opens at y: 4.15..9.45 toward the dock)
  { x: 0, y: 0, w: 0.65, h: MAP_ROWS },
  { x: 15.35, y: 0, w: 0.65, h: 4.15 },
  { x: 15.35, y: 9.45, w: 0.65, h: 2.55 },
  // South stone balustrade & shrub verge (leaving central dirt path opening x: 7.0..9.0)
  { x: 0, y: 9.75, w: 7.0, h: 2.25 },
  { x: 9.0, y: 9.75, w: 7.0, h: 2.25 },
  { x: 7.0, y: 11.45, w: 2.0, h: 0.55 },
];

export type StreetEastInteractId =
  | 'west_street'
  | 'flower_stall'
  | 'fountain'
  | 'postbox'
  | 'south_pasture'
  | 'east_dock'
  | 'enter_greenhouse'
  | 'enter_bookstore';

export interface StreetEastInteractSpot {
  id: StreetEastInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const STREET_EAST_INTERACTABLES: readonly StreetEastInteractSpot[] = [
  {
    id: 'west_street',
    x: 0.85,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
  {
    id: 'flower_stall',
    x: 4.0,
    y: 4.35,
    radius: 1.35,
    promptYOffset: -28,
  },
  {
    id: 'enter_greenhouse',
    x: 5.85,
    y: 4.15,
    radius: 1.3,
    promptYOffset: -28,
  },
  {
    id: 'enter_bookstore',
    x: 14.85,
    y: 4.15,
    radius: 1.3,
    promptYOffset: -28,
  },
  {
    id: 'fountain',
    x: 9.25,
    y: 4.85,
    radius: 1.45,
    promptYOffset: -30,
  },
  {
    id: 'postbox',
    x: 13.35,
    y: 4.25,
    radius: 1.25,
    promptYOffset: -26,
  },
  {
    id: 'south_pasture',
    x: 8.0,
    y: 11.0,
    radius: 1.45,
    promptYOffset: -24,
  },
  {
    id: 'east_dock',
    x: 15.15,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
] as const;

export const PASTURE_COLLIDERS: ColliderRect[] = [
  // North pasture fence & trees leaving dirt-path gate opening at x: 7.0..9.0
  { x: 0, y: 0, w: 7.0, h: 3.1 },
  { x: 9.0, y: 0, w: 7.0, h: 3.1 },
  { x: 7.0, y: 0, w: 2.0, h: 2.35 },
  // Red dairy barn & milk cans porch (north-left)
  { x: 1.2, y: 2.9, w: 4.35, h: 1.25 },
  { x: 5.55, y: 3.1, w: 1.3, h: 0.95 },
  // Wooden water trough & stacked golden hay bales (north-right)
  { x: 10.6, y: 3.55, w: 1.8, h: 0.95 },
  { x: 12.6, y: 3.4, w: 1.9, h: 1.05 },
  // Grazing spotted dairy cows
  { x: 4.35, y: 6.75, w: 1.7, h: 1.1 },
  { x: 10.6, y: 7.25, w: 1.6, h: 1.05 },
  // Clear-spring pasture pond (lower-left meadow, x: 25..67px, y: 135..160px)
  { x: 1.55, y: 8.45, w: 2.65, h: 1.55 },
  // Fishing encyclopedia display board beside the pond (x: 98..121px, y: 143..156px)
  { x: 6.1, y: 8.95, w: 1.45, h: 0.78 },
  // West, East & South pasture wooden fences
  { x: 0, y: 0, w: 0.85, h: MAP_ROWS },
  { x: 15.15, y: 0, w: 0.85, h: MAP_ROWS },
  { x: 0, y: 10.85, w: MAP_COLS, h: 1.15 },
];

export type PastureInteractId =
  | 'north_street'
  | 'barn_door'
  | 'milk_cans'
  | 'dairy_cow'
  | 'hay_bales'
  | 'fishing_pond'
  | 'fishing_board'
  | 'chicken_coop'
  | 'beehive_box'
  | 'gift_basket';

export interface PastureInteractSpot {
  id: PastureInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const PASTURE_INTERACTABLES: readonly PastureInteractSpot[] = [
  {
    id: 'north_street',
    x: 8.0,
    y: 2.85,
    radius: 1.45,
    promptYOffset: -22,
  },
  {
    id: 'chicken_coop',
    x: 13.6,
    y: 5.6,
    radius: 1.4,
    promptYOffset: -24,
  },
  {
    id: 'beehive_box',
    x: 13.6,
    y: 8.4,
    radius: 1.4,
    promptYOffset: -24,
  },
  {
    id: 'barn_door',
    x: 3.35,
    y: 4.45,
    radius: 1.4,
    promptYOffset: -28,
  },
  {
    id: 'milk_cans',
    x: 6.2,
    y: 4.35,
    radius: 1.35,
    promptYOffset: -26,
  },
  {
    id: 'dairy_cow',
    x: 5.2,
    y: 8.15,
    radius: 1.55,
    promptYOffset: -30,
  },
  {
    id: 'hay_bales',
    x: 12.2,
    y: 4.75,
    radius: 1.45,
    promptYOffset: -26,
  },
  {
    id: 'fishing_pond',
    x: 4.55,
    y: 9.45,
    radius: 1.45,
    promptYOffset: -24,
  },
  {
    id: 'fishing_board',
    x: 6.85,
    y: 10.05,
    radius: 1.35,
    promptYOffset: -28,
  },
  {
    id: 'gift_basket',
    x: 10.05,
    y: 5.0,
    radius: 1.35,
    promptYOffset: -24,
  },
] as const;

export interface PastureFishEntry extends Omit<ShelfStorageItem, 'quantity'> {
  weight: number;
  rarityLabel: '常见' | '稀有' | '珍稀';
}

export const PASTURE_FISH_POOL: readonly PastureFishEntry[] = [
  {
    id: 'fish_crucian',
    name: '银鳞鲫鱼',
    category: '鲜鱼',
    description: '在牧场清澈池塘里悠游的肥美鲫鱼，银白鱼鳞在阳光下泛着细腻水光。',
    icon: '🐟',
    weight: 34,
    rarityLabel: '常见',
  },
  {
    id: 'fish_gold_carp',
    name: '夕照金鲤',
    category: '鲜鱼',
    description: '尾巴带着暖橘金色的活力鲤鱼，经常在莲叶旁吐出一串晶莹气泡。',
    icon: '🐠',
    weight: 28,
    rarityLabel: '常见',
  },
  {
    id: 'fish_trout',
    name: '溪谷彩鳟',
    category: '鲜鱼',
    description: '顺着山泉流入池塘的轻灵彩鳟，体侧闪耀着淡淡的虹彩纹路。',
    icon: '🐟',
    weight: 18,
    rarityLabel: '稀有',
  },
  {
    id: 'fish_bubble_puffer',
    name: '鼓腮水泡鱼',
    category: '鲜鱼',
    description: '受惊时会把腮帮鼓成圆滚滚小球的憨态池塘鱼，摸起来滑溜冰凉。',
    icon: '🐡',
    weight: 13,
    rarityLabel: '稀有',
  },
  {
    id: 'fish_lucky_koi',
    name: '牧场瑞锦鲤',
    category: '鲜鱼',
    description: '极少现身的红白花纹锦鲤，听说在晨雾或微雨时垂钓更容易与它相遇。',
    icon: '🎏',
    weight: 7,
    rarityLabel: '珍稀',
  },
] as const;

export const WANG_CABIN_NPC_SPAWN = {
  x: 7.95,
  y: 4.75,
  dir: 'down' as const,
  interactRadius: 1.6,
} as const;

export const MOUNTAIN_TRAIL_COLLIDERS: ColliderRect[] = [
  // North cliff & pine edge leaving NW mountain-valley pass (x: 2.15..4.35) open
  { x: 0, y: 0, w: 2.15, h: 4.05 },
  { x: 4.35, y: 0, w: 11.65, h: 3.5 },
  { x: 2.15, y: 0, w: 2.2, h: 1.85 },
  // West mountain wall & east lane caps (east gap y: 4.15..9.45 leads back to street)
  { x: 0, y: 0, w: 1.15, h: MAP_ROWS },
  { x: 15.35, y: 0, w: 0.65, h: 4.15 },
  { x: 15.35, y: 9.45, w: 0.65, h: 2.55 },
  // South forest terrace
  { x: 0, y: 9.6, w: MAP_COLS, h: 2.4 },
  // Mountain creek banks north & south of the wooden arched bridge (x: 7.55..9.25)
  { x: 7.55, y: 3.45, w: 1.7, h: 2.15 },
  { x: 7.55, y: 7.85, w: 1.7, h: 1.85 },
  // Wooden bridge railings
  { x: 7.45, y: 5.55, w: 1.9, h: 0.35 },
  { x: 7.45, y: 7.55, w: 1.9, h: 0.35 },
  // Wayside stone shrine / mountain signpost
  { x: 10.95, y: 3.45, w: 0.9, h: 0.7 },
];

export type MountainTrailInteractId =
  | 'east_street'
  | 'north_valley'
  | 'stream_bridge'
  | 'mountain_shrine'
  | 'trail_tracks'
  | 'riverside_ore';

export interface MountainTrailInteractSpot {
  id: MountainTrailInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const MOUNTAIN_TRAIL_INTERACTABLES: readonly MountainTrailInteractSpot[] = [
  {
    id: 'east_street',
    x: 15.15,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
  {
    id: 'north_valley',
    x: 3.25,
    y: 2.45,
    radius: 1.45,
    promptYOffset: -24,
  },
  {
    id: 'stream_bridge',
    x: 8.4,
    y: 6.75,
    radius: 1.35,
    promptYOffset: -24,
  },
  {
    id: 'mountain_shrine',
    x: 11.4,
    y: 4.35,
    radius: 1.35,
    promptYOffset: -28,
  },
  {
    id: 'trail_tracks',
    x: 5.4,
    y: 7.35,
    radius: 1.35,
    promptYOffset: -22,
  },
  {
    id: 'riverside_ore',
    x: 9.75,
    y: 8.45,
    radius: 1.4,
    promptYOffset: -22,
  },
] as const;

export const MOUNTAIN_VALLEY_COLLIDERS: ColliderRect[] = [
  // North ridge trees & refined wooden cabin footprint (door centered at x=8.0, y=5.45)
  { x: 0, y: 0, w: 4.7, h: 4.35 },
  { x: 4.7, y: 0, w: 6.6, h: 5.25 },
  { x: 11.3, y: 0, w: 1.5, h: 4.45 },
  { x: 12.8, y: 0, w: 1.6, h: 3.65 },
  { x: 14.4, y: 0, w: 1.6, h: 4.45 },
  // Firewood stack & chopping stump on left of cabin
  { x: 3.25, y: 4.5, w: 1.35, h: 1.0 },
  // Wooden cabin signboard & lantern post on right of porch
  { x: 11.35, y: 4.65, w: 0.9, h: 0.9 },
  // West & East alpine pine borders (west opens at y: 4.15..9.45 toward deep_forest)
  { x: 0, y: 0, w: 1.25, h: 4.15 },
  { x: 0, y: 9.45, w: 1.25, h: 2.55 },
  { x: 14.75, y: 0, w: 1.25, h: MAP_ROWS },
  // East valley wooden overlook fence
  { x: 12.1, y: 7.35, w: 2.65, h: 0.95 },
  // South border leaving central dirt trail gap (x: 6.9..9.1) back to mountain_trail
  { x: 0, y: 10.75, w: 6.9, h: 1.25 },
  { x: 9.1, y: 10.75, w: 6.9, h: 1.25 },
  { x: 6.9, y: 11.55, w: 2.2, h: 0.45 },
];

export type MountainValleyInteractId =
  | 'south_trail'
  | 'wang_cabin_door'
  | 'firewood_pile'
  | 'mail_lantern_post'
  | 'valley_overlook'
  | 'valley_tracks'
  | 'west_deep_forest'
  | 'north_hotspring';

export interface MountainValleyInteractSpot {
  id: MountainValleyInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const MOUNTAIN_VALLEY_INTERACTABLES: readonly MountainValleyInteractSpot[] = [
  {
    id: 'south_trail',
    x: 8.0,
    y: 11.1,
    radius: 1.45,
    promptYOffset: -22,
  },
  {
    id: 'north_hotspring',
    x: 13.6,
    y: 4.6,
    radius: 1.35,
    promptYOffset: -24,
  },
  {
    id: 'wang_cabin_door',
    x: 8.0,
    y: 5.75,
    radius: 1.35,
    promptYOffset: -26,
  },
  {
    id: 'firewood_pile',
    x: 4.05,
    y: 5.95,
    radius: 1.35,
    promptYOffset: -24,
  },
  {
    id: 'mail_lantern_post',
    x: 11.75,
    y: 6.0,
    radius: 1.3,
    promptYOffset: -28,
  },
  {
    id: 'valley_overlook',
    x: 13.1,
    y: 8.55,
    radius: 1.45,
    promptYOffset: -24,
  },
  {
    id: 'valley_tracks',
    x: 4.5,
    y: 7.4,
    radius: 1.45,
    promptYOffset: -20,
  },
  {
    id: 'west_deep_forest',
    x: 0.85,
    y: 6.75,
    radius: 1.55,
    promptYOffset: -26,
  },
] as const;

export const WANG_CABIN_COLLIDERS: ColliderRect[] = [
  ...WALL_COLLIDERS,
  // Top-left cast-iron woodstove & birch firewood basket
  { x: 1.7, y: 2.05, w: 2.45, h: 1.05 },
  // Right-center pine strategy/map desk & stool
  { x: 10.45, y: 3.7, w: 2.4, h: 1.25 },
  // Top-right alpine gear rack & boots shelf
  { x: 12.95, y: 2.05, w: 1.85, h: 0.9 },
  // Lower-left rustic log bunk bed
  { x: 1.3, y: 7.35, w: 2.25, h: 2.15 },
];

export type WangCabinInteractId =
  | 'south_door'
  | 'woodstove'
  | 'mountain_window'
  | 'map_desk'
  | 'gear_rack'
  | 'bunk_bed';

export interface WangCabinInteractSpot {
  id: WangCabinInteractId;
  x: number;
  y: number;
  radius: number;
  promptYOffset: number;
}

export const WANG_CABIN_INTERACTABLES: readonly WangCabinInteractSpot[] = [
  {
    id: 'south_door',
    x: 8.0,
    y: 10.45,
    radius: 1.35,
    promptYOffset: -22,
  },
  {
    id: 'woodstove',
    x: 3.05,
    y: 3.45,
    radius: 1.45,
    promptYOffset: -26,
  },
  {
    id: 'mountain_window',
    x: 8.0,
    y: 2.7,
    radius: 1.35,
    promptYOffset: -26,
  },
  {
    id: 'map_desk',
    x: 11.6,
    y: 5.35,
    radius: 1.4,
    promptYOffset: -24,
  },
  {
    id: 'gear_rack',
    x: 13.75,
    y: 3.35,
    radius: 1.35,
    promptYOffset: -28,
  },
  {
    id: 'bunk_bed',
    x: 3.9,
    y: 8.45,
    radius: 1.45,
    promptYOffset: -24,
  },
] as const;

