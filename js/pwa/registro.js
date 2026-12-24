/* registro.js — enciende el service worker y pide guardado permanente.

   No confundir con sw.js: ese es el worker y vive en la raiz por obligacion.
   Este corre en la pagina y es el que lo registra. Son dos archivos distintos
   a proposito. */

/* El alcance es './' y no '/': la app es un sitio de proyecto, cuelga de
   /entrenamiento/, asi que '/' apuntaria a la raiz del dominio y el registro
   fallaria. */
var oyentes = [], REG = null, recargando = false, pedida = false;

/* Quien quiera enterarse de que hay version nueva esperando se anota aqui. */
export function alHaberVersion(fn) {
  if (typeof fn !== 'function') return;
  oyentes.push(fn);
  if (REG && REG.waiting) fn();
}
function avisa() { oyentes.forEach(function (f) { try { f(); } catch (e) {} }); }

/* Aplica la version que espera. El worker nuevo no toma el mando solo (si lo
   hiciera, la pagina vieja podria pedir trozos nuevos a mitad de camino), asi
   que se le dice que salte y se recarga en cuanto toma el mando. */
export function aplicaVersion() {
  pedida = true;
  if (!REG || !REG.waiting) { recarga(); return; }
  try { REG.waiting.postMessage({ tipo: 'salta' }); } catch (e) {}
  /* red de seguridad: si el worker no contesta, se recarga igual */
  setTimeout(recarga, 2500);
}
function recarga() { if (recargando) return; recargando = true; try { location.reload(); } catch (e) {} }

export function registra() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  /* Se recarga al cambiar de worker SOLO si la persona toco "Actualizar".
     El worker hace clients.claim(), asi que en la primera visita tambien toma
     el mando: recargar ahi dejaba a todo el mundo con una recarga de regalo
     al abrir la app por primera vez. Lo cazo la prueba de temas. */
  try {
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (pedida) recarga();
    });
  } catch (e) {}
  return navigator.serviceWorker.register('./sw.js', { scope: './' })
    .then(function (reg) { pidePermanente(); vigila(reg); return reg; })
    .catch(function (e) {
      /* Que no haya worker no rompe nada: la app sigue andando con red. */
      try { console.warn('[pwa] no se pudo registrar:', e && e.message); } catch (x) {}
      return null;
    });
}

/* Por defecto el navegador puede borrar lo guardado cuando al telefono le
   queda poco espacio, y borra TODO lo del origen de una vez. Con 6,4 MB de
   modelos eso significa volver a bajarlos. Esto lo marca como permanente;
   en Chrome se concede sin preguntar segun el uso, y si lo niega no pasa
   nada, solo queda expuesto a borrarse. */
function pidePermanente() {
  try {
    if (!navigator.storage || !navigator.storage.persist) return;
    navigator.storage.persisted().then(function (ya) {
      if (!ya) navigator.storage.persist();
    }).catch(function () {});
  } catch (e) {}
}

/* Donde se esta ejecutando. Sirve para no ofrecer "instalar la app" a quien
   ya la tiene instalada. En la app empaquetada para Android, el navegador
   deja esta marca en el referrer. */
export function entorno() {
  try {
    if (document.referrer.indexOf('android-app://') === 0) return 'apk';
    if (matchMedia('(display-mode: standalone)').matches) return 'instalada';
  } catch (e) {}
  return 'navegador';
}

/* Mira si hay una version esperando, ahora y cada vez que se vuelve a la app.
   Sin esto, quien deja la app abierta en el telefono se queda en la version
   del dia que la abrio. */
function vigila(reg) {
  if (!reg) return;
  REG = reg;
  if (reg.waiting) avisa();
  reg.addEventListener('updatefound', function () {
    var nuevo = reg.installing;
    if (!nuevo) return;
    nuevo.addEventListener('statechange', function () {
      /* instalado + ya habia uno mandando = hay version nueva en la puerta */
      if (nuevo.state === 'installed' && navigator.serviceWorker.controller) avisa();
    });
  });
  function busca() { try { reg.update(); } catch (e) {} }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) busca();
  });
  setTimeout(busca, 4000);
}
