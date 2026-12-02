import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ROUTE_STOPS } from '../gps/routeData.js';
import {
  createAsphaltBaySet,
  createCorrugatedBumpTexture,
  createDepartureBoardTexture,
  createGroundTerrainSet,
  createPaverSet,
  createRoadAsphaltSet,
  createStationSignTexture,
} from '../textures/proceduralTextures.js';
import { createVolumetricSky } from '../shaders/volumetricSky.js';
import { createRealisticVegetation } from './createRealisticVegetation.js';
import { createRealisticBuildings } from './createRealisticBuildings.js';
import { createColomboLandmarks } from './createColomboLandmarks.js';
import { createRoadwayDetails } from './createRoadwayDetails.js';
import { createNaturalEffects } from './createNaturalEffects.js';
import { createIndianOceanCoast } from './createIndianOceanCoast.js';
import { createLankaMetroBus } from '../bus/createLankaMetroBus.js';

export const LANE_OFFSET = -3.8; // Left-hand-drive lane offset from road centerline

function buildRoadRibbonGeometry(curve, segments = 480, roadWidth = 15.2) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const leftEdge = pt.clone().addScaledVector(right, -roadWidth * 0.5);
    const rightEdge = pt.clone().addScaledVector(right, roadWidth * 0.5);

    positions.push(leftEdge.x, leftEdge.y + 0.03, leftEdge.z);
    positions.push(rightEdge.x, rightEdge.y + 0.03, rightEdge.z);

    uvs.push(0, t);
    uvs.push(1, t);

    if (i < segments) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = i * 2 + 2;
      const d = i * 2 + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Extrudes crisp 3D concrete roadside curb stones along one side of the road spline.
 */
function buildCurbRibbonGeometry(curve, offsetFromCenter, segments = 320, width = 0.34, height = 0.16) {
  const positions = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const inner = pt.clone().addScaledVector(right, offsetFromCenter - width * 0.5);
    const outer = pt.clone().addScaledVector(right, offsetFromCenter + width * 0.5);

    positions.push(inner.x, 0.02, inner.z);
    positions.push(inner.x, height, inner.z);
    positions.push(outer.x, height, outer.z);
    positions.push(outer.x, 0.02, outer.z);

    if (i < segments) {
      const b = i * 4;
      const n = (i + 1) * 4;
      // Inner face, top face, outer face
      indices.push(b, b + 1, n, b + 1, n + 1, n);
      indices.push(b + 1, b + 2, n + 1, b + 2, n + 2, n + 1);
      indices.push(b + 2, b + 3, n + 2, b + 3, n + 3, n + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 360-degree distant misty Sri Lankan hill & tropical ridge ring eliminating bare horizon.
 */
function buildMountainRidgeMesh() {
  const segs = 128;
  const radius = 640;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    const ridgeH =
      34 +
      Math.sin(a * 3.0) * 22 +
      Math.cos(a * 7.0 + 1.2) * 14 +
      Math.sin(a * 13.0 - 0.8) * 7 +
      Math.cos(a * 23.0) * 3.5;

    positions.push(x, -8, z);
    positions.push(x, Math.max(14, ridgeH), z);

    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x2b2842,
    roughness: 0.98,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  return { mesh: new THREE.Mesh(geo, mat), mat };
}

function createTukTuk(colorHex, contactShadowTex) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x171b22, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 3.0),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  g.add(shadow);

  const lower = new THREE.Mesh(new RoundedBoxGeometry(1.34, 0.72, 2.38, 2, 0.14), bodyMat);
  lower.position.y = 0.54;
  lower.castShadow = true;

  const canopy = new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.72, 1.88, 2, 0.12), darkMat);
  canopy.position.set(0, 1.22, 0.16);
  canopy.castShadow = true;

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.50, 0.05), glassMat);
  windshield.position.set(0, 1.18, -0.78);
  windshield.rotation.x = -0.22;

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14), steelMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0.65, -1.18);

  const headlight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.10, 0.08, 14),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfff3c4, emissiveIntensity: 1.8 })
  );
  headlight.rotation.x = Math.PI / 2;
  headlight.position.set(0, 0.65, -1.19);

  [
    [0, -0.82],
    [-0.58, 0.76],
    [0.58, 0.76],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.22, wz);
    g.add(w);
  });

  g.add(lower, canopy, windshield, bezel, headlight);
  return g;
}

