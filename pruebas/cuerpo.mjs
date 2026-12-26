/* Revisa la pantalla Cuerpo: el atlas 3D y como se siente al tocarlo.

   Por que existe: el visor 3D es UNO solo y se muda entre Mover (#a3host) y
   Cuerpo (#a3cuerpo). Esa mudanza rompia dos cosas sin hacer ruido:

   1. las reglas del gesto apuntaban a #a3host, asi que en Cuerpo el lienzo
      quedaba en touch-action:auto, el navegador se quedaba el arrastre y el
      modelo se sentia tieso comparado con el de Mover;
   2. A3.resize medía el host del init, que en Cuerpo esta escondido: el
      lienzo se quedaba en 300x400 fijos y al maximizar no crecia.

   Y arrancaba con showMus("hombro"), asi que el Deltoides salia encendido sin
   que nadie lo eligiera. Las tres cosas se ven desde fuera, asi que se miran.
   Uso:  node pruebas/cuerpo.mjs */
import { abre, BASE, esperaA, informe, entraSinCuenta, vaA, espera } from './comun.mjs';

const r = informe('Cuerpo');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });
/* cuenta cuantas veces corre el barrido, para poder afirmar que se repite
   cuando toca y que no se repite cuando no toca */
await pg.addInitScript(() => { window.__esc = 0; const f = () => {
  if (window.A3 && A3.escaner && !A3.escaner.__p) { const o = A3.escaner;
    A3.escaner = function () { window.__esc++; return o.apply(this, arguments) }; A3.escaner.__p = 1;
  } else setTimeout(f, 120); }; f(); });

