import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createHighwayGantryTexture,
  createRoadSignTexture,
} from '../textures/proceduralTextures.js';

function createCompactCar(colorHex, contactShadowTex) {
  const g = new THREE.Group();
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.14,
    clearcoat: 0.92,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 0.9,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x171b22, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe3, roughness: 0.28, metalness: 0.82 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfff3c4, emissiveIntensity: 1.6 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 4.1),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.65, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  g.add(shadow);

  // Tall-wagon / Suzuki WagonR silhouette seen in Colombo Fort Street View
  const lower = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.72, 3.45, 2, 0.12), paintMat);
  lower.position.set(0, 0.56, 0);
  lower.castShadow = true;

  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.68, 2.22, 2, 0.10), paintMat);
  cabin.position.set(0, 1.18, 0.24);
  cabin.castShadow = true;

  const glassBelt = new THREE.Mesh(new RoundedBoxGeometry(1.50, 0.44, 2.04, 2, 0.05), glassMat);
  glassBelt.position.set(0, 1.18, 0.24);

  [-0.56, 0.56].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.06), headMat);
    hl.position.set(hx, 0.68, -1.72);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.06), tailMat);
    tl.position.set(hx, 0.74, 1.72);
    g.add(hl, tl);
  });

  [
    [-0.78, -1.06],
    [0.78, -1.06],
    [-0.78, 1.06],
    [0.78, 1.06],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.18, 16), darkMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.29, wz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.19, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.29, wz);
    g.add(tire, rim);
  });

  g.add(lower, cabin, glassBelt);
  return g;
}

function createCommuterVan(contactShadowTex) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.24,
    clearcoat: 0.88,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162436, roughness: 0.10, metalness: 0.42 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.84 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfff3c4, emissiveIntensity: 1.6 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.3 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 5.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.68, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  g.add(shadow);

  // Classic white Sri Lankan Toyota HiAce commuter van
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.86, 1.65, 4.75, 3, 0.14), whiteMat);
  body.position.set(0, 1.15, 0);
  body.castShadow = true;

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 3.65), glassMat);
  sideWindows.position.set(0, 1.46, 0.18);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.66, 0.08), glassMat);
  windshield.position.set(0, 1.48, -2.35);
  windshield.rotation.x = -0.18;

  const bumper = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.28, 0.22, 2, 0.05), darkMat);
  bumper.position.set(0, 0.44, -2.32);

  [-0.66, 0.66].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headMat);
    hl.position.set(hx, 0.78, -2.38);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.06), tailMat);
    tl.position.set(hx, 0.88, 2.38);
    g.add(hl, tl);
  });

  [
    [-0.90, -1.48],
    [0.90, -1.48],
    [-0.90, 1.48],
    [0.90, 1.48],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.20, 16), darkMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.34, wz);
    g.add(tire);
  });

  g.add(body, sideWindows, windshield, bumper);
  return g;
}

function createSltbRegionalBus(contactShadowTex) {
  const g = new THREE.Group();
  const redMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.32, clearcoat: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.55 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162436, roughness: 0.12, metalness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffe9a3, emissiveIntensity: 1.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.5 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 10.6),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  g.add(shadow);

  const lower = new THREE.Mesh(new RoundedBoxGeometry(2.42, 1.32, 9.8, 2, 0.10), redMat);
  lower.position.set(0, 1.05, 0);
  lower.castShadow = true;

  const upper = new THREE.Mesh(new RoundedBoxGeometry(2.38, 1.25, 9.6, 2, 0.08), creamMat);
  upper.position.set(0, 2.32, 0);
  upper.castShadow = true;

  const windows = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.82, 8.8), glassMat);
  windows.position.set(0, 2.26, 0);

  const roofStripe = new THREE.Mesh(new RoundedBoxGeometry(2.40, 0.24, 9.65, 2, 0.06), redMat);
  roofStripe.position.set(0, 3.02, 0);

  [-0.86, 0.86].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 0.86, -4.92);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.06), tailMat);
    tl.position.set(hx, 1.02, 4.92);
    g.add(hl, tl);
  });

  [
    [-1.12, -3.1],
    [1.12, -3.1],
    [-1.12, 2.9],
    [1.12, 2.9],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 16), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.46, wz);
    g.add(w);
  });

  g.add(lower, upper, windows, roofStripe);
  return g;
}

