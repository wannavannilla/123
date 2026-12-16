import { OutfitId, SceneId } from './types';

export type AchievementCategory = 'all' | 'cabin' | 'pasture' | 'town';

export type AchievementIconKind =
  | 'teacup'
  | 'master_cup'
  | 'cat'
  | 'wardrobe'
  | 'sun_tea'
  | 'bed'
  | 'milk'
  | 'creamery'
  | 'fish'
  | 'angler'
  | 'egg_honey'
  | 'cow'
  | 'street'
  | 'camellia'
  | 'pastry'
  | 'sailboat'
  | 'suanniao'
  | 'teacanister'
  | 'steelaxe'
  | 'compass';

export interface AchievementCounters {
  unlockedAt: Record<string, string>;
  teaBrews: number;
  hasCheganCup: boolean;
  catPets: number;
  outfitsWorn: OutfitId[];
  finishedTeaTotal: number;
  nightsSlept: number;
  milkClaimed: number;
  totalFishCaught: number;
  uniqueFishIds: string[];
  eggHarvests: number;
  honeyHarvests: number;
  missingCowCompleted: boolean;
  visitedScenes: SceneId[];
  greenhouseHarvests: number;
  bakesCompleted: number;
  boatRepaired: boolean;
  suanniaoAdopted: boolean;
  jiaozhuTeaTrades: number;
  jiaozhuOldFriendDone: boolean;
  steelAxeForged: boolean;
}

export interface AchievementProgressInfo {
  current: number;
  target: number;
  unit?: string;
}

export interface AchievementDefinition {
  id: string;
  category: Exclude<AchievementCategory, 'all'>;
  categoryLabel: string;
  title: string;
  description: string;
  hint: string;
  starTier: 1 | 2 | 3;
  icon: AchievementIconKind;
  getProgress: (counters: AchievementCounters) => AchievementProgressInfo;
}

const STORAGE_KEY = 'tea_cabin_achievements_v1';

const TOWN_STROLL_SCENES: ReadonlyArray<SceneId> = [
  'street',
  'street_east',
  'flower_greenhouse',
  'town_bookstore',
  'bakery_workshop',
];

const HORIZON_EXPLORE_SCENES: ReadonlyArray<SceneId> = [
  'mountain_hotspring',
  'ancient_tea_ruins',
  'lighthouse_island',
  'sea_market',
];

export function formatAchievementDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultAchievementCounters(
  initialScene?: SceneId,
  initialOutfit: OutfitId = 'teal',
  initialFishIds: string[] = []
): AchievementCounters {
  return {
    unlockedAt: {},
    teaBrews: 0,
    hasCheganCup: false,
    catPets: 0,
    outfitsWorn: [initialOutfit],
    finishedTeaTotal: 0,
    nightsSlept: 0,
    milkClaimed: 0,
    totalFishCaught: initialFishIds.length,
    uniqueFishIds: [...initialFishIds],
    eggHarvests: 0,
    honeyHarvests: 0,
    missingCowCompleted: false,
    visitedScenes: initialScene ? [initialScene] : [],
    greenhouseHarvests: 0,
    bakesCompleted: 0,
    boatRepaired: false,
    suanniaoAdopted: false,
    jiaozhuTeaTrades: 0,
    jiaozhuOldFriendDone: false,
    steelAxeForged: false,
  };
}

