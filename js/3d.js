// Three.js ya está cargado globalmente
if (window.__diagLog) {
  window.__diagLog('✅ THREE disponible: ' + (typeof THREE), 'ok');
  window.__diagLog('✅ OrbitControls: ' + (typeof THREE.OrbitControls), 'ok');
  window.__diagLog('✅ RGBELoader: ' + (typeof THREE.RGBELoader), 'ok');
}

// ====== SISTEMA DE IDIOMAS (sincronizado con la página principal) ======
const I18N = {
  es: {
    back: '← Volver al menú',
    info: 'Arrastra para rotar · Pellizca para zoom · Toca una vela para encenderla',
    night: n => 'Noche ' + n,
    rotateTitle: 'Pausar/Reanudar rotación',
    resetTitle: 'Reiniciar velas',
    loading: 'Cargando texturas realistas...',
    allLit: 'Ya encendiste todas las velas de esta noche',
    shamashFirst: '⚠️ Primero enciende el Shamash (vela central).',
    wrongOrder: '⚠️ Orden incorrecto. Enciende primero la vela resaltada.',
    success: '¡Felicidades! Velas encendidas 🕎✨',
    resetDone: '🕎 Candelabro reiniciado a Noche 1'
  },
  en: {
    back: '← Back to menu',
    info: 'Drag to rotate · Pinch to zoom · Tap a candle to light it',
    night: n => 'Night ' + n,
    rotateTitle: 'Pause/Resume rotation',
    resetTitle: 'Reset candles',
    loading: 'Loading realistic textures...',
    allLit: 'You already lit all candles tonight',
    shamashFirst: '⚠️ Light the Shamash (center candle) first.',
    wrongOrder: '⚠️ Wrong order. Light the highlighted candle first.',
    success: 'Congratulations! Candles lit 🕎✨',
    resetDone: '🕎 Menorah reset to Night 1'
  }
};

function getLang() {
  const v = (localStorage.getItem('hanukkah_lang') || 'es').toLowerCase();
  return v.startsWith('en') ? 'en' : 'es';
}
let LANG = getLang();
function t(key) { return (I18N[LANG] && I18N[LANG][key]) || I18N.es[key]; }

function applyLang() {
  LANG = getLang();
  const b = document.getElementById('back-btn'); if (b) b.textContent = t('back');
  const i = document.getElementById('info'); if (i) i.textContent = t('info');
  const l = document.getElementById('loading-text'); if (l) l.textContent = t('loading');
  const r = document.getElementById('rotate-btn'); if (r) r.title = t('rotateTitle');
  const rs = document.getElementById('reset-btn'); if (rs) rs.title = t('resetTitle');
  const n = document.getElementById('night-indicator'); if (n) n.textContent = t('night')(currentNight);
  document.documentElement.lang = LANG;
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
function showToast(key) {
  const msg = typeof key === 'string' && I18N.es[key] ? t(key) : key;
  const tipo = msg.indexOf('⚠️') === 0 ? 'warning' : (msg.indexOf('🕎') !== -1 || msg.indexOf('✨') !== -1) ? 'success' : '';
  const tEl = document.getElementById('toast3d');
  tEl.textContent = msg;
  tEl.className = 'show ' + tipo;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { tEl.className = ''; }, 3200);
}

// ====== CAMBIO 1: Declarar controls con let (para poder reasignarlo) ======
let controls = null;

// ====== CAMBIO 2: Función de ajuste responsive (se llama DESPUÉS de crear controls) ======
function adjustCameraForScreen() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / h;
  let fov, z, y, minD, maxD;
  if (aspect < 0.6) { fov = 62; z = 25; y = 4.0; minD = 18; maxD = 40; }
  else if (aspect < 0.85) { fov = 56; z = 22; y = 4.2; minD = 15; maxD = 35; }
  else if (aspect < 1.1) { fov = 48; z = 19; y = 4.5; minD = 12; maxD = 32; }
  else { fov = 42; z = 17; y = 4.5; minD = 10; maxD = 30; }

  camera.fov = fov;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.position.set(0, y, z);
  camera.lookAt(0, 3, 0);

  if (controls) {
    controls.minDistance = minD;
    controls.maxDistance = maxD;
    controls.target.set(0, 3, 0);
    controls.update();
  }
}

// ====== ESCENA ======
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

// ====== CAMBIO 3: Reemplazar camera.position.set fijo por llamada a adjustCameraForScreen ======
// (Antes: camera.position.set(0, 4.5, 17); camera.lookAt(0, 3, 0);)