function createParkedScooter(bodyHex) {
  const g = new THREE.Group();
  const paintMat = new THREE.MeshPhysicalMaterial({ color: bodyHex, roughness: 0.28, clearcoat: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.82 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd4dce6, roughness: 0.25, metalness: 0.88 });

  const frame = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.44, 1.38, 2, 0.08), paintMat);
  frame.position.set(0, 0.56, 0);
  frame.castShadow = true;

  const frontShield = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.66, 0.24, 2, 0.06), paintMat);
  frontShield.position.set(0, 0.72, -0.58);
  frontShield.rotation.x = -0.18;

  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.14, 0.68, 2, 0.05), darkMat);
  seat.position.set(0, 0.82, 0.18);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.06, -0.52);

  [-0.56, 0.56].forEach((wz) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.10, 12), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.24, wz);
    g.add(w);
  });

  g.add(frame, frontShield, seat, handlebar);
  return g;
}

function createTrafficCone(orangeMat, whiteMat, baseMat) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), baseMat);
  base.position.y = 0.025;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.66, 12), orangeMat);
  cone.position.y = 0.36;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.14, 12), whiteMat);
  stripe.position.y = 0.44;
  g.add(base, cone, stripe);
  return g;
}

function createWalkingPedestrian(shirtHex, pantsHex) {
  const fig = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.86 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.88 });

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.085, 0.82, 0);
  const leftLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.76, 10), pantsMat);
  leftLegMesh.position.y = -0.38;
  leftLegMesh.castShadow = true;
  const leftShoe = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.07, 0.21, 2, 0.02), shoeMat);
  leftShoe.position.set(0, -0.77, 0.04);
  leftLegPivot.add(leftLegMesh, leftShoe);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.085, 0.82, 0);
  const rightLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.76, 10), pantsMat);
  rightLegMesh.position.y = -0.38;
  rightLegMesh.castShadow = true;
  const rightShoe = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.07, 0.21, 2, 0.02), shoeMat);
  rightShoe.position.set(0, -0.77, 0.04);
  rightLegPivot.add(rightLegMesh, rightShoe);

  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.56, 0.20, 3, 0.07), shirtMat);
  torso.position.y = 1.10;
  torso.castShadow = true;

  // Articulated shoulders & arms swinging naturally in counter-phase
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.22, 1.32, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.24, 8), shirtMat);
  lSleeve.position.y = -0.12;
  const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.34, 8), skinMat);
  lForearm.position.y = -0.38;
  leftArm.add(lSleeve, lForearm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.22, 1.32, 0);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.24, 8), shirtMat);
  rSleeve.position.y = -0.12;
  const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.34, 8), skinMat);
  rForearm.position.y = -0.38;
  rightArm.add(rSleeve, rForearm);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.10, 8), skinMat);
  neck.position.y = 1.42;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.108, 12, 10), skinMat);
  head.scale.set(0.94, 1.08, 0.98);
  head.position.y = 1.54;
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.114, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 1.56, -0.01);

  fig.add(leftLegPivot, rightLegPivot, torso, leftArm, rightArm, neck, head, hair);
  return { group: fig, leftLeg: leftLegPivot, rightLeg: rightLegPivot, leftArm, rightArm };
}

