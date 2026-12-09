import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

export type BakeryRecipeId =
  | 'milk_pudding'
  | 'egg_tart'
  | 'honey_pancake'
  | 'wheat_bun';

interface BakeryRecipeMeta {
  id: BakeryRecipeId;
  name: string;
  costLabel: string;
  desc: string;
  accent: string;
}

const BAKERY_RECIPES: readonly BakeryRecipeMeta[] = [
  {
    id: 'milk_pudding',
    name: '鲜奶布丁',
    costLabel: '牧场鲜牛奶 ×1',
    desc: '奶香浓郁，完美出炉可得 2 份茶点',
    accent: '#f5bd38',
  },
  {
    id: 'egg_tart',
    name: '金黄蛋挞',
    costLabel: '散养鸡蛋 ×1',
    desc: '酥皮层叠，完美出炉可得 2 份茶点',
    accent: '#e87a38',
  },
  {
    id: 'honey_pancake',
    name: '蜂蜜松饼',
    costLabel: '野花蜜 ×1',
    desc: '花蜜焦香，完美出炉可得 2 份茶点',
    accent: '#d9932c',
  },
  {
    id: 'wheat_bun',
    name: '麦香小圆包（练手）',
    costLabel: '工坊面粉（免费）',
    desc: '随时可揉面控火，每日首次烤好可得 1 份茶点',
    accent: '#73a854',
  },
];

type BakeStage = 'choose' | 'rolling' | 'baking' | 'done';

interface BakeryMinigameModalProps {
  freshMilkCount: number;
  eggCount: number;
  honeyCount: number;
  bakedPastryCount: number;
  practiceBonusAvailable: boolean;
  onCompleteBake: (recipeId: BakeryRecipeId, perfect: boolean) => void;
  onClose: () => void;
}

const TARGET_ROLL_HITS = 2;
const ROLL_ZONE_WIDTH = 26;
const HEAT_ZONE_MIN = 52;
const HEAT_ZONE_MAX = 78;

function randomRollZone(): number {
  return 16 + Math.random() * (84 - ROLL_ZONE_WIDTH - 16);
}

