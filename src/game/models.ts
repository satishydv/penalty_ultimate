import * as THREE from 'three';
import { PITCH_CONFIG } from './physics';

export interface GoalkeeperRig {
  group: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  shadow: THREE.Mesh;
}

export function createGoalkeeper(
  jerseyTex: THREE.CanvasTexture,
  shadowTex: THREE.CanvasTexture,
): GoalkeeperRig {
  const group = new THREE.Group();
  group.position.set(0, 0, PITCH_CONFIG.keeperHomeZ);

  // Calibrated PBR materials with clear roughness/metalness contrast
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc2815d,
    roughness: 0.62,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x161414,
    roughness: 0.88,
    metalness: 0.02,
  });
  const jerseyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: jerseyTex,
    roughness: 0.78,
    metalness: 0.05,
  });
  const kitDarkMat = new THREE.MeshStandardMaterial({
    color: 0x171d26,
    roughness: 0.8,
    metalness: 0.05,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e2ec,
    roughness: 0.55,
    metalness: 0.08,
  });
  const gloveGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.42,
    metalness: 0.14,
  });
  const gloveBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1b2027,
    roughness: 0.55,
    metalness: 0.08,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0xc8f01e,
    roughness: 0.34,
    metalness: 0.12,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x12151a,
    roughness: 0.78,
    metalness: 0.05,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.2 });

  // Soft contact shadow grounded on turf
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 28),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  group.add(shadow);

  // Articulated hips pivot (root for upper and lower body)
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  group.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.24), kitDarkMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  // Torso group
  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  // Athletic chest torso with smoother rounded shoulders
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.285, 0.21, 0.56, 18),
    jerseyMat,
  );
  chest.scale.set(1.1, 1, 0.62);
  chest.position.y = 0.29;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Subtle rounded trapezius/shoulder yoke
  const yoke = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.48, 8, 12),
    kitDarkMat,
  );
  yoke.rotation.z = Math.PI / 2;
  yoke.position.set(0, 0.50, 0);
  yoke.castShadow = true;
  torso.add(yoke);

  // Front jersey chest emblem decal cleanly flat facing viewer
  const frontChest = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.44), jerseyMat);
  frontChest.position.set(0, 0.31, 0.182);
  torso.add(frontChest);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.084, 0.15, 12), skinMat);
  neck.position.set(0, 0.6, 0);
  neck.castShadow = true;
  torso.add(neck);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.02);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 18), skinMat);
  skull.scale.set(0.92, 1.08, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Sculpted jaw
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.11, 12), skinMat);
  jaw.position.set(0, -0.09, 0.03);
  jaw.scale.set(1.05, 1, 0.88);
  head.add(jaw);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.038, 8, 8);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.145, 0.0, -0.01);
  leftEar.scale.set(0.55, 1, 0.8);
  head.add(leftEar);

  const rightEar = leftEar.clone();
  rightEar.position.x = 0.145;
  head.add(rightEar);

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.062, 6), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.01, 0.155);
  head.add(nose);

  // Eyes & determined angled eyebrows
  [-0.052, 0.052].forEach((ex, i) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), eyeWhiteMat);
    eye.position.set(ex, 0.025, 0.13);
    head.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), irisMat);
    pupil.position.set(ex, 0.025, 0.148);
    head.add(pupil);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 0.02), hairMat);
    brow.position.set(ex, 0.058, 0.135);
    brow.rotation.z = i === 0 ? -0.18 : 0.18;
    head.add(brow);
  });

  // Mouth
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.014, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x6b3228, roughness: 0.7 }),
  );
  mouth.position.set(0, -0.068, 0.132);
  head.add(mouth);

  // Stylized dark curly loc tufts crown (matches screenshot goalkeeper hair silhouette!)
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 12), hairMat);
  hairCrown.position.set(0, 0.06, -0.025);
  hairCrown.scale.set(0.95, 0.78, 0.96);
  head.add(hairCrown);

  const lockOffsets: [number, number, number, number, number][] = [
    [-0.1, 0.16, 0.04, 0.35, -0.6],
    [-0.05, 0.2, 0.06, 0.25, -0.25],
    [0, 0.22, 0.05, 0.2, 0],
    [0.06, 0.2, 0.06, 0.25, 0.28],
    [0.11, 0.16, 0.03, 0.32, 0.65],
    [-0.12, 0.13, -0.04, -0.2, -0.78],
    [-0.06, 0.19, -0.05, -0.3, -0.3],
    [0.04, 0.19, -0.06, -0.28, 0.3],
    [0.12, 0.14, -0.04, -0.18, 0.78],
    [-0.02, 0.17, 0.1, 0.55, -0.1],
    [0.04, 0.16, 0.1, 0.55, 0.18],
  ];
  const lockGeo = new THREE.CapsuleGeometry(0.032, 0.095, 4, 8);
  lockOffsets.forEach(([lx, ly, lz, rx, rz]) => {
    const lock = new THREE.Mesh(lockGeo, hairMat);
    lock.position.set(lx, ly, lz);
    lock.rotation.set(rx, 0, rz);
    lock.castShadow = true;
    head.add(lock);
  });

  // Helper to construct articulated arm + oversized gold/black keeper glove
  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.295, 0.48, 0);
    torso.add(shoulder);

    // Short jersey sleeve seamlessly meeting yoke
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.18, 12), kitDarkMat);
    sleeve.position.set(0, -0.08, 0);
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    // Upper arm
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.18, 6, 10), skinMat);
    upper.position.set(0, -0.21, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    // Elbow pivot
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.21, 6, 10), skinMat);
    forearm.position.set(0, -0.12, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Black compression wristband
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.08, 12), gloveBlackMat);
    cuff.position.set(0, -0.25, 0);
    elbow.add(cuff);

    // Pro padded keeper glove
    const gloveGroup = new THREE.Group();
    gloveGroup.position.set(0, -0.33, 0.01);
    elbow.add(gloveGroup);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.13, 0.048), gloveGoldMat);
    palm.castShadow = true;
    gloveGroup.add(palm);

    const backhand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.125, 0.025), gloveBlackMat);
    backhand.position.set(0, 0, -0.02);
    gloveGroup.add(backhand);

    // Spread fingers (read crisp & athletic)
    [-0.042, -0.014, 0.014, 0.042].forEach((fx, fi) => {
      const fLen = fi === 1 || fi === 2 ? 0.085 : 0.072;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, fLen, 4, 6), gloveGoldMat);
      finger.position.set(fx, -0.09, 0.004);
      finger.rotation.z = fx * 2.2;
      gloveGroup.add(finger);
    });
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.06, 4, 6), gloveGoldMat);
    thumb.position.set(-side * 0.072, -0.025, 0.012);
    thumb.rotation.z = side * 0.72;
    gloveGroup.add(thumb);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Helper to construct articulated leg + neon yellow boot
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.06, 0);
    hips.add(hip);

    // Shorts leg
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.105, 0.34, 12), kitDarkMat);
    shortLeg.position.set(0, -0.15, 0);
    shortLeg.castShadow = true;
    hip.add(shortLeg);

    // White athletic side stripe on shorts
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.24, 0.036), stripeMat);
    stripe.position.set(side * 0.112, -0.15, 0.02);
    hip.add(stripe);

    // Thigh skin
    const thighSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.16, 6, 10), skinMat);
    thighSkin.position.set(0, -0.32, 0);
    thighSkin.castShadow = true;
    hip.add(thighSkin);

    // Knee pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    // High black soccer sock with shin contour
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.056, 0.39, 12), kitDarkMat);
    sock.position.set(0, -0.19, 0);
    sock.castShadow = true;
    knee.add(sock);

    // Ankle cuff
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.06, 12), bootMat);
    ankle.position.set(0, -0.38, 0);
    knee.add(ankle);

    // Neon lime-yellow athletic cleat
    const boot = new THREE.Group();
    boot.position.set(0, -0.44, 0.055);
    knee.add(boot);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.088, 0.25), bootMat);
    upper.castShadow = true;
    boot.add(upper);

    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), bootMat);
    toe.position.set(0, -0.008, 0.12);
    toe.scale.set(1, 0.68, 1.18);
    boot.add(toe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.29), soleMat);
    sole.position.set(0, -0.044, 0.02);
    boot.add(sole);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    group,
    hips,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    rightHip: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    shadow,
  };
}