const mira = (sel) => pg.evaluate((s) => {
  const cv = document.querySelector(s);
  if (!cv) return null;
  const p = cv.parentNode, c = cv.getBoundingClientRect();
  return {
    ta: getComputedStyle(cv).touchAction,
    lienzo: [cv.width, cv.height],
    caja: [Math.round(c.width), Math.round(c.height)],
    host: [p.clientWidth, p.clientHeight]
  };
}, sel);

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);

  /* el barrido dura menos de dos segundos: se vigila con un observador en vez
     de ir a mirar en un momento concreto, que seria una prueba que miente */
  await pg.evaluate(() => {
    window.__barrido = 0;
    new MutationObserver(() => {
      if (document.querySelector('.a3wrap.a3cu.escaneando')) window.__barrido++;
    }).observe(document.body, { attributes: true, childList: true, subtree: true });
  });

  await vaA(pg, 'Cuerpo', 2000);
  const hay = await esperaA(pg, () => !!document.querySelector('#a3cuerpo canvas'), 30000);
  r.revisa('el atlas 3D de Cuerpo carga', hay);
  await espera(2500);

  /* ---- 1. nada encendido al entrar ---- */
  const inicio = await pg.evaluate(() => ({
    tag: document.getElementById('anTag').textContent.trim(),
    nombre: document.getElementById('a3nameC').textContent.trim(),
    chips: [...document.querySelectorAll('#mchips button')]
      .filter(b => b.getAttribute('aria-pressed') === 'true').length
  }));
  r.revisa('al entrar no hay ningun musculo elegido', inicio.chips === 0, 'encendidos: ' + inicio.chips);
  r.revisa('el titulo invita a tocar', /toca/i.test(inicio.tag), inicio.tag);
  r.revisa('el cartel del visor invita a tocar', /toca/i.test(inicio.nombre), inicio.nombre);

  /* ---- 2. el barrido de entrada ---- */
  /* el escaner arranca cuando el cuerpo termina de fundirse, asi que se
     espera a que pase y a que termine, en vez de dormir un rato fijo */
  r.revisa('al entrar pasa el escaner',
    await esperaA(pg, () => window.__barrido > 0, 12000));
  r.revisa('y termina solo', await esperaA(pg, () => !window.A3._esc, 9000));
  r.revisa('el escaner termina y no se queda puesto',
    !(await pg.evaluate(() => !!window.A3._esc || !!document.querySelector('.a3wrap.a3cu.escaneando'))));
  r.revisa('al terminar no deja musculos encendidos',
    (await pg.evaluate(() => window.A3.M.filter(m => m.material !== window.A3.M[0].material).length)) === 0);

  /* ---- 3. el gesto: el dedo gira el modelo, no arrastra la pagina ---- */
  const cu = await mira('#a3cuerpo canvas');
  /* el gesto de Cuerpo es el mismo de Mover: con auto el navegador se quedaba
     el arrastre entero y el modelo dejaba de seguir al dedo */
  r.revisa('en Cuerpo el gesto es del modelo, igual que en Mover', cu.ta === 'pan-y', cu.ta);

  /* ---- 4. el lienzo mide lo que mide su caja ---- */
  r.revisa('el lienzo llena su caja', cu.lienzo[0] === cu.host[0] && cu.lienzo[1] === cu.host[1],
    cu.lienzo.join('x') + ' vs ' + cu.host.join('x'));

  /* ---- 5. y al maximizar crece de verdad ---- */
  await pg.evaluate(() => document.getElementById('cuFull').click());
  await espera(1200);
  const lleno = await mira('#a3cuerpo canvas');
  const pant = await pg.evaluate(() => [innerWidth, innerHeight]);
  r.revisa('maximizado el lienzo llena la pantalla',
    lleno.lienzo[0] === pant[0] && lleno.lienzo[1] === pant[1],
    lleno.lienzo.join('x') + ' vs ' + pant.join('x'));
  r.revisa('maximizado el gesto es solo del modelo', lleno.ta === 'none', lleno.ta);
  await pg.evaluate(() => document.getElementById('cuFull').click());
  await espera(900);

  /* ---- 6. tocar un musculo lo enciende y dice con que se entrena ---- */
  await pg.evaluate(() => {
    const b = [...document.querySelectorAll('#mchips button')].find(x => x.dataset.k === 'pecho');
    if (b) b.click();
  });
  await espera(800);
  const tras = await pg.evaluate(() => ({
    tag: document.getElementById('anTag').textContent.trim(),
    sub: document.getElementById('anSub').textContent.trim(),
    chips: [...document.querySelectorAll('#mchips button')]
      .filter(b => b.getAttribute('aria-pressed') === 'true').length
  }));
  r.revisa('tocar un musculo lo deja elegido', tras.chips === 1, 'encendidos: ' + tras.chips);
  r.revisa('y dice cual es', /pecho|pectoral/i.test(tras.tag), tras.tag);
  r.revisa('y para que sirve', tras.sub.length > 8, tras.sub.slice(0, 40));

  /* ---- 7. Mover, que comparte el mismo visor, sigue bien ---- */
  await vaA(pg, 'Mover', 2000);
  await pg.evaluate(() => window.__show && window.__show('mus'));
  await espera(2500);
  const mv = await mira('#a3host canvas');
  r.revisa('en Mover el gesto sigue siendo del modelo', mv && mv.ta === 'pan-y', mv && mv.ta);
  r.revisa('en Mover el lienzo llena su caja',
    mv && mv.lienzo[0] === mv.host[0] && mv.lienzo[1] === mv.host[1],
    mv && (mv.lienzo.join('x') + ' vs ' + mv.host.join('x')));

  /* El barrido es el estado "no hay nada elegido": invita a tocar. Saltar de
     pestana y volver no tiene por que repetirlo, pero apagar el musculo a
     proposito si, porque ahi la persona lo esta pidiendo. Y se podia elegir
     un musculo pero no deselegirlo, contra la regla de que todo lo que se
     agrega se tiene que poder quitar. */
  const chip = () => pg.evaluate(() => {
    const b = document.querySelector('#mchips button');
    return b ? { on: b.getAttribute('aria-pressed'), tag: document.getElementById('anTag').textContent } : null;
  });
  const toca = () => pg.evaluate(() => document.querySelector('#mchips button').click());

  const c0 = await chip();
  r.revisa('al entrar no hay ningun musculo encendido', c0 && c0.on === 'false', c0 && c0.on);
  await toca(); await espera(700);
  const c1 = await chip();
  r.revisa('tocar el musculo lo enciende', c1 && c1.on === 'true' && c1.tag !== 'Toca un músculo', c1 && c1.tag);
  await toca(); await espera(900);
  const c2 = await chip();
  r.revisa('volver a tocarlo lo apaga', c2 && c2.on === 'false' && c2.tag === 'Toca un músculo', c2 && c2.tag);
  r.revisa('apagarlo vuelve a lanzar el barrido',
    await pg.evaluate(() => window.__esc >= 2), 'barridos=' + await pg.evaluate(() => window.__esc));

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} catch (e) {
  r.revisa('la prueba termino', false, String(e && e.message));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
