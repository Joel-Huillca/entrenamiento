/* version.mjs — sube el numero de version de la app.

   Existe porque el numero lo escribia yo a mano y eso se olvida. Si se
   olvida, Joel abre la app, ve el mismo numero de ayer y no hay forma de
   saber si esta mirando lo ultimo o algo guardado en el telefono. Ese numero
   es lo unico que contesta "que estoy viendo", asi que no puede depender de
   que alguien se acuerde.

   El formato es FECHA.N: 2026-12-24.3 es la tercera version de ese dia. Si
   es otro dia, vuelve a 1.

   Del numero que ve una persona se llega al commit exacto por el historial de
   este mismo archivo: cada version es un commit que lo toca. Lo imprime
   --historial. (Se probo con etiquetas de git, pero el proxy por el que
   empujamos devuelve 403 al subir refs de etiqueta, asi que quedarian solo en
   la maquina y mentirian.)

   Uso:  node herramientas/version.mjs             sube el numero
         node herramientas/version.mjs --ver       solo lo muestra
         node herramientas/version.mjs --historial que version trajo cada commit
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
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

if (process.argv.includes('--historial')) {
  const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8' }).trim();
  for (const linea of git('log', '--format=%h\t%ad\t%s', '--date=short', '--', 'js/version.js').split('\n')) {
    const [sha, fecha, asunto] = linea.split('\t');
    let v = '?';
    try { v = (git('show', `${sha}:js/version.js`).match(RE) || [])[1] || '?'; } catch (e) {}
    console.log(`${v.padEnd(14)} ${sha}  ${fecha}  ${asunto}`);
  }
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
