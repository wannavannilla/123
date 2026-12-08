import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { PASTURE_FISH_POOL } from '../game/cabinData';
import { DOCK_FISH_POOL } from '../game/dockData';
import { CaughtFishRecord } from '../game/types';

const ALL_FISH_POOL = [...PASTURE_FISH_POOL, ...DOCK_FISH_POOL];

interface FishingDexModalProps {
  records: Record<string, CaughtFishRecord>;
  onClose: () => void;
}

function getRarityBadgeClass(rarity: '常见' | '稀有' | '珍稀', unlocked: boolean): string {
  if (!unlocked) {
    return 'bg-[#e6d7bc] border-[#a58a68] text-[#7c6549]';
  }
  if (rarity === '珍稀') {
    return 'bg-[#fce2b8] border-[#c77d24] text-[#8a4508]';
  }
  if (rarity === '稀有') {
    return 'bg-[#e3f0ff] border-[#5285bd] text-[#285380]';
  }
  return 'bg-[#e7f4dc] border-[#5f964a] text-[#2f5d24]';
}

export const FishingDexModal: React.FC<FishingDexModalProps> = ({ records, onClose }) => {
  const totalCount = ALL_FISH_POOL.length;
  const unlockedCount = ALL_FISH_POOL.filter((fish) => Boolean(records[fish.id])).length;
  const progressPct = Math.round((unlockedCount / totalCount) * 100);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'escape' || key === 'e' || key === 'enter') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="牧场与船坞钓鱼图鉴展板"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/45 backdrop-blur-[2px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[500px] max-h-[88vh] flex flex-col rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭钓鱼图鉴"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.6]" />
        </button>

        <div className="flex items-center gap-2.5 pr-8">
          <span className="text-2xl leading-none">📖</span>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-bold text-[#6e2e11]">
              牧场与船坞 · 钓鱼图鉴
            </h3>
            <p className="text-[11px] text-[#7a4b2b]">
              已收录 {unlockedCount} / {totalCount} 种鱼类（牧场池塘 + 船坞栈桥）
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-sm border border-[#965c2e] bg-[#f7e5c0] text-xs font-bold text-[#6e2e11]">
            {progressPct}%
          </span>
        </div>

        <div className="mt-2 mb-3 h-2 w-full rounded-full border border-[#7b4320] bg-[#cfa372]/55 overflow-hidden">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full bg-gradient-to-r from-[#3f82ad] to-[#65b7d9] transition-[width] duration-300"
          />
        </div>

        <div className="overflow-y-auto pr-1 space-y-2">
          {ALL_FISH_POOL.map((fish) => {
            const record = records[fish.id];
            const unlocked = Boolean(record);

            return (
              <div
                key={fish.id}
                className={`flex items-start gap-3 rounded-sm border-2 p-2.5 transition-colors ${
                  unlocked
                    ? 'border-[#8c5429] bg-[#fff3d6]/90 shadow-sm'
                    : 'border-[#a58564]/80 bg-[#e6cfa8]/55 opacity-85'
                }`}
              >
                <div
                  className={`w-11 h-11 shrink-0 rounded-sm border-2 flex items-center justify-center text-2xl ${
                    unlocked
                      ? 'border-[#5a3b20] bg-[#dceff8]'
                      : 'border-[#8a7054] bg-[#cbb89b]'
                  }`}
                >
                  {unlocked ? (
                    <span>{fish.icon}</span>
                  ) : (
                    <span className="text-base font-bold text-[#6f5a42]">？</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-sm font-bold ${
                        unlocked ? 'text-[#62260d]' : 'text-[#6d5740]'
                      }`}
                    >
                      {unlocked ? record.name : '？？？'}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-xs text-[10px] font-bold border ${getRarityBadgeClass(
                        fish.rarityLabel,
                        unlocked
                      )}`}
                    >
                      稀有度：{fish.rarityLabel}
                    </span>
                    {unlocked && (
                      <span className="ml-auto text-[11px] font-semibold text-[#7b451c]">
                        累计钓获 {record.catchCount} 条
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
                    <span className={unlocked ? 'text-[#3f6b88] font-semibold' : 'text-[#876d52]'}>
                      获取日期：{unlocked ? record.firstCaughtDate : '尚未钓获'}
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] leading-snug text-[#5d391e]">
                    {unlocked
                      ? fish.description
                      : '前往左下角牧场池塘垂钓，钓获该鱼种后即可点亮此条图鉴。'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 pt-2 border-t border-[#8c5429]/30 flex items-center justify-between text-[11px] text-[#7a4b2b]">
          <span>提示：雨天垂钓更容易遇见稀有或珍稀鱼种</span>
          <button
            type="button"
            onClick={onClose}
            className="stardew-btn px-3 py-1 rounded-sm text-xs font-bold text-[#4d260e] cursor-pointer"
          >
            合上图鉴
          </button>
        </div>
      </div>
    </div>
  );
};
