import * as THREE from 'three';

/**
 * Adds all natural tropical Sri Lankan atmospheric effects:
 * - Dynamic Tropical Monsoon Rain streaks + rear-wheel wet spray particles
 * - Golden-hour sun-catching warm dust/pollen motes
 * - Drifting fallen leaves catching the breeze
 * - Animated soaring tropical birds circling above Colombo Fort & Makumbura
 */
export function createNaturalEffects(scene) {
  const fxGroup = new THREE.Group();
  scene.add(fxGroup);

  /* ------------------------------------------------------------------------
     1. 2,400 Tropical Monsoon Rain Streaks (camera/bus-centered volume)
     ------------------------------------------------------------------------ */
  const rainCount = 2400;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainVelocities = new Float32Array(rainCount);
  const rainSpanX = 54;
  const rainSpanY = 28;
  const rainSpanZ = 62;

  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * rainSpanX;
    const ry = Math.random() * rainSpanY;
    const rz = (Math.random() - 0.5) * rainSpanZ;
    const len = 0.62 + Math.random() * 0.45;
    rainVelocities[i] = 18 + Math.random() * 9;

    const base = i * 6;
    rainPositions[base] = rx;
    rainPositions[base + 1] = ry;
    rainPositions[base + 2] = rz;
    rainPositions[base + 3] = rx - 0.14;
    rainPositions[base + 4] = ry - len;
    rainPositions[base + 5] = rz + 0.08;
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  rainLines.frustumCulled = false;
  fxGroup.add(rainLines);

  /* ------------------------------------------------------------------------
     2. Golden-Hour Floating Warm Dust Motes & Drifting Tropical Leaves
     ------------------------------------------------------------------------ */
  const moteCount = 320;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 44;
    motePos[i * 3 + 1] = 0.8 + Math.random() * 9.5;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 48;
    motePhase[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe4a3,
    size: 0.12,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  fxGroup.add(motes);

  // Rear-wheel rain spray mist
  const sprayCount = 120;
  const sprayPos = new Float32Array(sprayCount * 3);
  const sprayLife = new Float32Array(sprayCount);
  for (let i = 0; i < sprayCount; i++) {
    sprayLife[i] = Math.random();
    sprayPos[i * 3 + 1] = -10;
  }
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 0.45,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  sprayPoints.visible = false;
  sprayPoints.frustumCulled = false;
  fxGroup.add(sprayPoints);

  /* ------------------------------------------------------------------------
     3. Animated Soaring Tropical Birds Circling Over Makumbura & Colombo Skyline
     ------------------------------------------------------------------------ */
  const birds = [];
  const birdMat = new THREE.MeshStandardMaterial({
    color: 0x1e222a,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const wingGeo = new THREE.PlaneGeometry(0.58, 0.18);
  wingGeo.translate(0.28, 0, 0);

  for (let i = 0; i < 10; i++) {
    const bird = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    rightWing.scale.x = -1;
    bird.add(leftWing, rightWing);
    fxGroup.add(bird);

    const anchorX = i < 5 ? -10 : 120;
    const anchorZ = i < 5 ? -20 : 165;
    birds.push({
      group: bird,
      leftWing,
      rightWing,
      anchorX,
      anchorZ,
      radius: 26 + (i % 5) * 11,
      height: 18 + (i % 4) * 6.5,
      angle: (i / 10) * Math.PI * 2,
      speed: 0.22 + (i % 3) * 0.05,
      flapOffset: i * 1.1,
    });
  }

  let isRaining = false;
  let elapsed = 0;

  const setWeather = (weather) => {
    isRaining = weather === 'rain';
    rainLines.visible = isRaining;
    sprayPoints.visible = isRaining;
    motes.visible = !isRaining;
  };

  const setTimeOfDay = (mode) => {
    if (mode === 'night') {
      rainMat.color.setHex(0x94a3b8);
      rainMat.opacity = 0.34;
      moteMat.color.setHex(0x7dd3fc);
      moteMat.opacity = 0.28;
    } else if (mode === 'sun') {
      rainMat.color.setHex(0xe0f2fe);
      rainMat.opacity = 0.44;
      moteMat.color.setHex(0xfffbeb);
      moteMat.opacity = 0.38;
    } else {
      rainMat.color.setHex(0xfde68a);
      rainMat.opacity = 0.42;
      moteMat.color.setHex(0xffd78a);
      moteMat.opacity = 0.56;
    }
  };

  setTimeOfDay('golden');

  const update = (dt, busPos, busQuat, speedMs = 0) => {
    elapsed += dt;

    if (busPos) {
      if (isRaining) {
        rainLines.position.set(busPos.x, 0, busPos.z);
        const posAttr = rainGeo.attributes.position;
        const arr = posAttr.array;
        for (let i = 0; i < rainCount; i++) {
          const base = i * 6;
          const dy = rainVelocities[i] * dt;
          const dx = -2.8 * dt;
          arr[base] += dx;
          arr[base + 1] -= dy;
          arr[base + 3] += dx;
          arr[base + 4] -= dy;

          if (arr[base + 1] < 0) {
            const rx = (Math.random() - 0.5) * rainSpanX;
            const ry = rainSpanY - Math.random() * 2.5;
            const rz = (Math.random() - 0.5) * rainSpanZ;
            const len = 0.62 + Math.random() * 0.45;
            arr[base] = rx;
            arr[base + 1] = ry;
            arr[base + 2] = rz;
            arr[base + 3] = rx - 0.14;
            arr[base + 4] = ry - len;
            arr[base + 5] = rz + 0.08;
          }
        }
        posAttr.needsUpdate = true;

        // Rear-tire rain spray mist when bus moves in Tropical Rain
        const sArr = sprayGeo.attributes.position.array;
        const absSpeed = Math.abs(speedMs);
        const rearL = new THREE.Vector3(-1.12, 0.32, 3.25).applyQuaternion(busQuat).add(busPos);
        const rearR = new THREE.Vector3(1.12, 0.32, 3.25).applyQuaternion(busQuat).add(busPos);
        const backDir = new THREE.Vector3(0, 0.22, 1).applyQuaternion(busQuat);

        for (let i = 0; i < sprayCount; i++) {
          sprayLife[i] -= dt * (1.6 + absSpeed * 0.12);
          if (sprayLife[i] <= 0) {
            if (absSpeed > 1.8) {
              sprayLife[i] = 0.5 + Math.random() * 0.6;
              const src = i % 2 === 0 ? rearL : rearR;
              sArr[i * 3] = src.x + (Math.random() - 0.5) * 0.35;
              sArr[i * 3 + 1] = src.y + Math.random() * 0.25;
              sArr[i * 3 + 2] = src.z + (Math.random() - 0.5) * 0.35;
            } else {
              sArr[i * 3 + 1] = -10;
            }
          } else if (sArr[i * 3 + 1] > -5) {
            sArr[i * 3] += backDir.x * absSpeed * 0.35 * dt + (Math.random() - 0.5) * dt * 1.1;
            sArr[i * 3 + 1] += (0.55 + Math.random() * 0.4) * dt;
            sArr[i * 3 + 2] += backDir.z * absSpeed * 0.35 * dt + (Math.random() - 0.5) * dt * 1.1;
          }
        }
        sprayGeo.attributes.position.needsUpdate = true;
      } else {
        motes.position.set(busPos.x, 0, busPos.z);
        const mArr = moteGeo.attributes.position.array;
        for (let i = 0; i < moteCount; i++) {
          const p = motePhase[i];
          mArr[i * 3] += Math.sin(elapsed * 0.5 + p) * dt * 0.42;
          mArr[i * 3 + 1] += Math.cos(elapsed * 0.35 + p) * dt * 0.14;
          if (mArr[i * 3 + 1] > 10.5) mArr[i * 3 + 1] = 1.0;
          if (mArr[i * 3 + 1] < 0.6) mArr[i * 3 + 1] = 9.5;
        }
        moteGeo.attributes.position.needsUpdate = true;
      }
    }

    // Animate soaring wing-flapping tropical birds
    birds.forEach((b) => {
      b.angle += b.speed * dt;
      const bx = b.anchorX + Math.cos(b.angle) * b.radius;
      const bz = b.anchorZ + Math.sin(b.angle) * b.radius;
      const by = b.height + Math.sin(elapsed * 0.8 + b.flapOffset) * 1.4;
      b.group.position.set(bx, by, bz);
      b.group.rotation.y = -b.angle;

      const flap = Math.sin(elapsed * 7.2 + b.flapOffset) * 0.48;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    });
  };

  return {
    setWeather,
    setTimeOfDay,
    update,
  };
}
