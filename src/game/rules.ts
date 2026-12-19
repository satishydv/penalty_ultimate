export type DifficultyId = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

export type TargetZoneId =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  goalChance: number;
  maxSteps: number;
  multipliers: number[];
}

export interface BetRecord {
  id: string;
  timestamp: number;
  difficulty: DifficultyId;
  bet: number;
  streak: number;
  multiplier: number;
  payout: number;
  result: 'WON' | 'LOST';
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
}

export interface PersistedSettings {
  sound: boolean;
  music: boolean;
  spacebarPlay: boolean;
  avatarId: string;
  playerId: string;
  clientSeed: string;
}

export interface PersistedState {
  balance: number;
  lastWin: number;
  bet: number;
  difficulty: DifficultyId;
  nonce: number;
  history: BetRecord[];
  settings: PersistedSettings;
}

export const INITIAL_BALANCE = 1000;
export const DEFAULT_BET = 60;
export const BET_STEPS = [10, 20, 40, 60, 100, 150, 200, 300, 500, 750, 1000, 2000, 5000] as const;
export const STORAGE_KEY = 'penalty_unlimited_state_v1';

export const AVATAR_OPTIONS = [
  { id: 'striker', label: 'Striker', bg: '#1e3a5f', accent: '#38bdf8' },
  { id: 'keeper', label: 'Keeper', bg: '#1f2937', accent: '#facc15' },
  { id: 'captain', label: 'Captain', bg: '#3b1d14', accent: '#fb923c' },
  { id: 'ace', label: 'Beach Ace', bg: '#0f3d3e', accent: '#2dd4bf' },
  { id: 'champ', label: 'Champion', bg: '#2c1c42', accent: '#a78bfa' },
  { id: 'golden', label: 'Golden Boot', bg: '#3d3010', accent: '#fde047' },
] as const;

export const DIFFICULTY_ORDER: DifficultyId[] = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];

function floor2(value: number): number {
  return Math.floor(value * 100 + 1e-9) / 100;
}

export function buildMultiplierLadder(goalChance: number, maxSteps = 12, rtp = 0.96): number[] {
  const ladder = [0];
  for (let i = 1; i <= maxSteps; i++) {
    const raw = rtp / Math.pow(goalChance, i);
    ladder.push(floor2(raw));
  }
  return ladder;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  EASY: {
    id: 'EASY',
    label: 'EASY',
    goalChance: 0.78,
    maxSteps: 12,
    multipliers: buildMultiplierLadder(0.78, 12, 0.96),
  },
  MEDIUM: {
    id: 'MEDIUM',
    label: 'MEDIUM',
    goalChance: 0.5333333333,
    maxSteps: 12,
    // Exact ladder matching reference screenshot for first 6 nodes
    multipliers: [0, 1.8, 3.37, 6.32, 11.86, 22.24, 41.71, 78.21, 146.65, 274.96, 515.56, 966.68, 1812.53],
  },
  HARD: {
    id: 'HARD',
    label: 'HARD',
    goalChance: 0.36,
    maxSteps: 12,
    multipliers: buildMultiplierLadder(0.36, 12, 0.96),
  },
  EXPERT: {
    id: 'EXPERT',
    label: 'EXPERT',
    goalChance: 0.25,
    maxSteps: 12,
    multipliers: buildMultiplierLadder(0.25, 12, 0.96),
  },
};

export function formatMultiplier(mult: number): string {
  if (mult === 0) return 'X0';
  if (Number.isInteger(mult)) return `X${mult}`;
  const fixed = mult.toFixed(2).replace(/0$/, '');
  return `X${fixed}`;
}

export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return '0';
  const rounded = Math.round(amount * 100) / 100;
  if (Number.isInteger(rounded)) {
    return rounded.toLocaleString('en-IN');
  }
  return rounded.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function stepDifficulty(current: DifficultyId, direction: 1 | -1): DifficultyId {
  const idx = DIFFICULTY_ORDER.indexOf(current);
  const nextIdx = (idx + direction + DIFFICULTY_ORDER.length) % DIFFICULTY_ORDER.length;
  return DIFFICULTY_ORDER[nextIdx];
}

export function stepBet(current: number, direction: 1 | -1): number {
  const idx = BET_STEPS.indexOf(current as (typeof BET_STEPS)[number]);
  if (idx !== -1) {
    const nextIdx = Math.max(0, Math.min(BET_STEPS.length - 1, idx + direction));
    return BET_STEPS[nextIdx];
  }
  if (direction === 1) {
    return BET_STEPS.find((b) => b > current) ?? BET_STEPS[BET_STEPS.length - 1];
  }
  for (let i = BET_STEPS.length - 1; i >= 0; i--) {
    if (BET_STEPS[i] < current) return BET_STEPS[i];
  }
  return BET_STEPS[0];
}

