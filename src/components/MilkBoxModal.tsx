import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { MilkBoxBottle } from '../game/types';

interface MilkBoxModalProps {
  bottles: MilkBoxBottle[];
  onDrinkBottle: (bottleId: string) => void;
  onDiscardBottle: (bottleId: string) => void;
  onClose: () => void;
}

export const MilkBoxModal: React.FC<MilkBoxModalProps> = ({
  bottles,
  onDrinkBottle,
  onDiscardBottle,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'escape') {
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
      aria-label="奶箱"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/45 backdrop-blur-[2px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[380px] max-h-[82vh] flex flex-col rounded-sm px-4 py-3.5 text-[#3d200d] shadow-2xl select-none"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm sm:text-base font-bold text-[#6e2e11]">奶箱</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="取消"
            title="取消"
            className="w-7 h-7 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.6]" />
          </button>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-[#8c5429]/25 overflow-y-auto space-y-2">
          {bottles.length === 0 ? (
            <div className="rounded-sm border-2 border-[#a58564]/75 bg-[#f6e8cb]/75 py-6 flex items-center justify-center">
              <span className="text-2xl leading-none opacity-45" aria-hidden="true">
                🥛
              </span>
            </div>
          ) : (
            bottles.map((bottle) => (
              <div
                key={bottle.id}
                className={`flex items-center justify-between gap-2.5 rounded-sm border-2 px-3 py-2 ${
                  bottle.spoiled
                    ? 'border-[#847c44] bg-[#ece3bd]/90'
                    : 'border-[#8c5429] bg-[#fff5de]/95'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 shrink-0 rounded-sm border-2 flex items-center justify-center text-lg ${
                      bottle.spoiled
                        ? 'border-[#6d6634] bg-[#d6d3a3]'
                        : 'border-[#5a3b20] bg-[#e2f2fa]'
                    }`}
                  >
                    {bottle.spoiled ? '🤢' : '🥛'}
                  </div>
                  <span
                    className={`text-sm font-bold truncate ${
                      bottle.spoiled ? 'text-[#544d1f]' : 'text-[#62260d]'
                    }`}
                  >
                    {bottle.spoiled ? '变质牛奶' : '鲜奶'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {bottle.spoiled ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onDiscardBottle(bottle.id)}
                        className="stardew-btn px-2.5 py-1 rounded-sm text-xs font-bold text-[#4d260e] cursor-pointer whitespace-nowrap"
                      >
                        倒掉
                      </button>
                      <button
                        type="button"
                        onClick={() => onDrinkBottle(bottle.id)}
                        className="px-2.5 py-1 rounded-sm border-2 border-[#6e3a1a] bg-[#d8b878] hover:bg-[#cca660] text-xs font-bold text-[#4d220a] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        喝掉
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDrinkBottle(bottle.id)}
                      className="stardew-btn px-3 py-1 rounded-sm text-xs font-bold text-[#4d260e] cursor-pointer whitespace-nowrap"
                    >
                      喝掉
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
