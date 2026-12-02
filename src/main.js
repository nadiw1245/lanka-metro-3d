import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  ROUTE_STOPS,
  TOTAL_ROUTE_KM,
  formatCoord,
  getGpsStateAtProgress,
  wrapProgress,
} from './gps/routeData.js';
import { createBusTextures } from './textures/proceduralTextures.js';
import { createLankaMetroBus } from './bus/createLankaMetroBus.js';
import { LANE_OFFSET, createStationAndWorld } from './world/createStationAndWorld.js';
import { CinematicGradeShader } from './shaders/cinematicGradePass.js';
import { initGpsMap } from './ui/gpsMap.js';
import { createBusAudio } from './ui/audio.js';

const UP = new THREE.Vector3(0, 1, 0);

const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
const initDpr = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(initDpr);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.15, 2400);

// 4x Hardware MSAA + 16-bit HalfFloat HDR render target for razor-sharp anti-aliased edges & smooth skies
const msaaTarget = new THREE.WebGLRenderTarget(
  Math.max(1, Math.floor(window.innerWidth * initDpr)),
  Math.max(1, Math.floor(window.innerHeight * initDpr)),
  {
    type: THREE.HalfFloatType,
    samples: 4,
  }
);
const composer = new EffectComposer(renderer, msaaTarget);
composer.setPixelRatio(initDpr);
composer.setSize(window.innerWidth, window.innerHeight);

const renderPass = new RenderPass(scene, camera);

const gtaoPass = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
gtaoPass.output = GTAOPass.OUTPUT.Default;
gtaoPass.blendIntensity = 0.56;
gtaoPass.updateGtaoMaterial({
  radius: 0.52,
  distanceExponent: 1.7,
  thickness: 1.0,
  scale: 1.0,
  samples: 16,
  distanceFallOff: 1.0,
});

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22,
  0.42,
  1.28
);

const outputPass = new OutputPass();
const gradePass = new ShaderPass(CinematicGradeShader);
gradePass.uniforms.uResolution.value.set(
  window.innerWidth * initDpr,
  window.innerHeight * initDpr
);

// Linear HDR passes -> ACES Filmic OutputPass -> Perceptual sRGB Optical Film Grade
composer.addPass(renderPass);
composer.addPass(gtaoPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);
composer.addPass(gradePass);

const orbitControls = new OrbitControls(camera, canvas);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.07;
orbitControls.maxPolarAngle = Math.PI * 0.49;
orbitControls.minDistance = 2.5;
orbitControls.maxDistance = 120;

const textures = createBusTextures();
const world = createStationAndWorld(scene, renderer, textures);
const bus = createLankaMetroBus(textures, { isPlayer: true });
scene.add(bus.group);
bus.setTimeOfDay('golden');

const audio = createBusAudio();

/* --------------------------------------------------------------------------
   HUD Elements
   -------------------------------------------------------------------------- */
const camButtons = Array.from(document.querySelectorAll('#camera-tabs .seg-btn'));
const timeButtons = Array.from(document.querySelectorAll('#time-tabs .seg-btn'));
const weatherButtons = Array.from(document.querySelectorAll('#weather-tabs .seg-btn'));
const modeButtons = Array.from(document.querySelectorAll('#mode-tabs .seg-btn'));
const gearButtons = Array.from(document.querySelectorAll('#gear-tabs .seg-btn'));

const sectorNameEl = document.getElementById('sector-name');
const sectorHintEl = document.getElementById('sector-hint');
const coordsEl = document.getElementById('val-coords');
const speedEl = document.getElementById('val-speed');
const progressEl = document.getElementById('val-progress');
const barSpeedEl = document.getElementById('bar-speed');
const barProgressEl = document.getElementById('bar-progress');
const nextStopEl = document.getElementById('val-next-stop');
const driveBtn = document.getElementById('btn-drive');
const doorsBtn = document.getElementById('btn-doors');
const stopBtn = document.getElementById('btn-stop');
const nfcBtn = document.getElementById('btn-nfc');
const audioBtn = document.getElementById('btn-audio');
const toastEl = document.getElementById('hud-toast');
const gpsCard = document.getElementById('gps-card');
const gpsCollapseBtn = document.getElementById('gps-collapse-btn');

// Manual Driver Cockpit Deck controls
const driverDeck = document.getElementById('driver-deck');
const sigLeftBtn = document.getElementById('btn-sig-left');
const sigRightBtn = document.getElementById('btn-sig-right');
const sigHazardBtn = document.getElementById('btn-sig-hazard');
const lightsBtn = document.getElementById('btn-lights');
const wipersBtn = document.getElementById('btn-wipers');
const cabinBtn = document.getElementById('btn-cabin');
const handbrakeBtn = document.getElementById('btn-handbrake');
const hornBtn = document.getElementById('btn-horn');
const steerLeftBtn = document.getElementById('btn-steer-left');
const steerRightBtn = document.getElementById('btn-steer-right');
const pedalBrakeBtn = document.getElementById('btn-pedal-brake');
const pedalGasBtn = document.getElementById('btn-pedal-gas');

