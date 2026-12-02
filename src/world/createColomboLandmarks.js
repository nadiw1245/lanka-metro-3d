import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createCorrugatedBumpTexture,
  createFortStationFasciaTexture,
  createLotusPetalTexture,
  createPaverSet,
  createShopSignTexture,
  createStuccoSet,
} from '../textures/proceduralTextures.js';

/**
 * Generates a realistic 3D doubly-curved lotus petal mesh (curving outward around
 * the Tower House belly and sweeping smoothly inward to a pointed lotus tip).
 */
function buildSculptedLotusPetalGeometry({
  height = 38,
  maxWidth = 10.6,
  bellyOut = 9.2,
  baseRadius = 6.2,
  tipRadius = 2.6,
  uSegs = 8,
  vSegs = 14,
} = {}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = base, 1 = pointed lotus apex
    const y = v * height;

    // Lotus bud silhouette: expands gracefully to belly at v~0.42, curves inward to apex
    const bulge = Math.sin(Math.pow(v, 0.78) * Math.PI);
    const radialCenter = THREE.MathUtils.lerp(baseRadius, tipRadius, v) + bulge * bellyOut;

    // Width tapers softly at base and smoothly to a lotus point at apex
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * (0.28 + 0.72 * (1 - v * 0.35));
    const halfW = Math.max(0.18, maxWidth * 0.5 * widthProfile);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs; // 0..1 across petal width
      const s = (u - 0.5) * 2; // -1..+1
      const x = s * halfW;

      // Cross-sectional cupping: center spine projects slightly forward, edges tuck cleanly
      const cup = (1 - s * s) * (1.35 * widthProfile + 0.25);
      const z = radialCenter + cup;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const rowStride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * rowStride + iu;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a 3D glowing LED spine/border ribbon following the sculpted lotus petal spine.
 */
function buildPetalSpineCurve({
  height = 38,
  bellyOut = 9.2,
  baseRadius = 6.2,
  tipRadius = 2.6,
  extraOffset = 0.24,
} = {}) {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const v = i / 14;
    const y = v * height;
    const bulge = Math.sin(Math.pow(v, 0.78) * Math.PI);
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * (0.28 + 0.72 * (1 - v * 0.35));
    const radialCenter = THREE.MathUtils.lerp(baseRadius, tipRadius, v) + bulge * bellyOut;
    const cup = 1.35 * widthProfile + 0.25;
    pts.push(new THREE.Vector3(0, y, radialCenter + cup + extraOffset));
  }
  return new THREE.CatmullRomCurve3(pts);
}

/**
 * Builds the architecturally accurate 356 m Colombo Lotus Tower (Nelum Kuluna),
 * scaled proportionally (~212 m tall in world units) with Beira Lake waterfront,
 * lotus-throne podium base, fluted concrete stem, 16 overlapping sculpted lotus petals,
 * observation deck core, programmable LED ribs, and 90 m striped broadcast spire.
 */
