import * as THREE from 'three';
import {
  fbm2D,
  heightToNormalTexture,
  scalarToLinearTexture,
  voronoi2D,
} from './pbrNoise.js';

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/* --------------------------------------------------------------------------
   Bus Livery, LEDs, Cockpit & Interior Textures
   -------------------------------------------------------------------------- */
export function createLiverySideTexture({ isLeftSide = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const panelGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  panelGrad.addColorStop(0, '#F7F9FC');
  panelGrad.addColorStop(0.82, '#ECF0F6');
  panelGrad.addColorStop(1, '#CFD8E3');
  ctx.fillStyle = panelGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle realistic road dust near bottom skirt & panel seams
  const dust = ctx.createLinearGradient(0, canvas.height * 0.72, 0, canvas.height);
  dust.addColorStop(0, 'rgba(65, 55, 45, 0)');
  dust.addColorStop(1, 'rgba(65, 55, 45, 0.16)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, canvas.height * 0.72, canvas.width, canvas.height * 0.28);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.10)';
  ctx.fillRect(0, 8, canvas.width, 2);
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);
  for (let px = 170; px < canvas.width; px += 170) {
    ctx.fillRect(px, 10, 1.5, canvas.height - 24);
  }

  ctx.save();
  if (!isLeftSide) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  ctx.fillStyle = '#D61C2B';
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.84, 0);
  ctx.lineTo(canvas.width, 0);
  ctx.lineTo(canvas.width, canvas.height);
  ctx.lineTo(canvas.width * 0.78, canvas.height);
  ctx.closePath();
  ctx.fill();

  const wedge = ctx.createLinearGradient(canvas.width * 0.08, 0, canvas.width * 0.36, 0);
  wedge.addColorStop(0, 'rgba(214, 28, 43, 0.28)');
  wedge.addColorStop(1, 'rgba(214, 28, 43, 0)');
  ctx.fillStyle = wedge;
  ctx.beginPath();
  ctx.moveTo(0, canvas.height * 0.35);
  ctx.lineTo(canvas.width * 0.35, canvas.height * 0.55);
  ctx.lineTo(canvas.width * 0.22, canvas.height);
  ctx.lineTo(0, canvas.height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D61C2B';
  for (let i = 0; i < 3; i++) {
    const bx = 26 + i * 24;
    ctx.beginPath();
    ctx.moveTo(bx, 18);
    ctx.lineTo(bx + 44, 18);
    ctx.lineTo(bx + 28, 44);
    ctx.lineTo(bx - 16, 44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#D61C2B';
  ctx.textAlign = 'center';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('L A N K A', canvas.width * 0.5, 92);

  ctx.font = 'italic 800 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('METRO', canvas.width * 0.5, 146);

  ctx.fillStyle = '#F3F5F8';
  ctx.fillRect(canvas.width * 0.36, 114, 14, 6);
  ctx.fillRect(canvas.width * 0.35, 128, 18, 6);

  ctx.fillStyle = '#D61C2B';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('T R A N S I T', canvas.width * 0.5, 178);
  ctx.restore();

  return finalizeTexture(canvas);
}

export function createLedMatrixTexture(initialTop = '138 COLOMBO FORT', initialBottom = 'VIA MAKUMBURA MMC') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const texture = finalizeTexture(canvas);

  const update = (topText, bottomText = '', isAlert = false) => {
    ctx.fillStyle = '#06080C';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let y = 4; y < canvas.height; y += 8) {
      for (let x = 4; x < canvas.width; x += 8) {
        ctx.fillRect(x, y, 3, 3);
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = isAlert ? '#FF9F1C' : '#FF3B30';
    ctx.shadowBlur = 14;
    ctx.fillStyle = isAlert ? '#FFB829' : '#FF5342';

    if (bottomText) {
      ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(topText, canvas.width * 0.5, 42, 480);
      ctx.font = '700 23px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#FFA447';
      ctx.fillText(bottomText, canvas.width * 0.5, 92, 480);
    } else {
      ctx.font = '800 42px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(topText, canvas.width * 0.5, 64, 480);
    }
    ctx.shadowBlur = 0;
    texture.needsUpdate = true;
  };

  update(initialTop, initialBottom, false);
  return { texture, update };
}

export function createDashClusterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = finalizeTexture(canvas);

  const update = (
    speedKmh = 0,
    doorsOpen = true,
    nextStop = 'Kottawa',
    opts = {}
  ) => {
    const {
      gear = 'D',
      leftBlink = false,
      rightBlink = false,
      headlightMode = 1,
      handbrake = false,
      wiperMode = 0,
    } = opts;

    ctx.fillStyle = '#060D18';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(117, 163, 255, 0.34)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 240);

    // Top indicator strip: Left arrow, Headlights, Wiper, Handbrake, Right arrow
    ctx.fillStyle = leftBlink ? '#22C55E' : 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.moveTo(28, 34);
    ctx.lineTo(48, 22);
    ctx.lineTo(48, 46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rightBlink ? '#22C55E' : 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.moveTo(484, 34);
    ctx.lineTo(464, 22);
    ctx.lineTo(464, 46);
    ctx.closePath();
    ctx.fill();

    ctx.font = '700 16px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = headlightMode === 2 ? '#38BDF8' : headlightMode === 1 ? '#34D399' : '#475569';
    ctx.fillText(headlightMode === 2 ? 'HIGH BEAM' : headlightMode === 1 ? 'LOW BEAM' : 'LIGHTS OFF', 142, 39);

    ctx.fillStyle = wiperMode > 0 ? '#60A5FA' : '#475569';
    ctx.fillText(wiperMode === 2 ? 'WIPER HI' : wiperMode === 1 ? 'WIPER LO' : 'WIPER OFF', 260, 39);

    ctx.fillStyle = handbrake ? '#F87171' : '#475569';
    ctx.fillText(handbrake ? '(P) PARK BRAKE' : 'BRAKE READY', 382, 39);

    const cx = 148;
    const cy = 156;
    const r = 74;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 2.2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();

    const frac = Math.min(1, Math.abs(speedKmh) / 80);
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 0.8 + frac * Math.PI * 1.4);
    ctx.strokeStyle = gear === 'R' ? '#F59E0B' : '#38BDF8';
    ctx.lineWidth = 11;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(String(Math.round(Math.abs(speedKmh))), cx, cy + 8);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 17px "Inter", system-ui, sans-serif';
    ctx.fillText('km/h', cx, cy + 36);

    // Gear PRND strip
    const gears = ['P', 'R', 'N', 'D'];
    gears.forEach((gLabel, gi) => {
      const gx = 264 + gi * 52;
      const active = gLabel === gear;
      ctx.fillStyle = active ? (gLabel === 'R' ? '#F59E0B' : '#0047FF') : 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(gx, 66, 42, 38);
      ctx.fillStyle = active ? '#FFFFFF' : '#94A3B8';
      ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(gLabel, gx + 21, 93);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = doorsOpen ? '#FACC15' : '#34D399';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(doorsOpen ? 'DOORS OPEN  ·  INTERLOCK' : 'DOORS LOCKED  ·  READY', 264, 134);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 17px "Inter", system-ui, sans-serif';
    ctx.fillText('HV Battery 88%', 264, 166);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(264, 178, 206, 12);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(264, 178, 180, 12);

    ctx.fillStyle = '#75A3FF';
    ctx.font = '600 19px "Inter", system-ui, sans-serif';
    ctx.fillText(`Next: ${nextStop}`, 264, 224, 218);

    texture.needsUpdate = true;
  };

  update(0, true, 'Kottawa', { gear: 'P', handbrake: true });
  return { texture, update };
}

export function createFrontPlateTexture(plateText = 'WP NE 5237') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F7F8FA';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1D2430';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const parts = plateText.split(' ');
  if (parts.length >= 3) {
    ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${parts[0]} ${parts[1]}`, 128, 42);
    ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(parts[2], 128, 92);
  } else {
    ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(plateText, 128, 64);
  }

  return finalizeTexture(canvas);
}

export function createRouteCardTexture(topLine = 'MAKUMBURA', bottomLine = 'COLOMBO FORT') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F6F8FB';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#D81B2A';
  ctx.fillRect(0, 0, 256, 22);

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(topLine, 128, 72);
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(bottomLine, 128, 118);

  return finalizeTexture(canvas);
}

export function createAccessBadgeStripTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 84;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 84);
  const centers = [46, 128, 210];
  centers.forEach((cx, i) => {
    ctx.beginPath();
    ctx.arc(cx, 42, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    if (i === 0) {
      ctx.beginPath();
      ctx.arc(cx, 24, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 5, 31, 10, 18);
      ctx.fillRect(cx - 4, 49, 3, 14);
      ctx.fillRect(cx + 1, 49, 3, 14);
    } else if (i === 1) {
      ctx.beginPath();
      ctx.arc(cx - 2, 23, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 2, 48, 12, 0.2, Math.PI * 1.45);
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillRect(cx - 3, 30, 4, 15);
      ctx.fillRect(cx - 3, 41, 13, 4);
    } else {
      ctx.beginPath();
      ctx.arc(cx + 4, 24, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 8, 55, 5, 0, Math.PI * 2);
      ctx.arc(cx + 9, 55, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 12, 36, 24, 11);
    }
  });

  return finalizeTexture(canvas);
}

export function createPurpleSeatSet() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bolster = ctx.createLinearGradient(0, 0, size, 0);
  bolster.addColorStop(0, '#402268');
  bolster.addColorStop(0.18, '#5D3B91');
  bolster.addColorStop(0.5, '#523180');
  bolster.addColorStop(0.82, '#5D3B91');
  bolster.addColorStop(1, '#402268');
  ctx.fillStyle = bolster;
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const weave = ((x >> 1) + (y >> 1)) % 2 === 0 ? 0.65 : 0.35;
      height[y * size + x] = weave;
    }
  }

  for (let y = 0; y < size; y += 6) {
    for (let x = 0; x < size; x += 6) {
      const alt = (x + y) % 12 === 0;
      ctx.fillStyle = alt ? 'rgba(148, 114, 204, 0.22)' : 'rgba(26, 11, 50, 0.22)';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  ctx.strokeStyle = 'rgba(24, 10, 48, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  return {
    map: finalizeTexture(colorCanvas),
    bumpMap: heightToNormalTexture(height, size, 1.5),
  };
}

export function createBusFloorTexture() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  ctx.fillStyle = '#4C545F';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      height[y * size + x] = fbm2D(x / size, y / size, 16, 3, 4099);
    }
  }

  let seed = 4099;
  for (let i = 0; i < 2800; i++) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % size;
    seed = (seed * 16807) % 2147483647;
    const y = seed % size;
    const light = i % 3 === 0;
    ctx.fillStyle = light ? 'rgba(226, 232, 240, 0.34)' : 'rgba(15, 23, 42, 0.28)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(colorCanvas, { repeatX: 2, repeatY: 8 }),
    bumpMap: scalarToLinearTexture(height, size, 2, 8),
  };
}

export function createStopFaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('STOP', 64, 64);

  return finalizeTexture(canvas);
}

export function createNfcScreenTexture(confirmed = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = confirmed ? '#0E7C47' : '#0B2246';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = confirmed ? '#A7F3D0' : '#75A3FF';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let r = 14; r <= 34; r += 10) {
    ctx.beginPath();
    ctx.arc(64, 54, r, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
  }

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.font = '700 18px "Inter", system-ui, sans-serif';
  ctx.fillText(confirmed ? 'PAID OK' : 'TAP NFC', 64, 98);

  return finalizeTexture(canvas);
}

export function createEmergencyStickerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0F7B46';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Emergency Exit', 128, 48);

  return finalizeTexture(canvas);
}

export function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(6, 9, 18, 0.78)');
  grad.addColorStop(0.55, 'rgba(6, 9, 18, 0.42)');
  grad.addColorStop(1, 'rgba(6, 9, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTexture(canvas);
}

/* --------------------------------------------------------------------------
   Ultra-Realistic PBR World Textures (Sobel NormalMap + RoughnessMap + Albedo)
   -------------------------------------------------------------------------- */
function smoothBand(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createRoadAsphaltSet() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  const trackCenters = [0.20, 0.40, 0.60, 0.80];

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Fine crushed-granite bitumen aggregate grain + subtle longitudinal road wear
      const grit = fbm2D(u, v, 56, 3, 9187);
      const fineSpeck = fbm2D(u, v, 112, 2, 3319);
      const macro = fbm2D(u, v, 6, 3, 2711);
      const damp = fbm2D(u, v, 4, 3, 5503);

      let tireTrack = 0;
      for (let ti = 0; ti < trackCenters.length; ti++) {
        const d = Math.abs(u - trackCenters[ti]);
        tireTrack = Math.max(tireTrack, 1 - smoothBand(0.032, 0.095, d));
      }

      // Subtle, realistic damp-sheen patches & worn polished tire tracks (silky bitumen, not lumpy!)
      const puddleBlend = smoothBand(0.62, 0.76, damp) * (1 - smoothBand(0.45, 0.60, macro));
      const baseTone = 52 + grit * 16 + (fineSpeck - 0.5) * 14 + (macro - 0.5) * 10 - tireTrack * 7 - puddleBlend * 11;
      const idx = (y * size + x) * 4;

      img.data[idx] = Math.max(24, Math.min(255, baseTone));
      img.data[idx + 1] = Math.max(26, Math.min(255, baseTone + 2));
      img.data[idx + 2] = Math.max(29, Math.min(255, baseTone + 5));
      img.data[idx + 3] = 255;

      const dryHeight = grit * 0.52 + fineSpeck * 0.48;
      height[y * size + x] = dryHeight * (1 - puddleBlend) + 0.50 * puddleBlend;
      const dryRough = (0.76 + fineSpeck * 0.14) * (1 - tireTrack * 0.22);
      rough[y * size + x] = dryRough * (1 - puddleBlend) + 0.30 * puddleBlend;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Slightly weathered Sri Lankan yellow edge lines & crisp dashed center markers
  ctx.fillStyle = 'rgba(228, 174, 18, 0.90)';
  ctx.fillRect(14, 0, 10, size);
  ctx.fillRect(size - 24, 0, 10, size);

  ctx.fillStyle = 'rgba(236, 240, 245, 0.88)';
  for (let y = 20; y < size; y += 128) {
    ctx.fillRect(size * 0.5 - 5, y, 10, 72);
  }
  ctx.fillStyle = 'rgba(236, 240, 245, 0.58)';
  for (let y = 20; y < size; y += 128) {
    ctx.fillRect(size * 0.25 - 3, y, 6, 56);
    ctx.fillRect(size * 0.75 - 3, y, 6, 56);
  }

  return {
    map: finalizeTexture(canvas, { repeatX: 1, repeatY: 112 }),
    normalMap: heightToNormalTexture(height, size, 0.9, 1, 112),
    roughnessMap: scalarToLinearTexture(rough, size, 1, 112),
  };
}

export function createAsphaltBaySet() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const grit = fbm2D(u, v, 20, 3, 1337);
      const oil = fbm2D(u, v, 4, 3, 8821);
      const tone = 56 + grit * 26 + (oil - 0.5) * 18;
      const idx = (y * size + x) * 4;
      img.data[idx] = tone;
      img.data[idx + 1] = tone + 3;
      img.data[idx + 2] = tone + 7;
      img.data[idx + 3] = 255;

      height[y * size + x] = grit;
      rough[y * size + x] = oil > 0.62 ? 0.34 : 0.80;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Recessed storm drain grates
  [70, 180].forEach((gx) => {
    ctx.fillStyle = '#181E26';
    ctx.fillRect(gx, 22, 24, 14);
    ctx.strokeStyle = '#525B66';
    ctx.lineWidth = 1.5;
    for (let sx = gx + 3; sx < gx + 22; sx += 4) {
      ctx.beginPath();
      ctx.moveTo(sx, 24);
      ctx.lineTo(sx, 34);
      ctx.stroke();
    }
  });

  // Lived-in scuffed yellow diagonal bay markings
  ctx.save();
  ctx.fillStyle = 'rgba(230, 174, 16, 0.86)';
  ctx.fillRect(7, 7, 7, 242);
  ctx.fillRect(242, 7, 7, 242);
  ctx.fillRect(7, 7, 242, 7);
  ctx.beginPath();
  ctx.rect(14, 178, 228, 65);
  ctx.clip();
  for (let x = -80; x < 320; x += 23) {
    ctx.beginPath();
    ctx.moveTo(x, 248);
    ctx.lineTo(x + 11, 248);
    ctx.lineTo(x + 56, 178);
    ctx.lineTo(x + 45, 178);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return {
    map: finalizeTexture(canvas),
    normalMap: heightToNormalTexture(height, size, 2.8),
    roughnessMap: scalarToLinearTexture(rough, size),
  };
}

export function createPaverSet() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  ctx.fillStyle = '#5D636C';
  ctx.fillRect(0, 0, size, size);

  const w = 32;
  const h = 16;
  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * (w / 2);
    for (let col = -1; col < 9; col++) {
      const shade = (row * 5 + col * 3 + 16) % 4;
      ctx.fillStyle =
        shade === 0 ? '#9CA2AA' : shade === 1 ? '#8F969F' : shade === 2 ? '#A0958E' : '#868D97';
      ctx.fillRect(col * w + offset + 2, row * h + 2, w - 4, h - 4);
    }
  }

  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / h);
    const localY = y % h;
    const offset = (row % 2) * (w / 2);
    for (let x = 0; x < size; x++) {
      const localX = ((x - offset) % w + w) % w;
      const inGap = localX < 2 || localX >= w - 2 || localY < 2 || localY >= h - 2;
      const grain = fbm2D(x / size, y / size, 24, 2, 7711);
      height[y * size + x] = inGap ? 0.22 : 0.76 + grain * 0.16;
      rough[y * size + x] = inGap ? 0.94 : 0.76 + grain * 0.14;
    }
  }

  return {
    map: finalizeTexture(canvas, { repeatX: 14, repeatY: 6 }),
    normalMap: heightToNormalTexture(height, size, 2.1, 14, 6),
    roughnessMap: scalarToLinearTexture(rough, size, 14, 6),
  };
}

export function createGroundTerrainSet() {
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbm2D(u, v, 4, 4, 3031);
      const fine = fbm2D(u, v, 20, 3, 6067);
      const pebbles = voronoi2D(u, v, 18, 8081);

      // Smoothly blend rich Sri Lankan warm reddish-brown laterite gravel & lush olive-emerald grass
      const grassBlend = smoothBand(0.36, 0.56, macro);
      const stoneMask = 0.88 + smoothBand(0.05, 0.22, pebbles.edge) * 0.12;

      const soilR = 98 + fine * 34;
      const soilG = 72 + fine * 26;
      const soilB = 52 + fine * 18;

      const grassR = 54 + fine * 32 + (macro - 0.5) * 16;
      const grassG = 82 + fine * 40 + (macro - 0.5) * 20;
      const grassB = 42 + fine * 18;

      const r = (soilR * (1 - grassBlend) + grassR * grassBlend) * stoneMask;
      const g = (soilG * (1 - grassBlend) + grassG * grassBlend) * stoneMask;
      const b = (soilB * (1 - grassBlend) + grassB * grassBlend) * stoneMask;

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, Math.max(0, r));
      img.data[idx + 1] = Math.min(255, Math.max(0, g));
      img.data[idx + 2] = Math.min(255, Math.max(0, b));
      img.data[idx + 3] = 255;

      height[y * size + x] = (1 - pebbles.f1) * 0.40 + fine * 0.60;
      rough[y * size + x] = 0.85 + fine * 0.13;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: finalizeTexture(canvas, { repeatX: 56, repeatY: 56 }),
    normalMap: heightToNormalTexture(height, size, 3.0, 56, 56),
    roughnessMap: scalarToLinearTexture(rough, size, 56, 56),
  };
}

export function createBarkSet() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const furrow = fbm2D(u * 2.5, v * 0.45, 8, 4, 2111);
      const ridge = Math.pow(furrow, 1.3);
      const idx = (y * size + x) * 4;
      img.data[idx] = 54 + ridge * 46;
      img.data[idx + 1] = 43 + ridge * 36;
      img.data[idx + 2] = 34 + ridge * 28;
      img.data[idx + 3] = 255;
      height[y * size + x] = ridge;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: finalizeTexture(canvas, { repeatX: 2, repeatY: 4 }),
    normalMap: heightToNormalTexture(height, size, 4.0, 2, 4),
  };
}

export function createPalmBarkSet() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const ring = 0.5 + 0.5 * Math.sin(v * Math.PI * 28 + fbm2D(u, v, 4, 2, 709) * 1.4);
      const noise = fbm2D(u, v, 10, 3, 991);
      const h = ring * 0.65 + noise * 0.35;
      const idx = (y * size + x) * 4;
      img.data[idx] = 74 + h * 48;
      img.data[idx + 1] = 63 + h * 40;
      img.data[idx + 2] = 52 + h * 34;
      img.data[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: finalizeTexture(canvas, { repeatX: 1, repeatY: 6 }),
    normalMap: heightToNormalTexture(height, size, 3.8, 1, 6),
  };
}

export function createStuccoSet() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Fine troweled Sri Lankan painted plaster grit + subtle monsoon drip stains
      const fine = fbm2D(u, v, 32, 3, 5113);
      const broad = fbm2D(u, v, 6, 2, 8117);
      const drip = fbm2D(u * 5, v * 0.45, 5, 2, 1291);
      const topWeather = 1 - Math.max(0, 0.22 - v) * 0.32 * drip;
      const botSplash = 1 - Math.max(0, v - 0.84) * 0.42 * broad;
      const shade = (220 + (fine - 0.5) * 14 + (broad - 0.5) * 12) * topWeather * botSplash;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, shade);
      img.data[idx + 1] = Math.min(255, shade - 3);
      img.data[idx + 2] = Math.min(255, shade - 7);
      img.data[idx + 3] = 255;
      height[y * size + x] = fine * 0.72 + broad * 0.28;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: finalizeTexture(canvas, { repeatX: 3, repeatY: 3 }),
    normalMap: heightToNormalTexture(height, size, 0.85, 3, 3),
  };
}

export function createBuildingWindowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Deep reflective tinted architectural glass with warm interior depth gradient
  const glassGrad = ctx.createLinearGradient(0, 0, 0, 256);
  glassGrad.addColorStop(0, '#16283E');
  glassGrad.addColorStop(0.45, '#1E3652');
  glassGrad.addColorStop(1, '#0F1C2C');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle interior blinds & warm recessed ceiling room glow
  ctx.fillStyle = 'rgba(255, 224, 178, 0.16)';
  ctx.fillRect(16, 18, 102, 86);
  ctx.fillStyle = 'rgba(255, 232, 195, 0.09)';
  ctx.fillRect(138, 134, 102, 92);

  // Horizontal Venetian blind micro-slats in upper pane
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  for (let y = 20; y < 96; y += 10) {
    ctx.fillRect(16, y, 224, 3);
  }

  // Diagonal soft sky glare streak across glazing
  const glare = ctx.createLinearGradient(0, 0, 256, 256);
  glare.addColorStop(0.25, 'rgba(255,255,255,0)');
  glare.addColorStop(0.48, 'rgba(220,238,255,0.16)');
  glare.addColorStop(0.56, 'rgba(255,255,255,0)');
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, 256, 256);

  // Brushed dark-aluminum window frame & cross mullions
  ctx.strokeStyle = '#1E2733';
  ctx.lineWidth = 14;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.fillStyle = '#242F3D';
  ctx.fillRect(123, 0, 10, 256);
  ctx.fillRect(0, 123, 256, 10);

  return finalizeTexture(canvas);
}

export function createGraniteRockSet() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cracks = voronoi2D(u, v, 8, 6199);
      const mineral = fbm2D(u, v, 14, 4, 4129);
      const speckle = fbm2D(u, v, 44, 2, 7793);
      const crevice = smoothBand(0.03, 0.18, cracks.edge);

      // Authentic Sri Lankan weathered coastal charnockite/granite (warm grey-ochre + dark sea-moss flecks)
      const h = mineral * 0.55 + speckle * 0.25 + crevice * 0.20;
      const base = (84 + h * 76) * (0.65 + 0.35 * crevice);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, base * 1.04);
      img.data[idx + 1] = Math.min(255, base * 0.99);
      img.data[idx + 2] = Math.min(255, base * 0.92);
      img.data[idx + 3] = 255;

      height[y * size + x] = h;
      rough[y * size + x] = 0.68 + (1 - h) * 0.24;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: finalizeTexture(canvas, { repeatX: 2, repeatY: 2 }),
    normalMap: heightToNormalTexture(height, size, 2.8, 2, 2),
    roughnessMap: scalarToLinearTexture(rough, size, 2, 2),
  };
}

export function createClayTileSet() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const colWave = 0.5 + 0.5 * Math.cos(u * Math.PI * 24);
      const rowStep = (v * 10) % 1;
      const moss = fbm2D(u, v, 6, 3, 4441);
      const h = colWave * 0.72 + (1 - rowStep) * 0.28;

      const idx = (y * size + x) * 4;
      const dirt = moss > 0.65 ? 0.76 : 1.0;
      img.data[idx] = (146 + h * 48) * dirt;
      img.data[idx + 1] = (66 + h * 26) * dirt;
      img.data[idx + 2] = (42 + h * 18) * dirt;
      img.data[idx + 3] = 255;
      height[y * size + x] = h;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: finalizeTexture(canvas, { repeatX: 3, repeatY: 2 }),
    normalMap: heightToNormalTexture(height, size, 4.5, 3, 2),
  };
}

export function createCorrugatedBumpTexture() {
  const size = 256;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      height[y * size + x] = 0.5 + 0.5 * Math.sin((x / size) * Math.PI * 28);
    }
  }
  return heightToNormalTexture(height, size, 4.2, 10, 2);
}

/* --------------------------------------------------------------------------
   High-Resolution Botanical Alpha Textures (Palm Frond, Rain-Tree Leaves, Grass)
   -------------------------------------------------------------------------- */
export function createPalmFrondTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  const spineGrad = ctx.createLinearGradient(12, 128, 498, 128);
  spineGrad.addColorStop(0, '#728E28');
  spineGrad.addColorStop(0.5, '#598D2B');
  spineGrad.addColorStop(1, '#346E22');
  ctx.strokeStyle = spineGrad;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(12, 128);
  ctx.lineTo(498, 128);
  ctx.stroke();

  const count = 38;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const bx = 18 + t * 476;
    const envelope = Math.sin(Math.pow(t, 0.7) * Math.PI);
    const len = 16 + envelope * 106;
    const sweep = 24 + t * 32;

    [-1, 1].forEach((side) => {
      const lGrad = ctx.createLinearGradient(bx, 128, bx + sweep, 128 + side * len);
      lGrad.addColorStop(0, '#225920');
      lGrad.addColorStop(0.5, side === -1 ? '#3A822D' : '#2C6F25');
      lGrad.addColorStop(1, '#63A83E');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.moveTo(bx - 3, 128);
      ctx.quadraticCurveTo(bx + sweep * 0.45, 128 + side * len * 0.65, bx + sweep, 128 + side * len);
      ctx.quadraticCurveTo(bx + sweep * 0.25, 128 + side * len * 0.45, bx + 3.5, 128);
      ctx.closePath();
      ctx.fill();
    });
  }

  return finalizeTexture(canvas);
}

export function createLeafClusterTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Branching woody twig backbone
  ctx.strokeStyle = '#4B3A2C';
  ctx.lineCap = 'round';
  const twigs = [
    [256, 460, 256, 120, 7],
    [256, 360, 120, 220, 5],
    [256, 340, 390, 210, 5],
    [256, 250, 145, 125, 4],
    [256, 240, 365, 120, 4],
  ];
  twigs.forEach(([x1, y1, x2, y2, w]) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // 280 overlapping individual tropical Mara/rain-tree leaflets
  let seed = 6421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < 290; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.58) * 195;
    const lx = 256 + Math.cos(angle) * rad;
    const ly = 250 + Math.sin(angle) * rad * 0.92;
    const leafAngle = angle + (rand() - 0.5) * 1.4;
    const leafLen = 18 + rand() * 26;
    const leafW = 7 + rand() * 9;

    // Deeper shaded leaves in center/bottom, sunlit emerald-lime leaves near outer top rim
    const sunMix = Math.max(0, Math.min(1, (280 - ly) / 260 + rand() * 0.35));
    const r = Math.round(24 + sunMix * 56);
    const g = Math.round(62 + sunMix * 84);
    const b = Math.round(22 + sunMix * 24);

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(leafAngle);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.beginPath();
    ctx.ellipse(leafLen * 0.4, 0, leafLen * 0.55, leafW * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine sunlit leaf midrib
    ctx.strokeStyle = `rgba(180, 224, 110, ${0.18 + sunMix * 0.25})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(leafLen * 0.85, 0);
    ctx.stroke();
    ctx.restore();
  }

  return finalizeTexture(canvas);
}

export function createGrassTuftTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < 42; i++) {
    const bx = 56 + rand() * 144;
    const lean = (bx - 128) * (0.45 + rand() * 0.85) + (rand() - 0.5) * 45;
    const tipY = 26 + rand() * 110;
    const dryMix = rand();

    const grad = ctx.createLinearGradient(bx, 254, bx + lean, tipY);
    grad.addColorStop(0, '#223819');
    grad.addColorStop(0.55, dryMix > 0.65 ? '#5E6B31' : '#3A6627');
    grad.addColorStop(1, dryMix > 0.65 ? '#B89B5E' : '#7CA648');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - 4.5, 256);
    ctx.quadraticCurveTo(bx + lean * 0.35, (256 + tipY) * 0.5, bx + lean, tipY);
    ctx.quadraticCurveTo(bx + lean * 0.42 + 4, (256 + tipY) * 0.52, bx + 4.5, 256);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

export function createShopSignTexture(title, subtitle, accentHex = '#D81B2A') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(0, 92, 512, 36);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, 256, 52, 470);
  ctx.fillStyle = '#FEF08A';
  ctx.font = '600 18px "Inter", system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 108, 470);

  return finalizeTexture(canvas);
}