let toastTimer = null;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 2600);
}

/* --------------------------------------------------------------------------
   Simulation, Manual Bus Physics & All Driver Options State
   -------------------------------------------------------------------------- */
const splineLengthMeters = world.roadCurve.getLength();
const busState = {
  t: 0.0,
  laneOffset: LANE_OFFSET,
  headingOffset: 0,
  steerWheel: 0, // -0.52..+0.52 rad
  speedMs: 0,
  targetSpeedMs: 14.5,
  accel: 0,
  throttle: 0,
  braking: false,
  gear: 'D', // P | R | N | D
  handbrake: false,
  doorProgress: 1.0,
  doorTarget: 1.0,
  autoGps: true,
  manualMode: false,
  dwellTimer: 2.6,
  lastStoppedId: 'makumbura',
  stopRequested: false,
  leftSignal: false,
  rightSignal: false,
  hazards: false,
  headlightMode: 1, // 0 Off, 1 Low, 2 High
  wiperMode: 0, // 0 Off, 1 Slow, 2 Fast
  cabinLightsOn: true,
  hornActive: false,
  weather: 'clear',
  cameraMode: 'station',
  timeOfDay: 'golden',
  interiorYaw: 0,
  interiorPitch: 0,
};

const keys = { up: false, down: false, left: false, right: false };

function syncDriverDeckUi() {
  const showDeck = busState.manualMode || busState.cameraMode === 'driver';
  if (driverDeck) driverDeck.hidden = !showDeck;

  gearButtons.forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.gear === busState.gear));
  });

  if (sigLeftBtn) {
    sigLeftBtn.setAttribute('aria-pressed', String(busState.leftSignal));
    sigLeftBtn.classList.toggle('is-amber', busState.leftSignal || busState.hazards);
  }
  if (sigRightBtn) {
    sigRightBtn.setAttribute('aria-pressed', String(busState.rightSignal));
    sigRightBtn.classList.toggle('is-amber', busState.rightSignal || busState.hazards);
  }
  if (sigHazardBtn) {
    sigHazardBtn.setAttribute('aria-pressed', String(busState.hazards));
    sigHazardBtn.classList.toggle('is-amber', busState.hazards);
  }

  if (lightsBtn) {
    lightsBtn.textContent =
      busState.headlightMode === 2 ? 'High beam' : busState.headlightMode === 1 ? 'Low beam' : 'Lights off';
    lightsBtn.classList.toggle('is-active', busState.headlightMode > 0);
  }

  if (wipersBtn) {
    wipersBtn.textContent =
      busState.wiperMode === 2 ? 'Wiper fast' : busState.wiperMode === 1 ? 'Wiper slow' : 'Wiper off';
    wipersBtn.classList.toggle('is-active', busState.wiperMode > 0);
  }

  if (cabinBtn) {
    cabinBtn.setAttribute('aria-pressed', String(busState.cabinLightsOn));
    cabinBtn.classList.toggle('is-active', busState.cabinLightsOn);
  }

  if (handbrakeBtn) {
    handbrakeBtn.setAttribute('aria-pressed', String(busState.handbrake));
    handbrakeBtn.classList.toggle('is-danger', busState.handbrake);
    handbrakeBtn.textContent = busState.handbrake ? 'Parked' : 'Park';
  }
}

function setGear(nextGear) {
  if (busState.gear === nextGear) return;
  if ((nextGear === 'P' || nextGear === 'R') && Math.abs(busState.speedMs) > 1.8) {
    showToast('Slow down before shifting to Park or Reverse');
    return;
  }
  busState.gear = nextGear;
  if (nextGear === 'P') {
    busState.handbrake = true;
    audio.playAirBrakeHiss();
  } else if (busState.handbrake && (nextGear === 'D' || nextGear === 'R')) {
    busState.handbrake = false;
    audio.playAirBrakeHiss();
  }
  syncDriverDeckUi();
  showToast(`Gear shifted to ${nextGear}`);
}

function toggleHandbrake() {
  busState.handbrake = !busState.handbrake;
  audio.playAirBrakeHiss();
  syncDriverDeckUi();
  showToast(busState.handbrake ? 'Air parking brake engaged' : 'Parking brake released');
}

function cycleHeadlights() {
  busState.headlightMode = (busState.headlightMode + 1) % 3;
  syncDriverDeckUi();
  showToast(
    busState.headlightMode === 2
      ? 'High-beam headlights on'
      : busState.headlightMode === 1
        ? 'Low-beam headlights on'
        : 'Headlights turned off'
  );
}

