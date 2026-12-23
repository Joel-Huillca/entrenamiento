/* registro.js — enciende el service worker y pide guardado permanente.

   No confundir con sw.js: ese es el worker y vive en la raiz por obligacion.
   Este corre en la pagina y es el que lo registra. Son dos archivos distintos
   a proposito. */

/* El alcance es './' y no '/': la app es un sitio de proyecto, cuelga de
   /entrenamiento/, asi que '/' apuntaria a la raiz del dominio y el registro
   fallaria. */
export function registra() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  return navigator.serviceWorker.register('./sw.js', { scope: './' })
    .then(function (reg) { pidePermanente(); return reg; })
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