// ====== ORBIT CONTROLS ======
controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.6;
controls.zoomSpeed = 0.8;
controls.maxPolarAngle = Math.PI / 2.1;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.5;

// Ahora sí aplicar el encuadre responsive (controls ya existe)
adjustCameraForScreen();

// ====== ILUMINACIÓN ======
scene.add(new THREE.HemisphereLight(0x3a4a6a, 0x1a1408, 0.6));
const dir = new THREE.DirectionalLight(0xfff4e0, 0.9);
dir.position.set(5, 12, 8);
dir.castShadow = true;
dir.shadow.mapSize.width = 2048; dir.shadow.mapSize.height = 2048;
dir.shadow.camera.near = 0.5; dir.shadow.camera.far = 50;
dir.shadow.camera.left = -12; dir.shadow.camera.right = 12;
dir.shadow.camera.top = 12; dir.shadow.camera.bottom = -12;
dir.shadow.bias = -0.0005;
scene.add(dir);
const front = new THREE.PointLight(0xffd9a0, 0.4, 40);
front.position.set(0, 6, 12);
scene.add(front);

// ====== HDR ======
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();

function setProceduralEnv() {
  const w = 256, h = 128;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const tt = y / h;
    const r = Math.floor(20 + tt * 30), g = Math.floor(30 + tt * 40), b = Math.floor(60 + tt * 60);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = r; data[i+1] = g; data[i+2] = b; data[i+3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  scene.environment = pmremGenerator.fromEquirectangular(tex).texture;
  tex.dispose();
  if (window.__diagLog) window.__diagLog('✅ Environment procedural aplicado', 'ok');
}

if (typeof THREE.RGBELoader === 'function') {
  new THREE.RGBELoader().load('royal_esplanade_2k.hdr', function(texture) {
    scene.environment = pmremGenerator.fromEquirectangular(texture).texture;
    texture.dispose();
    if (window.__diagLog) window.__diagLog('✅ HDR real cargado', 'ok');
  }, undefined, function() { setProceduralEnv(); });
} else {
  setProceduralEnv();
}

// ====== TEXTURAS PBR DE VELA ======
const textureLoader = new THREE.TextureLoader();
function loadTex(file) {
  return new Promise(res => textureLoader.load(file, tex => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (file.includes('basecolor')) tex.encoding = THREE.sRGBEncoding;
    res(tex);
  }, undefined, () => res(null)));
}

const matCandle = new THREE.MeshPhysicalMaterial({
  color: 0xf7f3ea, roughness: 0.6, metalness: 0.0,
  clearcoat: 0.3, clearcoatRoughness: 0.4
});

Promise.all([
  loadTex('Candle_001_basecolor.jpg'),
  loadTex('Candle_001_roughness.jpg'),
  loadTex('Candle_001_normal.jpg'),
  loadTex('Candle_001_ambientOcclusion.jpg')
]).then(([base, rough, normal]) => {
  if (base) matCandle.map = base;
  if (rough) matCandle.roughnessMap = rough;
  if (normal) { matCandle.normalMap = normal; matCandle.normalScale.set(0.5, 0.5); }
  matCandle.needsUpdate = true;
  if (window.__diagLog) window.__diagLog('✅ Texturas de vela aplicadas', 'ok');
  hideLoading();
});

let loadingHidden = false;
function hideLoading() {
  if (loadingHidden) return;
  loadingHidden = true;
  const l = document.getElementById('loading');
  if (l) l.style.display = 'none';
}
setTimeout(hideLoading, 4000);

// ====== MATERIALES ======
const matGold = new THREE.MeshPhysicalMaterial({
  color: 0xd4af37, metalness: 0.95, roughness: 0.25,
  clearcoat: 1.0, clearcoatRoughness: 0.15,
  emissive: 0x2a1f00, emissiveIntensity: 0.25
});
const matGoldDark = new THREE.MeshPhysicalMaterial({
  color: 0xa8842a, metalness: 0.9, roughness: 0.35,
  clearcoat: 0.8, clearcoatRoughness: 0.2
});
const matFlame = new THREE.MeshBasicMaterial({ color: 0xffb830, transparent: true, opacity: 0.85 });
const matFlameCore = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95 });
const matDrip = new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.5 });

// ====== GEOMETRÍA: TRONCO CENTRAL ALTO + 8 BRAZOS EN ABANICO ======
const group = new THREE.Group();

