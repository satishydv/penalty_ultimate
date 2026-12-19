import type { TargetZoneId } from './rules';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const PITCH_CONFIG = {
  goalWidth: 5.7,
  goalHeight: 2.55,
  goalDepth: 1.55,
  goalZ: -3.5,
  postRadius: 0.085,
  ballRadius: 0.25,
  ballSpot: { x: 0, y: 0.25, z: 2.8 } as Vec3,
  keeperHomeZ: -3.05,
  groundY: 0,
  gravity: -14.5,
} as const;

export const TARGET_ZONE_COORDS: Record<TargetZoneId, Vec3> = {
  'top-left': { x: -2.05, y: 1.92, z: PITCH_CONFIG.goalZ - 0.15 },
  'top-center': { x: 0.0, y: 1.98, z: PITCH_CONFIG.goalZ - 0.15 },
  'top-right': { x: 2.05, y: 1.92, z: PITCH_CONFIG.goalZ - 0.15 },
  'bottom-left': { x: -2.0, y: 0.62, z: PITCH_CONFIG.goalZ - 0.15 },
  'bottom-right': { x: 2.0, y: 0.62, z: PITCH_CONFIG.goalZ - 0.15 },
};

export interface ShotTrajectory {
  start: Vec3;
  target: Vec3;
  duration: number;
  curveX: number; // lateral Magnus bend
  arcLift: number; // extra vertical arc peak
  spinAxis: Vec3;
  spinSpeed: number;
}

export function buildShotTrajectory(
  zone: TargetZoneId,
  customTarget?: Partial<Vec3>,
): ShotTrajectory {
  const base = TARGET_ZONE_COORDS[zone];
  const target: Vec3 = {
    x: customTarget?.x ?? base.x,
    y: customTarget?.y ?? base.y,
    z: customTarget?.z ?? base.z,
  };

  const isTop = zone.startsWith('top');
  const curveX =
    zone.includes('left') ? -0.32 : zone.includes('right') ? 0.32 : 0.08;
  const arcLift = isTop ? 0.32 : 0.18;

  return {
    start: { ...PITCH_CONFIG.ballSpot },
    target,
    duration: isTop ? 0.44 : 0.4,
    curveX,
    arcLift,
    spinAxis: { x: -1, y: curveX * 1.4, z: -curveX * 0.6 },
    spinSpeed: isTop ? 20 : 16,
  };
}

export function sampleTrajectory(
  traj: ShotTrajectory,
  progress: number,
  out: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3 {
  const t = Math.max(0, Math.min(1, progress));
  const inv = 1 - t;
  // Slightly decelerating approach feels weighty and punchy off the boot
  const eased = 1 - Math.pow(inv, 1.35);

  const bend = Math.sin(t * Math.PI) * traj.curveX;
  const lift = Math.sin(t * Math.PI) * traj.arcLift;

  out.x = traj.start.x + (traj.target.x - traj.start.x) * eased + bend;
  out.y = Math.max(
    PITCH_CONFIG.ballRadius,
    traj.start.y + (traj.target.y - traj.start.y) * eased + lift,
  );
  out.z = traj.start.z + (traj.target.z - traj.start.z) * eased;
  return out;
}

export function mapClickToTargetZone(localX: number, localY: number): TargetZoneId {
  const halfW = PITCH_CONFIG.goalWidth / 2;
  const nx = Math.max(-1, Math.min(1, localX / halfW));
  const ny = Math.max(0, Math.min(1, localY / PITCH_CONFIG.goalHeight));

  if (ny >= 0.46) {
    if (nx < -0.34) return 'top-left';
    if (nx > 0.34) return 'top-right';
    return 'top-center';
  }
  return nx < 0 ? 'bottom-left' : 'bottom-right';
}

export function isInsideGoalMouth(x: number, y: number): boolean {
  const halfW = PITCH_CONFIG.goalWidth / 2 - PITCH_CONFIG.postRadius - PITCH_CONFIG.ballRadius * 0.4;
  const maxY = PITCH_CONFIG.goalHeight - PITCH_CONFIG.postRadius - PITCH_CONFIG.ballRadius * 0.4;
  return x >= -halfW && x <= halfW && y >= 0 && y <= maxY;
}

export interface KeeperDivePose {
  offsetX: number;
  offsetY: number;
  bodyTiltZ: number;
  crouch: number;
}

export function getKeeperDiveTarget(zone: TargetZoneId): KeeperDivePose {
  switch (zone) {
    case 'top-left':
      return { offsetX: -1.78, offsetY: 0.72, bodyTiltZ: 1.08, crouch: 0.1 };
    case 'bottom-left':
      return { offsetX: -1.85, offsetY: -0.02, bodyTiltZ: 1.38, crouch: 0.42 };
    case 'top-center':
      return { offsetX: 0, offsetY: 0.68, bodyTiltZ: 0.04, crouch: 0.05 };
    case 'top-right':
      return { offsetX: 1.78, offsetY: 0.72, bodyTiltZ: -1.08, crouch: 0.1 };
    case 'bottom-right':
      return { offsetX: 1.85, offsetY: -0.02, bodyTiltZ: -1.38, crouch: 0.42 };
  }
}

export interface BallBounceState {
  pos: Vec3;
  vel: Vec3;
  angularVel: Vec3;
}

export function stepBallBounce(
  state: BallBounceState,
  dt: number,
  restitution = 0.56,
  friction = 0.88,
): void {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  state.vel.y += PITCH_CONFIG.gravity * clampedDt;

  state.pos.x += state.vel.x * clampedDt;
  state.pos.y += state.vel.y * clampedDt;
  state.pos.z += state.vel.z * clampedDt;

  // Ground bounce
  if (state.pos.y < PITCH_CONFIG.ballRadius) {
    state.pos.y = PITCH_CONFIG.ballRadius;
    if (state.vel.y < -0.6) {
      state.vel.y = -state.vel.y * restitution;
      state.vel.x *= friction;
      state.vel.z *= friction;
      state.angularVel.x *= 0.85;
      state.angularVel.z *= 0.85;
    } else {
      state.vel.y = 0;
      const damp = Math.pow(0.18, clampedDt);
      state.vel.x *= damp;
      state.vel.z *= damp;
      state.angularVel.x *= damp;
      state.angularVel.z *= damp;
    }
  }

  // Back net containment for goals
  const backZ = PITCH_CONFIG.goalZ - PITCH_CONFIG.goalDepth + PITCH_CONFIG.ballRadius;
  const halfW = PITCH_CONFIG.goalWidth / 2 - PITCH_CONFIG.ballRadius;
  if (state.pos.z < PITCH_CONFIG.goalZ && Math.abs(state.pos.x) < halfW && state.pos.y < PITCH_CONFIG.goalHeight) {
    if (state.pos.z < backZ) {
      state.pos.z = backZ;
      state.vel.z = Math.abs(state.vel.z) * 0.22;
      state.vel.x *= 0.5;
    }
  }
}

export interface NetRipple {
  x: number;
  y: number;
  z: number;
  age: number;
  strength: number;
}

export function evaluateNetRippleDisplacement(
  vx: number,
  vy: number,
  ripple: NetRipple | null,
): number {
  if (!ripple || ripple.age > 1.35) return 0;
  const dx = vx - ripple.x;
  const dy = vy - ripple.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const falloff = Math.exp(-dist * 1.15);
  const decay = Math.exp(-ripple.age * 3.1);
  const wave = Math.sin(dist * 5.2 - ripple.age * 16.5) * 0.35 + Math.cos(ripple.age * 9.0) * 0.65;
  return -ripple.strength * falloff * decay * Math.max(-0.5, wave);
}
