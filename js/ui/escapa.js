/* escapa.js — texto de personas dentro de HTML.

   POR QUE EXISTE. La pantalla de Amigos arma su HTML concatenando cadenas, y
   entre ellas van los NOMBRES DE OTRAS PERSONAS, que vienen de la base. Un
   nombre es texto que escribio alguien mas, y hasta hoy entraba crudo.

   Alguien podia ponerse de nombre una etiqueta con codigo, pedirte amistad, y
   ese codigo corria en TU telefono, con TU sesion, apenas abrieras la burbuja.
   Robar la sesion desde ahi es una linea. Eso se llama XSS almacenado y es de
   lo peor que le puede pasar a una app con cuentas.

   La regla, de aqui en adelante: si un texto lo escribio una persona y va a
   parar dentro de una cadena de HTML, pasa por esc(). Si se puede usar
   textContent en vez de innerHTML, mejor todavia, y varias pantallas ya lo
   hacen (Mover y los avisos, por ejemplo).

   Las cinco sustituciones no son de adorno: & primero (si no, re-escapa lo ya
   escapado), < y > cierran etiquetas, y las dos comillas cierran atributos. */

export function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
