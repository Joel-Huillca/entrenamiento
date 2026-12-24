/* Revisa que lo que escriben otras personas no pueda ejecutar codigo aqui.

   POR QUE EXISTE: la pantalla de Amigos arma su HTML concatenando cadenas, y
   entre ellas van los nombres de otras personas, que vienen de la base. Hasta
   el 24-12-2026 entraban crudos. Alguien podia ponerse de nombre una etiqueta
   con codigo, pedirte amistad, y ese codigo corria en TU telefono con TU
   sesion apenas abrieras la burbuja. Se llama XSS almacenado.

   Esta prueba mete justamente ese nombre y comprueba dos cosas: que no corre
   nada, y que el nombre se ve como texto. Lo segundo importa tanto como lo
   primero: escapar mal tambien puede dejar la pantalla en blanco.

   Uso:  node pruebas/seguridad.mjs */
import { abre, BASE, esperaA, informe, entraSinCuenta, espera } from './comun.mjs';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const r = informe('Seguridad');
const { nav, pg, errores } = await abre({ ancho: 390, alto: 780 });

/* El nombre de un atacante. El onerror corre apenas la imagen falla, que es
   siempre, porque src=x no existe. */
const MALO = '<img src=x onerror="window.__corrio=1">Pedro';
const MALO2 = '"><script>window.__corrio=1<\/script>';

try {
  await pg.goto(BASE, { waitUntil: 'domcontentloaded' });
  await entraSinCuenta(pg);

  /* ---- 1. el nombre de un amigo ---- */
  const res = await pg.evaluate(async (nombres) => {
    window.__corrio = 0;
    const M = await import('./js/pantallas/amigos.js');
    /* se finge una sesion para que la pantalla pinte la lista */
    const hayAntes = window.NUBE.hay;
    window.NUBE.hay = () => true;
    M.AMI.lista = [
      { id: 'a1', nombre: nombres[0], foto: '', estado: 'aceptado', dir: 'mia', racha: 3, dias30: 5 },
      { id: 'a2', nombre: nombres[1], foto: '', estado: 'pendiente', dir: 'suya', racha: 0, dias30: 0 }
    ];
    M.AMI.codigo = 'ABC123';
    M.AMI.cargando = false;
    try { M.pintaAmigos(); } catch (e) { return { error: String(e && e.message) }; }
    await new Promise(ok => setTimeout(ok, 400));
    const caja = document.getElementById('amigosBox');
    window.NUBE.hay = hayAntes;
    return {
      corrio: window.__corrio,
      imgs: caja ? caja.querySelectorAll('img').length : -1,
      scripts: caja ? caja.querySelectorAll('script').length : -1,
      texto: caja ? caja.textContent : '',
      html: caja ? caja.innerHTML.slice(0, 400) : ''
    };
  }, [MALO, MALO2]);

  if (res.error) {
    r.revisa('la pantalla de amigos pinta con nombres raros', false, res.error);
  } else {
    r.revisa('un nombre con codigo NO ejecuta nada', res.corrio === 0, 'corrio=' + res.corrio);
    r.revisa('no se crea ninguna etiqueta img desde un nombre', res.imgs === 0, String(res.imgs));
    r.revisa('no se crea ninguna etiqueta script', res.scripts === 0, String(res.scripts));
    r.revisa('el nombre se ve como texto, no desaparece',
      res.texto.includes('onerror') && res.texto.includes('Pedro'),
      res.texto.slice(0, 60));
    r.revisa('en el HTML quedo escapado',
      res.html.includes('&lt;img') || !res.html.includes('<img'),
      res.html.slice(0, 80));
  }

  /* ---- 2. el nombre de un alimento, que lo escribe la persona ---- */
  const com = await pg.evaluate(async (malo) => {
    window.__corrio2 = 0;
    const perfil = localStorage.getItem('gp.actual') || 'Joel';
    const hoy = new Date().toISOString().slice(0, 10);
    localStorage.setItem('p.' + perfil + '.g.plog.' + hoy,
      JSON.stringify([[malo.replace('__corrio', '__corrio2'), 100, Date.now()]]));
    const M = await import('./js/pantallas/comida.js');
    if (M.pintaComida) M.pintaComida(); else if (M.pinta) M.pinta();
    await new Promise(ok => setTimeout(ok, 300));
    const caja = document.querySelector('#cmLista') || document.querySelector('.cmrow');
    return { corrio: window.__corrio2, imgs: document.querySelectorAll('#p-comida img').length };
  }, MALO);
  r.revisa('un alimento con codigo tampoco ejecuta nada', com.corrio === 0, 'corrio=' + com.corrio);

  /* ---- 3. ningun secreto viajando al navegador ---- */
  const raiz = new URL('..', import.meta.url).pathname;
  const sospechas = [];
  const PATRONES = [
    [/sb_secret_[A-Za-z0-9_-]+/, 'clave secreta de Supabase'],
    [/service_role/, 'mencion a service_role'],
    [/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, 'un JWT escrito a mano'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY/, 'una llave privada']
  ];
  (function mira(dir) {
    for (const f of readdirSync(dir)) {
      /* Solo lo que de verdad viaja al navegador. Las herramientas y las
         pruebas corren en la maquina de quien mantiene y mencionan
         'service_role' en comentarios: eso no es un secreto filtrado. */
      if (['node_modules', '.git', 'modelos', 'vendor', 'pruebas', 'herramientas', 'sql', 'respaldos'].includes(f)) continue;
      const ruta = join(dir, f);
      if (statSync(ruta).isDirectory()) { mira(ruta); continue; }
      if (!/\.(js|mjs|html|css|json|webmanifest)$/.test(f)) continue;
      const t = readFileSync(ruta, 'utf8');
      for (const [re, que] of PATRONES) if (re.test(t)) sospechas.push(f + ': ' + que);
    }
  })(raiz);
  r.revisa('no hay secretos en los archivos que viajan al navegador',
    sospechas.length === 0, sospechas.join(' | '));

  /* ---- 4. el service worker no guarda nada de otro origen ---- */
  const sw = readFileSync(join(raiz, 'sw.js'), 'utf8');
  r.revisa('el service worker solo guarda lo de esta pagina',
    /u\.origin\s*!==\s*self\.location\.origin/.test(sw));
  r.revisa('el service worker no guarda peticiones que no sean GET',
    /req\.method\s*!==\s*'GET'/.test(sw));

  r.revisa('sin errores de javascript', errores.length === 0, errores.slice(0, 2).join(' | '));
} catch (e) {
  r.revisa('la prueba termino', false, String(e && e.message));
} finally {
  await nav.close();
}

process.exit(r.cierra() ? 0 : 1);
