import * as THREE from 'three';

/**
 * Film-grade perceptual sRGB post-ACES optical finishing pass:
 * - Subtle edge-aware local micro-clarity (crispness on asphalt, bark, bodywork)
 * - Micro optical radial chromatic aberration (barely conscious real lens depth)
 * - Soft highlight warm film halation
 * - Balanced warm-highlight / cool-shadow photographic split-toning & S-curve
 * - Optical corner vignette & ultra-fine 35mm cinema grain
 */
export const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1440, 900) },
    uVignette: { value: 0.20 },
    uGrain: { value: 0.011 },
    uWarmth: { value: 0.055 },
    uClarity: { value: 0.24 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uWarmth;
    uniform float uClarity;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float distSq = dot(centered, centered);
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));

      // Subtle optical lens radial chromatic dispersion near frame edges
      vec2 caShift = centered * distSq * 0.0024;
      float r = texture2D(tDiffuse, vUv + caShift).r;
      vec4 centerSample = texture2D(tDiffuse, vUv);
      float g = centerSample.g;
      float b = texture2D(tDiffuse, vUv - caShift).b;
      vec3 col = vec3(r, g, b);

      // Gentle unsharp micro-clarity (brings out tarmac grit, bus panel crispness, palm detail)
      vec3 blur = (
        texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb +
        texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb
      ) * 0.25;
      vec3 detail = clamp(col - blur, vec3(-0.08), vec3(0.08));
      col += detail * uClarity;

      // Subtle warm photographic halation glow on bright specular highlights
      float blurLuma = dot(blur, vec3(0.2126, 0.7152, 0.0722));
      float halation = smoothstep(0.76, 1.0, blurLuma);
      col += vec3(1.0, 0.52, 0.26) * halation * (0.04 + uWarmth * 0.45);

      // Photographic warm-highlight / cool-shadow split toning
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.95, 0.97, 1.04);
      vec3 hiTint = vec3(1.0 + uWarmth, 1.0 + uWarmth * 0.32, 1.0 - uWarmth * 0.38);
      col *= mix(shadowTint, hiTint, smoothstep(0.16, 0.86, luma));

      // Gentle filmic S-curve micro-contrast & natural vibrance (protects highlights & deep shadows)
      vec3 scurve = col * col * (3.0 - 2.0 * col);
      col = mix(col, scurve, 0.14);
      float avg = (col.r + col.g + col.b) / 3.0;
      float satBoost = 1.08 - 0.08 * smoothstep(0.5, 1.0, luma);
      col = mix(vec3(avg), col, satBoost);

      // Subtle natural optical lens vignette
      col *= 1.0 - distSq * uVignette * 2.0;

      // Ultra-fine 35mm cinema grain (stronger in midtones, quiet in clipped sky)
      float grainMask = 1.0 - smoothstep(0.7, 1.0, luma) * 0.65;
      float grain = (rand(vUv * 640.0 + fract(uTime * 1.3)) - 0.5) * uGrain * grainMask;
      col = clamp(col + grain, 0.0, 1.0);

      gl_FragColor = vec4(col, centerSample.a);
    }
  `,
};
