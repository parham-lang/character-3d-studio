import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ---------------------------------------------------------------------------
// Character Catalog (real GLB files downloaded from official mrdoob/three.js)
// ---------------------------------------------------------------------------
const CHARACTERS = {
  robot: {
    id: 'robot',
    label: 'ربات',
    file: './models/RobotExpressive.glb',
    fileName: 'RobotExpressive.glb',
    targetHeight: 2.15,
    facingOffset: 0, // Faces +Z natively
    hasFaceExpressions: true,
    idleAnim: 'Idle',
    walkAnim: 'Walking',
    runAnim: 'Running',
    jumpAnim: 'Jump',
    defaultAnim: 'Walking',
    loopAnims: new Set(['Idle', 'Walking', 'Running', 'Dance', 'Sitting', 'Standing', 'Death']),
    onceAnims: new Set(['Jump', 'Yes', 'No', 'Wave', 'Punch', 'ThumbsUp', 'WalkJump']),
    walkSpeed: 2.2,
    runSpeed: 4.8,
    sourceText: 'RobotExpressive.glb · ۴۵۴ کیلوبایت · مخزن رسمی Three.js · ۱۴ انیمیشن و ۳ حالت چهره',
    cameraPos: [3.8, 2.7, 5.2],
    cameraTargetY: 1.02,
  },
  fox: {
    id: 'fox',
    label: 'روباه',
    file: './models/Fox.glb',
    fileName: 'Fox.glb',
    targetHeight: 1.15,
    facingOffset: 0,
    hasFaceExpressions: false,
    idleAnim: 'Survey',
    walkAnim: 'Walk',
    runAnim: 'Run',
    jumpAnim: null,
    defaultAnim: 'Walk',
    loopAnims: new Set(['Survey', 'Walk', 'Run']),
    onceAnims: new Set([]),
    walkSpeed: 1.85,
    runSpeed: 4.5,
    sourceText: 'Fox.glb · ۱۶۰ کیلوبایت · نمونه رسمی Khronos glTF · ۳ انیمیشن اسکلت‌دار',
    cameraPos: [3.0, 2.0, 4.0],
    cameraTargetY: 0.55,
  },
  horse: {
    id: 'horse',
    label: 'اسب',
    file: './models/Horse.glb',
    fileName: 'Horse.glb',
    targetHeight: 1.85,
    facingOffset: 0,
    hasFaceExpressions: false,
    idleAnim: 'horse_A_',
    walkAnim: 'horse_A_',
    runAnim: 'horse_A_',
    jumpAnim: null,
    defaultAnim: 'horse_A_',
    loopAnims: new Set(['horse_A_']),
    onceAnims: new Set([]),
    walkSpeed: 3.4,
    runSpeed: 5.2,
    sourceText: 'Horse.glb · ۱۸۰ کیلوبایت · مخزن رسمی Three.js · انیمیشن چهارنعل morph-target',
    cameraPos: [3.8, 2.4, 5.0],
    cameraTargetY: 0.92,
  },
};

const ANIM_LABELS = {
  Idle: 'ایستاده',
  Walking: 'راه‌رفتن',
  Walk: 'راه‌رفتن',
  Running: 'دویدن',
  Run: 'دویدن',
  Survey: 'نگاه و بررسی',
  horse_A_: 'چهارنعل',
  Dance: 'رقص',
  Jump: 'پرش',
  WalkJump: 'پرش در حرکت',
  Wave: 'دست تکان‌دادن',
  Punch: 'مشت',
  Yes: 'بله',
  No: 'نه',
  ThumbsUp: 'لایک',
  Sitting: 'نشستن',
  Standing: 'بلندشدن',
  Death: 'افتادن',
};

const EXPR_LABELS = {
  Angry: 'عصبانی',
  Surprised: 'متعجب',
  Sad: 'غمگین',
};

const MODE_LABELS = {
  roam: 'گشت آزاد',
  manual: 'کنترل کیبورد',
  inplace: 'درجا',
};

