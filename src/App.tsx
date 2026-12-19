import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PenaltyCanvas, type ActiveShotRequest } from './components/PenaltyCanvas';
import { TopBar } from './components/TopBar';
import { MultiplierTrack } from './components/MultiplierTrack';
import { BottomDock } from './components/BottomDock';
import { MenuDrawer } from './components/MenuDrawer';
import { Modals, type ActiveModalType } from './components/Modals';
import { soundEngine } from './game/audio';
import {
  DIFFICULTIES,
  buildHistoryRecord,
  calculatePayout,
  canStartShot,
  deterministicHashHex,
  formatCurrency,
  formatMultiplier,
  generateSeed,
  isStreakAtMax,
  loadPersistedState,
  resolvePenaltyShot,
  savePersistedState,
  stepBet,
  stepDifficulty,
  type BetRecord,
  type DifficultyId,
  type PersistedSettings,
  type ShotOutcome,
  type TargetZoneId,
} from './game/rules';

const RANDOM_ZONES: TargetZoneId[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-right',
];

interface ToastState {
  id: number;
  kind: 'goal' | 'save' | 'claim' | 'info';
  title: string;
  subtitle?: string;
}

export default function App() {
  const initial = useMemo(() => loadPersistedState(), []);

  const [balance, setBalance] = useState<number>(initial.balance);
  const [lastWin, setLastWin] = useState<number>(initial.lastWin);
  const [bet, setBet] = useState<number>(initial.bet);
  const [difficulty, setDifficulty] = useState<DifficultyId>(initial.difficulty);
  const [nonce, setNonce] = useState<number>(initial.nonce);
  const [history, setHistory] = useState<BetRecord[]>(initial.history);
  const [settings, setSettings] = useState<PersistedSettings>(initial.settings);

  const [serverSeed, setServerSeed] = useState<string>(() => generateSeed(32));
  const serverSeedHash = useMemo(() => deterministicHashHex(serverSeed), [serverSeed]);

  const [streak, setStreak] = useState<number>(0);
  const [roundBet, setRoundBet] = useState<number>(0);
  const [windowStart, setWindowStart] = useState<number>(0);
  const [isShooting, setIsShooting] = useState<boolean>(false);
  const [activeShot, setActiveShot] = useState<ActiveShotRequest | null>(null);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [modal, setModal] = useState<ActiveModalType>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const shotSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const pendingRef = useRef<{
    bet: number;
    difficulty: DifficultyId;
    streakBefore: number;
    nonceUsed: number;
  } | null>(null);

  // Sync audio preferences
  useEffect(() => {
    soundEngine.setSoundEnabled(settings.sound);
    soundEngine.setMusicEnabled(settings.music);
  }, [settings.sound, settings.music]);

  // Persist core state in localStorage
  useEffect(() => {
    savePersistedState({
      balance,
      lastWin,
      bet,
      difficulty,
      nonce,
      history,
      settings,
    });
  }, [balance, lastWin, bet, difficulty, nonce, history, settings]);

  // Mirror game state to body dataset for easy testing / telemetry
  useEffect(() => {
    document.body.dataset.state = isShooting ? 'shooting' : streak > 0 ? 'streak' : 'playing';
  }, [isShooting, streak]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const showToast = useCallback((kind: ToastState['kind'], title: string, subtitle?: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), kind, title, subtitle });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1500);
  }, []);

  const currentMultipliers = DIFFICULTIES[difficulty].multipliers;
  const activeMultiplier = currentMultipliers[streak] ?? 0;
  const currentPayout = streak > 0 ? calculatePayout(roundBet, activeMultiplier) : 0;

  const canShootNewRound = canStartShot(balance, bet, streak);
  const canAdjust = streak === 0 && !isShooting;
  const canAimGoal = !isShooting && (streak > 0 || canShootNewRound) && !modal;

  // Auto-advance multiplier track window as streak climbs
  useEffect(() => {
    if (streak >= windowStart + 5) {
      setWindowStart(Math.min(currentMultipliers.length - 6, streak - 4));
    } else if (streak === 0) {
      setWindowStart(0);
    }
  }, [streak, windowStart, currentMultipliers.length]);

  const recordRoundResult = useCallback(
    (result: 'WON' | 'LOST', finalStreak: number, payout: number, betAmount: number, diff: DifficultyId, usedNonce: number) => {
      const mult = finalStreak > 0 ? DIFFICULTIES[diff].multipliers[finalStreak] ?? 0 : 0;
      const entry = buildHistoryRecord({
        difficulty: diff,
        bet: betAmount,
        streak: finalStreak,
        multiplier: mult,
        payout,
        result,
        serverSeedHash,
        clientSeed: settings.clientSeed,
        nonce: usedNonce,
      });
      setHistory((prev) => [entry, ...prev].slice(0, 60));
    },
    [serverSeedHash, settings.clientSeed],
  );

  const handleClaim = useCallback(() => {
    if (isShooting || streak <= 0) return;
    soundEngine.unlock();
    soundEngine.playClaim();

    const payout = calculatePayout(roundBet, DIFFICULTIES[difficulty].multipliers[streak] ?? 0);
    setBalance((prev) => Math.round((prev + payout) * 100) / 100);
    setLastWin(payout);
    recordRoundResult('WON', streak, payout, roundBet, difficulty, nonce - 1);
    showToast('claim', `CLAIMED ₹ ${formatCurrency(payout)}`, `${formatMultiplier(activeMultiplier)} WIN`);

    setStreak(0);
    setRoundBet(0);
    setResetSignal((s) => s + 1);
  }, [isShooting, streak, roundBet, difficulty, nonce, activeMultiplier, recordRoundResult, showToast]);

  const handleShootZone = useCallback(
    (zone: TargetZoneId) => {
      if (isShooting || modal) return;
      soundEngine.unlock();
      setMenuOpen(false);

      if (!canStartShot(balance, bet, streak)) {
        showToast('info', 'Insufficient balance', 'Add free credits from the wallet');
        setModal('wallet');
        return;
      }

      const activeBetAmount = streak === 0 ? bet : roundBet;
      if (streak === 0) {
        setBalance((prev) => Math.max(0, Math.round((prev - bet) * 100) / 100));
        setRoundBet(bet);
      }

      const usedNonce = nonce;
      const outcome = resolvePenaltyShot({
        serverSeed,
        clientSeed: settings.clientSeed,
        nonce: usedNonce,
        streakStep: streak + 1,
        difficulty,
        targetZone: zone,
      });

      pendingRef.current = {
        bet: activeBetAmount,
        difficulty,
        streakBefore: streak,
        nonceUsed: usedNonce,
      };

      setNonce((n) => n + 1);
      setIsShooting(true);
      soundEngine.playKick();

      shotSeqRef.current += 1;
      setActiveShot({
        seq: shotSeqRef.current,
        outcome,
        streakAfter: outcome.isGoal ? streak + 1 : 0,
      });
    },
    [isShooting, modal, balance, bet, streak, roundBet, nonce, serverSeed, settings.clientSeed, difficulty, showToast],
  );

  const handleShotImpact = useCallback(
    (outcome: ShotOutcome) => {
      const pending = pendingRef.current;
      if (!pending) return;

      if (outcome.isGoal) {
        const nextStreak = pending.streakBefore + 1;
        soundEngine.playGoal(nextStreak);
        const mult = DIFFICULTIES[pending.difficulty].multipliers[nextStreak] ?? 0;
        const potential = calculatePayout(pending.bet, mult);
        showToast('goal', `GOAL! ${formatMultiplier(mult)}`, `₹ ${formatCurrency(potential)}`);
      } else {
        soundEngine.playSave();
        showToast('save', 'SAVED!', 'Streak lost');
      }
    },
    [showToast],
  );

  const handleShotSettled = useCallback(
    (outcome: ShotOutcome) => {
      const pending = pendingRef.current;
      pendingRef.current = null;
      setIsShooting(false);

      if (!pending) {
        setResetSignal((s) => s + 1);
        return;
      }

      if (outcome.isGoal) {
        const nextStreak = pending.streakBefore + 1;
        if (isStreakAtMax(pending.difficulty, nextStreak)) {
          const maxMult = DIFFICULTIES[pending.difficulty].multipliers[nextStreak];
          const maxPayout = calculatePayout(pending.bet, maxMult);
          soundEngine.playClaim();
          setBalance((prev) => Math.round((prev + maxPayout) * 100) / 100);
          setLastWin(maxPayout);
          recordRoundResult('WON', nextStreak, maxPayout, pending.bet, pending.difficulty, pending.nonceUsed);
          showToast('claim', `JACKPOT ₹ ${formatCurrency(maxPayout)}`, `${formatMultiplier(maxMult)}`);
          setStreak(0);
          setRoundBet(0);
        } else {
          setStreak(nextStreak);
        }
      } else {
        recordRoundResult('LOST', pending.streakBefore, 0, pending.bet, pending.difficulty, pending.nonceUsed);
        setStreak(0);
        setRoundBet(0);
      }

      setResetSignal((s) => s + 1);
    },
    [recordRoundResult, showToast],
  );

  const handlePrimaryAction = useCallback(() => {
    if (streak > 0) {
      handleClaim();
    } else {
      const zone = RANDOM_ZONES[Math.floor(Math.random() * RANDOM_ZONES.length)];
      handleShootZone(zone);
    }
  }, [streak, handleClaim, handleShootZone]);

  // Keyboard shortcuts (Space to shoot, 1-5 to aim corners, C to claim, Esc to close UI)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape') {
        setModal(null);
        setMenuOpen(false);
        return;
      }
      if (modal) return;

      if (e.code === 'Space' && settings.spacebarPlay) {
        e.preventDefault();
        if (!isShooting) {
          const zone = RANDOM_ZONES[Math.floor(Math.random() * RANDOM_ZONES.length)];
          handleShootZone(zone);
        }
        return;
      }

      if (e.key.toLowerCase() === 'c' && streak > 0 && !isShooting) {
        e.preventDefault();
        handleClaim();
        return;
      }

      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < RANDOM_ZONES.length && !isShooting) {
        e.preventDefault();
        handleShootZone(RANDOM_ZONES[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, settings.spacebarPlay, isShooting, streak, handleShootZone, handleClaim]);

  const handleStepDifficulty = (dir: 1 | -1) => {
    if (!canAdjust) return;
    soundEngine.playClick(dir === 1 ? 1.08 : 0.92);
    setDifficulty((d) => stepDifficulty(d, dir));
    setWindowStart(0);
  };

  const handleStepBet = (dir: 1 | -1) => {
    if (!canAdjust) return;
    soundEngine.playClick(dir === 1 ? 1.12 : 0.9);
    setBet((b) => stepBet(b, dir));
  };

  const handleToggleFullscreen = () => {
    soundEngine.playClick();
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#2d93ac]">
      {/* Isolated Full-Viewport 3D Scene */}
      <PenaltyCanvas
        activeShot={activeShot}
        canAim={canAimGoal}
        highlightTargets={streak > 0}
        onShootZone={handleShootZone}
        onShotImpact={handleShotImpact}
        onShotSettled={handleShotSettled}
        resetSignal={resetSignal}
      />

      {/* Top Bar */}
      <TopBar
        balance={balance}
        isFullscreen={isFullscreen}
        menuOpen={menuOpen}
        onHowToPlay={() => {
          soundEngine.playClick();
          setMenuOpen(false);
          setModal('rules');
        }}
        onOpenWallet={() => {
          soundEngine.playClick();
          setMenuOpen(false);
          setModal('wallet');
        }}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleMenu={() => {
          soundEngine.playClick();
          setMenuOpen((o) => !o);
        }}
      />

      {/* Multiplier Progress Bar floating above crossbar */}
      <MultiplierTrack
        multipliers={currentMultipliers}
        streak={streak}
        windowStart={windowStart}
        onShiftWindow={(delta) => {
          soundEngine.playClick();
          setWindowStart((prev) =>
            Math.max(0, Math.min(currentMultipliers.length - 6, prev + delta)),
          );
        }}
      />

      {/* Transient Goal / Save / Claim Banner */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed top-[148px] left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center"
        >
          <div
            className={`font-display italic font-black text-4xl sm:text-5xl tracking-wide uppercase px-5 py-1 ${
              toast.kind === 'goal'
                ? 'text-[#bef264] multiplier-stroke-active'
                : toast.kind === 'claim'
                ? 'text-[#fde047] multiplier-stroke'
                : toast.kind === 'save'
                ? 'text-[#f87171] multiplier-stroke'
                : 'text-white multiplier-stroke'
            }`}
          >
            {toast.title}
          </div>
          {toast.subtitle && (
            <div className="font-mono-num text-sm font-black text-white bg-[#0b1118]/85 px-3 py-0.5 rounded-full mt-0.5">
              {toast.subtitle}
            </div>
          )}
        </div>
      )}

      {/* Subtle Ball Click Target (so clicking the ball itself also shoots!) */}
      {!isShooting && !modal && (
        <button
          type="button"
          onClick={() => {
            const zone = RANDOM_ZONES[Math.floor(Math.random() * RANDOM_ZONES.length)];
            handleShootZone(zone);
          }}
          aria-label="Kick football to shoot"
          className="fixed bottom-[104px] sm:bottom-[84px] left-1/2 -translate-x-1/2 z-25 w-[112px] h-[112px] rounded-full cursor-pointer bg-transparent hover:bg-[#84cc16]/10 transition-colors"
        />
      )}

      {/* Bottom Terracotta Control Dock */}
      <BottomDock
        difficulty={difficulty}
        bet={bet}
        lastWin={lastWin}
        streak={streak}
        currentPayout={currentPayout}
        canAdjust={canAdjust}
        isShooting={isShooting}
        canShootNewRound={canShootNewRound}
        onStepDifficulty={handleStepDifficulty}
        onStepBet={handleStepBet}
        onPrimaryAction={handlePrimaryAction}
      />

      {/* Right Floating Menu Drawer */}
      <MenuDrawer
        open={menuOpen}
        settings={settings}
        onToggleSound={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
        onToggleMusic={() => setSettings((s) => ({ ...s, music: !s.music }))}
        onToggleSpacebar={() => setSettings((s) => ({ ...s, spacebarPlay: !s.spacebarPlay }))}
        onOpenAvatar={() => {
          setMenuOpen(false);
          setModal('avatar');
        }}
        onOpenFair={() => {
          setMenuOpen(false);
          setModal('fair');
        }}
        onOpenRules={() => {
          setMenuOpen(false);
          setModal('rules');
        }}
        onOpenHistory={() => {
          setMenuOpen(false);
          setModal('history');
        }}
      />

      {/* Modals */}
      <Modals
        modal={modal}
        balance={balance}
        history={history}
        avatarId={settings.avatarId}
        clientSeed={settings.clientSeed}
        serverSeedHash={serverSeedHash}
        nonce={nonce}
        onClose={() => setModal(null)}
        onSelectAvatar={(id) => setSettings((s) => ({ ...s, avatarId: id }))}
        onUpdateClientSeed={(seed) => {
          setSettings((s) => ({ ...s, clientSeed: seed }));
          showToast('info', 'Client seed saved');
        }}
        onRotateServerSeed={() => {
          setServerSeed(generateSeed(32));
          showToast('info', 'Server seed rotated');
        }}
        onTopUpBalance={(amt) => {
          soundEngine.playClaim();
          setBalance((b) => Math.round((b + amt) * 100) / 100);
          showToast('info', `+₹ ${formatCurrency(amt)} added`);
        }}
        onResetBalance={() => {
          soundEngine.playClick();
          setBalance(1000);
          showToast('info', 'Balance reset to ₹ 1,000');
        }}
      />
    </main>
  );
}