export function createStationSignTexture(title, subtitle, bayBadge = 'BAY 01') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141D2B';
  ctx.fillRect(0, 0, 512, 144);

  ctx.fillStyle = '#F2B705';
  ctx.fillRect(0, 0, 138, 144);

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(bayBadge, 69, 72);

  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'left';
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, 156, 52, 336);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 18px "Inter", system-ui, sans-serif';
  ctx.fillText(subtitle, 156, 98, 336);

  return finalizeTexture(canvas);
}

export function createDepartureBoardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0B1424';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#F2B705';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MAKUMBURA MULTIMODAL DEPARTURES', 20, 30);

  const rows = [
    ['BAY 01', '138 COLOMBO FORT', 'BOARDING', '#34D399'],
    ['BAY 02', 'E01 MATARA EXPY', '08 MIN', '#F8FAFC'],
    ['BAY 03', 'E01 GALLE EXPY', '14 MIN', '#F8FAFC'],
    ['BAY 04', '122 AVISSAWELLA', '22 MIN', '#CBD5E1'],
  ];

  rows.forEach(([bay, dest, status, col], idx) => {
    const ry = 86 + idx * 42;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(16, ry - 24, 480, 34);
    ctx.fillStyle = '#FACC15';
    ctx.font = '700 18px "Inter", system-ui, sans-serif';
    ctx.fillText(bay, 26, ry);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(dest, 118, ry);
    ctx.fillStyle = col;
    ctx.textAlign = 'right';
    ctx.fillText(status, 486, ry);
    ctx.textAlign = 'left';
  });

  return finalizeTexture(canvas);
}

