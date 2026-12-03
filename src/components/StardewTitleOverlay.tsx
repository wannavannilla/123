import React from 'react';

interface StardewTitleOverlayProps {
  visible: boolean;
}

export const StardewTitleOverlay: React.FC<StardewTitleOverlayProps> = ({ visible }) => {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex items-center justify-center z-30 transition-all duration-[2000ms] ease-out ${
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'
      }`}
    >
      <div className="relative flex flex-col items-center">
        <svg
          viewBox="0 0 460 156"
          className="w-[340px] sm:w-[540px] md:w-[660px] h-auto drop-shadow-[0_6px_0_rgba(40,15,6,0.68)]"
          role="img"
          aria-label="茶之屋 Tea House"
        >
          <defs>
            <linearGradient id="stardewWoodGold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF7CA" />
              <stop offset="30%" stopColor="#FAD06A" />
              <stop offset="65%" stopColor="#E48428" />
              <stop offset="100%" stopColor="#B34A16" />
            </linearGradient>
            <linearGradient id="stardewSubCream" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF2" />
              <stop offset="62%" stopColor="#FFE4A0" />
              <stop offset="100%" stopColor="#E3A34E" />
            </linearGradient>
          </defs>

          {/* 3D stepped mahogany shadow for 茶之屋 */}
          <text
            x="230"
            y="92"
            textAnchor="middle"
            fill="#3B190A"
            stroke="#3B190A"
            strokeWidth="15"
            strokeLinejoin="round"
            style={{
              fontFamily: '"Noto Sans SC", system-ui, sans-serif',
              fontWeight: 900,
              fontSize: '88px',
              letterSpacing: '14px',
            }}
            transform="translate(0, 5)"
          >
            茶之屋
          </text>

          {/* Main Stardew carved honey-oak & gold lettering: 茶之屋 */}
          <text
            x="230"
            y="92"
            textAnchor="middle"
            fill="url(#stardewWoodGold)"
            stroke="#461E0C"
            strokeWidth="11"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            style={{
              fontFamily: '"Noto Sans SC", system-ui, sans-serif',
              fontWeight: 900,
              fontSize: '88px',
              letterSpacing: '14px',
            }}
          >
            茶之屋
          </text>

          {/* Smaller English subtitle centered cleanly underneath: Tea House */}
          <text
            x="230"
            y="136"
            textAnchor="middle"
            fill="#3B190A"
            stroke="#3B190A"
            strokeWidth="7"
            strokeLinejoin="round"
            style={{
              fontFamily: '"Silkscreen", monospace',
              fontWeight: 700,
              fontSize: '21px',
              letterSpacing: '4px',
            }}
            transform="translate(0, 2.5)"
          >
            Tea House
          </text>
          <text
            x="230"
            y="136"
            textAnchor="middle"
            fill="url(#stardewSubCream)"
            stroke="#461E0C"
            strokeWidth="5"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            style={{
              fontFamily: '"Silkscreen", monospace',
              fontWeight: 700,
              fontSize: '21px',
              letterSpacing: '4px',
            }}
          >
            Tea House
          </text>
        </svg>
      </div>
    </div>
  );
};
