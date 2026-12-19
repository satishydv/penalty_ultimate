import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import {
  PITCH_CONFIG,
  TARGET_ZONE_COORDS,
  buildShotTrajectory,
  evaluateNetRippleDisplacement,
  getKeeperDiveTarget,
  sampleTrajectory,
  stepBallBounce,
  type BallBounceState,
  type NetRipple,
  type ShotTrajectory,
} from '../game/physics';
import {
  createAimReticle,
  createGoal,
  createParticlePool,
} from '../game/models';
import {
  createContactShadowTexture,
  createGoalNetTexture,
  createSoccerBallTexture,
  createTargetRingTexture,
} from '../game/textures';
import { loadKeyedSprite, type KeyedSprite } from '../game/spriteKey';
import type { ShotOutcome, TargetZoneId } from '../game/rules';

// Generated painted studio artwork (copied into dist/ via vite plugin)
const BG_PITCH_URL = '/src/assets/images/bg_coastal_pitch_1797657656323.jpg';
const KEEPER_SPRITE_URLS = {
  idle: '/src/assets/images/keeper_idle_1797657657329.jpg',
  diveLeft: '/src/assets/images/keeper_dive_left_1797657659016.jpg',
  diveLowLeft: '/src/assets/images/keeper_dive_low_left_1797657659936.jpg',
  diveTop: '/src/assets/images/keeper_dive_top_1797657659927.jpg',
  celebrate: '/src/assets/images/keeper_celebrate_1797657658416.jpg',
} as const;

type KeeperPoseKey = keyof typeof KEEPER_SPRITE_URLS;

export interface ActiveShotRequest {
  seq: number;
  outcome: ShotOutcome;
  streakAfter: number;
}

interface PenaltyCanvasProps {
  activeShot: ActiveShotRequest | null;
  canAim: boolean;
  highlightTargets: boolean;
  onShootZone: (zone: TargetZoneId) => void;
  onShotImpact: (outcome: ShotOutcome) => void;
  onShotSettled: (outcome: ShotOutcome) => void;
  resetSignal: number;
}

const ZONE_ORDER: TargetZoneId[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-right',
];

const _vec3 = new THREE.Vector3();
const _spinAxis = new THREE.Vector3();
// Camera aligned carefully with painted coastal pitch backdrop so ball sits cleanly inside BottomDock cradle
const _camBasePos = new THREE.Vector3(0, 1.48, 7.65);
const _camLookAt = new THREE.Vector3(0, 0.72, -3.5);

