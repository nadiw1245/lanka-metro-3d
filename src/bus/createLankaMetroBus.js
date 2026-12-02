import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function createSeatMesh(seatMat, shellMat, handleMat, buckleMat) {
  const seat = new THREE.Group();

  // Contoured cushioned seat pan
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(0.43, 0.095, 0.44, 3, 0.03), seatMat);
  cushion.position.set(0, 0.43, 0.02);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  seat.add(cushion);

  // Sculpted high-back purple cushion
  const backrest = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.63, 0.085, 3, 0.028), seatMat);
  backrest.position.set(0, 0.75, 0.21);
  backrest.rotation.x = 0.12;
  backrest.castShadow = true;
  seat.add(backrest);

  // Molded grey rear shell behind backrest
  const rearShell = new THREE.Mesh(new RoundedBoxGeometry(0.425, 0.62, 0.035, 2, 0.014), shellMat);
  rearShell.position.set(0, 0.75, 0.258);
  rearShell.rotation.x = 0.12;
  seat.add(rearShell);

  // Cool light-grey curved tubular top grab handle (Image 6 signature!)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.155, 1.02, 0.245),
    new THREE.Vector3(-0.15, 1.09, 0.245),
    new THREE.Vector3(0.0, 1.105, 0.245),
    new THREE.Vector3(0.15, 1.09, 0.245),
    new THREE.Vector3(0.155, 1.02, 0.245),
  ]);
  const handleTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.015, 8, false), handleMat);
  seat.add(handleTube);

  // Pedestal mount & red seatbelt buckle tab
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.40, 10), shellMat);
  pedestal.position.set(0, 0.2, 0.06);
  seat.add(pedestal);

  const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.042, 0.032, 2, 0.008), buckleMat);
  buckle.position.set(0.205, 0.47, 0.08);
  seat.add(buckle);

  return seat;
}

function createWheel(tireMat, rimMat, hubMat) {
  const wheelGroup = new THREE.Group();

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.28, 32), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheelGroup.add(tire);

  // Subtle rounded sidewall bevel rings
  [-0.125, 0.125].forEach((sideX) => {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 10, 28), tireMat);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = sideX;
    wheelGroup.add(lip);
  });

  // Inner brake rotor disc
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 20), hubMat);
  rotor.rotation.z = Math.PI / 2;
  wheelGroup.add(rotor);

  // Concave alloy rim barrel & spokes
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.285, 24), rimMat);
  rim.rotation.z = Math.PI / 2;
  wheelGroup.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.308, 16), hubMat);
  hub.rotation.z = Math.PI / 2;
  wheelGroup.add(hub);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.295, 8), hubMat);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(0, Math.cos(a) * 0.20, Math.sin(a) * 0.20);
    wheelGroup.add(lug);
  }

  return wheelGroup;
}

