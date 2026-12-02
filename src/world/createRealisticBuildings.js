import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createBuildingWindowTexture,
  createClayTileSet,
  createShopSignTexture,
  createStuccoSet,
} from '../textures/proceduralTextures.js';

const SHOP_SPECS = [
  ['CEYLON BAKERS', 'FRESH PASTRIES  •  SHORT EATS', '#B91C1C'],
  ['LANKA PHARMACY', '24HR DISPENSARY  •  COLOMBO', '#0F766E'],
  ['METRO OPTICS', 'PRECISION EYEWEAR  •  STUDIO', '#1D4ED8'],
  ['ROYAL TEA HOUSE', 'PURE CEYLON HIGH GROWN', '#92400E'],
  ['COLOMBO HARDWARE', 'BUILDING & SOLAR SUPPLIES', '#374151'],
];

function createShopfrontArcade(stuccoMat, glassMat, darkMetalMat, shopSpec, litMaterials, awningColorHex) {
  const g = new THREE.Group();
  const w = 13.0;
  const d = 10.2;
  const groundH = 3.6;
  const upperH = 6.2;

  // Recessed ground floor core behind pedestrian arcade columns
  const groundCore = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, groundH, d - 2.2), stuccoMat);
  groundCore.position.set(0, groundH * 0.5, -0.9);
  groundCore.castShadow = true;
  groundCore.receiveShadow = true;
  g.add(groundCore);

  // Arcade columns along street facade (+Z faces road!)
  for (let i = 0; i < 4; i++) {
    const px = -w * 0.45 + (i / 3) * (w * 0.9);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, groundH, 0.45), stuccoMat);
    col.position.set(px, groundH * 0.5, d * 0.5 - 0.35);
    col.castShadow = true;
    g.add(col);
  }

  // Corrugated steel roll-up shop shutters & glowing shop interior display window
  const shopWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffd08a,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  litMaterials.push(shopWindowMat);

  [-3.8, 0, 3.8].forEach((sx, idx) => {
    const bay = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.55, 0.14),
      idx === 1 ? shopWindowMat : darkMetalMat
    );
    bay.position.set(sx, 1.35, d * 0.5 - 1.98);
    g.add(bay);
  });

  // Projecting sloped corrugated shop awning
  const awningMat = new THREE.MeshStandardMaterial({ color: awningColorHex, roughness: 0.52 });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.14, 2.1), awningMat);
  awning.position.set(0, 3.35, d * 0.5 + 0.65);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);

  // Backlit 3D Commercial Fascia Signboard
  const signTex = createShopSignTexture(shopSpec[0], shopSpec[1], shopSpec[2]);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });
  litMaterials.push(signMat);

  const signBox = new THREE.Mesh(new RoundedBoxGeometry(6.8, 1.25, 0.24, 2, 0.04), [
    darkMetalMat,
    darkMetalMat,
    darkMetalMat,
    darkMetalMat,
    signMat,
    darkMetalMat,
  ]);
  signBox.position.set(0, 4.15, d * 0.5 + 0.16);
  signBox.castShadow = true;
  g.add(signBox);

  // Upper 2 stories main stucco volume
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), stuccoMat);
  upperBody.position.set(0, groundH + upperH * 0.5, 0);
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;
  g.add(upperBody);

  // Recessed upper windows with protruding concrete sun-hoods & iron balcony
  [5.4, 8.2].forEach((wy) => {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.18, 0.65), stuccoMat);
    hood.position.set(0, wy + 0.85, d * 0.5 + 0.24);
    hood.castShadow = true;
    g.add(hood);

    for (let cx = -4.5; cx <= 4.5; cx += 3.0) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.45, 0.16), darkMetalMat);
      frame.position.set(cx, wy, d * 0.5 + 0.03);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.3), glassMat);
      pane.position.set(cx, wy, d * 0.5 + 0.12);
      g.add(frame, pane);
    }
  });

  // Wall-mounted AC outdoor unit box
  const acUnit = new THREE.Mesh(
    new RoundedBoxGeometry(0.92, 0.62, 0.42, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.55 })
  );
  acUnit.position.set(5.4, 5.2, d * 0.5 + 0.22);
  g.add(acUnit);

  // Roof parapet & iconic black Sri Lankan rooftop Sintex water tank
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.72, d + 0.35), stuccoMat);
  parapet.position.y = groundH + upperH + 0.36;
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.78, 1.45, 14),
    new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.45 })
  );
  tank.position.set(-3.4, groundH + upperH + 1.15, -1.8);
  tank.castShadow = true;
  g.add(parapet, tank);

  return g;
}

