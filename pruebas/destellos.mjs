/* Revisa el destello de "quedó guardado".

   Por que existe: en esta app casi todo se guarda solo, sin boton de
   confirmar. Para quien mira, guardado y no guardado se ven igual, y la duda
   hace que la gente vuelva a tocar. Un destello corto en el control que
   acaba de cambiar cierra ese hueco.

   Lo dificil no es que destelle, es que destelle SOLO cuando toca:

   1. varias filas se rehacen enteras con innerHTML="" al elegir algo, asi
      que el boton tocado deja de existir y nace otro ya encendido: no hay
      ningun atributo que cambie y no habria nada que mirar;
   2. los repintados vuelven a escribir aria-pressed en toda una fila, asi
      que sin cuidado media docena de botones parpadearia al abrir una
      pantalla, que es justo lo contrario de lo que se busca.

   Uso:  node pruebas/destellos.mjs */
import { abre, BASE, informe, entraSinCuenta, espera } from './comun.mjs';

const r = informe('Destellos');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });
const limpia = () => pg.evaluate(() => document.querySelectorAll('.dest').forEach(e => e.classList.remove('dest')));

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);
  await espera(1600);

  /* fila que se rehace entera: el dia de la semana */
  await limpia();
  const dia = await pg.evaluate(async () => {
    const fila = document.getElementById('dayChips');
    const b = [...fila.children].find(x => x.getAttribute('aria-pressed') === 'false');
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    b.click();
    await new Promise(res => setTimeout(res, 120));
    const n = [...fila.children].find(x => x.getAttribute('aria-pressed') === 'true');
    return { txt: n.textContent.trim(), dest: n.classList.contains('dest') };
  });
  r.revisa('elegir un dia avisa en el dia elegido', dia.dest, dia.txt);

  /* una sola fila: no se contagia a los vecinos */
  const vecinos = await pg.evaluate(() =>
    [...document.getElementById('dayChips').children].filter(x => x.classList.contains('dest')).length);
  r.revisa('solo destella el elegido, no la fila entera', vecinos === 1, vecinos + ' de 7');

  /* un repintado no es una eleccion */
  await espera(800); await limpia();
  const repinta = await pg.evaluate(async () => {
    const bs = [...document.querySelectorAll('#dayChips button')];
    bs.forEach(x => x.setAttribute('aria-pressed', 'false'));
    await new Promise(res => setTimeout(res, 900));   /* pasa la ventana del gesto */
    bs.forEach(x => x.setAttribute('aria-pressed', 'true'));
    await new Promise(res => setTimeout(res, 90));
    return bs.filter(x => x.classList.contains('dest')).length;
  });
  r.revisa('un repintado sin gesto no hace parpadear nada', repinta === 0, repinta + ' destellos');

  /* escribir un numero tambien avisa */
  await espera(700); await limpia();
  const num = await pg.evaluate(async () => {
    const i = [...document.querySelectorAll('input[type="number"],input[inputmode="decimal"]')]
      .find(x => x.offsetParent);
    if (!i) return 'no hay';
    i.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    i.value = '71';
    i.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(res => setTimeout(res, 90));
    return i.classList.contains('dest');
  });
  r.revisa('escribir un numero tambien avisa', num === true || num === 'no hay', String(num));

  /* el acento lo pone el tema, no el destello */
  const col = await pg.evaluate(() => {
    const e = document.createElement('button');
    e.className = 'dest'; document.body.appendChild(e);
    const a = getComputedStyle(e).animationName; e.remove(); return a;
  });
  r.revisa('la animacion esta declarada en el css', col === 'destPulso', col);

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} catch (e) {
  r.revisa('la prueba termino', false, String(e && e.message));
} finally {
  await nav.close();
}
process.exit(r.cierra() ? 0 : 1);