// Base en 3 niveles (más compacta)
const b1 = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.4, 0.35, 48), matGoldDark);
b1.position.y = -0.18; b1.receiveShadow = true; group.add(b1);
const b2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, 0.45, 48), matGold);
b2.position.y = 0.22; b2.castShadow = true; group.add(b2);
const b3 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.1, 0.35, 48), matGold);
b3.position.y = 0.62; b3.castShadow = true; group.add(b3);
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.1, 12, 48), matGold);
ring.rotation.x = Math.PI / 2; ring.position.y = 0.62; group.add(ring);

// TRONCO CENTRAL ALTO (columna de la que salen los 8 brazos)
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 4.0, 24), matGold);
trunk.position.y = 2.6; trunk.castShadow = true; group.add(trunk);
// Nudos decorativos
const knot1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), matGold);
knot1.position.y = 1.4; knot1.scale.y = 0.7; group.add(knot1);
const knot2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), matGold);
knot2.position.y = 2.8; knot2.scale.y = 0.7; group.add(knot2);

// Copas a la MISMA altura (y=3.2), Shamash más alto (y=4.0). Ancho reducido a ±4.0
const CUP_Y = 3.2;
const SHAMASH_Y = 4.0;
const positions = [
  { x: -4.0, y: CUP_Y }, { x: -3.0, y: CUP_Y }, { x: -2.0, y: CUP_Y }, { x: -1.0, y: CUP_Y },
  { x: 0, y: SHAMASH_Y },
  { x: 1.0, y: CUP_Y }, { x: 2.0, y: CUP_Y }, { x: 3.0, y: CUP_Y }, { x: 4.0, y: CUP_Y }
];
// Altura en el tronco donde nace cada brazo (internos arriba, externos abajo)
const armStartY = { 1.0: 2.7, 2.0: 2.2, 3.0: 1.7, 4.0: 1.2 };

const candles = [], flames = [], drips = [], flameLights = [];

function makeArm(xEnd, yCup) {
  const yStart = armStartY[Math.abs(xEnd)] || 2.0;
  const pts = [
    new THREE.Vector3(0, yStart, 0),
    new THREE.Vector3(xEnd * 0.22, yStart - 0.15, 0),
    new THREE.Vector3(xEnd * 0.55, (yStart + yCup) * 0.5 - 0.2, 0),
    new THREE.Vector3(xEnd * 0.82, yCup - 0.45, 0),
    new THREE.Vector3(xEnd, yCup, 0)
  ];
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.11, 10, false);
}

positions.forEach((pos, i) => {
  // Brazo curvo (el Shamash usa el tronco, no necesita brazo)
  if (i !== 4) {
    const arm = new THREE.Mesh(makeArm(pos.x, pos.y), matGold);
    arm.castShadow = true; group.add(arm);
  }

  // Portavelas en forma de copa
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.16, 0.3, 20), matGold);
  cup.position.set(pos.x, pos.y + 0.15, 0); cup.castShadow = true; group.add(cup);

  // Vela
  const h = i === 4 ? 2.6 : 2.0;
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, h, 24), matCandle);
  candle.position.set(pos.x, pos.y + 0.3 + h / 2, 0);
  candle.castShadow = true;
  candle.userData = { idx: i, origH: h, currH: h, baseY: pos.y + 0.3 };
  group.add(candle); candles.push(candle);

  // Mecha
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6),
    new THREE.MeshBasicMaterial({ color: 0x222222 }));
  wick.position.set(pos.x, pos.y + 0.3 + h + 0.08, 0); group.add(wick);

  // Llama exterior
  const fGeo = new THREE.SphereGeometry(0.2, 16, 16); fGeo.scale(1, 2.1, 1);
  const f = new THREE.Mesh(fGeo, matFlame); f.position.set(pos.x, pos.y + 0.3 + h + 0.32, 0);
  f.visible = false; group.add(f); flames.push(f);

  // Llama interior
  const fiGeo = new THREE.SphereGeometry(0.1, 12, 12); fiGeo.scale(1, 1.7, 1);
  const fi = new THREE.Mesh(fiGeo, matFlameCore); fi.position.set(pos.x, pos.y + 0.3 + h + 0.28, 0);
  fi.visible = false; group.add(fi); flames.push(fi);

  // Luz puntual de la llama
  const fl = new THREE.PointLight(0xff9a3c, 0, 6, 2);
  fl.position.set(pos.x, pos.y + 0.3 + h + 0.4, 0); group.add(fl); flameLights.push(fl);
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
  initCandleStates(); litCandles.clear(); litCandles.add(4);
  candleStates[4].litAt = Date.now(); currentNight = 1; saveCandleStates();
  document.getElementById('night-indicator').textContent = t('night')(currentNight);
  showToast('resetDone');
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
  if (!controls || !controls._isDragging) onClick(e);
});

