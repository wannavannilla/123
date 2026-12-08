import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { PASTURE_FISH_POOL, PastureFishEntry } from '../game/cabinData';
import { WeatherType } from '../game/types';

interface FishingQteModalProps {
  weather: WeatherType;
  unlockedFishIds?: readonly string[];
  fishPool?: readonly PastureFishEntry[];
  title?: string;
  onCatchFish: (fish: PastureFishEntry) => void;
  onClose: () => void;
}

type FishingPhase = 'casting' | 'qte' | 'caught' | 'missed';

const TARGET_WIDTH_PCT = 24;
const QTE_TIME_LIMIT_SEC = 7.5;

function pickRandomFish(
  weather: WeatherType,
  pool: readonly PastureFishEntry[]
): PastureFishEntry {
  const weighted = pool.map((fish) => ({
    fish,
    weight:
      weather === 'rainy' && fish.rarityLabel !== '常见'
        ? Math.round(fish.weight * 1.45)
        : fish.weight,
  }));
  const total = weighted.reduce((acc, entry) => acc + entry.weight, 0);
  let roll = Math.random() * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry.fish;
  }
  return pool[0];
}

function randomZoneStart(): number {
  return 14 + Math.random() * (86 - TARGET_WIDTH_PCT - 14);
}

export const FishingQteModal: React.FC<FishingQteModalProps> = ({
  weather,
  unlockedFishIds = [],
  fishPool = PASTURE_FISH_POOL,
  title = '牧场池塘垂钓',
  onCatchFish,
  onClose,
}) => {
  const [phase, setPhase] = useState<FishingPhase>('casting');
  const [zoneStartPct, setZoneStartPct] = useState<number>(() => randomZoneStart());
  const [cursorPct, setCursorPct] = useState<number>(8);
  const [remainingPct, setRemainingPct] = useState<number>(100);
  const [caughtFish, setCaughtFish] = useState<PastureFishEntry | null>(null);
  const [isNewDiscovery, setIsNewDiscovery] = useState<boolean>(false);
  const [missReason, setMissReason] = useState<string>('水花四溅，鱼儿趁机溜走了……');

  const phaseRef = useRef<FishingPhase>('casting');
  const cursorPctRef = useRef<number>(8);
  const zoneStartRef = useRef<number>(zoneStartPct);
  const speedRef = useRef<number>(124);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    zoneStartRef.current = zoneStartPct;
  }, [zoneStartPct]);

  const startNewCast = useCallback(() => {
    const nextZone = randomZoneStart();
    setZoneStartPct(nextZone);
    zoneStartRef.current = nextZone;
    setCursorPct(8);
    cursorPctRef.current = 8;
    setRemainingPct(100);
    setCaughtFish(null);
    speedRef.current = 115 + Math.random() * 28;
    setPhase('casting');
    phaseRef.current = 'casting';
    soundEngine.playFishingCast();
  }, []);

  useEffect(() => {
    soundEngine.playFishingCast();
  }, []);

  // Casting wait -> fish bites -> active QTE bar
  useEffect(() => {
    if (phase !== 'casting') return;
    const waitMs = 680 + Math.floor(Math.random() * 420);
    const timer = window.setTimeout(() => {
      if (phaseRef.current !== 'casting') return;
      soundEngine.playFishingBite();
      setPhase('qte');
      phaseRef.current = 'qte';
    }, waitMs);
    return () => clearTimeout(timer);
  }, [phase]);

  // Smooth 60fps QTE pointer oscillation & countdown
  useEffect(() => {
    if (phase !== 'qte') return;
    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    let dir = 1;
    let pos = 6 + Math.random() * 14;
    cursorPctRef.current = pos;
    setCursorPct(pos);

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      if (elapsed >= QTE_TIME_LIMIT_SEC) {
        soundEngine.playFishingMiss();
        setMissReason('犹豫太久了，鱼儿松开鱼饵游走了……');
        setPhase('missed');
        phaseRef.current = 'missed';
        return;
      }

      pos += dir * speedRef.current * dt;
      if (pos >= 96) {
        pos = 96;
        dir = -1;
      } else if (pos <= 4) {
        pos = 4;
        dir = 1;
      }

      cursorPctRef.current = pos;
      setCursorPct(pos);
      setRemainingPct(Math.max(0, (1 - elapsed / QTE_TIME_LIMIT_SEC) * 100));
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  const handleReelStrike = useCallback(() => {
    if (phaseRef.current === 'casting') {
      soundEngine.playFishingMiss();
      setMissReason('浮漂还没沉下去呢，过早收杆把鱼儿吓跑啦！');
      setPhase('missed');
      phaseRef.current = 'missed';
      return;
    }
    if (phaseRef.current !== 'qte') return;

    const pos = cursorPctRef.current;
    const zoneStart = zoneStartRef.current;
    const zoneEnd = zoneStart + TARGET_WIDTH_PCT;

    if (pos >= zoneStart - 1.5 && pos <= zoneEnd + 1.5) {
      const fish = pickRandomFish(weather, fishPool);
      const firstTime = !unlockedFishIds.includes(fish.id);
      soundEngine.playFishingCatch();
      setIsNewDiscovery(firstTime);
      setCaughtFish(fish);
      setPhase('caught');
      phaseRef.current = 'caught';
      onCatchFish(fish);
    } else {
      soundEngine.playFishingMiss();
      setMissReason('没对准金绿咬钩区，鱼儿挣脱鱼线游走了……');
      setPhase('missed');
      phaseRef.current = 'missed';
    }
  }, [fishPool, onCatchFish, unlockedFishIds, weather]);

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
        if (phaseRef.current === 'qte' || phaseRef.current === 'casting') {
          handleReelStrike();
        } else if (phaseRef.current === 'caught' || phaseRef.current === 'missed') {
          startNewCast();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleReelStrike, onClose, startNewCast]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/45 backdrop-blur-[2px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[410px] rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="收起鱼竿"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.6]" />
        </button>

        <div className="flex items-center gap-2 pr-8 mb-2">
          <span className="text-xl leading-none">🎣</span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6e2e11]">
              {title}
            </h3>
            <p className="text-[11px] text-[#7a4b2b]">
              {phase === 'casting'
                ? '抛竿入水，屏息等待浮漂动静……'
                : phase === 'qte'
                ? '鱼儿咬钩了！指针划过金色区域时按【空格 / E】或点击收杆！'
                : phase === 'caught'
                ? '漂亮！已将渔获记录进【钓鱼图鉴】！'
                : '差一点就上钩了，要不要再抛一竿？'}
            </p>
          </div>
        </div>

        {/* Interactive QTE Gauge */}
        {(phase === 'casting' || phase === 'qte') && (
          <div className="mt-3 mb-3">
            <div
              onClick={handleReelStrike}
              className="relative h-10 w-full rounded-sm border-2 border-[#4d260e] bg-[#362015] shadow-inner overflow-hidden cursor-pointer"
            >
              {/* Pond water stripe background */}
              <div className="absolute inset-x-0 top-0 h-1/2 bg-[#2c5e7c]/55" />
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[#214862]/65" />

              {phase === 'casting' ? (
                <div className="relative z-10 h-full flex items-center justify-center gap-2 text-xs font-semibold text-[#ffe8b3]">
                  <span className="inline-block animate-bounce text-base">🔴</span>
                  <span>浮漂轻轻晃动中……</span>
                </div>
              ) : (
                <>
                  {/* Target catch zone */}
                  <div
                    style={{
                      left: `${zoneStartPct}%`,
                      width: `${TARGET_WIDTH_PCT}%`,
                    }}
                    className="absolute inset-y-1 rounded-xs bg-gradient-to-b from-[#a7f070] via-[#4fb85a] to-[#2f7d40] border-2 border-[#fff099] shadow-[0_0_10px_rgba(167,240,112,0.75)]"
                  />

                  {/* Moving QTE bobber indicator */}
                  <div
                    style={{ left: `${cursorPct}%` }}
                    className="absolute top-0.5 bottom-0.5 -translate-x-1/2 w-3 flex flex-col items-center justify-between pointer-events-none"
                  >
                    <div className="w-3 h-2.5 rounded-t-sm bg-[#ff5a4f] border border-[#2a0c0a]" />
                    <div className="w-1 flex-1 bg-[#fff6d6]" />
                    <div className="w-2.5 h-2 rounded-b-sm bg-[#fff6d6] border border-[#2a0c0a]" />
                  </div>
                </>
              )}
            </div>

            {/* Timer bar during active QTE */}
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#4d260e]/25 overflow-hidden">
              <div
                style={{ width: `${phase === 'qte' ? remainingPct : 100}%` }}
                className="h-full bg-gradient-to-r from-[#d97736] to-[#f4c652] transition-[width] duration-75"
              />
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="stardew-btn px-3 py-1.5 rounded-sm text-xs font-bold text-[#5a2d14] cursor-pointer"
              >
                收起鱼竿
              </button>
              <button
                type="button"
                onClick={handleReelStrike}
                className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#d97b2c] to-[#9b4814] hover:from-[#ea8b38] hover:to-[#b0541a] border-2 border-[#4d2209] shadow-[0_2px_0_#381706] cursor-pointer active:translate-y-[1px]"
              >
                {phase === 'qte' ? '收杆！(Space)' : '等待咬钩…'}
              </button>
            </div>
          </div>
        )}

        {/* Caught Fish Card */}
        {phase === 'caught' && caughtFish && (
          <div className="mt-3">
            <div className="flex items-center gap-3 rounded-sm border-2 border-[#8c5429] bg-[#fff3d6]/90 p-3 shadow-inner">
              <div className="w-12 h-12 shrink-0 rounded-sm border-2 border-[#6b3919] bg-[#dceff8] flex items-center justify-center text-3xl shadow-sm">
                {caughtFish.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-base font-bold text-[#62260d]">
                    {caughtFish.name}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-xs text-[10px] font-bold border ${
                      caughtFish.rarityLabel === '珍稀'
                        ? 'bg-[#fce2b8] border-[#c77d24] text-[#8a4508]'
                        : caughtFish.rarityLabel === '稀有'
                        ? 'bg-[#e3f0ff] border-[#5285bd] text-[#285380]'
                        : 'bg-[#e7f4dc] border-[#5f964a] text-[#2f5d24]'
                    }`}
                  >
                    {caughtFish.rarityLabel}
                  </span>
                  <span className="ml-auto text-xs font-bold text-[#8a4c1d]">
                    {isNewDiscovery ? '✨ 新图鉴' : '已收录'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#5d391e] leading-snug">
                  {caughtFish.description}
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs font-semibold text-[#3f6f2b]">
              已记录至池塘旁的「钓鱼图鉴」展板，可前往查看详情。
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="stardew-btn px-3 py-1.5 rounded-sm text-xs font-bold text-[#5a2d14] cursor-pointer"
              >
                收起鱼竿
              </button>
              <button
                type="button"
                onClick={startNewCast}
                className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#4f8f46] to-[#32642c] hover:from-[#5ea454] hover:to-[#3b7534] border-2 border-[#1d3b18] shadow-[0_2px_0_#172d13] cursor-pointer"
              >
                再钓一次 (Space)
              </button>
            </div>
          </div>
        )}

        {/* Missed Card */}
        {phase === 'missed' && (
          <div className="mt-3">
            <div className="rounded-sm border-2 border-[#9e6c46] bg-[#f7e4c4]/85 px-3 py-3 text-xs sm:text-sm text-[#61381b]">
              💦 {missReason}
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="stardew-btn px-3 py-1.5 rounded-sm text-xs font-bold text-[#5a2d14] cursor-pointer"
              >
                收起鱼竿
              </button>
              <button
                type="button"
                onClick={startNewCast}
                className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#d97b2c] to-[#9b4814] hover:from-[#ea8b38] hover:to-[#b0541a] border-2 border-[#4d2209] shadow-[0_2px_0_#381706] cursor-pointer"
              >
                再试一次 (Space)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
