/* numeros.js — como se escriben los numeros en la pantalla.

   Esta aparte porque la coma decimal no es un detalle de una pantalla: en
   castellano se escribe 72,5 y no 72.5, y si cada sitio lo resuelve por su
   cuenta terminan mezclados en la misma vista. */

/* Un decimal y coma: 72.46 -> "72,5". Si no es un numero, se devuelve tal
   cual, porque es mejor mostrar lo que hay que mostrar NaN. */
export function kg(v) {
  const n = Math.round(Number(v) * 10) / 10;
  return String(isNaN(n) ? v : n).replace('.', ',');
}
