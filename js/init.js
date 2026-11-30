// ====== INICIALIZACIÓN DE LA APLICACIÓN ======

window.addEventListener('load', function() {
  // Recuperar la noche guardada ANTES de dibujar, para no pisarla con setNight(1)
  const saved = loadCandleStates();
  if (saved && typeof saved.currentNight === 'number') {
    currentNight = saved.currentNight;
  }

  initMenorah();      // Dibuja el candelabro con el estado guardado
  setNight(currentNight, false); // Respeta la noche recuperada, no fuerza la 1
  recompute();        // Inicia la cuenta regresiva y las pestañas
});

window.addEventListener('resize', function() {
  // El SVG se escala solo, pero redibujamos por seguridad
  initMenorah();
});

// Revisar cada minuto si ya es hora de encender
setInterval(recompute, 60000);

// ====== MODAL DE DONACIÓN (TZEDAKÁ) ======

function openDonateModal() {
  document.getElementById('donateModal').classList.add('show');
}

function closeDonateModal(event) {
  // Cierra si se hace clic en el fondo oscuro o en la X
  if (!event || event.target.id === 'donateModal' || event.target.classList.contains('modal-close')) {
    document.getElementById('donateModal').classList.remove('show');
  }
}