function buildColomboLotusTower() {
  const group = new THREE.Group();
  const petalTex = createLotusPetalTexture();

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee7,
    roughness: 0.68,
    metalness: 0.08,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.36,
    metalness: 0.78,
  });
  const glassCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    roughness: 0.08,
    metalness: 0.48,
    clearcoat: 0.92,
    envMapIntensity: 1.5,
  });

  // Reflective Beira Lake waterfront basin surrounding the Lotus Tower podium
  const lakeMat = new THREE.MeshPhysicalMaterial({
    color: 0x164e63,
    roughness: 0.10,
    metalness: 0.22,
    clearcoat: 0.95,
    envMapIntensity: 1.6,
  });
  const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(78, 48), lakeMat);
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.set(-14, 0.04, -8);
  group.add(lakeMesh);

  // Concrete lakeside quay ring around podium
  const quay = new THREE.Mesh(new THREE.CylinderGeometry(36, 38, 1.2, 24), concreteMat);
  quay.position.y = 0.6;
  group.add(quay);

  /* ------------------------------------------------------------------------
     1. Dual Inverted-Trapezoid Lotus Throne Podium Base (0m -> 22m)
     ------------------------------------------------------------------------ */
  const lowerPodium = new THREE.Mesh(new THREE.CylinderGeometry(24, 28, 7.5, 8), concreteMat);
  lowerPodium.position.y = 4.5;
  group.add(lowerPodium);

  const midGlassBand = new THREE.Mesh(new THREE.CylinderGeometry(25.2, 23.2, 5.2, 16), glassCoreMat);
  midGlassBand.position.y = 10.6;
  group.add(midGlassBand);

  const upperThrone = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 25.5, 8.2, 8), concreteMat);
  upperThrone.position.y = 17.2;
  group.add(upperThrone);

  // 8 Sculpted Concrete Lotus-Leaf Buttresses radiating around the podium base
  const baseLeafGeo = buildSculptedLotusPetalGeometry({
    height: 15.5,
    maxWidth: 11.4,
    bellyOut: 5.2,
    baseRadius: 19.5,
    tipRadius: 23.2,
    uSegs: 6,
    vSegs: 8,
  });
  const baseLeafMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaf0,
    emissive: 0x10b981,
    emissiveIntensity: 0.14,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(baseLeafGeo, baseLeafMat);
    leaf.position.y = 1.6;
    leaf.rotation.y = (i / 8) * Math.PI * 2;
    group.add(leaf);
  }

  /* ------------------------------------------------------------------------
     2. Slender Tapered Fluted Concrete Stem / Trunk (22m -> 124m)
     ------------------------------------------------------------------------ */
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 8.2, 104, 24), concreteMat);
  stem.position.y = 73;
  stem.castShadow = true;
  group.add(stem);

  // 8 Vertical aerodynamic concrete ribs + 4 illuminated vertical floodlight strips
  const stemGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xec4899,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const isElevator = i % 2 === 0;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(isElevator ? 1.55 : 0.85, 102, isElevator ? 1.15 : 0.85),
      isElevator ? glassCoreMat : concreteMat
    );
    rib.position.set(Math.sin(angle) * 6.55, 73, Math.cos(angle) * 6.55);
    rib.rotation.y = angle;
    group.add(rib);

    if (!isElevator) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 98, 0.32), stemGlowMat);
      strip.position.set(Math.sin(angle) * 7.05, 73, Math.cos(angle) * 7.05);
      group.add(strip);
    }
  }

  // Structural collar rings along the concrete shaft
  [44, 68, 92, 114].forEach((ry, idx) => {
    const r = 7.7 - idx * 0.7;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.35, 8, 24), darkSteelMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    group.add(ring);
  });

  /* ------------------------------------------------------------------------
     3. Iconic Multi-Tier Lotus Bud Tower House (122m -> 166m)
        - Inner banquet hall (215m real) & 360-deg Observation Deck (244m real)
        - 8 Outer Sculpted Glass Petals + 8 Inner Offset Upper Petals
     ------------------------------------------------------------------------ */
  const budBaseY = 122;

  // Lower flared calyx bowl transitioning stem to lotus bud
  const calyx = new THREE.Mesh(
    new THREE.CylinderGeometry(12.2, 5.2, 11.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.42, metalness: 0.24 })
  );
  calyx.position.y = budBaseY + 3;
  group.add(calyx);

  // Inner glazed observation & revolving restaurant core (visible between petals!)
  const obsCore = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 9.8, 28, 24), glassCoreMat);
  obsCore.position.y = budBaseY + 21;
  group.add(obsCore);

  const warmDeckMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: 0xffd166,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  [134, 141, 148, 154].forEach((dy, idx) => {
    const deckRing = new THREE.Mesh(
      new THREE.CylinderGeometry(11.9 - idx * 0.45, 12.0 - idx * 0.45, 1.35, 24),
      warmDeckMat
    );
    deckRing.position.y = dy;
    group.add(deckRing);
  });

  // Petal glass material with soft pink-to-pale-gold texture & programmable emissive glow
  const outerPetalMat = new THREE.MeshPhysicalMaterial({
    map: petalTex,
    color: 0xffd6e7,
    emissive: 0xec4899,
    emissiveIntensity: 0.48,
    roughness: 0.18,
    metalness: 0.28,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  });

  const innerPetalMat = new THREE.MeshPhysicalMaterial({
    map: petalTex,
    color: 0xffe4ef,
    emissive: 0xf472b6,
    emissiveIntensity: 0.54,
    roughness: 0.16,
    metalness: 0.25,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  });

  const ledRibMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf43f5e,
    emissiveIntensity: 2.1,
    roughness: 0.18,
  });

  const outerPetalGeo = buildSculptedLotusPetalGeometry({
    height: 36,
    maxWidth: 11.2,
    bellyOut: 8.8,
    baseRadius: 5.6,
    tipRadius: 4.8,
  });
  const outerSpineGeo = new THREE.TubeGeometry(
    buildPetalSpineCurve({
      height: 36,
      bellyOut: 8.8,
      baseRadius: 5.6,
      tipRadius: 4.8,
      extraOffset: 0.22,
    }),
    20,
    0.26,
    6,
    false
  );

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const petalWrap = new THREE.Group();
    petalWrap.position.y = budBaseY + 2;
    petalWrap.rotation.y = angle;
    petalWrap.add(new THREE.Mesh(outerPetalGeo, outerPetalMat));
    petalWrap.add(new THREE.Mesh(outerSpineGeo, ledRibMat));
    group.add(petalWrap);
  }

  // Upper inner ring of 8 converging lotus petals framing the summit crown
  const innerPetalGeo = buildSculptedLotusPetalGeometry({
    height: 34,
    maxWidth: 9.2,
    bellyOut: 6.4,
    baseRadius: 6.2,
    tipRadius: 2.0,
  });
  const innerSpineGeo = new THREE.TubeGeometry(
    buildPetalSpineCurve({
      height: 34,
      bellyOut: 6.4,
      baseRadius: 6.2,
      tipRadius: 2.0,
      extraOffset: 0.20,
    }),
    18,
    0.22,
    6,
    false
  );

  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    const petalWrap = new THREE.Group();
    petalWrap.position.y = budBaseY + 12;
    petalWrap.rotation.y = angle;
    petalWrap.add(new THREE.Mesh(innerPetalGeo, innerPetalMat));
    petalWrap.add(new THREE.Mesh(innerSpineGeo, ledRibMat));
    group.add(petalWrap);
  }

  /* ------------------------------------------------------------------------
     4. 90 m Tapered Broadcast Antenna Spire + Aviation Warning Beacon
     ------------------------------------------------------------------------ */
  const spireBaseY = budBaseY + 44;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.4, 5.5, 16), darkSteelMat);
  collar.position.y = spireBaseY;
  group.add(collar);

  // Red-and-white aviation-striped tapering steel mast sections
  const whiteMastMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.5 });
  const redMastMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.4 });

  const mastSections = [
    [1.85, 2.35, 9.5, whiteMastMat],
    [1.45, 1.85, 9.5, redMastMat],
    [1.10, 1.45, 9.5, whiteMastMat],
    [0.78, 1.10, 9.5, redMastMat],
    [0.48, 0.78, 9.5, whiteMastMat],
    [0.14, 0.48, 10.5, redMastMat],
  ];
  let curY = spireBaseY + 2.75;
  mastSections.forEach(([rTop, rBot, h, mat], idx) => {
    const sec = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 14), mat);
    sec.position.y = curY + h * 0.5;
    group.add(sec);

    if (idx < 3) {
      const gallery = new THREE.Mesh(
        new THREE.TorusGeometry(rBot + 0.9, 0.24, 8, 18),
        darkSteelMat
      );
      gallery.rotation.x = Math.PI / 2;
      gallery.position.y = curY + 2.2;
      group.add(gallery);
    }
    curY += h;
  });

  // Blinking red aviation obstruction beacon at top of 356 m spire
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2a2a,
    emissive: 0xff1e1e,
    emissiveIntensity: 3.5,
    roughness: 0.15,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), beaconMat);
  beacon.position.y = curY + 0.7;
  group.add(beacon);

  return {
    group,
    materials: {
      outerPetalMat,
      innerPetalMat,
      ledRibMat,
      stemGlowMat,
      baseLeafMat,
      warmDeckMat,
      beaconMat,
    },
  };
}