export interface GoalRig {
  group: THREE.Group;
  backNetGeo: THREE.PlaneGeometry;
  backNetBasePos: Float32Array;
  sideNetLeft: THREE.Mesh;
  sideNetRight: THREE.Mesh;
  hitPlane: THREE.Mesh;
}

export function createGoal(netTex: THREE.CanvasTexture): GoalRig {
  const group = new THREE.Group();
  const { goalWidth, goalHeight, goalDepth, goalZ, postRadius } = PITCH_CONFIG;
  const halfW = goalWidth / 2;

  const postMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f8,
    roughness: 0.28,
    metalness: 0.25,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });

  const frameBackMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.45,
    metalness: 0.4,
  });

  // Left & Right front vertical posts
  const vPostGeo = new THREE.CylinderGeometry(postRadius, postRadius, goalHeight, 20);
  const leftPost = new THREE.Mesh(vPostGeo, postMat);
  leftPost.position.set(-halfW, goalHeight / 2, goalZ);
  leftPost.castShadow = true;
  leftPost.receiveShadow = true;
  group.add(leftPost);

  const rightPost = new THREE.Mesh(vPostGeo, postMat);
  rightPost.position.set(halfW, goalHeight / 2, goalZ);
  rightPost.castShadow = true;
  rightPost.receiveShadow = true;
  group.add(rightPost);

  // Crossbar
  const crossbar = new THREE.Mesh(
    new THREE.CylinderGeometry(postRadius, postRadius, goalWidth, 20),
    postMat,
  );
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, goalHeight, goalZ);
  crossbar.castShadow = true;
  crossbar.receiveShadow = true;
  group.add(crossbar);

  // Smooth corner spheres at joints
  const elbowGeo = new THREE.SphereGeometry(postRadius * 1.04, 14, 12);
  [-halfW, halfW].forEach((x) => {
    const corner = new THREE.Mesh(elbowGeo, postMat);
    corner.position.set(x, goalHeight, goalZ);
    group.add(corner);

    const baseCap = new THREE.Mesh(
      new THREE.CylinderGeometry(postRadius * 1.25, postRadius * 1.4, 0.08, 16),
      frameBackMat,
    );
    baseCap.position.set(x, 0.04, goalZ);
    group.add(baseCap);
  });

  // Rear angled stanchion supports
  const backZ = goalZ - goalDepth;
  const backTopY = goalHeight - 0.14;
  [-halfW, halfW].forEach((x) => {
    const sideTopCurve = new THREE.LineCurve3(
      new THREE.Vector3(x, goalHeight, goalZ),
      new THREE.Vector3(x, backTopY, backZ + 0.15),
    );
    const sideTop = new THREE.Mesh(
      new THREE.TubeGeometry(sideTopCurve, 4, postRadius * 0.62, 10, false),
      frameBackMat,
    );
    group.add(sideTop);

    const sideBackCurve = new THREE.LineCurve3(
      new THREE.Vector3(x, backTopY, backZ + 0.15),
      new THREE.Vector3(x, 0.04, backZ),
    );
    const sideBack = new THREE.Mesh(
      new THREE.TubeGeometry(sideBackCurve, 4, postRadius * 0.62, 10, false),
      frameBackMat,
    );
    group.add(sideBack);

    const sideBaseCurve = new THREE.LineCurve3(
      new THREE.Vector3(x, 0.04, goalZ),
      new THREE.Vector3(x, 0.04, backZ),
    );
    const sideBase = new THREE.Mesh(
      new THREE.TubeGeometry(sideBaseCurve, 4, postRadius * 0.56, 8, false),
      frameBackMat,
    );
    group.add(sideBase);
  });

  // Rear crossbar & ground bar
  const rearBarGeo = new THREE.CylinderGeometry(postRadius * 0.55, postRadius * 0.55, goalWidth, 12);
  const rearTop = new THREE.Mesh(rearBarGeo, frameBackMat);
  rearTop.rotation.z = Math.PI / 2;
  rearTop.position.set(0, backTopY, backZ + 0.15);
  group.add(rearTop);

  const rearBottom = new THREE.Mesh(rearBarGeo, frameBackMat);
  rearBottom.rotation.z = Math.PI / 2;
  rearBottom.position.set(0, 0.04, backZ);
  group.add(rearBottom);

  // Deformable subdivided back net mesh
  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const backNetGeo = new THREE.PlaneGeometry(goalWidth, backTopY, 24, 12);
  const backNet = new THREE.Mesh(backNetGeo, netMat);
  backNet.position.set(0, backTopY / 2, backZ + 0.08);
  group.add(backNet);
  const backNetBasePos = Float32Array.from(backNetGeo.attributes.position.array as Float32Array);

  // Roof net
  const roofNetGeo = new THREE.PlaneGeometry(goalWidth, goalDepth, 12, 4);
  const roofNet = new THREE.Mesh(roofNetGeo, netMat);
  roofNet.rotation.x = Math.PI / 2 - 0.09;
  roofNet.position.set(0, goalHeight - 0.07, goalZ - goalDepth / 2);
  group.add(roofNet);

  // Side nets
  const sideNetGeo = new THREE.PlaneGeometry(goalDepth, backTopY, 4, 8);
  const sideNetLeft = new THREE.Mesh(sideNetGeo, netMat);
  sideNetLeft.rotation.y = Math.PI / 2;
  sideNetLeft.position.set(-halfW, backTopY / 2, goalZ - goalDepth / 2);
  group.add(sideNetLeft);

  const sideNetRight = new THREE.Mesh(sideNetGeo, netMat);
  sideNetRight.rotation.y = -Math.PI / 2;
  sideNetRight.position.set(halfW, backTopY / 2, goalZ - goalDepth / 2);
  group.add(sideNetRight);

  // Invisible raycast plane directly inside the goal mouth for free aiming/clicking
  const hitPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(goalWidth - 0.12, goalHeight - 0.1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitPlane.position.set(0, goalHeight / 2, goalZ + 0.02);
  hitPlane.name = 'goalHitPlane';
  group.add(hitPlane);

  return { group, backNetGeo, backNetBasePos, sideNetLeft, sideNetRight, hitPlane };
}

