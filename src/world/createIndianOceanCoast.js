import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fbm2D, heightToNormalTexture, scalarToLinearTexture } from '../textures/pbrNoise.js';
import { createIndianOceanMaterial } from '../shaders/indianOceanWater.js';
import {
  createGraniteRockSet,
  createPalmBarkSet,
  createPalmFrondTexture,
  createPaverSet,
} from '../textures/proceduralTextures.js';

/**
 * Computes how far outside (+right) the road centerline the solid seawall edge sits.
 * Widens cleanly around Makumbura Bus Yard (t near 0 / 1) so all 6 parked buses sit on tarmac,
 * and hugs tightly along the scenic Marine Drive / Galle Face oceanfront elsewhere!
 */
export function getCoastSeawallOffset(t) {
  const distMakumbura = Math.min(t, 1 - t);
  const yardBlend = 1 - THREE.MathUtils.smoothstep(distMakumbura, 0.032, 0.068);
  return THREE.MathUtils.lerp(11.6, 26.5, yardBlend);
}

/**
 * Generates procedural PBR golden Sri Lankan beach sand with a glistening wet tidal band.
 */
function createBeachSandSet() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size; // 0 = dry seawall edge, 1 = submerged seafloor
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const grain = fbm2D(u, v, 28, 3, 4411);
      const ripple = 0.5 + 0.5 * Math.sin(v * Math.PI * 24 + fbm2D(u, v, 6, 2, 1901) * 2.2);

      // Dry golden quartz sand -> darker glossy wet tidal sand -> submerged sandy seabed
      const wetFactor = THREE.MathUtils.smoothstep(v, 0.34, 0.56);
      const dryR = 204 + grain * 28;
      const dryG = 172 + grain * 24;
      const dryB = 122 + grain * 20;

      const wetR = 112 + grain * 20;
      const wetG = 94 + grain * 18;
      const wetB = 72 + grain * 14;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(THREE.MathUtils.lerp(dryR, wetR, wetFactor));
      img.data[idx + 1] = Math.round(THREE.MathUtils.lerp(dryG, wetG, wetFactor));
      img.data[idx + 2] = Math.round(THREE.MathUtils.lerp(dryB, wetB, wetFactor));
      img.data[idx + 3] = 255;

      height[y * size + x] = grain * 0.65 + ripple * 0.35;
      rough[y * size + x] = THREE.MathUtils.lerp(0.92, 0.16, wetFactor);
    }
  }
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(64, 1);
  map.anisotropy = 8;

  const normalMap = heightToNormalTexture(height, size, 2.0, 64, 1);
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  const roughnessMap = scalarToLinearTexture(rough, size, 64, 1);
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, normalMap, roughnessMap };
}

/**
 * Builds the exact triangulated Inland Island polygon mesh bounded by the coastal seawall,
 * so land sits cleanly inside the Sri Lankan shoreline while the Indian Ocean stretches freely outside.
 */