function cycleWipers() {
  busState.wiperMode = (busState.wiperMode + 1) % 3;
  syncDriverDeckUi();
  showToast(
    busState.wiperMode === 2
      ? 'Windshield wipers: fast'
      : busState.wiperMode === 1
        ? 'Windshield wipers: slow'
        : 'Windshield wipers off'
  );
}

function setWeatherMode(nextWeather) {
  busState.weather = nextWeather;
  weatherButtons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.weather === nextWeather)));
  world.setWeather(nextWeather);
  audio.setRainNoise(nextWeather === 'rain');
  if (nextWeather === 'rain' && busState.wiperMode === 0) {
    busState.wiperMode = 1;
    syncDriverDeckUi();
  } else if (nextWeather === 'clear' && busState.wiperMode > 0) {
    busState.wiperMode = 0;
    syncDriverDeckUi();
  }
  showToast(
    nextWeather === 'rain'
      ? 'Tropical monsoon rain active: wipers and wet reflections on'
      : 'Clear Sri Lankan sky restored'
  );
}

const gpsMap = initGpsMap(document.getElementById('gps-map-canvas'), {
  onSelectStop: (stop) => {
    busState.t = stop.t;
    busState.laneOffset = LANE_OFFSET;
    busState.headingOffset = 0;
    busState.speedMs = 0;
    busState.doorTarget = 1;
    busState.doorProgress = 1;
    busState.dwellTimer = 3.0;
    busState.lastStoppedId = stop.id;
    busState.stopRequested = false;
    bus.setStopRequested(false);
    stopBtn.setAttribute('aria-checked', 'false');
    doorsBtn.setAttribute('aria-checked', 'true');
    showToast(`Moved to ${stop.name}`);
  },
});

function setDoorTarget(open) {
  const next = open ? 1 : 0;
  if (busState.doorTarget !== next) {
    busState.doorTarget = next;
    audio.playDoorChime(open);
    doorsBtn.setAttribute('aria-checked', String(open));
  }
}

function triggerStopRequest() {
  busState.stopRequested = !busState.stopRequested;
  bus.setStopRequested(busState.stopRequested);
  stopBtn.setAttribute('aria-checked', String(busState.stopRequested));
  if (busState.stopRequested) {
    audio.playStopBell();
    const gps = getGpsStateAtProgress(busState.t);
    textures.interiorLed.update('STOP REQUESTED', `NEXT: ${gps.toStop.name.toUpperCase()}`, true);
    showToast(`Stop requested for ${gps.toStop.name}`);
  } else {
    showToast('Stop request cleared');
  }
}

function triggerNfcTap() {
  bus.triggerNfcFlash();
  audio.playNfcBeep();
  showToast('Lanka Metro Card tapped: Rs. 60 fare validated');
}

/* --------------------------------------------------------------------------
   Road-Relative Bus Transform (Supports Real Lateral Lane Steering & Yaw!)
   -------------------------------------------------------------------------- */
const busWorldPos = new THREE.Vector3();
const busWorldQuat = new THREE.Quaternion();
const tempOffset = new THREE.Vector3();
const tempTarget = new THREE.Vector3();
const yawQuat = new THREE.Quaternion();
let previousBusPos = new THREE.Vector3();

function computeBusTransform(t, laneOffset = LANE_OFFSET, headingOffset = 0) {
  const wrapped = wrapProgress(t);
  const pt = world.roadCurve.getPointAt(wrapped);
  const tangent = world.roadCurve.getTangentAt(wrapped).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
  const back = tangent.clone().negate();
  const pos = pt.clone().addScaledVector(right, laneOffset);
  pos.y = 0.03;

  const basis = new THREE.Matrix4().makeBasis(right, UP, back);
  const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

  if (Math.abs(headingOffset) > 0.0001) {
    yawQuat.setFromAxisAngle(UP, headingOffset);
    quat.multiply(yawQuat);
  }

  const aheadTan = world.roadCurve.getTangentAt(wrapProgress(wrapped + 0.008)).normalize();
  const crossY = tangent.x * aheadTan.z - tangent.z * aheadTan.x;
  const roadSteer = THREE.MathUtils.clamp(-crossY * 2.8, -0.45, 0.45);

  return { pos, quat, roadSteer };
}

function updateSectorHint() {
  if (busState.manualMode) {
    sectorHintEl.textContent =
      'WASD / Arrows steer & drive · Q/E/H signals · L lights · V wipers · X horn · Space brake';
    return;
  }
  if (busState.cameraMode === 'station') {
    sectorHintEl.textContent = 'Drag to orbit station, or click yellow STOP and NFC inside the bus';
  } else if (busState.cameraMode === 'orbit') {
    sectorHintEl.textContent = 'Free 360° orbit and zoom around the active bus';
  } else if (busState.cameraMode === 'interior') {
    sectorHintEl.textContent = 'Drag to look inside cabin, or click yellow STOP and NFC';
  } else if (busState.cameraMode === 'driver') {
    sectorHintEl.textContent = 'Right-hand-drive cockpit along Colombo Route 138';
  } else if (busState.cameraMode === 'chase') {
    sectorHintEl.textContent = 'Following live GPS path toward Colombo Fort';
  }
}

