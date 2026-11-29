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

  // Verificar el archivo de Three.js (ruta relativa desde js/ hacia ../lib/)
  fetch('../lib/threejs/three.min.js')
    .then(function(r) {
      if (r.ok) {
        log('✅ three.min.js encontrado (HTTP ' + r.status + ')', 'ok');
        return r.text();
      } else {
        log('❌ three.min.js NO encontrado (HTTP ' + r.status + ')', 'err');
        log('   Ruta: ../lib/threejs/three.min.js', 'warn');
        return null;
      }
    })
    .then(function(text) {
      if (text) {
        log('📄 Tamaño: ' + text.length + ' caracteres', 'info');
        if (text.indexOf('WebGLRenderer') !== -1) log('✅ Contiene WebGLRenderer', 'ok');
        else log('❌ NO contiene WebGLRenderer', 'err');
        if (text.indexOf('Scene') !== -1) log('✅ Contiene Scene', 'ok');
        else log('❌ NO contiene Scene', 'err');
        if (text.indexOf('PerspectiveCamera') !== -1) log('✅ Contiene PerspectiveCamera', 'ok');
        else log('❌ NO contiene PerspectiveCamera', 'err');
      }
    })
    .catch(function(e) { log('❌ No se pudo cargar: ' + e.message, 'err'); });

  log('⏳ Esperando carga...', 'info');
  window.__diagLog = log;
})();
