import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PITCH_CONFIG,
  TARGET_ZONE_COORDS,
  buildShotTrajectory,
  evaluateNetRippleDisplacement,
  getKeeperDiveTarget,
  isInsideGoalMouth,
  mapClickToTargetZone,
  sampleTrajectory,
  stepBallBounce,
} from './physics';

test('buildShotTrajectory starts at penalty spot and ends at target', () => {
  const traj = buildShotTrajectory('top-right');
  const start = sampleTrajectory(traj, 0);
  const end = sampleTrajectory(traj, 1);

  assert.equal(start.x, PITCH_CONFIG.ballSpot.x);
  assert.equal(start.z, PITCH_CONFIG.ballSpot.z);
  assert.ok(Math.abs(end.x - TARGET_ZONE_COORDS['top-right'].x) < 1e-4);
  assert.ok(Math.abs(end.y - TARGET_ZONE_COORDS['top-right'].y) < 1e-4);
  assert.ok(Math.abs(end.z - TARGET_ZONE_COORDS['top-right'].z) < 1e-4);
});

test('sampleTrajectory arcs upward during flight', () => {
  const traj = buildShotTrajectory('bottom-left');
  const mid = sampleTrajectory(traj, 0.5);
  assert.ok(mid.y >= PITCH_CONFIG.ballRadius);
  assert.ok(mid.x < 0);
});

test('mapClickToTargetZone covers all 5 goal zones', () => {
  assert.equal(mapClickToTargetZone(-2.2, 2.0), 'top-left');
  assert.equal(mapClickToTargetZone(0, 2.0), 'top-center');
  assert.equal(mapClickToTargetZone(2.2, 2.0), 'top-right');
  assert.equal(mapClickToTargetZone(-1.8, 0.4), 'bottom-left');
  assert.equal(mapClickToTargetZone(1.8, 0.4), 'bottom-right');
});

test('isInsideGoalMouth validates boundaries accurately', () => {
  assert.equal(isInsideGoalMouth(0, 1.2), true);
  assert.equal(isInsideGoalMouth(4.5, 1.2), false);
  assert.equal(isInsideGoalMouth(0, 3.2), false);
});

test('getKeeperDiveTarget mirrors left and right dives', () => {
  const left = getKeeperDiveTarget('top-left');
  const right = getKeeperDiveTarget('top-right');
  assert.equal(left.offsetX, -right.offsetX);
  assert.equal(left.bodyTiltZ, -right.bodyTiltZ);
});

test('stepBallBounce keeps ball above ground and bounces upward', () => {
  const ball = {
    pos: { x: 0, y: 0.25, z: 0 },
    vel: { x: 1, y: -4, z: 0 },
    angularVel: { x: 0, y: 0, z: 0 },
  };
  stepBallBounce(ball, 0.02);
  assert.ok(ball.pos.y >= PITCH_CONFIG.ballRadius);
  assert.ok(ball.vel.y > 0);
});

test('evaluateNetRippleDisplacement decays to zero over time', () => {
  const strong = Math.abs(
    evaluateNetRippleDisplacement(0, 1.5, { x: 0, y: 1.5, z: -4, age: 0.05, strength: 0.4 }),
  );
  const late = Math.abs(
    evaluateNetRippleDisplacement(0, 1.5, { x: 0, y: 1.5, z: -4, age: 1.2, strength: 0.4 }),
  );
  const expired = evaluateNetRippleDisplacement(0, 1.5, {
    x: 0,
    y: 1.5,
    z: -4,
    age: 2.0,
    strength: 0.4,
  });
  assert.ok(strong > late);
  assert.equal(expired, 0);
});
