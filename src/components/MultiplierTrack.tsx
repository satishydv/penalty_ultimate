import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMultiplier } from '../game/rules';

interface MultiplierTrackProps {
  multipliers: number[];
  streak: number;
  windowStart: number;
  onShiftWindow: (delta: -1 | 1) => void;
}

const VISIBLE_COUNT = 6;

export function MultiplierTrack({
  multipliers,
  streak,
  windowStart,
  onShiftWindow,
}: MultiplierTrackProps) {
  const maxStart = Math.max(0, multipliers.length - VISIBLE_COUNT);
  const clampedStart = Math.max(0, Math.min(maxStart, windowStart));
  const slice = multipliers.slice(clampedStart, clampedStart + VISIBLE_COUNT);

  const canGoLeft = clampedStart > 0;
  const canGoRight = clampedStart < maxStart;

  // Progress bar fill within the visible 6-node window
  const localStreak = streak - clampedStart;
  const progressPct =
    localStreak <= 0
      ? 0
      : Math.min(100, (localStreak / Math.max(1, slice.length - 1)) * 100);

  return (
    <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 w-[min(92vw,860px)] pointer-events-none select-none">
      <div className="relative flex items-center pointer-events-auto">
        <button
          type="button"
          onClick={() => onShiftWindow(-1)}
          disabled={!canGoLeft}
          aria-label="Previous multipliers"
          className="w-7 h-7 rounded-full flex items-center justify-center text-white/85 hover:text-white disabled:opacity-30 transition-opacity shrink-0 cursor-pointer disabled:cursor-default"
        >
          <ChevronLeft className="w-4 h-4 drop-shadow" />
        </button>

        {/* Horizontal track matching screenshot */}
        <div className="relative flex-1 mx-1 pt-2 pb-7">
          {/* Background glass bar (no backdrop-filter over WebGL!) */}
          <div className="relative h-2.5 rounded-full bg-[#334155]/45 border border-white/25 overflow-visible shadow-sm">
            {/* Active green fill bar */}
            {progressPct > 0 && (
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[#84cc16] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            )}

            {/* Milestone nodes */}
            <div className="absolute inset-0 flex items-center justify-between">
              {slice.map((mult, idx) => {
                const absStep = clampedStart + idx;
                const isCurrent = absStep === streak;
                const isPassed = absStep < streak;

                return (
                  <div
                    key={absStep}
                    className="relative flex flex-col items-center"
                  >
                    {isCurrent ? (
                      <div className="w-7 h-7 -mt-0.5 flex items-center justify-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-transform duration-200">
                        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
                          <circle cx="16" cy="16" r="14.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
                          <polygon points="16,9 21,13 19,19 13,19 11,13" fill="#111827" />
                          <path d="M16,9 L16,2 M21,13 L29,10 M19,19 L25,26 M13,19 L7,26 M11,13 L3,10" stroke="#111827" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                      </div>
                    ) : (
                      <div
                        className={`w-4 h-4 rounded-full border-2 transition-colors ${
                          isPassed
                            ? 'bg-[#a3e635] border-white shadow-[0_0_8px_rgba(163,230,53,0.75)]'
                            : 'bg-white border-white/90 shadow-sm'
                        }`}
                      />
                    )}

                    {/* Bold italic white stroked label underneath */}
                    <span
                      className={`absolute top-[22px] font-display italic font-black text-[18px] sm:text-[22px] leading-none whitespace-nowrap tracking-tight ${
                        isCurrent
                          ? streak > 0
                            ? 'text-[#bef264] multiplier-stroke-active scale-105'
                            : 'text-white multiplier-stroke'
                          : isPassed
                          ? 'text-[#d9f99d] multiplier-stroke'
                          : 'text-white multiplier-stroke'
                      }`}
                    >
                      {formatMultiplier(mult)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onShiftWindow(1)}
          disabled={!canGoRight}
          aria-label="Next multipliers"
          className="w-7 h-7 rounded-full flex items-center justify-center text-white/85 hover:text-white disabled:opacity-30 transition-opacity shrink-0 cursor-pointer disabled:cursor-default"
        >
          <ChevronRight className="w-4 h-4 drop-shadow" />
        </button>
      </div>
    </div>
  );
}
