/* Revisa el sueno: anotarlo, desmarcarlo y corregir un dia pasado.

   Por que existe: el sueno se mudo a pantallas/progreso.js junto con el peso,
   las semanas y los records, y su cableado se separo del de comida. Lo unico
   que lo tocaba era la prueba del dia del calendario, de refilon.

   El modo correccion es lo mas delicado: dejar apretado un dia del grafico
   hace que los botones pasen a editar ESE dia y no hoy, y si eso se rompe la
   persona corrige el dia equivocado sin enterarse.
   Uso:  node pruebas/sueno.mjs */
import { abre, BASE, esperaA, informe, entraSinCuenta, vaA, espera } from './comun.mjs';

const r = informe('Sueno');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

/* Que hora esta marcada ahora mismo */
const marcada = () => pg.evaluate(() => {
  const b = document.querySelector('#hrow button[aria-pressed="true"]');
  return b ? Number(b.dataset.h) : 0;
});

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);
  await vaA(pg, 'Progreso', 1700);
  await esperaA(pg, () => !!document.querySelector('#hrow button[data-h]'), 10000);
  r.revisa('la fila de horas esta', true);

  /* 1. anotar */
  await pg.click('#hrow button[data-h="7"]');
  await espera(500);
  r.revisa('anotar 7 horas', (await marcada()) === 7, String(await marcada()));

  /* 2. volver a tocar la misma hora la desmarca: es la regla de la app */
  await pg.click('#hrow button[data-h="7"]');
  await espera(500);
  r.revisa('tocar la misma hora la desmarca', (await marcada()) !== 7, String(await marcada()));

  /* 3. cambiar a otra */
  await pg.click('#hrow button[data-h="8"]');
  await espera(500);
  r.revisa('cambiar a 8 horas', (await marcada()) === 8, String(await marcada()));

  /* 4. el grafico muestra la semana */
  const barras = await pg.evaluate(() => document.querySelectorAll('#grafSue [data-dia]').length);
  r.revisa('el grafico muestra la semana', barras >= 7, String(barras));

  /* 5. modo correccion: dejar apretado un dia pasado.
        Se simula con los eventos de puntero porque es una pulsacion larga de
        480 ms, no un clic. */
  const otroDia = await pg.evaluate(() => {
    const b = [...document.querySelectorAll('#grafSue [data-dia]')];
    return b.length > 1 ? b[0].dataset.dia : null;
  });
  if (otroDia) {
    await pg.evaluate(d => {
      const b = document.querySelector(`#grafSue [data-dia="${d}"]`);
      if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    }, otroDia);
    await espera(900);                       /* mas de los 480 ms del aguante */
    const nota = await pg.evaluate(() => (document.getElementById('sueNota') || {}).textContent || '');
    r.revisa('dejar apretado abre el modo correccion', /editando/i.test(nota), nota.slice(0, 60));

    /* lo que se anote ahora tiene que ir a ESE dia, no a hoy */
    await pg.click('#hrow button[data-h="5"]');
    await espera(500);
    const guardado = await pg.evaluate(d => {
      const k = Object.keys(localStorage).find(x => x.endsWith('g.sue.' + d));
      return k ? localStorage.getItem(k) : null;
    }, otroDia);
    r.revisa('lo anotado va al dia que se esta corrigiendo', Number(guardado) === 5, String(guardado));

    /* y volver a hoy */
    const hoyBtn = await pg.evaluate(() => !!document.getElementById('sueHoy'));
    if (hoyBtn) {
      await pg.click('#sueHoy');
      await espera(500);
      const nota2 = await pg.evaluate(() => (document.getElementById('sueNota') || {}).textContent || '');
      r.revisa('se puede volver a hoy', !/editando/i.test(nota2), nota2.slice(0, 40));
      r.revisa('al volver, hoy sigue con sus 8 horas', (await marcada()) === 8, String(await marcada()));
    }
  }

  r.revisa('sin errores de javascript', errores.length === 0, errores.join(' | '));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
