/* Piezas que comparten las pruebas: levantar el servidor, abrir el navegador
   y pasar los primeros pasos. Cada prueba se encarga de lo suyo y nada mas. */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as espera } from 'node:timers/promises';

const CLIC = sel => {
  const b = [...document.querySelectorAll(sel)]
    .find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  if (b) { b.click(); return true; }
  return false;
};

export const PUERTO = Number(process.env.PUERTO || 8744);
export const BASE = process.env.BASE || `http://localhost:${PUERTO}/`;

/* El modelo 3D necesita un pintor de software, porque aqui no hay tarjeta
   de video. Sin esto el lienzo queda en negro y las pruebas mienten. */
const ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'];

export function levantaServidor(raiz = '.') {
  if (process.env.BASE) return null;            /* ya hay uno andando */
  const p = spawn('python3', ['-m', 'http.server', String(PUERTO)],
                  { cwd: raiz, stdio: 'ignore' });
  return p;
}

export async function abre({ ancho = 360, alto = 740 } = {}) {
  const nav = await chromium.launch({ args: ARGS });
  const ctx = await nav.newContext({ viewport: { width: ancho, height: alto } });
  /* Las pruebas no tocan el servidor de verdad: cortamos la nube en seco para
     que lo que falle sea la app y no la conexion de quien esta probando. */
  await ctx.route('**mnhygtipqbvkjzmgwksz.supabase.co/**', r => r.abort());
  /* Sonda: cuenta los contextos WebGL que se abren y si three.js llego. Se
     instala antes de que corra nada de la pagina. */
  await ctx.addInitScript(() => {
    window.__gl = 0;
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...r) {
      if (String(t).indexOf('webgl') === 0) window.__gl++;
      return orig.call(this, t, ...r);
    };
  });
  const pg = await ctx.newPage();
  const errores = [], fallidas = [];
  pg.on('pageerror', e => errores.push(String(e)));
  pg.on('requestfailed', r => {
    const u = r.url();
    if (!u.includes('supabase.co')) fallidas.push(u.split('/').pop());
  });
  return { nav, pg, errores, fallidas };
}

/* Espera a que algo se cumpla en vez de dormir una cantidad fija. Dormir un
   rato fijo hace que la prueba falle en una maquina lenta y pase en una
   rapida, que es la peor clase de prueba: la que miente a ratos. */
export async function esperaA(pg, fn, ms = 8000, paso = 250, arg = undefined) {
  const fin = Date.now() + ms;
  for (;;) {
    try { if (await pg.evaluate(fn, arg)) return true; } catch (e) { /* la pagina puede estar recargando */ }
    if (Date.now() > fin) return false;
    await espera(paso);
  }
}

/* Espera a que un paso del portal se vea. Los pasos tardan lo que tardan
   segun la maquina, asi que esperar al paso es lo unico que no miente. */
async function esperaPaso(pg, id) {
  const ok = await esperaA(pg, (i) => {
    const e = document.getElementById(i);
    return !!e && e.getBoundingClientRect().width > 0;
  }, 9000, 150, id);
  if (!ok) throw new Error('el portal no llego al paso ' + id);
}

/* Entra sin cuenta y responde los primeros pasos. Deja la app lista para usar.
   Con irA en falso no recarga: sirve cuando ya se reviso algo del portal. */
export async function entraSinCuenta(pg, irA = true) {
  if (irA) { await pg.goto(BASE); await espera(2800); }
  await esperaPaso(pg, 'gs1');
  await pg.evaluate(CLIC, '#gSinCuenta');
  await esperaPaso(pg, 'gs2');
  await pg.evaluate(CLIC, "#gGen button[data-v='h']");
  await esperaPaso(pg, 'gs3');
  await pg.evaluate(CLIC, '#gYearOk');
  await esperaPaso(pg, 'gs4');
  await pg.evaluate(CLIC, "#gObj button[data-v='masa']");
  await esperaPaso(pg, 'gs5');
  await pg.evaluate(() => {
    const i = document.getElementById('gPeso');
    i.value = '75';
    i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await pg.evaluate(CLIC, '#gListo');
  await esperaA(pg, () => getComputedStyle(document.querySelector('.gate')).display === 'none', 9000);
}

export async function vaA(pg, nombre, ms = 2000) {
  await pg.evaluate(t => {
    const b = [...document.querySelectorAll('.nav button')].find(x => x.textContent.includes(t));
    if (b) b.click();
  }, nombre);
  await espera(ms);
}

/* Un informe corto: cada linea dice que se miraba y como salio. */
export function informe(nombre) {
  const filas = [];
  return {
    revisa(que, bien, detalle = '') {
      filas.push({ que, bien: !!bien, detalle });
      console.log(`  ${bien ? 'bien' : 'MAL '}  ${que}${detalle ? '  ' + detalle : ''}`);
      return !!bien;
    },
    cierra() {
      const malas = filas.filter(f => !f.bien);
      console.log(`\n${nombre}: ${filas.length - malas.length} de ${filas.length} bien`);
      if (malas.length) {
        console.log('Fallaron:'); malas.forEach(m => console.log('  - ' + m.que + ' ' + m.detalle));
      }
      return malas.length === 0;
    }
  };
}
export { espera };
