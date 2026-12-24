/* Prueba de humo: recorre la app entera una vez y revisa que lo basico este
   en pie. Es la que hay que correr antes de subir cualquier cambio.
   Uso:  node pruebas/humo.mjs        (desde la raiz del repositorio) */
import { BASE, levantaServidor, abre, entraSinCuenta, vaA, informe, espera, esperaA } from './comun.mjs';

const srv = levantaServidor();
await espera(1600);
const { nav, pg, errores, fallidas } = await abre();
const r = informe('Humo');
try {
  await pg.goto(BASE);
  await espera(3000);

  r.revisa('el portal de entrada aparece', await pg.evaluate(() => {
    const g = document.querySelector('.gate');
    return !!g && getComputedStyle(g).display !== 'none';
  }));

  const piezas = await pg.evaluate(() => ({ qr: typeof window.qrcode, nube: typeof window.NUBE }));
  r.revisa('la capa de la nube carga', piezas.nube === 'object');
  /* Lo contrario de antes a proposito: el dibujante de QR son 56 KB que solo
     hacen falta si abres tu codigo de amigo, asi que al arrancar NO tiene que
     estar. Si vuelve a estar, alguien lo volvio a poner en el index. */
  r.revisa('el generador de QR no se baja al abrir', piezas.qr !== 'function', piezas.qr);
  const qrLlega = await pg.evaluate(() => window.cargaQR ? window.cargaQR() : null);
  r.revisa('el generador de QR llega cuando se pide', qrLlega === true, String(qrLlega));

  /* three.js son 203 KB comprimidos, cerca de la mitad de todo lo que habia
     que bajar antes de poder tocar la app, y solo hacen falta en Mover y en
     Cuerpo. Al arrancar NO tiene que estar, y tampoco puede haber ni un
     contexto WebGL abierto: crearlo cuesta cientos de milisegundos en un
     telefono y antes pasaba aunque entraras solo a ver que comiste. */
  const alArrancar = await pg.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const libs = performance.getEntriesByType('resource')
      .find(e => e.name.indexOf('libs.module.js') > -1);
    return {
      gl: window.__gl || 0,
      usable: Math.round(nav.domContentLoadedEventEnd || 0),
      tresEmpezo: libs ? Math.round(libs.startTime) : null
    };
  });
  /* Lo que importa no es que three.js no llegue nunca, sino que no este en el
     camino critico: se pide recien cuando la app ya es usable, en segundo
     plano, para que al tocar Mover normalmente ya este. */
  r.revisa('three.js no esta en el camino critico',
    alArrancar.tresEmpezo === null || alArrancar.tresEmpezo >= alArrancar.usable,
    `empieza en ${alArrancar.tresEmpezo} ms, usable en ${alArrancar.usable} ms`);
  r.revisa('no se abre ningun contexto WebGL al abrir', alArrancar.gl === 0, String(alArrancar.gl));
  const tresLlega = await pg.evaluate(() => window.cargaTres ? window.cargaTres() : null);
  r.revisa('three.js llega cuando se pide', tresLlega === true, String(tresLlega));

  /* Los dibujos de los alimentos son 21 cadenas de SVG hechas a mano que
     viven en datos/dibujos.js. Se cuentan porque ya perdi contenido una vez
     moviendo bloques entre archivos, y un dibujo que se pierde no rompe nada:
     solo deja la tarjeta vacia y nadie se entera hasta que lo ve. */
  await vaA(pg, 'comida');
  const comida = await pg.evaluate(() => {
    const tarjetas = document.querySelectorAll('#foodGrid .fc, .fc');
    let conDibujo = 0;
    tarjetas.forEach(c => { if (c.querySelector('svg path, svg circle, svg ellipse')) conDibujo++; });
    return { tarjetas: tarjetas.length, conDibujo };
  });
  r.revisa('la pestana Comida muestra tarjetas', comida.tarjetas > 0, String(comida.tarjetas));
  r.revisa('las tarjetas traen su dibujo',
    comida.tarjetas > 0 && comida.conDibujo === comida.tarjetas,
    `${comida.conDibujo} de ${comida.tarjetas}`);

  await entraSinCuenta(pg, false);
  r.revisa('los primeros pasos cierran el portal',
    await esperaA(pg, () => getComputedStyle(document.querySelector('.gate')).display === 'none'));

  for (const [tab, pane] of [['Hoy','p-hoy'],['Mover','p-mover'],['Cuerpo','p-cuerpo'],
                             ['Comida','p-comida'],['Progreso','p-jaula']]) {
    await vaA(pg, tab, 2200);
    const vis = await pg.evaluate(() => { const s = document.querySelector('.pane.on'); return s && s.id; });
    r.revisa(`la pestana ${tab} se abre`, vis === pane, vis === pane ? '' : `(salio ${vis})`);
  }

  await vaA(pg, 'Mover', 3800);
  r.revisa('el visor 3D se dibuja', await pg.evaluate(
    () => [...document.querySelectorAll('canvas')].some(c => c.getBoundingClientRect().width > 0)));
  const n = await pg.evaluate(() => document.querySelectorAll('#picker button').length);
  /* Un numero exacto obliga a venir a editar la prueba cada vez que se agrega
     un ejercicio, y entonces la prueba no cuida nada: solo molesta. Lo que
     importa es que no DESAPAREZCAN. */
  r.revisa('no se perdio ningun ejercicio', n >= 64, `(${n})`);
  /* Y que en casa se pueda entrenar el cuerpo entero. Faltaban dorsal,
     trapecio y biceps: en modo casa habia con que empujar y nada con que
     tirar, que es justo como se terminan los hombros adelante. */
  const sinCasa = await pg.evaluate(async () => {
    const [ej, mus] = await Promise.all([import('./js/datos/ejercicios.js'), import('./js/datos/musculos.js')]);
    const hay = new Set();
    ej.CASA.forEach(e => (e.m || []).forEach(k => hay.add(k)));
    return mus.MUS.map(x => x.k).filter(k => !hay.has(k));
  });
  r.revisa('en casa hay ejercicio para cada musculo', sinCasa.length === 0, sinCasa.join(', '));

  /* Los musculos del atlas estuvieron apagados mucho tiempo sin que nadie lo
     notara, asi que esto se revisa siempre. */
  await vaA(pg, 'Cuerpo', 6500);
  const enc = await pg.evaluate(async () => {
    const b = [...document.querySelectorAll('#mchips button')]
      .find(x => /cu[a\u00e1]driceps/i.test(x.textContent.trim()));
    if (!b) return -1;
    b.click();
    await new Promise(res => setTimeout(res, 1300));
    const cuenta = {};
    A3.M.forEach(m => { const h = m.material.color.getHexString(); cuenta[h] = (cuenta[h] || 0) + 1; });
    const colores = Object.values(cuenta).sort((x, y) => y - x);
    return colores.length > 1 ? colores.slice(1).reduce((a, b2) => a + b2, 0) : 0;
  });
  r.revisa('tocar un musculo lo enciende en el atlas', enc > 0, `(${enc} mallas)`);

  /* El dia del calendario: que abra, que traiga lo de ese dia y que quede por
     delante del calendario, que vive dentro de otra hoja. */
  const ayer = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  await pg.evaluate(k => {
    const kk = Object.keys(localStorage).find(x => /^p\..*\.g\./.test(x));
    localStorage.setItem(kk.slice(0, kk.indexOf('.g.') + 1) + 'g.agua.' + k, '4');
  }, ayer);
  await vaA(pg, 'Progreso', 1700);
  await pg.evaluate(() => {
    const x = document.getElementById('tStreak') || document.querySelector('.streak');
    if (x) (x.closest('button') || x).click();
  });
  await espera(1100);
  await pg.evaluate(() => { const b = document.querySelector("button[data-cv='cuidado']"); if (b) b.click(); });
  await espera(900);
  await pg.evaluate(d => {
    const i = [...document.querySelectorAll('.rcal i[data-dia]')].find(x => x.textContent.trim() === String(d));
    if (i) i.click();
  }, Number(ayer.slice(-2)));
  await espera(1100);
  const dia = await pg.evaluate(() => ({
    on: document.getElementById('shDia').classList.contains('on'),
    agua: document.getElementById('dAgua').textContent,
    z: Number(getComputedStyle(document.getElementById('shDia')).zIndex),
    zr: Number(getComputedStyle(document.getElementById('shRacha')).zIndex)
  }));
  r.revisa('tocar un dia abre su hoja', dia.on);
  r.revisa('la hoja trae lo anotado ese dia', dia.agua === '4 de 8', `(${dia.agua})`);
  r.revisa('la hoja queda por delante del calendario', dia.z > dia.zr, `(${dia.z} sobre ${dia.zr})`);

  /* El almacen tiene que seguir avisando a ESPEJO: si se corta ese hilo, lo
     que anotes deja de subir a la cuenta y no se nota hasta mucho despues. */
  await pg.evaluate(() => {
    window.__m = [];
    const o = ESPEJO.marca;
    ESPEJO.marca = function (k) { window.__m.push(k); return o.apply(this, arguments); };
  });
  await vaA(pg, 'Comida', 1600);
  await pg.evaluate(() => { const b = document.querySelector('#vasos button'); if (b) b.click(); });
  await espera(700);
  const avisos = await pg.evaluate(() => window.__m || []);
  r.revisa('el almacen le avisa a ESPEJO', avisos.length > 0, `(${avisos.join(', ')})`);

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
  r.revisa('sin peticiones fallidas', fallidas.length === 0, fallidas.slice(0, 3).join(' | '));
} finally {
  await nav.close();
  if (srv) srv.kill();
}
process.exit(r.cierra() ? 0 : 1);
