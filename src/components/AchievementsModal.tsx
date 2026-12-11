import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  ACHIEVEMENT_LIST,
  AchievementCategory,
  AchievementCounters,
  AchievementIconKind,
} from '../game/achievementsData';

interface AchievementsModalProps {
  counters: AchievementCounters;
  onClose: () => void;
}

function PixelTrophyEmblem() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-7 h-7 shrink-0"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="6" y="3" width="12" height="2" fill="#FFF099" />
      <rect x="5" y="5" width="14" height="5" fill="#F2B830" />
      <rect x="3" y="5" width="2" height="4" fill="#D98B1E" />
      <rect x="19" y="5" width="2" height="4" fill="#D98B1E" />
      <rect x="6" y="10" width="12" height="3" fill="#DE9320" />
      <rect x="8" y="13" width="8" height="2" fill="#BD7316" />
      <rect x="10" y="15" width="4" height="3" fill="#DE9320" />
      <rect x="7" y="18" width="10" height="2" fill="#8C4914" />
      <rect x="6" y="20" width="12" height="2" fill="#592A0B" />
      <rect x="11" y="6" width="2" height="3" fill="#FFF8D2" />
    </svg>
  );
}

function AchievementPixelIcon({
  kind,
  unlocked,
}: {
  kind: AchievementIconKind;
  unlocked: boolean;
}) {
  const fg = unlocked ? undefined : '#7A644C';
  return (
    <svg
      viewBox="0 0 16 16"
      className={`w-7 h-7 ${unlocked ? '' : 'opacity-65'}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {kind === 'teacup' && (
        <>
          <rect x="6" y="2" width="1" height="2" fill={fg ?? '#FFFDF4'} />
          <rect x="9" y="1" width="1" height="3" fill={fg ?? '#FFFDF4'} />
          <rect x="3" y="6" width="9" height="5" fill={fg ?? '#7AB5A6'} />
          <rect x="4" y="6" width="7" height="2" fill={fg ?? '#CBEAE0'} />
          <rect x="12" y="7" width="2" height="3" fill={fg ?? '#5A8D80'} />
          <rect x="4" y="11" width="7" height="2" fill={fg ?? '#477266'} />
          <rect x="2" y="13" width="11" height="1" fill={fg ?? '#9E683B'} />
        </>
      )}
      {kind === 'master_cup' && (
        <>
          <rect x="3" y="5" width="10" height="6" fill={fg ?? '#F4EFE4'} />
          <rect x="3" y="5" width="10" height="1" fill={fg ?? '#E0AC3A'} />
          <rect x="5" y="7" width="2" height="2" fill={fg ?? '#3C6EA8'} />
          <rect x="9" y="7" width="2" height="2" fill={fg ?? '#3C6EA8'} />
          <rect x="7" y="9" width="2" height="1" fill={fg ?? '#4C86C4'} />
          <rect x="4" y="11" width="8" height="2" fill={fg ?? '#C9C0AF'} />
          <rect x="5" y="13" width="6" height="1" fill={fg ?? '#877C6C'} />
        </>
      )}
      {kind === 'cat' && (
        <>
          <rect x="3" y="3" width="2" height="3" fill={fg ?? '#E89242'} />
          <rect x="11" y="3" width="2" height="3" fill={fg ?? '#E89242'} />
          <rect x="3" y="5" width="10" height="7" fill={fg ?? '#F4AA58'} />
          <rect x="5" y="8" width="6" height="4" fill={fg ?? '#FFF6E8'} />
          <rect x="5" y="7" width="1" height="1" fill={fg ?? '#2E1E14'} />
          <rect x="10" y="7" width="1" height="1" fill={fg ?? '#2E1E14'} />
          <rect x="7" y="9" width="2" height="1" fill={fg ?? '#E27A84'} />
          <rect x="5" y="12" width="6" height="1" fill={fg ?? '#D94B38'} />
        </>
      )}
      {kind === 'wardrobe' && (
        <>
          <rect x="3" y="2" width="10" height="12" fill={fg ?? '#7A3E1D'} />
          <rect x="4" y="3" width="3" height="9" fill={fg ?? '#9E542B'} />
          <rect x="9" y="3" width="3" height="9" fill={fg ?? '#9E542B'} />
          <rect x="7" y="7" width="2" height="1" fill={fg ?? '#F2C963'} />
          <rect x="4" y="13" width="2" height="1" fill={fg ?? '#4B220E'} />
          <rect x="10" y="13" width="2" height="1" fill={fg ?? '#4B220E'} />
        </>
      )}
      {kind === 'sun_tea' && (
        <>
          <rect x="2" y="5" width="12" height="7" fill={fg ?? '#C99652'} />
          <rect x="3" y="6" width="10" height="5" fill={fg ?? '#E2B46E'} />
          <rect x="4" y="7" width="3" height="2" fill={fg ?? '#528A42'} />
          <rect x="8" y="8" width="4" height="2" fill={fg ?? '#6EA34E'} />
          <rect x="6" y="6" width="3" height="2" fill={fg ?? '#3B6E32'} />
          <rect x="11" y="2" width="2" height="2" fill={fg ?? '#F5C442'} />
        </>
      )}
      {kind === 'bed' && (
        <>
          <rect x="2" y="4" width="2" height="9" fill={fg ?? '#6B3818'} />
          <rect x="12" y="7" width="2" height="6" fill={fg ?? '#6B3818'} />
          <rect x="4" y="7" width="3" height="2" fill={fg ?? '#FFF7E8'} />
          <rect x="7" y="7" width="5" height="3" fill={fg ?? '#C85644'} />
          <rect x="4" y="10" width="8" height="2" fill={fg ?? '#9D6030'} />
          <rect x="11" y="2" width="3" height="1" fill={fg ?? '#F8DE80'} />
        </>
      )}
      {kind === 'milk' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill={fg ?? '#C45A46'} />
          <rect x="5" y="4" width="6" height="2" fill={fg ?? '#E3ECF2'} />
          <rect x="4" y="6" width="8" height="8" fill={fg ?? '#F8FCFF'} />
          <rect x="5" y="8" width="6" height="4" fill={fg ?? '#DCEAF5'} />
          <rect x="6" y="9" width="4" height="2" fill={fg ?? '#6290C2'} />
        </>
      )}
      {kind === 'creamery' && (
        <>
          <rect x="2" y="5" width="5" height="8" fill={fg ?? '#F8FCFF'} />
          <rect x="3" y="3" width="3" height="2" fill={fg ?? '#C45A46'} />
          <rect x="9" y="4" width="5" height="9" fill={fg ?? '#FFF7D6'} />
          <rect x="10" y="2" width="3" height="2" fill={fg ?? '#E0A42B'} />
          <rect x="3" y="8" width="3" height="3" fill={fg ?? '#6290C2'} />
          <rect x="10" y="7" width="3" height="3" fill={fg ?? '#D98628'} />
        </>
      )}
      {kind === 'fish' && (
        <>
          <rect x="4" y="5" width="7" height="5" fill={fg ?? '#5A9BD4'} />
          <rect x="3" y="6" width="2" height="3" fill={fg ?? '#7BC0F0'} />
          <rect x="11" y="6" width="2" height="3" fill={fg ?? '#3C75AD'} />
          <rect x="13" y="5" width="1" height="5" fill={fg ?? '#3C75AD'} />
          <rect x="5" y="7" width="1" height="1" fill={fg ?? '#1E2D3D'} />
          <rect x="6" y="4" width="3" height="1" fill={fg ?? '#8DD1FA'} />
        </>
      )}
      {kind === 'angler' && (
        <>
          <rect x="2" y="12" width="12" height="2" fill={fg ?? '#4A8EC2'} />
          <rect x="3" y="10" width="2" height="2" fill={fg ?? '#9C6234'} />
          <rect x="5" y="4" width="1" height="6" fill={fg ?? '#7A4720'} />
          <rect x="6" y="3" width="5" height="1" fill={fg ?? '#7A4720'} />
          <rect x="11" y="4" width="1" height="5" fill={fg ?? '#DCEEFF'} />
          <rect x="10" y="9" width="3" height="2" fill={fg ?? '#E85642'} />
        </>
      )}
      {kind === 'egg_honey' && (
        <>
          <rect x="2" y="7" width="5" height="6" fill={fg ?? '#FFF4DF'} />
          <rect x="3" y="6" width="3" height="1" fill={fg ?? '#FFF4DF'} />
          <rect x="8" y="6" width="6" height="7" fill={fg ?? '#E69B2E'} />
          <rect x="9" y="4" width="4" height="2" fill={fg ?? '#A86420'} />
          <rect x="9" y="8" width="4" height="3" fill={fg ?? '#FFD25A'} />
        </>
      )}
      {kind === 'cow' && (
        <>
          <rect x="3" y="4" width="10" height="8" fill={fg ?? '#FAF7F0'} />
          <rect x="4" y="5" width="3" height="3" fill={fg ?? '#342B28'} />
          <rect x="10" y="6" width="2" height="3" fill={fg ?? '#342B28'} />
          <rect x="5" y="9" width="6" height="3" fill={fg ?? '#F4B6BE'} />
          <rect x="3" y="3" width="2" height="1" fill={fg ?? '#C9A472'} />
          <rect x="11" y="3" width="2" height="1" fill={fg ?? '#C9A472'} />
          <rect x="5" y="7" width="1" height="1" fill={fg ?? '#1E1614'} />
          <rect x="10" y="7" width="1" height="1" fill={fg ?? '#1E1614'} />
        </>
      )}
      {kind === 'street' && (
        <>
          <rect x="2" y="10" width="12" height="4" fill={fg ?? '#8F897E'} />
          <rect x="3" y="11" width="3" height="2" fill={fg ?? '#B2ACA0'} />
          <rect x="8" y="11" width="4" height="2" fill={fg ?? '#B2ACA0'} />
          <rect x="4" y="3" width="8" height="5" fill={fg ?? '#C46444'} />
          <rect x="5" y="8" width="6" height="2" fill={fg ?? '#F4DEBE'} />
          <rect x="7" y="4" width="2" height="3" fill={fg ?? '#FFE07D'} />
        </>
      )}
      {kind === 'camellia' && (
        <>
          <rect x="7" y="9" width="2" height="5" fill={fg ?? '#48823E'} />
          <rect x="4" y="10" width="3" height="2" fill={fg ?? '#5FA04E'} />
          <rect x="4" y="3" width="8" height="6" fill={fg ?? '#E65E6E'} />
          <rect x="5" y="4" width="6" height="4" fill={fg ?? '#F78A98'} />
          <rect x="7" y="5" width="2" height="2" fill={fg ?? '#FFD85A'} />
        </>
      )}
      {kind === 'pastry' && (
        <>
          <rect x="3" y="7" width="10" height="5" fill={fg ?? '#DE9A46'} />
          <rect x="4" y="5" width="8" height="3" fill={fg ?? '#F2B862'} />
          <rect x="5" y="4" width="6" height="1" fill={fg ?? '#FCE0A2'} />
          <rect x="6" y="8" width="4" height="2" fill={fg ?? '#C94E3E'} />
          <rect x="2" y="12" width="12" height="1" fill={fg ?? '#7A4720'} />
        </>
      )}
      {kind === 'sailboat' && (
        <>
          <rect x="7" y="2" width="1" height="8" fill={fg ?? '#6B3818'} />
          <rect x="8" y="3" width="4" height="5" fill={fg ?? '#FFF7E8'} />
          <rect x="4" y="5" width="3" height="3" fill={fg ?? '#F2C994'} />
          <rect x="2" y="10" width="12" height="2" fill={fg ?? '#9C5B2C'} />
          <rect x="4" y="12" width="8" height="1" fill={fg ?? '#6E3A18'} />
          <rect x="1" y="13" width="14" height="1" fill={fg ?? '#4A8EC2'} />
        </>
      )}
      {kind === 'suanniao' && (
        <>
          <rect x="7" y="2" width="2" height="2" fill={fg ?? '#68A846'} />
          <rect x="4" y="4" width="8" height="8" fill={fg ?? '#FAF6EC'} />
          <rect x="5" y="5" width="6" height="6" fill={fg ?? '#FFFDF8'} />
          <rect x="6" y="7" width="1" height="1" fill={fg ?? '#2A1D17'} />
          <rect x="9" y="7" width="1" height="1" fill={fg ?? '#2A1D17'} />
          <rect x="7" y="8" width="2" height="1" fill={fg ?? '#F29A2E'} />
          <rect x="5" y="12" width="2" height="2" fill={fg ?? '#F29A2E'} />
          <rect x="9" y="12" width="2" height="2" fill={fg ?? '#F29A2E'} />
        </>
      )}
      {kind === 'compass' && (
        <>
          <rect x="4" y="3" width="8" height="10" fill={fg ?? '#D9A042'} />
          <rect x="3" y="4" width="10" height="8" fill={fg ?? '#D9A042'} />
          <rect x="5" y="5" width="6" height="6" fill={fg ?? '#FFF4D8'} />
          <rect x="7" y="5" width="2" height="3" fill={fg ?? '#C94436'} />
          <rect x="7" y="8" width="2" height="3" fill={fg ?? '#3C6EA8'} />
        </>
      )}
    </svg>
  );
}

const CATEGORY_TABS: ReadonlyArray<{ id: AchievementCategory; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'cabin', label: '茶屋' },
  { id: 'pasture', label: '牧场' },
  { id: 'town', label: '小镇' },
];

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ counters, onClose }) => {
  const [category, setCategory] = useState<AchievementCategory>('all');
  const [onlyPending, setOnlyPending] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'escape' || key === 'j') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const stats = useMemo(() => {
    let unlockedCount = 0;
    let earnedStars = 0;
    let totalStars = 0;
    const byCategory: Record<Exclude<AchievementCategory, 'all'>, { done: number; total: number }> = {
      cabin: { done: 0, total: 0 },
      pasture: { done: 0, total: 0 },
      town: { done: 0, total: 0 },
    };

    for (const ach of ACHIEVEMENT_LIST) {
      totalStars += ach.starTier;
      byCategory[ach.category].total += 1;
      const prog = ach.getProgress(counters);
      const isDone = Boolean(counters.unlockedAt[ach.id]) || prog.current >= prog.target;
      if (isDone) {
        unlockedCount += 1;
        earnedStars += ach.starTier;
        byCategory[ach.category].done += 1;
      }
    }

    const totalCount = ACHIEVEMENT_LIST.length;
    const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;
    return { unlockedCount, totalCount, pct, earnedStars, totalStars, byCategory };
  }, [counters]);

  const visibleAchievements = useMemo(() => {
    return ACHIEVEMENT_LIST.filter((ach) => {
      if (category !== 'all' && ach.category !== category) return false;
      const prog = ach.getProgress(counters);
      const unlocked = Boolean(counters.unlockedAt[ach.id]) || prog.current >= prog.target;
      if (onlyPending && unlocked) return false;
      return true;
    });
  }, [category, onlyPending, counters]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="茶谷风物成就录"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/50 backdrop-blur-[2px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[660px] max-h-[88vh] flex flex-col rounded-sm px-4 sm:px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭成就面板"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.6]" />
        </button>

        {/* Stardew Header */}
        <div className="flex items-center gap-3 pr-9">
          <div className="w-11 h-11 shrink-0 rounded-sm border-2 border-[#6b3818] bg-gradient-to-b from-[#8b4c21] to-[#623112] flex items-center justify-center shadow-inner">
            <PixelTrophyEmblem />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base sm:text-lg font-bold text-[#62260d] tracking-wide">
              茶谷风物成就录
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#734222] tabular-nums">
              <span>
                已解锁 <strong className="text-[#5e240c]">{stats.unlockedCount}</strong> /{' '}
                {stats.totalCount}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                星辉 <strong className="text-[#9e5c10]">{stats.earnedStars}</strong> /{' '}
                {stats.totalStars} ★
              </span>
              <span aria-hidden="true">·</span>
              <span>
                茶屋 {stats.byCategory.cabin.done}/{stats.byCategory.cabin.total}
              </span>
              <span aria-hidden="true">/</span>
              <span>
                牧场 {stats.byCategory.pasture.done}/{stats.byCategory.pasture.total}
              </span>
              <span aria-hidden="true">/</span>
              <span>
                小镇 {stats.byCategory.town.done}/{stats.byCategory.town.total}
              </span>
            </div>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <span className="text-sm font-bold text-[#6e2e11]">{stats.pct}%</span>
          </div>
        </div>

        {/* Overall Completion Bar */}
        <div className="mt-2.5 h-2.5 w-full rounded-sm border-2 border-[#6b3818] bg-[#d8b17e]/65 overflow-hidden">
          <div
            style={{ width: `${stats.pct}%` }}
            className="h-full bg-gradient-to-r from-[#d98b1e] via-[#efb93c] to-[#ffe074] transition-[width] duration-300"
          />
        </div>

        {/* Category Tabs & Pending Toggle */}
        <div className="mt-3 mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              const countText =
                tab.id === 'all'
                  ? `${stats.unlockedCount}/${stats.totalCount}`
                  : `${stats.byCategory[tab.id].done}/${stats.byCategory[tab.id].total}`;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setCategory(tab.id);
                  }}
                  className={`px-3 py-1 rounded-sm border-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums ${
                    active
                      ? 'bg-[#7c3b16] border-[#3d1c08] text-[#fff6de] shadow-inner'
                      : 'bg-[#f4d8a8] border-[#965c2e] text-[#5e2f12] hover:bg-[#fae4bd]'
                  }`}
                >
                  {tab.label} ({countText})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOnlyPending((v) => !v);
            }}
            className={`px-2.5 py-1 rounded-sm border-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              onlyPending
                ? 'bg-[#5a7d3c] border-[#2f491a] text-[#fff9e6]'
                : 'bg-[#edd1a2] border-[#965c2e] text-[#5e2f12] hover:bg-[#f7dfb4]'
            }`}
          >
            {onlyPending ? '仅看未解锁 · 开' : '仅看未解锁'}
          </button>
        </div>

        {/* Achievement Cards Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {visibleAchievements.length === 0 ? (
            <div className="rounded-sm border-2 border-[#a58564] bg-[#f7e7c8]/80 px-4 py-8 text-center">
              <p className="text-sm font-bold text-[#62260d]">
                当前分类下的所有成就都已解锁！
              </p>
              <p className="mt-1 text-xs text-[#7a4b2b]">
                切换为“全部”或取消“仅看未解锁”，可随时回顾已完成里程碑。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {visibleAchievements.map((ach) => {
                const prog = ach.getProgress(counters);
                const unlockedDate = counters.unlockedAt[ach.id];
                const unlocked = Boolean(unlockedDate) || prog.current >= prog.target;
                const pct = Math.min(
                  100,
                  Math.round((Math.min(prog.current, prog.target) / prog.target) * 100)
                );
                const stars = '★'.repeat(ach.starTier) + '☆'.repeat(3 - ach.starTier);

                return (
                  <div
                    key={ach.id}
                    className={`flex items-start gap-2.5 rounded-sm border-2 p-2.5 transition-colors ${
                      unlocked
                        ? 'border-[#965624] bg-[#fff5db] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]'
                        : 'border-[#ab8b68] bg-[#e7d0aa]/75'
                    }`}
                  >
                    <div
                      className={`relative w-12 h-12 shrink-0 rounded-sm border-2 flex items-center justify-center ${
                        unlocked
                          ? 'border-[#7c4316] bg-gradient-to-b from-[#ffeec0] to-[#f4c668]'
                          : 'border-[#8a7054] bg-[#d2bc98]'
                      }`}
                    >
                      <AchievementPixelIcon kind={ach.icon} unlocked={unlocked} />
                      {!unlocked && (
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1 -right-1 w-4 h-4 rounded-xs border border-[#5e4630] bg-[#785f46] text-[10px] font-bold text-[#f7e7c8] flex items-center justify-center leading-none"
                        >
                          ?
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4
                          className={`text-sm font-bold truncate ${
                            unlocked ? 'text-[#5e240c]' : 'text-[#5d4732]'
                          }`}
                        >
                          {ach.title}
                        </h4>
                        <span
                          className={`text-[11px] shrink-0 tracking-tight ${
                            unlocked ? 'text-[#c97e16]' : 'text-[#8c7358]'
                          }`}
                          aria-label={`星级 ${ach.starTier}`}
                        >
                          {stars}
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#7a4f2d] tabular-nums">
                        <span className="font-semibold">{ach.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className={unlocked ? 'text-[#396e2c] font-semibold' : 'text-[#7c6147]'}>
                          {unlocked
                            ? `已解锁 ${unlockedDate ?? ''}`.trim()
                            : `进度 ${Math.min(prog.current, prog.target)} / ${prog.target}${prog.unit ?? ''}`}
                        </span>
                      </div>

                      <p
                        className={`mt-1 text-[11px] leading-snug ${
                          unlocked ? 'text-[#4e2d16]' : 'text-[#6a523c]'
                        }`}
                      >
                        {unlocked ? ach.description : ach.hint}
                      </p>

                      {!unlocked && prog.target > 1 && (
                        <div className="mt-1.5 h-1.5 w-full rounded-xs border border-[#8e6e4e] bg-[#cfb690] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full bg-[#b9772c] transition-[width] duration-300"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 pt-2.5 border-t border-[#8c5429]/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7a4b2b]">
          <span>快捷键 J 打开/关闭 · 探索茶屋、牧场与小镇即可点亮里程碑</span>
          <button
            type="button"
            onClick={onClose}
            className="stardew-btn px-3.5 py-1 rounded-sm text-xs font-bold text-[#4d260e] cursor-pointer whitespace-nowrap shrink-0"
          >
            合上成就录
          </button>
        </div>
      </div>
    </div>
  );
};
