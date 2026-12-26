/* Revisa como se ve la app en un computador.

   Por que existe: la app se diseno para el telefono y en pantalla grande se
   fue arrastrando una serie de cosas que ahi no molestan y aqui si. Lo que
   se mide son las tres que aparecieron una y otra vez:

   1. Lo que va fijo (el engranaje, la burbuja de amigos) se cuelga del borde
      del contenido. En Mover y Cuerpo el contenido ocupa casi el doble que
      en las demas pantallas, asi que colgarlo siempre del mismo sitio lo
      dejaba flotando en medio de la nada.
   2. Las tiras que en el telefono se pasan con el dedo (las tarjetas de
      comida, los chips de la guia) con un raton obligan a arrastrar una
      barra escondida. La de comida eran casi cinco mil pixeles.
   3. La lista de ejercicios se limita a 22vh porque en el telefono comparte
      alto con el visor. En escritorio el visor esta en la otra columna, asi
      que ese tope dejaba cuatro filas y cuatrocientos pixeles vacios debajo.

   Uso:  node pruebas/escritorio.mjs */
import { abre, BASE, informe, entraSinCuenta, vaA, espera } from './comun.mjs';

const r = informe('Escritorio');
const PANTALLAS = ['Hoy', 'Mover', 'Cuerpo', 'Comida', 'Progreso'];

/* Lo que se sale de la ventana. Se saltan los hijos de una tira que se
   desplaza a lo ancho a proposito: ahi salirse es justamente el diseno. */
function fueraDePantalla() {
  return [...document.querySelectorAll('.pane.on *')].filter((e) => {
    const b = e.getBoundingClientRect();
    if (!b.width) return false;
    for (let p = e.parentElement; p; p = p.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 4) return false;
    }
    return b.right > innerWidth + 1 || b.left < -1;
  }).map((e) => e.tagName + '.' + String(e.className).slice(0, 20));
}

const { nav, pg, errores } = await abre({ ancho: 1440, alto: 900 });

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);
  await espera(1500);

  for (const p of PANTALLAS) {
    await vaA(pg, p, 3000);
    await espera(1200);
    const d = await pg.evaluate((f) => {
      const pane = document.querySelector('.pane.on').getBoundingClientRect();
      const cog = document.querySelector('.top .brand .cog').getBoundingClientRect();
      return {
        fuera: eval('(' + f + ')')(),
        separacion: Math.round(pane.right - cog.right),
        ancho: Math.round(pane.width)
      };
    }, fueraDePantalla.toString());
    r.revisa(p + ': nada se sale de la ventana', d.fuera.length === 0, d.fuera.slice(0, 2).join(' , '));
    r.revisa(p + ': el engranaje va pegado al contenido', Math.abs(d.separacion) <= 2,
      d.separacion + 'px del borde (contenido ' + d.ancho + 'px)');
  }

  /* Con raton no hay dedo: estas tiras tienen que envolverse, no arrastrarse. */
  await vaA(pg, 'Comida', 3000);
  await espera(1400);
  const tiras = await pg.evaluate(() => {
    const f = document.querySelector('.fcar'), g = document.querySelector('.gchips');
    return { comida: f.scrollWidth - f.clientWidth, guia: g.scrollWidth - g.clientWidth };
  });
  r.revisa('las tarjetas de comida no se arrastran de lado', tiras.comida === 0, tiras.comida + 'px');
  r.revisa('los chips de la guia tampoco', tiras.guia === 0, tiras.guia + 'px');

  /* La lista de ejercicios tiene alto de sobra aqui. */
  await vaA(pg, 'Mover', 3500);
  await espera(2000);
  const lista = await pg.evaluate(() => {
    const g = document.getElementById('picker');
    const nv = document.querySelector('.nav').getBoundingClientRect();
    return { alto: Math.round(g.clientHeight), navArriba: Math.round(nv.top),
      termina: Math.round(g.getBoundingClientRect().bottom) };
  });
  r.revisa('la lista de ejercicios aprovecha el alto', lista.alto >= 400, lista.alto + 'px');
  /* Debajo de la lista va la nota de favoritos y el boton de agregar: hacen
     falta unos 120 px libres antes de la barra, si no quedan tapados. */
  r.revisa('y deja sitio para lo que va debajo', lista.termina <= lista.navArriba - 120,
    'termina en ' + lista.termina + ', barra en ' + lista.navArriba);

  /* Cambiar de pantalla vuelve arriba: si no, se entra a media pagina. */
  await pg.evaluate(() => window.scrollTo(0, 700));
  await espera(400);
  await vaA(pg, 'Hoy', 2000);
  await espera(800);
  const sc = await pg.evaluate(() => Math.round(window.scrollY));
  r.revisa('cambiar de pantalla vuelve arriba', sc === 0, sc + 'px');

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} catch (e) {
  r.revisa('la prueba termino', false, String(e && e.message));
} finally {
  await nav.close();
}
process.exit(r.cierra() ? 0 : 1);