export function createFrontChevronMaskTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // Gloss black upper bezel & red bumper base matching real Foton Lanka Metro front
  ctx.fillStyle = '#0F141D';
  ctx.fillRect(0, 0, 512, 160);

  // Curved sweeping cyan-to-emerald-green smiling chevron band dipping under FOTON diamond emblem
  const grad = ctx.createLinearGradient(0, 56, 0, 148);
  grad.addColorStop(0, '#00A8E8');
  grad.addColorStop(0.55, '#00B894');
  grad.addColorStop(1, '#10B981');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 62);
  ctx.quadraticCurveTo(140, 96, 256, 108);
  ctx.quadraticCurveTo(372, 96, 512, 62);
  ctx.lineTo(512, 108);
  ctx.quadraticCurveTo(372, 144, 256, 154);
  ctx.quadraticCurveTo(140, 144, 0, 108);
  ctx.closePath();
  ctx.fill();

  // Subtle white-chrome highlight along top edge of chevron
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 63);
  ctx.quadraticCurveTo(140, 97, 256, 109);
  ctx.quadraticCurveTo(372, 97, 512, 63);
  ctx.stroke();

  // Lower crimson bumper peek underneath the dipping chevron
  ctx.fillStyle = '#D81B2A';
  ctx.beginPath();
  ctx.moveTo(0, 108);
  ctx.quadraticCurveTo(140, 144, 256, 154);
  ctx.quadraticCurveTo(372, 144, 512, 108);
  ctx.lineTo(512, 160);
  ctx.lineTo(0, 160);
  ctx.closePath();
  ctx.fill();

  // Chrome FOTON lettering in the upper black mask (authentic right-side of center!)
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('F O T O N', 274, 42);

  return finalizeTexture(canvas);
}

