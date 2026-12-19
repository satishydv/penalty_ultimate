import {
  FileText,
  History,
  Keyboard,
  Music,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { AVATAR_OPTIONS, type PersistedSettings } from '../game/rules';

interface MenuDrawerProps {
  open: boolean;
  settings: PersistedSettings;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleSpacebar: () => void;
  onOpenAvatar: () => void;
  onOpenFair: () => void;
  onOpenRules: () => void;
  onOpenHistory: () => void;
}

export function AvatarIcon({ avatarId, size = 32 }: { avatarId: string; size?: number }) {
  const opt = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
  return (
    <div
      style={{ width: size, height: size, backgroundColor: opt.bg }}
      className="rounded-full border border-white/25 flex items-center justify-center shrink-0 overflow-hidden"
    >
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <circle cx="16" cy="12" r="5.5" fill={opt.accent} />
        <path d="M6.5 28 C6.5 21 10.8 18.5 16 18.5 C21.2 18.5 25.5 21 25.5 28" fill={opt.accent} opacity="0.88" />
        <circle cx="16" cy="11.5" r="2.2" fill={opt.bg} opacity="0.4" />
      </svg>
    </div>
  );
}

function ToggleSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center cursor-pointer ${
        checked ? 'bg-[#22c55e]' : 'bg-[#3b424c]'
      }`}
    >
      <span
        className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function MenuDrawer({
  open,
  settings,
  onToggleSound,
  onToggleMusic,
  onToggleSpacebar,
  onOpenAvatar,
  onOpenFair,
  onOpenRules,
  onOpenHistory,
}: MenuDrawerProps) {
  if (!open) return null;

  return (
    <div
      role="menu"
      aria-label="Game menu"
      className="fixed top-16 right-3 sm:right-5 z-40 w-[264px] rounded-2xl bg-[#14191f] border border-white/10 shadow-[0_18px_42px_rgba(0,0,0,0.65)] p-4 text-white"
    >
      {/* Profile row */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <AvatarIcon avatarId={settings.avatarId} size={34} />
          <span className="text-sm font-bold truncate">{settings.playerId}...</span>
        </div>
        <button
          type="button"
          onClick={onOpenAvatar}
          className="text-xs font-medium text-white/75 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        >
          Change avatar
        </button>
      </div>

      {/* Audio & Input Toggles */}
      <div className="py-3 space-y-3 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[13px] font-semibold text-white/90">
            <Volume2 className="w-4 h-4 text-white/70" />
            <span>Sound</span>
          </div>
          <ToggleSwitch checked={settings.sound} label="Toggle sound effects" onToggle={onToggleSound} />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[13px] font-semibold text-white/90">
            <Music className="w-4 h-4 text-white/70" />
            <span>Music</span>
          </div>
          <ToggleSwitch checked={settings.music} label="Toggle background music" onToggle={onToggleMusic} />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[13px] font-semibold text-white/90">
            <Keyboard className="w-4 h-4 text-white/70" />
            <span>Spacebar for playing</span>
          </div>
          <ToggleSwitch
            checked={settings.spacebarPlay}
            label="Toggle spacebar for playing"
            onToggle={onToggleSpacebar}
          />
        </div>
      </div>

      {/* Utility Actions */}
      <div className="py-2.5 space-y-1">
        <button
          type="button"
          onClick={onOpenFair}
          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13px] font-semibold text-white/85 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-white/65" />
          <span>Provably fair settings</span>
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13px] font-semibold text-white/85 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <FileText className="w-4 h-4 text-white/65" />
          <span>Game rules</span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-[13px] font-semibold text-white/85 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <History className="w-4 h-4 text-white/65" />
          <span>My bet history</span>
        </button>
      </div>

      {/* Footer brand line */}
      <div className="pt-3 mt-1 border-t border-white/10 flex items-center gap-2 text-xs text-white/65">
        <span>Powered by</span>
        <span className="inline-flex items-center font-display italic font-black text-base tracking-tight">
          <span className="px-1 bg-[#facc15] text-[#111827] leading-tight">IN</span>
          <span className="pl-0.5 text-white leading-tight">OUT</span>
        </span>
      </div>
    </div>
  );
}
