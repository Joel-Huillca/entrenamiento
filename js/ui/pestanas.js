/* pestanas.js — que pestana esta abierta ahora mismo.

   Es lo minimo a proposito: solo el nombre de la pestana activa. Quien cambia
   de pestana es app.js, que ademas decide que cargar y que dibujar; aqui solo
   queda el dato, para que cualquier pantalla pueda preguntarlo sin tener que
   importar de app.js, que esta por encima de ella en la estructura.

   Lo usan las pantallas para no escribir en el encabezado cuando no son las
   que se estan viendo. */

let activa = 'hoy';

export function pestanaActiva() { return activa; }
export function esActiva(nombre) { return activa === nombre; }

/* Solo app.js llama a esto, desde go(). */
export function ponPestana(nombre) { activa = String(nombre || ''); }