export function createLotusPetalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Authentic Colombo Lotus Tower soft rose-pink to pale-gold lotus glass gradient
  const grad = ctx.createLinearGradient(0, 512, 0, 0);
  grad.addColorStop(0.0, '#10B981');
  grad.addColorStop(0.16, '#84CC16');
  grad.addColorStop(0.36, '#F4C983');
  grad.addColorStop(0.68, '#EC5D97');
  grad.addColorStop(1.0, '#F9A8D4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle metallic diamond-grid steel space-frame mullions
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 3;
  for (let y = -256; y < 768; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(256, y);
    ctx.lineTo(0, y + 256);
    ctx.stroke();
  }

  // Central spine rib
  ctx.strokeStyle = 'rgba(255, 245, 235, 0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 512);
  ctx.stroke();

  return finalizeTexture(canvas);
}

export function createFortStationFasciaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // Weathered white Victorian corrugated canopy fascia seen in Street View
  const grad = ctx.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, '#E8E6E0');
  grad.addColorStop(0.75, '#D8D5CD');
  grad.addColorStop(1, '#B8B4AA');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 160);

  // Vertical rain-streak weathering lines
  ctx.fillStyle = 'rgba(60, 58, 52, 0.08)';
  for (let x = 8; x < 1024; x += 18) {
    ctx.fillRect(x, 0, 3, 160);
  }

  // Bold classic black FORT RAILWAY STATION lettering
  ctx.fillStyle = '#1E232B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 66px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('FORT RAILWAY STATION', 512, 82);

  return finalizeTexture(canvas);
}

