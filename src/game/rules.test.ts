import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIFFICULTIES,
  calculatePayout,
  canStartShot,
  deterministicHashHex,
  formatCurrency,
  formatMultiplier,
  resolvePenaltyShot,
  stepBet,
  stepDifficulty,
} from './rules';

test('MEDIUM multiplier ladder matches screenshot exactly', () => {
  assert.deepEqual(
    DIFFICULTIES.MEDIUM.multipliers.slice(0, 6),
    [0, 1.8, 3.37, 6.32, 11.86, 22.24],
  );
});

test('all difficulty ladders strictly increase after X0', () => {
  for (const diff of Object.values(DIFFICULTIES)) {
    assert.equal(diff.multipliers[0], 0);
    for (let i = 1; i < diff.multipliers.length; i++) {
      assert.ok(
        diff.multipliers[i] > diff.multipliers[i - 1],
        `${diff.id} step ${i} should increase`,
      );
    }
  }
});

test('formatMultiplier formats cleanly', () => {
  assert.equal(formatMultiplier(0), 'X0');
  assert.equal(formatMultiplier(1.8), 'X1.8');
  assert.equal(formatMultiplier(3.37), 'X3.37');
  assert.equal(formatMultiplier(4), 'X4');
});

test('calculatePayout rounds to cents', () => {
  assert.equal(calculatePayout(60, 1.8), 108);
  assert.equal(calculatePayout(60, 3.37), 202.2);
  assert.equal(calculatePayout(0, 5), 0);
});

test('stepDifficulty wraps around all 4 levels', () => {
  assert.equal(stepDifficulty('MEDIUM', 1), 'HARD');
  assert.equal(stepDifficulty('EXPERT', 1), 'EASY');
  assert.equal(stepDifficulty('EASY', -1), 'EXPERT');
});

test('stepBet moves through configured stakes and clamps bounds', () => {
  assert.equal(stepBet(60, 1), 100);
  assert.equal(stepBet(60, -1), 40);
  assert.equal(stepBet(10, -1), 10);
  assert.equal(stepBet(5000, 1), 5000);
});

test('resolvePenaltyShot is deterministic for identical seeds and nonce', () => {
  const input = {
    serverSeed: 'abc123',
    clientSeed: 'player-seed',
    nonce: 7,
    streakStep: 1,
    difficulty: 'MEDIUM' as const,
    targetZone: 'top-left' as const,
  };
  const a = resolvePenaltyShot(input);
  const b = resolvePenaltyShot(input);
  assert.deepEqual(a, b);
  if (a.isGoal) {
    assert.notEqual(a.keeperDiveZone, input.targetZone);
  } else {
    assert.equal(a.keeperDiveZone, input.targetZone);
  }
});

test('deterministicHashHex produces 64 hex chars', () => {
  const h = deterministicHashHex('test-payload');
  assert.equal(h.length, 64);
  assert.match(h, /^[0-9a-f]+$/);
});

test('canStartShot guards balance on new round but allows continuation', () => {
  assert.equal(canStartShot(50, 60, 0), false);
  assert.equal(canStartShot(60, 60, 0), true);
  assert.equal(canStartShot(0, 60, 1), true);
});

test('formatCurrency formats numbers nicely', () => {
  assert.equal(formatCurrency(1000), '1,000');
  assert.equal(formatCurrency(0), '0');
  assert.equal(formatCurrency(108.5), '108.50');
});
