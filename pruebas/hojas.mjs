/* Revisa las hojas que suben desde abajo: que abran, y que cierren por los
   cuatro caminos, incluidos los dos que antes no existian.

   Por que existe: cada hoja repetia su propio abrir y cerrar suelto por
   app.js, ocho hojas con dieciocho cierres y cinco copias del mismo patron.
   Al juntarlas en ui/hojas.js se agrego cerrar con Escape (para cuando la app
   se usa en computador) y cerrar con el boton atras del telefono, que sin
   esto cerraria la aplicacion entera con una hoja abierta.
   Uso:  node pruebas/hojas.mjs */
import { abre, BASE, esperaA, informe, entraSinCuenta } from './comun.mjs';

const r = informe('Hojas');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

const visible = (id) => pg.evaluate((x) => {
  const el = document.getElementById(x);
  return !!el && el.classList.contains('on');
}, id);

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);

  const hay = await esperaA(pg, () => !!document.getElementById('streakB'), 15000);
  r.revisa('el boton de la racha esta', hay);

  /* 1. abrir */
  await pg.click('#streakB');
  await esperaA(pg, () => { const e = document.getElementById('shRacha'); return !!e && e.classList.contains('on'); }, 4000);
  r.revisa('la hoja de la racha abre', await visible('shRacha'));

  /* 2. la X */
  await pg.click('#rachaX');
  await esperaA(pg, () => { const e = document.getElementById('shRacha'); return e && !e.classList.contains('on'); }, 4000);
  r.revisa('la X la cierra', !(await visible('shRacha')));

  /* 3. Escape, que antes no cerraba nada */
  await pg.click('#streakB');
  await esperaA(pg, () => { const e = document.getElementById('shRacha'); return !!e && e.classList.contains('on'); }, 4000);
  await pg.keyboard.press('Escape');
  await esperaA(pg, () => { const e = document.getElementById('shRacha'); return e && !e.classList.contains('on'); }, 4000);
  r.revisa('Escape la cierra', !(await visible('shRacha')));

  /* 4. el boton atras del telefono. Lo importante no es solo que cierre la
        hoja, sino que NO se salga de la app: la direccion tiene que seguir
        siendo la misma. */
  const antes = pg.url();
  await pg.click('#streakB');
  await esperaA(pg, () => { const e = document.getElementById('shRacha'); return !!e && e.classList.contains('on'); }, 4000);
  await pg.goBack();
  await esperaA(pg, () => { const e = document.getElementById('shRacha'); return e && !e.classList.contains('on'); }, 4000);
  r.revisa('el boton atras la cierra', !(await visible('shRacha')));
  r.revisa('el boton atras no se sale de la app', pg.url() === antes, `${pg.url()} vs ${antes}`);

  /* 5. y despues de todo eso la app sigue viva */
  r.revisa('la app sigue respondiendo', await pg.evaluate(() => !!document.getElementById('nav')));
  r.revisa('sin errores de javascript', errores.length === 0, errores.join(' | '));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