export function PenaltyCanvas({
  activeShot,
  canAim,
  highlightTargets,
  onShootZone,
  onShotImpact,
  onShotSettled,
  resetSignal,
}: PenaltyCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const callbacksRef = useRef({
    onShootZone,
    onShotImpact,
    onShotSettled,
    canAim,
    highlightTargets,
  });
  callbacksRef.current = {
    onShootZone,
    onShotImpact,
    onShotSettled,
    canAim,
    highlightTargets,
  };

  const controllerRef = useRef<{
    triggerShot: (req: ActiveShotRequest) => void;
    resetScene: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    // Transparent WebGLRenderer layered cleanly over our high-res painted coastal pitch plate
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();

    // Studio reflection environment for crisp goalpost & leather ball highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.72;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
    camera.position.copy(_camBasePos);
    camera.lookAt(_camLookAt);

    // Warm sunlit coastal key light matching painted backdrop highlights
    const hemiLight = new THREE.HemisphereLight(0xbcebff, 0x9c4824, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff0d4, 1.9);
    sunLight.position.set(5.5, 10, 8);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 28;
    const d = 8;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x88e6ff, 0.7);
    rimLight.position.set(-6, 4.5, -7);
    scene.add(rimLight);

    // Invisible shadow-receiving ground plane so real 3D shadows fall naturally onto the painted turf/clay
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 18),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.set(0, 0, -1);
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // Crisp procedural textures for the 3D goal net, 3D football, shadows, and target reticles
    const netTex = createGoalNetTexture(maxAnisotropy);
    const ballTex = createSoccerBallTexture(maxAnisotropy);
    const shadowTex = createContactShadowTexture();
    const targetRingTex = createTargetRingTexture();

    // 3D White Goalpost & Physically Deformable Rippling Net anchored across the painted turf box
    const goal = createGoal(netTex);
    goal.group.position.set(0, 0.02, 0);
    goal.group.scale.set(1.16, 1.08, 1.0);
    scene.add(goal.group);

    // Grounded soft contact shadows under both goalposts
    const postShadowGeo = new THREE.CircleGeometry(0.45, 16);
    const postShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    [-PITCH_CONFIG.goalWidth / 2, PITCH_CONFIG.goalWidth / 2].forEach((px) => {
      const s = new THREE.Mesh(postShadowGeo, postShadowMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(px * 1.16, 0.025, PITCH_CONFIG.goalZ);
      scene.add(s);
    });

    // Interactive 3D target reticle discs inside the goal mouth
    const targetMeshes = new Map<TargetZoneId, THREE.Mesh>();
    const targetMatBase = new THREE.MeshBasicMaterial({
      map: targetRingTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    ZONE_ORDER.forEach((zone) => {
      const coord = TARGET_ZONE_COORDS[zone];
      const mat = targetMatBase.clone();
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), mat);
      mesh.position.set(coord.x * 1.12, coord.y * 1.06, PITCH_CONFIG.goalZ + 0.08);
      mesh.userData.zone = zone;
      scene.add(mesh);
      targetMeshes.set(zone, mesh);
    });

    // ---- High-Craft Illustrated Goalkeeper Rig (Alpha-keyed painted sprites inside 3D scene) ----
    const keeperGroup = new THREE.Group();
    keeperGroup.position.set(0, 0.02, PITCH_CONFIG.keeperHomeZ);
    scene.add(keeperGroup);

    const keeperShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 24),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
    );
    keeperShadow.rotation.x = -Math.PI / 2;
    keeperShadow.position.set(0, 0.015, 0);
    keeperGroup.add(keeperShadow);

    const keeperMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      toneMapped: false, // Preserve exact crisp painted colors!
    });
    // Base plane geometry pivoted at bottom-center (0, 0) so feet sit flush on green turf
    const keeperGeo = new THREE.PlaneGeometry(1, 1);
    keeperGeo.translate(0, 0.5, 0);
    const keeperMesh = new THREE.Mesh(keeperGeo, keeperMat);
    keeperMesh.renderOrder = 2;
    keeperMesh.visible = false;
    keeperGroup.add(keeperMesh);

    const sprites: Partial<Record<KeeperPoseKey, KeyedSprite>> = {};
    let activePoseKey: KeeperPoseKey = 'idle';
    let activeMirrorX = 1;
    let spritesDisposed = false;

    const applyKeeperPose = (key: KeeperPoseKey, mirrorX = 1, targetHeight = 2.2) => {
      activePoseKey = key;
      activeMirrorX = mirrorX;
      const spr = sprites[key] ?? sprites.idle;
      if (!spr) return;
      keeperMat.map = spr.texture;
      keeperMat.needsUpdate = true;
      keeperMesh.scale.set(targetHeight * spr.aspect * mirrorX, targetHeight, 1);
      keeperMesh.visible = true;
    };

    // Load and alpha-key all 5 generated goalkeeper poses in parallel
    (Object.keys(KEEPER_SPRITE_URLS) as KeeperPoseKey[]).forEach((key) => {
      loadKeyedSprite(KEEPER_SPRITE_URLS[key], maxAnisotropy)
        .then((spr) => {
          if (spritesDisposed) {
            spr.texture.dispose();
            return;
          }
          sprites[key] = spr;
          if (key === activePoseKey) {
            applyKeeperPose(key, activeMirrorX, key === 'idle' || key === 'celebrate' ? 2.2 : 1.72);
          }
        })
        .catch(() => {
          // Gracefully ignore individual sprite load error
        });
    });

    // ---- 3D Soccer Ball ----
    const ballMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: ballTex,
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.32,
    });
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(PITCH_CONFIG.ballRadius * 1.02, 36, 28),
      ballMat,
    );
    ball.position.set(PITCH_CONFIG.ballSpot.x, PITCH_CONFIG.ballSpot.y + 0.02, PITCH_CONFIG.ballSpot.z);
    ball.rotation.set(0.06, 0, 0);
    ball.castShadow = true;
    ball.renderOrder = 4;
    scene.add(ball);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 22),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.set(PITCH_CONFIG.ballSpot.x, 0.02, PITCH_CONFIG.ballSpot.z);
    scene.add(ballShadow);

    // Neon-green aiming ring + 4 chevron triangles framing the ball cleanly
    const aimReticle = createAimReticle();
    aimReticle.group.scale.set(1.02, 1.02, 1);
    aimReticle.group.renderOrder = 3;
    scene.add(aimReticle.group);

    // Pooled particle ring buffer (confetti, turf dust, save sparks)
    const particles = createParticlePool(96);
    scene.add(particles.mesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ---- Simulation State ----
    let phase: 'idle' | 'flying' | 'settling' = 'idle';
    let currentShot: ActiveShotRequest | null = null;
    let trajectory: ShotTrajectory | null = null;
    let flightElapsed = 0;
    let settleElapsed = 0;
    let impactFired = false;
    let settledFired = false;
    let hoveredZone: TargetZoneId | null = null;
    let cameraTrauma = 0;
    let hitstopTimer = 0;
    let elapsedTotal = 0;
    let activeRipple: NetRipple | null = null;

    const bounceState: BallBounceState = {
      pos: { ...PITCH_CONFIG.ballSpot },
      vel: { x: 0, y: 0, z: 0 },
      angularVel: { x: 0, y: 0, z: 0 },
    };

    const keeperMotion = {
      offsetX: 0,
      offsetY: 0,
      rotZ: 0,
    };

    let keeperTimeline: gsap.core.Timeline | null = null;

    const updateBackNetVertices = () => {
      const posAttr = goal.backNetGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = goal.backNetBasePos;
      const netOffsetY = (PITCH_CONFIG.goalHeight - 0.14) / 2;

      for (let i = 0; i < arr.length; i += 3) {
        const bx = base[i];
        const by = base[i + 1];
        const disp = activeRipple
          ? evaluateNetRippleDisplacement(bx, by + netOffsetY, activeRipple)
          : 0;
        arr[i + 2] = base[i + 2] + disp;
      }
      posAttr.needsUpdate = true;
    };

    const resetKeeperImmediate = () => {
      if (keeperTimeline) {
        keeperTimeline.kill();
        keeperTimeline = null;
      }
      applyKeeperPose('idle', 1, 2.2);
      gsap.to(keeperMotion, {
        offsetX: 0,
        offsetY: 0,
        rotZ: 0,
        duration: 0.25,
        ease: 'power2.out',
      });
    };

    const resetScene = () => {
      phase = 'idle';
      currentShot = null;
      trajectory = null;
      flightElapsed = 0;
      settleElapsed = 0;
      impactFired = false;
      settledFired = false;
      hitstopTimer = 0;

      ball.position.set(PITCH_CONFIG.ballSpot.x, PITCH_CONFIG.ballSpot.y + 0.02, PITCH_CONFIG.ballSpot.z);
      ball.rotation.set(0.06, 0, 0);
      ballShadow.position.set(PITCH_CONFIG.ballSpot.x, 0.02, PITCH_CONFIG.ballSpot.z);
      ballShadow.scale.set(1, 1, 1);

      aimReticle.group.visible = true;
      gsap.fromTo(
        aimReticle.group.scale,
        { x: 0.88, y: 0.88, z: 1 },
        { x: 1.02, y: 1.02, z: 1, duration: 0.24, ease: 'back.out(1.7)' },
      );

      resetKeeperImmediate();
    };

    const triggerShot = (req: ActiveShotRequest) => {
      if (keeperTimeline) {
        keeperTimeline.kill();
        keeperTimeline = null;
      }

      currentShot = req;
      phase = 'flying';
      flightElapsed = 0;
      settleElapsed = 0;
      impactFired = false;
      settledFired = false;
      hitstopTimer = 0;

      trajectory = buildShotTrajectory(req.outcome.targetZone);
      aimReticle.group.visible = false;

      // Clay dust kick puff
      particles.spawnBurst(
        PITCH_CONFIG.ballSpot.x,
        0.15,
        PITCH_CONFIG.ballSpot.z,
        12,
        0xc75c28,
        2.5,
      );

      // Select exact generated illustrated dive sprite + mirror for right dives!
      const diveZone = req.outcome.keeperDiveZone;
      const dive = getKeeperDiveTarget(diveZone);
      if (diveZone === 'top-left') {
        applyKeeperPose('diveLeft', 1, 1.66);
      } else if (diveZone === 'top-right') {
        applyKeeperPose('diveLeft', -1, 1.66);
      } else if (diveZone === 'bottom-left') {
        applyKeeperPose('diveLowLeft', 1, 1.58);
      } else if (diveZone === 'bottom-right') {
        applyKeeperPose('diveLowLeft', -1, 1.58);
      } else {
        applyKeeperPose('diveTop', 1, 2.2);
      }

      keeperTimeline = gsap.timeline();
      keeperTimeline
        .to(keeperMotion, {
          offsetX: dive.offsetX * 0.96,
          offsetY: Math.max(0.0, dive.offsetY * 0.88),
          rotZ: diveZone === 'top-left' ? 0.08 : diveZone === 'top-right' ? -0.08 : 0,
          duration: 0.36,
          ease: 'power3.out',
        });
    };

    controllerRef.current = { triggerShot, resetScene };

    // Raycasting for smooth interactive aiming & clicking anywhere inside the goal
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const updatePointerAndRaycast = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(nx, ny);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(goal.hitPlane, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const hw = PITCH_CONFIG.goalWidth / 2;
        const localX = Math.max(-1, Math.min(1, pt.x / hw));
        const localY = Math.max(0, Math.min(1, pt.y / PITCH_CONFIG.goalHeight));
        if (localY >= 0.45) {
          if (localX < -0.34) return 'top-left';
          if (localX > 0.34) return 'top-right';
          return 'top-center';
        }
        return localX < 0 ? 'bottom-left' : 'bottom-right';
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      hoveredZone = updatePointerAndRaycast(e.clientX, e.clientY);
      renderer.domElement.style.cursor =
        callbacksRef.current.canAim && phase === 'idle' && hoveredZone ? 'crosshair' : 'default';
    };

    const onPointerLeave = () => {
      hoveredZone = null;
      renderer.domElement.style.cursor = 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (!callbacksRef.current.canAim || phase !== 'idle') return;
      const zone = updatePointerAndRaycast(e.clientX, e.clientY);
      if (zone) {
        callbacksRef.current.onShootZone(zone);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      const aspectPull = w < 720 ? Math.min(2.8, (720 - w) * 0.007) : 0;
      _camBasePos.z = 7.65 + aspectPull;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    handleResize();
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    let frameId = 0;
    let lastTime = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsedTotal += rawDt;

      let simDt = rawDt;
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - rawDt);
        simDt = 0;
      }

      // Ball trajectory & bounce physics
      if (phase === 'flying' && trajectory && currentShot) {
        flightElapsed += simDt;
        const progress = Math.min(1, flightElapsed / trajectory.duration);
        sampleTrajectory(trajectory, progress, _vec3);
        ball.position.set(_vec3.x, _vec3.y, _vec3.z);

        _spinAxis.set(trajectory.spinAxis.x, trajectory.spinAxis.y, trajectory.spinAxis.z).normalize();
        ball.rotateOnAxis(_spinAxis, trajectory.spinSpeed * simDt);

        ballShadow.position.set(ball.position.x, 0.02, ball.position.z);
        const hRatio = Math.max(0.28, 1 - ball.position.y / 3.2);
        ballShadow.scale.set(hRatio, hRatio, 1);

        if (progress >= 1 && !impactFired) {
          impactFired = true;
          phase = 'settling';
          settleElapsed = 0;
          const isGoal = currentShot.outcome.isGoal;

          if (isGoal) {
            hitstopTimer = 0.035;
            cameraTrauma = 0.34;
            activeRipple = {
              x: ball.position.x,
              y: ball.position.y,
              z: PITCH_CONFIG.goalZ - PITCH_CONFIG.goalDepth,
              age: 0,
              strength: 0.52,
            };
            bounceState.pos = { x: ball.position.x, y: ball.position.y, z: ball.position.z };
            bounceState.vel = {
              x: (Math.random() - 0.5) * 1.4,
              y: 1.5,
              z: -4.8,
            };
            bounceState.angularVel = { x: -4, y: 2, z: 0 };

            particles.spawnBurst(ball.position.x, ball.position.y, PITCH_CONFIG.goalZ - 0.4, 28, 0xa3e635, 5.2);
            particles.spawnBurst(ball.position.x, ball.position.y, PITCH_CONFIG.goalZ - 0.4, 22, 0xfacc15, 4.8);
          } else {
            hitstopTimer = 0.055;
            cameraTrauma = 0.5;
            const deflectDir = ball.position.x >= 0 ? 1 : -1;
            bounceState.pos = { x: ball.position.x, y: ball.position.y, z: PITCH_CONFIG.keeperHomeZ + 0.3 };
            bounceState.vel = {
              x: deflectDir * (4.2 + Math.random() * 1.5),
              y: 3.1,
              z: 4.8,
            };
            bounceState.angularVel = { x: 8, y: deflectDir * 6, z: 4 };

            particles.spawnBurst(ball.position.x, ball.position.y, PITCH_CONFIG.keeperHomeZ + 0.3, 14, 0xfef08a, 3.8);
            particles.spawnBurst(ball.position.x, ball.position.y, PITCH_CONFIG.keeperHomeZ + 0.3, 10, 0xffffff, 3.2);

            // Switch to triumphant save celebration pose briefly!
            window.setTimeout(() => {
              if (!disposed && phase === 'settling') {
                applyKeeperPose('celebrate', 1, 2.2);
                gsap.to(keeperMotion, { offsetY: 0, rotZ: 0, duration: 0.18 });
              }
            }, 280);
          }

          callbacksRef.current.onShotImpact(currentShot.outcome);
        }
      } else if (phase === 'settling' && currentShot) {
        settleElapsed += simDt;
        stepBallBounce(bounceState, simDt);
        ball.position.set(bounceState.pos.x, bounceState.pos.y, bounceState.pos.z);
        ball.rotation.x += bounceState.angularVel.x * simDt;
        ball.rotation.y += bounceState.angularVel.y * simDt;

        ballShadow.position.set(ball.position.x, 0.02, ball.position.z);
        const hRatio = Math.max(0.28, 1 - ball.position.y / 3.2);
        ballShadow.scale.set(hRatio, hRatio, 1);

        if (settleElapsed >= 0.98 && !settledFired) {
          settledFired = true;
          callbacksRef.current.onShotSettled(currentShot.outcome);
        }
      }

      // Rippling back net physics
      if (activeRipple) {
        activeRipple.age += rawDt;
        updateBackNetVertices();
        if (activeRipple.age > 1.35) {
          activeRipple = null;
          updateBackNetVertices();
        }
      }

      // Illustrated goalkeeper stays firmly planted on the pitch with subtle idle breathing
      const breathScale = phase === 'idle' ? 1 + Math.sin(elapsedTotal * 3.1) * 0.012 : 1;
      keeperGroup.position.x = keeperMotion.offsetX;
      keeperGroup.position.y = 0.02 + Math.max(0, keeperMotion.offsetY);
      keeperMesh.rotation.z = keeperMotion.rotZ;

      const spr = sprites[activePoseKey] ?? sprites.idle;
      if (spr) {
        const baseH = activePoseKey === 'idle' || activePoseKey === 'celebrate' ? 2.2 : activePoseKey === 'diveTop' ? 2.2 : 1.64;
        keeperMesh.scale.set(baseH * spr.aspect * activeMirrorX, baseH * breathScale, 1);
      }

      // Shadow stays grounded under keeper on green turf
      keeperShadow.position.set(0, 0.015 - keeperMotion.offsetY, 0);
      const sScale = Math.max(0.5, 1 - keeperMotion.offsetY * 0.45);
      keeperShadow.scale.set(sScale, sScale * 0.6, 1);

      // Animate green aiming ring + subtle pulse
      if (aimReticle.group.visible) {
        const pulse = 1.0 + Math.sin(elapsedTotal * 3.8) * 0.024;
        aimReticle.ring.scale.set(pulse, pulse, 1);
      }

      // Target zones inside goal mouth
      const showTargets = callbacksRef.current.canAim && phase === 'idle';
      ZONE_ORDER.forEach((zone) => {
        const mesh = targetMeshes.get(zone);
        if (!mesh) return;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        const isHovered = hoveredZone === zone;
        const targetOpacity = !showTargets
          ? 0
          : isHovered
          ? 0.96
          : callbacksRef.current.highlightTargets
          ? 0.48
          : 0.1;
        mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 10, rawDt);
        const s = isHovered ? 1.16 : 1.0 + Math.sin(elapsedTotal * 3 + ZONE_ORDER.indexOf(zone)) * 0.035;
        mesh.scale.set(s, s, 1);
      });

      particles.update(rawDt);

      // Locked camera with impact-only trauma shake (zero cursor parallax)
      cameraTrauma = Math.max(0, cameraTrauma - rawDt * 1.85);
      const shake = cameraTrauma * cameraTrauma;
      const shakeX = shake * (Math.random() * 2 - 1) * 0.18;
      const shakeY = shake * (Math.random() * 2 - 1) * 0.12;

      camera.position.set(_camBasePos.x + shakeX, _camBasePos.y + shakeY, _camBasePos.z);
      camera.lookAt(_camLookAt);

      // Keep background locked with the 3D scene so the goalpost stays anchored firmly on the turf
      if (bgImgRef.current) {
        bgImgRef.current.style.transform = `scale(1.06) translate3d(${(shakeX * 14).toFixed(1)}px, ${(-14 + shakeY * 10).toFixed(1)}px, 0)`;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      spritesDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      if (keeperTimeline) keeperTimeline.kill();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      Object.values(sprites).forEach((s) => s?.texture.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (activeShot && controllerRef.current) {
      controllerRef.current.triggerShot(activeShot);
    }
  }, [activeShot]);

  useEffect(() => {
    if (resetSignal > 0 && controllerRef.current) {
      controllerRef.current.resetScene();
    }
  }, [resetSignal]);

  return (
    <div className="fixed inset-0 w-full h-full z-0 overflow-hidden bg-[#2b89a8]">
      {/* High-resolution illustrated coastal street-football backdrop plate */}
      <img
        ref={bgImgRef}
        src={BG_PITCH_URL}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="w-full h-full object-cover object-center pointer-events-none select-none will-change-transform"
        style={{ transform: 'scale(1.06) translate3d(0, -14px, 0)' }}
      />
      {/* Transparent 3D WebGL stage: Goalpost, Rippling Net, Illustrated Keeper Sprites, 3D Soccer Ball, Particles */}
      <div
        ref={mountRef}
        data-testid="penalty-3d-canvas"
        className="absolute inset-0 w-full h-full"
        aria-label="3D Penalty Shootout Pitch"
      />
    </div>
  );
}
