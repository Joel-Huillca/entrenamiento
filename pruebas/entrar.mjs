/* Prueba del ingreso con cuenta.
   El caso que fallaba: borrar el navegador, entrar con la cuenta de siempre, y
   que la app vuelva a preguntar el sexo, el ano de nacimiento y el peso, cosas
   que ya estaban respondidas en la cuenta. Ademas el tema volvia a blanco.
   El motivo estaba escondido: el token dice que hay cuenta pero no dice QUIEN
   es, y el id del usuario lo da el servidor aparte. Mientras faltaba, subir y
   bajar devolvian falso en silencio y no se sincronizaba nada.
   Aqui el servidor esta simulado, asi que la prueba no toca la base de verdad.
   Uso:  node pruebas/entrar.mjs */
import { chromium } from 'playwright';
import { BASE, levantaServidor, informe, espera } from './comun.mjs';

const UID = '00000000-0000-4000-8000-000000000001';
const PERFIL = {
  id: UID, nombre: 'Joel', sexo: 'h', anio: 1998, estatura: 170, peso: 75,
  objetivo: 'masa', nivel: 2, lugar: 'equipo', dieta: 'normal',
  tema: 'titanio', publico: true, codigo: 'ABC123', favoritos: [], equipo: null,
  ajustes: { 'g.theme': 'titanio', 'g.char': 'shannon', 'g.calvista': 'cuidado' }
};

const srv = levantaServidor();
await espera(1600);
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const r = informe('Entrar');
try {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 } });
  const pedidos = [];
  await ctx.route('**mnhygtipqbvkjzmgwksz.supabase.co/**', async (ruta) => {
    const u = ruta.request().url();
    pedidos.push(u.split('supabase.co')[1]);
    let cuerpo = '[]';
    if (u.includes('/auth/v1/user')) cuerpo = JSON.stringify({ id: UID, email: 'joel@ejemplo.cl' });
    else if (u.includes('/rest/v1/perfiles')) cuerpo = JSON.stringify([PERFIL]);
    await ruta.fulfill({ status: 200, contentType: 'application/json', body: cuerpo });
  });
  const pg = await ctx.newPage();
  const errores = [];
  pg.on('pageerror', e => errores.push(String(e)));

  /* navegador recien limpiado: hay sesion guardada, pero todavia no se sabe
     quien es el usuario, que es como queda al volver de Google */
  await pg.addInitScript(() => {
    localStorage.setItem('nube.sesion', JSON.stringify({
      access_token: 'falso', refresh_token: '', expira: Date.now() + 3600000, user: null
    }));
  });
  await pg.goto(BASE);
  await espera(6000);

  const e = await pg.evaluate(() => {
    const g = document.querySelector('.gate');
    const pasos = [...document.querySelectorAll('[id^=gs]')]
      .filter(x => x.getBoundingClientRect().width > 0).map(x => x.id);
    const kk = Object.keys(localStorage).find(x => x.endsWith('g.onb'));
    let onb = {}; try { onb = JSON.parse(localStorage.getItem(kk) || '{}'); } catch (_) {}
    const back = document.getElementById('gBack');
    return {
      portal: g ? getComputedStyle(g).display : 'no hay',
      pasos, onb,
      tema: localStorage.getItem('gp.g.theme'),
      atrasVisible: !!(back && back.classList.contains('on'))
    };
  });

  r.revisa('pregunta al servidor quien es el usuario', pedidos.some(u => u.includes('/auth/v1/user')));
  r.revisa('baja el perfil de la cuenta', pedidos.some(u => u.includes('/rest/v1/perfiles')));
  r.revisa('baja tambien los datos', pedidos.some(u => u.includes('/rest/v1/series')));
  r.revisa('NO vuelve a preguntar los primeros pasos', e.pasos.length === 0, `(se ve ${e.pasos.join(', ') || 'nada'})`);
  r.revisa('el portal se cierra solo', e.portal === 'none', `(${e.portal})`);
  r.revisa('vuelve el sexo guardado en la cuenta', e.onb.sexo === 'h', `(${e.onb.sexo})`);
  r.revisa('vuelve el ano de nacimiento', Number(e.onb.anio) === 1998, `(${e.onb.anio})`);
  r.revisa('vuelve el peso', Number(e.onb.peso) === 75, `(${e.onb.peso})`);
  r.revisa('vuelve el tema elegido', e.tema === 'titanio', `(${e.tema})`);
  r.revisa('no ofrece volver atras estando dentro', e.atrasVisible === false);

  /* sin cuenta ninguna: ahi SI hay que preguntar */
  const ctx2 = await nav.newContext({ viewport: { width: 360, height: 740 } });
  await ctx2.route('**mnhygtipqbvkjzmgwksz.supabase.co/**', r2 => r2.abort());
  const pg2 = await ctx2.newPage();
  await pg2.goto(BASE);
  await espera(3000);
  await pg2.evaluate(() => { const b = document.getElementById('gSinCuenta'); if (b) b.click(); });
  await espera(1200);
  const e2 = await pg2.evaluate(() => [...document.querySelectorAll('[id^=gs]')]
    .filter(x => x.getBoundingClientRect().width > 0).map(x => x.id));
  r.revisa('sin cuenta si pregunta', e2.includes('gs2'), `(${e2.join(', ')})`);
  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} finally {
  await nav.close();
  if (srv) srv.kill();
}
process.exit(r.cierra() ? 0 : 1);
