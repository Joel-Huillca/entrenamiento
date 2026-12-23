/* Revisa que los siete temas se vean bien, midiendo el contraste de verdad
   en el navegador en vez de confiar en la vista.

   Por que existe: el color del texto encima del acento estaba clavado en 38
   lugares del CSS. El fondo del boton seguia al tema y el texto no, asi que
   en Cielo y en Rosa todos los botones principales quedaban en 3,9 y 3,86,
   bajo el minimo de 4,5 que pide la pauta de accesibilidad. Y applyTheme
   solo escribia lo que el tema define, nunca borraba, asi que un color del
   tema anterior se quedaba pegado al cambiar.
   Uso:  node pruebas/temas.mjs */
import { abre, BASE, esperaA, espera, informe } from './comun.mjs';

const TEMAS = ['noche', 'dia', 'titanio', 'aurora', 'lino', 'cielo', 'rosa'];
const MINIMO = 4.5;

/* Luminancia relativa segun la formula de la pauta WCAG 2.1 */
function lum(hex) {
  const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const r = informe('Temas');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  const listo = await esperaA(pg, () => typeof window.applyTheme === 'function', 20000);
  r.revisa('la app expone applyTheme', listo);

  const leidos = {};
  for (const t of TEMAS) {
    await pg.evaluate(k => window.applyTheme(k), t);
    const v = await pg.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      /* El valor puede volver como #RRGGBB o como rgb(); se normaliza. */
      const hex = n => {
        const c = s.getPropertyValue(n).trim();
        const m = c.match(/^#([0-9a-fA-F]{6})$/);
        if (m) return m[1].toLowerCase();
        const g = c.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
        return g ? [g[1], g[2], g[3]].map(x => (+x).toString(16).padStart(2, '0')).join('') : null;
      };
      return { acc: hex('--acc'), onacc: hex('--onacc'), ok: hex('--ok') };
    });
    leidos[t] = v;
    const ok = v.acc && v.onacc && contraste(v.acc, v.onacc) >= MINIMO;
    const n = (v.acc && v.onacc) ? contraste(v.acc, v.onacc).toFixed(2) : '?';
    r.revisa(`${t}: el texto sobre el acento se lee`, ok, `#${v.acc} / #${v.onacc} = ${n}`);
  }

  /* Lo que un tema no define tiene que volver al valor por defecto, no
     quedarse con el del tema anterior. Hierba (lino) pinta el verde palido;
     Noche no define ninguno, asi que al volver tiene que recuperar el suyo. */
  await pg.evaluate(() => window.applyTheme('lino'));
  const verdeHierba = (await pg.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--ok').trim()));
  await pg.evaluate(() => window.applyTheme('noche'));
  const verdeNoche = (await pg.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--ok').trim()));
  r.revisa('al cambiar de tema no queda color pegado del anterior',
    verdeHierba !== verdeNoche, `Hierba ${verdeHierba} -> Noche ${verdeNoche}`);

  /* --glass se apuntaba a si misma en el :root viejo, que en CSS es invalido
     y dejaba las barras translucidas sin fondo hasta que corria el tema. */
  const vidrio = await pg.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--glass').trim());
  r.revisa('las barras translucidas tienen fondo', !!vidrio && vidrio !== 'var(--glass)', vidrio);

  /* Elegir un tema se guarda solo, sin boton. Si al tocarlo no se mueve nada
     en pantalla, se siente como que la app no te escucho, asi que el boton de
     abajo tiene que decir "Guardado". La llamada al destello estaba fuera del
     click, en el bucle que crea los botones, y encima antes de que la funcion
     existiera: no destellaba nunca. */
  await pg.evaluate(() => { const b = document.getElementById('cogB'); if (b) b.click(); });
  await espera(700);
  const botonAntes = await pg.evaluate(() => (document.getElementById('cogX') || {}).textContent || '');
  await pg.evaluate(() => { const bs = document.querySelectorAll('#thOpts button'); if (bs[2]) bs[2].click(); });
  await espera(400);
  const botonDespues = await pg.evaluate(() => (document.getElementById('cogX') || {}).textContent || '');
  r.revisa('elegir un tema avisa que quedo guardado',
    /Guardado/.test(botonDespues) && botonAntes !== botonDespues,
    `${botonAntes} -> ${botonDespues}`);

  r.revisa('sin errores de javascript', errores.length === 0, errores.join(' | '));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