/**
 * Builds Colombo Fort Railway Station forecourt directly inspired by the
 * Google Street View panorama at 6.9337961, 79.8501532:
 * - White colonial masonry facade with arched timber doorways
 * - Terracotta-tiled elevated covered veranda
 * - Corrugated Victorian steel canopy with bold FORT RAILWAY STATION fascia
 * - Ornate dark cast-iron fluted columns & curved filigree arch brackets
 * - Angled overhead canopy floodlight arms & blue wall notice boards
 */
function buildFortRailwayStation() {
  const g = new THREE.Group();
  const stuccoSet = createStuccoSet();
  const corrugatedNorm = createCorrugatedBumpTexture();
  const fasciaTex = createFortStationFasciaTexture();
  const noticeTex = createShopSignTexture('SRI LANKA RAILWAYS', 'FORT STATION  ·  PLATFORMS 1 TO 10', '#1D4ED8');

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xeae6dc,
    map: stuccoSet.map,
    normalMap: stuccoSet.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.86,
  });
  const lowerDadoMat = new THREE.MeshStandardMaterial({
    color: 0xb5ae9e,
    roughness: 0.88,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xb57c58,
    roughness: 0.74,
  });
  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    roughness: 0.42,
    metalness: 0.72,
  });
  const woodDoorMat = new THREE.MeshStandardMaterial({
    color: 0x452719,
    roughness: 0.72,
  });
  const canopyRoofMat = new THREE.MeshStandardMaterial({
    color: 0x73767a,
    normalMap: corrugatedNorm,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.56,
    metalness: 0.44,
    side: THREE.DoubleSide,
  });
  const canopyLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffc870,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  const length = 36;
  const depth = 11.5;

  // Elevated terracotta-tiled station veranda
  const veranda = new THREE.Mesh(new THREE.BoxGeometry(length, 0.34, 5.2), terracottaMat);
  veranda.position.set(0, 0.17, 2.6);
  veranda.receiveShadow = true;
  g.add(veranda);

  // Main colonial white station building behind veranda
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(length, 7.2, depth), wallMat);
  mainBody.position.set(0, 3.6, -depth * 0.5);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // Lower weathered cream-ochre masonry dado strip
  const dado = new THREE.Mesh(new THREE.BoxGeometry(length + 0.06, 1.75, 0.12), lowerDadoMat);
  dado.position.set(0, 1.15, 0.04);
  g.add(dado);

  // Arched colonial wooden doorways & upper arch windows along the station facade
  for (let dx = -14; dx <= 14; dx += 4.6) {
    const doorway = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.1, 0.18), woodDoorMat);
    doorway.position.set(dx, 1.85, 0.05);
    const archTop = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.18, 16, 1, false, 0, Math.PI), woodDoorMat);
    archTop.rotation.x = Math.PI / 2;
    archTop.rotation.z = Math.PI / 2;
    archTop.position.set(dx, 3.4, 0.05);
    g.add(doorway, archTop);
  }

  // Blue railway timetable notice board & wall AC condenser (directly from sv_right.png!)
  const noticeBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.5, 0.08),
    new THREE.MeshBasicMaterial({ map: noticeTex })
  );
  noticeBoard.position.set(-4.5, 2.35, 0.10);
  const acBox = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.72, 0.42, 2, 0.04), wallMat);
  acBox.position.set(2.4, 3.85, 0.25);
  g.add(noticeBoard, acBox);

  // Sloped Victorian corrugated steel canopy roof overhanging the veranda
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(length + 0.6, 0.14, 6.2), canopyRoofMat);
  canopy.position.set(0, 5.2, 2.8);
  canopy.rotation.x = 0.14;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  g.add(canopy);

  // Signature tall white weathered "FORT RAILWAY STATION" fascia board
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(length + 0.6, 1.28, 0.14),
    [
      wallMat,
      wallMat,
      wallMat,
      wallMat,
      new THREE.MeshStandardMaterial({ map: fasciaTex, roughness: 0.72 }),
      wallMat,
    ]
  );
  fascia.position.set(0, 5.15, 5.88);
  fascia.castShadow = true;
  g.add(fascia);

  // Ornate dark cast-iron fluted columns & curved Victorian spandrel arch brackets
  for (let cx = -15; cx <= 15; cx += 6.0) {
    const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.35, 12), castIronMat);
    colBase.position.set(cx, 0.95, 4.95);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 3.55, 12), castIronMat);
    colShaft.position.set(cx, 3.2, 4.95);
    colShaft.castShadow = true;
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.32, 12), castIronMat);
    capital.position.set(cx, 4.85, 4.95);
    g.add(colBase, colShaft, capital);

    // Curved iron filigree arch brace spanning back to the station wall
    const archCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(cx, 4.15, 4.92),
      new THREE.Vector3(cx, 5.05, 2.5),
      new THREE.Vector3(cx, 4.45, 0.08)
    );
    const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 12, 0.065, 6, false), castIronMat);
    g.add(archMesh);

    // Angled Victorian floodlight arm projecting up above canopy fascia (from sv_front.png!)
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 6), castIronMat);
    lampArm.position.set(cx, 6.25, 6.25);
    lampArm.rotation.x = 0.65;
    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.22), canopyLightMat);
    lampHead.position.set(cx, 6.82, 6.72);
    g.add(lampArm, lampHead);
  }

  // Pendant hanging lamps under veranda canopy
  for (let lx = -12; lx <= 12; lx += 8) {
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 12), castIronMat);
    shade.position.set(lx, 4.45, 2.6);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), canopyLightMat);
    bulb.position.set(lx, 4.34, 2.6);
    g.add(shade, bulb);
  }

  return { group: g, canopyLightMat };
}

