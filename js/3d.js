// Three.js ya está cargado globalmente
if (window.__diagLog) {
  window.__diagLog('✅ THREE disponible: ' + (typeof THREE), 'ok');
  window.__diagLog('✅ OrbitControls: ' + (typeof THREE.OrbitControls), 'ok');
  window.__diagLog('✅ RGBELoader: ' + (typeof THREE.RGBELoader), 'ok');
}

// ====== CONFIGURACIÓN ======
const STORAGE_KEY = 'hanukkah_candle_states';
const BURN_DURATION_REAL = 4 * 60 * 60 * 1000;
const BURN_DURATION_DEMO = 3 * 60 * 1000;
const urlParams = new URLSearchParams(window.location.search);
let demoMode = urlParams.get('demo') === '1' || localStorage.getItem('hanukkah_demo') === 'true';
function getBurnDuration() { return demoMode ? BURN_DURATION_DEMO : BURN_DURATION_REAL; }

function getCandleOrderForNight(n) {
  const all = [0, 1, 2, 3, 5, 6, 7, 8];
  return [4, ...all.slice(8 - n)];
}
function getNextCandleToLight(night, litSet) {
  const order = getCandleOrderForNight(night);
  for (let i = 0; i < order.length; i++) if (!litSet.has(order[i])) return order[i];
  return -1;
}

// ====== ESTADO ======
let candleStates = [], currentNight = 1, litCandles = new Set();
function initCandleStates() { candleStates = Array.from({length: 9}, (_, i) => ({ idx: i, litAt: null, consumed: false })); }
function saveCandleStates() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ candleStates, currentNight, savedAt: Date.now() }));
  if (demoMode) localStorage.setItem('hanukkah_demo', 'true');
}
function loadCandleStates() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; } }

let toastTimer = null;
function showToast(msg, tipo) {
  const t = document.getElementById('toast3d');
  t.textContent = msg; t.className = 'show ' + (tipo || '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', 3200);
}

// ====== ESCENA 3D CON REALISMO MÁXIMO ======
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputEncoding = THREE.sRGBEncoding;
document.getElementById('canvas-container').appendChild(renderer.domElement);
camera.position.set(0, 6, 20);
camera.lookAt(0, 3.5, 0);

// ====== ORBIT CONTROLS (control profesional de cámara) ======
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.6;
controls.zoomSpeed = 0.8;
controls.minDistance = 10;
controls.maxDistance = 35;
controls.maxPolarAngle = Math.PI / 2.1;
controls.target.set(0, 3.5, 0);
controls.autoRotate = true;
controls.autoRotateSpeed = 0.5;

// ====== ILUMINACIÓN CINEMATOGRÁFICA ======
const hemi = new THREE.HemisphereLight(0x3a4a6a, 0x1a1408, 0.6);
scene.add(hemi);

const dir = new THREE.DirectionalLight(0xfff4e0, 0.9);
dir.position.set(5, 12, 8);
dir.castShadow = true;
dir.shadow.mapSize.width = 2048;
dir.shadow.mapSize.height = 2048;
dir.shadow.camera.near = 0.5;
dir.shadow.camera.far = 50;
dir.shadow.camera.left = -15;
dir.shadow.camera.right = 15;
dir.shadow.camera.top = 15;
dir.shadow.camera.bottom = -15;
dir.shadow.bias = -0.0005;
scene.add(dir);

const front = new THREE.PointLight(0xffd9a0, 0.4, 40);
front.position.set(0, 6, 12);
scene.add(front);

// ====== CARGAR HDR PARA REFLEJOS REALISTAS ======
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();

new THREE.RGBELoader()
  .load('royal_esplanade_2k.hdr', function(texture) {
    const envMap = pmremGenerator.fromEquirectangular(texture).texture;
    scene.environment = envMap;
    texture.dispose();
    if (window.__diagLog) window.__diagLog('✅ HDR cargado (reflejos realistas)', 'ok');
  }, undefined, function(err) {
    if (window.__diagLog) window.__diagLog('⚠️ HDR no cargó, usando iluminación básica', 'warn');
  });

// ====== CARGAR TEXTURAS PBR DE VELA ======
const textureLoader = new THREE.TextureLoader();