// ====== ENCENDIDO ======
function lightCandle(idx) {
  if (litCandles.has(idx)) return;
  const next = getNextCandleToLight(currentNight, litCandles);
  if (next === -1) { showToast('allLit'); return; }
  if (idx !== next) {
    showToast(next === 4 ? 'shamashFirst' : 'wrongOrder');
    const c = candles[next]; const orig = c.material;
    c.material = new THREE.MeshPhysicalMaterial({ color: 0xe8c547, emissive: 0xe8c547, emissiveIntensity: 0.6, roughness: 0.4 });
    setTimeout(() => c.material = orig, 2500);
    return;
  }
  litCandles.add(idx);
  candleStates[idx].litAt = Date.now(); candleStates[idx].consumed = false;
  saveCandleStates();
  if (litCandles.size - 1 >= currentNight) showToast('success');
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
        flameLights[i].intensity = 0; saveCandleStates();
      } else {
        const maxC = c.userData.origH * 0.3;
        const cons = (elapsed / burn) * maxC;
        c.userData.currH = c.userData.origH - cons;
        c.scale.y = c.userData.currH / c.userData.origH;
        c.position.y = c.userData.baseY + c.userData.currH / 2;
        const topY = c.userData.baseY + c.userData.currH;
        flames[i*2].visible = true; flames[i*2+1].visible = true;
        flames[i*2].position.y = topY + 0.32; flames[i*2+1].position.y = topY + 0.28;
        flameLights[i].position.y = topY + 0.4;
        const fl = 1 + Math.sin(now * 0.008 + i * 1.7) * 0.12 + Math.sin(now * 0.021 + i) * 0.06;
        flames[i*2].scale.set(fl, fl, fl); flames[i*2+1].scale.set(fl*0.9, fl*1.15, fl*0.9);
        flameLights[i].intensity = 0.7 + Math.sin(now * 0.01 + i) * 0.2;
        if (cons > c.userData.origH * 0.12 && Math.random() < 0.015) {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), matDrip);
          d.position.set(c.position.x + (Math.random()-0.5)*0.35, topY - 0.1, (Math.random()-0.5)*0.3);
          d.userData = { vel: 0, life: 0 }; group.add(d); drips.push(d);
        }
      }
    } else {
      c.scale.y = 1; c.position.y = c.userData.baseY + c.userData.origH / 2;
      flames[i*2].visible = false; flames[i*2+1].visible = false; flameLights[i].intensity = 0;
    }
  });
  for (let i = drips.length - 1; i >= 0; i--) {
    const d = drips[i]; d.userData.vel += 0.0015; d.position.y -= d.userData.vel; d.userData.life++;
    if (d.userData.life > 120) { group.remove(d); drips.splice(i, 1); }
  }
}

// ====== INIT ======
const saved = loadCandleStates();
if (saved) {
  candleStates = saved.candleStates; currentNight = saved.currentNight || 1; litCandles.clear();
  candleStates.forEach(s => { if (s.litAt && !s.consumed) litCandles.add(s.idx); });
} else { initCandleStates(); litCandles.add(4); candleStates[4].litAt = Date.now(); }
applyLang();
if (window.__diagLog) window.__diagLog('✅ Init OK. ' + t('night')(currentNight), 'ok');

// ====== LOOP ======
function animate() {
  requestAnimationFrame(animate);
  updateCandles();
  if (controls) controls.update();
  renderer.render(scene, camera);
}
animate();
if (window.__diagLog) window.__diagLog('✅ Loop iniciado', 'ok');

// ====== CAMBIO 4: Resize responsive ======
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  adjustCameraForScreen();
});

// ====== CAMBIO DE IDIOMA EN VIVO (desde otra pestaña) ======
window.addEventListener('storage', (e) => {
  if (e.key === 'hanukkah_lang') applyLang();
});

// ====== SINCRONIZACIÓN CON EL 2D ======
setInterval(() => {
  const s = loadCandleStates();
  if (s && (s.currentNight !== currentNight || JSON.stringify(s.candleStates) !== JSON.stringify(candleStates))) {
    currentNight = s.currentNight; candleStates = s.candleStates; litCandles.clear();
    candleStates.forEach(st => { if (st.litAt && !st.consumed) litCandles.add(st.idx); });
    document.getElementById('night-indicator').textContent = t('night')(currentNight);
  }
}, 4000);
