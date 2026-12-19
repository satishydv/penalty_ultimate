import { Info, Maximize2, Minimize2, Menu } from 'lucide-react';
import { formatCurrency } from '../game/rules';

interface TopBarProps {
  balance: number;
  isFullscreen: boolean;
  menuOpen: boolean;
  onHowToPlay: () => void;
  onOpenWallet: () => void;
  onToggleFullscreen: () => void;
  onToggleMenu: () => void;
}

export function TopBar({
  balance,
  isFullscreen,
  menuOpen,
  onHowToPlay,
  onOpenWallet,
  onToggleFullscreen,
  onToggleMenu,
}: TopBarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14 bg-[#0b1118] border-b border-white/10 px-4 sm:px-6 flex items-center justify-between">
      {/* Left Brand Mark matching screenshot */}
      <div className="flex items-center gap-2.5 shrink-0">
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="ballBrandGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          <circle cx="18" cy="18" r="16" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="18" cy="18" r="13.5" fill="url(#ballBrandGrad)" />
          <polygon points="18,10 23,14 21,20 15,20 13,14" fill="#0f172a" />
          <path d="M18,10 L18,4.5 M23,14 L29,11.5 M21,20 L25.5,27 M15,20 L10.5,27 M13,14 L7,11.5" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <div className="leading-[0.86] font-display italic font-black tracking-tight uppercase whitespace-nowrap">
          <div className="text-[19px] text-white">PENALTY</div>
          <div className="text-[16px] text-white/95">UNLIMITED</div>
        </div>
      </div>

      {/* Right Utility Cluster matching screenshot */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onHowToPlay}
          className="h-9 px-3 sm:px-3.5 rounded-md bg-[#1e2630] hover:bg-[#2a3441] text-white/95 text-xs sm:text-[13px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Info className="w-3.5 h-3.5 text-white/80 shrink-0" />
          <span>How to play?</span>
        </button>

        <button
          type="button"
          onClick={onOpenWallet}
          aria-label={`Wallet balance ${formatCurrency(balance)} rupees`}
          className="h-9 min-w-[96px] sm:min-w-[144px] px-3 sm:px-4 rounded-md bg-[#1a222b] hover:bg-[#252f3b] text-white flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="font-mono-num text-sm sm:text-[15px] font-bold tabular-nums">
            {formatCurrency(balance)}
          </span>
          <span className="w-4 h-4 rounded-full bg-white text-[#101820] text-[10px] font-black flex items-center justify-center shrink-0">
            ₹
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className="hidden sm:flex w-9 h-9 rounded-md bg-[#1e2630] hover:bg-[#2a3441] items-center justify-center text-white/85 transition-colors shrink-0 cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleMenu}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
            menuOpen
              ? 'bg-[#2f3b4a] text-white'
              : 'bg-transparent hover:bg-[#1e2630] text-white/90'
          }`}
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
