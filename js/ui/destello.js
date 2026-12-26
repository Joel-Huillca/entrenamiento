/* destello.js — el "algo pasó" visual.

   Por que existe: en esta app casi todo se guarda solo. Tocas un dia, subes
   un kilo, marcas una serie y queda hecho al instante, sin boton de guardar.
   Para quien mira, eso es indistinguible de que no haya pasado nada, y la
   duda hace que la gente vuelva a tocar. Un destello de medio segundo en el
   control que acaba de cambiar cierra ese hueco sin textos ni esperas
   falsas, y sin inventar un "cargando" cuando no hay nada que cargar.

   Como engancha: en vez de ir control por control por toda la app, se mira
   un solo sitio, el atributo aria-pressed, que es lo que ya usan todos los
   botones que se encienden y se apagan. Asi vale para los dias, las series,
   las poses, los personajes, los temas y lo que se agregue manana sin tocar
   esta linea. */

/* Cuando fue el ultimo gesto de verdad. Hace falta porque los repintados
   vuelven a escribir aria-pressed en toda una fila: sin esto, abrir una
   pantalla haria parpadear media docena de botones a la vez. */
var ultimoGesto = 0, contGesto = null;
function marcaGesto(ev) {
  ultimoGesto = Date.now();
  /* De que fila salio el toque. Varias filas de esta app se rehacen enteras
     con innerHTML="" al elegir algo: el boton que tocaste deja de existir y
     nace otro ya encendido. Entonces no hay ningun atributo que cambie y no
     habria nada que mirar. Guardando la fila se puede destellar al recien
     nacido, pero solo en esa fila y no en cualquier cosa que aparezca. */
  contGesto = null;
  try {
    var b = ev && ev.target && ev.target.closest && ev.target.closest('button,[role="button"]');
    if (b) contGesto = b.parentNode;
  } catch (e) {}
}

/* Un destello suelto, por si alguna pantalla lo quiere pedir a mano. */
export function destella(el) {
  if (!el || !el.classList) return;
  el.classList.remove('dest');
  void el.offsetWidth;            /* reinicia la animacion si ya estaba corriendo */
  el.classList.add('dest');
  setTimeout(function () { try { el.classList.remove('dest'); } catch (e) {} }, 560);
}

export function enganchaDestellos() {
  if (typeof document === 'undefined' || enganchaDestellos.hecho) return;
  enganchaDestellos.hecho = true;

  document.addEventListener('pointerdown', marcaGesto, true);
  document.addEventListener('keydown', marcaGesto, true);

  /* Los numeros que se escriben o se suben con + y -: peso, vasos, metas. */
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT')) destella(t);
  }, true);

  if (typeof MutationObserver !== 'function') return;
  var obs = new MutationObserver(function (lista) {
    /* fuera de un gesto reciente esto es un repintado, no una eleccion */
    if (Date.now() - ultimoGesto > 700) return;
    for (var i = 0; i < lista.length; i++) {
      var m = lista[i];
      if (m.attributeName !== 'aria-pressed') continue;
      var el = m.target;
      if (m.oldValue === 'true') continue;              /* ya estaba encendido */
      if (el.getAttribute('aria-pressed') !== 'true') continue;
      destella(el);
    }
  });
  obs.observe(document.body, {
    subtree: true, attributes: true,
    attributeFilter: ['aria-pressed'], attributeOldValue: true
  });

  /* Las filas que se rehacen enteras: se destella al que nace encendido,
     siempre que nazca en la misma fila donde se toco. */
  var obs2 = new MutationObserver(function (lista) {
    if (!contGesto || Date.now() - ultimoGesto > 700) return;
    for (var i = 0; i < lista.length; i++) {
      var ns = lista[i].addedNodes;
      for (var j = 0; j < ns.length; j++) {
        var n = ns[j];
        if (!n || n.nodeType !== 1 || n.parentNode !== contGesto) continue;
        if (n.getAttribute && n.getAttribute('aria-pressed') === 'true') destella(n);
      }
    }
  });
  obs2.observe(document.body, { subtree: true, childList: true });
}
