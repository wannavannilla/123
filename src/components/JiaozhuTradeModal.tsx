import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface JiaozhuTradeModalProps {
  freshMilkCount: number;
  teaBoxCount: number;
  hasSuanniaoPet: boolean;
  onTradeTea: () => void;
  onTradeSuanniao: () => void;
  onClose: () => void;
}

export const JiaozhuTradeModal: React.FC<JiaozhuTradeModalProps> = ({
  freshMilkCount,
  teaBoxCount,
  hasSuanniaoPet,
  onTradeTea,
  onTradeSuanniao,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const canTradeTea = freshMilkCount >= 2;
  const canTradeSuanniao = !hasSuanniaoPet && freshMilkCount >= 5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="教主的海上货摊"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/45 backdrop-blur-[2px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[440px] rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="离开货摊"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.6]" />
        </button>

        <div className="flex items-center gap-2.5 pr-8 mb-2">
          <span className="text-2xl leading-none">⛵</span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6e2e11]">
              教主的海上货摊 · 以物换物
            </h3>
            <p className="text-[11px] text-[#7a4b2b]">
              “海上之市的航船只收新鲜牧场牛奶，变质的牛奶可换不到好货哦！”
            </p>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-sm border border-[#9e6c46]/60 bg-[#f6e4c1]/85 px-3 py-2 text-xs font-semibold">
          <span>🥛 持有鲜牛奶：<strong className="text-[#7c2e12]">{freshMilkCount}</strong> 瓶</span>
          <span className="text-[#a87c52]">|</span>
          <span>🍵 持有茶叶：<strong className="text-[#2f632b]">{teaBoxCount}</strong> 盒</span>
        </div>

        <div className="space-y-2.5">
          {/* Option 1: 2 Fresh Milk -> 1 Tea Box */}
          <div className="flex items-center justify-between gap-3 rounded-sm border-2 border-[#8c5429] bg-[#fff4d8]/90 p-3 shadow-inner">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 shrink-0 rounded-sm border-2 border-[#6b3919] bg-[#e6f2dc] flex items-center justify-center text-2xl">
                🍵
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#5e240c]">海上春茶礼盒 × 1</div>
                <div className="text-[11px] text-[#6d4528]">
                  需消耗 <strong>2 瓶鲜牛奶</strong> · 作为珍藏茶叶计数留存
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={!canTradeTea}
              onClick={onTradeTea}
              className={`shrink-0 px-3 py-1.5 rounded-sm text-xs font-bold border-2 transition-colors ${
                canTradeTea
                  ? 'bg-gradient-to-b from-[#4f8f46] to-[#32642c] hover:from-[#5ea454] hover:to-[#3b7534] text-[#fff8e4] border-[#1d3b18] shadow-[0_2px_0_#172d13] cursor-pointer active:translate-y-[1px]'
                  : 'bg-[#d4c2a3] text-[#7c6951] border-[#968166] cursor-not-allowed opacity-75'
              }`}
            >
              兑换 (2鲜奶)
            </button>
          </div>

          {/* Option 2: 5 Fresh Milk -> Suanniao Pet (once only) */}
          <div className="flex items-center justify-between gap-3 rounded-sm border-2 border-[#8c5429] bg-[#fff4d8]/90 p-3 shadow-inner">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 shrink-0 rounded-sm border-2 border-[#6b3919] bg-[#fde7e4] flex items-center justify-center text-2xl">
                🐣
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-[#5e240c]">跟随宠物「蒜鸟」</span>
                  <span className="px-1.5 py-0.2 rounded-xs text-[10px] font-bold bg-[#fce2b8] border border-[#c77d24] text-[#8a4508]">
                    限定 1 只
                  </span>
                </div>
                <div className="text-[11px] text-[#6d4528]">
                  {hasSuanniaoPet
                    ? '蒜鸟已经跟着你啦，世上独此一只！'
                    : '需消耗 5 瓶鲜牛奶 · 全场景跟随，可按 E 爱抚或让它回茶屋2楼'}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={!canTradeSuanniao}
              onClick={onTradeSuanniao}
              className={`shrink-0 px-3 py-1.5 rounded-sm text-xs font-bold border-2 transition-colors ${
                canTradeSuanniao
                  ? 'bg-gradient-to-b from-[#d97b2c] to-[#9b4814] hover:from-[#ea8b38] hover:to-[#b0541a] text-[#fff8e4] border-[#4d2209] shadow-[0_2px_0_#381706] cursor-pointer active:translate-y-[1px]'
                  : 'bg-[#d4c2a3] text-[#7c6951] border-[#968166] cursor-not-allowed opacity-75'
              }`}
            >
              {hasSuanniaoPet ? '已领养' : '领养 (5鲜奶)'}
            </button>
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-[#8c5429]/30 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="stardew-btn px-3.5 py-1 rounded-sm text-xs font-bold text-[#4d260e] cursor-pointer"
          >
            告辞 (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