// ---------------------------------------------------------------------------
// DOM Refs
// ---------------------------------------------------------------------------
const canvas = document.getElementById('scene-canvas');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingText = document.getElementById('loading-text');
const loadingSub = document.getElementById('loading-sub');
const animGrid = document.getElementById('anim-grid');
const animCount = document.getElementById('anim-count');
const expressionsSection = document.getElementById('expressions-section');
const expressionsList = document.getElementById('expressions-list');
const modelInfo = document.getElementById('model-info');
const statusAnim = document.getElementById('status-anim');
const statusMode = document.getElementById('status-mode');
const statusPos = document.getElementById('status-pos');
const speedSlider = document.getElementById('speed-slider');
const speedVal = document.getElementById('speed-val');
const btnPlayPause = document.getElementById('btn-playpause');
const iconPause = document.getElementById('icon-pause');
const iconPlay = document.getElementById('icon-play');
const btnTheme = document.getElementById('btn-theme');
const iconMoon = document.getElementById('icon-moon');
const iconSun = document.getElementById('icon-sun');
const btnResetCam = document.getElementById('btn-reset-cam');
const btnAutoRotate = document.getElementById('btn-autorotate');
const btnTogglePanel = document.getElementById('btn-toggle-panel');
const controlPanel = document.getElementById('control-panel');
const dpad = document.getElementById('dpad');
const errorBanner = document.getElementById('error-banner');

// ---------------------------------------------------------------------------
// Scene Setup
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const pmremGenerator = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
scene.environment = envRT.texture;
roomEnv.dispose();
pmremGenerator.dispose();

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(3.8, 2.7, 5.2);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.8;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 1.05, 0);
controls.update();

// Lighting
const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.75);
hemiLight.position.set(0, 15, 0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.8);
keyLight.position.set(5, 10, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 30;
const shadowBound = 8;
keyLight.shadow.camera.left = -shadowBound;
keyLight.shadow.camera.right = shadowBound;
keyLight.shadow.camera.top = shadowBound;
keyLight.shadow.camera.bottom = -shadowBound;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xcce7ff, 0.9);
rimLight.position.set(-6, 5, -6);
scene.add(rimLight);

// Studio Floor & Architectural Concentric Rings
const floorGeo = new THREE.CircleGeometry(32, 96);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0xe6eaef,
  roughness: 0.92,
  metalness: 0.0,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const ringGroup = new THREE.Group();
scene.add(ringGroup);

const ringMat = new THREE.MeshBasicMaterial({
  color: 0x0f172a,
  transparent: true,
  opacity: 0.08,
  depthWrite: false,
});

