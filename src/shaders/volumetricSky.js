import * as THREE from 'three';

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uCloudLitColor;
  uniform vec3 uCloudShadowColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uCloudCover;
  uniform float uStarAmount;

  varying vec3 vDir;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);
    vec3 sunDir = normalize(uSunDir);
    float elev = clamp(dir.y, 0.0, 1.0);

    // Rich 3-stop atmospheric sky scattering gradient
    vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, elev));
    sky = mix(sky, uZenithColor, smoothstep(0.18, 0.78, elev));

    // Mie solar forward scattering halo + balanced crisp sun disc (no harsh white washout)
    float sunDot = max(dot(dir, sunDir), 0.0);
    sky += uSunColor * pow(sunDot, 7.0) * 0.28;
    sky += uSunColor * pow(sunDot, 44.0) * 0.34;
    sky += uSunColor * smoothstep(0.9985, 0.9996, sunDot) * 0.85;

    // Dual-layer perspective-projected volumetric tropical cumulus & sunset cirrus clouds
    if (dir.y > 0.006) {
      vec2 cloudUV = dir.xz / (dir.y + 0.13);
      // Lower puffy tropical cumulus bank
      vec2 stretchedUV = vec2(cloudUV.x * 0.72 + uTime * 0.007, cloudUV.y * 1.20 - uTime * 0.004);
      float n1 = fbm(stretchedUV * 0.85);
      float n2 = fbm(stretchedUV * 2.25 + vec2(n1 * 0.68, -n1 * 0.48));
      float density = smoothstep(1.0 - uCloudCover, 0.86, n1 * 0.66 + n2 * 0.44);

      // Upper delicate high-altitude wispy golden cirrus streaks
      vec2 cirrusUV = vec2(cloudUV.x * 0.35 + uTime * 0.004, cloudUV.y * 2.4 - uTime * 0.002);
      float cirrus = smoothstep(0.56, 0.84, fbm(cirrusUV * 1.45)) * 0.42;

      // Directional self-shadowing sample toward sun for glowing coral/gold silver-lining rims
      vec2 sunStep = sunDir.xz * 0.14;
      float nSun = fbm((stretchedUV + sunStep) * 0.85);
      float litFactor = clamp((density - nSun * 0.78) * 2.35 + 0.50 + pow(sunDot, 3.8) * 0.65, 0.0, 1.0);

      vec3 cloudCol = mix(uCloudShadowColor, uCloudLitColor, litFactor);
      // Warm silver-lining edge glow near the sun disc
      cloudCol += uSunColor * pow(sunDot, 16.0) * (1.0 - density * 0.55) * 0.55;

      // Horizon atmospheric aerial perspective fade
      float horizonFade = smoothstep(0.008, 0.13, dir.y);
      sky = mix(sky, mix(uCloudLitColor, uSunColor, 0.35), cirrus * horizonFade * 0.65);
      sky = mix(sky, cloudCol, density * horizonFade * 0.94);
    }

    // Subtle night pinpoint stars
    if (uStarAmount > 0.01 && dir.y > 0.08) {
      vec2 starGrid = floor(dir.xz / (dir.y + 0.35) * 190.0);
      float s = hash(starGrid);
      if (s > 0.9965) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + s * 100.0);
        sky += vec3(0.85, 0.92, 1.0) * uStarAmount * twinkle * smoothstep(0.08, 0.35, dir.y);
      }
    }

    // Ground bounce hemisphere below horizon so PMREM lower half reflects warm earth/asphalt
    if (dir.y < 0.0) {
      vec3 groundBounce = mix(uHorizonColor * 0.45, uZenithColor * 0.22, clamp(-dir.y * 3.0, 0.0, 1.0));
      sky = mix(sky, groundBounce, smoothstep(0.0, -0.18, dir.y));
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

const PRESETS = {
  golden: {
    zenith: 0x24235a,
    mid: 0xb84c76,
    horizon: 0xffa654,
    sun: 0xffd584,
    cloudLit: 0xffb870,
    cloudShadow: 0x482f62,
    sunDir: new THREE.Vector3(0.74, 0.19, 0.64).normalize(),
    cloudCover: 0.64,
    stars: 0.0,
  },
  sun: {
    zenith: 0x1656c4,
    mid: 0x4892e8,
    horizon: 0xcbe6ff,
    sun: 0xfff8e6,
    cloudLit: 0xfdfeff,
    cloudShadow: 0x8aaad0,
    sunDir: new THREE.Vector3(0.46, 0.62, 0.64).normalize(),
    cloudCover: 0.54,
    stars: 0.0,
  },
  night: {
    zenith: 0x040814,
    mid: 0x0a162e,
    horizon: 0x162b4d,
    sun: 0x7cb8ff,
    cloudLit: 0x243e68,
    cloudShadow: 0x091122,
    sunDir: new THREE.Vector3(0.45, 0.24, 0.86).normalize(),
    cloudCover: 0.46,
    stars: 0.95,
  },
};

function makeUniforms() {
  return {
    uZenithColor: { value: new THREE.Color(PRESETS.golden.zenith) },
    uMidColor: { value: new THREE.Color(PRESETS.golden.mid) },
    uHorizonColor: { value: new THREE.Color(PRESETS.golden.horizon) },
    uSunColor: { value: new THREE.Color(PRESETS.golden.sun) },
    uCloudLitColor: { value: new THREE.Color(PRESETS.golden.cloudLit) },
    uCloudShadowColor: { value: new THREE.Color(PRESETS.golden.cloudShadow) },
    uSunDir: { value: PRESETS.golden.sunDir.clone() },
    uTime: { value: 0 },
    uCloudCover: { value: PRESETS.golden.cloudCover },
    uStarAmount: { value: PRESETS.golden.stars },
  };
}

function applyPresetToUniforms(u, p) {
  u.uZenithColor.value.setHex(p.zenith);
  u.uMidColor.value.setHex(p.mid);
  u.uHorizonColor.value.setHex(p.horizon);
  u.uSunColor.value.setHex(p.sun);
  u.uCloudLitColor.value.setHex(p.cloudLit);
  u.uCloudShadowColor.value.setHex(p.cloudShadow);
  u.uSunDir.value.copy(p.sunDir);
  u.uCloudCover.value = p.cloudCover;
  u.uStarAmount.value = p.stars;
}

export function createVolumetricSky(scene, renderer) {
  const uniforms = makeUniforms();
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1480, 48, 28), mat);
  scene.add(mesh);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envCache = {};
  let activePreset = PRESETS.golden;

  const setMode = (mode) => {
    const p = PRESETS[mode] || PRESETS.golden;
    activePreset = p;
    applyPresetToUniforms(uniforms, p);

    if (!envCache[mode]) {
      const envScene = new THREE.Scene();
      const envU = makeUniforms();
      applyPresetToUniforms(envU, p);
      const envMesh = new THREE.Mesh(
        new THREE.SphereGeometry(50, 32, 16),
        new THREE.ShaderMaterial({
          uniforms: envU,
          vertexShader: SKY_VERT,
          fragmentShader: SKY_FRAG,
          side: THREE.BackSide,
        })
      );
      envScene.add(envMesh);
      envCache[mode] = pmrem.fromScene(envScene, 0.03).texture;
      envMesh.geometry.dispose();
      envMesh.material.dispose();
    }

    scene.environment = envCache[mode];
    scene.environmentIntensity = mode === 'night' ? 0.48 : mode === 'sun' ? 0.68 : 0.78;
  };

  setMode('golden');

  const update = (dt, centerPos) => {
    uniforms.uTime.value += dt;
    if (centerPos) {
      mesh.position.set(centerPos.x, 0, centerPos.z);
    }
  };

  return {
    mesh,
    setMode,
    update,
    getSunDirection: () => activePreset.sunDir.clone(),
  };
}
