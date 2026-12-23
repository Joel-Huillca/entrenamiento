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
import { abre, BASE, esperaA, informe } from './comun.mjs';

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
                     'base.css', 'cuerpo.css', 'modulos.css', 'componentes.css'];
  const faltan = esperadas.filter(e => !v.hojas.includes(e));
  r.revisa('cargan todas las hojas de estilo', faltan.length === 0, 'faltan: ' + faltan.join(', '));
  /* Un numero de reglas muy bajo significa que algo se vacio. */
  r.revisa('hay una cantidad razonable de reglas', v.reglas > 400, String(v.reglas));

  r.revisa('sin errores de javascript', errores.length === 0, errores.join(' | '));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
