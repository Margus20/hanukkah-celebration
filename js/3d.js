// Importar Three.js desde la carpeta lib (subimos un nivel con ../)
let THREE;
try {
  const mod = await import('../lib/threejs/three.core.js');
  THREE = mod;
  if (window.__diagLog) window.__diagLog('✅ THREE importado correctamente', 'ok');
} catch (err) {
  if (window.__diagLog) window.__diagLog('❌ FALLÓ IMPORT: ' + err.message, 'err');
  document.body.innerHTML = '<div style="padding:20px;color:#ff6666;font-family:monospace;"><h2>❌ Error cargando Three.js</h2><p>' + err.message + '</p><p>Ruta: ../lib/threejs/three.core.js</p><a href="index.html" style="color:#e8c547;">← Volver</a></div>';
  throw err;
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

// ====== ESCENA 3D ======
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.getElementById('canvas-container').appendChild(renderer.domElement);
camera.position.set(0, 8, 22); camera.lookAt(0, 2, 0);

scene.add(new THREE.AmbientLight(0x404060, 0.5));
const pl1 = new THREE.PointLight(0xffd700, 1.2, 50); pl1.position.set(0, 10, 5); scene.add(pl1);
const pl2 = new THREE.PointLight(0xff9800, 0.8, 30); pl2.position.set(0, 5, -5); scene.add(pl2);

const matGold = new THREE.MeshStandardMaterial({ color: 0xe8c547, metalness: 0.8, roughness: 0.3, emissive: 0x3a2a00, emissiveIntensity: 0.2 });
const matCandle = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.7 });
const matFlame = new THREE.MeshBasicMaterial({ color: 0xffeb3b, transparent: true, opacity: 0.9 });
const matFlameIn = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
const matDrip = new THREE.MeshStandardMaterial({ color: 0xf0f0f0 });

const group = new THREE.Group();
group.add(new THREE.Mesh(new THREE.CylinderGeometry(3, 3.5, 0.5, 32), matGold));
const plate = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.3, 32), matGold); plate.position.y = -0.3; group.add(plate);
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 16), matGold); trunk.position.y = 3.25; group.add(trunk);

const positions = [
  { x: -6, y: 2 }, { x: -4.5, y: 2.5 }, { x: -3, y: 3 }, { x: -1.5, y: 3.5 },
  { x: 0, y: 4.5 }, { x: 1.5, y: 3.5 }, { x: 3, y: 3 }, { x: 4.5, y: 2.5 }, { x: 6, y: 2 }
];
const candles = [], flames = [], drips = [];

positions.forEach((pos, i) => {
  const armLen = Math.abs(pos.x) * 0.8;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, armLen, 8), matGold);
  arm.position.set(pos.x / 2, pos.y - 0.5, 0);
  arm.rotation.z = pos.x > 0 ? -Math.PI / 6 : Math.PI / 6;
  group.add(arm);

  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16), matGold);
  holder.position.set(pos.x, pos.y, 0); group.add(holder);

  const h = i === 4 ? 3.5 : 2.5;
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, h, 16), matCandle);
  candle.position.set(pos.x, pos.y + h / 2 + 0.1, 0);
  candle.userData = { idx: i, origH: h, currH: h, litAt: null, consumed: false };
  group.add(candle); candles.push(candle);

  const fGeo = new THREE.SphereGeometry(0.3, 16, 16); fGeo.scale(1, 1.8, 1);
  const f = new THREE.Mesh(fGeo, matFlame); f.position.set(pos.x, pos.y + h + 0.5, 0); f.visible = false;
  group.add(f); flames.push(f);

  const fiGeo = new THREE.SphereGeometry(0.15, 16, 16); fiGeo.scale(1, 1.5, 1);
  const fi = new THREE.Mesh(fiGeo, matFlameIn); fi.position.set(pos.x, pos.y + h + 0.5, 0); fi.visible = false;
  group.add(fi); flames.push(fi);
});
scene.add(group);
if (window.__diagLog) window.__diagLog('✅ Candelabro creado (' + candles.length + ' velas)', 'ok');

// ====== CONTROLES ======
let isDrag = false, prevPos = {x:0,y:0}, rotY = 0, rotX = 0.3;
const el = renderer.domElement;
el.addEventListener('mousedown', e => { isDrag = true; prevPos = {x:e.clientX,y:e.clientY}; });
el.addEventListener('mousemove', e => {
  if (!isDrag) return;
  rotY += (e.clientX - prevPos.x) * 0.01; rotX += (e.clientY - prevPos.y) * 0.01;
  rotX = Math.max(-1, Math.min(1, rotX)); prevPos = {x:e.clientX,y:e.clientY};
});
el.addEventListener('mouseup', () => isDrag = false);
el.addEventListener('mouseleave', () => isDrag = false);
el.addEventListener('touchstart', e => { isDrag = true; prevPos = {x:e.touches[0].clientX,y:e.touches[0].clientY}; });
el.addEventListener('touchmove', e => {
  if (!isDrag) return;
  rotY += (e.touches[0].clientX - prevPos.x) * 0.01; rotX += (e.touches[0].clientY - prevPos.y) * 0.01;
  rotX = Math.max(-1, Math.min(1, rotX)); prevPos = {x:e.touches[0].clientX,y:e.touches[0].clientY};
});
el.addEventListener('touchend', () => isDrag = false);
el.addEventListener('wheel', e => { camera.position.z += e.deltaY * 0.01; camera.position.z = Math.max(10, Math.min(30, camera.position.z)); });