[1.4, 2.8, 4.2, 5.6].forEach((radius, idx) => {
  const geo = new THREE.RingGeometry(radius - 0.014, radius + 0.014, 96);
  const mesh = new THREE.Mesh(geo, ringMat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002 + idx * 0.0003;
  ringGroup.add(mesh);
});

// Subtle path preview ring for free roam
const pathPoints = [];
const pathSegments = 140;
for (let i = 0; i <= pathSegments; i++) {
  const t = (i / pathSegments) * Math.PI * 2;
  pathPoints.push(getRoamPosition(t));
}
const pathGeo = new THREE.BufferGeometry().setFromPoints(pathPoints);
const pathMat = new THREE.LineBasicMaterial({
  color: 0x0f766e,
  transparent: true,
  opacity: 0.28,
});
const roamPathLine = new THREE.Line(pathGeo, pathMat);
roamPathLine.position.y = 0.008;
scene.add(roamPathLine);

// Ground target indicator under character
const shadowRingGeo = new THREE.RingGeometry(0.42, 0.47, 48);
const shadowRingMat = new THREE.MeshBasicMaterial({
  color: 0x0f766e,
  transparent: true,
  opacity: 0.42,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const charRing = new THREE.Mesh(shadowRingGeo, shadowRingMat);
charRing.rotation.x = -Math.PI / 2;
charRing.position.y = 0.01;
scene.add(charRing);

// Footprint / motion trail pool
const TRAIL_COUNT = 20;
const trailGroup = new THREE.Group();
scene.add(trailGroup);
const trailGeo = new THREE.CircleGeometry(0.08, 16);
const trails = [];
for (let i = 0; i < TRAIL_COUNT; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x0f766e,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const m = new THREE.Mesh(trailGeo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.009;
  trailGroup.add(m);
  trails.push({ mesh: m, mat, life: 0 });
}
let trailIndex = 0;
let trailTimer = 0;

// Theme palette
const THEMES = {
  light: {
    bg: 0xeef1f5,
    fogNear: 12,
    fogFar: 30,
    floor: 0xe6eaef,
    ringColor: 0x0f172a,
    ringOpacity: 0.08,
    accent: 0x0f766e,
    hemiSky: 0xf8fafc,
    hemiGround: 0xcbd5e1,
    hemiIntensity: 0.65,
    keyIntensity: 1.55,
    rimColor: 0xcce7ff,
    rimIntensity: 0.75,
    exposure: 0.96,
    envIntensity: 0.72,
  },
  dark: {
    bg: 0x12161c,
    fogNear: 10,
    fogFar: 28,
    floor: 0x181d25,
    ringColor: 0xe2e8f0,
    ringOpacity: 0.09,
    accent: 0x2dd4bf,
    hemiSky: 0x94a3b8,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.48,
    keyIntensity: 1.48,
    rimColor: 0x5eead4,
    rimIntensity: 0.95,
    exposure: 0.94,
    envIntensity: 0.52,
  },
};

let currentTheme = 'light';
function applyTheme(name) {
  currentTheme = name;
  document.body.dataset.theme = name;
  const t = THEMES[name];
  scene.background = new THREE.Color(t.bg);
  scene.fog = new THREE.Fog(t.bg, t.fogNear, t.fogFar);
  scene.environmentIntensity = t.envIntensity;
  floorMat.color.setHex(t.floor);
  ringMat.color.setHex(t.ringColor);
  ringMat.opacity = t.ringOpacity;
  pathMat.color.setHex(t.accent);
  shadowRingMat.color.setHex(t.accent);
  trails.forEach((tr) => tr.mat.color.setHex(t.accent));
  hemiLight.color.setHex(t.hemiSky);
  hemiLight.groundColor.setHex(t.hemiGround);
  hemiLight.intensity = t.hemiIntensity;
  keyLight.intensity = t.keyIntensity;
  rimLight.color.setHex(t.rimColor);
  rimLight.intensity = t.rimIntensity;
  renderer.toneMappingExposure = t.exposure;

  iconMoon.classList.toggle('hidden', name === 'dark');
  iconSun.classList.toggle('hidden', name !== 'dark');
}
applyTheme('light');

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const loader = new GLTFLoader();
const modelCache = new Map();
const clock = new THREE.Clock();

let activeCharId = 'robot';
let activeConfig = CHARACTERS.robot;
let characterPivot = null;
let mixer = null;
let actions = {};
let activeAction = null;
let activeAnimName = null;
let previousLoopAnim = null;
let faceMesh = null;

let moveMode = 'roam'; // 'roam' | 'manual' | 'inplace'
let isPaused = false;
let speedScale = 1.0;

// Roam path state (smooth figure-8 / lemniscate inside the studio)
let roamT = 0;
let roamHeading = 0;
const tmpTarget = new THREE.Vector3();
const tmpForward = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const moveVec = new THREE.Vector3();
const prevPivotPos = new THREE.Vector3();

// Keyboard state
const pressedKeys = new Set();

function getRoamPosition(t) {
  const x = Math.sin(t) * 3.1;
  const z = Math.sin(t * 2) * 1.45;
  return new THREE.Vector3(x, 0, z);
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.classList.remove('hidden');
  setTimeout(() => errorBanner.classList.add('hidden'), 5000);
}

function setLoading(visible, fileName = '') {
  if (visible) {
    loadingSub.textContent = fileName;
    loadingOverlay.classList.remove('hidden', 'fade-out');
  } else {
    loadingOverlay.classList.add('fade-out');
    setTimeout(() => loadingOverlay.classList.add('hidden'), 300);
  }
}

function getOrLoadGLTF(charId) {
  const cfg = CHARACTERS[charId];
  if (!cfg) return Promise.reject(new Error(`Unknown character: ${charId}`));
  if (!modelCache.has(charId)) {
    const p = new Promise((resolve, reject) => {
      loader.load(cfg.file, resolve, undefined, (err) => {
        modelCache.delete(charId);
        reject(err);
      });
    });
    modelCache.set(charId, p);
  }
  return modelCache.get(charId);
}

// ---------------------------------------------------------------------------
// Load & Switch Characters
// ---------------------------------------------------------------------------
async function loadCharacter(charId) {
  const cfg = CHARACTERS[charId];
  if (!cfg) return;

  activeCharId = charId;
  activeConfig = cfg;

  document.querySelectorAll('.char-btn').forEach((btn) => {
    const active = btn.dataset.char === charId;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  setLoading(true, cfg.fileName);

  try {
    const gltf = await getOrLoadGLTF(charId);

    // Remove previous character
    if (characterPivot) {
      scene.remove(characterPivot);
    }
    if (mixer) {
      mixer.stopAllAction();
      mixer.removeEventListener('finished', onActionFinished);
      mixer = null;
    }
    actions = {};
    activeAction = null;
    activeAnimName = null;
    faceMesh = null;

    // Create normalized pivot wrapper
    const pivot = new THREE.Group();
    const root = gltf.scene;
    root.rotation.set(0, cfg.facingOffset, 0);
    root.position.set(0, 0, 0);
    root.scale.set(1, 1, 1);

    // Enable shadows and tune material roughness cleanly
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.morphTargetDictionary && obj.morphTargetInfluences && !faceMesh) {
          faceMesh = obj;
        }
      }
    });

    pivot.add(root);
    pivot.updateMatrixWorld(true);

    // Scale to consistent studio height and ground feet precisely at y = 0
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = size.y > 0 ? cfg.targetHeight / size.y : 1;
    root.scale.setScalar(scale);
    root.updateMatrixWorld(true);

    const groundedBox = new THREE.Box3().setFromObject(root);
    root.position.y -= groundedBox.min.y;

    characterPivot = pivot;
    if (moveMode === 'roam') {
      const startPos = getRoamPosition(roamT);
      const nextPos = getRoamPosition(roamT + 0.02);
      roamHeading = Math.atan2(nextPos.x - startPos.x, nextPos.z - startPos.z);
      characterPivot.position.copy(startPos);
      characterPivot.rotation.y = roamHeading;
    } else {
      characterPivot.position.set(0, 0, 0);
      characterPivot.rotation.y = 0;
    }
    prevPivotPos.copy(characterPivot.position);
    scene.add(characterPivot);

    // Setup animation mixer
    mixer = new THREE.AnimationMixer(root);
    mixer.addEventListener('finished', onActionFinished);

    gltf.animations.forEach((clip) => {
      const action = mixer.clipAction(clip);
      if (cfg.onceAnims.has(clip.name)) {
        action.clampWhenFinished = true;
        action.setLoop(THREE.LoopOnce, 1);
      } else if (clip.name === 'Death' || clip.name === 'Sitting') {
        action.clampWhenFinished = true;
        action.setLoop(THREE.LoopOnce, 1);
      }
      actions[clip.name] = action;
    });

    // Build UI controls
    buildAnimationButtons(gltf.animations.map((c) => c.name));
    buildExpressionSliders();
    modelInfo.textContent = cfg.sourceText;

    // Pick starting animation based on mode
    const initialAnim = moveMode === 'roam' ? cfg.walkAnim : moveMode === 'manual' ? cfg.idleAnim : cfg.defaultAnim;
    previousLoopAnim = initialAnim;
    playAnimation(initialAnim, 0.1);

    // Smooth camera framing for this character
    resetCamera();
    setLoading(false);
  } catch (err) {
    console.error('Failed to load GLB model:', err);
    showError(`خطا در بارگذاری مدل ${cfg.fileName}`);
    setLoading(false);
  }
}

function buildAnimationButtons(animNames) {
  animGrid.innerHTML = '';
  animCount.textContent = String(animNames.length);

  // Order nicely: primary locomotion first
  const priority = [
    activeConfig.idleAnim,
    activeConfig.walkAnim,
    activeConfig.runAnim,
    'Dance',
    'Jump',
    'WalkJump',
    'Wave',
    'ThumbsUp',
    'Punch',
    'Yes',
    'No',
    'agree',
    'headShake',
    'Sitting',
    'Standing',
    'sneak_pose',
    'sad_pose',
    'TPose',
    'Death',
  ].filter(Boolean);

  const sorted = [...animNames].sort((a, b) => {
    const ia = priority.indexOf(a);
    const ib = priority.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  sorted.forEach((name) => {
    const btn = document.createElement('button');
    btn.className = 'anim-btn';
    btn.dataset.anim = name;
    btn.textContent = ANIM_LABELS[name] || name;
    btn.title = name;
    btn.addEventListener('click', () => {
      if (activeConfig.loopAnims.has(name) && name !== 'Death' && name !== 'Sitting') {
        previousLoopAnim = name;
      }
      playAnimation(name, 0.25);
    });
    animGrid.appendChild(btn);
  });
}

function buildExpressionSliders() {
  expressionsList.innerHTML = '';
  if (!activeConfig.hasFaceExpressions || !faceMesh || !faceMesh.morphTargetDictionary) {
    expressionsSection.classList.add('hidden');
    return;
  }

  const keys = Object.keys(faceMesh.morphTargetDictionary);
  if (keys.length === 0) {
    expressionsSection.classList.add('hidden');
    return;
  }

  expressionsSection.classList.remove('hidden');
  keys.forEach((exprName) => {
    const idx = faceMesh.morphTargetDictionary[exprName];
    const row = document.createElement('div');
    row.className = 'expr-row';

    const label = document.createElement('span');
    label.className = 'expr-label';
    label.textContent = EXPR_LABELS[exprName] || exprName;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.02';
    slider.value = String(faceMesh.morphTargetInfluences[idx] || 0);

    const val = document.createElement('span');
    val.className = 'expr-val mono';
    val.textContent = Number(slider.value).toFixed(1);

    slider.addEventListener('input', () => {
      const v = parseFloat(slider.value);
      faceMesh.morphTargetInfluences[idx] = v;
      val.textContent = v.toFixed(1);
    });

    row.append(label, slider, val);
    expressionsList.appendChild(row);
  });
}

function playAnimation(name, fadeDuration = 0.25) {
  const next = actions[name];
  if (!next) return;

  if (activeAction && activeAction !== next) {
    activeAction.fadeOut(fadeDuration);
  }

  next.reset();
  if (activeConfig.onceAnims.has(name) || name === 'Death' || name === 'Sitting') {
    next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
  } else {
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = false;
  }
  next.setEffectiveTimeScale(1);
  next.setEffectiveWeight(1);
  next.fadeIn(fadeDuration).play();

  activeAction = next;
  activeAnimName = name;

  document.querySelectorAll('.anim-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.anim === name);
  });
  statusAnim.textContent = ANIM_LABELS[name] || name;
}

function onActionFinished() {
  if (!activeAnimName) return;
  if (activeConfig.onceAnims.has(activeAnimName)) {
    const fallback = previousLoopAnim && actions[previousLoopAnim] ? previousLoopAnim : activeConfig.idleAnim;
    playAnimation(fallback, 0.22);
  }
}

// ---------------------------------------------------------------------------
// Controls & Interactions
// ---------------------------------------------------------------------------
function setMoveMode(mode) {
  moveMode = mode;
  statusMode.textContent = MODE_LABELS[mode] || mode;

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  dpad.classList.toggle('hidden', mode !== 'manual');
  roamPathLine.visible = mode === 'roam';

  if (mode === 'roam') {
    if (actions[activeConfig.walkAnim] && activeAnimName !== activeConfig.runAnim && activeAnimName !== activeConfig.walkAnim) {
      previousLoopAnim = activeConfig.walkAnim;
      playAnimation(activeConfig.walkAnim, 0.28);
    }
  } else if (mode === 'manual') {
    if (actions[activeConfig.idleAnim]) {
      previousLoopAnim = activeConfig.idleAnim;
      playAnimation(activeConfig.idleAnim, 0.22);
    }
  }
}

function resetCamera() {
  const cfg = activeConfig;
  const cx = characterPivot ? characterPivot.position.x : 0;
  const cz = characterPivot ? characterPivot.position.z : 0;
  camera.position.set(cx + cfg.cameraPos[0], cfg.cameraPos[1], cz + cfg.cameraPos[2]);
  controls.target.set(cx, cfg.cameraTargetY, cz);
  controls.update();
}

document.querySelectorAll('.char-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.char;
    if (id !== activeCharId) loadCharacter(id);
  });
});