export function createVintageCar(): THREE.Group {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xdca120,
    roughness: 0.32,
    metalness: 0.22,
    clearcoat: 0.78,
    clearcoatRoughness: 0.2,
  });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab93b,
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: 0.65,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    roughness: 0.2,
    metalness: 0.85,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x34667d,
    roughness: 0.12,
    metalness: 0.52,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    roughness: 0.76,
    metalness: 0.1,
  });

  // Tapered rounded retro beetle/coupe body
  const lowerBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.58, 1.1, 8, 16), bodyMat);
  lowerBody.rotation.z = Math.PI / 2;
  lowerBody.scale.set(0.82, 1.0, 1.1);
  lowerBody.position.set(0, 0.85, 0);
  car.add(lowerBody);

  // Curved vintage greenhouse cabin
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(0.86, 18, 14), roofMat);
  cabin.scale.set(1.18, 0.72, 0.82);
  cabin.position.set(0, 1.48, -0.18);
  car.add(cabin);

  // Flat angled windshield facing camera
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.56), glassMat);
  windshield.position.set(0, 1.56, 0.44);
  windshield.rotation.x = -0.32;
  car.add(windshield);

  // Thin chrome windshield surround
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 0.04), chromeMat);
  frameTop.position.set(0, 1.82, 0.36);
  car.add(frameTop);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.04), chromeMat);
  frameBot.position.set(0, 1.29, 0.54);
  car.add(frameBot);

  const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.03), trimMat);
  wiper.position.set(-0.22, 1.36, 0.53);
  wiper.rotation.z = 0.28;
  car.add(wiper);

  // Classic round side mirror
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), chromeMat);
  mirror.position.set(0.95, 1.32, 0.28);
  car.add(mirror);

  // Subtle hood center ridge
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.65), chromeMat);
  stripe.position.set(0, 1.24, 0.68);
  car.add(stripe);

  return car;
}