function snapCameraToMode(mode) {
  busState.cameraMode = mode;
  busState.interiorYaw = 0;
  busState.interiorPitch = 0;

  const { pos, quat } = computeBusTransform(busState.t, busState.laneOffset, busState.headingOffset);
  busWorldPos.copy(pos);
  busWorldQuat.copy(quat);

  if (mode === 'station') {
    orbitControls.enabled = true;
    tempOffset.set(-8.8, 2.75, -13.2).applyQuaternion(quat).add(pos);
    tempTarget.set(0.6, 1.55, -1.2).applyQuaternion(quat).add(pos);
    camera.position.copy(tempOffset);
    orbitControls.target.copy(tempTarget);
    orbitControls.update();
  } else if (mode === 'orbit') {
    orbitControls.enabled = true;
    tempOffset.set(9.5, 4.8, -11.5).applyQuaternion(quat).add(pos);
    tempTarget.set(0, 1.5, 0).applyQuaternion(quat).add(pos);
    camera.position.copy(tempOffset);
    orbitControls.target.copy(tempTarget);
    orbitControls.update();
  } else {
    orbitControls.enabled = false;
  }

  syncDriverDeckUi();
  updateSectorHint();
}

/* --------------------------------------------------------------------------
   HUD & Driver Deck Event Wiring
   -------------------------------------------------------------------------- */
camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    camButtons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    snapCameraToMode(btn.dataset.cam);
  });
});

timeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    timeButtons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    const mode = btn.dataset.time;
    busState.timeOfDay = mode;
    world.setTimeOfDay(mode);
    bus.setTimeOfDay(mode);
    if (mode === 'night') {
      bloomPass.threshold = 1.08;
      bloomPass.strength = 0.42;
      gradePass.uniforms.uWarmth.value = 0.02;
      gradePass.uniforms.uVignette.value = 0.28;
      renderer.toneMappingExposure = 1.12;
    } else if (mode === 'sun') {
      bloomPass.threshold = 2.4;
      bloomPass.strength = 0.0;
      gradePass.uniforms.uWarmth.value = 0.03;
      gradePass.uniforms.uVignette.value = 0.14;
      renderer.toneMappingExposure = 0.88;
    } else {
      bloomPass.threshold = 1.32;
      bloomPass.strength = 0.24;
      gradePass.uniforms.uWarmth.value = 0.07;
      gradePass.uniforms.uVignette.value = 0.22;
      renderer.toneMappingExposure = 0.98;
    }
  });
});

weatherButtons.forEach((btn) => {
  btn.addEventListener('click', () => setWeatherMode(btn.dataset.weather));
});

driveBtn.addEventListener('click', () => {
  if (busState.manualMode) {
    setDoorTarget(busState.doorTarget < 0.5);
    return;
  }
  busState.autoGps = !busState.autoGps;
  driveBtn.textContent = busState.autoGps ? 'Pause GPS' : 'Drive route';
});

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    modeButtons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    busState.manualMode = btn.dataset.drive === 'manual';
    if (busState.manualMode) {
      setDoorTarget(false);
      busState.gear = 'D';
      busState.handbrake = false;
      driveBtn.textContent = 'Toggle doors';
      if (busState.cameraMode === 'station') {
        camButtons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.cam === 'driver')));
        snapCameraToMode('driver');
      }
      showToast('Manual driving active: use WASD / Arrows or on-screen pedals');
    } else {
      busState.gear = 'D';
      busState.handbrake = false;
      busState.autoGps = true;
      driveBtn.textContent = 'Pause GPS';
      showToast('Automatic Route 138 GPS cruise restored');
    }
    syncDriverDeckUi();
    updateSectorHint();
  });
});

gearButtons.forEach((btn) => {
  btn.addEventListener('click', () => setGear(btn.dataset.gear));
});

if (sigLeftBtn) {
  sigLeftBtn.addEventListener('click', () => {
    busState.leftSignal = !busState.leftSignal;
    if (busState.leftSignal) busState.rightSignal = false;
    syncDriverDeckUi();
  });
}
if (sigRightBtn) {
  sigRightBtn.addEventListener('click', () => {
    busState.rightSignal = !busState.rightSignal;
    if (busState.rightSignal) busState.leftSignal = false;
    syncDriverDeckUi();
  });
}
if (sigHazardBtn) {
  sigHazardBtn.addEventListener('click', () => {
    busState.hazards = !busState.hazards;
    syncDriverDeckUi();
  });
}
if (lightsBtn) lightsBtn.addEventListener('click', cycleHeadlights);
if (wipersBtn) wipersBtn.addEventListener('click', cycleWipers);
if (cabinBtn) {
  cabinBtn.addEventListener('click', () => {
    busState.cabinLightsOn = !busState.cabinLightsOn;
    syncDriverDeckUi();
  });
}
if (handbrakeBtn) handbrakeBtn.addEventListener('click', toggleHandbrake);