function buildInlandIslandGeometry(roadCurve, segments = 260) {
  const up = new THREE.Vector3(0, 1, 0);
  const shape = new THREE.Shape();

  for (let i = 0; i < segments; i++) {
    const t = i / segments;
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const offset = getCoastSeawallOffset(t);
    const edge = pt.clone().addScaledVector(right, offset);

    // Map (worldX, worldZ) -> Shape (x, -z) so rotation.x = -PI/2 maps back to (worldX, 0, worldZ)
    if (i === 0) shape.moveTo(edge.x, -edge.z);
    else shape.lineTo(edge.x, -edge.z);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 1);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Clean world-scaled repeating UVs (1 tile per ~18 meters)
    uvs[i * 2] = x / 18;
    uvs[i * 2 + 1] = -y / 18;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a realistic Galle Face / Marine Drive sloping golden sandy beach & seabed embankment
 * dropping smoothly from the seawall (y = -0.02) down through the tidal waterline (y = -1.15)
 * to the deep submerged seafloor (y = -3.6), keeping land cleanly elevated above ocean waves.
 */
function buildBeachSkirtGeometry(roadCurve, segments = 260) {
  const up = new THREE.Vector3(0, 1, 0);
  // Cross-section [seawardDistance, yElevation, vCoord]
  const profile = [
    [-0.5, -0.01, 0.0],
    [4.8, -0.46, 0.22],
    [11.2, -1.06, 0.46],
    [17.8, -1.78, 0.68],
    [34.0, -3.65, 1.0],
  ];
  const cols = profile.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = (i % segments) / segments;
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const baseOff = getCoastSeawallOffset(t);

    for (let j = 0; j < cols; j++) {
      const [dist, y, v] = profile[j];
      const p = pt.clone().addScaledVector(right, baseOff + dist);
      positions.push(p.x, y, p.z);
      uvs.push(i / segments, v);
    }

    if (i < segments) {
      const rowA = i * cols;
      const rowB = (i + 1) * cols;
      for (let j = 0; j < cols - 1; j++) {
        indices.push(rowA + j, rowB + j, rowA + j + 1);
        indices.push(rowB + j, rowB + j + 1, rowA + j + 1);
      }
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
 * Builds a translucent animated GLSL surf-foam ribbon hugging the shoreline waterline,
 * rendering rhythmic white rolling Indian Ocean waves washing up onto the golden sand.
 */
function buildShoreSurfMesh(roadCurve, segments = 260) {
  const up = new THREE.Vector3(0, 1, 0);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = (i % segments) / segments;
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const baseOff = getCoastSeawallOffset(t);

    const inner = pt.clone().addScaledVector(right, baseOff + 9.2);
    const outer = pt.clone().addScaledVector(right, baseOff + 23.0);

    positions.push(inner.x, -1.02, inner.z);
    positions.push(outer.x, -1.12, outer.z);
    uvs.push((i / segments) * 90.0, 0.0);
    uvs.push((i / segments) * 90.0, 1.0);

    if (i < segments) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 2, b + 3, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const uniforms = {
    uTime: { value: 0 },
    uFoamColor: { value: new THREE.Color(0xfff5ec) },
    uIntensity: { value: 1.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uFoamColor;
      uniform float uIntensity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // Organic shore wave distortion along coastline
        float n1 = noise(vec2(vUv.x * 1.4, vUv.y * 5.0 - uTime * 0.4));
        float n2 = noise(vec2(vUv.x * 4.5, vUv.y * 12.0 + uTime * 0.8));

        // Rhythmic rolling shore swash waves moving toward vUv.y = 0 (beach)
        float wave1 = sin(vUv.y * 15.0 + uTime * 2.1 + n1 * 3.4);
        float wave2 = sin(vUv.y * 23.0 + uTime * 2.85 - n2 * 2.5);
        float foamBand1 = smoothstep(0.56, 0.92, wave1) * (1.0 - smoothstep(0.0, 0.82, vUv.y));
        float foamBand2 = smoothstep(0.65, 0.96, wave2) * (1.0 - smoothstep(0.15, 0.95, vUv.y));

        // Constant delicate shore-break lace right along waterline
        float edgeLace = exp(-pow((vUv.y - 0.14 - n1 * 0.08) * 9.0, 2.0)) * (0.6 + 0.4 * n2);

        float alpha = clamp((foamBand1 * 0.72 + foamBand2 * 0.48 + edgeLace * 0.85) * uIntensity, 0.0, 0.92);
        // Clean fade to 0 at extreme inner & outer edges of ribbon
        alpha *= smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));

        if (alpha < 0.02) discard;
        gl_FragColor = vec4(uFoamColor, alpha);
      }
    `,
  });

  return { mesh: new THREE.Mesh(geo, mat), uniforms };
}

/**
 * Builds the continuous Marine Drive / Galle Face paved seaside promenade & white balustrade seawall.
 */
function buildCoastalPromenade(roadCurve, paverMat, segments = 260) {
  const group = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);

  const walkPos = [];
  const walkUvs = [];
  const walkIdx = [];
  const wallPos = [];
  const wallIdx = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const isMakumburaYard = t < 0.048 || t > 0.945;
    const pt = roadCurve.getPointAt(t % 1);
    const tan = roadCurve.getTangentAt(t % 1).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    const innerOff = 7.82;
    const outerOff = isMakumburaYard ? 11.4 : 11.4;
    const pIn = pt.clone().addScaledVector(right, innerOff);
    const pOut = pt.clone().addScaledVector(right, outerOff);

    walkPos.push(pIn.x, 0.14, pIn.z);
    walkPos.push(pOut.x, 0.14, pOut.z);
    walkUvs.push(0, t * 140);
    walkUvs.push(1, t * 140);

    // Low white Galle Face granite curb parapet (0.42m high so beach, surf & ocean stay wide open!)
    const wIn = pt.clone().addScaledVector(right, outerOff - 0.28);
    const wOut = pt.clone().addScaledVector(right, outerOff + 0.16);
    const wallH = isMakumburaYard ? 0.16 : 0.44;

    wallPos.push(wIn.x, 0.02, wIn.z);
    wallPos.push(wIn.x, wallH, wIn.z);
    wallPos.push(wOut.x, wallH, wOut.z);
    wallPos.push(wOut.x, -0.85, wOut.z);

    if (i < segments) {
      const b = i * 2;
      walkIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);

      const wb = i * 4;
      const wn = (i + 1) * 4;
      wallIdx.push(wb, wb + 1, wn, wb + 1, wn + 1, wn);
      wallIdx.push(wb + 1, wb + 2, wn + 1, wb + 2, wn + 2, wn + 1);
      wallIdx.push(wb + 2, wb + 3, wn + 2, wb + 3, wn + 3, wn + 2);
    }
  }

  const walkGeo = new THREE.BufferGeometry();
  walkGeo.setAttribute('position', new THREE.Float32BufferAttribute(walkPos, 3));
  walkGeo.setAttribute('uv', new THREE.Float32BufferAttribute(walkUvs, 2));
  walkGeo.setIndex(walkIdx);
  walkGeo.computeVertexNormals();
  const walkMesh = new THREE.Mesh(walkGeo, paverMat);
  walkMesh.receiveShadow = true;

  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
  wallGeo.setIndex(wallIdx);
  wallGeo.computeVertexNormals();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    roughness: 0.78,
    metalness: 0.05,
  });
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;

  group.add(walkMesh, wallMesh);

  // Add coastal Galle Face white concrete benches & warm promenade lamps facing the ocean
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x242c36, roughness: 0.42, metalness: 0.75 });
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffcc70,
    emissiveIntensity: 1.8,
    roughness: 0.16,
  });

  for (let i = 3; i < 42; i++) {
    const t = i / 42;
    if (t < 0.06 || t > 0.93) continue;
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(right, 10.1);

    const node = new THREE.Group();
    node.position.set(pos.x, 0.14, pos.z);
    node.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, tan.clone().negate()));

    if (i % 2 === 0) {
      // Promenade sea-facing bench
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.07, 1.95, 2, 0.02), woodMat);
      seat.position.set(0, 0.46, 0);
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.36, 1.95, 2, 0.02), woodMat);
      back.position.set(-0.22, 0.70, 0);
      [-0.78, 0.78].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.08), wallMat);
        leg.position.set(0, 0.22, lz);
        node.add(leg);
      });
      node.add(seat, back);
    } else {
      // Classic Galle Face coastal promenade lamp post
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 4.3, 10), ironMat);
      pole.position.set(0.75, 2.15, 0);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), lampGlobeMat);
      globe.position.set(0.75, 4.45, 0);
      node.add(pole, globe);
    }

    group.add(node);
  }

  return { group, lampGlobeMat };
}

/**
 * Traditional Sri Lankan wooden Oruwa outrigger fishing boat.
 */
function createSriLankanOruwaBoat(accentHex = 0x0284c7) {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.74 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.55 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xb08b57, roughness: 0.82 });

  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 4.4, 10), hullMat);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(0.85, 1, 0.72);
  hull.position.y = 0.28;
  hull.castShadow = true;

  const band = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 3.6), stripeMat);
  band.position.y = 0.44;

  // Outrigger pontoon (Kollawa) + curved wooden connector booms (Viyal)
  const pontoon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 3.1, 8), bambooMat);
  pontoon.rotation.x = Math.PI / 2;
  pontoon.position.set(1.55, 0.18, 0);

  [-0.9, 0.9].forEach((bz) => {
    const boomCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.18, 0.42, bz),
      new THREE.Vector3(0.88, 0.62, bz),
      new THREE.Vector3(1.55, 0.22, bz)
    );
    const boom = new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 10, 0.035, 6, false), bambooMat);
    g.add(boom);
  });

  g.add(hull, band, pontoon);
  return g;
}

/**
 * Distant Colombo Port container cargo ship gliding across the Indian Ocean horizon.
 */
function createColomboCargoShip() {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x162234, roughness: 0.52, metalness: 0.35 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.58 });
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
  const navLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffd166,
    emissiveIntensity: 2.2,
  });

  const hull = new THREE.Mesh(new RoundedBoxGeometry(14, 6.2, 74, 2, 1.2), hullMat);
  hull.position.y = 2.6;
  const boot = new THREE.Mesh(new THREE.BoxGeometry(14.1, 1.6, 72), bootMat);
  boot.position.y = 0.5;

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(12.5, 11.5, 9.5), bridgeMat);
  bridge.position.set(0, 11.2, 24);
  const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(12.7, 1.4, 2.2), navLightMat);
  bridgeWin.position.set(0, 15.2, 20.2);

  const stackColors = [0xdc2626, 0x0284c7, 0x059669, 0xd97706, 0x334155];
  for (let row = 0; row < 5; row++) {
    for (let col = -1; col <= 1; col++) {
      const cH = 4.2 + ((row + col + 3) % 3) * 2.1;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, cH, 9.2),
        new THREE.MeshStandardMaterial({
          color: stackColors[(row * 3 + col + 4) % stackColors.length],
          roughness: 0.62,
        })
      );
      box.position.set(col * 3.9, 5.7 + cH * 0.5, -24 + row * 10.4);
      g.add(box);
    }
  }

  g.add(hull, boot, bridge, bridgeWin);
  return { group: g, navLightMat };
}

/**
 * Leaning beachfront coconut palm geometry (arching gracefully toward the Indian Ocean).
 */
function buildBeachLeaningPalm() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1.15, 2.8, 0.15),
    new THREE.Vector3(2.85, 5.6, 0.35),
    new THREE.Vector3(4.35, 8.2, 0.45),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 14, 0.24, 8, false);
  const pos = trunkGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / 8.2, 0, 1);
    const c = curve.getPointAt(t);
    const scale = 1.0 - t * 0.54;
    pos.setX(i, c.x + (pos.getX(i) - c.x) * scale);
    pos.setZ(i, c.z + (pos.getZ(i) - c.z) * scale);
  }
  trunkGeo.computeVertexNormals();

  // Lush arched & downward-drooping feathered coconut frond (u: 0 base -> 1 tip along Z)
  const segs = 9;
  const len = 4.05;
  const halfWidth = 0.95;
  const fPos = [];
  const fUvs = [];
  const fIdx = [];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const z = s * len;
    const y = Math.sin(s * Math.PI * 0.78) * 0.74 - s * s * 1.42;
    fPos.push(-halfWidth, y - 0.18, z);
    fPos.push(halfWidth, y - 0.18, z);
    fUvs.push(s, 0);
    fUvs.push(s, 1);
    if (i < segs) {
      const b = i * 2;
      fIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const frondGeo = new THREE.BufferGeometry();
  frondGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  frondGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUvs, 2));
  frondGeo.setIndex(fIdx);
  frondGeo.computeVertexNormals();

  return { trunkGeo, frondGeo, topOffset: curve.getPointAt(1) };
}

export function createIndianOceanCoast(scene, worldGroup, roadCurve, terrainMat) {
  const up = new THREE.Vector3(0, 1, 0);
  const coastGroup = new THREE.Group();
  worldGroup.add(coastGroup);

  /* ------------------------------------------------------------------------
     1. Inland Island Terrain Mesh (cuts cleanly at the coastal seawall!)
     ------------------------------------------------------------------------ */
  const islandGeo = buildInlandIslandGeometry(roadCurve, 260);
  const islandMesh = new THREE.Mesh(islandGeo, terrainMat);
  islandMesh.position.y = -0.02;
  islandMesh.receiveShadow = true;
  coastGroup.add(islandMesh);

  /* ------------------------------------------------------------------------
     2. Sloping Golden Sri Lankan Sandy Beach + Wet Tidal Foreshore
     ------------------------------------------------------------------------ */
  const sandSet = createBeachSandSet();
  const sandMat = new THREE.MeshStandardMaterial({
    map: sandSet.map,
    normalMap: sandSet.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: sandSet.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  });
  const beachMesh = new THREE.Mesh(buildBeachSkirtGeometry(roadCurve, 260), sandMat);
  beachMesh.receiveShadow = true;
  coastGroup.add(beachMesh);

  /* ------------------------------------------------------------------------
     3. Endless Animated GLSL Indian Ocean + Rolling Shoreline Surf Foam
     ------------------------------------------------------------------------ */
  const ocean = createIndianOceanMaterial();
  const oceanGeo = new THREE.PlaneGeometry(2900, 2900, 140, 140);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMesh = new THREE.Mesh(oceanGeo, ocean.material);
  oceanMesh.position.set(-120, -1.15, 20);
  scene.add(oceanMesh);

  const surf = buildShoreSurfMesh(roadCurve, 260);
  coastGroup.add(surf.mesh);

  /* ------------------------------------------------------------------------
     4. Galle Face / Marine Drive Coastal Seawall Promenade, Benches & Lamps
     ------------------------------------------------------------------------ */
  const paverSet = createPaverSet();
  const promPaverMat = new THREE.MeshStandardMaterial({
    map: paverSet.map,
    normalMap: paverSet.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: paverSet.roughnessMap,
    roughness: 1.0,
  });
  const promenade = buildCoastalPromenade(roadCurve, promPaverMat, 260);
  coastGroup.add(promenade.group);

  /* ------------------------------------------------------------------------
     5. Sculpted Coastal Granite Breakwater Boulders (Weathered PBR Granite)
     ------------------------------------------------------------------------ */
  const boulderGeo = new THREE.DodecahedronGeometry(0.95, 2);
  const bp = boulderGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i);
    const y = bp.getY(i);
    const z = bp.getZ(i);
    const n = 0.80 + 0.24 * Math.sin(x * 5.2 + y * 3.7 + z * 4.4);
    bp.setXYZ(i, x * n * 1.25, y * n * 0.72, z * n);
  }
  boulderGeo.computeVertexNormals();

  const graniteSet = createGraniteRockSet();
  const boulderMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc5,
    map: graniteSet.map,
    normalMap: graniteSet.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: graniteSet.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  });

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let seed = 77213;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const boulderCount = 340;
  const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCount);
  boulders.castShadow = true;
  boulders.receiveShadow = true;

  let bIdx = 0;
  for (let i = 0; i < boulderCount; i++) {
    const t = rand();
    // Keep wide open sandy stretches mixed with rocky granite headland clusters
    if (Math.sin(t * Math.PI * 12) < -0.25) continue;
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const baseOff = getCoastSeawallOffset(t);
    const seaDist = 1.4 + rand() * 12.5;
    const pos = pt.clone().addScaledVector(right, baseOff + seaDist);

    const sc = 0.65 + rand() * 1.45;
    dummy.position.set(pos.x, -0.18 - seaDist * 0.088, pos.z);
    dummy.scale.set(sc * (0.85 + rand() * 0.5), sc * 0.72, sc * (0.85 + rand() * 0.5));
    dummy.rotation.set(rand() * 2, rand() * 6, rand() * 2);
    dummy.updateMatrix();
    boulders.setMatrixAt(bIdx, dummy.matrix);

    const wetDark = seaDist > 7 ? 0.68 : 1.0;
    color.setHSL(0.08, 0.10, (0.58 + rand() * 0.24) * wetDark);
    boulders.setColorAt(bIdx, color);
    bIdx++;
  }
  boulders.count = bIdx;
  coastGroup.add(boulders);

  /* ------------------------------------------------------------------------
     6. 64 Leaning Sri Lankan Beach Coconut Palms Arching Over the Surf
     ------------------------------------------------------------------------ */
  const palmBarkSet = createPalmBarkSet();
  const palmTrunkMat = new THREE.MeshStandardMaterial({
    map: palmBarkSet.map,
    normalMap: palmBarkSet.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.9,
  });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    map: createPalmFrondTexture(),
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.66,
  });
  const thambiliMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42 });

  const beachWindUniforms = {
    uWindTime: { value: 0 },
    uWindStrength: { value: 1.0 },
    uSunDir: { value: new THREE.Vector3(0.74, 0.19, 0.64).normalize() },
    uTransColor: { value: new THREE.Color(0x9be04a) },
    uTransPower: { value: 0.55 },
  };
  palmFrondMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = beachWindUniforms.uWindTime;
    shader.uniforms.uWindStrength = beachWindUniforms.uWindStrength;
    shader.uniforms.uSunDir = beachWindUniforms.uSunDir;
    shader.uniforms.uTransColor = beachWindUniforms.uTransColor;
    shader.uniforms.uTransPower = beachWindUniforms.uTransPower;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;
         uniform float uWindStrength;
         varying vec3 vFoliageWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec3 instO = vec3(0.0);
         #ifdef USE_INSTANCING
           instO = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
         #endif
         float gust = sin(uWindTime * 1.9 + instO.x * 0.15 + instO.z * 0.15);
         float mask = clamp(length(position.xz) * 0.35, 0.0, 1.5);
         transformed.x += gust * 0.24 * mask * uWindStrength;
         transformed.z += gust * 0.14 * mask * uWindStrength;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 fWp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           fWp = instanceMatrix * fWp;
         #endif
         fWp = modelMatrix * fWp;
         vFoliageWorldPos = fWp.xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uSunDir;
         uniform vec3 uTransColor;
         uniform float uTransPower;
         varying vec3 vFoliageWorldPos;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 fViewDir = normalize(cameraPosition - vFoliageWorldPos);
         float backLit = pow(clamp(dot(fViewDir, -normalize(uSunDir)), 0.0, 1.0), 2.8);
         gl_FragColor.rgb += uTransColor * backLit * uTransPower * diffuseColor.rgb * 2.2;
         #include <dithering_fragment>`
      );
  };

  const { trunkGeo, frondGeo, topOffset } = buildBeachLeaningPalm();
  const beachPalms = [];
  for (let i = 0; i < 64; i++) {
    const t = i / 64;
    if (t < 0.055 || t > 0.94) continue;
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const baseOff = getCoastSeawallOffset(t);
    const pos = pt.clone().addScaledVector(right, baseOff + 0.8 + rand() * 3.8);
    // Orient trunk curve so it leans dramatically outward toward the Indian Ocean!
    const seaAngle = Math.atan2(-right.z, right.x) + (rand() - 0.5) * 0.55;
    beachPalms.push({ x: pos.x, z: pos.z, scale: 0.85 + rand() * 0.42, rot: seaAngle });
  }

  const frondsPer = 14;
  const bTrunks = new THREE.InstancedMesh(trunkGeo, palmTrunkMat, beachPalms.length);
  bTrunks.castShadow = true;
  const bFronds = new THREE.InstancedMesh(frondGeo, palmFrondMat, beachPalms.length * frondsPer);
  bFronds.castShadow = true;
  const bNuts = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 8, 6),
    thambiliMat,
    beachPalms.length * 3
  );

  const worldTop = new THREE.Vector3();
  beachPalms.forEach((p, idx) => {
    dummy.position.set(p.x, -0.34, p.z);
    dummy.scale.setScalar(p.scale);
    dummy.rotation.set(0, p.rot, 0);
    dummy.updateMatrix();
    bTrunks.setMatrixAt(idx, dummy.matrix);

    worldTop.copy(topOffset).multiplyScalar(p.scale).applyAxisAngle(up, p.rot);
    const tx = p.x + worldTop.x;
    const ty = -0.34 + worldTop.y;
    const tz = p.z + worldTop.z;

    for (let c = 0; c < 3; c++) {
      const ca = p.rot + (c / 3) * Math.PI * 2;
      dummy.position.set(tx + Math.cos(ca) * 0.22, ty - 0.22, tz + Math.sin(ca) * 0.22);
      dummy.scale.set(1, 1.18, 1);
      dummy.rotation.set(0, ca, 0);
      dummy.updateMatrix();
      bNuts.setMatrixAt(idx * 3 + c, dummy.matrix);
    }

    for (let f = 0; f < frondsPer; f++) {
      const isUpper = f < 5;
      const yaw = p.rot + (f / frondsPer) * Math.PI * 2 + (isUpper ? 0.22 : 0);
      const pitch = isUpper ? -0.34 + (f % 2) * 0.08 : 0.08 + (f % 3) * 0.07;
      dummy.position.set(tx, ty, tz);
      dummy.scale.setScalar(p.scale * (isUpper ? 0.84 : 1.06));
      dummy.rotation.set(pitch, yaw, ((f % 3) - 1) * 0.1);
      dummy.updateMatrix();
      bFronds.setMatrixAt(idx * frondsPer + f, dummy.matrix);
    }
  });
  coastGroup.add(bTrunks, bFronds, bNuts);

  /* ------------------------------------------------------------------------
     7. Traditional Sri Lankan Oruwa Fishing Boats & Distant Colombo Port Ship
     ------------------------------------------------------------------------ */
  const bobbingBoats = [];
  const boatColors = [0x0284c7, 0xdc2626, 0x059669, 0xd97706, 0x0ea5e9, 0xe11d48];
  [
    { t: 0.14, seaOff: 4.5, floating: false },
    { t: 0.34, seaOff: 32.0, floating: true },
    { t: 0.52, seaOff: 5.2, floating: false },
    { t: 0.66, seaOff: 38.0, floating: true },
    { t: 0.80, seaOff: 5.0, floating: false },
    { t: 0.90, seaOff: 44.0, floating: true },
  ].forEach(({ t, seaOff, floating }, idx) => {
    const boat = createSriLankanOruwaBoat(boatColors[idx]);
    const pt = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(right, getCoastSeawallOffset(t) + seaOff);
    boat.position.set(pos.x, floating ? -1.16 : -0.44, pos.z);
    boat.rotation.y = Math.atan2(right.x, right.z) + (floating ? 0.7 : 0.15);
    coastGroup.add(boat);
    if (floating) {
      bobbingBoats.push({ mesh: boat, baseY: -1.16, phase: idx * 1.4 });
    }
  });

  const cargoShip = createColomboCargoShip();
  cargoShip.group.position.set(220, -1.15, -240);
  cargoShip.group.rotation.y = 0.62;
  coastGroup.add(cargoShip.group);

  // Landscaped waterfront peninsula island around Colombo Lotus Tower (305, 0, 185)
  const lotusIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(58, 68, 2.4, 32),
    new THREE.MeshStandardMaterial({ color: 0x3b5231, roughness: 0.88 })
  );
  lotusIsland.position.set(305, -1.22, 185);
  lotusIsland.receiveShadow = true;
  coastGroup.add(lotusIsland);

  // Pettah telecom tower waterfront pier pad (178, 0, 128)
  const telecomIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 18, 2.4, 16),
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.86 })
  );
  telecomIsland.position.set(178, -1.22, 128);
  coastGroup.add(telecomIsland);

  let elapsed = 0;
  let windTarget = 1.0;

  const setEnvironment = (mode, sunDir, weather = 'clear') => {
    ocean.syncLighting(mode, sunDir, weather);
    windTarget = weather === 'rain' ? 2.4 : 1.0;
    promPaverMat.roughness = weather === 'rain' ? 0.45 : 1.0;
    beachWindUniforms.uSunDir.value.copy(sunDir).normalize();

    if (mode === 'night') {
      surf.uniforms.uFoamColor.value.setHex(0x8fa8c8);
      surf.uniforms.uIntensity.value = 0.58;
      promenade.lampGlobeMat.emissiveIntensity = 2.6;
      cargoShip.navLightMat.emissiveIntensity = 3.2;
      beachWindUniforms.uTransColor.value.setHex(0x284e68);
      beachWindUniforms.uTransPower.value = 0.12;
    } else if (mode === 'sun') {
      surf.uniforms.uFoamColor.value.setHex(0xffffff);
      surf.uniforms.uIntensity.value = 0.92;
      promenade.lampGlobeMat.emissiveIntensity = 0.2;
      cargoShip.navLightMat.emissiveIntensity = 0.4;
      beachWindUniforms.uTransColor.value.setHex(0x92e34b);
      beachWindUniforms.uTransPower.value = 0.65;
    } else {
      surf.uniforms.uFoamColor.value.setHex(0xffe5d0);
      surf.uniforms.uIntensity.value = 0.88;
      promenade.lampGlobeMat.emissiveIntensity = 1.85;
      cargoShip.navLightMat.emissiveIntensity = 2.0;
      beachWindUniforms.uTransColor.value.setHex(0xffb554);
      beachWindUniforms.uTransPower.value = 0.78;
    }
  };

  const update = (dt) => {
    elapsed += dt;
    ocean.update(dt);
    surf.uniforms.uTime.value = elapsed;
    beachWindUniforms.uWindTime.value = elapsed;
    beachWindUniforms.uWindStrength.value = THREE.MathUtils.lerp(
      beachWindUniforms.uWindStrength.value,
      windTarget,
      Math.min(1, dt * 2.5)
    );

    // Gentle wave bobbing & roll for floating Sri Lankan outrigger boats
    bobbingBoats.forEach((b) => {
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 1.65 + b.phase) * 0.14;
      b.mesh.rotation.z = Math.sin(elapsed * 1.3 + b.phase) * 0.08;
      b.mesh.rotation.x = Math.cos(elapsed * 1.1 + b.phase) * 0.05;
    });

    // Subtle steady drift for the Colombo Port cargo ship on the horizon
    cargoShip.group.position.z += dt * 0.55;
    if (cargoShip.group.position.z > 240) cargoShip.group.position.z = -340;
  };

  return {
    setEnvironment,
    update,
  };
}