function createGlassMidRise(stuccoMat, glassMat, darkMetalMat, litMaterials, floors = 5) {
  const g = new THREE.Group();
  const w = 14.5;
  const d = 12.0;
  const floorH = 3.25;
  const totalH = floors * floorH;

  // Recessed sky-reflecting glass curtain wall core
  const glassCore = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, totalH - 0.6, d - 0.5), glassMat);
  glassCore.position.y = totalH * 0.5;
  glassCore.castShadow = true;
  g.add(glassCore);

  // Warm illuminated office window bands inside glass core
  const warmOfficeMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xffb366,
    emissiveIntensity: 0.32,
    roughness: 0.4,
  });
  litMaterials.push(warmOfficeMat);

  for (let fl = 0; fl < floors; fl++) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.46, d + 0.45), stuccoMat);
    slab.position.y = fl * floorH + 0.23;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    if (fl % 2 === 1 || fl === 0) {
      const litStrip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.75, 1.2, d - 0.75), warmOfficeMat);
      litStrip.position.y = fl * floorH + 1.65;
      g.add(litStrip);
    }
  }

  // Projecting vertical architectural concrete brise-soleil fins
  for (let fx = -w * 0.45; fx <= w * 0.45; fx += 2.6) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, totalH, 0.72), stuccoMat);
    fin.position.set(fx, totalH * 0.5, d * 0.5 + 0.22);
    fin.castShadow = true;
    g.add(fin);
  }

  // Rooftop crown slab & mechanical penthouse
  const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.68, d + 0.6), stuccoMat);
  crown.position.y = totalH + 0.34;
  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.4, 5.4), darkMetalMat);
  penthouse.position.set(0, totalH + 1.5, -1.2);
  g.add(crown, penthouse);

  return g;
}

function createClayTileVilla(stuccoMat, tileMat, timberMat, glassMat) {
  const g = new THREE.Group();
  const w = 11.4;
  const d = 9.4;
  const wallH = 5.4;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), stuccoMat);
  walls.position.y = wallH * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Steep hipped Sri Lankan terracotta clay-tile roof with overhanging eaves
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.9, 3.6, 4), tileMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = wallH + 1.75;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Front shaded veranda porch + twin columns
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.22, 2.5), tileMat);
  porchRoof.position.set(0, 3.15, d * 0.5 + 1.1);
  porchRoof.rotation.x = 0.22;
  porchRoof.castShadow = true;
  g.add(porchRoof);

  [-3.8, 0, 3.8].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.95, 10), stuccoMat);
    col.position.set(cx, 1.48, d * 0.5 + 1.9);
    col.castShadow = true;
    g.add(col);
  });

  // Louvered timber shutter windows
  [-3.4, 3.4].forEach((wx) => {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 0.16), timberMat);
    shutter.position.set(wx, 2.2, d * 0.5 + 0.04);
    const upperGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.15), glassMat);
    upperGlass.position.set(wx, 4.15, d * 0.5 + 0.06);
    g.add(shutter, upperGlass);
  });

  // Compound perimeter wall + natural clipped tropical garden hedges with subtle blossoms
  const compWall = new THREE.Mesh(new THREE.BoxGeometry(w + 2.8, 1.45, 0.34), stuccoMat);
  compWall.position.set(0, 0.72, d * 0.5 + 3.4);
  compWall.castShadow = true;
  g.add(compWall);

  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2c4a26, roughness: 0.88 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0x9d2b57, roughness: 0.78 });
  [-4.4, 4.2].forEach((bx, sideIdx) => {
    const hedgeBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 0.78), hedgeMat);
    hedgeBase.position.set(bx, 1.38, d * 0.5 + 3.05);
    hedgeBase.castShadow = true;
    g.add(hedgeBase);

    for (let j = 0; j < 4; j++) {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + (j % 2) * 0.14, 1), hedgeMat);
      tuft.scale.set(1.25, 0.72, 0.95);
      tuft.position.set(bx - 0.75 + j * 0.52, 1.72 + (j % 2) * 0.12, d * 0.5 + 3.12);
      g.add(tuft);
    }

    // Small muted crimson bougainvillea floral sprigs nestled in the foliage
    for (let b = 0; b < 3; b++) {
      const sprig = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (b % 2) * 0.06, 0), blossomMat);
      sprig.position.set(
        bx - 0.55 + b * 0.55 + sideIdx * 0.08,
        1.88 + (b % 2) * 0.08,
        d * 0.5 + 3.36
      );
      g.add(sprig);
    }
  });

  return g;
}