export function calculatePayout(bet: number, multiplier: number): number {
  if (bet <= 0 || multiplier <= 0) return 0;
  return Math.round(bet * multiplier * 100) / 100;
}

/**
 * Pure deterministic hash string (FNV-1a 256-bit style mix, browser + node safe)
 * for client-side provably fair verification display.
 */
export function deterministicHashHex(input: string): string {
  const seeds = [
    0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35,
    0x27d4eb2f, 0x165667b1, 0xd3a2646c, 0xfd7046c5,
  ];
  const state = seeds.slice();
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    for (let s = 0; s < state.length; s++) {
      state[s] ^= (code + s * 31 + i) & 0xff;
      state[s] = Math.imul(state[s], 0x01000193) >>> 0;
      state[s] = ((state[s] << 5) | (state[s] >>> 27)) >>> 0;
    }
  }
  // Extra avalanche rounds
  for (let r = 0; r < 4; r++) {
    for (let s = 0; s < state.length; s++) {
      const next = state[(s + 1) % state.length];
      state[s] = Math.imul(state[s] ^ (next >>> 13), 0x85ebca6b) >>> 0;
      state[s] ^= state[s] >>> 16;
    }
  }
  return state.map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('');
}

export function generateSeed(length = 16): string {
  const chars = 'abcdef0123456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export interface ShotOutcome {
  isGoal: boolean;
  roll: number; // 0..1
  threshold: number;
  targetZone: TargetZoneId;
  keeperDiveZone: TargetZoneId;
  hash: string;
}

const ALL_ZONES: TargetZoneId[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-right',
];

export function resolvePenaltyShot(params: {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  streakStep: number;
  difficulty: DifficultyId;
  targetZone: TargetZoneId;
}): ShotOutcome {
  const { serverSeed, clientSeed, nonce, streakStep, difficulty, targetZone } = params;
  const payload = `${serverSeed}:${clientSeed}:${nonce}:${streakStep}:${targetZone}`;
  const hash = deterministicHashHex(payload);
  const intVal = parseInt(hash.slice(0, 8), 16) >>> 0;
  const roll = intVal / 0xffffffff;
  const threshold = DIFFICULTIES[difficulty].goalChance;
  const isGoal = roll < threshold;

  let keeperDiveZone: TargetZoneId;
  if (!isGoal) {
    keeperDiveZone = targetZone;
  } else {
    const others = ALL_ZONES.filter((z) => z !== targetZone);
    const pickInt = parseInt(hash.slice(8, 16), 16) >>> 0;
    keeperDiveZone = others[pickInt % others.length];
  }

  return {
    isGoal,
    roll,
    threshold,
    targetZone,
    keeperDiveZone,
    hash,
  };
}

export function createDefaultState(): PersistedState {
  return {
    balance: INITIAL_BALANCE,
    lastWin: 0,
    bet: DEFAULT_BET,
    difficulty: 'MEDIUM',
    nonce: 1,
    history: [],
    settings: {
      sound: true,
      music: false,
      spacebarPlay: true,
      avatarId: 'striker',
      playerId: 'ca5efba0db',
      clientSeed: 'coastal-penalty-7f42',
    },
  };
}

export function loadPersistedState(): PersistedState {
  const fallback = createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const validDiff = DIFFICULTY_ORDER.includes(parsed.difficulty as DifficultyId)
      ? (parsed.difficulty as DifficultyId)
      : fallback.difficulty;
    return {
      balance: typeof parsed.balance === 'number' && Number.isFinite(parsed.balance) && parsed.balance >= 0
        ? parsed.balance
        : fallback.balance,
      lastWin: typeof parsed.lastWin === 'number' && Number.isFinite(parsed.lastWin) && parsed.lastWin >= 0
        ? parsed.lastWin
        : 0,
      bet: typeof parsed.bet === 'number' && parsed.bet >= 10 ? parsed.bet : fallback.bet,
      difficulty: validDiff,
      nonce: typeof parsed.nonce === 'number' && parsed.nonce >= 1 ? Math.floor(parsed.nonce) : 1,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function buildHistoryRecord(params: {
  difficulty: DifficultyId;
  bet: number;
  streak: number;
  multiplier: number;
  payout: number;
  result: 'WON' | 'LOST';
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
}): BetRecord {
  return {
    id: `${Date.now()}-${params.nonce}`,
    timestamp: Date.now(),
    ...params,
  };
}

export function canStartShot(balance: number, bet: number, activeStreak: number): boolean {
  if (activeStreak > 0) return true;
  return balance >= bet && bet > 0;
}

export function isStreakAtMax(difficulty: DifficultyId, streak: number): boolean {
  return streak >= DIFFICULTIES[difficulty].maxSteps;
}
