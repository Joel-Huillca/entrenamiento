/* Revisa que los estilos base esten de verdad aplicados en el navegador.

   Por que existe: al sacar las tipografias del base64 a archivos propios, mi
   script se llevo por delante los 2,4 KB de CSS que venian despues en el mismo
   archivo: los reset, el fondo del cuerpo, la tipografia aplicada, los
   botones y la regla que apaga las animaciones para quien pide menos
   movimiento. La app estuvo publicada una hora asi y ninguna de las 167
   revisiones lo vio, porque todas miraban comportamiento y ninguna miraba si
   la pagina se ve como tiene que verse.

   Esto no compara pixeles: pregunta al navegador por el valor calculado de
   unas pocas propiedades que, si faltan, significan que un archivo entero no
   se cargo.
   Uso:  node pruebas/estilos.mjs */
import { abre, BASE, esperaA, espera, entraSinCuenta, informe } from './comun.mjs';

const r = informe('Estilos');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

try {
  await pg.goto(BASE, { waitUntil: 'load' });
  await esperaA(pg, () => !!document.body, 10000);

  const v = await pg.evaluate(() => {
    const b = getComputedStyle(document.body);
    const raiz = getComputedStyle(document.documentElement);
    const btn = document.querySelector('button');
    return {
      /* El elemento tiene que estar EN el documento: a uno suelto creado con
         createElement no le aplican las reglas de la hoja de estilo. */
      caja: b.boxSizing,
      fondo: b.backgroundColor,
      letra: b.fontFamily,
      margen: b.marginTop,
      hojas: [...document.styleSheets].map(s => (s.href || '').split('/').pop()).filter(Boolean),
      reglas: [...document.styleSheets].reduce((a, s) => { try { return a + s.cssRules.length; } catch (e) { return a; } }, 0),
      btnCursor: btn ? getComputedStyle(btn).cursor : null,
      acento: raiz.getPropertyValue('--acc').trim()
    };
  });

  /* Si falta global.css, box-sizing vuelve a content-box en todo */
  r.revisa('el reset de box-sizing esta puesto', v.caja === 'border-box', v.caja);
  /* Si falta, el cuerpo queda con el margen del navegador */
  r.revisa('el cuerpo no trae el margen del navegador', v.margen === '0px', v.margen);
  /* Si falta, el fondo queda blanco y el texto oscuro desaparece en tema Noche */
  r.revisa('el cuerpo tiene fondo de tema', v.fondo !== 'rgba(0, 0, 0, 0)' && v.fondo !== 'transparent', v.fondo);
  /* Si falta, se ve con la tipografia del sistema y no con la de la app */
  r.revisa('la tipografia de la app esta aplicada', /Manrope/i.test(v.letra), v.letra);
  r.revisa('los botones se ven pulsables', v.btnCursor === 'pointer', String(v.btnCursor));
  r.revisa('los tokens de color llegan', !!v.acento, v.acento);

  /* Y que esten todas las hojas: si una no carga, lo de arriba puede pasar
     igual y el resto de la app verse mal. */
  const esperadas = ['tokens.css', 'fuentes.css', 'global.css', 'entrada.css',
                     'base.css', 'cuerpo.css', 'modulos.css', 'componentes.css', 'escritorio.css'];
  const faltan = esperadas.filter(e => !v.hojas.includes(e));
  r.revisa('cargan todas las hojas de estilo', faltan.length === 0, 'faltan: ' + faltan.join(', '));
  /* Un numero de reglas muy bajo significa que algo se vacio. */
  r.revisa('hay una cantidad razonable de reglas', v.reglas > 400, String(v.reglas));

  /* La banda de la cabecera tiene que llegar al borde de la pantalla. La
     columna tiene margen interno y la banda vive dentro, asi que sin
     corregirlo quedaban 14 px de fondo pelado a cada lado del titulo y la
     cabecera parecia una tarjeta flotando. */
  const banda = await pg.evaluate(() => {
    const top = document.querySelector('.top');
    const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 0;
    const cs = getComputedStyle(top, '::before');
    const r = top.getBoundingClientRect();
    return { izq: Math.round(r.left - pad), der: Math.round(r.right + pad), ventana: innerWidth,
             inset: cs.left + ' ' + cs.right, pad };
  });
  r.revisa('la cabecera llega a los dos bordes de la pantalla',
    banda.pad > 0 && banda.izq <= 0 && banda.der >= banda.ventana,
    `de ${banda.izq} a ${banda.der} en ${banda.ventana}`);

  /* En pantalla grande todo lo que flota tiene que colgarse de la columna y
     no del borde de la ventana. Antes el engranaje y el boton de amigos se
     iban a 450 px del contenido, y la barra de abajo se estiraba los 1.440
     px enteros como una barra de telefono mal pegada. */
  const anchos = [];
  for (const [w, h, eti] of [[1440, 900, 'escritorio'], [390, 844, 'telefono']]) {
    const pg2 = await (await nav.newContext({ viewport: { width: w, height: h } })).newPage();
    await entraSinCuenta(pg2);
    await espera(3500);
    anchos.push([eti, await pg2.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
      const nv = document.querySelector('.nav').getBoundingClientRect();
      const wrap = document.querySelector('.wrap').getBoundingClientRect();
      const cards = [...document.querySelectorAll('#p-hoy .card')];
      const ult = cards[cards.length - 1].getBoundingClientRect();
      return {
        nav: Math.round(nv.width),
        col: Math.round(wrap.width),
        ventana: innerWidth,
        cog: Math.round(document.getElementById('cogB').getBoundingClientRect().right - wrap.right),
        fab: Math.round(document.querySelector('.fabAmi').getBoundingClientRect().right - wrap.right),
        tapada: ult.bottom > nv.top + 1
      };
    })]);
    await pg2.close();
  }
  const esc = anchos[0][1], tel = anchos[1][1];
  r.revisa('en pantalla grande la barra de abajo no se estira',
    esc.nav <= esc.col + 2 && esc.nav < esc.ventana - 100, `barra ${esc.nav} en ventana ${esc.ventana}`);
  r.revisa('el engranaje y los amigos se quedan pegados a la columna',
    Math.abs(esc.cog) <= 20 && Math.abs(esc.fab) <= 20, `cog ${esc.cog}, amigos ${esc.fab}`);
  r.revisa('la ultima tarjeta no queda tapada por la barra', !esc.tapada && !tel.tapada);
  r.revisa('en el telefono no cambio nada', tel.nav === tel.ventana && tel.col === tel.ventana,
    `barra ${tel.nav}, columna ${tel.col}, ventana ${tel.ventana}`);

  r.revisa('sin errores de javascript', errores.length === 0, errores.join(' | '));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
