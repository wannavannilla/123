import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface ChoppingMinigameModalProps {
  treeLabel: string;
  isSteelAxe?: boolean;
  onSuccess: () => void;
  onClose: () => void;
}

const TARGET_HITS = 3;

function randomZoneStart(zoneWidthPct: number): number {
  return 16 + Math.random() * (84 - zoneWidthPct - 16);
}

export const ChoppingMinigameModal: React.FC<ChoppingMinigameModalProps> = ({
  treeLabel,
  isSteelAxe = false,
  onSuccess,
  onClose,
}) => {
  const zoneWidthPct = isSteelAxe ? 38 : 24;
  const edgeTolerance = isSteelAxe ? 3 : 2;
  const [hits, setHits] = useState<number>(0);
  const [zoneStartPct, setZoneStartPct] = useState<number>(() => randomZoneStart(zoneWidthPct));
  const [cursorPct, setCursorPct] = useState<number>(10);
  const [feedback, setFeedback] = useState<string>(
    isSteelAxe
      ? '精钢伐木斧寒光凛冽，判定区更宽稳！按【空格 / E】或点击挥斧！'
      : '看准木纹发光区，按【空格 / E】或点击挥斧！'
  );
  const [done, setDone] = useState<boolean>(false);

  const hitsRef = useRef(0);
  const doneRef = useRef(false);
  const cursorRef = useRef(10);
  const zoneStartRef = useRef(zoneStartPct);

  useEffect(() => {
    zoneStartRef.current = zoneStartPct;
  }, [zoneStartPct]);

  useEffect(() => {
    if (done) return;
    let rafId = 0;
    let last = performance.now();
    let dir = 1;
    let pos = cursorRef.current;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = 108 + hitsRef.current * 18;
      pos += dir * speed * dt;
      if (pos >= 95) {
        pos = 95;
        dir = -1;
      } else if (pos <= 5) {
        pos = 5;
        dir = 1;
      }
      cursorRef.current = pos;
      setCursorPct(pos);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [done]);

  const handleStrike = useCallback(() => {
    if (doneRef.current) return;
    const pos = cursorRef.current;
    const start = zoneStartRef.current;
    const end = start + zoneWidthPct;

    if (pos >= start - edgeTolerance && pos <= end + edgeTolerance) {
      const nextHits = hitsRef.current + 1;
      hitsRef.current = nextHits;
      setHits(nextHits);
      soundEngine.playClick();
      if (nextHits >= TARGET_HITS) {
        doneRef.current = true;
        setDone(true);
        setFeedback(
          isSteelAxe
            ? '精钢利刃一气呵成，老松木应声倒下！获得 1 根修船木头！'
            : '咔嚓一声，老松木应声倒下！获得 1 根修船木头！'
        );
      } else {
        const nextZone = randomZoneStart(zoneWidthPct);
        zoneStartRef.current = nextZone;
        setZoneStartPct(nextZone);
        setFeedback(`漂亮的一斧！（${nextHits} / ${TARGET_HITS}）继续看准发光区挥斧！`);
      }
    } else {
      setFeedback('斧刃劈歪了，震得虎口发麻……再找准节奏挥一次！');
    }
  }, [edgeTolerance, isSteelAxe, zoneWidthPct]);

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
        if (doneRef.current) {
          onSuccess();
        } else {
          handleStrike();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleStrike, onClose, onSuccess]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="深山砍树小游戏"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/45 backdrop-blur-[2px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[400px] rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="收起斧头"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.6]" />
        </button>

        <div className="flex items-center gap-2 pr-8 mb-2">
          <span className="text-xl leading-none">🪓</span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6e2e11]">
              砍伐{treeLabel}（{hits} / {TARGET_HITS} 斧）
              {isSteelAxe ? ' · 精钢伐木斧' : ''}
            </h3>
            <p className="text-[11px] text-[#7a4b2b]">{feedback}</p>
          </div>
        </div>

        {/* Progress pips */}
        <div className="flex items-center gap-2 mb-3">
          {Array.from({ length: TARGET_HITS }).map((_, idx) => (
            <div
              key={idx}
              className={`h-2.5 flex-1 rounded-xs border border-[#4d260e] transition-colors ${
                idx < hits ? 'bg-[#63b349]' : 'bg-[#d9c4a1]'
              }`}
            />
          ))}
        </div>

        {!done ? (
          <>
            <div
              onClick={handleStrike}
              className="relative h-10 w-full rounded-sm border-2 border-[#4d260e] bg-[#4a2b18] shadow-inner overflow-hidden cursor-pointer"
            >
              {/* Wood grain stripes */}
              <div className="absolute inset-x-0 top-2 h-1 bg-[#663d23]/60" />
              <div className="absolute inset-x-0 bottom-2 h-1 bg-[#361d0e]/60" />

              {/* Sweet spot */}
              <div
                style={{ left: `${zoneStartPct}%`, width: `${zoneWidthPct}%` }}
                className={
                  isSteelAxe
                    ? 'absolute inset-y-1 rounded-xs bg-gradient-to-b from-[#e0f6ff] via-[#8fd3f4] to-[#4c8ab8] border-2 border-[#fff8d2] shadow-[0_0_12px_rgba(143,211,244,0.85)]'
                    : 'absolute inset-y-1 rounded-xs bg-gradient-to-b from-[#ffe27a] via-[#d99530] to-[#a86214] border-2 border-[#fff4c2] shadow-[0_0_10px_rgba(255,220,110,0.75)]'
                }
              />

              {/* Moving axe marker */}
              <div
                style={{ left: `${cursorPct}%` }}
                className="absolute top-0 bottom-0 -translate-x-1/2 w-2.5 flex flex-col items-center justify-center pointer-events-none"
              >
                <div className="w-2.5 h-8 rounded-xs bg-[#e8f4ff] border border-[#1f2933] shadow" />
              </div>
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="stardew-btn px-3 py-1.5 rounded-sm text-xs font-bold text-[#5a2d14] cursor-pointer"
              >
                先停手
              </button>
              <button
                type="button"
                onClick={handleStrike}
                className={
                  isSteelAxe
                    ? 'px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fffdf5] bg-gradient-to-b from-[#4d89b3] to-[#2e5a7c] hover:from-[#5d9bc7] hover:to-[#386b92] border-2 border-[#1b364d] shadow-[0_2px_0_#132638] cursor-pointer active:translate-y-[1px]'
                    : 'px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#d97b2c] to-[#9b4814] hover:from-[#ea8b38] hover:to-[#b0541a] border-2 border-[#4d2209] shadow-[0_2px_0_#381706] cursor-pointer active:translate-y-[1px]'
                }
              >
                挥斧砍下！(Space)
              </button>
            </div>
          </>
        ) : (
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={onSuccess}
              className="px-4 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#4f8f46] to-[#32642c] hover:from-[#5ea454] hover:to-[#3b7534] border-2 border-[#1d3b18] shadow-[0_2px_0_#172d13] cursor-pointer"
            >
              收下木头 (Space)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