export const BakeryMinigameModal: React.FC<BakeryMinigameModalProps> = ({
  freshMilkCount,
  eggCount,
  honeyCount,
  bakedPastryCount,
  practiceBonusAvailable,
  onCompleteBake,
  onClose,
}) => {
  const canCraftRecipe = useCallback(
    (id: BakeryRecipeId): boolean => {
      if (id === 'milk_pudding') return freshMilkCount > 0;
      if (id === 'egg_tart') return eggCount > 0;
      if (id === 'honey_pancake') return honeyCount > 0;
      return true;
    },
    [eggCount, freshMilkCount, honeyCount]
  );

  const [selectedRecipe, setSelectedRecipe] = useState<BakeryRecipeId>(() => {
    if (freshMilkCount > 0) return 'milk_pudding';
    if (eggCount > 0) return 'egg_tart';
    if (honeyCount > 0) return 'honey_pancake';
    return 'wheat_bun';
  });
  const [stage, setStage] = useState<BakeStage>('choose');
  const [rollHits, setRollHits] = useState(0);
  const [rollZoneStart, setRollZoneStart] = useState<number>(() => randomRollZone());
  const [rollCursor, setRollCursor] = useState(14);
  const [ovenHeat, setOvenHeat] = useState(48);
  const [bakeProgress, setBakeProgress] = useState(0);
  const [perfectResult, setPerfectResult] = useState(false);
  const [feedback, setFeedback] = useState('挑一款茶点配方，准备揉面进炉吧！');

  const stageRef = useRef<BakeStage>(stage);
  const rollHitsRef = useRef(0);
  const rollZoneRef = useRef(rollZoneStart);
  const rollCursorRef = useRef(14);
  const heatRef = useRef(48);
  const progressRef = useRef(0);
  const sweetSecRef = useRef(0);
  const totalBakeSecRef = useRef(0);
  const stokePulseRef = useRef(0);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    rollZoneRef.current = rollZoneStart;
  }, [rollZoneStart]);

  const startBakingGame = useCallback(() => {
    if (!canCraftRecipe(selectedRecipe)) return;
    soundEngine.playClick();
    rollHitsRef.current = 0;
    const nextZone = randomRollZone();
    rollZoneRef.current = nextZone;
    rollCursorRef.current = 12;
    heatRef.current = 52;
    progressRef.current = 0;
    sweetSecRef.current = 0;
    totalBakeSecRef.current = 0;
    stokePulseRef.current = 0;
    setRollHits(0);
    setRollZoneStart(nextZone);
    setRollCursor(12);
    setOvenHeat(52);
    setBakeProgress(0);
    setPerfectResult(false);
    setStage('rolling');
    stageRef.current = 'rolling';
    setFeedback('第 1 步：撒上面粉，看准金区按【空格 / E】或点击擀平起酥！');
  }, [canCraftRecipe, selectedRecipe]);

  const handleRollStrike = useCallback(() => {
    if (stageRef.current !== 'rolling') return;
    const pos = rollCursorRef.current;
    const start = rollZoneRef.current;
    const end = start + ROLL_ZONE_WIDTH;
    soundEngine.playClick();

    if (pos >= start - 2 && pos <= end + 2) {
      const nextHits = rollHitsRef.current + 1;
      rollHitsRef.current = nextHits;
      setRollHits(nextHits);
      if (nextHits >= TARGET_ROLL_HITS) {
        heatRef.current = 54;
        progressRef.current = 0;
        sweetSecRef.current = 0;
        totalBakeSecRef.current = 0;
        setOvenHeat(54);
        setBakeProgress(0);
        setStage('baking');
        stageRef.current = 'baking';
        setFeedback('第 2 步：面饼已入红砖烤炉！点击或按【空格】鼓风控温，守住金色温区！');
      } else {
        const nextZone = randomRollZone();
        rollZoneRef.current = nextZone;
        setRollZoneStart(nextZone);
        setFeedback(`面团揉匀擀圆啦！（${nextHits} / ${TARGET_ROLL_HITS}）再擀一次压出酥边！`);
      }
    } else {
      setFeedback('擀面杖力道偏了一点，等指针回到面粉高亮区再压下去！');
    }
  }, []);

  const handleStokeBellows = useCallback(() => {
    if (stageRef.current !== 'baking') return;
    soundEngine.playClick();
    heatRef.current = Math.min(98, heatRef.current + 15);
    stokePulseRef.current = 1;
    setOvenHeat(heatRef.current);
  }, []);

  // Main animation & physics loop for Rolling, Oven Heat control, and Pixel Preview Canvas
  useEffect(() => {
    if (stage === 'choose') return;
    let rafId = 0;
    let last = performance.now();
    let rollDir = 1;

    const drawPixelPreview = (timeSec: number) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const px = (x: number, y: number, rw: number, rh: number, c: string) => {
        ctx.fillStyle = c;
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(rw), Math.round(rh));
      };

      if (stageRef.current === 'rolling') {
        // Maple butcher block & scattered flour background
        px(0, 0, w, h, '#6b3e1e');
        px(4, 16, w - 8, h - 22, '#dda86b');
        px(6, 18, w - 12, 4, '#f5d099');
        px(64, 30, 112, 42, 'rgba(255, 250, 240, 0.72)');
        px(78, 36, 84, 30, 'rgba(255, 255, 255, 0.88)');

        // Dough transforming from plump ball -> wide flattened pastry disc
        const flattened = rollHitsRef.current >= 1;
        const doughW = flattened ? 64 : 40;
        const doughH = flattened ? 28 : 26;
        const dx = Math.round(w / 2 - doughW / 2);
        const dy = Math.round(50 - doughH / 2);
        px(dx - 2, dy + 2, doughW + 4, doughH - 4, '#d9b47a');
        px(dx, dy, doughW, doughH, '#f7e6be');
        px(dx + 6, dy + 4, doughW - 12, 6, '#fff8e6');

        // Animated hardwood rolling pin gliding left-right across dough
        const pinX = Math.round(32 + (rollCursorRef.current / 100) * (w - 92));
        px(pinX, 46, 30, 10, '#8f5228');
        px(pinX + 2, 47, 26, 7, '#c9854b');
        px(pinX + 4, 48, 22, 2, '#f2bd84');
        px(pinX - 8, 49, 8, 4, '#4a2610');
        px(pinX + 30, 49, 8, 4, '#4a2610');
      } else {
        // Wood-fired brick oven cutaway with dancing flames & rising pastry
        px(0, 0, w, h, '#7a3323');
        for (let by = 4; by < h - 8; by += 10) {
          const shift = ((by - 4) / 10) % 2 === 0 ? 0 : 12;
          for (let bx = 4 + shift; bx < w - 16; bx += 24) {
            px(bx, by, 18, 7, '#ad543e');
          }
        }
        // Arched firebox cavity
        px(28, 12, w - 56, h - 18, '#291009');
        px(34, 16, w - 68, h - 24, '#1b0c08');

        const heat = heatRef.current;
        const pulse = stokePulseRef.current;
        const flameH = Math.round(10 + (heat / 100) * 26 + pulse * 8);
        const swayA = Math.round(Math.sin(timeSec * 12) * 3);
        const swayB = Math.round(Math.cos(timeSec * 14) * 3);

        // Ember bed & multi-layered dancing flames
        px(44, h - 16, w - 88, 7, '#a8290c');
        px(52, h - 18, w - 104, 5, '#ff6e1f');
        for (const [fx, s] of [
          [66, swayA],
          [116, swayB],
          [166, swayA],
        ] as const) {
          px(fx - 12 + s, h - 14 - flameH, 24, flameH, '#e84314');
          px(fx - 8 + s, h - 14 - Math.round(flameH * 0.78), 16, Math.round(flameH * 0.78), '#ff942e');
          px(fx - 4 + s, h - 14 - Math.round(flameH * 0.52), 8, Math.round(flameH * 0.52), '#ffe566');
        }

        // Baking tray & golden pastry puffing up as bakeProgress increases
        px(78, 52, 84, 5, '#595f6b');
        const prog = stageRef.current === 'done' ? 1 : progressRef.current / 100;
        const puffH = Math.round(10 + prog * 10);
        const crustCol =
          heat > 88 ? '#8c421a' : prog > 0.7 ? '#e69c3e' : prog > 0.35 ? '#ecc26e' : '#f7e6be';
        px(96, 52 - puffH, 48, puffH, crustCol);
        px(102, 54 - puffH, 36, 4, heat > 88 ? '#b35c2a' : '#fff3ba');
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const timeSec = now / 1000;

      if (stageRef.current === 'rolling') {
        const speed = 104 + rollHitsRef.current * 24;
        let next = rollCursorRef.current + rollDir * speed * dt;
        if (next >= 94) {
          next = 94;
          rollDir = -1;
        } else if (next <= 6) {
          next = 6;
          rollDir = 1;
        }
        rollCursorRef.current = next;
        setRollCursor(next);
      } else if (stageRef.current === 'baking') {
        stokePulseRef.current = Math.max(0, stokePulseRef.current - dt * 2.5);
        const nextHeat = Math.max(20, heatRef.current - 17 * dt);
        heatRef.current = nextHeat;
        setOvenHeat(nextHeat);

        const inSweet = nextHeat >= HEAT_ZONE_MIN && nextHeat <= HEAT_ZONE_MAX;
        const rate = inSweet ? 24 : nextHeat > 88 || nextHeat < 28 ? 5 : 10;
        totalBakeSecRef.current += dt;
        if (inSweet) {
          sweetSecRef.current += dt;
        }
        const nextProg = Math.min(100, progressRef.current + rate * dt);
        progressRef.current = nextProg;
        setBakeProgress(nextProg);

        if (nextHeat > 86) {
          setFeedback('炉火太旺啦！松手降降温，小心烤糊边缘！');
        } else if (nextHeat < HEAT_ZONE_MIN) {
          setFeedback('炉温偏低，快点【添柴鼓风 (Space)】把火势挑旺！');
        } else {
          setFeedback('火候正好！香甜奶酥味正顺着砖炉飘出来！');
        }

        if (nextProg >= 100) {
          const ratio =
            totalBakeSecRef.current > 0
              ? sweetSecRef.current / totalBakeSecRef.current
              : 0;
          const isPerfect = ratio >= 0.52;
          setPerfectResult(isPerfect);
          setStage('done');
          stageRef.current = 'done';
          soundEngine.playClick();
          setFeedback(
            isPerfect
              ? '叮当！金黄酥香完美出炉，茶点满满当当！'
              : '烤炉飘出暖香，茶点稳稳妥妥出炉啦！'
          );
        }
      }

      drawPixelPreview(timeSec);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stage]);

  const finishAndClaim = useCallback(() => {
    onCompleteBake(selectedRecipe, perfectResult);
  }, [onCompleteBake, perfectResult, selectedRecipe]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (key === ' ' || key === 'e' || key === 'enter') {
        if (e.repeat) return;
        e.preventDefault();
        e.stopPropagation();
        if (stageRef.current === 'choose') {
          startBakingGame();
        } else if (stageRef.current === 'rolling') {
          handleRollStrike();
        } else if (stageRef.current === 'baking') {
          handleStokeBellows();
        } else if (stageRef.current === 'done') {
          finishAndClaim();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    finishAndClaim,
    handleRollStrike,
    handleStokeBellows,
    onClose,
    startBakingGame,
  ]);

  const recipeMeta =
    BAKERY_RECIPES.find((r) => r.id === selectedRecipe) ?? BAKERY_RECIPES[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="工坊烘焙小游戏"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/50 backdrop-blur-[2px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[460px] rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="离开烤炉"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.6]" />
        </button>

        <div className="flex items-center gap-2 pr-8 mb-2">
          <span className="text-xl leading-none">🥐</span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6e2e11]">
              西街烘焙工坊 · 窑炉茶点制作（现有茶点 {bakedPastryCount} 份）
            </h3>
            <p className="text-[11px] text-[#7a4b2b]">{feedback}</p>
          </div>
        </div>

        {stage === 'choose' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 my-3">
              {BAKERY_RECIPES.map((r) => {
                const available = canCraftRecipe(r.id);
                const selected = selectedRecipe === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={!available}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedRecipe(r.id);
                    }}
                    className={`text-left px-3 py-2 rounded-sm border-2 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#fff2d4] border-[#c26324] shadow-[0_2px_0_#7d3912]'
                        : available
                        ? 'bg-[#f4e4c4] border-[#8b5732] hover:bg-[#faecd1]'
                        : 'bg-[#dfd2bc] border-[#9e8a70] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs sm:text-sm font-bold text-[#52240c]">
                        {r.name}
                      </span>
                      <span
                        style={{ backgroundColor: r.accent }}
                        className="text-[10px] font-bold text-white px-1.5 py-0.5 rounded-xs"
                      >
                        {r.costLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#6e4628] leading-snug">
                      {r.id === 'wheat_bun' && !practiceBonusAvailable
                        ? '今日试烤茶点已领，可继续练手刷完美出炉！'
                        : r.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-[#7a4b2b] mb-3 flex flex-wrap gap-3">
              <span>🥛 鲜牛奶：{freshMilkCount} 瓶</span>
              <span>🥚 散养鸡蛋：{eggCount} 枚</span>
              <span>🍯 野花蜜：{honeyCount} 罐</span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="stardew-btn px-3 py-1.5 rounded-sm text-xs font-bold text-[#5a2d14] cursor-pointer"
              >
                先不烤了
              </button>
              <button
                type="button"
                disabled={!canCraftRecipe(selectedRecipe)}
                onClick={startBakingGame}
                className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#d97b2c] to-[#9b4814] hover:from-[#ea8b38] hover:to-[#b0541a] border-2 border-[#4d2209] shadow-[0_2px_0_#381706] cursor-pointer"
              >
                开始揉面烘焙「{recipeMeta.name}」(Space)
              </button>
            </div>
          </>
        )}

        {stage !== 'choose' && (
          <>
            <div className="mb-3 rounded-sm border-2 border-[#4d260e] bg-[#2a150b] overflow-hidden flex justify-center">
              <canvas
                ref={previewCanvasRef}
                width={240}
                height={96}
                style={{ imageRendering: 'pixelated' }}
                className="w-full max-w-[360px] h-[112px] block"
              />
            </div>

            {stage === 'rolling' && (
              <>
                <div className="flex items-center gap-2 mb-2">
                  {Array.from({ length: TARGET_ROLL_HITS }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-2.5 flex-1 rounded-xs border border-[#4d260e] ${
                        idx < rollHits ? 'bg-[#63b349]' : 'bg-[#d9c4a1]'
                      }`}
                    />
                  ))}
                </div>
                <div
                  onClick={handleRollStrike}
                  className="relative h-9 w-full rounded-sm border-2 border-[#4d260e] bg-[#663d23] shadow-inner overflow-hidden cursor-pointer"
                >
                  <div
                    style={{ left: `${rollZoneStart}%`, width: `${ROLL_ZONE_WIDTH}%` }}
                    className="absolute inset-y-1 rounded-xs bg-gradient-to-b from-[#fff5dc] to-[#e6bf78] border-2 border-[#ffffff] shadow-[0_0_8px_rgba(255,240,190,0.8)]"
                  />
                  <div
                    style={{ left: `${rollCursor}%` }}
                    className="absolute top-0 bottom-0 -translate-x-1/2 w-2.5 bg-[#965a2e] border border-[#2b1509] rounded-xs pointer-events-none"
                  />
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="stardew-btn px-3 py-1.5 rounded-sm text-xs font-bold text-[#5a2d14] cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleRollStrike}
                    className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#d97b2c] to-[#9b4814] border-2 border-[#4d2209] shadow-[0_2px_0_#381706] cursor-pointer"
                  >
                    擀平面饼！(Space)
                  </button>
                </div>
              </>
            )}

            {stage === 'baking' && (
              <>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-[#5c2c12] mb-1">
                      <span>🔥 窑炉火候（保持在金色温区）</span>
                      <span>{Math.round(ovenHeat)}°</span>
                    </div>
                    <div className="relative h-7 w-full rounded-sm border-2 border-[#4d260e] bg-[#2a160c] overflow-hidden">
                      <div
                        style={{
                          left: `${HEAT_ZONE_MIN}%`,
                          width: `${HEAT_ZONE_MAX - HEAT_ZONE_MIN}%`,
                        }}
                        className="absolute inset-y-0.5 bg-gradient-to-r from-[#e59b32] via-[#ffdf6e] to-[#e59b32] border-x border-[#fff5c4] opacity-90"
                      />
                      <div
                        style={{ left: `${ovenHeat}%` }}
                        className="absolute top-0 bottom-0 -translate-x-1/2 w-2 bg-[#ff4b2b] border border-[#fff2d2]"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-[#5c2c12] mb-1">
                      <span>🍞 烘烤进度</span>
                      <span>{Math.round(bakeProgress)}%</span>
                    </div>
                    <div className="h-3 w-full rounded-sm border border-[#4d260e] bg-[#d9c4a1] overflow-hidden">
                      <div
                        style={{ width: `${bakeProgress}%` }}
                        className="h-full bg-gradient-to-r from-[#d47d2c] to-[#63b349]"
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="stardew-btn px-3 py-1.5 rounded-sm text-xs font-bold text-[#5a2d14] cursor-pointer"
                  >
                    熄火离开
                  </button>
                  <button
                    type="button"
                    onClick={handleStokeBellows}
                    className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#e06526] to-[#9b3212] hover:from-[#f07634] hover:to-[#b23d18] border-2 border-[#4d1b09] shadow-[0_2px_0_#381206] cursor-pointer active:translate-y-[1px]"
                  >
                    添柴鼓风升温 (Space)
                  </button>
                </div>
              </>
            )}

            {stage === 'done' && (
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-bold px-2 py-1 rounded-xs border ${
                    perfectResult
                      ? 'bg-[#fff2c2] border-[#d49526] text-[#7a4508]'
                      : 'bg-[#f4e4c4] border-[#8b5732] text-[#5c2c12]'
                  }`}
                >
                  {perfectResult ? '★ 金黄完美出炉！' : '暖香出炉'}
                </span>
                <button
                  type="button"
                  onClick={finishAndClaim}
                  className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#4f8f46] to-[#32642c] hover:from-[#5ea454] hover:to-[#3b7534] border-2 border-[#1d3b18] shadow-[0_2px_0_#172d13] cursor-pointer"
                >
                  端出烤炉并收下 (Space)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
