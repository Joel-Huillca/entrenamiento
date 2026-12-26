/* Revisa que todo texto se lea, en los siete temas.

   Por que existe: tres veces seguidas aparecio el mismo tipo de falla, y
   ninguna prueba la veia porque todas miran comportamiento y ninguna miraba
   si el texto se distingue del fondo:

   1. Ocho declaraciones de color terminaban en "var(--onacc)D04". Esos tres
      caracteres de mas invalidan la declaracion entera, asi que el boton
      elegido se quedaba con el color de texto heredado. En los temas claros
      coincidia que se leia; en los oscuros el texto claro caia sobre un
      acento claro y desaparecia (el dia marcado en Hierba daba 1,54).
   2. Las listas de cada tema pintan de casi blanco los botones RELLENOS con
      el acento. Un boton que deja de estar relleno en otro estado, como
      "Anotado" cuando el descanso ya esta marcado, quedaba sin texto.
   3. El acento puro como TEXTO sobre una superficie clara daba 2,4 en el
      tema Dia, cuando lo comodo de leer empieza en 4,5.

   Como mide: por cada elemento con texto busca el primer fondo opaco subiendo
   por sus padres, compone las transparencias que haya en medio y calcula el
   contraste de la norma WCAG. Falla por debajo de 3, que es donde el texto
   deja de distinguirse; entre 3 y 4,5 avisa sin fallar, porque ahi todavia se
   lee y apretar mas distorsionaria los colores de la marca.
   Uso:  node pruebas/contraste.mjs */
import { abre, BASE, informe, entraSinCuenta, vaA, espera } from './comun.mjs';

const r = informe('Contraste');
const TEMAS = ['dia', 'noche', 'titanio', 'aurora', 'lino', 'cielo', 'rosa'];
const PANTALLAS = ['Hoy', 'Mover', 'Cuerpo', 'Comida', 'Progreso'];

const MIRA = `(() => {
  function rgb(s){
    const t=String(s); const m=t.match(/[\\d.]+/g); if(!m) return null;
    const v=m.map(Number);
    /* color-mix devuelve color(srgb 0.94 0.72 0.43), de 0 a 1 y no de 0 a 255 */
    if(/^color\\(/.test(t)) return [v[0]*255, v[1]*255, v[2]*255, v[3]];
    return v;
  }
  function lin(c){ c/=255; return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4); }
  function lum(c){ return 0.2126*lin(c[0])+0.7152*lin(c[1])+0.0722*lin(c[2]); }
  function mezcla(f,b){ const a=f[3]===undefined?1:f[3];
    return [f[0]*a+b[0]*(1-a), f[1]*a+b[1]*(1-a), f[2]*a+b[2]*(1-a)]; }
  function fondoDe(el){
    let pila=[], p=el;
    while(p && p.nodeType===1){
      const c=getComputedStyle(p), b=rgb(c.backgroundColor);
      if(c.backgroundImage && c.backgroundImage!=='none') return null; // degradados: no medibles asi
      if(b && (b[3]===undefined || b[3]>0.02)) { pila.push(b); if(b[3]===undefined||b[3]>=0.999) break; }
      p=p.parentElement;
    }
    if(!pila.length) return [255,255,255];
    let base = pila[pila.length-1].slice(0,3);
    for(let i=pila.length-2;i>=0;i--) base = mezcla(pila[i], base);
    return base;
  }
  const malos=[];
  document.querySelectorAll('.pane.on *, #sheet.on *, .sheet.on *').forEach(el => {
    if(el.children.length) return;                 // solo hojas, donde vive el texto
    const t=(el.textContent||'').trim();
    if(!t || t.length>120) return;
    const r=el.getBoundingClientRect();
    if(r.width<6||r.height<6) return;
    const c=getComputedStyle(el);
    if(c.visibility==='hidden'||c.display==='none'||+c.opacity<0.25) return;
    const f=rgb(c.color); if(!f) return;
    const b=fondoDe(el); if(!b) return;
    const ff=mezcla(f,b);
    const L1=lum(ff), L2=lum(b);
    const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    if(ratio < 3) malos.push({
      txt: t.slice(0,26), sel: el.tagName.toLowerCase()+'.'+String(el.className).slice(0,22),
      ratio: Math.round(ratio*100)/100, color: c.color,
      fondo: 'rgb('+b.map(Math.round).join(', ')+')'
    });
  });
  return malos;
})()`;

const { nav, pg, errores } = await abre({ ancho: 390, alto: 800 });

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);
  /* deja el descanso marcado: "Anotado" es el boton que deja de estar relleno */
  await pg.evaluate(() => { const b = document.getElementById('restB'); if (b) b.click(); });
  await espera(600);

  let flojos = 0;
  for (const t of TEMAS) {
    await pg.evaluate((k) => localStorage.setItem('gp.g.theme', k), t);
    await pg.reload();
    await espera(3600);

    const malos = [];
    for (const p of PANTALLAS) {
      await vaA(pg, p, 3000);
      await espera(1100);
      const m = await pg.evaluate(MIRA);
      m.forEach((x) => { if (x.ratio < 3) malos.push(p + ': "' + x.txt + '" ' + x.ratio); else flojos++; });
    }

    /* y la hoja de ajustes, abriendo cada grupo */
    await pg.evaluate(() => { const b = document.getElementById('cogB'); if (b) b.click(); });
    await espera(800);
    const n = await pg.evaluate(() => document.querySelectorAll('#sheet .gr').length);
    for (let i = 0; i < n; i++) {
      await pg.evaluate((k) => {
        const h = document.querySelectorAll('#sheet .gr')[k].querySelector('.grH');
        if (h.getAttribute('aria-expanded') !== 'true') h.click();
      }, i);
      await espera(280);
      const m = await pg.evaluate(MIRA);
      m.forEach((x) => { if (x.ratio < 3) malos.push('ajustes: "' + x.txt + '" ' + x.ratio); else flojos++; });
    }
    await pg.evaluate(() => { const b = document.getElementById('cogX'); if (b) b.click(); });
    await espera(400);

    r.revisa('tema ' + t + ': todo el texto se distingue del fondo',
      malos.length === 0, malos.slice(0, 3).join(' | '));
  }

  r.revisa('nada queda en el limite de lo legible', flojos === 0,
    flojos + ' entre 3 y 4,5 (se leen, pero justos)');
  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} catch (e) {
  r.revisa('la prueba termino', false, String(e && e.message));
} finally {
  await nav.close();
}
process.exit(r.cierra() ? 0 : 1);