function createCommuterFigure(shirtHex, pantsHex) {
  const fig = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3e, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.86 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1b1f29, roughness: 0.65 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x262e3d, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.88 });

  // Natural twin trousers legs & leather/sneaker shoes
  [-0.085, 0.085].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.78, 10), pantsMat);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.07, 0.21, 2, 0.02), shoeMat);
    shoe.position.set(lx, 0.04, 0.04);
    fig.add(leg, shoe);
  });

  // Sculpted upper torso + articulated shoulders & hanging arms
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.56, 0.20, 3, 0.07), shirtMat);
  torso.position.y = 1.10;
  torso.castShadow = true;

  [-1, 1].forEach((side) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.24, 8), shirtMat);
    sleeve.position.set(side * 0.22, 1.22, 0);
    sleeve.rotation.z = side * 0.08;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.034, 0.34, 8), skinMat);
    forearm.position.set(side * 0.24, 0.96, 0.03);
    forearm.rotation.x = -0.14;
    fig.add(sleeve, forearm);
  });

  // Commuter backpack on back
  const backpack = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.38, 0.14, 2, 0.04), bagMat);
  backpack.position.set(0, 1.12, -0.15);
  backpack.castShadow = true;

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

  fig.add(torso, backpack, neck, head, hair);
  return fig;
}