export function createPalmTree(height = 5.4, leanX = 0.65, frondColor = 0x2e6f22): THREE.Group {
  const tree = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6c4c38,
    roughness: 0.94,
    metalness: 0.02,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: frondColor,
    roughness: 0.66,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.22, height * 0.32, -0.05),
    new THREE.Vector3(leanX * 0.68, height * 0.7, 0.06),
    new THREE.Vector3(leanX, height, 0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.13, 7, false), trunkMat);
  tree.add(trunk);

  // Organic arching palm fronds built as drooping curved ribbons
  const crown = new THREE.Group();
  crown.position.set(leanX, height, 0);
  crown.name = 'crown';
  tree.add(crown);

  const buildArchFrondGeo = (length: number, width: number, droop: number): THREE.BufferGeometry => {
    const segs = 10;
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = t * length;
      const y = Math.sin(t * Math.PI * 0.78) * 0.48 - t * t * droop;
      const w = width * Math.sin(Math.pow(t, 0.55) * Math.PI);
      positions.push(x, y, -w, x, y, w);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const frondGeoLong = buildArchFrondGeo(2.35, 0.34, 1.05);
  const frondGeoShort = buildArchFrondGeo(1.9, 0.28, 0.75);

  const frondCount = 10;
  for (let i = 0; i < frondCount; i++) {
    const a = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.14;
    const holder = new THREE.Group();
    holder.rotation.y = a;
    const frond = new THREE.Mesh(i % 2 === 0 ? frondGeoLong : frondGeoShort, frondMat);
    frond.rotation.z = i % 2 === 0 ? 0.18 : 0.42;
    holder.add(frond);
    crown.add(holder);
  }

  return tree;
}

