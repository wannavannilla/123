import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

interface MangaIntroCutsceneProps {
  onComplete: () => void;
}

const TOTAL_DURATION = 10.4; // seconds

// Radial manga speed lines around panel edges matching the comic storyboard aesthetic
function buildSpeedLines(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  count: number,
  seed: number
) {
  const lines: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    w: number;
  }> = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + ((i * 37 + seed) % 13) * 0.012;
    const jitterIn = innerR + ((i * 29 + seed) % 55);
    const x1 = cx + Math.cos(angle) * jitterIn;
    const y1 = cy + Math.sin(angle) * jitterIn;
    const x2 = cx + Math.cos(angle) * outerR;
    const y2 = cy + Math.sin(angle) * outerR;
    const w = i % 3 === 0 ? 2.4 : i % 2 === 0 ? 1.5 : 0.9;
    lines.push({ x1, y1, x2, y2, w });
  }
  return lines;
}

export const MangaIntroCutscene: React.FC<MangaIntroCutsceneProps> = ({
  onComplete,
}) => {
  const [elapsed, setElapsed] = useState(0);
  const completedRef = useRef(false);
  const soundStageRef = useRef(0);

  const speedLinesP2 = useMemo(
    () => buildSpeedLines(760, 170, 175, 420, 42, 7),
    []
  );
  const speedLinesP3 = useMemo(
    () => buildSpeedLines(745, 505, 130, 430, 56, 19),
    []
  );

  useEffect(() => {
    let rafId = 0;
    let start: number | null = null;

    const tick = (now: number) => {
      if (start === null) start = now;
      const t = (now - start) / 1000;
      setElapsed(t);

      if (soundStageRef.current < 1 && t >= 0.08) {
        soundStageRef.current = 1;
        soundEngine.playClick();
      } else if (soundStageRef.current < 2 && t >= 2.7) {
        soundStageRef.current = 2;
        soundEngine.playNapChime();
      } else if (soundStageRef.current < 3 && t >= 5.8) {
        soundStageRef.current = 3;
        soundEngine.playChestToggle(false);
      }

      if (t >= TOTAL_DURATION && !completedRef.current) {
        completedRef.current = true;
        onComplete();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !completedRef.current) {
        completedRef.current = true;
        soundEngine.playClick();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onComplete]);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundEngine.playClick();
    onComplete();
  };

  // Sequential panel activation timings
  const p1Active = elapsed >= 0.05;
  const p2Active = elapsed >= 2.7;
  const p3Active = elapsed >= 5.8;

  // Individual panel entry & focus zoom animations
  const p1Enter = Math.min(1, Math.max(0, (elapsed - 0.05) / 0.5));
  const p2Enter = Math.min(1, Math.max(0, (elapsed - 2.7) / 0.42));
  const p3Enter = Math.min(1, Math.max(0, (elapsed - 5.8) / 0.42));

  const p1Zoom = 1 + Math.min(1, elapsed / 2.7) * 0.06;
  const p2Zoom = p2Active ? 1 + Math.min(1, (elapsed - 2.7) / 3.1) * 0.07 : 1;
  const p3Zoom = p3Active ? 1 + Math.min(1, (elapsed - 5.8) / 3.2) * 0.1 : 1;

  // Brief manga impact shake when Panel 3 (vertigo) slams in
  const p3ShakeAge = elapsed - 5.8;
  const shakeX =
    p3Active && p3ShakeAge < 0.45
      ? Math.sin(p3ShakeAge * 62) * (1 - p3ShakeAge / 0.45) * 6
      : 0;
  const shakeY =
    p3Active && p3ShakeAge < 0.45
      ? Math.cos(p3ShakeAge * 54) * (1 - p3ShakeAge / 0.45) * 4
      : 0;

  // Crisp comic white flash on panel cut-ins
  const p2Flash =
    p2Active && elapsed - 2.7 < 0.25 ? (1 - (elapsed - 2.7) / 0.25) * 0.55 : 0;
  const p3Flash =
    p3Active && elapsed - 5.8 < 0.28 ? (1 - (elapsed - 5.8) / 0.28) * 0.65 : 0;

  // Final blackout ("天旋地转，失去意识") before entering cabin
  const blackout =
    elapsed > 8.9 ? Math.min(1, (elapsed - 8.9) / 1.25) : 0;
  const pageTilt =
    elapsed > 8.8
      ? Math.min(1, (elapsed - 8.8) / 1.4) * -1.8
      : 0;
  const pageScale =
    elapsed > 8.8
      ? 1 + Math.min(1, (elapsed - 8.8) / 1.4) * 0.05
      : 1;

  return (
    <div className="absolute inset-0 z-30 overflow-hidden bg-[#120d0c] select-none">
      <div
        className="w-full h-full transition-transform duration-75"
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px) scale(${pageScale}) rotate(${pageTilt}deg)`,
        }}
      >
        <svg
          viewBox="0 0 1000 750"
          className="w-full h-full block"
          preserveAspectRatio="xMidYMid slice"
          aria-label="苏州园林开场分镜动画"
        >
          <defs>
            {/* Panel 1: Left slanted tall comic frame */}
            <clipPath id="manga-panel-1">
              <polygon points="22,22 428,22 482,728 22,728" />
            </clipPath>
            {/* Panel 2: Upper-right slanted comic frame */}
            <clipPath id="manga-panel-2">
              <polygon points="444,22 978,22 978,326 470,394" />
            </clipPath>
            {/* Panel 3: Lower-right slanted comic frame */}
            <clipPath id="manga-panel-3">
              <polygon points="471,410 978,342 978,728 498,728" />
            </clipPath>
          </defs>

          {/* Clean cream-white manga page background & gutters */}
          <rect width="1000" height="750" fill="#FBF7EE" />

          {/* Subtle unrevealed panel slots */}
          <polygon points="22,22 428,22 482,728 22,728" fill="#181312" />
          <polygon points="444,22 978,22 978,326 470,394" fill="#181312" />
          <polygon points="471,410 978,342 978,728 498,728" fill="#181312" />

          {/* PANEL 1: Sketching calmly in Suzhou Garden */}
          <g
            clipPath="url(#manga-panel-1)"
            style={{
              opacity: p1Enter,
              filter: p2Active ? 'brightness(0.74)' : 'brightness(1)',
              transition: 'filter 450ms ease',
            }}
          >
            <g
              style={{
                transformOrigin: '240px 360px',
                transform: `translateX(${(1 - p1Enter) * -36}px) scale(${p1Zoom})`,
              }}
            >
              <image
                href="/assets/aistudio/1_b9f47019.png"
                x="-69"
                y="22"
                width="882"
                height="706"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
          </g>

          {/* PANEL 2: Chasing the Crimson Butterfly */}
          {p2Active && (
            <g
              clipPath="url(#manga-panel-2)"
              style={{
                opacity: p2Enter,
                filter: p3Active ? 'brightness(0.68)' : 'brightness(1)',
                transition: 'filter 450ms ease',
              }}
            >
              <g
                style={{
                  transformOrigin: '720px 180px',
                  transform: `translate(${(1 - p2Enter) * 44}px, ${
                    (1 - p2Enter) * -28
                  }px) scale(${p2Zoom})`,
                }}
              >
                <image
                  href="/assets/aistudio/2_7e3a0c39.png"
                  x="444"
                  y="-16"
                  width="534"
                  height="427"
                  preserveAspectRatio="xMidYMid slice"
                />
              </g>
              {/* Manga action speed lines along Panel 2 edges */}
              <g opacity={0.42}>
                {speedLinesP2.map((l, idx) => (
                  <line
                    key={idx}
                    x1={l.x1}
                    y1={l.y1}
                    x2={l.x2}
                    y2={l.y2}
                    stroke="#141010"
                    strokeWidth={l.w}
                  />
                ))}
              </g>
              {p2Flash > 0 && (
                <rect
                  x="440"
                  y="16"
                  width="544"
                  height="384"
                  fill="#FFFFFF"
                  opacity={p2Flash}
                />
              )}
            </g>
          )}

          {/* PANEL 3: Sudden Vertigo & Spinning Garden */}
          {p3Active && (
            <g clipPath="url(#manga-panel-3)" style={{ opacity: p3Enter }}>
              <g
                style={{
                  transformOrigin: '735px 510px',
                  transform: `translate(${(1 - p3Enter) * 32}px, ${
                    (1 - p3Enter) * 38
                  }px) scale(${p3Zoom})`,
                }}
              >
                <image
                  href="/assets/aistudio/3_99c0f93b.png"
                  x="471"
                  y="334"
                  width="507"
                  height="406"
                  preserveAspectRatio="xMidYMid slice"
                />
              </g>
              {/* Intense comic radial focus speed lines */}
              <g opacity={0.58}>
                {speedLinesP3.map((l, idx) => (
                  <line
                    key={idx}
                    x1={l.x1}
                    y1={l.y1}
                    x2={l.x2}
                    y2={l.y2}
                    stroke="#141010"
                    strokeWidth={l.w}
                  />
                ))}
              </g>
              {p3Flash > 0 && (
                <rect
                  x="466"
                  y="338"
                  width="518"
                  height="395"
                  fill="#FFFFFF"
                  opacity={p3Flash}
                />
              )}
            </g>
          )}

          {/* Bold comic ink panel borders */}
          <polygon
            points="22,22 428,22 482,728 22,728"
            fill="none"
            stroke="#141010"
            strokeWidth="4.5"
            strokeLinejoin="miter"
          />
          <polygon
            points="444,22 978,22 978,326 470,394"
            fill="none"
            stroke="#141010"
            strokeWidth="4.5"
            strokeLinejoin="miter"
          />
          <polygon
            points="471,410 978,342 978,728 498,728"
            fill="none"
            stroke="#141010"
            strokeWidth="4.5"
            strokeLinejoin="miter"
          />
        </svg>
      </div>

      {/* Unobtrusive Skip button during intro only */}
      <button
        type="button"
        onClick={handleSkip}
        className="stardew-btn absolute top-3 right-3 px-3 py-1.5 rounded-sm text-xs sm:text-sm font-bold text-[#4d260e] z-40"
      >
        跳过
      </button>

      {/* Smooth blackout fadeout ("失去意识") */}
      {blackout > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 bg-[#080508] z-50"
          style={{ opacity: blackout }}
        />
      )}
    </div>
  );
};
