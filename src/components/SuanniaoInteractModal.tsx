import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface SuanniaoInteractModalProps {
  following: boolean;
  onPet: () => void;
  onToggleFollow: () => void;
  onClose: () => void;
}

export const SuanniaoInteractModal: React.FC<SuanniaoInteractModalProps> = ({
  following,
  onPet,
  onToggleFollow,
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="与蒜鸟互动"
      onClick={onClose}
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#180c07]/40 backdrop-blur-[1px] p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="stardew-panel relative w-full max-w-[320px] rounded-sm px-5 py-4 text-[#3d200d] shadow-2xl select-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="absolute top-2.5 right-2.5 w-6 h-6 rounded-sm bg-gradient-to-b from-[#b86f3a] to-[#6e3116] hover:from-[#d18348] hover:to-[#843c1b] border-2 border-[#260e07] flex items-center justify-center text-[#fff2d2] cursor-pointer"
        >
          <X className="w-3.5 h-3.5 stroke-[2.6]" />
        </button>

        <div className="flex items-center gap-2.5 pr-6 mb-3">
          <span className="text-2xl leading-none">🐣</span>
          <div>
            <h3 className="text-sm font-bold text-[#6e2e11]">蒜鸟</h3>
            <p className="text-[11px] text-[#7a4b2b]">
              {following
                ? '“啾啾~” 蒜鸟正歪着头看着你。'
                : '蒜鸟正乖乖待在茶屋二楼床边的小窝旁。'}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onPet}
            className="w-full py-2 rounded-sm text-xs sm:text-sm font-bold text-[#fff8e4] bg-gradient-to-b from-[#e06a7a] to-[#b54052] hover:from-[#ec7888] hover:to-[#c44a5d] border-2 border-[#591923] shadow-[0_2px_0_#401017] cursor-pointer active:translate-y-[1px]"
          >
            💕 爱抚蒜鸟
          </button>

          <button
            type="button"
            onClick={onToggleFollow}
            className="stardew-btn w-full py-2 rounded-sm text-xs sm:text-sm font-bold text-[#4d260e] cursor-pointer"
          >
            {following ? '🏠 让它回家（回茶屋2楼床边）' : '🐾 带它出门（跟随冒险）'}
          </button>
        </div>
      </div>
    </div>
  );
};
