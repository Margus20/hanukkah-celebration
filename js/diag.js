(function() {
  var diag = document.getElementById('diag');
  var toggle = document.getElementById('diag-toggle');
  if (toggle) toggle.onclick = function() { diag.classList.toggle('visible'); };

  var logs = [];
  function log(msg, cls) {
    logs.push('<div class="' + (cls || '') + '">' + msg + '</div>');
    diag.innerHTML = logs.join('');
  }
  log('🔍 <strong>DIAGNÓSTICO INICIADO</strong>', 'info');
  log('URL: ' + window.location.href, 'info');

  window.onerror = function(msg, url, line) {
    log('❌ ERROR: ' + msg + ' (línea ' + line + ')', 'err');
    return false;
  };
  window.addEventListener('unhandledrejection', function(e) {
    log('❌ PROMESA FALLIDA: ' + e.reason, 'err');
  });

  try {
    var testCanvas = document.createElement('canvas');
    var gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
    log(gl ? '✅ WebGL disponible' : '❌ WebGL NO disponible', gl ? 'ok' : 'err');
  } catch (e) { log('❌ Error WebGL: ' + e.message, 'err'); }

  // Función auxiliar para verificar archivos
  // Las rutas son relativas a la PÁGINA (3d.html está en la raíz del repositorio)
  function checkFile(path, name) {
    fetch(path)
      .then(function(r) {
        if (r.ok) {
          log('✅ ' + name + ' encontrado (HTTP ' + r.status + ')', 'ok');
          return r.text();
        } else {
          log('❌ ' + name + ' NO encontrado (HTTP ' + r.status + ')', 'err');
          log('   Ruta: ' + path, 'warn');
          return null;
        }
      })
      .then(function(text) {
        if (text) {
          log('📄 ' + name + ': ' + text.length + ' caracteres', 'info');
        }
      })
      .catch(function(e) { log('❌ Error cargando ' + name + ': ' + e.message, 'err'); });
  }

  // Verificar Three.js
  checkFile('lib/threejs/three.min.js', 'three.min.js');

  // Verificar OrbitControls
  checkFile('lib/threejs/OrbitControls.js', 'OrbitControls.js');

  // Verificar RGBELoader
  checkFile('lib/threejs/RGBELoader.js', 'RGBELoader.js');

  // Verificar HDR
  checkFile('royal_esplanade_2k.hdr', 'HDR (royal_esplanade_2k.hdr)');

  // Verificar texturas de vela
  checkFile('Candle_001_basecolor.jpg', 'Textura basecolor');
  checkFile('Candle_001_roughness.jpg', 'Textura roughness');
  checkFile('Candle_001_normal.jpg', 'Textura normal');
  checkFile('Candle_001_ambientOcclusion.jpg', 'Textura AO');

  log('⏳ Esperando carga de recursos...', 'info');
  window.__diagLog = log;
})();