// Holdable buttons for Horn & on-screen Steering / Brake / Throttle
const bindHoldButton = (el, onDown, onUp) => {
  if (!el) return;
  const start = (e) => {
    e.preventDefault();
    el.classList.add('is-pressed');
    onDown();
  };
  const end = () => {
    el.classList.remove('is-pressed');
    onUp();
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointerleave', end);
  el.addEventListener('pointercancel', end);
};

bindHoldButton(
  hornBtn,
  () => {
    busState.hornActive = true;
    audio.setHorn(true);
  },
  () => {
    busState.hornActive = false;
    audio.setHorn(false);
  }
);
bindHoldButton(steerLeftBtn, () => (keys.left = true), () => (keys.left = false));
bindHoldButton(steerRightBtn, () => (keys.right = true), () => (keys.right = false));
bindHoldButton(pedalBrakeBtn, () => (keys.down = true), () => (keys.down = false));
bindHoldButton(pedalGasBtn, () => (keys.up = true), () => (keys.up = false));

doorsBtn.addEventListener('click', () => {
  if (Math.abs(busState.speedMs) > 1.2) {
    showToast('Stop bus before opening doors');
    return;
  }
  setDoorTarget(busState.doorTarget < 0.5);
});

stopBtn.addEventListener('click', triggerStopRequest);
nfcBtn.addEventListener('click', triggerNfcTap);

audioBtn.addEventListener('click', () => {
  const next = audioBtn.getAttribute('aria-checked') !== 'true';
  audioBtn.setAttribute('aria-checked', String(next));
  audio.setEnabled(next);
  audio.setRainNoise(busState.weather === 'rain');
});

if (gpsCollapseBtn && gpsCard) {
  gpsCollapseBtn.addEventListener('click', () => {
    const collapsed = gpsCard.classList.toggle('is-collapsed');
    gpsCollapseBtn.setAttribute('aria-expanded', String(!collapsed));
    gpsCollapseBtn.textContent = collapsed ? 'GPS' : 'Hide';
  });
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || e.key === 'ArrowUp') keys.up = true;
  if (k === 's' || e.key === 'ArrowDown') keys.down = true;
  if (k === 'a' || e.key === 'ArrowLeft') keys.left = true;
  if (k === 'd' || e.key === 'ArrowRight') keys.right = true;

  if (e.repeat) return;

  if (k === 'q') {
    busState.leftSignal = !busState.leftSignal;
    if (busState.leftSignal) busState.rightSignal = false;
    syncDriverDeckUi();
  } else if (k === 'e') {
    busState.rightSignal = !busState.rightSignal;
    if (busState.rightSignal) busState.leftSignal = false;
    syncDriverDeckUi();
  } else if (k === 'h') {
    busState.hazards = !busState.hazards;
    syncDriverDeckUi();
  } else if (k === 'l') {
    cycleHeadlights();
  } else if (k === 'v') {
    cycleWipers();
  } else if (k === 'i') {
    busState.cabinLightsOn = !busState.cabinLightsOn;
    syncDriverDeckUi();
  } else if (k === 't') {
    setWeatherMode(busState.weather === 'rain' ? 'clear' : 'rain');
  } else if (k === 'o') {
    if (Math.abs(busState.speedMs) < 1.2) setDoorTarget(busState.doorTarget < 0.5);
    else showToast('Stop bus before opening doors');
  } else if (k === 'x') {
    busState.hornActive = true;
    audio.setHorn(true);
    if (hornBtn) hornBtn.classList.add('is-pressed');
  } else if (k === '1') {
    setGear('P');
  } else if (k === '2') {
    setGear('R');
  } else if (k === '3') {
    setGear('N');
  } else if (k === '4') {
    setGear('D');
  } else if (e.code === 'Space') {
    e.preventDefault();
    if (busState.manualMode) {
      toggleHandbrake();
    } else if (Math.abs(busState.speedMs) < 0.8) {
      setDoorTarget(busState.doorTarget < 0.5);
    }
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || e.key === 'ArrowUp') keys.up = false;
  if (k === 's' || e.key === 'ArrowDown') keys.down = false;
  if (k === 'a' || e.key === 'ArrowLeft') keys.left = false;
  if (k === 'd' || e.key === 'ArrowRight') keys.right = false;
  if (k === 'x') {
    busState.hornActive = false;
    audio.setHorn(false);
    if (hornBtn) hornBtn.classList.remove('is-pressed');
  }
});

/* --------------------------------------------------------------------------
   Inside-Bus Pointer Look & Interactive 3D Raycast (STOP / NFC)
   -------------------------------------------------------------------------- */
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let dragActive = false;
let downX = 0;
let downY = 0;
let lastX = 0;
let lastY = 0;

