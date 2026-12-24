/* Revisa que cerrar sesion deje el telefono limpio.

   Por que existe: al salir solo se borraban cuatro claves (g.user, g.foto,
   g.cuenta, g.via) y el cajon de esa cuenta seguia siendo el activo. Resultado
   filmado: entrabas "sin cuenta" y veias la foto, la edad, el sexo y la racha
   del que acababa de salir. Es una fuga de datos de una persona a otra en el
   mismo aparato, asi que esto se vigila solo de aqui en adelante.

   Lo que se mira:
   - que despues de salir el cajon activo ya no sea el de la cuenta;
   - que no quede NINGUNA clave de esa cuenta en el telefono;
   - que el tema y el nombre de la app, que son del aparato, sigan ahi;
   - que la pantalla no muestre ni la foto ni los datos del anterior;
   - y que la variante "salir sin borrar" (cuando no se pudo subir a la nube)
     efectivamente no borre, porque ahi borrar seria perder.
   Uso:  node pruebas/sesion.mjs */
import { abre, BASE, esperaA, informe, entraSinCuenta, espera } from './comun.mjs';

const r = informe('Sesion');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

/* un png de 1x1 que sirve de foto de perfil sin pedirle nada a la red */
const FOTO = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';

/* Deja el aparato como si Benjamin hubiera entrado con su cuenta: es lo mismo
   que hace ataCuenta() al entrar, hecho a mano para no depender de la nube. */
async function entraBenja() {
  await pg.evaluate((foto) => {
    const lista = JSON.parse(localStorage.getItem('gp.lista') || '["Joel"]');
    const cajon = lista[0];
    localStorage.setItem('gp.duenio', 'benja@ejemplo.com');
    localStorage.setItem('gp.cuentas', JSON.stringify({ 'benja@ejemplo.com': cajon }));
    localStorage.setItem('gp.actual', cajon);
    localStorage.setItem('p.' + cajon + '.g.user', 'Benjam\u00edn Gonz\u00e1lez');
    localStorage.setItem('p.' + cajon + '.g.cuenta', 'benja@ejemplo.com');
    localStorage.setItem('p.' + cajon + '.g.via', 'google');
    localStorage.setItem('p.' + cajon + '.g.fotoG', foto);
    return cajon;
  }, FOTO);
}

const claves = (pre) => pg.evaluate((p) => {
  const h = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.indexOf(p) === 0) h.push(k);
  }
  return h;
}, pre);

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);
  const cajon = await pg.evaluate(() => localStorage.getItem('gp.actual') || 'Joel');

  /* el tema y el nombre son del aparato: se marcan para ver si sobreviven */
  await pg.evaluate(() => {
    localStorage.setItem('gp.g.theme', 'titanio');
    localStorage.setItem('gp.g.name', 'Mi gimnasio');
  });

  await entraBenja();
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await espera(2600);

  /* ---- 1. la foto del que entro se ve (si no, la prueba no prueba nada) ---- */
  const conFoto = () => pg.evaluate(() => {
    const m = document.querySelector('.brand .mk');
    return !!m && /url\(/.test(m.style.backgroundImage || '');
  });
  await esperaA(pg, () => {
    const m = document.querySelector('.brand .mk');
    return !!m && /url\(/.test(m.style.backgroundImage || '');
  }, 6000);
  r.revisa('con la cuenta puesta se ve su foto arriba', await conFoto());

  /* ---- 2. salir ---- */
  await pg.evaluate(() => document.getElementById('cogB').click());
  await esperaA(pg, () => !!document.getElementById('salirB'), 6000);
  r.revisa('estando dentro aparece el boton Salir', !!(await pg.$('#salirB')));
  const nota = await pg.evaluate(() => {
    const n = document.getElementById('salirN');
    return n && !n.hidden ? n.textContent : '';
  });
  r.revisa('avisa antes que salir borra de este telefono', /borra de este tel/i.test(nota), nota.slice(0, 40));

  await pg.evaluate(() => document.getElementById('salirB').click());
  await pg.waitForLoadState('domcontentloaded');
  await espera(2600);

  /* ---- 3. no queda nada de esa cuenta ---- */
  const activo = await pg.evaluate(() => localStorage.getItem('gp.actual'));
  r.revisa('el cajon activo deja de ser el de la cuenta', activo !== cajon, String(activo));
  r.revisa('el cajon activo es el del invitado', activo === '_invitado', String(activo));

  const quedan = await claves('p.' + cajon + '.');
  r.revisa('no queda ninguna clave de esa cuenta', quedan.length === 0, quedan.slice(0, 4).join(' '));

  const sueltas = await pg.evaluate(() => {
    const h = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf('g.') === 0) h.push(k);
    }
    return h;
  });
  r.revisa('tampoco quedan las claves sueltas de la version vieja', sueltas.length === 0, sueltas.slice(0, 4).join(' '));

  /* ---- 4. lo del aparato sigue ---- */
  const tema = await pg.evaluate(() => localStorage.getItem('gp.g.theme'));
  const nomb = await pg.evaluate(() => localStorage.getItem('gp.g.name'));
  r.revisa('el tema del aparato sobrevive', tema === 'titanio', String(tema));
  r.revisa('el nombre de la app sobrevive', nomb === 'Mi gimnasio', String(nomb));

  /* ---- 5. y la pantalla no lo muestra ---- */
  /* al salir se abre el portal: entrar sin cuenta hace los primeros pasos,
     que es lo correcto porque el cajon del invitado esta vacio */
  const portal = await esperaA(pg, () => {
    const g = document.getElementById('gs1');
    return !!g && g.getBoundingClientRect().width > 0;
  }, 8000);
  r.revisa('al salir se vuelve al portal', portal);

  await entraSinCuenta(pg, false);
  const rastro = await pg.evaluate(() => {
    const m = document.querySelector('.brand .mk');
    return {
      foto: !!m && /url\(/.test(m.style.backgroundImage || ''),
      onb: localStorage.getItem('p._invitado.g.onb') || '',
      user: localStorage.getItem('p._invitado.g.user') || ''
    };
  });
  r.revisa('la marca de arriba ya no tiene su foto', !rastro.foto);
  r.revisa('el invitado no hereda su nombre', !rastro.user, rastro.user);
  r.revisa('el invitado arranca con sus propios datos', /"sexo"/.test(rastro.onb), rastro.onb.slice(0, 40));

  await pg.evaluate(() => document.getElementById('cogB').click());
  await espera(900);
  const dice = await pg.evaluate(() => {
    const b = document.querySelector('#cuentaBox .dt b');
    return b ? b.textContent : '';
  });
  r.revisa('Ajustes dice que entraste sin cuenta', /sin cuenta/i.test(dice), dice);

  /* ---- 6. la variante sin borrar: cuando no se pudo subir, no se borra ---- */
  await entraBenja();
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await espera(2400);
  const cajon2 = await pg.evaluate(() => localStorage.getItem('gp.actual'));
  await pg.evaluate(async () => {
    const A = await import('/js/nucleo/almacen.js');
    A.salDeLaCuenta(false);
  });
  const tras = await pg.evaluate((c) => ({
    activo: localStorage.getItem('gp.actual'),
    user: localStorage.getItem('p.' + c + '.g.user') || ''
  }), cajon2);
  r.revisa('salir sin borrar igual cambia de cajon', tras.activo === '_invitado', String(tras.activo));
  r.revisa('salir sin borrar NO borra los datos', /Benjam/.test(tras.user), tras.user);

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} catch (e) {
  r.revisa('la prueba termino', false, String(e && e.message));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
