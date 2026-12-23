/* foto.js — la foto de perfil y las iniciales de respaldo.

   Aparecen en cuatro sitios distintos: tu perfil, la lista de amigos, el
   podio y el QR. Habia cuatro copias de "sacar las iniciales de un nombre"
   repartidas por app.js, cada una con su propio texto cuando no hay nombre
   ("Invitado", "?", vacio). Ahora es una sola y el respaldo se pide. */

/* Las dos primeras letras de un nombre. "Joel Huillca" -> "JH" */
export function iniciales(nombre, siNoHay) {
  const n = String(nombre || '').trim();
  if (!n) return String(siNoHay == null ? '?' : siNoHay);
  return n.split(/\s+/).map(w => w.charAt(0)).join('').slice(0, 2).toUpperCase();
}

/* Las iniciales con el respaldo que usa esta app cuando no hay nombre.
   Existe para no repetir ese "IN" en cada sitio que las pide. */
export function iniDe(n) { return iniciales(n, 'IN'); }

/* Pone la foto de fondo del elemento, o deja las iniciales si no hay foto o
   si no carga.

   Se carga con un Image() aparte en vez de poner la URL directo como fondo
   porque asi se sabe si de verdad llego: si falla, se queda la inicial en vez
   de un hueco. Y referrerPolicy es obligatorio aqui, no es un adorno: el CDN
   de Google devuelve 403 cuando la peticion lleva referente, asi que sin esta
   linea las fotos de las cuentas de Google no cargan nunca. */
export function ponFoto(el, foto, ini) {
  if (!el) return;
  el.textContent = ini || '';
  el.classList.remove('ph');
  el.style.backgroundImage = '';
  if (!foto) return;
  const im = new Image();
  try { im.referrerPolicy = 'no-referrer'; } catch (e) {}
  im.onload = function () {
    el.classList.add('ph');
    el.style.backgroundImage = 'url("' + String(foto).replace(/["\\]/g, '') + '")';
    el.textContent = '';
  };
  im.src = foto;
}
