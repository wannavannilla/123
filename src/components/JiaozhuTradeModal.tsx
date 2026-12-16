import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { JIAOZHU_TEA_CANISTER_IMAGE_PATH } from '../game/cabinData';

interface JiaozhuTradeModalProps {
  freshMilkCount: number;
  teaBoxCount: number;
  jiaozhuTeaTradeCount: number;
  oldFriendStoryDone: boolean;
  hasSuanniaoPet: boolean;
  onTradeTea: () => void;
  onTradeSuanniao: () => void;
  onReplayOldFriendStory?: () => void;
  onBoardSeaMarket?: () => void;
  onClose: () => void;
}

export const JiaozhuTradeModal: React.FC<JiaozhuTradeModalProps> = ({
  freshMilkCount,
  teaBoxCount,
  jiaozhuTeaTradeCount,
  oldFriendStoryDone,
  hasSuanniaoPet,
  onTradeTea,
  onTradeSuanniao,
  onReplayOldFriendStory,
  onBoardSeaMarket,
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
  const clampedTrades = Math.min(5, jiaozhuTeaTradeCount);
  const remainingTrades = Math.max(0, 5 - jiaozhuTeaTradeCount);

  const jiaozhuSubtitle = oldFriendStoryDone
    ? '“茶屋与海上之市本就是故交，这只青瓷茶罐回到你手上，老伙计们也跟着安心啦！”'
    : jiaozhuTeaTradeCount >= 3
      ? `“你的泡茶路数越发熟悉了……再换 ${remainingTrades} 次春茶，我有一段茶屋昔日往事与旧物想交给你。”`
      : jiaozhuTeaTradeCount >= 1
        ? '“嗯？你身上这股沉静茶香，倒让我想起当年初建茶屋的那位故人……”'
        : '“海上之市的航船只收新鲜牧场牛奶，变质的牛奶可换不到好货哦！”';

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
        className="stardew-panel relative w-full max-w-[460px] rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="离开货摊"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.6]" />
        </button>

        <div className="flex items-start gap-2.5 pr-8 mb-2">
          <span className="text-2xl leading-none pt-0.5">⛵</span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6e2e11]">
              教主的海上货摊 · 以物换物
            </h3>
            <p className="text-[11px] leading-snug text-[#7a4b2b] mt-0.5">{jiaozhuSubtitle}</p>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-sm border border-[#9e6c46]/60 bg-[#f6e4c1]/85 px-3 py-2 text-xs font-semibold">
          <span>
            🥛 持有鲜牛奶：<strong className="text-[#7c2e12] tabular-nums">{freshMilkCount}</strong> 瓶
          </span>
          <span aria-hidden="true" className="text-[#a87c52]">·</span>
          <span>
            🍵 持有茶叶：<strong className="text-[#2f632b] tabular-nums">{teaBoxCount}</strong> 盒
          </span>
          <span aria-hidden="true" className="text-[#a87c52]">·</span>
          <span>
            {oldFriendStoryDone ? (
              <strong className="text-[#265f5a]">🏺 海上之市故交</strong>
            ) : (
              <>
                ⚓ 兑茶往事：<strong className="text-[#5e240c] tabular-nums">{clampedTrades} / 5</strong> 次
              </>
            )}
          </span>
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
                  需消耗 <strong>2 瓶鲜牛奶</strong> ·{' '}
                  {oldFriendStoryDone
                    ? `已累计兑换 ${jiaozhuTeaTradeCount} 次`
                    : `再兑 ${remainingTrades} 次解锁「海上之市故交」纪念茶罐`}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={!canTradeTea}
              onClick={onTradeTea}
              className={`shrink-0 px-3 py-1.5 rounded-sm text-xs font-bold border-2 transition-colors whitespace-nowrap ${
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
                  <span className="text-[11px] font-semibold text-[#8a4508]">· 限定 1 只</span>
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
              className={`shrink-0 px-3 py-1.5 rounded-sm text-xs font-bold border-2 transition-colors whitespace-nowrap ${
                canTradeSuanniao
                  ? 'bg-gradient-to-b from-[#d97b2c] to-[#9b4814] hover:from-[#ea8b38] hover:to-[#b0541a] text-[#fff8e4] border-[#4d2209] shadow-[0_2px_0_#381706] cursor-pointer active:translate-y-[1px]'
                  : 'bg-[#d4c2a3] text-[#7c6951] border-[#968166] cursor-not-allowed opacity-75'
              }`}
            >
              {hasSuanniaoPet ? '已领养' : '领养 (5鲜奶)'}
            </button>
          </div>

          {/* Unlocked Old-Friend Keepsake Row after 5 tea trades */}
          {oldFriendStoryDone && (
            <div className="flex items-center justify-between gap-3 rounded-sm border-2 border-[#3b6e6a] bg-[#e9f5f1]/95 px-3 py-2.5 shadow-inner">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 shrink-0 rounded-sm border-2 border-[#275450] bg-[#d4ebe4] flex items-center justify-center">
                  <img
                    src={JIAOZHU_TEA_CANISTER_IMAGE_PATH}
                    alt="海雾青瓷纪念茶罐"
                    className="pixel-canvas w-8 h-8 object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1f4b48]">
                    故交信物 · 海雾青瓷纪念茶罐
                  </div>
                  <div className="text-[11px] text-[#3b615d] truncate">
                    已陈列于茶屋博古架 · 商船随时可前往海上之市
                  </div>
                </div>
              </div>
              {onReplayOldFriendStory && (
                <button
                  type="button"
                  onClick={onReplayOldFriendStory}
                  className="stardew-btn shrink-0 px-2.5 py-1 rounded-sm text-[11px] font-bold text-[#4d260e] cursor-pointer whitespace-nowrap"
                >
                  重温往事
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 pt-2 border-t border-[#8c5429]/30 flex flex-wrap items-center justify-between gap-2">
          {oldFriendStoryDone && onBoardSeaMarket ? (
            <button
              type="button"
              onClick={onBoardSeaMarket}
              className="px-3 py-1 rounded-sm text-xs font-bold text-[#fff8e4] bg-gradient-to-b from-[#2f7b75] to-[#1e5450] hover:from-[#39918a] hover:to-[#256661] border-2 border-[#113330] shadow-[0_2px_0_#0b2220] cursor-pointer whitespace-nowrap"
            >
              乘船前往海上之市
            </button>
          ) : (
            <span className="text-[11px] text-[#7a4b2b]">
              {jiaozhuTeaTradeCount > 0 && !oldFriendStoryDone
                ? `已交换 ${jiaozhuTeaTradeCount}/5 次，教主正渐渐忆起往事`
                : '每逢第 1、4、7…日停靠船坞'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="stardew-btn px-3.5 py-1 rounded-sm text-xs font-bold text-[#4d260e] cursor-pointer whitespace-nowrap"
          >
            告辞 (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
