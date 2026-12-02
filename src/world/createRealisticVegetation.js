import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createBarkSet,
  createGrassTuftTexture,
  createLeafClusterTexture,
  createPalmBarkSet,
  createPalmFrondTexture,
} from '../textures/proceduralTextures.js';

function normalizeGeom(g) {
  const out = g.index ? g.toNonIndexed() : g.clone();
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv) {
    const count = out.attributes.position.count;
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return out;
}

/**
 * Builds a single merged organic branching Mara/rain-tree trunk + 5 primary limbs + secondary twigs.
 */
function buildBranchingTreeSkeleton() {
  const parts = [];

  // Main slightly curved trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 1.5, -0.05),
    new THREE.Vector3(-0.06, 3.2, 0.06),
    new THREE.Vector3(0.04, 4.7, 0.0),
  ]);
  parts.push(normalizeGeom(new THREE.TubeGeometry(trunkCurve, 10, 0.34, 8, false)));

  // Flared root buttress collar
  const flare = new THREE.CylinderGeometry(0.36, 0.62, 1.15, 8);
  flare.translate(0, 0.55, 0);
  parts.push(normalizeGeom(flare));

  // 5 spreading primary limbs + 2 secondary boughs each
  const limbAngles = [0.2, 1.45, 2.75, 4.0, 5.2];
  limbAngles.forEach((ang, idx) => {
    const reach = 3.2 + (idx % 3) * 0.55;
    const tipY = 6.2 + (idx % 2) * 0.85;
    const startY = 3.7 + (idx % 3) * 0.35;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);

    const limbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, startY, 0),
      new THREE.Vector3(dx * reach * 0.45, startY + 1.35, dz * reach * 0.45),
      new THREE.Vector3(dx * reach, tipY, dz * reach),
    ]);
    parts.push(normalizeGeom(new THREE.TubeGeometry(limbCurve, 7, 0.145, 6, false)));

    // Secondary twig forks
    [-0.55, 0.55].forEach((forkOffset) => {
      const fAng = ang + forkOffset;
      const fx = Math.cos(fAng);
      const fz = Math.sin(fAng);
      const mid = limbCurve.getPoint(0.55);
      const forkCurve = new THREE.CatmullRomCurve3([
        mid,
        new THREE.Vector3(mid.x + fx * 1.3, mid.y + 0.9, mid.z + fz * 1.3),
        new THREE.Vector3(mid.x + fx * 2.1, mid.y + 1.45, mid.z + fz * 2.1),
      ]);
      parts.push(normalizeGeom(new THREE.TubeGeometry(forkCurve, 5, 0.075, 5, false)));
    });
  });

  return mergeGeometries(parts, false);
}

/**
 * Builds an AAA SpeedTree-style canopy of 28 overlapping alpha-cutout leaf cluster cards
 * with baked spherical outward normals so sunlight models the crown naturally.
 */
function buildRainTreeCanopyCards() {
  const parts = [];
  const crownCenter = new THREE.Vector3(0, 6.2, 0);

  const cardSpecs = [];
  // Inner upper dome clusters
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cardSpecs.push([Math.cos(a) * 1.4, 7.6 + (i % 2) * 0.55, Math.sin(a) * 1.4, 3.1]);
  }
  // Wide umbrella outer bough clusters
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.22;
    const rad = 2.8 + (i % 3) * 0.6;
    cardSpecs.push([Math.cos(a) * rad, 6.35 + (i % 3) * 0.5, Math.sin(a) * rad, 3.3]);
  }
  // Lower shaded skirt & center cap
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    cardSpecs.push([Math.cos(a) * 2.1, 5.45 + (i % 2) * 0.35, Math.sin(a) * 2.1, 2.75]);
  }
  cardSpecs.push([0, 8.35, 0, 3.4]);

  cardSpecs.forEach(([cx, cy, cz, size], idx) => {
    const p1 = new THREE.PlaneGeometry(size, size);
    p1.rotateY(idx * 1.15);
    p1.rotateX((idx % 3 - 1) * 0.36);
    p1.translate(cx, cy, cz);

    const p2 = new THREE.PlaneGeometry(size * 0.92, size * 0.92);
    p2.rotateY(idx * 1.15 + Math.PI * 0.52);
    p2.rotateZ((idx % 2 === 0 ? 1 : -1) * 0.28);
    p2.translate(cx, cy, cz);

    [p1, p2].forEach((p) => {
      const g = normalizeGeom(p);
      // Bake smooth spherical crown normals for realistic sun-to-shadow gradient across foliage
      const posAttr = g.attributes.position;
      const normAttr = g.attributes.normal;
      const v = new THREE.Vector3();
      for (let k = 0; k < posAttr.count; k++) {
        v.fromBufferAttribute(posAttr, k).sub(crownCenter);
        v.y += 1.6;
        v.normalize();
        normAttr.setXYZ(k, v.x, v.y, v.z);
      }
      parts.push(g);
    });
  });

  return mergeGeometries(parts, false);
}

