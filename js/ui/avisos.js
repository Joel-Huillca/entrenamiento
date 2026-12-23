/* avisos.js — la tarjeta que sube de abajo cuando algo sale bien.

   Se usa en doce sitios: al completar una serie, al llegar a la proteina del
   dia, al cerrar la semana, al aceptar un amigo. Por eso vive aqui y no en una
   pantalla.

   Tres cosas pasan a la vez a proposito, porque las tres dicen lo mismo por
   canales distintos: se ve, vibra y suena. Quien tenga el telefono en
   silencio igual lo nota, y quien no mire la pantalla tambien. */

let temporizador = 0;
let sonar = null;   /* lo pone quien quiera sonido; sin esto no suena nada */

/* El sonido se inyecta en vez de importarlo porque el generador de tonos vive
   con el audio de la app, y avisos.js no deberia depender de eso para algo
   que es opcional. */
export function conSonido(fn) { sonar = fn; }

export function celebra(titulo, sub, emoji) {
  const f = document.getElementById('fiesta');
  if (!f) return;
  const em = document.getElementById('fEm');
  const ti = document.getElementById('fTit');
  const su = document.getElementById('fSub');
  if (em) em.innerHTML = emoji || '&#128293;';
  if (ti) ti.textContent = titulo;
  if (su) su.textContent = sub || '';
  f.classList.remove('sale');
  f.hidden = false;
  /* Cada try por separado: que no haya vibracion no puede impedir el sonido,
     ni al reves. */
  try { navigator.vibrate && navigator.vibrate([24, 70, 24, 70, 120]); } catch (e) {}
  try { sonar && sonar(); } catch (e) {}
  clearTimeout(temporizador);
  temporizador = setTimeout(cierra, 2900);
  f.onclick = cierra;
}

export function cierra() {
  const f = document.getElementById('fiesta');
  if (!f || f.hidden) return;
  clearTimeout(temporizador);
  f.classList.add('sale');
  /* Se esconde despues de la animacion de salida, no antes, o desaparece de
     golpe. Los 420 ms son los de la transicion en el CSS. */
  setTimeout(function () { f.hidden = true; f.classList.remove('sale'); }, 420);
}