export function createRealisticBuildings(worldGroup, roadCurve) {
  const up = new THREE.Vector3(0, 1, 0);
  const litMaterials = [];

  const stuccoSet = createStuccoSet();
  const stuccoMats = [0xf2ece3, 0xe6ebf2, 0xf6ebd6, 0xede2da].map(
    (tint) =>
      new THREE.MeshStandardMaterial({
        color: tint,
        map: stuccoSet.map,
        normalMap: stuccoSet.normalMap,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.88,
      })
  );

  const tileSet = createClayTileSet();
  const tileMat = new THREE.MeshStandardMaterial({
    map: tileSet.map,
    normalMap: tileSet.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.76,
  });

  const windowTex = createBuildingWindowTexture();
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: windowTex,
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.75,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x26303e,
    roughness: 0.45,
    metalness: 0.72,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.78,
  });

  const awningColors = [0xb91c1c, 0x0f766e, 0x1d4ed8, 0xb45309, 0x334155];

  // Place 46 authentic 3D Colombo buildings along the INLAND city side (side = -1),
  // in two staggered urban tiers so the opposite side (side = +1) stays pure open Indian Ocean!
  for (let i = 0; i < 46; i++) {
    const t = 0.065 + (i / 46) * 0.86;
    const pt = roadCurve.getPointAt(t);
    const tangent = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const side = -1;

    // Keep Colombo Fort Railway Station forecourt unobstructed
    if (Math.abs(t - 0.878) < 0.048) continue;

    const isBackRow = i % 3 === 1;
    const setback = isBackRow ? 42.0 + (i % 4) * 5.0 : 21.5 + (i % 3) * 3.2;
    const pos = pt.clone().addScaledVector(right, side * setback);

    const stuccoMat = stuccoMats[i % stuccoMats.length];
    let bldg;
    const kind = i % 5;
    if (kind === 0 || kind === 2) {
      bldg = createShopfrontArcade(
        stuccoMat,
        glassMat,
        darkMetalMat,
        SHOP_SPECS[i % SHOP_SPECS.length],
        litMaterials,
        awningColors[i % awningColors.length]
      );
    } else if (kind === 1) {
      bldg = createGlassMidRise(stuccoMat, glassMat, darkMetalMat, litMaterials, 4 + (i % 3));
    } else {
      bldg = createClayTileVilla(stuccoMat, tileMat, timberMat, glassMat);
    }

    bldg.position.set(pos.x, 0, pos.z);
    // Face the building's front (+Z) cleanly toward the road centerline
    const toRoad = pt.clone().sub(pos);
    bldg.rotation.y = Math.atan2(toRoad.x, toRoad.z);
    worldGroup.add(bldg);
  }

  // Ornate 4-Tier Golden Sri Lankan Kovil Gopuram behind red-and-white striped perimeter wall (Image 5!)
  const kovilGroup = new THREE.Group();
  kovilGroup.position.set(-48, 0, -48);
  const redWallMat = new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.72 });
  const whiteWallMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.76 });
  for (let wi = 0; wi < 14; wi++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.5, 0.42),
      wi % 2 === 0 ? redWallMat : whiteWallMat
    );
    seg.position.set(-12.3 + wi * 1.9, 1.25, 0);
    seg.castShadow = true;
    kovilGroup.add(seg);
  }

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.36,
    metalness: 0.38,
  });
  const goldDarkMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.44,
    metalness: 0.25,
  });

  const tiers = [
    [7.4, 4.2, 5.4, 2.1],
    [5.8, 3.1, 4.2, 5.6],
    [4.2, 2.5, 3.1, 8.3],
    [2.7, 2.0, 2.1, 10.5],
  ];
  tiers.forEach(([tw, th, td, ty], idx) => {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), idx % 2 === 0 ? goldDarkMat : goldMat);
    tier.position.set(0, ty, -5.5);
    tier.castShadow = true;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.5, 0.32, td + 0.5), goldMat);
    cornice.position.set(0, ty + th * 0.5, -5.5);
    kovilGroup.add(tier, cornice);
  });

  // Barrel crown + 5 bronze kalasam finials
  const crownBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 2.5, 12), goldMat);
  crownBarrel.rotation.z = Math.PI / 2;
  crownBarrel.position.set(0, 12.1, -5.5);
  kovilGroup.add(crownBarrel);

  for (let k = -2; k <= 2; k++) {
    const kalasam = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 8), goldMat);
    kalasam.position.set(k * 0.52, 13.0, -5.5);
    kovilGroup.add(kalasam);
  }
  worldGroup.add(kovilGroup);

  const setTimeOfDay = (mode) => {
    const mult = mode === 'night' ? 1.45 : mode === 'golden' ? 0.85 : 0.12;
    litMaterials.forEach((m) => {
      m.emissiveIntensity = mult;
    });
  };

  setTimeOfDay('golden');

  return { setTimeOfDay };
}
