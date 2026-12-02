import * as THREE from 'three';

function hash2(ix, iy, seed = 1337) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

/**
 * Tileable 2D value noise over integer period `period`.
 */
export function tileableNoise2D(x, y, period, seed = 1337) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;

  const u = smoothstep(xf);
  const v = smoothstep(yf);

  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);

  const x1Lerp = a + (b - a) * u;
  const x2Lerp = c + (d - c) * u;
  return x1Lerp + (x2Lerp - x1Lerp) * v;
}

/**
 * Tileable multi-octave Fractal Brownian Motion in [0, 1].
 */
export function fbm2D(u, v, baseFreq = 6, octaves = 4, seed = 1337) {
  let value = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;

  for (let o = 0; o < octaves; o++) {
    value += tileableNoise2D(u * freq, v * freq, freq, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / norm;
}

/**
 * Tileable Voronoi cellular distance for pebbles, stones, and gravel grit.
 * Returns { f1, edge } in [0, 1].
 */
export function voronoi2D(u, v, cells = 12, seed = 4201) {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);

  let minD1 = 9;
  let minD2 = 9;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const wx = ((cx % cells) + cells) % cells;
      const wy = ((cy % cells) + cells) % cells;
      const px = cx + 0.12 + hash2(wx, wy, seed) * 0.76;
      const py = cy + 0.12 + hash2(wx, wy, seed + 53) * 0.76;
      const dist = Math.hypot(px - x, py - y);
      if (dist < minD1) {
        minD2 = minD1;
        minD1 = dist;
      } else if (dist < minD2) {
        minD2 = dist;
      }
    }
  }

  return {
    f1: Math.min(1, minD1),
    edge: Math.min(1, Math.max(0, minD2 - minD1)),
  };
}

/**
 * Converts a Float32Array heightfield (size x size, values in [0, 1]) into a
 * tileable tangent-space THREE.DataTexture NormalMap via Sobel operator.
 */
export function heightToNormalTexture(heightData, size, strength = 2.6, repeatX = 1, repeatY = 1) {
  const rgba = new Uint8Array(size * size * 4);
  const at = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      rgba[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      rgba[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      rgba[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a Float32Array scalar map (size x size, values in [0, 1]) into a linear DataTexture (roughnessMap/aoMap).
 */
export function scalarToLinearTexture(data, size, repeatX = 1, repeatY = 1) {
  const rgba = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, Math.round(data[i] * 255)));
    rgba[i * 4] = v;
    rgba[i * 4 + 1] = v;
    rgba[i * 4 + 2] = v;
    rgba[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