function loadTexture(file) {
  return new Promise((resolve) => {
    textureLoader.load(file, (tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.encoding = THREE.sRGBEncoding;
      resolve(tex);
    }, undefined, () => resolve(null));
  });
}

// Material de vela base (se actualiza cuando cargan las texturas)
const matCandle = new THREE.MeshPhysicalMaterial({
  color: 0xf7f3ea,
  roughness: 0.6,
  metalness: 0.0,
  clearcoat: 0.3,
  clearcoatRoughness: 0.4
});

// Cargar las 4 texturas PBR
Promise.all([
  loadTexture('./Candle_001_basecolor.jpg'),
  loadTexture('./Candle_001_roughness.jpg'),
  loadTexture('./Candle_001_normal.jpg'),
  loadTexture('./Candle_001_ambientOcclusion.jpg')
]).then(([base, rough, normal, ao]) => {
  if (base) { matCandle.map = base; matCandle.needsUpdate = true; }
  if (rough) { matCandle.roughnessMap = rough; matCandle.needsUpdate = true; }
  if (normal) { matCandle.normalMap = normal; matCandle.normalScale.set(0.5, 0.5); matCandle.needsUpdate = true; }
  if (ao) { matCandle.aoMap = ao; matCandle.needsUpdate = true; }
  if (window.__diagLog) window.__diagLog('✅ Texturas PBR aplicadas a las velas', 'ok');
  document.getElementById('loading').style.display = 'none';
});

// ====== MATERIALES REALISTAS ======
const matGold = new THREE.MeshPhysicalMaterial({
  color: 0xd4af37,
  metalness: 0.95,
  roughness: 0.25,
  clearcoat: 1.0,
  clearcoatRoughness: 0.15,
  emissive: 0x2a1f00,
  emissiveIntensity: 0.25
});

const matGoldDark = new THREE.MeshPhysicalMaterial({
  color: 0xa8842a,
  metalness: 0.9,
  roughness: 0.35,
  clearcoat: 0.8,
  clearcoatRoughness: 0.2
});

const matFlame = new THREE.MeshBasicMaterial({ color: 0xffb830, transparent: true, opacity: 0.85 });
const matFlameCore = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95 });
const matDrip = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.5 });

// ====== GEOMETRÍA DEL CANDELABRO ======
const group = new THREE.Group();

// Base en 3 niveles
const b1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.35, 48), matGoldDark);
b1.position.y = -0.18; b1.receiveShadow = true; group.add(b1);
const b2 = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.6, 0.45, 48), matGold);
b2.position.y = 0.22; b2.castShadow = true; group.add(b2);
const b3 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 0.35, 48), matGold);
b3.position.y = 0.62; b3.castShadow = true; group.add(b3);
const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.12, 12, 48), matGold);
ring.rotation.x = Math.PI / 2; ring.position.y = 0.62; group.add(ring);

// Tronco central
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.4, 24), matGold);
trunk.position.y = 2.3; trunk.castShadow = true; group.add(trunk);
const knot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), matGold);
knot.position.y = 2.6; knot.scale.y = 0.7; group.add(knot);

// Posiciones de portavelas
const positions = [
  { x: -6, y: 2.0 }, { x: -4.5, y: 2.6 }, { x: -3, y: 3.2 }, { x: -1.5, y: 3.8 },
  { x: 0, y: 4.4 },
  { x: 1.5, y: 3.8 }, { x: 3, y: 3.2 }, { x: 4.5, y: 2.6 }, { x: 6, y: 2.0 }
];

const candles = [], flames = [], drips = [], flameLights = [];

// Función para crear brazos curvos
function makeArm(xEnd, yEnd) {
  const pts = [
    new THREE.Vector3(0, 1.5, 0),
    new THREE.Vector3(xEnd * 0.30, 0.55, 0),
    new THREE.Vector3(xEnd * 0.62, (0.55 + yEnd) * 0.45, 0),
    new THREE.Vector3(xEnd * 0.88, yEnd * 0.8, 0),
    new THREE.Vector3(xEnd, yEnd, 0)
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 32, 0.13, 10, false);
}