// ====== RAYCASTER ======
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
function onClick(ev) {
  const rect = el.getBoundingClientRect();
  const cx = ev.clientX || (ev.changedTouches && ev.changedTouches[0].clientX);
  const cy = ev.clientY || (ev.changedTouches && ev.changedTouches[0].clientY);
  if (cx === undefined) return;
  mouse.x = ((cx - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((cy - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(candles);
  if (hits.length > 0) lightCandle(hits[0].object.userData.idx);
}
el.addEventListener('click', onClick);
el.addEventListener('touchend', e => { if (!isDrag) onClick(e); });

// ====== LÓGICA ======
function lightCandle(idx) {
  if (litCandles.has(idx)) return;
  const next = getNextCandleToLight(currentNight, litCandles);
  if (next === -1) { showToast('Ya encendiste todas las velas', 'warning'); return; }
  if (idx !== next) {
    showToast(next === 4 ? '⚠️ Primero el Shamash (centro).' : '⚠️ Orden incorrecto.', 'warning');
    const c = candles[next];
    const orig = c.material;
    c.material = new THREE.MeshStandardMaterial({ color: 0xe8c547, emissive: 0xe8c547, emissiveIntensity: 0.5 });
    setTimeout(() => c.material = orig, 2500);
    return;
  }
  litCandles.add(idx);
  candleStates[idx].litAt = Date.now(); candleStates[idx].consumed = false;
  saveCandleStates();
  if (litCandles.size - 1 >= currentNight) showToast('¡Velas encendidas! 🕎✨', 'success');
}

// ====== CONSUMO ======
function updateCandles() {
  const now = Date.now(), burn = getBurnDuration();
  candles.forEach((c, i) => {
    const st = candleStates[i];
    const isLit = st && st.litAt && !st.consumed;
    if (isLit) {
      const elapsed = now - st.litAt;
      if (elapsed >= burn) {
        st.consumed = true; st.litAt = null; litCandles.delete(i);
        flames[i*2].visible = false; flames[i*2+1].visible = false; saveCandleStates();
      } else {
        const maxC = c.userData.origH * 0.3;
        const cons = (elapsed / burn) * maxC;
        c.userData.currH = c.userData.origH - cons;
        c.scale.y = c.userData.currH / c.userData.origH;
        c.position.y = positions[i].y + c.userData.currH / 2 + 0.1;
        flames[i*2].visible = true; flames[i*2+1].visible = true;
        flames[i*2].position.y = positions[i].y + c.userData.currH + 0.5;
        flames[i*2+1].position.y = positions[i].y + c.userData.currH + 0.5;
        const fl = 1 + Math.sin(now * 0.01 + i) * 0.1;
        flames[i*2].scale.set(fl, fl, fl); flames[i*2+1].scale.set(fl*0.9, fl*1.1, fl*0.9);
        if (cons > c.userData.origH * 0.1 && Math.random() < 0.02) {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), matDrip);
          d.position.set(c.position.x + (Math.random()-0.5)*0.3, c.position.y + c.userData.currH/2, 0.25);
          d.userData = { vel: 0, life: 0 }; group.add(d); drips.push(d);
        }
      }
    } else {
      c.scale.y = 1; c.position.y = positions[i].y + c.userData.origH / 2 + 0.1;
      flames[i*2].visible = false; flames[i*2+1].visible = false;
    }
  });
  for (let i = drips.length - 1; i >= 0; i--) {
    const d = drips[i]; d.userData.vel += 0.001; d.position.y -= d.userData.vel; d.userData.life++;
    if (d.userData.life > 100) { group.remove(d); drips.splice(i, 1); }
  }
}

// ====== INIT & LOOP ======
const saved = loadCandleStates();
if (saved) {
  candleStates = saved.candleStates; currentNight = saved.currentNight || 1;
  litCandles.clear();
  candleStates.forEach(s => { if (s.litAt && !s.consumed) litCandles.add(s.idx); });
} else { initCandleStates(); litCandles.add(4); candleStates[4].litAt = Date.now(); }
document.getElementById('night-indicator').textContent = 'Noche ' + currentNight;
if (window.__diagLog) window.__diagLog('✅ Init OK. Noche ' + currentNight, 'ok');

function animate() {
  requestAnimationFrame(animate);
  updateCandles();
  if (!isDrag) rotY += 0.002;
  group.rotation.y = rotY; group.rotation.x = rotX;
  renderer.render(scene, camera);
}
animate();
if (window.__diagLog) window.__diagLog('✅ Loop iniciado', 'ok');

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

setInterval(() => {
  const s = loadCandleStates();
  if (s && s.currentNight !== currentNight) {
    currentNight = s.currentNight; candleStates = s.candleStates;
    litCandles.clear();
    candleStates.forEach(st => { if (st.litAt && !st.consumed) litCandles.add(st.idx); });
    document.getElementById('night-indicator').textContent = 'Noche ' + currentNight;
  }
}, 5000);
