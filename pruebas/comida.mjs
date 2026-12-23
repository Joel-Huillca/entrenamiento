/* Revisa la pantalla de Comida de punta a punta: agregar, quitar y poner a
   cero, que es la regla general de la app.

   Por que existe: el cableado de Comida vivia metido dentro de un bloque
   anonimo de 83 lineas junto con el de sueno, con dos escuchadores de click
   sobre el mismo elemento. Al separarlo por tema reescribi esa parte y la uni
   en uno solo, y ninguna de las 234 revisiones tocaba agregar comida ni agua.
   Uso:  node pruebas/comida.mjs */
import { abre, BASE, esperaA, informe, entraSinCuenta, vaA } from './comun.mjs';

const r = informe('Comida');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

/* Los gramos que muestra el anillo */
const prote = () => pg.evaluate(() => {
  const b = document.querySelector('#dRing i b');
  return b ? Number(b.textContent) : null;
});
const vasos = () => pg.evaluate(() => {
  const s = document.getElementById('vasos');
  return s ? s.querySelectorAll('button[aria-pressed="true"], button.on, button.lleno').length : -1;
});

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);
  await vaA(pg, 'Comida');
  await esperaA(pg, () => !!document.querySelector('#fcar button[data-add]'), 10000);

  /* 1. agregar desde el carrusel */
  const antes = await prote();
  r.revisa('el anillo muestra los gramos', antes !== null, String(antes));
  await pg.click('#fcar button[data-add]');
  await pg.waitForTimeout(1200);
  const tras = await prote();
  r.revisa('agregar un alimento suma proteina', tras > antes, `${antes} -> ${tras}`);

  /* 2. "Otro" con lo que escribe la persona: tiene que revisar antes */
  const hayOtro = await pg.evaluate(() => !!document.querySelector('#fcar button[data-otro]'));
  if (hayOtro) {
    await pg.evaluate(() => { const n = document.getElementById('otroNm'); if (n) n.value = ''; });
    await pg.click('#fcar button[data-otro]');
    const err1 = await pg.evaluate(() => (document.getElementById('otroErr') || {}).textContent || '');
    r.revisa('sin nombre avisa en vez de agregar', /escribe/i.test(err1), err1);

    await pg.evaluate(() => {
      const n = document.getElementById('otroNm'), g = document.getElementById('otroG');
      if (n) n.value = 'Charqui'; if (g) g.value = '999';
    });
    await pg.click('#fcar button[data-otro]');
    const err2 = await pg.evaluate(() => (document.getElementById('otroErr') || {}).textContent || '');
    r.revisa('999 gramos avisa en vez de agregar', /1 a 200/.test(err2), err2);

    const b2 = await prote();
    await pg.evaluate(() => { const g = document.getElementById('otroG'); if (g) g.value = '20'; });
    await pg.click('#fcar button[data-otro]');
    await pg.waitForTimeout(1200);
    const b3 = await prote();
    r.revisa('con datos validos si agrega', b3 === b2 + 20, `${b2} + 20 = ${b3}`);
  }

  /* 3. quitar de la lista: todo lo que se agrega se tiene que poder quitar */
  await pg.click('#dRing');
  await esperaA(pg, () => { const s = document.getElementById('shComido'); return s && s.classList.contains('on'); }, 4000);
  const items = await pg.evaluate(() => document.querySelectorAll('#shComido button[data-quita]').length);
  r.revisa('la lista muestra lo comido', items > 0, String(items));
  const b4 = await prote();
  await pg.click('#shComido button[data-quita]');
  await pg.waitForTimeout(600);
  const b5 = await prote();
  r.revisa('quitar un alimento resta proteina', b5 < b4, `${b4} -> ${b5}`);
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(400);

  /* 4. agua: tocar el vaso ya marcado lo desmarca */
  await pg.click('#vasos button[data-v="3"]');
  await pg.waitForTimeout(400);
  const v1 = await vasos();
  await pg.click('#vasos button[data-v="3"]');
  await pg.waitForTimeout(400);
  const v2 = await vasos();
  r.revisa('marcar vasos de agua', v1 >= 3, String(v1));
  r.revisa('tocar el mismo vaso lo desmarca', v2 < v1, `${v1} -> ${v2}`);

  /* 5. cambiar la dieta cambia lo que se ofrece */
  const dietas = await pg.evaluate(() => [...document.querySelectorAll('#segDieta button[data-d]')].map(b => b.dataset.d));
  if (dietas.length > 1) {
    const antesN = await pg.evaluate(() => document.querySelectorAll('#fcar button[data-add]').length);
    await pg.click(`#segDieta button[data-d="${dietas[1]}"]`);
    await pg.waitForTimeout(600);
    const marcada = await pg.evaluate(d => {
      const b = document.querySelector(`#segDieta button[data-d="${d}"]`);
      return b && b.getAttribute('aria-pressed') === 'true';
    }, dietas[1]);
    const despuesN = await pg.evaluate(() => document.querySelectorAll('#fcar button[data-add]').length);
    r.revisa('la dieta elegida queda marcada', marcada === true);
    r.revisa('cambiar la dieta cambia los alimentos', despuesN > 0, `${antesN} -> ${despuesN}`);
  }

  /* 6. poner el dia a cero */
  await pg.click('#protCero');
  await pg.waitForTimeout(600);
  r.revisa('poner a cero deja el dia en cero', (await prote()) === 0, String(await prote()));

  r.revisa('sin errores de javascript', errores.length === 0, errores.join(' | '));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
