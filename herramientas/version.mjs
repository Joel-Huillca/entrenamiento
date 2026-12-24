/* version.mjs — sube el numero de version de la app.

   Existe porque el numero lo escribia yo a mano y eso se olvida. Si se
   olvida, Joel abre la app, ve el mismo numero de ayer y no hay forma de
   saber si esta mirando lo ultimo o algo guardado en el telefono. Ese numero
   es lo unico que contesta "que estoy viendo", asi que no puede depender de
   que alguien se acuerde.

   El formato es FECHA.N: 2026-12-24.3 es la tercera version de ese dia. Si
   es otro dia, vuelve a 1. Cada version publicada ademas lleva su etiqueta
   en git (v2026-12-24.3), asi que del numero que ve una persona se llega al
   commit exacto sin adivinar.

   Uso:  node herramientas/version.mjs            sube el numero
         node herramientas/version.mjs --ver      solo lo muestra
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const RUTA = join(RAIZ, 'js', 'version.js');
const RE = /VERSION = '([^']*)'/;

const texto = readFileSync(RUTA, 'utf8');
const hallado = texto.match(RE);
if (!hallado) {
  console.error('No encontre la linea VERSION en js/version.js');
  process.exit(1);
}
const actual = hallado[1];

if (process.argv.includes('--ver')) {
  console.log(actual);
  process.exit(0);
}

/* La fecha se toma en Chile, que es donde vive quien la lee. Con UTC el
   numero cambiaba de dia a las 21:00 hora local y no cuadraba con nada. */
const hoy = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());

const [fechaVieja, nVieja] = actual.split('.');
const siguiente = fechaVieja === hoy ? (Number(nVieja || 0) + 1) : 1;
const nueva = hoy + '.' + siguiente;

writeFileSync(RUTA, texto.replace(RE, `VERSION = '${nueva}'`));
console.log(nueva);