/**
 * Curved leaning coconut palm trunk geometry (unit height ~9.5m).
 */
function buildCurvedPalmTrunk() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, 3.0, 0.12),
    new THREE.Vector3(0.76, 6.2, 0.20),
    new THREE.Vector3(1.02, 9.4, 0.15),
  ]);
  return {
    geometry: new THREE.TubeGeometry(curve, 12, 0.16, 7, false),
    topOffset: new THREE.Vector3(1.02, 9.35, 0.15),
  };
}

/**
 * Arched feathered coconut frond ribbon strip (u: 0 base -> 1 tip along Z, v across X).
 */
function buildFeatheredFrondGeometry() {
  const segs = 8;
  const len = 3.75;
  const halfWidth = 0.88;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const z = s * len;
    const y = Math.sin(s * Math.PI * 0.78) * 0.68 - s * s * 1.25;
    positions.push(-halfWidth, y - 0.16, z);
    positions.push(halfWidth, y - 0.16, z);
    uvs.push(s, 0);
    uvs.push(s, 1);

    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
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
 * Crossed 3-card grass/scrub tuft geometry for lush foreground & roadside micro-detail.
 */
function buildGrassTuftGeometry() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PlaneGeometry(0.95, 0.72);
    p.translate(0, 0.34, 0);
    p.rotateY((i / 3) * Math.PI);
    parts.push(normalizeGeom(p));
  }
  return mergeGeometries(parts, false);
}

/**
 * Irregular displaced basalt/laterite roadside pebble geometry.
 */
function buildRockPebbleGeometry() {
  const g = new THREE.DodecahedronGeometry(0.18, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wobble = 0.78 + 0.32 * Math.sin(x * 19 + y * 13 + z * 11);
    pos.setXYZ(i, x * wobble * 1.25, y * wobble * 0.62, z * wobble);
  }
  g.computeVertexNormals();
  return g;
}

