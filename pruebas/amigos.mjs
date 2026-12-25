/* Revisa que se pueda quitar a un amigo, y que avise antes.

   POR QUE EXISTE: hasta el 25-12-2026 la unica forma de quitar a alguien era
   MANTENER APRETADA su fila 480 ms, hasta que aparecia un boton "Quitar".
   Nadie descubre eso solo. En la practica no se podia quitar a nadie, que
   ademas rompe la regla de la casa: todo lo que se agrega se puede borrar.

   Ahora hay un menos a la vista y pregunta antes de quitar. Esta prueba
   comprueba las tres cosas: que el menos exista, que el primer toque solo
   pregunte, y que el segundo si llame a la base.
   Uso:  node pruebas/amigos.mjs */
import { abre, BASE, informe, entraSinCuenta, espera } from './comun.mjs';

const r = informe('Amigos');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

/* Monta dos amigos de mentira y devuelve lo que se ve. NUBE.rpc queda
   registrado para saber si se llamo a la base y con que. */
const monta = () => pg.evaluate(async () => {
  window.__rpc = [];
  const M = await import('./js/pantallas/amigos.js');
  window.NUBE.hay = () => true;
  window.NUBE.rpc = (n, a) => {
    window.__rpc.push([n, a]);
    /* mis_amigos devuelve una lista; devolver true para todo hacia reventar
       la recarga de despues y escondia si el flujo quedaba bien */
    return Promise.resolve(n === 'mis_amigos' ? [] : true);
  };
  M.AMI.lista = [
    { id: 'a1', nombre: 'Benjamín González', foto: '', estado: 'aceptado', dir: 'mia', racha: 3, dias30: 5 },
    { id: 'a2', nombre: 'Brian', foto: '', estado: 'aceptado', dir: 'suya', racha: 0, dias30: 2 }
  ];
  M.AMI.codigo = 'ABC123';
  M.AMI.cargando = false;
  M.pintaAmigos();
  window.__M = M;
  return true;
});

const mira = () => pg.evaluate(() => {
  const c = document.getElementById('amiShBox');
  return {
    menos: c.querySelectorAll('[data-arma]').length,
    confirmar: c.querySelectorAll('[data-quitar]').length,
    cancelar: c.querySelectorAll('[data-cancelar]').length,
    texto: c.textContent,
    rpc: window.__rpc.slice()
  };
});

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);
  await monta();
  await espera(250);

  /* ---- 1. el menos se ve, uno por amigo ---- */
  const a = await mira();
  r.revisa('cada amigo trae su boton de quitar a la vista', a.menos === 2, 'menos: ' + a.menos);
  r.revisa('todavia no pregunta nada', a.confirmar === 0);
  r.revisa('y no se ha llamado a la base', a.rpc.length === 0, JSON.stringify(a.rpc));

  /* ---- 2. el primer toque solo pregunta ---- */
  await pg.evaluate(() => document.querySelector('[data-arma]').click());
  await espera(250);
  const b = await mira();
  r.revisa('el primer toque pregunta, no quita', b.confirmar === 1 && b.rpc.length === 0,
    'confirmar: ' + b.confirmar + ' rpc: ' + b.rpc.length);
  r.revisa('y ofrece arrepentirse', b.cancelar === 1);
  r.revisa('dice lo que va a pasar', /dejar/i.test(b.texto), b.texto.slice(0, 80));

  /* ---- 3. decir que no deja todo como estaba ---- */
  await pg.evaluate(() => document.querySelector('[data-cancelar]').click());
  await espera(250);
  const c = await mira();
  r.revisa('decir que no no quita a nadie', c.confirmar === 0 && c.menos === 2 && c.rpc.length === 0,
    JSON.stringify({ confirmar: c.confirmar, menos: c.menos, rpc: c.rpc.length }));

  /* ---- 4. el segundo toque si quita ---- */
  await pg.evaluate(() => document.querySelector('[data-arma]').click());
  await espera(200);
  await pg.evaluate(() => document.querySelector('[data-quitar]').click());
  await espera(350);
  const d = await pg.evaluate(() => window.__rpc.slice());
  r.revisa('confirmar si llama a la base',
    d.some(([n, ar]) => n === 'quitar_amigo' && ar && ar.quien === 'a1'), JSON.stringify(d));

  /* ---- 5. el pie de la burbuja ya no repite el ajuste de Ajustes ---- */
  const pie = await pg.evaluate(() => document.getElementById('amiShBox').textContent);
  r.revisa('la burbuja ya no repite "ocultar la burbuja"', !/ocultar la burbuja/i.test(pie));

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} catch (e) {
  r.revisa('la prueba termino', false, String(e && e.message));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