document.querySelectorAll('.seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => setMoveMode(btn.dataset.mode));
});

speedSlider.addEventListener('input', () => {
  speedScale = parseFloat(speedSlider.value);
  speedVal.textContent = `${speedScale.toFixed(1)}x`;
});

btnPlayPause.addEventListener('click', () => {
  isPaused = !isPaused;
  iconPause.classList.toggle('hidden', isPaused);
  iconPlay.classList.toggle('hidden', !isPaused);
});

btnTheme.addEventListener('click', () => {
  applyTheme(currentTheme === 'light' ? 'dark' : 'light');
});

btnResetCam.addEventListener('click', resetCamera);

btnAutoRotate.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  controls.autoRotateSpeed = 1.4;
  btnAutoRotate.classList.toggle('active', controls.autoRotate);
});

btnTogglePanel.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('collapsed');
  btnTogglePanel.setAttribute('aria-expanded', String(!collapsed));
});

// Keyboard events
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    if (moveMode === 'manual') e.preventDefault();
  }
  pressedKeys.add(e.code);

  if (moveMode === 'manual' && e.code === 'Space' && activeConfig.jumpAnim && actions[activeConfig.jumpAnim]) {
    const isMoving =
      pressedKeys.has('KeyW') || pressedKeys.has('KeyS') || pressedKeys.has('KeyA') || pressedKeys.has('KeyD') ||
      pressedKeys.has('ArrowUp') || pressedKeys.has('ArrowDown') || pressedKeys.has('ArrowLeft') || pressedKeys.has('ArrowRight');
    const jumpClip = isMoving && actions['WalkJump'] ? 'WalkJump' : activeConfig.jumpAnim;
    playAnimation(jumpClip, 0.15);
  }
});