export function loadAchievementCounters(
  initialScene?: SceneId,
  initialOutfit: OutfitId = 'teal',
  initialFishIds: string[] = []
): AchievementCounters {
  const fallback = createDefaultAchievementCounters(initialScene, initialOutfit, initialFishIds);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AchievementCounters>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const mergedOutfits = Array.from(
      new Set<OutfitId>([
        ...(Array.isArray(parsed.outfitsWorn) ? parsed.outfitsWorn : []),
        initialOutfit,
      ])
    );
    const mergedFish = Array.from(
      new Set<string>([
        ...(Array.isArray(parsed.uniqueFishIds) ? parsed.uniqueFishIds : []),
        ...initialFishIds,
      ])
    );
    const mergedScenes = Array.from(
      new Set<SceneId>([
        ...(Array.isArray(parsed.visitedScenes) ? parsed.visitedScenes : []),
        ...(initialScene ? [initialScene] : []),
      ])
    );

    return {
      unlockedAt:
        parsed.unlockedAt && typeof parsed.unlockedAt === 'object' ? { ...parsed.unlockedAt } : {},
      teaBrews: typeof parsed.teaBrews === 'number' ? parsed.teaBrews : 0,
      hasCheganCup: Boolean(parsed.hasCheganCup),
      catPets: typeof parsed.catPets === 'number' ? parsed.catPets : 0,
      outfitsWorn: mergedOutfits,
      finishedTeaTotal: typeof parsed.finishedTeaTotal === 'number' ? parsed.finishedTeaTotal : 0,
      nightsSlept: typeof parsed.nightsSlept === 'number' ? parsed.nightsSlept : 0,
      milkClaimed: typeof parsed.milkClaimed === 'number' ? parsed.milkClaimed : 0,
      totalFishCaught: Math.max(
        typeof parsed.totalFishCaught === 'number' ? parsed.totalFishCaught : 0,
        mergedFish.length
      ),
      uniqueFishIds: mergedFish,
      eggHarvests: typeof parsed.eggHarvests === 'number' ? parsed.eggHarvests : 0,
      honeyHarvests: typeof parsed.honeyHarvests === 'number' ? parsed.honeyHarvests : 0,
      missingCowCompleted: Boolean(parsed.missingCowCompleted),
      visitedScenes: mergedScenes,
      greenhouseHarvests:
        typeof parsed.greenhouseHarvests === 'number' ? parsed.greenhouseHarvests : 0,
      bakesCompleted: typeof parsed.bakesCompleted === 'number' ? parsed.bakesCompleted : 0,
      boatRepaired: Boolean(parsed.boatRepaired),
      suanniaoAdopted: Boolean(parsed.suanniaoAdopted),
      jiaozhuTeaTrades: typeof parsed.jiaozhuTeaTrades === 'number' ? parsed.jiaozhuTeaTrades : 0,
      jiaozhuOldFriendDone: Boolean(parsed.jiaozhuOldFriendDone),
      steelAxeForged: Boolean(parsed.steelAxeForged),
    };
  } catch {
    return fallback;
  }
}

export function saveAchievementCounters(counters: AchievementCounters) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(counters));
  } catch {
    // ignore storage errors
  }
}