export function createRealisticVegetation(worldGroup, roadCurve, textures) {
  const up = new THREE.Vector3(0, 1, 0);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const windUniforms = {
    uWindTime: { value: 0 },
    uWindStrength: { value: 1.0 },
    uSunDir: { value: new THREE.Vector3(0.74, 0.19, 0.64).normalize() },
    uTransColor: { value: new THREE.Color(0xffb554) },
    uTransPower: { value: 0.65 },
  };

  const attachWindSway = (mat, amp = 0.14, freq = 1.6, useHeightMask = false) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniforms.uWindTime;
      shader.uniforms.uWindStrength = windUniforms.uWindStrength;
      shader.uniforms.uSunDir = windUniforms.uSunDir;
      shader.uniforms.uTransColor = windUniforms.uTransColor;
      shader.uniforms.uTransPower = windUniforms.uTransPower;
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
           vec3 instOrigin = vec3(0.0);
           #ifdef USE_INSTANCING
             instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           #endif
           float swayMask = ${useHeightMask ? 'clamp(position.y, 0.0, 1.5)' : 'clamp(length(position.xz) * 0.35 + max(0.0, position.y) * 0.06, 0.0, 1.6)'};
           float gust = sin(uWindTime * ${freq.toFixed(2)} + instOrigin.x * 0.18 + instOrigin.z * 0.14) * 0.72
                      + sin(uWindTime * ${(freq * 1.9).toFixed(2)} + position.x * 0.8 + instOrigin.z * 0.25) * 0.28;
           transformed.x += gust * ${amp.toFixed(3)} * swayMask * uWindStrength;
           transformed.z += gust * ${(amp * 0.55).toFixed(3)} * swayMask * uWindStrength;`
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
           float backLit = pow(clamp(dot(fViewDir, -normalize(uSunDir)), 0.0, 1.0), 3.0);
           gl_FragColor.rgb += uTransColor * backLit * uTransPower * diffuseColor.rgb * 1.85;
           #include <dithering_fragment>`
        );
    };
  };

  let seed = 55117;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  /* ------------------------------------------------------------------------
     1. Branching Tropical Mara Rain-Trees (66 hero trees)
     ------------------------------------------------------------------------ */
  const barkSet = createBarkSet();
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkSet.map,
    normalMap: barkSet.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.92,
  });

  const leafTex = createLeafClusterTexture();
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });
  attachWindSway(leafMat, 0.12, 1.35, false);

  const treeSkelGeo = buildBranchingTreeSkeleton();
  const treeCanopyGeo = buildRainTreeCanopyCards();

  const rainTreeTransforms = [];
  for (let i = 0; i < 72; i++) {
    const t = (i + 0.25) / 72;
    const pt = roadCurve.getPointAt(t);
    const tangent = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    // Keep all inland rain-trees inside the city island (side = -1); oceanfront has leaning beach palms
    if (Math.abs(t - 0.878) < 0.04) continue;
    const dist = 16.5 + rand() * 34;
    const pos = pt.clone().addScaledVector(right, -dist);
    const scale = 0.82 + rand() * 0.50;
    rainTreeTransforms.push({ x: pos.x, z: pos.z, scale, rot: rand() * Math.PI * 2 });
  }

  const rainSkels = new THREE.InstancedMesh(treeSkelGeo, barkMat, rainTreeTransforms.length);
  rainSkels.castShadow = true;
  rainSkels.receiveShadow = true;

  const rainCanopies = new THREE.InstancedMesh(treeCanopyGeo, leafMat, rainTreeTransforms.length);
  rainCanopies.castShadow = true;
  rainCanopies.receiveShadow = true;

  const treeShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const treeShadows = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(10.5, 10.5),
    treeShadowMat,
    rainTreeTransforms.length
  );

  rainTreeTransforms.forEach((tr, idx) => {
    dummy.position.set(tr.x, -0.05, tr.z);
    dummy.scale.setScalar(tr.scale);
    dummy.rotation.set(0, tr.rot, 0);
    dummy.updateMatrix();
    rainSkels.setMatrixAt(idx, dummy.matrix);
    rainCanopies.setMatrixAt(idx, dummy.matrix);

    // Subtle organic hue variation across trees
    color.setHSL(0.28 + (rand() - 0.5) * 0.05, 0.35 + rand() * 0.14, 0.44 + rand() * 0.12);
    rainCanopies.setColorAt(idx, color);

    dummy.position.set(tr.x, 0.03, tr.z);
    dummy.scale.setScalar(tr.scale);
    dummy.rotation.set(-Math.PI / 2, tr.rot, 0);
    dummy.updateMatrix();
    treeShadows.setMatrixAt(idx, dummy.matrix);
  });
  worldGroup.add(rainSkels, rainCanopies, treeShadows);

  /* ------------------------------------------------------------------------
     2. Curved Ring-Scarred Sri Lankan Coconut Palms (95 trees)
     ------------------------------------------------------------------------ */
  const palmBarkSet = createPalmBarkSet();
  const palmTrunkMat = new THREE.MeshStandardMaterial({
    map: palmBarkSet.map,
    normalMap: palmBarkSet.normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughness: 0.90,
  });

  const palmFrondTex = createPalmFrondTexture();
  const frondMat = new THREE.MeshStandardMaterial({
    map: palmFrondTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.68,
  });
  attachWindSway(frondMat, 0.22, 1.65, false);

  const thambiliMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.42,
  });

  const { geometry: palmTrunkGeo, topOffset } = buildCurvedPalmTrunk();
  const frondGeo = buildFeatheredFrondGeometry();

  const palmData = [];
  for (let i = 0; i < 92; i++) {
    const t = i / 92;
    const pt = roadCurve.getPointAt(t);
    const tangent = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    if (Math.abs(t - 0.878) < 0.035) continue;

    // Inland tropical palms along city side (coastal side has dedicated leaning beach palms)
    const dist = 14.8 + rand() * 32;
    const pos = pt.clone().addScaledVector(right, -dist);
    palmData.push({
      x: pos.x,
      z: pos.z,
      scale: 0.85 + rand() * 0.45,
      rot: rand() * Math.PI * 2,
    });
  }

  const frondsPerPalm = 12;
  const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmData.length);
  palmTrunks.castShadow = true;

  const palmFronds = new THREE.InstancedMesh(frondGeo, frondMat, palmData.length * frondsPerPalm);
  palmFronds.castShadow = true;

  const coconuts = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.16, 8, 6),
    thambiliMat,
    palmData.length * 4
  );

  const worldTop = new THREE.Vector3();
  palmData.forEach((p, idx) => {
    dummy.position.set(p.x, -0.05, p.z);
    dummy.scale.setScalar(p.scale);
    dummy.rotation.set(0, p.rot, 0);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(idx, dummy.matrix);

    worldTop.copy(topOffset).multiplyScalar(p.scale).applyAxisAngle(up, p.rot);
    const tx = p.x + worldTop.x;
    const ty = -0.05 + worldTop.y;
    const tz = p.z + worldTop.z;

    for (let c = 0; c < 4; c++) {
      const ca = p.rot + (c / 4) * Math.PI * 2;
      dummy.position.set(tx + Math.cos(ca) * 0.24, ty - 0.25, tz + Math.sin(ca) * 0.24);
      dummy.scale.set(1, 1.18, 1);
      dummy.rotation.set(0, ca, 0);
      dummy.updateMatrix();
      coconuts.setMatrixAt(idx * 4 + c, dummy.matrix);
    }

    for (let f = 0; f < frondsPerPalm; f++) {
      const isUpper = f < 5;
      const yaw = p.rot + (f / frondsPerPalm) * Math.PI * 2 + (isUpper ? 0.3 : 0);
      const pitch = isUpper ? -0.32 + (f % 2) * 0.08 : 0.14 + (f % 3) * 0.08;
      dummy.position.set(tx, ty, tz);
      dummy.scale.setScalar(p.scale * (isUpper ? 0.84 : 1.05));
      dummy.rotation.set(pitch, yaw, ((f % 3) - 1) * 0.12);
      dummy.updateMatrix();
      palmFronds.setMatrixAt(idx * frondsPerPalm + f, dummy.matrix);
    }
  });
  worldGroup.add(palmTrunks, palmFronds, coconuts);

  /* ------------------------------------------------------------------------
     3. 3,000+ Instanced Tropical Roadside Grass Tufts & Wild Scrub
     ------------------------------------------------------------------------ */
  const grassTex = createGrassTuftTexture();
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });
  attachWindSway(grassMat, 0.16, 2.25, true);
  const grassGeo = buildGrassTuftGeometry();
  const grassCount = 2600;
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  grassMesh.receiveShadow = true;

  let gIdx = 0;
  for (let i = 0; i < grassCount; i++) {
    const t = rand();
    const pt = roadCurve.getPointAt(t);
    const tangent = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();

    // Keep Makumbura station pavers & Fort station clean, and keep grass strictly on inland side (-1)
    if (t < 0.052 || t > 0.952 || Math.abs(t - 0.878) < 0.035) continue;

    const offset = 8.8 + Math.pow(rand(), 1.5) * 38;
    const pos = pt.clone().addScaledVector(right, -offset);

    dummy.position.set(pos.x, -0.02, pos.z);
    const sc = 0.55 + rand() * 0.95;
    dummy.scale.set(sc, sc * (0.75 + rand() * 0.65), sc);
    dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIdx, dummy.matrix);

    color.setHSL(0.24 + (rand() - 0.5) * 0.07, 0.32 + rand() * 0.18, 0.45 + rand() * 0.16);
    grassMesh.setColorAt(gIdx, color);
    gIdx++;
  }
  grassMesh.count = gIdx;
  worldGroup.add(grassMesh);

  /* ------------------------------------------------------------------------
     4. 1,600+ Instanced Roadside Laterite Stones & Gravel Pebbles
     ------------------------------------------------------------------------ */
  const rockGeo = buildRockPebbleGeometry();
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
  });
  const rockCount = 1500;
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;

  let rIdx = 0;
  for (let i = 0; i < rockCount; i++) {
    const t = rand();
    const pt = roadCurve.getPointAt(t);
    const tangent = roadCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    if (t < 0.052 || t > 0.952) continue;

    const offset = 8.4 + Math.pow(rand(), 1.8) * 18;
    const pos = pt.clone().addScaledVector(right, -offset);
    const sc = 0.35 + rand() * 1.15;

    dummy.position.set(pos.x, sc * 0.04, pos.z);
    dummy.scale.set(sc * (0.8 + rand() * 0.5), sc * 0.65, sc * (0.8 + rand() * 0.5));
    dummy.rotation.set(rand() * 3, rand() * 6, rand() * 3);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(rIdx, dummy.matrix);

    // Warm laterite, grey granite, and dark basalt stones
    const hue = rand() > 0.45 ? 0.07 : 0.6;
    const sat = hue < 0.2 ? 0.28 : 0.06;
    color.setHSL(hue, sat, 0.26 + rand() * 0.24);
    rockMesh.setColorAt(rIdx, color);
    rIdx++;
  }
  rockMesh.count = rIdx;
  worldGroup.add(rockMesh);

  return {
    setLighting(mode, sunDir) {
      if (sunDir) windUniforms.uSunDir.value.copy(sunDir).normalize();
      if (mode === 'night') {
        windUniforms.uTransColor.value.setHex(0x284e68);
        windUniforms.uTransPower.value = 0.10;
      } else if (mode === 'sun') {
        windUniforms.uTransColor.value.setHex(0x92e34b);
        windUniforms.uTransPower.value = 0.58;
      } else {
        windUniforms.uTransColor.value.setHex(0xffb554);
        windUniforms.uTransPower.value = 0.72;
      }
    },
    update(dt, windStrength = 1.0) {
      windUniforms.uWindTime.value += dt;
      windUniforms.uWindStrength.value = THREE.MathUtils.lerp(
        windUniforms.uWindStrength.value,
        windStrength,
        Math.min(1, dt * 2.5)
      );
    },
  };
}