window.addEventListener('keyup', (e) => {
  pressedKeys.delete(e.code);
});

window.addEventListener('blur', () => pressedKeys.clear());

// On-screen D-Pad bindings
document.querySelectorAll('.dpad-btn').forEach((btn) => {
  const key = btn.dataset.key;
  const press = (ev) => {
    ev.preventDefault();
    pressedKeys.add(key);
    btn.classList.add('active');
    if (key === 'Space' && activeConfig.jumpAnim && actions[activeConfig.jumpAnim]) {
      playAnimation(activeConfig.jumpAnim, 0.15);
    }
  };
  const release = () => {
    pressedKeys.delete(key);
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// Animation Loop
// ---------------------------------------------------------------------------
function updateMovement(dt) {
  if (!characterPivot || isPaused) return;

  prevPivotPos.copy(characterPivot.position);
  let movedDistance = 0;

  if (moveMode === 'roam') {
    const isRunning = activeAnimName === activeConfig.runAnim;
    const isStationaryPose =
      activeAnimName &&
      !['Walking', 'Walk', 'Running', 'Run', 'WalkJump', 'horse_A_'].includes(activeAnimName);

    if (!isStationaryPose) {
      const targetSpeed = isRunning ? activeConfig.runSpeed : activeConfig.walkSpeed;
      // Approximate parameter step so ground speed matches animation stride
      const ahead = getRoamPosition(roamT + 0.01);
      const here = getRoamPosition(roamT);
      const segLen = Math.max(0.0001, ahead.distanceTo(here));
      roamT += (targetSpeed * dt * 0.01) / segLen;

      const nextPos = getRoamPosition(roamT);
      const dx = nextPos.x - characterPivot.position.x;
      const dz = nextPos.z - characterPivot.position.z;
      const targetYaw = Math.atan2(dx, dz);
      const diff = normalizeAngle(targetYaw - characterPivot.rotation.y);
      characterPivot.rotation.y += diff * Math.min(1, dt * 8);
      characterPivot.position.copy(nextPos);
      movedDistance = Math.hypot(dx, dz);
    }
  } else if (moveMode === 'manual') {
    const forward = (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) -
                    (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0);
    const strafe = (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0) -
                   (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0);
    const running = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight');

    camera.getWorldDirection(tmpForward);
    tmpForward.y = 0;
    tmpForward.normalize();
    tmpRight.crossVectors(tmpForward, THREE.Object3D.DEFAULT_UP).normalize();

    moveVec.set(0, 0, 0);
    moveVec.addScaledVector(tmpForward, forward);
    moveVec.addScaledVector(tmpRight, strafe);

    const moving = moveVec.lengthSq() > 0.001;
    if (moving) {
      moveVec.normalize();
      const speed = running ? activeConfig.runSpeed : activeConfig.walkSpeed;
      characterPivot.position.addScaledVector(moveVec, speed * dt);

      // Keep inside stage boundary
      const maxR = 6.2;
      const dist = Math.hypot(characterPivot.position.x, characterPivot.position.z);
      if (dist > maxR) {
        characterPivot.position.x *= maxR / dist;
        characterPivot.position.z *= maxR / dist;
      }

      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      const diff = normalizeAngle(targetYaw - characterPivot.rotation.y);
      characterPivot.rotation.y += diff * Math.min(1, dt * 11);
      movedDistance = speed * dt;

      if (!activeConfig.onceAnims.has(activeAnimName)) {
        const desired = running ? activeConfig.runAnim : activeConfig.walkAnim;
        if (desired && activeAnimName !== desired) {
          previousLoopAnim = desired;
          playAnimation(desired, 0.2);
        }
      }
    } else if (!activeConfig.onceAnims.has(activeAnimName)) {
      if (activeAnimName === activeConfig.walkAnim || activeAnimName === activeConfig.runAnim) {
        previousLoopAnim = activeConfig.idleAnim;
        playAnimation(activeConfig.idleAnim, 0.22);
      }
    }
  }

  // Follow character smoothly with camera orbit target
  const deltaX = characterPivot.position.x - prevPivotPos.x;
  const deltaZ = characterPivot.position.z - prevPivotPos.z;
  if (moveMode !== 'inplace' && (Math.abs(deltaX) > 0.0001 || Math.abs(deltaZ) > 0.0001)) {
    const followFactor = moveMode === 'manual' ? 0.92 : 0.35;
    camera.position.x += deltaX * followFactor;
    camera.position.z += deltaZ * followFactor;
    controls.target.x += deltaX * followFactor;
    controls.target.z += deltaZ * followFactor;
  } else if (moveMode === 'inplace') {
    tmpTarget.set(0, activeConfig.cameraTargetY, 0);
    controls.target.lerp(tmpTarget, Math.min(1, dt * 3));
  }

  // Update ground ring under character
  charRing.position.x = characterPivot.position.x;
  charRing.position.z = characterPivot.position.z;

  // Spawn soft trail dots while walking/running
  trailTimer += dt;
  if (movedDistance > 0.002 && trailTimer > 0.16) {
    trailTimer = 0;
    const t = trails[trailIndex];
    t.mesh.position.x = characterPivot.position.x;
    t.mesh.position.z = characterPivot.position.z;
    t.life = 1.0;
    trailIndex = (trailIndex + 1) % TRAIL_COUNT;
  }

  statusPos.textContent = `\u200E${characterPivot.position.x.toFixed(1)}\u200E, \u200E${characterPivot.position.z.toFixed(1)}\u200E`;
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), 0.05);
  const dt = isPaused ? 0 : rawDt * speedScale;

  if (mixer && !isPaused) {
    mixer.update(dt);
  }

  updateMovement(dt);

  // Fade trail dots
  trails.forEach((t) => {
    if (t.life > 0) {
      t.life = Math.max(0, t.life - rawDt * 0.45);
      t.mat.opacity = t.life * 0.28;
      const s = 0.7 + (1 - t.life) * 0.9;
      t.mesh.scale.set(s, s, 1);
    }
  });

  controls.update();
  renderer.render(scene, camera);
}

// Kick off and preload companion models into cache
loadCharacter('robot');
getOrLoadGLTF('fox').catch(() => {});
getOrLoadGLTF('horse').catch(() => {});
animate();