positions.forEach((pos, i) => {
  // Brazo curvo (el Shamash usa el tronco)
  if (i !== 4) {
    const arm = new THREE.Mesh(makeArm(pos.x, pos.y), matGold);
    arm.castShadow = true;
    group.add(arm);
  }

  // Portavelas en forma de copa
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.18, 0.32, 20), matGold);
  cup.position.set(pos.x, pos.y + 0.16, 0);
  cup.castShadow = true;
  group.add(cup);

  // Vela
  const h = i === 4 ? 3.0 : 2.2;
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, h, 24), matCandle);
  candle.position.set(pos.x, pos.y + 0.32 + h / 2, 0);
  candle.castShadow = true;
  candle.userData = { idx: i, origH: h, currH: h, baseY: pos.y + 0.32 };
  group.add(candle); candles.push(candle);

  // Mecha
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6),
    new THREE.MeshBasicMaterial({ color: 0x222222 }));
  wick.position.set(pos.x, pos.y + 0.32 + h + 0.09, 0);
  group.add(wick);

  // Llama exterior
  const fGeo = new THREE.SphereGeometry(0.22, 16, 16);
  fGeo.scale(1, 2.1, 1);
  const f = new THREE.Mesh(fGeo, matFlame);
  f.position.set(pos.x, pos.y + 0.32 + h + 0.35, 0);
  f.visible = false;
  group.add(f); flames.push(f);

  // Llama interior
  const fiGeo = new THREE.SphereGeometry(0.11, 12, 12);
  fiGeo.scale(1, 1.7, 1);
  const fi = new THREE.Mesh(fiGeo, matFlameCore);
  fi.position.set(pos.x, pos.y + 0.32 + h + 0.3, 0);
  fi.visible = false;
  group.add(fi); flames.push(fi);

  // Luz puntual de la llama
  const fl = new THREE.PointLight(0xff9a3c, 0, 6, 2);
  fl.position.set(pos.x, pos.y + 0.32 + h + 0.4, 0);
  group.add(fl); flameLights.push(fl);
});

scene.add(group);
if (window.__diagLog) window.__diagLog('✅ Candelabro creado (' + candles.length + ' velas)', 'ok');

// ====== BOTONES DE CONTROL ======
document.getElementById('rotate-btn').onclick = function() {
  controls.autoRotate = !controls.autoRotate;
  this.textContent = controls.autoRotate ? '⏸' : '▶';
};

document.getElementById('reset-btn').onclick = function() {
  localStorage.removeItem(STORAGE_KEY);
  initCandleStates();
  litCandles.clear();
  litCandles.add(4);
  candleStates[4].litAt = Date.now();
  currentNight = 1;
  saveCandleStates();
  document.getElementById('night-indicator').textContent = 'Noche 1';
  showToast('🕎 Candelabro reiniciado a Noche 1', 'success');
};

