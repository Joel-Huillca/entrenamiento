/* notas.js — las explicaciones largas se guardan detras de un "ver mas".

   Cada ajuste trae una nota debajo que explica por que es asi y de donde
   sale. Esa informacion importa (si la app te dice cuanta proteina comer,
   tienes derecho a saber de donde lo saca), pero puesta entera deja la
   pantalla de ajustes como un muro de texto donde no encuentras los botones.

   Asi que se muestran dos lineas y, si sobra, un boton para abrirla. Dos
   lineas alcanzan para lo importante, que siempre va primero.

   Solo se recorta lo que de verdad pasa de dos lineas: si una nota cabe, no
   se toca y no aparece ningun boton de mas. Eso se mide en pantalla y no se
   adivina por la cantidad de letras, porque depende del ancho del telefono,
   del tamano de letra del sistema y del idioma. */

var LINEAS = 2;

/* Una nota cabe si lo que mide por dentro no pasa de las lineas permitidas.
   Se compara contra la altura de linea real y no contra un numero fijo. */
function sobra(el) {
  var cs = getComputedStyle(el);
  var alto = parseFloat(cs.lineHeight);
  if (!alto || isNaN(alto)) alto = parseFloat(cs.fontSize) * 1.4;
  /* un pelo de margen para no abrir un boton por dos pixeles de nada */
  return el.scrollHeight > alto * LINEAS + 3;
}

function arregla(el) {
  if (!el || !el.textContent || !el.textContent.trim()) {
    if (el) quita(el);
    return;
  }
  /* se mide sin recortar, o siempre pareceria que cabe */
  el.classList.remove('corta');
  var boton = el.__masBoton;
  if (boton) boton.hidden = true;

  if (!sobra(el)) { quita(el); return; }

  el.classList.add('corta');
  if (!boton) {
    boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'mas';
    boton.setAttribute('aria-expanded', 'false');
    boton.addEventListener('click', function () {
      var abierta = el.classList.toggle('abierta');
      el.classList.toggle('corta', !abierta);
      boton.setAttribute('aria-expanded', abierta ? 'true' : 'false');
      boton.textContent = abierta ? 'ver menos' : '\u00b7\u00b7\u00b7';
      boton.setAttribute('aria-label', abierta ? 'Ver menos' : 'Ver la explicaci\u00f3n completa');
    });
    el.__masBoton = boton;
    if (el.parentNode) el.parentNode.insertBefore(boton, el.nextSibling);
  }
  boton.hidden = false;
  /* al repintarse el texto vuelve a empezar cerrada */
  el.classList.remove('abierta');
  boton.textContent = '\u00b7\u00b7\u00b7';
  boton.setAttribute('aria-expanded', 'false');
  boton.setAttribute('aria-label', 'Ver la explicaci\u00f3n completa');
}

function quita(el) {
  el.classList.remove('corta', 'abierta');
  if (el.__masBoton) el.__masBoton.hidden = true;
}

/* Repasa todas las notas que haya dentro de raiz. */
export function recorta(raiz) {
  if (!raiz) return;
  var l = raiz.querySelectorAll('p.n');
  for (var i = 0; i < l.length; i++) arregla(l[i]);
}

/* Se queda mirando: las notas cambian de texto al tocar los ajustes, y lo
   que cabia en dos lineas puede dejar de caber. Con un observador no hay que
   acordarse de llamar a recorta() despues de cada repintado, que es
   justamente lo que se olvida. */
export function vigila(raiz) {
  if (!raiz) return function () {};
  var pendiente = null;
  function pronto() {
    if (pendiente) return;
    /* se junta todo lo del mismo golpe en una sola medicion */
    pendiente = requestAnimationFrame(function () { pendiente = null; recorta(raiz); });
  }
  var obs;
  try {
    obs = new MutationObserver(pronto);
    obs.observe(raiz, { childList: true, subtree: true, characterData: true });
  } catch (e) {}
  /* y al girar el telefono, que cambia el ancho y con el cuantas lineas caben */
  try { window.addEventListener('resize', pronto); } catch (e) {}
  pronto();
  return function () {
    try { obs && obs.disconnect(); } catch (e) {}
    try { window.removeEventListener('resize', pronto); } catch (e) {}
  };
}