canvas.addEventListener('pointerdown', (e) => {
  dragActive = true;
  downX = e.clientX;
  downY = e.clientY;
  lastX = e.clientX;
  lastY = e.clientY;
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragActive) return;
  if (busState.cameraMode === 'interior' || busState.cameraMode === 'driver') {
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    busState.interiorYaw = THREE.MathUtils.clamp(busState.interiorYaw - dx * 0.004, -1.65, 1.65);
    busState.interiorPitch = THREE.MathUtils.clamp(busState.interiorPitch - dy * 0.003, -0.45, 0.45);
  }
  lastX = e.clientX;
  lastY = e.clientY;
});

canvas.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
  dragActive = false;
  if (moved > 6) return;

  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(bus.body.children, true);
  for (const hit of hits) {
    const tag = hit.object?.userData?.interactive;
    if (tag === 'stop') {
      triggerStopRequest();
      break;
    }
    if (tag === 'nfc') {
      triggerNfcTap();
      break;
    }
  }
});

/* --------------------------------------------------------------------------
   Resize Handling & Main Loop
   -------------------------------------------------------------------------- */
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  gradePass.uniforms.uResolution.value.set(w * dpr, h * dpr);
});

const initialTransform = computeBusTransform(0, LANE_OFFSET, 0);
bus.group.position.copy(initialTransform.pos);
bus.group.quaternion.copy(initialTransform.quat);
previousBusPos.copy(initialTransform.pos);
snapCameraToMode('station');
syncDriverDeckUi();