export function createBananaCluster(): THREE.Group {
  const cluster = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x62ab3e,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x4b7f2f,
    roughness: 0.85,
  });

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.42, 0.55, 0.18, 1.65);
  leafShape.lineTo(0, 1.9);
  leafShape.lineTo(-0.18, 1.65);
  leafShape.quadraticCurveTo(-0.42, 0.55, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);

  const configs: [number, number, number, number][] = [
    [-1.4, 0, -0.58, 0.2],
    [-0.95, 0.1, -0.25, -0.15],
    [-0.4, 0, 0.18, 0.1],
    [0.5, 0, -0.15, -0.12],
    [1.1, 0.08, 0.42, 0.15],
    [1.6, 0, 0.65, -0.1],
  ];

  configs.forEach(([x, y, rz, ry]) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.75, 6), stemMat);
    stem.position.set(x, y + 0.35, 0);
    cluster.add(stem);

    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(x, y + 0.55, 0.02);
    leaf.rotation.set(0.18, ry, rz);
    cluster.add(leaf);
  });

  return cluster;
}

export interface AimReticleRig {
  group: THREE.Group;
  ring: THREE.Mesh;
  arrows: THREE.Mesh[];
}

export function createAimReticle(): AimReticleRig {
  const group = new THREE.Group();
  group.position.set(PITCH_CONFIG.ballSpot.x, PITCH_CONFIG.ballSpot.y + 0.04, PITCH_CONFIG.ballSpot.z + 0.16);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x52f227,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  });

  // Glowing green circle cleanly framing the soccer ball above the bottom dock cutout
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.295, 0.319, 48), ringMat);
  group.add(ring);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.319, 0.342, 48),
    new THREE.MeshBasicMaterial({
      color: 0x104207,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  halo.position.z = -0.005;
  group.add(halo);

  // 4 neon-green triangular chevron arrows (top, bottom, left, right)
  const triShape = new THREE.Shape();
  triShape.moveTo(0, 0.062);
  triShape.lineTo(-0.048, -0.032);
  triShape.lineTo(0.048, -0.032);
  triShape.closePath();
  const triGeo = new THREE.ShapeGeometry(triShape);

  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0x6dff24,
    side: THREE.DoubleSide,
  });

  const dirs: [number, number, number][] = [
    [0, 0.358, 0], // top
    [0, -0.358, Math.PI], // bottom
    [-0.358, 0, Math.PI / 2], // left
    [0.358, 0, -Math.PI / 2], // right
  ];

  const arrows = dirs.map(([x, y, rz]) => {
    const arrow = new THREE.Mesh(triGeo, arrowMat);
    arrow.position.set(x, y, 0.01);
    arrow.rotation.z = rz;
    group.add(arrow);
    return arrow;
  });

  return { group, ring, arrows };
}