export function createHighwayGantryTexture(leftDest, rightDest, routeBadge = 'A4 / ROUTE 138') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0D6B43';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 232);

  ctx.fillStyle = '#FACC15';
  ctx.fillRect(42, 34, 230, 44);
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(routeBadge, 157, 64);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(leftDest, 42, 144, 460);
  ctx.font = '600 26px "Inter", system-ui, sans-serif';
  ctx.fillStyle = '#DCFCE7';
  ctx.fillText('LEFT LANE  ·  METRO BUSES', 42, 198);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(540, 36);
  ctx.lineTo(540, 220);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(rightDest, 574, 144, 410);
  ctx.font = '600 26px "Inter", system-ui, sans-serif';
  ctx.fillStyle = '#DCFCE7';
  ctx.fillText('OLCOTT MAWATHA  ·  EXPRESS', 574, 198);

  return finalizeTexture(canvas);
}

export function createRoadSignTexture(kind = 'speed50') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  if (kind === 'speed50') {
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#DC2626';
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 108px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('50', 128, 134);
  } else if (kind === 'pedestrian') {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-84, -84, 168, 168);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.strokeRect(-76, -76, 152, 152);
    ctx.restore();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(128, 76, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(118, 96, 20, 44);
    ctx.fillRect(104, 140, 14, 42);
    ctx.fillRect(138, 140, 14, 42);
  } else {
    // Blue Sri Lanka Bus Halt sign
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(18, 18, 220, 220);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.strokeRect(28, 28, 200, 200);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('BUS', 128, 108);
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('HALT', 128, 158);
    ctx.fillStyle = '#FACC15';
    ctx.font = '700 22px "Inter", system-ui, sans-serif';
    ctx.fillText('ROUTE 138', 128, 198);
  }

  return finalizeTexture(canvas);
}

