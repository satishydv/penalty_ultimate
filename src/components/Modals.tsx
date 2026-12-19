import { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  formatCurrency,
  formatMultiplier,
  generateSeed,
  type BetRecord,
} from '../game/rules';
import { AvatarIcon } from './MenuDrawer';

export type ActiveModalType =
  | null
  | 'rules'
  | 'history'
  | 'fair'
  | 'avatar'
  | 'wallet';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}

function ModalShell({ title, onClose, children, wide = false }: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-2xl bg-[#14191f] border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.7)] text-white overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="font-display italic font-black text-2xl tracking-wide uppercase">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

interface ModalsProps {
  modal: ActiveModalType;
  balance: number;
  history: BetRecord[];
  avatarId: string;
  clientSeed: string;
  serverSeedHash: string;
  nonce: number;
  onClose: () => void;
  onSelectAvatar: (id: string) => void;
  onUpdateClientSeed: (seed: string) => void;
  onRotateServerSeed: () => void;
  onTopUpBalance: (amount: number) => void;
  onResetBalance: () => void;
}

export function Modals({
  modal,
  balance,
  history,
  avatarId,
  clientSeed,
  serverSeedHash,
  nonce,
  onClose,
  onSelectAvatar,
  onUpdateClientSeed,
  onRotateServerSeed,
  onTopUpBalance,
  onResetBalance,
}: ModalsProps) {
  const [draftSeed, setDraftSeed] = useState(clientSeed);

  if (!modal) return null;

  if (modal === 'rules') {
    return (
      <ModalShell title="How to play" onClose={onClose} wide>
        <div className="space-y-4 text-sm text-white/85 leading-relaxed">
          <p>
            Choose your <strong className="text-white">Difficulty</strong> and{' '}
            <strong className="text-white">Bet</strong>, then click any corner inside the
            goal, press <strong className="text-white">Spacebar</strong>, or hit{' '}
            <strong className="text-[#a3e635]">PLAY</strong> to take your penalty shot.
          </p>
          <p>
            Every goal moves the soccer ball along the multiplier bar at the top. You can{' '}
            <strong className="text-[#a3e635]">CLAIM</strong> your winnings after any goal,
            or push your streak higher for bigger multipliers. If the goalkeeper saves your
            shot, the current streak ends.
          </p>

          <div className="rounded-xl bg-[#0d1218] border border-white/10 p-3.5 text-xs text-white/75 flex flex-wrap gap-x-6 gap-y-2">
            <span><strong className="text-white">Click Goal:</strong> Aim & shoot corner</span>
            <span><strong className="text-white">Keys 1–5:</strong> Pick target corner</span>
            <span><strong className="text-white">Space:</strong> Quick kick</span>
            <span><strong className="text-white">C:</strong> Claim winnings</span>
          </div>

          <div className="pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/60 mb-2">
              Multiplier Ladder (First 6 Goals)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono-num">
                <thead>
                  <tr className="text-left text-white/55 border-b border-white/10">
                    <th className="py-2 pr-3 font-sans uppercase">Mode</th>
                    <th className="py-2 px-2">Goal 1</th>
                    <th className="py-2 px-2">Goal 2</th>
                    <th className="py-2 px-2">Goal 3</th>
                    <th className="py-2 px-2">Goal 4</th>
                    <th className="py-2 px-2">Goal 5</th>
                  </tr>
                </thead>
                <tbody>
                  {DIFFICULTY_ORDER.map((id) => {
                    const cfg = DIFFICULTIES[id];
                    return (
                      <tr key={id} className="border-b border-white/5">
                        <td className="py-2 pr-3 font-sans font-bold text-white">{cfg.label}</td>
                        {cfg.multipliers.slice(1, 6).map((m, i) => (
                          <td key={i} className="py-2 px-2 text-[#bef264]">
                            {formatMultiplier(m)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-white/50">
            Frontend demo mode uses virtual play credits saved locally in your browser.
          </p>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'history') {
    return (
      <ModalShell title="My bet history" onClose={onClose} wide>
        {history.length === 0 ? (
          <div className="py-10 text-center text-sm text-white/60">
            No shots recorded yet. Score a goal or finish a round to see your history here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="text-left text-white/50 border-b border-white/10 uppercase">
                  <th className="py-2 pr-2">Time</th>
                  <th className="py-2 px-2">Mode</th>
                  <th className="py-2 px-2 text-right">Bet</th>
                  <th className="py-2 px-2 text-right">Goals</th>
                  <th className="py-2 px-2 text-right">Mult</th>
                  <th className="py-2 px-2 text-right">Payout</th>
                  <th className="py-2 pl-2 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="font-mono-num">
                {history.map((rec) => (
                  <tr key={rec.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-2.5 pr-2 text-white/70 whitespace-nowrap font-sans">
                      {new Date(rec.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 px-2 font-sans font-semibold text-white/90">
                      {rec.difficulty}
                    </td>
                    <td className="py-2.5 px-2 text-right">₹ {formatCurrency(rec.bet)}</td>
                    <td className="py-2.5 px-2 text-right">{rec.streak}</td>
                    <td className="py-2.5 px-2 text-right text-white/90">
                      {formatMultiplier(rec.multiplier)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold">
                      {rec.payout > 0 ? `₹ ${formatCurrency(rec.payout)}` : '—'}
                    </td>
                    <td
                      className={`py-2.5 pl-2 text-right font-sans font-bold ${
                        rec.result === 'WON' ? 'text-[#84cc16]' : 'text-[#f87171]'
                      }`}
                    >
                      {rec.result}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ModalShell>
    );
  }

  if (modal === 'fair') {
    return (
      <ModalShell title="Provably fair settings" onClose={onClose}>
        <div className="space-y-4 text-sm">
          <p className="text-white/75 text-xs leading-relaxed">
            Each shot combines the Server Seed, your Client Seed, and the incrementing Nonce
            to determine the outcome deterministically.
          </p>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-white/55 mb-1.5">
              Client seed
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={draftSeed}
                onChange={(e) => setDraftSeed(e.target.value)}
                maxLength={40}
                className="flex-1 h-10 rounded-lg bg-[#0d1218] border border-white/15 px-3 text-sm font-mono-num text-white focus:border-[#84cc16] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setDraftSeed(generateSeed(16))}
                aria-label="Generate random client seed"
                className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const trimmed = draftSeed.trim();
                if (trimmed) onUpdateClientSeed(trimmed);
              }}
              className="mt-2 h-9 px-4 rounded-lg bg-[#84cc16] hover:bg-[#9ae622] text-[#112405] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            >
              Save client seed
            </button>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white/55 mb-1">
              Active server seed hash
            </div>
            <div className="p-2.5 rounded-lg bg-[#0d1218] border border-white/10 font-mono-num text-[11px] break-all text-white/80">
              {serverSeedHash}
            </div>
            <button
              type="button"
              onClick={onRotateServerSeed}
              className="mt-2 text-xs font-semibold text-[#bef264] hover:underline cursor-pointer"
            >
              Rotate server seed
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
            <span className="text-white/60">Current nonce</span>
            <span className="font-mono-num font-bold text-white">{nonce}</span>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'avatar') {
    return (
      <ModalShell title="Change avatar" onClose={onClose}>
        <div className="grid grid-cols-3 gap-3">
          {AVATAR_OPTIONS.map((opt) => {
            const active = opt.id === avatarId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectAvatar(opt.id);
                  onClose();
                }}
                className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#84cc16]/15 border-[#84cc16] text-white'
                    : 'bg-[#0d1218] border-white/10 hover:border-white/25 text-white/80'
                }`}
              >
                <AvatarIcon avatarId={opt.id} size={46} />
                <span className="text-xs font-semibold">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  // Wallet modal
  return (
    <ModalShell title="Play wallet" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-xl bg-[#0d1218] border border-white/10 p-4 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-white/55 font-bold">
              Current Balance
            </div>
            <div className="font-mono-num text-2xl font-black text-white mt-0.5 tabular-nums">
              ₹ {formatCurrency(balance)}
            </div>
          </div>
          <span className="w-9 h-9 rounded-full bg-white text-[#111827] text-lg font-black flex items-center justify-center">
            ₹
          </span>
        </div>

        <p className="text-xs text-white/65 leading-relaxed">
          Add free virtual credits anytime to keep testing your penalty streak strategy.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onTopUpBalance(500)}
            className="h-11 rounded-xl bg-[#252f3b] hover:bg-[#313e4e] font-bold text-sm text-white cursor-pointer"
          >
            + ₹ 500
          </button>
          <button
            type="button"
            onClick={() => onTopUpBalance(1000)}
            className="h-11 rounded-xl bg-[#84cc16] hover:bg-[#9ae622] font-extrabold text-sm text-[#112405] cursor-pointer"
          >
            + ₹ 1,000
          </button>
        </div>

        <button
          type="button"
          onClick={onResetBalance}
          className="w-full h-9 rounded-lg border border-white/15 hover:bg-white/5 text-xs font-semibold text-white/75 hover:text-white cursor-pointer"
        >
          Reset balance to ₹ 1,000
        </button>
      </div>
    </ModalShell>
  );
}
