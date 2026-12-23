/* Revisa las 64 poses del visor 3D, una por una. Dos cosas por ejercicio:
   que algo se mueva entre el principio y el final, y que el cuerpo quede
   apoyado en el suelo. Las dos se le escaparon antes a ojo: hubo poses que
   no se movian nada y cuerpos flotando, y nadie lo noto hasta que alguien
   abrio justo ese ejercicio.
   Se apoya en window.__probe, una sonda que app.js llena en cada pose
   cuando esa variable existe. Fuera de las pruebas nadie la enciende.
   Uso:  node pruebas/poses.mjs */
import { BASE, levantaServidor, abre, entraSinCuenta, vaA, espera } from './comun.mjs';

/* Colgado de la barra: no tienen que tocar el suelo, es el ejercicio. */
const NO_APOYAN = new Set(['hang']);
/* Movimientos de recorrido muy corto de verdad: un colgado activo son dos
   centimetros de escapula y ya. No es que esten rotos, es que son asi. */
const CORTOS = new Set(['Colgado activo de esc\u00e1pulas']);

const srv = levantaServidor();
await espera(1600);
const { nav, pg, errores } = await abre();
let quietos = [], flotando = [], rotos = [];
try {
  await entraSinCuenta(pg);
  await vaA(pg, 'Mover', 4200);
  await pg.evaluate(() => { window.__probe = {}; });
  const total = await pg.evaluate(() => document.querySelectorAll('#picker button').length);
  console.log(`Revisando ${total} ejercicios...\n`);

  for (let i = 0; i < total; i++) {
    const nombre = await pg.evaluate(j => {
      const b = document.querySelectorAll('#picker button')[j];
      b.click(); return b.textContent.trim();
    }, i);
    await espera(280);
    const lee = async t => {
      await pg.evaluate(v => {
        const s = document.getElementById('scrub');
        if (s) { s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); }
      }, t);
      await espera(240);
      return pg.evaluate(() => window.__probe || {});
    };
    const a = await lee(0), z = await lee(1000);
    if (a.err || z.err) { rotos.push([nombre, a.err || z.err]); continue; }
    const hold = await pg.evaluate(() => !!(window.__ej && window.__ej.hold));
    const huesos = ['Hips', 'LeftHand', 'LeftFoot', 'RightFoot', 'Spine2', 'LeftArm', 'LeftForeArm'];
    let mov = 0;
    for (const h of huesos) {
      if (!Array.isArray(a[h]) || !Array.isArray(z[h])) continue;
      for (let k = 0; k < 3; k++) mov = Math.max(mov, Math.abs(a[h][k] - z[h][k]));
    }
    const suela = Math.abs(Number(z.suela) || 0);
    const minimo = CORTOS.has(nombre) ? 1 : 3;
    if (!hold && mov < minimo) quietos.push([nombre, mov]);
    if (!NO_APOYAN.has(z.root) && suela > 3) flotando.push([nombre, suela.toFixed(1)]);
  }

  const di = (titulo, lista) => {
    if (!lista.length) { console.log(`bien  ${titulo}: ninguno`); return true; }
    console.log(`MAL   ${titulo}:`);
    lista.forEach(([n, d]) => console.log(`        ${n}  (${d})`));
    return false;
  };
  const a1 = di('ejercicios que no se mueven', quietos);
  const a2 = di('ejercicios con el cuerpo flotando', flotando);
  const a3 = di('ejercicios que lanzan error', rotos);
  const a4 = errores.length === 0;
  console.log(a4 ? 'bien  sin errores de javascript'
                 : `MAL   errores de javascript: ${errores.slice(0, 3).join(' | ')}`);
  console.log(`\nPoses: ${[a1, a2, a3, a4].filter(Boolean).length} de 4 revisiones bien`);
  await nav.close(); if (srv) srv.kill();
  process.exit(a1 && a2 && a3 && a4 ? 0 : 1);
} catch (e) {
  console.error('la prueba se cayo:', e.message);
  await nav.close(); if (srv) srv.kill();
  process.exit(1);
}