export function createWheelchairFloorDecalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(122, 68, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(118, 152, 42, 0.25, Math.PI * 1.48);
  ctx.stroke();
  ctx.fillRect(114, 92, 16, 56);
  ctx.fillRect(114, 134, 52, 16);
  ctx.fillRect(156, 134, 16, 48);

  return finalizeTexture(canvas);
}

export function createBusTextures() {
  const purpleSeatSet = createPurpleSeatSet();
  const busFloorSet = createBusFloorTexture();
  return {
    leftLivery: createLiverySideTexture({ isLeftSide: true }),
    rightLivery: createLiverySideTexture({ isLeftSide: false }),
    frontChevron: createFrontChevronMaskTexture(),
    frontLed: createLedMatrixTexture('138 COLOMBO FORT', 'VIA MAKUMBURA MMC'),
    interiorLed: createLedMatrixTexture('NEXT: KOTTAWA', '0.7 KM'),
    dashCluster: createDashClusterTexture(),
    frontPlate: createFrontPlateTexture('WP NE 5237'),
    frontCard: createRouteCardTexture('MAKUMBURA', 'COLOMBO FORT'),
    accessBadges: createAccessBadgeStripTexture(),
    wheelchairDecal: createWheelchairFloorDecalTexture(),
    purpleSeat: purpleSeatSet.map,
    purpleSeatBump: purpleSeatSet.bumpMap,
    busFloor: busFloorSet.map,
    busFloorBump: busFloorSet.bumpMap,
    stopFace: createStopFaceTexture(),
    nfcIdle: createNfcScreenTexture(false),
    nfcPaid: createNfcScreenTexture(true),
    emergencySticker: createEmergencyStickerTexture(),
    contactShadow: createContactShadowTexture(),
  };
}