let lastTime = performance.now();
let ledRefreshTimer = 0;
let blinkerTimer = 0;
let blinkPhase = false;
let reverseBeepTimer = 0;
let doorInterlockWarnTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  // Turn signal / hazard flasher relay cadence (~1.35 Hz)
  const anySignal = busState.leftSignal || busState.rightSignal || busState.hazards;
  if (anySignal) {
    blinkerTimer += dt;
    if (blinkerTimer >= 0.37) {
      blinkerTimer = 0;
      blinkPhase = !blinkPhase;
      audio.playSignalTick(blinkPhase);
    }
  } else {
    blinkerTimer = 0;
    blinkPhase = false;
  }

  const leftBlink = blinkPhase && (busState.leftSignal || busState.hazards);
  const rightBlink = blinkPhase && (busState.rightSignal || busState.hazards);

  // Reverse warning chime when in Reverse gear
  if (busState.manualMode && busState.gear === 'R' && !busState.handbrake) {
    reverseBeepTimer += dt;
    if (reverseBeepTimer >= 0.72) {
      reverseBeepTimer = 0;
      audio.playReverseBeep();
    }
  } else {
    reverseBeepTimer = 0;
  }

  if (doorInterlockWarnTimer > 0) doorInterlockWarnTimer -= dt;

  const prevSpeed = busState.speedMs;
  busState.throttle = 0;
  busState.braking = false;

  if (busState.manualMode) {
    // Realistic Manual Bus Driving Physics (Steering + Ackermann Yaw + Gears + Air Brakes)
    const steerInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    const maxSteer = 0.48;
    if (steerInput !== 0) {
      busState.steerWheel = THREE.MathUtils.clamp(
        busState.steerWheel + steerInput * dt * 1.35,
        -maxSteer,
        maxSteer
      );
    } else {
      // Natural self-centering steering wheel return torque
      const returnRate = 2.6 + Math.abs(busState.speedMs) * 0.25;
      busState.steerWheel = THREE.MathUtils.lerp(busState.steerWheel, 0, Math.min(1, dt * returnRate));
    }

    const doorsOpen = busState.doorProgress > 0.08;
    if (keys.up && doorsOpen && doorInterlockWarnTimer <= 0) {
      showToast('Close doors (O) before accelerating');
      doorInterlockWarnTimer = 2.2;
    }

    if (busState.handbrake || busState.gear === 'P') {
      busState.braking = true;
      busState.speedMs = THREE.MathUtils.lerp(busState.speedMs, 0, Math.min(1, dt * 8.5));
    } else if (keys.down) {
      // Service braking (with air-brake stopping feel)
      busState.braking = true;
      busState.speedMs = THREE.MathUtils.lerp(busState.speedMs, 0, Math.min(1, dt * 5.2));
      if (Math.abs(busState.speedMs) < 0.15) busState.speedMs = 0;
    } else if (keys.up && !doorsOpen) {
      busState.throttle = 1;
      if (busState.gear === 'D') {
        const targetForward = 18.8; // ~68 km/h top corridor speed
        busState.speedMs = THREE.MathUtils.lerp(busState.speedMs, targetForward, Math.min(1, dt * 0.65));
      } else if (busState.gear === 'R') {
        const targetRev = -4.2; // ~15 km/h reverse
        busState.speedMs = THREE.MathUtils.lerp(busState.speedMs, targetRev, Math.min(1, dt * 1.4));
      } else {
        // Neutral coasts gently
        busState.speedMs *= Math.max(0, 1 - dt * 0.45);
      }
    } else {
      // Gentle EV regenerative coasting drag
      busState.speedMs *= Math.max(0, 1 - dt * 0.72);
      if (Math.abs(busState.speedMs) < 0.06) busState.speedMs = 0;
    }

    // Ackermann bicycle-model yaw & road-relative lateral lane movement
    const wheelbase = 6.2;
    const yawRate = (busState.speedMs / wheelbase) * Math.tan(busState.steerWheel);
    busState.headingOffset = THREE.MathUtils.clamp(
      busState.headingOffset + yawRate * dt,
      -0.46,
      0.46
    );

    // Move laterally across Route 138 boulevard lanes (-5.4m left curb bay .. +5.4m outer lane)
    const lateralVel = -Math.sin(busState.headingOffset) * busState.speedMs;
    const longitudinalVel = Math.cos(busState.headingOffset) * busState.speedMs;
    busState.laneOffset += lateralVel * dt;

    // Soft concrete curb guardrails along both boulevard edges
    if (busState.laneOffset < -5.3) {
      busState.laneOffset = -5.3;
      busState.headingOffset = Math.min(0, busState.headingOffset * 0.5);
    } else if (busState.laneOffset > 5.3) {
      busState.laneOffset = 5.3;
      busState.headingOffset = Math.max(0, busState.headingOffset * 0.5);
    }

    // Gentle lane alignment assist when steering wheel is centered
    if (steerInput === 0 && Math.abs(busState.speedMs) > 0.4) {
      busState.headingOffset = THREE.MathUtils.lerp(busState.headingOffset, 0, Math.min(1, dt * 1.6));
    }

    busState.t = wrapProgress(busState.t + (longitudinalVel * dt) / splineLengthMeters);
  } else {
    // Automatic Route 138 GPS Cruise Mode
    let desiredSpeed = 0;
    if (busState.autoGps) {
      if (busState.dwellTimer > 0) {
        busState.dwellTimer -= dt;
        desiredSpeed = 0;
        busState.braking = true;
        setDoorTarget(true);
        if (busState.dwellTimer <= 0) {
          setDoorTarget(false);
          busState.stopRequested = false;
          bus.setStopRequested(false);
          stopBtn.setAttribute('aria-checked', 'false');
        }
      } else if (busState.doorProgress > 0.04) {
        desiredSpeed = 0;
        busState.braking = true;
      } else {
        let approachingStop = null;
        for (const s of ROUTE_STOPS) {
          let deltaT = s.t - busState.t;
          if (deltaT < 0) deltaT += 1;
          const distM = deltaT * splineLengthMeters;
          if (distM > 0.5 && distM < 22 && s.id !== busState.lastStoppedId) {
            approachingStop = { stop: s, distM };
            break;
          }
        }

        if (approachingStop) {
          if (approachingStop.distM < 2.2) {
            busState.dwellTimer = 3.2;
            busState.lastStoppedId = approachingStop.stop.id;
            desiredSpeed = 0;
            busState.braking = true;
            setDoorTarget(true);
            showToast(`Arrived at ${approachingStop.stop.name}`);
          } else {
            desiredSpeed = Math.max(3.5, approachingStop.distM * 0.65);
            busState.braking = true;
          }
        } else {
          desiredSpeed = busState.targetSpeedMs;
          busState.throttle = 0.7;
          if (busState.t > 0.03) {
            const currentStopMatch = ROUTE_STOPS.find((s) => Math.abs(s.t - busState.t) < 0.02);
            if (!currentStopMatch) busState.lastStoppedId = '';
          }
        }
      }
    } else {
      busState.braking = true;
    }

    const accelRate = desiredSpeed > busState.speedMs ? 4.8 : 7.5;
    busState.speedMs = THREE.MathUtils.lerp(busState.speedMs, desiredSpeed, Math.min(1, dt * accelRate));
    if (Math.abs(busState.speedMs) < 0.05 && desiredSpeed === 0) busState.speedMs = 0;

    // Smoothly return bus to standard transit lane if returning from manual lane change
    busState.laneOffset = THREE.MathUtils.lerp(busState.laneOffset, LANE_OFFSET, Math.min(1, dt * 1.8));
    busState.headingOffset = THREE.MathUtils.lerp(busState.headingOffset, 0, Math.min(1, dt * 3.0));
    busState.t = wrapProgress(busState.t + (busState.speedMs * dt) / splineLengthMeters);
  }

  busState.accel = (busState.speedMs - prevSpeed) / Math.max(0.001, dt);
  busState.doorProgress = THREE.MathUtils.lerp(
    busState.doorProgress,
    busState.doorTarget,
    Math.min(1, dt * 4.5)
  );

  const { pos, quat, roadSteer } = computeBusTransform(
    busState.t,
    busState.laneOffset,
    busState.headingOffset
  );
  const deltaPos = pos.clone().sub(previousBusPos);
  previousBusPos.copy(pos);

  busWorldPos.copy(pos);
  busWorldQuat.copy(quat);
  bus.group.position.copy(pos);
  bus.group.quaternion.copy(quat);

  const visualSteer = busState.manualMode ? busState.steerWheel : roadSteer;

  bus.update(dt, {
    speedMs: busState.speedMs,
    steerAngle: visualSteer,
    doorProgress: busState.doorProgress,
    accel: busState.accel,
    braking: busState.braking || (Math.abs(busState.speedMs) < 0.1 && busState.doorProgress > 0.2),
    reversing: busState.manualMode && busState.gear === 'R',
    leftBlink,
    rightBlink,
    headlightMode: busState.headlightMode,
    wiperMode: busState.wiperMode,
    cabinLightsOn: busState.cabinLightsOn,
    throttle: busState.throttle,
    handbrake: busState.handbrake,
  });

  world.update(dt, pos, quat, busState.speedMs);

  if (busState.cameraMode === 'station' || busState.cameraMode === 'orbit') {
    camera.position.add(deltaPos);
    orbitControls.target.add(deltaPos);
    orbitControls.update();
  } else if (busState.cameraMode === 'interior') {
    tempOffset.set(0.0, 1.72, 2.75).applyQuaternion(quat).add(pos);
    camera.position.copy(tempOffset);

    const lookDir = new THREE.Vector3(0, -0.05, -7.2);
    lookDir.applyEuler(new THREE.Euler(busState.interiorPitch, busState.interiorYaw, 0, 'YXZ'));
    tempTarget.copy(lookDir).applyQuaternion(quat).add(tempOffset);
    camera.lookAt(tempTarget);
  } else if (busState.cameraMode === 'driver') {
    tempOffset.set(0.66, 1.48, -4.48).applyQuaternion(quat).add(pos);
    camera.position.copy(tempOffset);

    const lookDir = new THREE.Vector3(-0.04, -1.55, -10.0);
    lookDir.applyEuler(new THREE.Euler(busState.interiorPitch, busState.interiorYaw, 0, 'YXZ'));
    tempTarget.copy(lookDir).applyQuaternion(quat).add(tempOffset);
    camera.lookAt(tempTarget);
  } else if (busState.cameraMode === 'chase') {
    tempOffset.set(3.0, 4.8, 12.8).applyQuaternion(quat).add(pos);
    tempTarget.set(0, 1.55, -3.8).applyQuaternion(quat).add(pos);
    camera.position.lerp(tempOffset, Math.min(1, dt * 6));
    camera.lookAt(tempTarget);
  }

  const gps = getGpsStateAtProgress(busState.t);
  const speedKmh = Math.round(Math.abs(busState.speedMs) * 3.6);
  const progressPct = Math.round((gps.km / TOTAL_ROUTE_KM) * 100);
  audio.updateMotor(speedKmh);

  coordsEl.textContent = `${formatCoord(gps.lat, 'N', 'S')}, ${formatCoord(gps.lng, 'E', 'W')}`;
  speedEl.textContent =
    busState.manualMode && busState.gear === 'R' && speedKmh > 0
      ? `-${speedKmh} km/h`
      : `${speedKmh} km/h`;
  progressEl.textContent = `${progressPct}%`;
  barSpeedEl.style.width = `${Math.min(100, Math.round((speedKmh / 68) * 100))}%`;
  barProgressEl.style.width = `${Math.min(100, progressPct)}%`;
  nextStopEl.textContent = `${gps.toStop.name} (${gps.distToNextKm.toFixed(1)} km)`;
  sectorNameEl.textContent = gps.sector;

  ledRefreshTimer += dt;
  if (ledRefreshTimer > 0.25) {
    ledRefreshTimer = 0;
    textures.dashCluster.update(speedKmh, busState.doorProgress > 0.4, gps.toStop.name, {
      gear: busState.manualMode ? busState.gear : busState.speedMs < 0.2 ? 'N' : 'D',
      leftBlink,
      rightBlink,
      headlightMode: busState.headlightMode,
      handbrake: busState.handbrake,
      wiperMode: busState.wiperMode,
    });
    if (busState.stopRequested) {
      textures.interiorLed.update('STOP REQUESTED', `NEXT: ${gps.toStop.name.toUpperCase()}`, true);
    } else {
      textures.interiorLed.update(
        `NEXT: ${gps.toStop.name.toUpperCase()}`,
        `${gps.distToNextKm.toFixed(1)} KM  •  ROUTE 138`,
        false
      );
    }
  }

  gradePass.uniforms.uTime.value = now * 0.001;
  gpsMap.update(gps);
  composer.render();
}

requestAnimationFrame(animate);
