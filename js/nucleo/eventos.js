/* Avisos entre partes de la app, sin que se conozcan entre si.
   Quien cambia algo dice avisa("perfil") y se olvida. Quien necesita
   enterarse dice escucha("perfil", fn). Ninguno de los dos importa al otro,
   asi que una pantalla se puede sacar, cambiar o reemplazar sin tocar a las
   demas, que es justo lo que costaba antes.

   Sin DOM a proposito: esto vive en nucleo/ y tiene que poder correr y
   probarse sin navegador. */

var oyentes = {};

/* Apunta fn al aviso. Devuelve una funcion para desapuntarse: hace falta
   cuando algo se destruye, para que no quede escuchando un fantasma. */
export function escucha(que, fn) {
  if (typeof fn !== "function") return function () {};
  (oyentes[que] = oyentes[que] || []).push(fn);
  return function () {
    var l = oyentes[que] || [], i = l.indexOf(fn);
    if (i >= 0) l.splice(i, 1);
  };
}

/* Dispara el aviso. Cada oyente va en su propio try: si uno revienta, los
   que vienen detras igual se enteran. Un repintado roto no puede dejar la
   pantalla a medias. */
export function avisa(que, dato) {
  var l = (oyentes[que] || []).slice();   /* copia: un oyente puede desapuntarse aqui mismo */
  var fallos = [];
  for (var i = 0; i < l.length; i++) {
    try { l[i](dato); } catch (e) { fallos.push(e); }
  }
  if (fallos.length) {
    try { console.warn("avisa(" + que + "): " + fallos.length + " oyente(s) fallaron", fallos); } catch (e) {}
  }
  return l.length;
}

/* Cuantos escuchan un aviso. Solo para las pruebas y para depurar. */
export function cuantosEscuchan(que) { return (oyentes[que] || []).length; }
