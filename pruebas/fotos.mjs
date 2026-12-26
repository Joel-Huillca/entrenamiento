/* Prueba de la foto que llega desde Google.
   El problema: Google entrega la foto como enlace a su CDN, y ese enlace no
   siempre carga (devuelve 403 si la peticion lleva referente, y hay
   navegadores que bloquean ese dominio). Resultado: en el podio salia la
   inicial aunque en la base hubiera un enlace guardado. Las fotos subidas a
   mano, que van incrustadas, se veian siempre.
   Aqui se entra como si se volviera de Google con una foto, y se comprueba
   que quede guardada incrustada y no como enlace.
   La foto de la prueba se sirve desde el mismo sitio, asi que esto prueba la
   maquinaria de conversion, no el CDN de Google, que desde aqui no se puede
   alcanzar.
   Uso:  node pruebas/fotos.mjs */
import { BASE, levantaServidor, abre, informe, espera, esperaA } from './comun.mjs';

function b64url(o) {
  return Buffer.from(JSON.stringify(o)).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const srv = levantaServidor();
await espera(1600);
const { nav, pg, errores } = await abre();
const r = informe('Fotos');
try {
  const carga = { alg: 'none', typ: 'JWT' };
  const cuerpo = {
    email: 'benja@ejemplo.cl', sub: '00000000-0000-4000-8000-000000000009',
    user_metadata: { full_name: 'Benjamin', picture: BASE + 'icon-180.png' }
  };
  const token = b64url(carga) + '.' + b64url(cuerpo) + '.firma';
  await pg.goto(BASE + '#access_token=' + token + '&expires_in=3600&refresh_token=');
  await espera(3500);

  const llave = () => Object.keys(localStorage).find(x => x.endsWith('g.fotoG'));
  const hay = await esperaA(pg, () => {
    const k = Object.keys(localStorage).find(x => x.endsWith('g.fotoG'));
    return !!(k && String(localStorage.getItem(k)).indexOf('data:') === 0);
  }, 12000);
  r.revisa('la foto queda guardada incrustada, no como enlace', hay);

  const d = await pg.evaluate(() => {
    const k = Object.keys(localStorage).find(x => x.endsWith('g.fotoG'));
    const v = k ? localStorage.getItem(k) : '';
    return { empieza: String(v).slice(0, 22), largo: String(v).length };
  });
  r.revisa('es una imagen jpeg', /^data:image\/jpeg/.test(d.empieza), `(${d.empieza})`);
  r.revisa('pesa poco para que viaje a la base', d.largo > 500 && d.largo < 24000, `(${d.largo} letras)`);

  /* si la foto no se puede bajar, no se pierde el enlace */
  const ctx2 = await pg.context().browser().newContext({ viewport: { width: 360, height: 740 } });
  const pg2 = await ctx2.newPage();
  const malo = { ...cuerpo, user_metadata: { full_name: 'Benjamin', picture: BASE + 'no-existe-esta-foto.png' } };
  const token2 = b64url(carga) + '.' + b64url(malo) + '.firma';
  await pg2.goto(BASE + '#access_token=' + token2 + '&expires_in=3600&refresh_token=');
  await espera(4000);
  const d2 = await pg2.evaluate(() => {
    const k = Object.keys(localStorage).find(x => x.endsWith('g.fotoG'));
    return k ? String(localStorage.getItem(k)) : '';
  });
  r.revisa('si la foto no carga, se queda el enlace', /no-existe-esta-foto/.test(d2), `(${d2.slice(0, 40)})`);

  /* Al entrar en un telefono nuevo, el nombre y la foto llegan de la nube
     despues de que la cabecera ya se pinto. Sin un aviso que la repinte
     quedaban las iniciales hasta la siguiente carga, y parecia que la foto
     tardaba o que habia que borrar la cache. */
  const px = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
  /* se deja la cabecera como esta recien cargada, sin foto: asi se mide la
     regla (el aviso la repinta) y no el estado en que quedo la prueba */
  const antes = await pg.evaluate(() => {
    const m = document.querySelector('.brand .mk');
    m.style.backgroundImage = ''; m.classList.remove('ph'); m.textContent = 'JH';
    return m.style.backgroundImage;
  });
  r.revisa('se parte sin foto en la cabecera', !antes, antes);
  await pg.evaluate(async (d) => {
    const k = Object.keys(localStorage).find(x => x.endsWith('g.foto')) ||
      Object.keys(localStorage).find(x => x.endsWith('g.user')).replace(/g\.user$/, 'g.foto');
    localStorage.setItem(k, d);
    const ev = await import('./js/nucleo/eventos.js');
    ev.avisa('perfil');
  }, px);
  await espera(600);
  const desp = await pg.evaluate(() => document.querySelector('.brand .mk').style.backgroundImage);
  r.revisa('cuando baja el perfil la foto aparece sola', /data:image/.test(desp), desp.slice(0, 28));

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} finally {
  await nav.close();
  if (srv) srv.kill();
}
process.exit(r.cierra() ? 0 : 1);