export const ACHIEVEMENT_LIST: ReadonlyArray<AchievementDefinition> = [
  // ── 茶屋 · Cabin ────────────────────────────────────────────────────────────
  {
    id: 'cabin_first_brew',
    category: 'cabin',
    categoryLabel: '茶屋',
    title: '初盏茗香',
    description: '在茶屋茶几亲手温杯冲泡热茶，细品茶谷的第一缕清芬。',
    hint: '前往茶室一楼与木茶几互动泡茶 1 次',
    starTier: 1,
    icon: 'teacup',
    getProgress: (c) => ({ current: Math.min(1, c.teaBrews), target: 1, unit: '次' }),
  },
  {
    id: 'cabin_tea_ceremony',
    category: 'cabin',
    categoryLabel: '茶屋',
    title: '众宾欢也',
    description: '与到访的车干对坐品茗，获赠青花云纹主人杯并陈列于博古架。',
    hint: '阅读二楼笔记本引发茶会后，与车干对饮品茶',
    starTier: 2,
    icon: 'master_cup',
    getProgress: (c) => ({ current: c.hasCheganCup ? 1 : 0, target: 1, unit: '盏' }),
  },
  {
    id: 'cabin_cat_whisperer',
    category: 'cabin',
    categoryLabel: '茶屋',
    title: '橘猫知音',
    description: '轻抚茶室二楼的橘白小猫 3 次，听它发出软糯暖融的呼噜声。',
    hint: '在茶室二楼猫爬架或地面旁轻抚小猫 3 次',
    starTier: 1,
    icon: 'cat',
    getProgress: (c) => ({ current: Math.min(3, c.catPets), target: 3, unit: '次' }),
  },
  {
    id: 'cabin_wardrobe_stylist',
    category: 'cabin',
    categoryLabel: '茶屋',
    title: '四季霓裳',
    description: '打开茶室二楼紫檀衣柜，试遍青釉、绯红、象牙白与靛蓝四袭衣裙。',
    hint: '使用茶室二楼紫檀衣柜试穿全部 4 套服饰',
    starTier: 2,
    icon: 'wardrobe',
    getProgress: (c) => ({ current: Math.min(4, c.outfitsWorn.length), target: 4, unit: '套' }),
  },
  {
    id: 'cabin_sun_roast_tea',
    category: 'cabin',
    categoryLabel: '茶屋',
    title: '古法制茶',
    description: '将深山古茶园采来的茶青在后院晒茶坪摊青萎凋，再用铁锅炒制成茶。',
    hint: '在晒茶坪完成晒青与炒制，累计产出 2 份古树成品茶',
    starTier: 3,
    icon: 'sun_tea',
    getProgress: (c) => ({ current: Math.min(2, c.finishedTeaTotal), target: 2, unit: '份' }),
  },
  {
    id: 'cabin_night_slumber',
    category: 'cabin',
    categoryLabel: '茶屋',
    title: '枕雨入梦',
    description: '在夜色沉沉时回到茶室二楼木床歇息，一觉安睡至次日山谷晨光。',
    hint: '在夜晚时段点击二楼木床安睡至次日清晨',
    starTier: 1,
    icon: 'bed',
    getProgress: (c) => ({ current: Math.min(1, c.nightsSlept), target: 1, unit: '晚' }),
  },

  // ── 牧场 · Pasture ──────────────────────────────────────────────────────────
  {
    id: 'pasture_fresh_milk',
    category: 'pasture',
    categoryLabel: '牧场',
    title: '晨间鲜奶',
    description: '在奶爸的牧场领取第一瓶刚挤好的浓醇鲜牛奶，放入茶屋门口奶箱。',
    hint: '前往牧场与奶爸对话领取今日鲜奶',
    starTier: 1,
    icon: 'milk',
    getProgress: (c) => ({ current: Math.min(1, c.milkClaimed), target: 1, unit: '瓶' }),
  },
  {
    id: 'pasture_milk_baron',
    category: 'pasture',
    categoryLabel: '牧场',
    title: '牧场熟客',
    description: '日复一日照料并拜访奶爸牧场，累计领取 5 瓶现挤牧场鲜奶。',
    hint: '跨日拜访牧场累计从奶爸处领取 5 瓶鲜奶',
    starTier: 2,
    icon: 'creamery',
    getProgress: (c) => ({ current: Math.min(5, c.milkClaimed), target: 5, unit: '瓶' }),
  },
  {
    id: 'pasture_first_catch',
    category: 'pasture',
    categoryLabel: '牧场',
    title: '初试垂钓',
    description: '挥竿抛入碧水涟漪之中，顺着浮标拉力钓起属于自己的第一条鱼。',
    hint: '在牧场池塘、船坞栈桥或灯塔海湾钓起 1 条鱼',
    starTier: 1,
    icon: 'fish',
    getProgress: (c) => ({ current: Math.min(1, c.totalFishCaught), target: 1, unit: '条' }),
  },
  {
    id: 'pasture_angler_dex',
    category: 'pasture',
    categoryLabel: '牧场',
    title: '茶谷渔夫',
    description: '收集不同水域与天气出没的鱼群，点亮钓鱼图鉴中的 4 种鱼类。',
    hint: '在钓鱼图鉴中累计点亮 4 种不同的鱼类',
    starTier: 3,
    icon: 'angler',
    getProgress: (c) => ({ current: Math.min(4, c.uniqueFishIds.length), target: 4, unit: '种' }),
  },
  {
    id: 'pasture_harvest_bounty',
    category: 'pasture',
    categoryLabel: '牧场',
    title: '蛋蜜丰收',
    description: '清晨走过鸡舍与木制蜂箱，一并收获温热的鸡蛋与清甜野花蜜。',
    hint: '在牧场分别拾取鸡蛋与采集野花蜜各至少 1 次',
    starTier: 2,
    icon: 'egg_honey',
    getProgress: (c) => ({
      current: (c.eggHarvests > 0 ? 1 : 0) + (c.honeyHarvests > 0 ? 1 : 0),
      target: 2,
      unit: '项',
    }),
  },
  {
    id: 'pasture_missing_cow',
    category: 'pasture',
    categoryLabel: '牧场',
    title: '寻牛归栏',
    description: '顺着山谷与深山林区的牛蹄印线索找回贪玩的黑白花奶牛，平安带回牧场交给奶爸。',
    hint: '领取 3 瓶鲜奶触发委托后，追踪山谷或深山林区的脚印找回奶牛并向奶爸复命',
    starTier: 3,
    icon: 'cow',
    getProgress: (c) => ({ current: c.missingCowCompleted ? 1 : 0, target: 1, unit: '次' }),
  },

  // ── 小镇 · Town ─────────────────────────────────────────────────────────────
  {
    id: 'town_street_stroll',
    category: 'town',
    categoryLabel: '小镇',
    title: '茶巷漫步',
    description: '漫步青石茶巷的前后街区，逐一探访小镇书屋、花房温室与烘焙工坊。',
    hint: '游览青石茶巷街道与周边至少 4 处小镇去处',
    starTier: 1,
    icon: 'street',
    getProgress: (c) => {
      const count = TOWN_STROLL_SCENES.filter((id) => c.visitedScenes.includes(id)).length;
      return { current: Math.min(4, count), target: 4, unit: '处' };
    },
  },
  {
    id: 'town_greenhouse_bloom',
    category: 'town',
    categoryLabel: '小镇',
    title: '四季花匠',
    description: '细心为花房温室的四季茶花与香草浇水润土，累计采撷 3 束芬芳花叶。',
    hint: '在花房温室浇水并采摘茶花或香草累计 3 次',
    starTier: 2,
    icon: 'camellia',
    getProgress: (c) => ({ current: Math.min(3, c.greenhouseHarvests), target: 3, unit: '束' }),
  },
  {
    id: 'town_master_baker',
    category: 'town',
    categoryLabel: '小镇',
    title: '炉火茶点师',
    description: '在西街烘焙工坊揉面控火，于红砖烤炉前亲手烤出 2 炉金黄茶点。',
    hint: '前往烘焙工坊完成烘焙小游戏 2 次',
    starTier: 2,
    icon: 'pastry',
    getProgress: (c) => ({ current: Math.min(2, c.bakesCompleted), target: 2, unit: '次' }),
  },
  {
    id: 'town_boatwright',
    category: 'town',
    categoryLabel: '小镇',
    title: '重整旧舟',
    description: '借来伐木斧砍伐山林松木修补船坞旧船，乘舟划向碧波荡漾的湖心岛。',
    hint: '集齐 3 根山林松木并在船坞修好木壳旧船',
    starTier: 3,
    icon: 'sailboat',
    getProgress: (c) => ({ current: c.boatRepaired ? 1 : 0, target: 1, unit: '艘' }),
  },
  {
    id: 'town_suanniao_bond',
    category: 'town',
    categoryLabel: '小镇',
    title: '蒜鸟相随',
    description: '在船坞教主的海上货摊以 5 瓶鲜奶结缘，领养世上独此一只的随行蒜鸟。',
    hint: '教主停靠船坞日携带 5 瓶鲜奶兑换限定宠物「蒜鸟」',
    starTier: 3,
    icon: 'suanniao',
    getProgress: (c) => ({ current: c.suanniaoAdopted ? 1 : 0, target: 1, unit: '只' }),
  },
  {
    id: 'town_sea_market_old_friend',
    category: 'town',
    categoryLabel: '小镇',
    title: '海上之市故交',
    description: '在教主处累计兑换 5 次海上春茶，揭开茶屋昔日受助往事并获赠海雾青瓷纪念茶罐。',
    hint: '在船坞教主货摊累计以鲜奶兑换 5 次茶叶',
    starTier: 3,
    icon: 'teacanister',
    getProgress: (c) => ({
      current: c.jiaozhuOldFriendDone ? 5 : Math.min(5, c.jiaozhuTeaTrades),
      target: 5,
      unit: '次',
    }),
  },
  {
    id: 'forge_steel_axe',
    category: 'town',
    categoryLabel: '山谷',
    title: '炉火重铸',
    description: '集齐深山硬木与河边矿石交给王教练，将磨损老斧重铸为锋利稳健的精钢伐木斧。',
    hint: '向王教练接取旧斧重铸任务，收集深山硬木与河边矿石后返回山谷木屋重铸',
    starTier: 3,
    icon: 'steelaxe',
    getProgress: (c) => ({
      current: c.steelAxeForged ? 1 : 0,
      target: 1,
      unit: '柄',
    }),
  },
  {
    id: 'town_horizon_explorer',
    category: 'town',
    categoryLabel: '小镇',
    title: '山海行者',
    description: '踏遍茶谷四极秘境——山涧温泉、古茶园遗迹、迷雾灯塔岛与海上之市。',
    hint: '到访温泉、古茶园遗迹、灯塔岛与海上之市全部 4 处秘境',
    starTier: 3,
    icon: 'compass',
    getProgress: (c) => {
      const count = HORIZON_EXPLORE_SCENES.filter((id) => c.visitedScenes.includes(id)).length;
      return { current: Math.min(4, count), target: 4, unit: '处' };
    },
  },
];

export function evaluateAchievements(
  counters: AchievementCounters,
  dateStr: string = formatAchievementDate()
): { nextCounters: AchievementCounters; newlyUnlocked: AchievementDefinition[] } {
  let changed = false;
  const nextUnlockedAt = { ...counters.unlockedAt };
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const ach of ACHIEVEMENT_LIST) {
    if (nextUnlockedAt[ach.id]) continue;
    const prog = ach.getProgress(counters);
    if (prog.current >= prog.target) {
      nextUnlockedAt[ach.id] = dateStr;
      newlyUnlocked.push(ach);
      changed = true;
    }
  }

  return {
    nextCounters: changed ? { ...counters, unlockedAt: nextUnlockedAt } : counters,
    newlyUnlocked,
  };
}