export interface ParticlePool {
  mesh: THREE.InstancedMesh;
  spawnBurst: (x: number, y: number, z: number, count: number, colorHex: number, speed?: number) => void;
  update: (dt: number) => void;
}

export function createParticlePool(capacity = 96): ParticlePool {
  // Crisp small circular spark/confetti discs instead of blocky cubes
  const geo = new THREE.CircleGeometry(0.038, 10);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, capacity);
  mesh.frustumCulled = false;

  const px = new Float32Array(capacity);
  const py = new Float32Array(capacity);
  const pz = new Float32Array(capacity);
  const vx = new Float32Array(capacity);
  const vy = new Float32Array(capacity);
  const vz = new Float32Array(capacity);
  const life = new Float32Array(capacity);
  const maxLife = new Float32Array(capacity);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let cursor = 0;

  for (let i = 0; i < capacity; i++) {
    dummy.position.set(0, -100, 0);
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.setHex(0xffffff));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const spawnBurst = (
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed = 3.2,
  ) => {
    for (let i = 0; i < count; i++) {
      const idx = cursor;
      cursor = (cursor + 1) % capacity;
      px[idx] = x + (Math.random() - 0.5) * 0.14;
      py[idx] = y + (Math.random() - 0.5) * 0.14;
      pz[idx] = z + (Math.random() - 0.5) * 0.1;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.72);
      vx[idx] = Math.cos(a) * s;
      vy[idx] = 1.2 + Math.random() * speed * 0.75;
      vz[idx] = (Math.random() - 0.5) * 1.4; // Keep sparks near the action plane so none zoom huge into camera
      life[idx] = 0.42 + Math.random() * 0.42;
      maxLife[idx] = life[idx];
      mesh.setColorAt(idx, color.setHex(colorHex));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  const update = (dt: number) => {
    let anyActive = false;
    for (let i = 0; i < capacity; i++) {
      if (life[i] <= 0) continue;
      anyActive = true;
      life[i] -= dt;
      if (life[i] <= 0) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0, 0, 0);
      } else {
        vy[i] -= 10.5 * dt;
        px[i] += vx[i] * dt;
        py[i] = Math.max(0.05, py[i] + vy[i] * dt);
        pz[i] += vz[i] * dt;
        const t = life[i] / maxLife[i];
        dummy.position.set(px[i], py[i], pz[i]);
        dummy.rotation.set(t * 7, t * 4, t * 3);
        const s = 0.25 + t * 0.78;
        dummy.scale.set(s, s, s);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    if (anyActive) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  };

  return { mesh, spawnBurst, update };
}
