import { ChevronDown, ChevronUp } from 'lucide-react';
import { formatCurrency, type DifficultyId } from '../game/rules';

interface BottomDockProps {
  difficulty: DifficultyId;
  bet: number;
  lastWin: number;
  streak: number;
  currentPayout: number;
  canAdjust: boolean;
  isShooting: boolean;
  canShootNewRound: boolean;
  onStepDifficulty: (dir: 1 | -1) => void;
  onStepBet: (dir: 1 | -1) => void;
  onPrimaryAction: () => void;
}

export function BottomDock({
  difficulty,
  bet,
  lastWin,
  streak,
  currentPayout,
  canAdjust,
  isShooting,
  canShootNewRound,
  onStepDifficulty,
  onStepBet,
  onPrimaryAction,
}: BottomDockProps) {
  const isClaimable = streak > 0 && !isShooting;
  const isPlayable = streak === 0 && !isShooting && canShootNewRound;

  return (
    <div className="fixed bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(96vw,880px)] pointer-events-none">
      {/* Desktop: twin angled dark-terracotta wings leaving a true open circular cradle for the ball */}
      <div className="relative flex flex-wrap sm:flex-nowrap items-end justify-between gap-2 sm:gap-0">
        {/* Left Wing: DIFFICULTY + BET */}
        <div
          className="pointer-events-auto flex items-stretch gap-2 flex-1 min-w-[240px] sm:max-w-[356px] p-2.5 sm:p-3 rounded-[20px] sm:rounded-r-[34px] bg-[#4c1e0f]/94 border border-[#7c351e]/60 shadow-[0_14px_30px_rgba(0,0,0,0.52)]"
        >
          {/* Difficulty Selector */}
          <div className="flex-1 min-w-[114px] rounded-xl bg-[#43190c]/90 border border-[#8e3d23]/45 px-3 py-2 flex items-center justify-between">
            <div className="leading-tight">
              <div className="text-[10px] font-bold tracking-wider uppercase text-[#c7a08c]">
                Difficulty
              </div>
              <div className="text-sm sm:text-[15px] font-extrabold text-white tracking-wide">
                {difficulty}
              </div>
            </div>
            <div className="flex flex-col -my-1">
              <button
                type="button"
                onClick={() => onStepDifficulty(1)}
                disabled={!canAdjust}
                aria-label="Increase difficulty"
                className="w-6 h-5 flex items-center justify-center text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStepDifficulty(-1)}
                disabled={!canAdjust}
                aria-label="Decrease difficulty"
                className="w-6 h-5 flex items-center justify-center text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bet Selector */}
          <div className="flex-1 min-w-[108px] rounded-xl bg-[#43190c]/90 border border-[#8e3d23]/45 px-3 py-2 flex items-center justify-between">
            <div className="leading-tight">
              <div className="text-[10px] font-bold tracking-wider uppercase text-[#c7a08c]">
                Bet
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-4 h-4 rounded-full bg-white text-[#3f180b] text-[10px] font-black flex items-center justify-center shrink-0">
                  ₹
                </span>
                <span className="font-mono-num text-sm sm:text-[15px] font-bold text-white tabular-nums">
                  {formatCurrency(bet)}
                </span>
              </div>
            </div>
            <div className="flex flex-col -my-1">
              <button
                type="button"
                onClick={() => onStepBet(1)}
                disabled={!canAdjust}
                aria-label="Increase bet"
                className="w-6 h-5 flex items-center justify-center text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStepBet(-1)}
                disabled={!canAdjust}
                aria-label="Decrease bet"
                className="w-6 h-5 flex items-center justify-center text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Center Open Cradle leaving the entire 3D soccer ball + green bottom arrow completely unobstructed */}
        <div
          className="hidden sm:flex flex-col justify-end w-[168px] shrink-0 h-[82px] relative pointer-events-none -z-10"
          aria-hidden="true"
        >
          <div className="h-[16px] w-[228px] -ml-[30px] bg-[#4c1e0f]/94 shadow-[0_10px_24px_rgba(0,0,0,0.45)]" />
        </div>

        {/* Right Wing: Primary CLAIM / PLAY + LAST WIN */}
        <div
          className="pointer-events-auto flex items-stretch gap-2 flex-1 min-w-[240px] sm:max-w-[356px] p-2.5 sm:p-3 rounded-[20px] sm:rounded-l-[34px] bg-[#4c1e0f]/94 border border-[#7c351e]/60 shadow-[0_14px_30px_rgba(0,0,0,0.52)]"
        >
          <button
            type="button"
            onClick={onPrimaryAction}
            disabled={isShooting || (!isClaimable && !isPlayable)}
            data-testid="primary-action-btn"
            className={`flex-[1.25] min-w-[126px] rounded-xl font-display italic font-black text-lg sm:text-[22px] tracking-wider uppercase flex flex-col items-center justify-center leading-none transition-transform active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed ${
              isClaimable
                ? 'bg-[#84cc16] hover:bg-[#9ae622] text-[#112405] shadow-[0_4px_0_#4d7c0f,0_0_20px_rgba(132,204,22,0.5)]'
                : isPlayable
                ? 'bg-[#6b7f2c] hover:bg-[#7f9c28] text-[#eef9c8] border border-[#9ac437]/45 shadow-[0_3px_0_#394713]'
                : 'bg-[#5c5a28]/75 text-[#c8c593]/60 border border-[#7c7838]/30'
            }`}
          >
            {isClaimable ? (
              <>
                <span className="text-[11px] font-sans not-italic font-extrabold tracking-widest opacity-85">
                  CLAIM
                </span>
                <span className="font-mono-num not-italic text-base sm:text-lg font-black tabular-nums mt-0.5">
                  ₹ {formatCurrency(currentPayout)}
                </span>
              </>
            ) : (
              <span>{isShooting ? 'SHOOTING...' : 'PLAY'}</span>
            )}
          </button>

          {/* Last Win Display */}
          <div className="flex-1 min-w-[102px] rounded-xl bg-[#43190c]/90 border border-[#8e3d23]/45 px-3 py-2 flex flex-col justify-center leading-tight">
            <div className="text-[10px] font-bold tracking-wider uppercase text-[#c7a08c] whitespace-nowrap">
              Last win
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-4 h-4 rounded-full bg-white text-[#3f180b] text-[10px] font-black flex items-center justify-center shrink-0">
                ₹
              </span>
              <span className="font-mono-num text-sm sm:text-[15px] font-bold text-white tabular-nums">
                {formatCurrency(lastWin)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