export function createStationAndWorld(scene, renderer, textures) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  /* ------------------------------------------------------------------------
     1. Closed Colombo Route 138 Spline (Makumbura at t = 0 heading -Z)
     ------------------------------------------------------------------------ */
  const orderedPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -70),
    new THREE.Vector3(-45, 0, -165),
    new THREE.Vector3(-140, 0, -238),
    new THREE.Vector3(-250, 0, -245),
    new THREE.Vector3(-355, 0, -185),
    new THREE.Vector3(-400, 0, -75),
    new THREE.Vector3(-380, 0, 45),
    new THREE.Vector3(-305, 0, 155),
    new THREE.Vector3(-205, 0, 228),
    new THREE.Vector3(-90, 0, 255),
    new THREE.Vector3(35, 0, 240),
    new THREE.Vector3(120, 0, 175),
    new THREE.Vector3(108, 0, 92),
    new THREE.Vector3(18, 0, 56),
  ];
  const roadCurve = new THREE.CatmullRomCurve3(orderedPoints, true, 'catmullrom', 0.4);

  /* ------------------------------------------------------------------------
     2. Sri Lankan Coastal Island Terrain, Endless Indian Ocean, Wet-Sheen Asphalt & Curbs
     ------------------------------------------------------------------------ */
  const terrainSet = createGroundTerrainSet();
  // Island polygon uses world-space 18m tile UVs directly
  terrainSet.map.repeat.set(1, 1);
  terrainSet.normalMap.repeat.set(1, 1);
  terrainSet.roughnessMap.repeat.set(1, 1);

  const groundMat = new THREE.MeshStandardMaterial({
    map: terrainSet.map,
    normalMap: terrainSet.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: terrainSet.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
  });
  const coast = createIndianOceanCoast(scene, worldGroup, roadCurve, groundMat);

  const roadSet = createRoadAsphaltSet();
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadSet.map,
    normalMap: roadSet.normalMap,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: roadSet.roughnessMap,
    roughness: 1.0,
    metalness: 0.05,
  });
  const roadMesh = new THREE.Mesh(buildRoadRibbonGeometry(roadCurve, 480, 15.2), roadMat);
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);

  // 3D Raised Concrete Road Curbs along both sides of boulevard
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ae, roughness: 0.88 });
  const leftCurb = new THREE.Mesh(buildCurbRibbonGeometry(roadCurve, -7.78, 320), curbMat);
  const rightCurb = new THREE.Mesh(buildCurbRibbonGeometry(roadCurve, 7.78, 320), curbMat);
  leftCurb.receiveShadow = true;
  rightCurb.receiveShadow = true;
  worldGroup.add(leftCurb, rightCurb);

  /* ------------------------------------------------------------------------
     3. Makumbura Multimodal Center (MMC): Pratt Trusses & Warm Canopy GI
     ------------------------------------------------------------------------ */
  const stationGroup = new THREE.Group();
  worldGroup.add(stationGroup);

  const baySet = createAsphaltBaySet();
  const bayMat = new THREE.MeshStandardMaterial({
    map: baySet.map,
    normalMap: baySet.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: baySet.roughnessMap,
    roughness: 1.0,
  });
  const paverSet = createPaverSet();
  const paverMat = new THREE.MeshStandardMaterial({
    map: paverSet.map,
    normalMap: paverSet.normalMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: paverSet.roughnessMap,
    roughness: 1.0,
  });
  const corrugatedNorm = createCorrugatedBumpTexture();
  const roofSheetMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    normalMap: corrugatedNorm,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.42,
    metalness: 0.48,
    side: THREE.DoubleSide,
  });
  const galvSteelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.86 });
  const darkBeamMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.46, metalness: 0.68 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x8e98a6, roughness: 0.88 });
  const barrierRedMat = new THREE.MeshStandardMaterial({ color: 0xd41c2c, roughness: 0.45 });
  const barrierWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.45 });
  const tactileYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 });

  // Makumbura asphalt yard
  const bayYard = new THREE.Mesh(new THREE.PlaneGeometry(34, 68), bayMat);
  bayYard.rotation.x = -Math.PI / 2;
  bayYard.position.set(2.5, 0.045, -4);
  bayYard.receiveShadow = true;
  stationGroup.add(bayYard);

  // Raised Left Boarding Concourse & Yellow Tactile Curb
  const platformDeck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 58), paverMat);
  platformDeck.position.set(-10.35, 0.11, -3);
  platformDeck.receiveShadow = true;
  stationGroup.add(platformDeck);

  const tactileStrip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.225, 58), tactileYellowMat);
  tactileStrip.position.set(-5.26, 0.112, -3);
  stationGroup.add(tactileStrip);

  // Angled Corrugated Canopy Roof + Crimson Fascia + Longitudinal Purlins
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.16, 52), roofSheetMat);
  canopyRoof.position.set(-10.6, 5.88, -3);
  canopyRoof.rotation.z = 0.08;
  canopyRoof.castShadow = true;
  canopyRoof.receiveShadow = true;
  stationGroup.add(canopyRoof);

  const canopyFascia = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.46, 52.2, 2, 0.04), barrierRedMat);
  canopyFascia.position.set(-3.42, 6.35, -3);
  canopyFascia.castShadow = true;
  stationGroup.add(canopyFascia);

  [-5.6, -9.8, -14.0].forEach((px) => {
    const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 51.6), darkBeamMat);
    purlin.position.set(px, 5.5 + (px + 10.6) * 0.08, -3);
    stationGroup.add(purlin);
  });

  // Glowing Linear Warm Canopy LED Light Bars (Spilling warm light across Makumbura bays!)
  const canopyLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffc66e,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });
  [-6.8, -11.4].forEach((lx) => {
    for (let lz = -22; lz <= 16; lz += 9.5) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 5.2), canopyLedMat);
      strip.position.set(lx, 5.45 + (lx + 10.6) * 0.08, lz);
      stationGroup.add(strip);
    }
  });

  // Full 3D Steel Pratt Trusses, Diagonal Struts & Concrete Column Plinths
  for (let cz = -24; cz <= 18; cz += 10.5) {
    const colA = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 5.65, 14), galvSteelMat);
    colA.position.set(-10.2, 2.9, cz);
    colA.castShadow = true;

    const plinthA = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.58, 0.72, 2, 0.05), concreteMat);
    plinthA.position.set(-10.2, 0.45, cz);

    const colB = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 5.2, 14), galvSteelMat);
    colB.position.set(-14.4, 2.7, cz);
    colB.castShadow = true;

    const topChord = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.16, 0.20), darkBeamMat);
    topChord.position.set(-10.6, 5.68, cz);
    topChord.rotation.z = 0.08;

    const botChord = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.12, 0.16), darkBeamMat);
    botChord.position.set(-10.6, 5.18, cz);
    botChord.rotation.z = 0.08;

    // Pratt diagonal web struts
    [-14.5, -12.2, -9.8, -7.4, -5.2].forEach((sx, si) => {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), galvSteelMat);
      diag.position.set(sx, 5.44 + (sx + 10.6) * 0.08, cz);
      diag.rotation.z = si % 2 === 0 ? 0.65 : -0.65;
      stationGroup.add(diag);
    });

    const brace = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.11, 0.11), galvSteelMat);
    brace.position.set(-9.0, 4.95, cz);
    brace.rotation.z = 0.48;

    stationGroup.add(colA, plinthA, colB, topChord, botChord, brace);
  }

  // Galvanized Steel Pedestrian Queue Railings
  for (let rz = -22; rz <= 16; rz += 6.5) {
    if (Math.abs(rz - (-4.8)) < 3.0 || Math.abs(rz - 0.3) < 3.0) continue;
    const railGroup = new THREE.Group();
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 10), galvSteelMat);
    topBar.rotation.x = Math.PI / 2;
    topBar.position.set(-5.7, 1.18, rz);
    const midBar = topBar.clone();
    midBar.position.y = 0.72;
    [-1.9, 0, 1.9].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 10), galvSteelMat);
      post.position.set(-5.7, 0.72, rz + pz);
      railGroup.add(post);
    });
    railGroup.add(topBar, midBar);
    stationGroup.add(railGroup);
  }

  // Bay 01 Sign & Departure Board Pylon (clean unobstructed position)
  const sign1Tex = createStationSignTexture('138 COLOMBO FORT', 'MAKUMBURA MULTIMODAL CENTER', 'BAY 01');
  const sign1 = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.86, 3.25, 2, 0.03), [
    new THREE.MeshBasicMaterial({ map: sign1Tex }),
    new THREE.MeshBasicMaterial({ map: sign1Tex }),
    darkBeamMat,
    darkBeamMat,
    darkBeamMat,
    darkBeamMat,
  ]);
  sign1.position.set(-4.6, 4.55, -2.5);
  stationGroup.add(sign1);

  const depTex = createDepartureBoardTexture();
  const depPylon = new THREE.Group();
  depPylon.position.set(-10.8, 0.22, 3.6);
  const depPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.8, 12), darkBeamMat);
  depPole.position.y = 1.4;
  const depBox = new THREE.Mesh(new RoundedBoxGeometry(0.16, 1.15, 2.25, 2, 0.04), [
    new THREE.MeshBasicMaterial({ map: depTex }),
    new THREE.MeshBasicMaterial({ map: depTex }),
    darkBeamMat,
    darkBeamMat,
    darkBeamMat,
    darkBeamMat,
  ]);
  depBox.position.y = 2.65;
  depPylon.add(depPole, depBox);
  stationGroup.add(depPylon);

  // Red & White Traffic Barriers
  for (let i = 0; i < 6; i++) {
    const barrier = new THREE.Mesh(
      new RoundedBoxGeometry(1.5, 0.75, 0.42, 2, 0.04),
      i % 2 === 0 ? barrierRedMat : barrierWhiteMat
    );
    barrier.position.set(13.5 + i * 1.65, 0.38, -22);
    barrier.castShadow = true;
    stationGroup.add(barrier);
  }

  // 5 Parked Angled Sibling Foton Buses (6 total at Makumbura MMC, matching user reference!)
  const siblingBuses = [];
  [
    { x: 10.6, z: 3.5, rotY: 0.42 },
    { x: 12.6, z: -3.2, rotY: 0.42 },
    { x: 14.6, z: -9.9, rotY: 0.42 },
    { x: 16.6, z: -16.6, rotY: 0.42 },
    { x: 18.6, z: -23.3, rotY: 0.42 },
  ].forEach(({ x, z, rotY }) => {
    const sibling = createLankaMetroBus(textures, { isPlayer: false });
    sibling.group.position.set(x, 0.05, z);
    sibling.group.rotation.y = rotY;
    stationGroup.add(sibling.group);
    siblingBuses.push(sibling);
  });

  // Benches & Waiting Commuters
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.72 });
  [-12, 8].forEach((bz) => {
    const bench = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.46, 2.4, 2, 0.04), benchMat);
    bench.position.set(-10.5, 0.45, bz);
    bench.castShadow = true;
    stationGroup.add(bench);
  });

  [
    [-7.1, -4.4, 0xf8fafc, 0x1e293b, 1.4],
    [-7.4, -3.5, 0x0284c7, 0x334155, 1.6],
    [-6.9, 1.1, 0xfbbf24, 0x1e293b, 1.1],
    [-9.5, -11.4, 0xe11d48, 0x0f172a, 0.5],
  ].forEach(([px, pz, shirt, pants, rot]) => {
    const c = createCommuterFigure(shirt, pants);
    c.position.set(px, 0.22, pz);
    c.rotation.y = rot;
    stationGroup.add(c);
  });

  // Warm Multi-Bounce Canopy Lights spilling amber-gold glow onto pavers & buses (Opus 5.6 canopy GI!)
  const stationLights = [];
  [
    [-7.5, 5.1, -12],
    [-7.5, 5.1, -2],
    [-7.5, 5.1, 8],
    [1.5, 5.2, -5],
  ].forEach(([lx, ly, lz]) => {
    const sl = new THREE.PointLight(0xffcb7a, 6.5, 32, 1.35);
    sl.position.set(lx, ly, lz);
    stationGroup.add(sl);
    stationLights.push(sl);
  });

  /* ------------------------------------------------------------------------
     4. Intermediate GPS Stops, Streetlamps & Overhead Catenary Power Lines
     ------------------------------------------------------------------------ */
  const up = new THREE.Vector3(0, 1, 0);
  ROUTE_STOPS.slice(1).forEach((stop) => {
    const pt = roadCurve.getPointAt(stop.t);
    const tangent = roadCurve.getTangentAt(stop.t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const back = tangent.clone().negate();

    const stopGroup = new THREE.Group();
    const pos = pt.clone().addScaledVector(right, -9.2);
    stopGroup.position.set(pos.x, 0.02, pos.z);
    stopGroup.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back));

    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 13.5), paverMat);
    pad.position.set(0, 0.09, 0);
    pad.receiveShadow = true;

    const shelterRoof = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.12, 6.2, 2, 0.03), roofSheetMat);
    shelterRoof.position.set(-0.2, 2.95, 0);
    shelterRoof.castShadow = true;

    const shelterBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 2.65, 5.8),
      new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.35 })
    );
    shelterBack.position.set(-1.15, 1.48, 0);

    const signTex = createStationSignTexture(stop.name.toUpperCase(), 'ROUTE 138 CORRIDOR', 'STOP');
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.65, 2.4),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signBoard.position.set(0.75, 2.95, -4.4);

    const commuter = createCommuterFigure(0x38bdf8, 0x1e293b);
    commuter.position.set(0.1, 0.18, 1.0);
    commuter.rotation.y = Math.PI * 0.5;

    stopGroup.add(pad, shelterRoof, shelterBack, signBoard, commuter);
    worldGroup.add(stopGroup);
  });

  // Boulevard Streetlamps + Overhead Sagging Sri Lankan Power Lines (Inland City Side = -1)
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffc864,
    emissiveIntensity: 1.8,
  });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1c222d, transparent: true, opacity: 0.72 });
  const poleTopPoints = [];

  for (let i = 2; i < 40; i++) {
    const t = i / 40;
    const pt = roadCurve.getPointAt(t);
    const tangent = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const side = -1;
    const pos = pt.clone().addScaledVector(right, side * 8.6);

    const lamp = new THREE.Group();
    lamp.position.set(pos.x, 0, pos.z);
    lamp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, tangent.clone().negate()));

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 7.6, 8), galvSteelMat);
    pole.position.y = 3.8;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), galvSteelMat);
    arm.position.set(side * -0.65, 7.55, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.22), lampBulbMat);
    head.position.set(side * -1.25, 7.48, 0);

    lamp.add(pole, arm, head);
    worldGroup.add(lamp);

    poleTopPoints.push(new THREE.Vector3(pos.x, 7.1, pos.z));
  }

  // Connect consecutive utility poles with sagging catenary power cables
  for (let p = 0; p < poleTopPoints.length - 1; p++) {
    const a = poleTopPoints[p];
    const b = poleTopPoints[p + 1];
    if (a.distanceTo(b) > 120) continue;
    [0, -0.45].forEach((yOff) => {
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 1.05;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x, a.y + yOff, a.z),
        new THREE.Vector3(mid.x, mid.y + yOff, mid.z),
        new THREE.Vector3(b.x, b.y + yOff, b.z)
      );
      const wireGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(10));
      worldGroup.add(new THREE.Line(wireGeo, wireMat));
    });
  }

  /* ------------------------------------------------------------------------
     5. Realistic Vegetation, 3D Buildings, Colombo Landmarks, Street View Roadway & Natural FX
     ------------------------------------------------------------------------ */
  const vegetation = createRealisticVegetation(worldGroup, roadCurve, textures);
  const buildings = createRealisticBuildings(worldGroup, roadCurve);
  const landmarks = createColomboLandmarks(worldGroup, roadCurve);
  const roadway = createRoadwayDetails(worldGroup, roadCurve, textures);
  const naturalFx = createNaturalEffects(scene);

  /* ------------------------------------------------------------------------
     6. Ambient Oncoming Sri Lankan Tuk-Tuks
     ------------------------------------------------------------------------ */
  const tukTuks = [];
  const tukColors = [0xdc2626, 0x059669, 0x0284c7, 0xdc2626, 0x16a34a, 0xeab308];
  for (let i = 0; i < 6; i++) {
    const tuk = createTukTuk(tukColors[i], textures.contactShadow);
    worldGroup.add(tuk);
    tukTuks.push({ mesh: tuk, t: (i / 6 + 0.08) % 1, speed: 0.011 + (i % 3) * 0.002 });
  }

  /* ------------------------------------------------------------------------
     7. Custom GLSL Volumetric Sunset/Tropical Sky & Dramatic Lighting Rig
     ------------------------------------------------------------------------ */
  const sky = createVolumetricSky(scene, renderer);

  const hemiLight = new THREE.HemisphereLight(0xfdb88b, 0x2c243b, 0.92);
  scene.add(hemiLight);

  // Subtle ambient ocean/sky bounce rim light lifting shadowed vehicle & facade undersides realistically
  const bounceLight = new THREE.DirectionalLight(0x7dd3fc, 0.42);
  bounceLight.position.set(-45, 22, -55);
  scene.add(bounceLight);

  const sunLight = new THREE.DirectionalLight(0xffba75, 2.65);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(4096, 4096);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 240;
  sunLight.shadow.camera.left = -52;
  sunLight.shadow.camera.right = 52;
  sunLight.shadow.camera.top = 52;
  sunLight.shadow.camera.bottom = -52;
  sunLight.shadow.bias = -0.00025;
  sunLight.shadow.normalBias = 0.024;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const fog = new THREE.FogExp2(0x7c5064, 0.00145);
  scene.fog = fog;

  let currentMode = 'golden';
  let currentWeather = 'clear';

  const applyWeatherMaterialTuning = () => {
    const isRain = currentWeather === 'rain';
    // Wet glossy asphalt, concrete bay & paver reflections during Tropical Rain
    roadMat.roughness = isRain ? 0.36 : 1.0;
    roadMat.metalness = isRain ? 0.24 : 0.06;
    bayMat.roughness = isRain ? 0.42 : 1.0;
    paverMat.roughness = isRain ? 0.56 : 1.0;

    if (currentMode === 'night') {
      fog.density = isRain ? 0.0029 : 0.0021;
    } else if (currentMode === 'sun') {
      fog.density = isRain ? 0.0022 : 0.00105;
      sunLight.intensity = isRain ? 1.35 : 2.35;
    } else {
      fog.density = isRain ? 0.0024 : 0.00135;
      sunLight.intensity = isRain ? 1.65 : 2.75;
    }
    coast.setEnvironment(currentMode, sky.getSunDirection(), currentWeather);
  };

  const setWeather = (weather) => {
    currentWeather = weather === 'rain' ? 'rain' : 'clear';
    naturalFx.setWeather(currentWeather);
    applyWeatherMaterialTuning();
  };

  const setTimeOfDay = (mode) => {
    currentMode = mode;
    sky.setMode(mode);
    buildings.setTimeOfDay(mode);
    landmarks.setTimeOfDay(mode);
    roadway.setTimeOfDay(mode);
    naturalFx.setTimeOfDay(mode);
    siblingBuses.forEach((sb) => sb.setTimeOfDay(mode));

    vegetation.setLighting(mode, sky.getSunDirection());

    if (mode === 'night') {
      hemiLight.color.setHex(0x4b638a);
      hemiLight.groundColor.setHex(0x09111f);
      hemiLight.intensity = 0.72;
      bounceLight.color.setHex(0x38bdf8);
      bounceLight.intensity = 0.22;
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.52;
      fog.color.setHex(0x091326);
      canopyLedMat.emissiveIntensity = 2.4;
      stationLights.forEach((l) => (l.intensity = 8.5));
      lampBulbMat.emissiveIntensity = 2.8;
    } else if (mode === 'sun') {
      hemiLight.color.setHex(0xd6ecff);
      hemiLight.groundColor.setHex(0x475c3e);
      hemiLight.intensity = 0.92;
      bounceLight.color.setHex(0x7dd3fc);
      bounceLight.intensity = 0.48;
      sunLight.color.setHex(0xfff9ea);
      sunLight.intensity = 2.35;
      fog.color.setHex(0xbad6f5);
      canopyLedMat.emissiveIntensity = 0.25;
      stationLights.forEach((l) => (l.intensity = 0.8));
      lampBulbMat.emissiveIntensity = 0.15;
    } else {
      // Dramatic Golden Hour Sunset (Default)
      hemiLight.color.setHex(0xffb48a);
      hemiLight.groundColor.setHex(0x2d2440);
      hemiLight.intensity = 0.88;
      bounceLight.color.setHex(0xc084fc);
      bounceLight.intensity = 0.44;
      sunLight.color.setHex(0xffa95c);
      sunLight.intensity = 2.75;
      fog.color.setHex(0x8c566e);
      canopyLedMat.emissiveIntensity = 1.85;
      stationLights.forEach((l) => (l.intensity = 7.2));
      lampBulbMat.emissiveIntensity = 1.9;
    }

    applyWeatherMaterialTuning();
  };

  setTimeOfDay('golden');

  const update = (dt, busWorldPos, busWorldQuat, speedMs = 0) => {
    sky.update(dt, busWorldPos);
    coast.update(dt);
    vegetation.update(dt, currentWeather === 'rain' ? 2.35 : 1.0);
    landmarks.update(dt);
    roadway.update(dt);
    naturalFx.update(dt, busWorldPos, busWorldQuat, speedMs);

    if (busWorldPos) {
      const sDir = sky.getSunDirection();
      sunLight.position.set(
        busWorldPos.x + sDir.x * 95,
        Math.max(18, sDir.y * 115),
        busWorldPos.z + sDir.z * 95
      );
      sunLight.target.position.copy(busWorldPos);
      sunLight.target.updateMatrixWorld();
    }

    tukTuks.forEach((tk) => {
      tk.t = (((tk.t - tk.speed * dt) % 1) + 1) % 1;
      const pt = roadCurve.getPointAt(tk.t);
      const tangent = roadCurve.getTangentAt(tk.t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const pos = pt.clone().addScaledVector(right, 3.6);
      tk.mesh.position.set(pos.x, 0.03, pos.z);
      const basis = new THREE.Matrix4().makeBasis(right.clone().negate(), up, tangent);
      tk.mesh.quaternion.setFromRotationMatrix(basis);
    });
  };

  return {
    roadCurve,
    setTimeOfDay,
    setWeather,
    update,
  };
}