/**
 * Builds the red-and-white lattice telecom tower visible on the Pettah skyline in sv_left.png.
 */
function buildPettahTelecomTower() {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.45 });

  for (let i = 0; i < 6; i++) {
    const y = i * 7.5;
    const rBot = 3.2 - i * 0.42;
    const rTop = 3.2 - (i + 1) * 0.42;
    const mat = i % 2 === 0 ? whiteMat : redMat;
    const tier = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.max(0.35, rTop), rBot, 7.5, 4, 1, true),
      new THREE.MeshStandardMaterial({
        color: mat.color,
        wireframe: true,
      })
    );
    tier.position.y = y + 3.75;
    g.add(tier);
  }

  const tipBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff1e1e, emissiveIntensity: 2.6 })
  );
  tipBeacon.position.y = 45.6;
  g.add(tipBeacon);
  return g;
}

export function createColomboLandmarks(worldGroup, roadCurve) {
  const up = new THREE.Vector3(0, 1, 0);

  // 1. Architecturally Accurate Colombo Lotus Tower (Nelum Kuluna) on the Colombo Fort / Beira Lake skyline
  const lotus = buildColomboLotusTower();
  lotus.group.scale.setScalar(0.64);
  lotus.group.position.set(305, 0, 185);
  worldGroup.add(lotus.group);

  // 2. Colombo Fort Railway Station directly beside the Colombo Fort stop (t = 0.875)
  const fortStation = buildFortRailwayStation();
  const fortT = 0.878;
  const fortPt = roadCurve.getPointAt(fortT);
  const fortTan = roadCurve.getTangentAt(fortT).normalize();
  const fortRight = new THREE.Vector3().crossVectors(fortTan, up).normalize();
  const fortPos = fortPt.clone().addScaledVector(fortRight, -17.5);
  fortStation.group.position.set(fortPos.x, 0, fortPos.z);
  const toRoad = fortPt.clone().sub(fortPos);
  fortStation.group.rotation.y = Math.atan2(toRoad.x, toRoad.z);
  worldGroup.add(fortStation.group);

  // 3. Pettah Red-and-White Lattice Telecom Tower from Street View
  const telecom = buildPettahTelecomTower();
  telecom.position.set(178, 0, 128);
  worldGroup.add(telecom);

  let modeState = 'golden';
  let animTime = 0;

  // Festival palette inspired by real Colombo Lotus Tower evening/night illumination
  const festivalColors = [
    new THREE.Color(0xec4899), // Lotus pink
    new THREE.Color(0x10b981), // Emerald green
    new THREE.Color(0xf59e0b), // Vesak gold
    new THREE.Color(0xa855f7), // Royal violet
  ];
  const blendedColor = new THREE.Color();

  const setTimeOfDay = (mode) => {
    modeState = mode;
    const isNight = mode === 'night';
    const isGolden = mode === 'golden';

    lotus.materials.outerPetalMat.emissiveIntensity = isNight ? 1.15 : isGolden ? 0.56 : 0.12;
    lotus.materials.innerPetalMat.emissiveIntensity = isNight ? 1.25 : isGolden ? 0.62 : 0.14;
    lotus.materials.ledRibMat.emissiveIntensity = isNight ? 2.8 : isGolden ? 1.85 : 0.25;
    lotus.materials.stemGlowMat.emissiveIntensity = isNight ? 1.9 : isGolden ? 0.95 : 0.08;
    lotus.materials.baseLeafMat.emissiveIntensity = isNight ? 0.72 : isGolden ? 0.34 : 0.04;
    lotus.materials.warmDeckMat.emissiveIntensity = isNight ? 2.0 : isGolden ? 1.25 : 0.18;
    fortStation.canopyLightMat.emissiveIntensity = isNight ? 2.4 : isGolden ? 1.55 : 0.2;
  };

  setTimeOfDay('golden');

  const update = (dt) => {
    animTime = Math.max(0, animTime + Math.max(0, dt));

    // Blinking red aviation beacon at 356m Lotus Tower pinnacle
    const blinkOn = Math.sin(animTime * 3.4) > 0.2;
    lotus.materials.beaconMat.emissiveIntensity = blinkOn ? 4.2 : 0.3;

    // Smooth Colombo Lotus Tower LED petal color wash in Golden Hour & Night
    if (modeState !== 'sun') {
      const len = festivalColors.length;
      const cycle = ((animTime * 0.14) % len + len) % len;
      const idxA = Math.floor(cycle) % len;
      const idxB = (idxA + 1) % len;
      const frac = cycle - Math.floor(cycle);
      blendedColor.copy(festivalColors[idxA]).lerp(festivalColors[idxB], frac);
      lotus.materials.ledRibMat.emissive.copy(blendedColor);
      lotus.materials.stemGlowMat.emissive.copy(blendedColor);
    }
  };

  return {
    setTimeOfDay,
    update,
  };
}
