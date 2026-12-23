/* Prueba de los dias de descanso.
   La persona elige cuantos descansa, no la app. Se revisa que cada eleccion
   arme una semana coherente, que el cambio entre al tiro si todavia no hay
   nada anotado y el lunes si ya anotaste, y que la racha no se toque nunca.
   Uso:  node pruebas/descansos.mjs */
import { BASE, levantaServidor, abre, entraSinCuenta, informe, espera } from './comun.mjs';

const srv = levantaServidor();
await espera(1600);
const { nav, pg, errores } = await abre();
const r = informe('Descansos');
try {
  await entraSinCuenta(pg);

  /* las cinco semanas tienen que cuadrar: 7 dias, y los descansos justos */
  const info = await pg.evaluate(() => window.__semana());
  const tabla = Object.keys(info.semanas).map(n => ({
    n: Number(n), largo: info.semanas[n].dias,
    des: info.semanas[n].descansos, pesas: info.semanas[n].pesas }));
  for (const f of tabla) {
    r.revisa(`con ${f.n}: la semana tiene 7 dias`, f.largo === 7, `(${f.largo})`);
    r.revisa(`con ${f.n}: descansa ${f.n} dias`, f.des === f.n, `(descansa ${f.des})`);
  }
  const dosMin = tabla.every(f => f.pesas >= 2);
  r.revisa('ninguna opcion baja de 2 dias de pesas', dosMin,
    '(' + tabla.map(f => f.n + '->' + f.pesas).join(', ') + ')');
  const bajando = tabla.every((f, i) => i === 0 || f.pesas <= tabla[i - 1].pesas);
  r.revisa('a mas descanso, menos dias de pesas', bajando);

  /* sin nada anotado: entra al tiro */
  await pg.evaluate(() => {
    const kk = Object.keys(localStorage).find(x => /^p\..*\.g\./.test(x));
    const pre = kk.slice(0, kk.indexOf('.g.') + 1);
    localStorage.setItem(pre + 'g.hist', '[]');
  });
  await pg.evaluate(() => { const b = document.querySelector('.cog, #cog'); if (b) b.click(); });
  await espera(900);
  await pg.evaluate(() => { const b = document.querySelector("#ndescOpts button[data-n='4']"); if (b) b.click(); });
  await espera(700);
  const ya = await pg.evaluate(() => {
    const kk = Object.keys(localStorage).find(x => x.endsWith('g.descansos'));
    return { guardado: kk ? localStorage.getItem(kk) : null,
             desc: window.__semana().desc,
             nota: (document.getElementById('ndescNota') || {}).textContent || '' };
  });
  r.revisa('sin nada anotado el cambio entra al tiro', ya.guardado === '4' && ya.desc === 4,
    `(guardado ${ya.guardado}, activo ${ya.desc})`);
  r.revisa('la nota dice cuantos dias de pesas quedan', /d[ií]as de pesas/.test(ya.nota));
  r.revisa('la nota trae la recomendacion', /48 horas/.test(ya.nota) && /dos d[ií]as de descanso/.test(ya.nota));

  /* con algo anotado esta semana: queda para el lunes y la racha no se toca */
  const rachaAntes = await pg.evaluate(() => {
    const kk = Object.keys(localStorage).find(x => /^p\..*\.g\./.test(x));
    const pre = kk.slice(0, kk.indexOf('.g.') + 1);
    const hoy = new Date().toISOString().slice(0, 10);
    localStorage.setItem(pre + 'g.hist', JSON.stringify([hoy]));
    return localStorage.getItem(pre + 'g.hist');
  });
  await pg.evaluate(() => { const b = document.querySelector("#ndescOpts button[data-n='2']"); if (b) b.click(); });
  await espera(700);
  const luego = await pg.evaluate(() => {
    const kA = Object.keys(localStorage).find(x => x.endsWith('g.descansos'));
    const kP = Object.keys(localStorage).find(x => x.endsWith('g.descProx'));
    const kD = Object.keys(localStorage).find(x => x.endsWith('g.descDesde'));
    const kH = Object.keys(localStorage).find(x => x.endsWith('g.hist'));
    return { activo: kA ? localStorage.getItem(kA) : null,
             pendiente: kP ? localStorage.getItem(kP) : null,
             desde: kD ? localStorage.getItem(kD) : null,
             hist: kH ? localStorage.getItem(kH) : null,
             nota: (document.getElementById('ndescNota') || {}).innerHTML || '' };
  });
  r.revisa('con algo anotado NO cambia al tiro', luego.activo === '4', `(sigue en ${luego.activo})`);
  r.revisa('queda tomado para despues', luego.pendiente === '2', `(${luego.pendiente})`);
  const lunes = luego.desde && new Date(luego.desde + 'T00:00:00').getDay() === 1;
  r.revisa('la fecha de entrada es un lunes', lunes, `(${luego.desde})`);
  r.revisa('la nota avisa que entra el lunes', /Entra el lunes/.test(luego.nota));
  r.revisa('la nota dice que la racha no se toca', /racha no se toca/.test(luego.nota));
  r.revisa('la racha no se toco', luego.hist === rachaAntes);
  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} finally {
  await nav.close();
  if (srv) srv.kill();
}
process.exit(r.cierra() ? 0 : 1);
