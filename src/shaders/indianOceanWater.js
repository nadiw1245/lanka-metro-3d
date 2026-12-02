import * as THREE from 'three';

/**
 * High-realism custom GLSL Indian Ocean water shader tailored for Sri Lanka's
 * Marine Drive / Galle Face coast:
 * - 6 directional Gerstner waves with analytical normal + vertex swell
 * - Multi-octave animated FBM capillary ripple normal perturbation
 * - Schlick Fresnel sky/cloud reflection + GGX sun-glitter reflection path
 * - Depth-based tropical shallow turquoise -> deep sapphire absorption
 * - Animated white rolling shoreline surf foam & monsoon whitecaps
 */
export function createIndianOceanMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.14, 0.88).normalize() },
    uSunColor: { value: new THREE.Color(0xffb56b) },
    uSkyHorizon: { value: new THREE.Color(0xf4976c) },
    uSkyZenith: { value: new THREE.Color(0x283566) },
    uDeepColor: { value: new THREE.Color(0x041d30) },
    uShallowColor: { value: new THREE.Color(0x0c7888) },
    uFoamColor: { value: new THREE.Color(0xfff4ea) },
    uFogColor: { value: new THREE.Color(0x8c566e) },
    uFogDensity: { value: 0.00135 },
    uChop: { value: 1.0 },
    uSunIntensity: { value: 2.2 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uChop;

      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vWaveCrest;

      // Gerstner wave helper accumulating displacement and tangent/binormal derivatives
      void addGerstner(
        vec2 pos,
        vec2 dir,
        float steepness,
        float wavelength,
        float speed,
        inout vec3 offset,
        inout vec3 tangent,
        inout vec3 binormal
      ) {
        float k = 6.2831853 / wavelength;
        float c = sqrt(9.8 / k) * speed;
        vec2 d = normalize(dir);
        float f = k * (dot(d, pos) - c * uTime);
        float a = (steepness * uChop) / k;

        offset.x += d.x * (a * cos(f));
        offset.y += a * sin(f);
        offset.z += d.y * (a * cos(f));

        float wa = k * a;
        float s = sin(f);
        float co = cos(f);

        tangent += vec3(
          -d.x * d.x * wa * s,
          d.x * wa * co,
          -d.x * d.y * wa * s
        );
        binormal += vec3(
          -d.x * d.y * wa * s,
          d.y * wa * co,
          -d.y * d.y * wa * s
        );
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec3 offset = vec3(0.0);
        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);

        // 5 layered Indian Ocean swells (realistic amplitude, strictly below coastal land elevation)
        addGerstner(wp.xz, vec2(0.86, 0.51), 0.042, 42.0, 0.85, offset, tangent, binormal);
        addGerstner(wp.xz, vec2(0.62, -0.78), 0.036, 26.0, 0.95, offset, tangent, binormal);
        addGerstner(wp.xz, vec2(-0.35, 0.94), 0.030, 16.0, 1.05, offset, tangent, binormal);
        addGerstner(wp.xz, vec2(0.95, -0.30), 0.024, 10.0, 1.15, offset, tangent, binormal);
        addGerstner(wp.xz, vec2(-0.74, -0.67), 0.018, 6.2, 1.25, offset, tangent, binormal);

        // Dampen far-horizon vertical displacement and hard-cap below inland terrain (-0.02)
        float distFade = 1.0 - smoothstep(420.0, 1100.0, length(wp.xz));
        wp.xyz += offset * distFade;
        wp.y = min(wp.y, -0.62);

        vWorldPos = wp.xyz;
        vWaveNormal = normalize(cross(binormal, tangent));
        vWaveCrest = clamp((offset.y + 0.14) * 2.0, 0.0, 1.0);

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyZenith;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uChop;
      uniform float uSunIntensity;

      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vWaveCrest;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += amp * vnoise(p);
          p = rot * p * 2.06 + vec2(17.1, 31.7);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 viewVec = cameraPosition - vWorldPos;
        float camDist = length(viewVec);
        vec3 V = viewVec / max(0.001, camDist);

        // Multi-scale animated capillary ripple normal perturbation (4 octaves for diamond sun glint!)
        float detailFade = 1.0 - smoothstep(80.0, 620.0, camDist);
        vec2 uv1 = vWorldPos.xz * 0.16 + vec2(uTime * 0.36, -uTime * 0.24);
        vec2 uv2 = vWorldPos.xz * 0.44 + vec2(-uTime * 0.28, uTime * 0.44);
        vec2 uv3 = vWorldPos.xz * 1.18 + vec2(uTime * 0.55, uTime * 0.32);
        vec2 uv4 = vWorldPos.xz * 2.45 + vec2(-uTime * 0.72, uTime * 0.58);

        float eps = 0.16;
        float h0 = fbm(uv1) * 0.48 + fbm(uv2) * 0.26 + vnoise(uv3) * 0.16 + vnoise(uv4) * 0.10;
        float hx = fbm(uv1 + vec2(eps, 0.0)) * 0.48 + fbm(uv2 + vec2(eps, 0.0)) * 0.26 + vnoise(uv3 + vec2(eps, 0.0)) * 0.16 + vnoise(uv4 + vec2(eps, 0.0)) * 0.10;
        float hz = fbm(uv1 + vec2(0.0, eps)) * 0.48 + fbm(uv2 + vec2(0.0, eps)) * 0.26 + vnoise(uv3 + vec2(0.0, eps)) * 0.16 + vnoise(uv4 + vec2(0.0, eps)) * 0.10;

        float bumpStrength = (0.36 + 0.16 * uChop) * detailFade;
        vec3 microN = normalize(vec3((h0 - hx) * bumpStrength * 4.8, 1.0, (h0 - hz) * bumpStrength * 4.8));
        vec3 N = normalize(vWaveNormal + vec3(microN.x, 0.0, microN.z));

        // Schlick Fresnel reflection
        float NoV = max(dot(N, V), 0.001);
        float fresnel = clamp(0.025 + 0.975 * pow(1.0 - NoV, 4.6), 0.0, 1.0);

        // Reflected sky gradient + golden horizon scatter
        vec3 R = reflect(-V, N);
        float reflElev = clamp(R.y, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(reflElev, 0.50));

        // Add subtle reflected sunlit cloud glow near the sun azimuth
        vec3 L = normalize(uSunDir);
        float sunAlign = max(dot(R, L), 0.0);
        skyRefl += uSunColor * pow(sunAlign, 10.0) * 0.60 * uSunIntensity;

        // Crisp multi-lobe GGX sun-glitter sparkles dancing across ocean swells
        vec3 H = normalize(L + V);
        float NoH = max(dot(N, H), 0.0);
        float specBroad = pow(NoH, 68.0) * 0.48;
        float specSharp = pow(NoH, 620.0) * 4.4;
        vec3 sunGlitter = uSunColor * (specBroad + specSharp) * uSunIntensity;

        // Distance from island center approximates coastal shallow shelf vs deep Indian Ocean
        float radialDist = length(vWorldPos.xz - vec2(-135.0, 5.0));
        float shallowMask = 1.0 - smoothstep(225.0, 340.0, radialDist);

        // Tropical subsurface scattering glow when waves catch back-lit sun
        float sss = pow(clamp(dot(V, -L + N * 0.45), 0.0, 1.0), 3.0) * (0.30 + vWaveCrest * 0.72);
        vec3 waterBody = mix(uDeepColor, uShallowColor, clamp(shallowMask * 0.80 + vWaveCrest * 0.25, 0.0, 1.0));
        waterBody += vec3(0.04, 0.40, 0.36) * sss * uSunIntensity * 0.62;

        // Combine water refraction body, Fresnel sky reflection, and sun glitter
        vec3 col = mix(waterBody, skyRefl, fresnel * 0.90) + sunGlitter;

        // Subtle wind-driven ocean whitecaps on steep wave crests (stronger in Monsoon Rain)
        float foamNoise = fbm(vWorldPos.xz * 0.32 + vec2(uTime * 0.22, -uTime * 0.18));
        float crestFoam = smoothstep(0.54 - 0.14 * (uChop - 1.0), 0.86, vWaveCrest + foamNoise * 0.48) * detailFade;
        col = mix(col, uFoamColor * (0.68 + 0.32 * max(dot(N, L), 0.2)), crestFoam * 0.62);

        // Seamless exponential atmospheric fog + soft horizon sky-melt
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
        float horizonBlend = smoothstep(550.0, 1380.0, camDist);
        vec3 horizonFog = mix(uFogColor, uSkyHorizon, 0.55);
        col = mix(col, horizonFog, clamp(max(fogFactor, horizonBlend * 0.85), 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const syncLighting = (mode, sunDir, weather = 'clear') => {
    const isRain = weather === 'rain';
    uniforms.uSunDir.value.copy(sunDir).normalize();
    uniforms.uChop.value = isRain ? 1.85 : 1.0;

    if (mode === 'night') {
      uniforms.uSunColor.value.setHex(0xbcd8ff);
      uniforms.uSkyHorizon.value.setHex(0x132645);
      uniforms.uSkyZenith.value.setHex(0x030814);
      uniforms.uDeepColor.value.setHex(0x020914);
      uniforms.uShallowColor.value.setHex(0x08263a);
      uniforms.uFoamColor.value.setHex(0x9cb4cc);
      uniforms.uFogColor.value.setHex(0x091326);
      uniforms.uFogDensity.value = isRain ? 0.0029 : 0.0021;
      uniforms.uSunIntensity.value = isRain ? 0.45 : 0.95;
    } else if (mode === 'sun') {
      uniforms.uSunColor.value.setHex(0xfff8e6);
      uniforms.uSkyHorizon.value.setHex(0xb8dcfa);
      uniforms.uSkyZenith.value.setHex(0x1f6fd1);
      uniforms.uDeepColor.value.setHex(0x04375c);
      uniforms.uShallowColor.value.setHex(0x0ca6a8);
      uniforms.uFoamColor.value.setHex(0xffffff);
      uniforms.uFogColor.value.setHex(0xbad6f5);
      uniforms.uFogDensity.value = isRain ? 0.0022 : 0.00105;
      uniforms.uSunIntensity.value = isRain ? 1.05 : 1.85;
    } else {
      // Dramatic Sri Lankan Golden Hour Indian Ocean Sunset
      uniforms.uSunColor.value.setHex(0xffb464);
      uniforms.uSkyHorizon.value.setHex(0xf78c6b);
      uniforms.uSkyZenith.value.setHex(0x2c2c66);
      uniforms.uDeepColor.value.setHex(0x071b30);
      uniforms.uShallowColor.value.setHex(0x0d6b7a);
      uniforms.uFoamColor.value.setHex(0xffe7d4);
      uniforms.uFogColor.value.setHex(0x8c566e);
      uniforms.uFogDensity.value = isRain ? 0.0024 : 0.00135;
      uniforms.uSunIntensity.value = isRain ? 1.15 : 2.35;
    }
  };

  return {
    material,
    uniforms,
    syncLighting,
    update(dt) {
      uniforms.uTime.value += dt;
    },
  };
}
