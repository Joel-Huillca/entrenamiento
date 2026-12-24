/* instalar.js — ofrecer "instalar la app" desde Ajustes, y no cuando el
   navegador quiera.

   Chrome muestra solo un cartelito pidiendo instalar, encima de la app y sin
   que nadie se lo pida. Aparece cuando entras por primera vez, que es el peor
   momento: todavia no sabes que es esto. Con preventDefault() ese cartel no
   sale, y la oferta queda en Ajustes, donde la buscas tu cuando ya decidiste.

   El evento se atrapa en entrada.js y no aqui: ese es script clasico y corre
   mientras se lee la pagina, mientras que los modulos corren despues y el
   evento ya habria pasado. Aqui se recoge lo que dejo guardado. */

import { entorno } from './registro.js';

/* Lo que guardo entrada.js al atrapar el evento del navegador. */
function guardado() {
  try { return window.__instalar || null; } catch (e) { return null; }
}

/* iPhone y iPad se instalan, pero Safari no avisa con ningun evento: hay que
   explicarle a la persona que toque Compartir y "Agregar a inicio". */
export function esIOS() {
  try {
    var ua = navigator.userAgent || "";
    /* el iPad moderno se hace pasar por Mac, se delata por el tactil */
    var iPadNuevo = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    return /iPad|iPhone|iPod/.test(ua) || iPadNuevo;
  } catch (e) { return false; }
}

/* Donde se recuerda que ESTE navegador la instalo. Va en el almacen del
   navegador, que ya es por navegador: si la instalas desde Edge, Brave no se
   entera, y asi tiene que ser porque cada uno guarda su propia instalacion. */
var LLAVE = 'g.instalada';

function marcada() {
  try { return localStorage.getItem(LLAVE) === '1'; } catch (e) { return false; }
}
export function marca(si) {
  try { si ? localStorage.setItem(LLAVE, '1') : localStorage.removeItem(LLAVE); } catch (e) {}
}

/* Que ofrecer:
   "instalada" si ya la tiene en este navegador,
   "boton"     si el navegador deja instalarla de una,
   "pasos"     si hay que explicarlo a mano (iPhone),
   "no"        si no se puede y no hay nada util que decir.

   Como se sabe que ya esta: o la app esta corriendo instalada (display-mode),
   o este navegador vio el aviso de que se instalo y lo recordo. Y como se
   sabe que la desinstalaron: el navegador NO manda beforeinstallprompt si la
   app ya esta instalada, asi que si ese evento llega de nuevo es porque ya no
   lo esta. Eso lo limpia entrada.js. */
export function queOfrecer() {
  if (entorno() !== 'navegador') return 'instalada';   /* corriendo instalada */
  if (marcada()) return 'instalada';
  if (guardado()) return 'boton';
  if (esIOS()) return 'pasos';
  return 'no';
}

/* Lanza la ventana del navegador. Devuelve "si", "no" o "nopuedo".
   El evento sirve UNA sola vez: despues de usarlo hay que soltarlo, o el
   segundo toque no hace nada y parece que la app se colgo. */
export function pideInstalar() {
  var ev = guardado();
  if (!ev) return Promise.resolve('nopuedo');
  try { window.__instalar = null; } catch (e) {}
  try {
    ev.prompt();
    return ev.userChoice
      .then(function (r) { return (r && r.outcome === 'accepted') ? 'si' : 'no'; })
      .catch(function () { return 'nopuedo'; });
  } catch (e) {
    return Promise.resolve('nopuedo');
  }
}

/* Avisa cuando el navegador dice que ya se puede instalar, que puede pasar
   despues de que Ajustes se dibujo. Sin esto la fila no aparece hasta que
   recargas. */
export function alPoderInstalar(fn) {
  if (typeof fn !== 'function') return function () {};
  function mano() { try { fn(); } catch (e) {} }
  try {
    window.addEventListener('instalable', mano);
    window.addEventListener('appinstalled', mano);
  } catch (e) {}
  return function () {
    try {
      window.removeEventListener('instalable', mano);
      window.removeEventListener('appinstalled', mano);
    } catch (e) {}
  };
}