export function createLankaMetroBus(textures, { isPlayer = true } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Soft ground ambient-occlusion contact shadow decal
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 13.4), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.036, 0);
  root.add(contactShadow);

  // Shared Showroom Automotive PBR Materials
  const redPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0xd81b2a,
    roughness: 0.16,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.65,
  });

  const whitePaintMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f9,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
  });

  const glossBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e131c,
    roughness: 0.12,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.75,
  });

  const turquoiseMat = new THREE.MeshPhysicalMaterial({
    color: 0x00a8c6,
    roughness: 0.18,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe4ff,
    roughness: 0.03,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 2.2,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e242e,
    roughness: 0.62,
    metalness: 0.18,
  });

  const floorVinylMat = new THREE.MeshStandardMaterial({
    map: textures.busFloor,
    bumpMap: textures.busFloorBump,
    bumpScale: 0.012,
    roughness: 0.78,
    metalness: 0.05,
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xe4e9f0,
    roughness: 0.58,
    metalness: 0.05,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd4dce6,
    roughness: 0.20,
    metalness: 0.90,
  });

  const handleGreyMat = new THREE.MeshStandardMaterial({
    color: 0xc4ccd6,
    roughness: 0.40,
    metalness: 0.16,
  });

  const seatMat = new THREE.MeshStandardMaterial({
    map: textures.purpleSeat,
    bumpMap: textures.purpleSeatBump,
    bumpScale: 0.016,
    roughness: 0.80,
    metalness: 0.04,
  });

  const seatShellMat = new THREE.MeshStandardMaterial({
    color: 0x3b4350,
    roughness: 0.52,
    metalness: 0.12,
  });

  const yellowAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf4ce14,
    roughness: 0.30,
    metalness: 0.12,
  });

  const redButtonCapMat = new THREE.MeshStandardMaterial({
    map: textures.stopFace,
    roughness: 0.32,
    emissive: 0x000000,
  });

  const redHammerMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
  });

  const cabinLightMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf7,
    emissive: 0xfff6e5,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });

  const headlightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf0f7ff,
    emissiveIntensity: 1.1,
    roughness: 0.08,
  });

  const taillightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0xff1e1e,
    emissiveIntensity: 0.35,
    roughness: 0.16,
  });

  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.05,
    roughness: 0.15,
  });

  const leftSignalMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xffa500,
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });

  const rightSignalMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xffa500,
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });

  const clearanceAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xff9f1c,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  const mirrorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.04,
    metalness: 0.96,
    envMapIntensity: 1.6,
  });

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe3, roughness: 0.22, metalness: 0.88 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x2b3340, roughness: 0.42, metalness: 0.65 });

  /* ------------------------------------------------------------------------
     1. Chassis, Non-Slip Quartz Vinyl Floor & Aluminum Step Nosing
     ------------------------------------------------------------------------ */
  const underbody = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.14, 11.4), darkTrimMat);
  underbody.position.set(0, 0.29, 0);
  body.add(underbody);

  const frontFloor = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.04, 7.45), floorVinylMat);
  frontFloor.position.set(0, 0.36, -1.98);
  frontFloor.receiveShadow = true;
  body.add(frontFloor);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.18, 0.45), floorVinylMat);
  step1.position.set(0, 0.45, 1.95);
  step1.receiveShadow = true;
  body.add(step1);

  const rearFloor = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.36, 3.65), floorVinylMat);
  rearFloor.position.set(0, 0.54, 3.98);
  rearFloor.receiveShadow = true;
  body.add(rearFloor);

  // Brushed aluminum step-edge trim & yellow doorway threshold strips
  const nosing1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.025, 0.04), steelMat);
  nosing1.position.set(0, 0.545, 1.74);
  const nosing2 = nosing1.clone();
  nosing2.position.set(0, 0.725, 2.16);
  body.add(nosing1, nosing2);

  const thresholdF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 1.24), yellowAccentMat);
  thresholdF.position.set(-1.18, 0.385, -4.82);
  const thresholdM = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 1.30), yellowAccentMat);
  thresholdM.position.set(-1.18, 0.385, 0.30);
  body.add(thresholdF, thresholdM);

  /* ------------------------------------------------------------------------
     2. Sculpted Front Fascia (Beveled Bumper, Sloped Windshield, Projectors)
     ------------------------------------------------------------------------ */
  const frontBumper = new THREE.Mesh(
    new RoundedBoxGeometry(2.52, 0.64, 0.36, 3, 0.08),
    redPaintMat
  );
  frontBumper.position.set(0, 0.58, -5.85);
  frontBumper.castShadow = true;
  body.add(frontBumper);

  // Recessed dark lower air intake grille & dual bumper tow-hook access covers
  const lowerGrille = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.20, 0.08, 2, 0.02), darkTrimMat);
  lowerGrille.position.set(0, 0.46, -6.01);
  body.add(lowerGrille);

  [-0.56, 0.56].forEach((tx) => {
    const towCover = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.02), darkTrimMat);
    towCover.position.set(tx, 0.44, -6.025);
    body.add(towCover);
  });

  // Authentic curved Lanka Metro Foton cyan-to-emerald smiling chevron fascia + FOTON badge
  const frontChevronMat = new THREE.MeshPhysicalMaterial({
    map: textures.frontChevron,
    roughness: 0.18,
    metalness: 0.14,
    clearcoat: 0.92,
  });
  const frontChevronPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 0.50), frontChevronMat);
  frontChevronPanel.rotation.y = Math.PI;
  frontChevronPanel.position.set(0, 1.04, -6.026);
  body.add(frontChevronPanel);

  // Subtle dark trim backing behind chevron
  const blackMask = new THREE.Mesh(new RoundedBoxGeometry(2.46, 0.48, 0.06, 2, 0.02), glossBlackMat);
  blackMask.position.set(0, 1.04, -5.99);
  body.add(blackMask);

  // Sculpted Chrome Circular Foton Diamond Emblem Ring
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 10, 24), steelMat);
  emblemRing.position.set(0, 1.01, -6.034);
  const emblemInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), steelMat);
  emblemInner.scale.set(1, 0.95, 0.25);
  emblemInner.position.set(0, 1.01, -6.034);
  body.add(emblemRing, emblemInner);

  const badgePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.15),
    new THREE.MeshBasicMaterial({ map: textures.accessBadges, transparent: true })
  );
  badgePlane.rotation.y = Math.PI;
  badgePlane.position.set(-0.62, 1.18, -6.032);
  body.add(badgePlane);

  // Twin Beveled White Headlight Housings + Chrome-Bezel Projector Pods + Amber Turn Signals
  [-1, 1].forEach((side) => {
    const housing = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.22, 0.08, 2, 0.03), whitePaintMat);
    housing.position.set(side * 0.88, 0.78, -5.99);
    housing.rotation.z = side * 0.12;
    body.add(housing);

    for (let p = 0; p < 3; p++) {
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.025, 16), steelMat);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(side * (0.72 + p * 0.13), 0.76 + p * 0.022, -6.022);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.035, 16), headlightGlowMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * (0.72 + p * 0.13), 0.76 + p * 0.022, -6.026);
      body.add(bezel, pod);
    }

    // Dedicated front amber LED turn signal strip at outer headlight corner
    const sigMat = side < 0 ? leftSignalMat : rightSignalMat;
    const frontSig = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.09, 0.04, 2, 0.015), sigMat);
    frontSig.position.set(side * 1.13, 0.83, -6.018);
    body.add(frontSig);

    // Side fender amber turn-signal repeater
    const sideRep = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 0.14), sigMat);
    sideRep.position.set(side * 1.26, 0.86, -4.35);
    body.add(sideRep);

    // Top roof-corner amber LED clearance marker lamps
    const roofMarker = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.05), clearanceAmberMat);
    roofMarker.position.set(side * 1.12, 2.98, -5.98);
    body.add(roofMarker);

    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.04), headlightGlowMat);
    fog.position.set(side * 0.86, 0.44, -6.015);
    body.add(fog);
  });

  // License Plate WP NE 5237 + lower windshield corner registration sticker
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.12),
    new THREE.MeshBasicMaterial({ map: textures.frontPlate })
  );
  plateMesh.rotation.y = Math.PI;
  plateMesh.position.set(0, 0.64, -6.035);
  body.add(plateMesh);

  const cornerSticker = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.14),
    new THREE.MeshBasicMaterial({ map: textures.frontPlate })
  );
  cornerSticker.rotation.y = Math.PI;
  cornerSticker.position.set(-0.98, 1.44, -5.91);
  body.add(cornerSticker);

  // Beveled Red A-Pillars & Sculpted Crimson Roof Visor
  [-1, 1].forEach((side) => {
    const aPillar = new THREE.Mesh(new RoundedBoxGeometry(0.11, 1.85, 0.15, 2, 0.03), redPaintMat);
    aPillar.position.set(side * 1.21, 2.02, -5.90);
    aPillar.rotation.x = -0.06;
    aPillar.castShadow = true;
    body.add(aPillar);
  });

  const frontRoofCap = new THREE.Mesh(new RoundedBoxGeometry(2.54, 0.28, 0.42, 3, 0.07), redPaintMat);
  frontRoofCap.position.set(0, 2.98, -5.80);
  frontRoofCap.castShadow = true;
  body.add(frontRoofCap);

  // Sloped Panoramic Windshield
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.32, 1.70), glassMat);
  windshield.rotation.y = Math.PI;
  windshield.rotation.x = 0.06;
  windshield.position.set(0, 2.08, -5.92);
  windshield.renderOrder = 3;
  body.add(windshield);

  // Animated Twin Synchronized Windshield Wipers with hinge hubs & rubber blades
  const wiperPivots = [];
  [-0.58, 0.44].forEach((wx) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 1.27, -5.98);
    pivot.rotation.x = 0.06;

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 10), darkTrimMat);
    hub.rotation.x = Math.PI / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.72, 0.022), glossBlackMat);
    arm.position.set(0, 0.36, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.56, 0.028), darkTrimMat);
    blade.position.set(0.02, 0.52, 0.015);
    pivot.add(hub, arm, blade);
    pivot.rotation.z = -1.28; // Parked diagonally along lower windshield
    body.add(pivot);
    wiperPivots.push(pivot);
  });

  const frontLedMat = new THREE.MeshBasicMaterial({ map: textures.frontLed.texture });
  const frontLedMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.32), frontLedMat);
  frontLedMesh.rotation.y = Math.PI;
  frontLedMesh.position.set(0, 2.74, -5.84);
  body.add(frontLedMesh);

  // Dual taped route cards & signature white circular convex interior safety mirror (visible in user photos!)
  const routeCard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.24),
    new THREE.MeshBasicMaterial({ map: textures.frontCard })
  );
  routeCard.rotation.y = Math.PI;
  routeCard.position.set(-0.34, 2.38, -5.88);
  body.add(routeCard);

  const convexMirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8), whitePaintMat);
  convexMirrorStem.position.set(0.08, 2.66, -5.76);
  const convexMirrorDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 18), whitePaintMat);
  convexMirrorDisk.rotation.x = Math.PI / 2 + 0.18;
  convexMirrorDisk.position.set(0.08, 2.52, -5.76);
  body.add(convexMirrorStem, convexMirrorDisk);

  // Pull-down dark driver sun visor above right-hand cockpit
  const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.20, 0.018), darkTrimMat);
  sunVisor.position.set(0.66, 2.72, -5.75);
  sunVisor.rotation.x = 0.22;
  body.add(sunVisor);

  // Authentic Articulated Swan-Neck Left Mirror + Right A-Pillar Twin-Head Bus Mirrors with Silvered Glass
  const leftMirrorCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.24, 2.56, -5.82),
    new THREE.Vector3(-1.42, 2.66, -6.18),
    new THREE.Vector3(-1.44, 2.46, -6.34),
  ]);
  const leftStalk = new THREE.Mesh(new THREE.TubeGeometry(leftMirrorCurve, 12, 0.022, 8, false), glossBlackMat);
  const leftHead = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.42, 0.19, 2, 0.03), glossBlackMat);
  leftHead.position.set(-1.44, 2.30, -6.34);
  const leftMirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.36), mirrorGlassMat);
  leftMirrorGlass.position.set(-1.44, 2.30, -6.24);
  body.add(leftStalk, leftHead, leftMirrorGlass);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.18), glossBlackMat);
  rightArm.position.set(1.34, 2.52, -5.86);
  const rightHead = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.42, 0.19, 2, 0.03), glossBlackMat);
  rightHead.position.set(1.44, 2.30, -5.94);
  const rightMirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.36), mirrorGlassMat);
  rightMirrorGlass.position.set(1.44, 2.30, -5.84);
  body.add(rightArm, rightHead, rightMirrorGlass);

  /* ------------------------------------------------------------------------
     3. Side Walls, Sculpted Roof AC Pod & Rear Cowling
     ------------------------------------------------------------------------ */
  const leftSkirtMat = new THREE.MeshPhysicalMaterial({
    map: textures.leftLivery,
    roughness: 0.18,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.55,
  });
  const rightSkirtMat = new THREE.MeshPhysicalMaterial({
    map: textures.rightLivery,
    roughness: 0.18,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.55,
  });

  const rightSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.90, 11.5), rightSkirtMat);
  rightSkirt.position.set(1.23, 0.82, 0);
  rightSkirt.castShadow = true;
  rightSkirt.receiveShadow = true;
  body.add(rightSkirt);

  const rightHeader = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 11.6), glossBlackMat);
  rightHeader.position.set(1.23, 2.84, 0);
  body.add(rightHeader);

  [-5.7, -3.6, -1.4, 0.8, 3.0, 5.5].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.46, 0.14), glossBlackMat);
    pillar.position.set(1.23, 1.98, pz);
    pillar.castShadow = true;
    body.add(pillar);
  });

  const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(11.1, 1.38), glassMat);
  rightGlass.rotation.y = Math.PI / 2;
  rightGlass.position.set(1.25, 1.98, 0);
  rightGlass.renderOrder = 3;
  body.add(rightGlass);

  const leftSkirtMid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.90, 3.85), leftSkirtMat);
  leftSkirtMid.position.set(-1.23, 0.82, -2.275);
  leftSkirtMid.castShadow = true;
  body.add(leftSkirtMid);

  const leftSkirtRear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.90, 4.80), leftSkirtMat);
  leftSkirtRear.position.set(-1.23, 0.82, 3.35);
  leftSkirtRear.castShadow = true;
  body.add(leftSkirtRear);

  const leftHeader = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 11.6), glossBlackMat);
  leftHeader.position.set(-1.23, 2.84, 0);
  body.add(leftHeader);

  [-5.65, -4.16, -2.25, -0.40, 1.00, 3.30, 5.55].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.46, 0.12), glossBlackMat);
    pillar.position.set(-1.23, 1.98, pz);
    pillar.castShadow = true;
    body.add(pillar);
  });

  const leftGlassA = new THREE.Mesh(new THREE.PlaneGeometry(3.65, 1.38), glassMat);
  leftGlassA.rotation.y = -Math.PI / 2;
  leftGlassA.position.set(-1.25, 1.98, -2.28);
  leftGlassA.renderOrder = 3;

  const leftGlassB = new THREE.Mesh(new THREE.PlaneGeometry(4.50, 1.38), glassMat);
  leftGlassB.rotation.y = -Math.PI / 2;
  leftGlassB.position.set(-1.25, 1.98, 3.30);
  leftGlassB.renderOrder = 3;
  body.add(leftGlassA, leftGlassB);

  // Green Emergency Exit decals & red emergency glass hammers
  [-1, 1].forEach((side) => {
    const sticker = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.09),
      new THREE.MeshBasicMaterial({ map: textures.emergencySticker, side: THREE.DoubleSide })
    );
    sticker.rotation.y = Math.PI / 2;
    sticker.position.set(side * 1.21, 2.52, 4.4);
    body.add(sticker);

    [-1.4, 3.0].forEach((hz) => {
      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.05), redHammerMat);
      hammer.position.set(side * 1.18, 2.15, hz);
      body.add(hammer);
    });
  });

  // Beveled Rear Wall & Louver Vent
  const rearLower = new THREE.Mesh(new RoundedBoxGeometry(2.52, 1.44, 0.28, 3, 0.06), redPaintMat);
  rearLower.position.set(0, 1.04, 5.86);
  rearLower.castShadow = true;
  body.add(rearLower);

  const rearVent = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.28, 0.05, 2, 0.01), darkTrimMat);
  rearVent.position.set(0, 0.78, 5.99);
  body.add(rearVent);

  const rearHeader = new THREE.Mesh(new RoundedBoxGeometry(2.52, 0.36, 0.26, 2, 0.05), redPaintMat);
  rearHeader.position.set(0, 2.91, 5.86);
  body.add(rearHeader);

  const rearWindow = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.0), glassMat);
  rearWindow.position.set(0, 2.24, 5.95);
  rearWindow.renderOrder = 3;
  body.add(rearWindow);

  [-1, 1].forEach((side) => {
    const rearPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.22), glossBlackMat);
    rearPillar.position.set(side * 1.15, 2.24, 5.86);

    // Multi-element rear LED lamp cluster: tail light, brake light, amber turn signal & white reverse lamp
    const tail = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.22, 0.06, 2, 0.02), taillightGlowMat);
    tail.position.set(side * 1.06, 1.02, 5.99);

    const brakeLamp = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.18, 0.065, 2, 0.02), brakeLightMat);
    brakeLamp.position.set(side * 1.06, 1.24, 5.99);

    const rearSig = new THREE.Mesh(
      new RoundedBoxGeometry(0.13, 0.12, 0.065, 2, 0.015),
      side < 0 ? leftSignalMat : rightSignalMat
    );
    rearSig.position.set(side * 1.06, 0.82, 5.99);

    const revLamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), reverseLightMat);
    revLamp.position.set(side * 0.88, 0.84, 5.99);

    // Rear high-mount red roof clearance marker
    const rearMarker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.05), taillightGlowMat);
    rearMarker.position.set(side * 1.12, 2.98, 5.98);

    // Side rear engine cooling louvers + rubber wheel-arch mudflaps
    const sideLouver = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.54, 0.72), darkTrimMat);
    sideLouver.position.set(side * 1.26, 0.84, 5.15);

    [-2.75, 3.45].forEach((mz) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.03), darkTrimMat);
      flap.position.set(side * 1.10, 0.22, mz);
      body.add(flap);
    });

    body.add(rearPillar, tail, brakeLamp, rearSig, revLamp, rearMarker, sideLouver);
  });

  // High-mount third LED brake light bar + rear license plate
  const thirdBrake = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.04), brakeLightMat);
  thirdBrake.position.set(0, 2.86, 5.99);
  const rearPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.14),
    new THREE.MeshBasicMaterial({ map: textures.frontPlate })
  );
  rearPlate.position.set(0, 0.56, 6.01);
  body.add(thirdBrake, rearPlate);

  // Beveled Roof Shell, Sculpted Aerodynamic AC Pod & Twin Roof Emergency Escape Hatches
  const roofShell = new THREE.Mesh(new RoundedBoxGeometry(2.52, 0.16, 11.72, 2, 0.05), whitePaintMat);
  roofShell.position.set(0, 3.04, 0);
  roofShell.castShadow = true;
  body.add(roofShell);

  const acPod = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.28, 3.85, 3, 0.09), whitePaintMat);
  acPod.position.set(0, 3.22, -0.35);
  acPod.castShadow = true;
  body.add(acPod);

  const acGrille = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.04, 2.4, 2, 0.01), darkTrimMat);
  acGrille.position.set(0, 3.35, -0.35);
  body.add(acGrille);

  [-3.6, 3.1].forEach((hz) => {
    const hatch = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.08, 0.72, 2, 0.02), whitePaintMat);
    hatch.position.set(0, 3.14, hz);
    body.add(hatch);
  });

  // Wheelchair Priority Floor Decal & Fold-out Wheelchair Ramp Plate at Middle Doorway
  const wcDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.72),
    new THREE.MeshBasicMaterial({ map: textures.wheelchairDecal })
  );
  wcDecal.rotation.x = -Math.PI / 2;
  wcDecal.position.set(-0.68, 0.386, -0.92);
  body.add(wcDecal);

  const rampPlate = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.018, 1.05), steelMat);
  rampPlate.position.set(-0.84, 0.384, 0.30);
  body.add(rampPlate);

  /* ------------------------------------------------------------------------
     4. Animated Left-Side Double-Leaf Folding Glass Doors
     ------------------------------------------------------------------------ */
  const doorLeaves = [];
  const createDoubleDoor = (centerZ, spanW) => {
    const halfW = spanW * 0.48;
    [-1, 1].forEach((leafSide) => {
      const pivot = new THREE.Group();
      pivot.position.set(-1.24, 1.44, centerZ + leafSide * (spanW * 0.5));

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.12, halfW), glossBlackMat);
      frame.position.set(0, 0, -leafSide * (halfW * 0.5));

      const pane = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 0.78, 1.65), glassMat);
      pane.rotation.y = -Math.PI / 2;
      pane.position.set(-0.028, 0.08, -leafSide * (halfW * 0.5));
      pane.renderOrder = 3;

      pivot.add(frame, pane);
      body.add(pivot);
      doorLeaves.push({ pivot, leafSide, baseZ: centerZ + leafSide * (spanW * 0.5) });
    });
  };
  createDoubleDoor(-4.82, 1.22);
  createDoubleDoor(0.30, 1.28);

  /* ------------------------------------------------------------------------
     5. Interior Ceiling, Angled AC Duct Coves & Next-Stop LED Strip
     ------------------------------------------------------------------------ */
  const ceilingPanel = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.04, 11.2), ceilingMat);
  ceilingPanel.position.set(0, 2.89, 0);
  body.add(ceilingPanel);

  // Angled side AC duct coves & warm LED diffusers
  [-0.92, 0.92].forEach((cx) => {
    const duct = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 10.8, 2, 0.04), ceilingMat);
    duct.position.set(cx, 2.80, 0.1);
    duct.rotation.z = cx < 0 ? -0.25 : 0.25;
    body.add(duct);
  });

  [-0.58, 0.58].forEach((lx) => {
    const cove = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 10.6), cabinLightMat);
    cove.position.set(lx, 2.86, 0.1);
    body.add(cove);
  });

  // Subtle overhead ceiling rib seams
  for (let rz = -4.2; rz <= 4.8; rz += 1.5) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.015, 0.04), seatShellMat);
    rib.position.set(0, 2.868, rz);
    body.add(rib);
  }

  const cctv = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), whitePaintMat);
  cctv.position.set(0, 2.85, -4.6);
  body.add(cctv);

  const interiorLedMat = new THREE.MeshBasicMaterial({ map: textures.interiorLed.texture });
  const interiorLedBar = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.21), interiorLedMat);
  interiorLedBar.position.set(0, 2.55, -5.24);
  body.add(interiorLedBar);

  const interiorLedHousing = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.27, 0.07, 2, 0.02), glossBlackMat);
  interiorLedHousing.position.set(0, 2.55, -5.28);
  body.add(interiorLedHousing);

  /* ------------------------------------------------------------------------
     6. Royal Purple 2+2 Contoured Seats (Image 6!)
     ------------------------------------------------------------------------ */
  const seatPositionsZ = [-3.4, -2.55, -1.7, -0.85, 1.35, 2.25, 3.15, 4.05];
  seatPositionsZ.forEach((sz) => {
    const isRearDeck = sz > 2.0;
    const seatBaseY = isRearDeck ? 0.72 : 0.36;

    [0.56, 0.99].forEach((sx) => {
      const s = createSeatMesh(seatMat, seatShellMat, handleGreyMat, redHammerMat);
      s.position.set(sx, seatBaseY, sz);
      body.add(s);
    });

    if (sz > -0.8 || sz < -1.0) {
      [-0.56, -0.99].forEach((sx) => {
        const s = createSeatMesh(seatMat, seatShellMat, handleGreyMat, redHammerMat);
        s.position.set(sx, seatBaseY, sz);
        body.add(s);
      });
    }
  });

  [-0.96, -0.48, 0, 0.48, 0.96].forEach((sx) => {
    const s = createSeatMesh(seatMat, seatShellMat, handleGreyMat, redHammerMat);
    s.position.set(sx, 0.72, 5.15);
    body.add(s);
  });

  /* ------------------------------------------------------------------------
     7. Stainless Stanchion Poles, Joint Clamps, Straps, STOP & NFC Validators
     ------------------------------------------------------------------------ */
  const strapPivots = [];
  const stopButtons = [];
  const nfcScreens = [];

  [-0.41, 0.41].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 9.6, 12), steelMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, 2.34, 0.25);
    body.add(rail);

    for (let sz = -3.8; sz <= 3.8; sz += 1.08) {
      const pivot = new THREE.Group();
      pivot.position.set(rx, 2.34, sz);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 10), seatShellMat);
      const cord = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.17, 0.016), handleGreyMat);
      cord.position.set(0, -0.09, 0);
      const grip = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 10, 18), handleGreyMat);
      grip.position.set(0, -0.23, 0);
      grip.rotation.y = Math.PI / 2;

      pivot.add(collar, cord, grip);
      body.add(pivot);
      strapPivots.push(pivot);
    }
  });

  const poleCoords = [
    [-0.41, -3.7],
    [0.41, -3.7],
    [-0.41, -1.3],
    [0.41, -1.3],
    [-0.41, 1.3],
    [0.41, 1.3],
    [-0.41, 3.3],
    [0.41, 3.3],
  ];

  poleCoords.forEach(([px, pz], idx) => {
    const floorY = pz > 2.0 ? 0.72 : 0.36;
    const h = 2.88 - floorY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, h, 12), steelMat);
    pole.position.set(px, floorY + h * 0.5, pz);
    body.add(pole);

    // Cast-aluminum T-clamp where stanchion meets overhead rail
    const clamp = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.055, 0.055, 2, 0.012), steelMat);
    clamp.position.set(px, 2.34, pz);
    body.add(clamp);

    if (idx < 6) {
      const stopBox = new THREE.Mesh(
        new RoundedBoxGeometry(0.058, 0.135, 0.064, 2, 0.016),
        yellowAccentMat
      );
      stopBox.position.set(px + (px < 0 ? 0.025 : -0.025), 1.48, pz);
      stopBox.userData = { interactive: 'stop' };

      const btnMat = redButtonCapMat.clone();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.018, 16), btnMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(px < 0 ? 0.030 : -0.030, 0.012, 0);
      cap.userData = { interactive: 'stop' };
      stopBox.add(cap);

      body.add(stopBox);
      stopButtons.push(btnMat);
    }
  });

  // Two Yellow-Bezel Tap-to-Pay NFC Fare Validators
  [
    { x: -0.68, z: -4.22, rotY: 0 },
    { x: -0.68, z: -0.38, rotY: 0 },
  ].forEach(({ x, z, rotY }) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.52, 12), steelMat);
    pole.position.set(x, 1.62, z);
    body.add(pole);

    const bezel = new THREE.Mesh(
      new RoundedBoxGeometry(0.19, 0.26, 0.075, 2, 0.02),
      yellowAccentMat
    );
    bezel.position.set(x, 1.24, z - 0.03);
    bezel.rotation.y = rotY;
    bezel.userData = { interactive: 'nfc' };

    const scrMat = new THREE.MeshBasicMaterial({ map: textures.nfcIdle });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.185), scrMat);
    screen.position.set(0, 0, -0.039);
    screen.rotation.y = Math.PI;
    screen.userData = { interactive: 'nfc' };
    bezel.add(screen);

    const screenBack = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.185), scrMat);
    screenBack.position.set(0, 0, 0.039);
    screenBack.userData = { interactive: 'nfc' };
    bezel.add(screenBack);

    body.add(bezel);
    nfcScreens.push(scrMat);
  });

  /* ------------------------------------------------------------------------
     8. Visible Right-Hand-Drive Driver Cockpit (x = +0.66)
     ------------------------------------------------------------------------ */
  const dash = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.64, 0.58, 3, 0.06),
    darkTrimMat
  );
  dash.position.set(0.56, 0.72, -5.50);
  body.add(dash);

  const binnacle = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.24, 0.18, 2, 0.03),
    glossBlackMat
  );
  binnacle.position.set(0.66, 1.12, -5.36);
  binnacle.rotation.x = -0.25;
  body.add(binnacle);

  const clusterScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.40, 0.19),
    new THREE.MeshBasicMaterial({ map: textures.dashCluster.texture })
  );
  clusterScreen.position.set(0.66, 1.12, -5.265);
  clusterScreen.rotation.x = -0.25;
  body.add(clusterScreen);

  const steeringCol = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 12), darkTrimMat);
  steeringCol.position.set(0.66, 1.00, -5.26);
  steeringCol.rotation.x = -0.82;
  body.add(steeringCol);

  // Steering column left/right indicator & wiper control stalks
  [-1, 1].forEach((side) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.16, 6), glossBlackMat);
    stalk.rotation.z = side * 1.38;
    stalk.position.set(0.66 + side * 0.09, 1.09, -5.18);
    body.add(stalk);
  });

  // Driver Floor Accelerator & Brake Pedals (animated with throttle/brake input!)
  const gasPedal = new THREE.Mesh(new RoundedBoxGeometry(0.065, 0.18, 0.022, 2, 0.006), steelMat);
  gasPedal.position.set(0.80, 0.50, -5.32);
  gasPedal.rotation.x = -0.52;
  const brakePedal = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.13, 0.024, 2, 0.006), darkTrimMat);
  brakePedal.position.set(0.64, 0.52, -5.30);
  brakePedal.rotation.x = -0.45;
  body.add(gasPedal, brakePedal);

  // Right-side driver gear console & air parking brake lever
  const sideConsole = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.24, 0.56, 2, 0.03), darkTrimMat);
  sideConsole.position.set(1.06, 0.76, -4.88);
  const parkLever = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.15, 8), yellowAccentMat);
  parkLever.position.set(1.06, 0.94, -4.82);
  parkLever.rotation.x = 0.28;
  body.add(sideConsole, parkLever);

  // Horizontal yellow front driver guard stanchion bar (visible through front windshield in user photos!)
  const frontGuardBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 10), yellowAccentMat);
  frontGuardBar.rotation.z = Math.PI / 2;
  frontGuardBar.position.set(-0.56, 1.32, -5.58);
  body.add(frontGuardBar);

  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0.66, 1.16, -5.12);
  steeringPivot.rotation.x = 0.76;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.024, 12, 28), glossBlackMat);
  const wheelPad = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.035, 16), darkTrimMat);
  wheelPad.rotation.x = Math.PI / 2;
  const wheelSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.036, 0.022), steelMat);
  const wheelSpokeV = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.20, 0.022), steelMat);
  wheelSpokeV.position.y = -0.10;
  steeringPivot.add(wheelRim, wheelPad, wheelSpoke, wheelSpokeV);
  body.add(steeringPivot);

  const driverSeat = createSeatMesh(seatMat, seatShellMat, handleGreyMat, redHammerMat);
  driverSeat.position.set(0.66, 0.36, -4.52);
  body.add(driverSeat);

  // Glass partition behind driver with steel brackets
  const partitionDriver = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.25, 0.026), glassMat);
  partitionDriver.position.set(0.76, 1.28, -4.18);
  partitionDriver.renderOrder = 3;
  body.add(partitionDriver);

  /* ------------------------------------------------------------------------
     9. Wheels & Headlight Spotlights
     ------------------------------------------------------------------------ */
  const wheelPivots = [];
  const wheelMeshes = [];
  [
    { x: -1.11, z: -3.38, front: true },
    { x: 1.11, z: -3.38, front: true },
    { x: -1.11, z: 2.82, front: false },
    { x: 1.11, z: 2.82, front: false },
  ].forEach(({ x, z, front }) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(x, 0.49, z);
    const wheel = createWheel(tireMat, rimMat, hubMat);
    steerPivot.add(wheel);
    root.add(steerPivot);
    wheelMeshes.push(wheel);
    if (front) wheelPivots.push(steerPivot);
  });

  let cabinLight = null;
  let headlightL = null;
  let headlightR = null;

  if (isPlayer) {
    cabinLight = new THREE.PointLight(0xfff9ed, 0.65, 11, 1.5);
    cabinLight.position.set(0, 2.55, 0.1);
    body.add(cabinLight);

    headlightL = new THREE.SpotLight(0xfff7e6, 0, 56, 0.54, 0.45, 1.35);
    headlightL.position.set(-0.88, 0.80, -6.05);
    const targetL = new THREE.Object3D();
    targetL.position.set(-0.88, 0.12, -28);
    body.add(targetL);
    headlightL.target = targetL;
    body.add(headlightL);

    headlightR = new THREE.SpotLight(0xfff7e6, 0, 56, 0.54, 0.45, 1.35);
    headlightR.position.set(0.88, 0.80, -6.05);
    const targetR = new THREE.Object3D();
    targetR.position.set(0.88, 0.12, -28);
    body.add(targetR);
    headlightR.target = targetR;
    body.add(headlightR);
  }

  let nfcTimer = 0;

  const triggerNfcFlash = () => {
    nfcTimer = 2.2;
    nfcScreens.forEach((m) => {
      m.map = textures.nfcPaid;
      m.needsUpdate = true;
    });
  };

  const setStopRequested = (active) => {
    stopButtons.forEach((mat) => {
      mat.emissive.setHex(active ? 0xff9f1c : 0x000000);
      mat.emissiveIntensity = active ? 1.6 : 0;
    });
  };

  let todMode = 'golden';

  const setTimeOfDay = (mode) => {
    todMode = mode;
    const isNight = mode === 'night';
    const isGolden = mode === 'golden' || mode === 'dusk';

    cabinLightMat.emissiveIntensity = isNight ? 1.9 : isGolden ? 1.35 : 0.45;
    headlightGlowMat.emissiveIntensity = isNight ? 3.2 : isGolden ? 2.1 : 0.85;
    taillightGlowMat.emissiveIntensity = isNight ? 2.6 : isGolden ? 1.85 : 0.8;
    clearanceAmberMat.emissiveIntensity = isNight ? 2.4 : isGolden ? 1.6 : 0.35;

    if (cabinLight) cabinLight.intensity = isNight ? 2.8 : isGolden ? 1.85 : 0.6;
    if (headlightL) headlightL.intensity = isNight ? 24 : isGolden ? 11 : 0;
    if (headlightR) headlightR.intensity = isNight ? 24 : isGolden ? 11 : 0;
  };

  let strapAngleZ = 0;
  let strapAngleX = 0;
  let wiperPhase = 0;

  const update = (dt, state) => {
    const {
      speedMs = 0,
      steerAngle = 0,
      doorProgress = 0,
      accel = 0,
      braking = false,
      reversing = false,
      leftBlink = false,
      rightBlink = false,
      headlightMode = 1,
      wiperMode = 0,
      cabinLightsOn = true,
      throttle = 0,
      handbrake = false,
    } = state;

    const wheelDelta = (speedMs * dt) / 0.49;
    wheelMeshes.forEach((w) => {
      w.rotation.x -= wheelDelta;
    });

    wheelPivots.forEach((p) => {
      p.rotation.y = steerAngle;
    });
    steeringPivot.rotation.z = steerAngle * 5.2;

    doorLeaves.forEach(({ pivot, leafSide }) => {
      const openAngle = doorProgress * 1.48 * leafSide;
      pivot.rotation.y = openAngle;
      pivot.position.x = -1.24 - doorProgress * 0.14;
    });

    // Realistic air-suspension kneeling tilt toward curb when doors open + pitch/roll physics
    const kneelRoll = doorProgress * 0.022;
    const kneelDrop = -doorProgress * 0.04;
    body.position.y = THREE.MathUtils.lerp(body.position.y, kneelDrop, Math.min(1, dt * 4));
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, -accel * 0.0045, Math.min(1, dt * 6));
    body.rotation.z = THREE.MathUtils.lerp(
      body.rotation.z,
      -steerAngle * speedMs * 0.0032 + kneelRoll,
      Math.min(1, dt * 6)
    );

    // Animated cockpit pedals & park brake lever
    gasPedal.rotation.x = -0.52 + throttle * 0.34;
    brakePedal.rotation.x = -0.45 + (braking ? 0.32 : 0);
    parkLever.rotation.x = handbrake ? -0.35 : 0.28;

    // Animated twin windshield wipers
    if (wiperMode > 0) {
      wiperPhase += dt * (wiperMode === 2 ? 5.8 : 3.2);
      const sweep = -1.28 + (0.5 - 0.5 * Math.cos(wiperPhase)) * 1.65;
      wiperPivots.forEach((wp) => {
        wp.rotation.z = sweep;
      });
    } else {
      wiperPhase = 0;
      wiperPivots.forEach((wp) => {
        wp.rotation.z = THREE.MathUtils.lerp(wp.rotation.z, -1.28, Math.min(1, dt * 6));
      });
    }

    // Live brake, reverse, turn signal, headlight & cabin light emissives
    brakeLightMat.emissiveIntensity = braking ? 3.8 : 0.35;
    reverseLightMat.emissiveIntensity = reversing ? 3.4 : 0.05;
    leftSignalMat.emissiveIntensity = leftBlink ? 4.2 : 0.08;
    rightSignalMat.emissiveIntensity = rightBlink ? 4.2 : 0.08;

    const isNight = todMode === 'night';
    const isGolden = todMode === 'golden';
    if (isPlayer) {
      if (headlightMode === 0) {
        headlightGlowMat.emissiveIntensity = 0.2;
        if (headlightL) headlightL.intensity = 0;
        if (headlightR) headlightR.intensity = 0;
      } else if (headlightMode === 2) {
        headlightGlowMat.emissiveIntensity = 4.2;
        if (headlightL) {
          headlightL.intensity = isNight ? 42 : isGolden ? 24 : 8;
          headlightL.angle = 0.68;
          headlightL.distance = 82;
        }
        if (headlightR) {
          headlightR.intensity = isNight ? 42 : isGolden ? 24 : 8;
          headlightR.angle = 0.68;
          headlightR.distance = 82;
        }
      } else {
        headlightGlowMat.emissiveIntensity = isNight ? 3.0 : isGolden ? 2.0 : 0.9;
        if (headlightL) {
          headlightL.intensity = isNight ? 24 : isGolden ? 12 : 0;
          headlightL.angle = 0.54;
          headlightL.distance = 56;
        }
        if (headlightR) {
          headlightR.intensity = isNight ? 24 : isGolden ? 12 : 0;
          headlightR.angle = 0.54;
          headlightR.distance = 56;
        }
      }

      cabinLightMat.emissiveIntensity = cabinLightsOn
        ? isNight
          ? 2.0
          : isGolden
            ? 1.35
            : 0.5
        : 0.05;
      if (cabinLight) {
        cabinLight.intensity = cabinLightsOn ? (isNight ? 2.9 : isGolden ? 1.85 : 0.6) : 0;
      }
    }

    const targetX = THREE.MathUtils.clamp(-accel * 0.035, -0.35, 0.35);
    const targetZ = THREE.MathUtils.clamp(steerAngle * speedMs * 0.04, -0.38, 0.38);
    strapAngleX = THREE.MathUtils.lerp(strapAngleX, targetX, Math.min(1, dt * 7));
    strapAngleZ = THREE.MathUtils.lerp(strapAngleZ, targetZ, Math.min(1, dt * 7));
    strapPivots.forEach((sp, i) => {
      const phase = Math.sin(performance.now() * 0.002 + i * 0.7) * 0.025 * Math.min(1, Math.abs(speedMs) / 5);
      sp.rotation.x = strapAngleX + phase;
      sp.rotation.z = strapAngleZ;
    });

    if (nfcTimer > 0) {
      nfcTimer -= dt;
      if (nfcTimer <= 0) {
        nfcScreens.forEach((m) => {
          m.map = textures.nfcIdle;
          m.needsUpdate = true;
        });
      }
    }
  };

  return {
    group: root,
    body,
    update,
    setStopRequested,
    triggerNfcFlash,
    setTimeOfDay,
  };
}
