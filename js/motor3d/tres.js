/* tres.js — el unico archivo del proyecto que importa three.js.

   ESA ES LA REGLA, y es verificable: una busqueda de "vendor/libs.module.js"
   en todo js/ tiene que encontrar este archivo y ninguno mas. La prueba de
   modulos lo comprueba. Sirve para que el dia que haya que cambiar de version
   de three.js, o cambiarla por otra cosa, se sepa exactamente donde mirar.

   Y no se importa de forma fija: son 203 KB comprimidos, cerca de la mitad de
   todo lo que habia que bajar antes de poder tocar la app, y solo hacen falta
   si abres Mover o Cuerpo. Aqui se declaran los nombres vacios y cargaTres()
   los llena cuando toca.

   Los nombres se exportan con let y no con const a proposito: en modulos la
   exportacion es un enlace vivo, asi que quien los importe ve el valor nuevo
   en cuanto esta funcion los asigna. Sin eso habria que pasarlos de mano en
   mano por media aplicacion. */

export let THREE, GLTFLoader, MeshoptDecoder, mergeGeometries, deinterleaveGeometry;

let listo = false;
let pedido = null;

/* true cuando three.js ya esta disponible. Quien dibuje tiene que mirarlo
   antes de tocar nada, y cortar si todavia no. */
export function hayTres() { return listo; }

export function cargaTres() {
  if (listo) return Promise.resolve(true);
  if (!pedido) {
    pedido = import('../../vendor/libs.module.js').then(function (m) {
      THREE = m.THREE;
      GLTFLoader = m.GLTFLoader;
      MeshoptDecoder = m.MeshoptDecoder;
      mergeGeometries = m.mergeGeometries;
      deinterleaveGeometry = m.deinterleaveGeometry;
      listo = true;
      return true;
    }).catch(function (e) {
      /* Que no llegue no rompe el resto de la app: solo no hay visor. */
      pedido = null;
      try { console.warn('[3d] no se pudo cargar three.js:', e && e.message); } catch (x) {}
      return false;
    });
  }
  return pedido;
}
