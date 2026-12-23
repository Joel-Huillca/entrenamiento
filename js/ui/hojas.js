/* hojas.js — las hojas que suben desde abajo (ajustes, racha, amigos, QR,
   el dia del calendario, la comida).

   POR QUE EXISTE: cada hoja repetia las mismas tres cosas sueltas por app.js:
   poner la clase "on", escuchar su boton X, y escuchar el clic en el fondo
   oscuro. Ocho hojas, dieciocho cierres repartidos y cinco copias del mismo
   patron. Cualquiera podia quedar distinta de las otras sin que se notara.

   Y de paso resuelve dos cosas que faltaban en todas:

   - Escape las cierra. En computador es lo que cualquiera espera, y la app
     tambien se usa ahi.
   - El boton atras del telefono cierra la hoja en vez de salirse de la app.
     Al abrir una hoja se agrega una entrada al historial, asi que "atras"
     vuelve a la pantalla de abajo. Sin esto, en la app empaquetada para
     Android el boton atras cerraria la aplicacion entera con una hoja
     abierta, que es de las cosas que mas molestan.

   Las hojas se apilan: si hay dos abiertas, atras y Escape cierran la de
   arriba, no las dos. */

const pila = [];              /* ids abiertos, el ultimo es el de arriba */
const config = new Map();     /* id -> { alCerrar } */
let enganchado = false;

/* Deja una hoja lista: el clic en el fondo y los botones que la cierran.
   cerrarCon: ids de los botones de cerrar (la X, "listo", lo que sea).
   alCerrar:  se llama justo despues de cerrarla. */
export function conecta(id, op) {
  const el = document.getElementById(id);
  if (!el) return;
  op = op || {};
  config.set(id, { alCerrar: op.alCerrar || null });

  /* Clic en el fondo oscuro: solo cuenta si se toco el fondo mismo y no algo
     de adentro, por eso se compara el blanco del evento con el elemento. */
  el.addEventListener('click', function (ev) { if (ev.target === el) cierra(id); });

  (op.cerrarCon || []).forEach(function (bid) {
    const b = document.getElementById(bid);
    if (b) b.addEventListener('click', function () { cierra(id); });
  });

  engancha();
}

export function abre(id) {
  const el = document.getElementById(id);
  if (!el || pila.indexOf(id) > -1) return;
  el.classList.add('on');
  pila.push(id);
  /* La entrada en el historial es lo que hace que "atras" cierre la hoja. */
  try { history.pushState({ hoja: id }, ''); } catch (e) {}
  engancha();
}

export function cierra(id) {
  const i = pila.indexOf(id);
  if (i < 0) { quita(id); return; }
  /* Se cierra deshaciendo la entrada del historial, no a mano: asi el boton
     atras y el boton X dejan el historial igual. El cierre de verdad ocurre
     cuando llega el evento popstate. */
  if (i === pila.length - 1) { try { history.back(); return; } catch (e) {} }
  pila.splice(i, 1);
  quita(id);
}

export function hayAbierta() { return pila.length > 0; }

/* Quita la clase y avisa a quien lo pidio. Separado de cierra() porque el
   camino del boton atras entra por aqui sin tocar el historial. */
function quita(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('on');
  const c = config.get(id);
  if (c && c.alCerrar) { try { c.alCerrar(); } catch (e) {} }
}

function engancha() {
  if (enganchado) return;
  enganchado = true;

  addEventListener('popstate', function () {
    const id = pila.pop();
    if (id) quita(id);
  });

  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !pila.length) return;
    e.preventDefault();
    cierra(pila[pila.length - 1]);
  });
}
