/* cache.mjs — que un cambio publicado llegue al ABRIR, no una apertura
   despues.

   El service worker guarda css y js para que la app abra sin senal. Lo que
   se vigila aqui es la otra cara: que esa cache no deje a la persona viendo
   una version vieja. Pasaba de verdad. Con la estrategia anterior (pintar de
   la cache y actualizar por detras) la primera recarga tras publicar seguia
   mostrando lo viejo, y recien la segunda traia el cambio. Desde fuera eso
   se ve como "me dijiste que lo arreglaste y no esta arreglado".

   Se toca js/version.js porque es un archivo diminuto y sin logica: si la
   prueba se cae a la mitad, no hay nada que romper. */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';
import { BASE, espera, informe } from './comun.mjs';

const RUTA = new URL('../js/version.js', import.meta.url).pathname;
const original = readFileSync(RUTA, 'utf8');
const r = informe('Cache');
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

try {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage();
  await pg.goto(BASE); await espera(3500);
  /* en la PRIMERA visita el worker todavia no manda: recien en la siguiente
     navegacion controla la pagina y empieza a guardar */
  await pg.reload(); await espera(3500);
  const controlado = await pg.evaluate(() => !!navigator.serviceWorker.controller);
  r.revisa('el service worker toma el control', controlado);

  const leer = () => pg.evaluate(() => import('./js/version.js?x=' + 0).then((m) => m.VERSION).catch(() => 'error'));
  const antes = await pg.evaluate(() => (document.getElementById('verN') || {}).textContent || '');

  writeFileSync(RUTA, original.replace(/VERSION = '[^']*'/, "VERSION = 'PRUEBA-NUEVA'"));
  await espera(400);
  /* El worker responde de la cache si la red tarda mas de 2,5 s, que es lo
     correcto para quien va sin señal pero hace mentir a esta prueba cuando la
     maquina va cargada. Se cronometra la recarga: si tardo tanto que el
     worker pudo haber agotado su espera, se dice en vez de dar por fallado
     algo que no fallo. */
  const tInicio = Date.now();
  await pg.reload();
  const carga = Date.now() - tInicio;
  await espera(3500);
  if (carga > 2000) {
    r.revisa('la maquina da abasto para esta medicion', false,
      `la recarga tardo ${carga} ms: esta revision no es concluyente`);
  }
  const trasUna = await pg.evaluate(() => {
    const b = document.getElementById('cogB'); if (b) b.click();
    return new Promise((ok) => setTimeout(() => ok((document.getElementById('verN') || {}).textContent || ''), 700));
  });
  r.revisa('un cambio publicado llega al abrir, no a la segunda',
    /PRUEBA-NUEVA/.test(trasUna), `antes "${antes}" -> ahora "${trasUna}"`);

  writeFileSync(RUTA, original);
  await espera(300);
  await pg.reload(); await espera(3000);
  const vuelta = await pg.evaluate(() => {
    const b = document.getElementById('cogB'); if (b) b.click();
    return new Promise((ok) => setTimeout(() => ok((document.getElementById('verN') || {}).textContent || ''), 700));
  });
  r.revisa('y al volver atras tambien', !/PRUEBA-NUEVA/.test(vuelta), vuelta);

  /* sin red la app tiene que seguir abriendo: para eso existe la cache */
  await ctx.setOffline(true);
  await pg.reload(); await espera(3000);
  const sinRed = await pg.evaluate(() => !!document.querySelector('.nav') && !!document.querySelector('.top'));
  r.revisa('sin red la app igual abre', sinRed);
  await ctx.setOffline(false);
} finally {
  writeFileSync(RUTA, original);
  await nav.close();
}
process.exit(r.cierra() ? 0 : 1);