export function createRoadwayDetails(worldGroup, roadCurve, textures) {
  const up = new THREE.Vector3(0, 1, 0);
  const galvMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.84 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.45, metalness: 0.74 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ae, roughness: 0.88 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.65 });
  const yellowPaintMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.62 });
  const orangeConeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 });
  const globeLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffd17a,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const placeOnRoad = (obj, t, rightOffset, y = 0.02, faceForward = true) => {
    const pt = roadCurve.getPointAt(t);
    const tangent = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const pos = pt.clone().addScaledVector(right, rightOffset);
    obj.position.set(pos.x, y, pos.z);
    const zAxis = faceForward ? tangent.clone().negate() : tangent.clone();
    const xAxis = faceForward ? right.clone() : right.clone().negate();
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, up, zAxis));
    worldGroup.add(obj);
  };

  /* ------------------------------------------------------------------------
     1. Cast-Iron Road Manhole Covers & Concrete-Framed Drainage Grates (Street View!)
     ------------------------------------------------------------------------ */
  const manholeMat = new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.62, metalness: 0.65 });
  for (let i = 0; i < 24; i++) {
    const t = (i / 24 + 0.015) % 1;
    const mhGroup = new THREE.Group();
    const concreteCollar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.02, 1.18), concreteMat);
    const lid =
      i % 2 === 0
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.028, 16), manholeMat)
        : new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.028, 0.62), manholeMat);
    lid.position.y = 0.01;
    mhGroup.add(concreteCollar, lid);
    placeOnRoad(mhGroup, t, i % 2 === 0 ? -5.6 : 5.4, 0.036);
  }

  /* ------------------------------------------------------------------------
     2. Zebra Pedestrian Crossings + Working 3-Aspect Sri Lankan Traffic Signals
     ------------------------------------------------------------------------ */
  const trafficSignals = [];
  const signalStops = [0.145, 0.48, 0.855]; // Kottawa, Nugegoda, Colombo Fort approach

  signalStops.forEach((st, idx) => {
    // Crisp thermoplastic zebra stripes across full road width
    const zebraGroup = new THREE.Group();
    for (let sx = -6.2; sx <= 6.2; sx += 1.05) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 3.4), whitePaintMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(sx, 0.022, 0);
      zebraGroup.add(stripe);
    }
    placeOnRoad(zebraGroup, st, 0, 0.025);

    // Overhead Cantilever Traffic Signal Pole on Left Curb
    const sigGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.2, 10), darkMetalMat);
    post.position.y = 3.1;
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 5.2, 8), darkMetalMat);
    boom.rotation.z = Math.PI / 2;
    boom.position.set(2.5, 5.9, 0);

    const redMat = new THREE.MeshStandardMaterial({ color: 0x3f1010, emissive: 0xff2222, emissiveIntensity: 0.1 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0x42300a, emissive: 0xffb300, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x0b3a22, emissive: 0x22c55e, emissiveIntensity: 2.2 });

    [0.5, 3.8].forEach((hx) => {
      const housing = new THREE.Mesh(new RoundedBoxGeometry(0.36, 1.04, 0.28, 2, 0.04), darkMetalMat);
      housing.position.set(hx, 5.42, 0);
      const rLens = new THREE.Mesh(new THREE.CircleGeometry(0.10, 12), redMat);
      rLens.position.set(hx, 5.72, 0.15);
      const aLens = new THREE.Mesh(new THREE.CircleGeometry(0.10, 12), amberMat);
      aLens.position.set(hx, 5.42, 0.15);
      const gLens = new THREE.Mesh(new THREE.CircleGeometry(0.10, 12), greenMat);
      gLens.position.set(hx, 5.12, 0.15);
      sigGroup.add(housing, rLens, aLens, gLens);
    });

    sigGroup.add(post, boom);
    placeOnRoad(sigGroup, (st + 0.004) % 1, -8.25, 0.02);
    trafficSignals.push({ redMat, amberMat, greenMat, phaseOffset: idx * 5.2 });
  });

  /* ------------------------------------------------------------------------
     3. Overhead Sri Lankan Green Highway Directional Gantries (Route 138)
     ------------------------------------------------------------------------ */
  const gantrySpecs = [
    { t: 0.085, left: 'KOTTAWA · MAHARAGAMA', right: 'COLOMBO FORT 14 KM', badge: 'A4 / ROUTE 138' },
    { t: 0.78, left: 'FORT RAILWAY STATION', right: 'PETTAH · LOTUS TOWER', badge: 'OLCOTT MAWATHA' },
  ];
  gantrySpecs.forEach(({ t, left, right, badge }) => {
    const gg = new THREE.Group();
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 7.6, 12), galvMat);
    legL.position.set(-8.6, 3.8, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 7.6, 12), galvMat);
    legR.position.set(8.6, 3.8, 0);
    const truss = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.55, 0.55), galvMat);
    truss.position.set(0, 7.35, 0);

    const signTex = createHighwayGantryTexture(left, right, badge);
    const board = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.35, 0.18), [
      galvMat,
      galvMat,
      galvMat,
      galvMat,
      new THREE.MeshBasicMaterial({ map: signTex }),
      new THREE.MeshBasicMaterial({ map: signTex }),
    ]);
    board.position.set(0, 7.05, 0.18);
    gg.add(legL, legR, truss, board);
    placeOnRoad(gg, t, 0, 0);
  });

  /* ------------------------------------------------------------------------
     4. Authentic Sri Lankan Road Signs (50 km/h, Pedestrian Diamond, Bus Halt)
     ------------------------------------------------------------------------ */
  const signTexMap = {
    speed50: createRoadSignTexture('speed50'),
    pedestrian: createRoadSignTexture('pedestrian'),
    bushalt: createRoadSignTexture('bushalt'),
  };
  const roadSigns = [
    { t: 0.055, side: -1, kind: 'speed50' },
    { t: 0.135, side: -1, kind: 'pedestrian' },
    { t: 0.24, side: -1, kind: 'bushalt' },
    { t: 0.36, side: -1, kind: 'speed50' },
    { t: 0.47, side: -1, kind: 'pedestrian' },
    { t: 0.62, side: -1, kind: 'bushalt' },
    { t: 0.845, side: -1, kind: 'pedestrian' },
    { t: 0.90, side: -1, kind: 'bushalt' },
  ];
  roadSigns.forEach(({ t, side, kind }) => {
    const sg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.85, 8), galvMat);
    pole.position.y = 1.42;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.76),
      new THREE.MeshBasicMaterial({ map: signTexMap[kind], transparent: true, side: THREE.DoubleSide })
    );
    face.position.set(0, 2.55, 0.05);
    sg.add(pole, face);
    placeOnRoad(sg, t, side * 8.45, 0);
  });

  /* ------------------------------------------------------------------------
     5. Colombo Fort Street View Props: Median Planter Islands, Tree-Guard Cages,
        Victorian Double-Globe Lamps, Orange Traffic Cones & Yellow Pedestrian Rails
     ------------------------------------------------------------------------ */
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2f5a27, roughness: 0.88 });
  [0.862, 0.892].forEach((mt) => {
    const island = new THREE.Group();
    const slab = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.26, 9.2, 2, 0.06), concreteMat);
    slab.position.y = 0.13;
    slab.receiveShadow = true;

    // Square metal tree-guard frame directly from sv_left.png!
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 1.15, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x1e2530, wireframe: true })
    );
    guard.position.set(0, 0.82, -2.2);

    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), shrubMat);
    shrub.position.set(0, 1.15, -2.2);

    const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), concreteMat);
    bollard.position.set(0, 0.56, 3.6);

    // Decorative Victorian double-globe Colombo Fort streetlamp (from sv_left.png!)
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 10), darkMetalMat);
    lampPole.position.set(0, 2.35, 1.1);
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.07), darkMetalMat);
    crossBar.position.set(0, 4.32, 1.1);
    [-0.42, 0.42].forEach((gx) => {
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), globeLightMat);
      globe.position.set(gx, 4.54, 1.1);
      island.add(globe);
    });

    island.add(slab, guard, shrub, bollard, lampPole, crossBar);
    placeOnRoad(island, mt, 9.8, 0.02);
  });

  // Orange-and-white striped traffic cones at Fort Railway Station & Makumbura curb
  [0.872, 0.880, 0.886].forEach((ct) => {
    const cone = createTrafficCone(orangeConeMat, whitePaintMat, darkMetalMat);
    placeOnRoad(cone, ct, -7.25, 0.03);
  });

  // Yellow & Black Sri Lankan painted steel pedestrian guardrails at busy stops
  [0.14, 0.49, 0.88].forEach((gt) => {
    const rail = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 7.6), yellowPaintMat);
    top.position.y = 1.05;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 7.6), darkMetalMat);
    mid.position.y = 0.62;
    for (let pz = -3.6; pz <= 3.6; pz += 1.8) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.08, 0.07), darkMetalMat);
      p.position.set(0, 0.54, pz);
      rail.add(p);
    }
    rail.add(top, mid);
    placeOnRoad(rail, gt, 8.2, 0.02);
  });

  /* ------------------------------------------------------------------------
     6. Makumbura Photo Realism: Parked Motorcycles/Scooters & Curb Traffic Cones
     ------------------------------------------------------------------------ */
  const scooterColors = [0xdc2626, 0x1e293b, 0x0284c7, 0xf8fafc, 0x334155, 0x0f766e];
  scooterColors.forEach((col, i) => {
    const sc = createParkedScooter(col);
    sc.position.set(14.5 + i * 1.15, 0.04, -24.2);
    sc.rotation.y = 0.25 + (i % 3) * 0.08;
    worldGroup.add(sc);
  });

  // Parked Colombo Fort Railway Station forecourt cars cleanly on the station side (inland -X)
  const parkedFortVehicles = [
    { t: 0.873, offset: -10.5, car: createCompactCar(0xdc2626, textures.contactShadow) }, // Red hatchback along Fort curb
    { t: 0.884, offset: -10.5, car: createCompactCar(0xf8fafc, textures.contactShadow) }, // White Suzuki WagonR
    { t: 0.867, offset: -10.5, car: createCompactCar(0x1d4ed8, textures.contactShadow) }, // Blue compact tall-wagon
  ];
  parkedFortVehicles.forEach(({ t, offset, car }) => {
    placeOnRoad(car, t, offset, 0.03);
  });

  /* ------------------------------------------------------------------------
     7. Animated Walking Pedestrians on Sidewalks (Makumbura & Colombo Fort)
     ------------------------------------------------------------------------ */
  const pedestrians = [];
  const pedPalette = [
    [0xf8fafc, 0x1e293b],
    [0x0284c7, 0x0f172a],
    [0xe11d48, 0x334155],
    [0xf59e0b, 0x1e293b],
    [0x10b981, 0x1e293b],
    [0x8b5cf6, 0x0f172a],
  ];
  [
    { baseT: 0.015, span: 0.018, side: -1, dir: 1 },
    { baseT: 0.142, span: 0.016, side: -1, dir: -1 },
    { baseT: 0.49, span: 0.016, side: 1, dir: 1 },
    { baseT: 0.868, span: 0.022, side: -1, dir: 1 },
    { baseT: 0.882, span: 0.022, side: -1, dir: -1 },
    { baseT: 0.876, span: 0.018, side: 1, dir: 1 },
  ].forEach((cfg, idx) => {
    const [shirt, pants] = pedPalette[idx % pedPalette.length];
    const p = createWalkingPedestrian(shirt, pants);
    worldGroup.add(p.group);
    pedestrians.push({
      ...p,
      ...cfg,
      phase: idx * 1.3,
      speed: 0.35 + (idx % 3) * 0.08,
    });
  });

  /* ------------------------------------------------------------------------
     8. Diverse Animated Colombo Street Traffic (Cars, HiAce Vans, SLTB Bus)
     ------------------------------------------------------------------------ */
  const traffic = [];
  const vehicleSpecs = [
    { mesh: createCompactCar(0xf8fafc, textures.contactShadow), t: 0.12, lane: 3.7, speed: -0.016 },
    { mesh: createCompactCar(0x1d4ed8, textures.contactShadow), t: 0.38, lane: 3.7, speed: -0.018 },
    { mesh: createCompactCar(0xdc2626, textures.contactShadow), t: 0.64, lane: 3.7, speed: -0.015 },
    { mesh: createCommuterVan(textures.contactShadow), t: 0.25, lane: 3.8, speed: -0.014 },
    { mesh: createCommuterVan(textures.contactShadow), t: 0.78, lane: 3.8, speed: -0.015 },
    { mesh: createSltbRegionalBus(textures.contactShadow), t: 0.51, lane: 3.9, speed: -0.012 },
    // Same-direction faster right-side traffic overtaking smoothly
    { mesh: createCompactCar(0xe2e8f0, textures.contactShadow), t: 0.20, lane: -0.6, speed: 0.014 },
    { mesh: createCommuterVan(textures.contactShadow), t: 0.68, lane: -0.6, speed: 0.013 },
  ];
  vehicleSpecs.forEach((v) => {
    worldGroup.add(v.mesh);
    traffic.push(v);
  });

  let elapsed = 0;

  const setTimeOfDay = (mode) => {
    globeLightMat.emissiveIntensity = mode === 'night' ? 2.6 : mode === 'golden' ? 1.85 : 0.25;
  };

  const update = (dt) => {
    elapsed += dt;

    // Cycle 3-aspect Sri Lankan traffic signals (Green 7s -> Amber 2s -> Red 6s)
    trafficSignals.forEach(({ redMat, amberMat, greenMat, phaseOffset }) => {
      const cycle = (elapsed + phaseOffset) % 15;
      const isGreen = cycle < 7.0;
      const isAmber = cycle >= 7.0 && cycle < 9.0;
      const isRed = cycle >= 9.0;
      greenMat.emissiveIntensity = isGreen ? 2.4 : 0.08;
      amberMat.emissiveIntensity = isAmber ? 2.4 : 0.08;
      redMat.emissiveIntensity = isRed ? 2.4 : 0.08;
    });

    // Animate walking pedestrians smoothly along sidewalks
    pedestrians.forEach((p) => {
      p.phase += dt * p.speed;
      const pingPong = Math.sin(p.phase);
      const t = ((p.baseT + pingPong * p.span) % 1 + 1) % 1;
      const movingForward = Math.cos(p.phase) >= 0;

      const pt = roadCurve.getPointAt(t);
      const tangent = roadCurve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const offset = p.side === -1 ? -9.6 : 9.4;
      const pos = pt.clone().addScaledVector(right, offset);

      p.group.position.set(pos.x, 0.16, pos.z);
      const faceDir = movingForward ? tangent.clone() : tangent.clone().negate();
      p.group.rotation.y = Math.atan2(faceDir.x, faceDir.z);

      const stride = Math.sin(elapsed * 5.2 + p.phase) * 0.36;
      p.leftLeg.rotation.x = stride;
      p.rightLeg.rotation.x = -stride;
      if (p.leftArm && p.rightArm) {
        p.leftArm.rotation.x = -stride * 0.72;
        p.rightArm.rotation.x = stride * 0.72;
      }
    });

    // Update animated multi-vehicle Colombo road traffic
    traffic.forEach((v) => {
      v.t = (((v.t + v.speed * dt) % 1) + 1) % 1;
      const pt = roadCurve.getPointAt(v.t);
      const tangent = roadCurve.getTangentAt(v.t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const pos = pt.clone().addScaledVector(right, v.lane);
      v.mesh.position.set(pos.x, 0.03, pos.z);

      const forward = v.speed > 0;
      const basis = forward
        ? new THREE.Matrix4().makeBasis(right, up, tangent.clone().negate())
        : new THREE.Matrix4().makeBasis(right.clone().negate(), up, tangent);
      v.mesh.quaternion.setFromRotationMatrix(basis);
    });
  };

  return {
    setTimeOfDay,
    update,
  };
}