// ====== RAYCASTER ======
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
function onClick(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  const cx = ev.clientX || (ev.changedTouches && ev.changedTouches[0].clientX);
  const cy = ev.clientY || (ev.changedTouches && ev.changedTouches[0].clientY);
  if (cx === undefined) return;
  mouse.x = ((cx - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((cy - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(candles);
  if (hits.length > 0) lightCandle(hits[0].object.userData.idx);
}
renderer.domElement.addEventListener('click', onClick);
renderer.domElement.addEventListener('touchend', e => {
  if (!controls._isDragging) onClick(e);
});

// ====== LÓGICA DE ENCENDIDO ======
function lightCandle(idx) {
  if (litCandles.has(idx)) return;
  const next = getNextCandleToLight(currentNight, litCandles);
  if (next === -1) { showToast('Ya encendiste todas las velas de esta noche', 'warning'); return; }
  if (idx !== next) {
    showToast(next === 4 ? '⚠️ Primero enciende el Shamash (vela central).' : '⚠️ Orden incorrecto. Enciende primero la vela resaltada.', 'warning');
    const c = candles[next];
    const orig = c.material;
    c.material = new THREE.MeshPhysicalMaterial({ color: 0xe8c547, emissive: 0xe8c547, emissiveIntensity: 0.6, roughness: 0.4 });
    setTimeout(() => c.material = orig, 2500);
    return;
  }
  litCandles.add(idx);
  candleStates[idx].litAt = Date.now();
  candleStates[idx].consumed = false;
  saveCandleStates();
  if (litCandles.size - 1 >= currentNight) showToast('¡Felicidades! Velas encendidas 🕎✨', 'success');
}

// ====== CONSUMO + GOTAS + LLAMAS ======
function updateCandles() {
  const now = Date.now(), burn = getBurnDuration();
  candles.forEach((c, i) => {
    const st = candleStates[i];
    const isLit = st && st.litAt !== null && !st.consumed;
    if (isLit) {
      const elapsed = now - st.litAt;
      if (elapsed >= burn) {
        st.consumed = true; st.litAt = null; litCandles.delete(i);
        flames[i*2].visible = false; flames[i*2+1].visible = false;
        flameLights[i].intensity = 0;
        saveCandleStates();
      } else {
        const maxC = c.userData.origH * 0.3;
        const cons = (elapsed / burn) * maxC;
        c.userData.currH = c.userData.origH - cons;
        c.scale.y = c.userData.currH / c.userData.origH;
        c.position.y = c.userData.baseY + c.userData.currH / 2;

        const topY = c.userData.baseY + c.userData.currH;
        flames[i*2].visible = true; flames[i*2+1].visible = true;
        flames[i*2].position.y = topY + 0.35;
        flames[i*2+1].position.y = topY + 0.3;
        flameLights[i].position.y = topY + 0.4;

        const fl = 1 + Math.sin(now * 0.008 + i * 1.7) * 0.12 + Math.sin(now * 0.021 + i) * 0.06;
        flames[i*2].scale.set(fl, fl, fl);
        flames[i*2+1].scale.set(fl*0.9, fl*1.15, fl*0.9);
        flameLights[i].intensity = 0.7 + Math.sin(now * 0.01 + i) * 0.2;

        if (cons > c.userData.origH * 0.12 && Math.random() < 0.015) {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), matDrip);
          d.position.set(c.position.x + (Math.random()-0.5)*0.35, topY - 0.1, (Math.random()-0.5)*0.3);
          d.userData = { vel: 0, life: 0 };
          group.add(d); drips.push(d);
        }
      }
    } else {
      c.scale.y = 1;
      c.position.y = c.userData.baseY + c.userData.origH / 2;
      flames[i*2].visible = false; flames[i*2+1].visible = false;
      flameLights[i].intensity = 0;
    }
  });
  for (let i = drips.length - 1; i >= 0; i--) {
    const d = drips[i];
    d.userData.vel += 0.0015;
    d.position.y -= d.userData.vel;
    d.userData.life++;
    if (d.userData.life > 120) { group.remove(d); drips.splice(i, 1); }
  }
}

// ====== INIT ======
const saved = loadCandleStates();
if (saved) {
  candleStates = saved.candleStates;
  currentNight = saved.currentNight || 1;
  litCandles.clear();
  candleStates.forEach(s => { if (s.litAt && !s.consumed) litCandles.add(s.idx); });
} else {
  initCandleStates();
  litCandles.add(4);
  candleStates[4].litAt = Date.now();
}
document.getElementById('night-indicator').textContent = 'Noche ' + currentNight;
if (window.__diagLog) window.__diagLog('✅ Init OK. Noche ' + currentNight, 'ok');

// ====== LOOP DE ANIMACIÓN ======
function animate() {
  requestAnimationFrame(animate);
  updateCandles();
  controls.update(); // Necesario para damping y autoRotate
  renderer.render(scene, camera);
}
animate();
if (window.__diagLog) window.__diagLog('✅ Loop iniciado', 'ok');

// ====== RESIZE ======
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ====== SINCRONIZACIÓN CON EL 2D ======
setInterval(() => {
  const s = loadCandleStates();
  if (s && (s.currentNight !== currentNight || JSON.stringify(s.candleStates) !== JSON.stringify(candleStates))) {
    currentNight = s.currentNight;
    candleStates = s.candleStates;
    litCandles.clear();
    candleStates.forEach(st => { if (st.litAt && !st.consumed) litCandles.add(st.idx); });
    document.getElementById('night-indicator').textContent = 'Noche ' + currentNight;
  }
}, 4000);
