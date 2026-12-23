/* Revisa los archivos de javascript sin abrir el navegador. Dos cosas:
   que cada uno se analice bien segun lo que es (modulo o script clasico), y
   que ningun modulo llame a algo que no tiene.
   Lo segundo es por un error propio: al sacar ESPEJO de app.js a su archivo,
   una funcion que usaba se quedo en app.js. El archivo se analizaba bien, no
   daba ningun aviso, y la subida del perfil reventaba en silencio al entrar
   con cuenta. Esta revision lo habria visto en un segundo.
   Uso:  node pruebas/modulos.mjs */
import { readFileSync, writeFileSync, unlinkSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { informe } from './comun.mjs';

/* Las rutas se arman desde donde esta ESTE archivo, no desde donde se llamo.
   Antes se usaban relativas y la prueba reventaba con ENOENT si se corria
   parada dentro de pruebas/ en vez de en la raiz. */
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const en = (p) => join(RAIZ, p);

/* Algunos .js no son modulos: se cargan con <script> normal a proposito.
   entrada.js tiene que correr antes que nada y nube.js lo usa entrada.js. */
const CLASICOS = ['js/entrada.js', 'js/nucleo/nube.js', 'vendor/qrcode.js'];

/* La lista de modulos sale del disco, no escrita a mano. Antes era una lista
   fija y cada archivo nuevo quedaba sin revisar hasta que alguien se acordaba
   de agregarlo: asi se colo un nucleo/semana.js que llamaba a hist() sin
   importarla, y como el error caia dentro de un try no se veia nada, solo que
   los descansos entraban el lunes en vez de al tiro. */
const todosJs = (carpeta) => {
  const fuera = [];
  for (const d of readdirSync(en(carpeta), { withFileTypes: true })) {
    const rel = carpeta + '/' + d.name;
    if (d.isDirectory()) { fuera.push(...todosJs(rel)); continue; }
    if (d.name.endsWith('.js')) fuera.push(rel);
  }
  return fuera;
};
const MODULOS = todosJs('js').filter((f) => !CLASICOS.includes(f)).sort();

/* nucleo/ y datos/ son la capa que se podria llevar tal cual a otro lenguaje
   o a otro framework. Lo que la mantiene asi es no tocar el DOM. Tambien sale
   del disco, por el mismo motivo. */
const SIN_DOM = MODULOS.filter((f) => f.startsWith('js/nucleo/') || f.startsWith('js/datos/'))
  .concat(CLASICOS.filter((f) => f.startsWith('js/nucleo/') && f !== 'js/nucleo/nube.js'));

/* Deja solo el codigo: fuera comentarios y fuera el contenido de los textos.

   Recorre el archivo caracter por caracter en vez de usar reemplazos, porque
   con reemplazos siempre se rompe algo: quitando comentarios primero, el /*
   de accept="image/*" se come el codigo que viene detras; quitando textos
   primero, un apostrofe castellano dentro de un comentario se come otro
   tanto. Recorriendolo se sabe en cada momento si se esta dentro de un texto,
   de un comentario o del codigo, y no hay caso raro que valga. */
function soloCodigo(src) {
  let fuera = '', i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; fuera += ' '; continue; }
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    /* Una expresion regular tambien es texto, no codigo: dentro de
       /g\.(hist|pesoh)/ no se esta usando hist. Se distingue de una division
       por lo que viene antes: una division va detras de un valor (nombre, )
       o ]), y una regular detras de ( = , [ : ! & | ? { ; o del principio. */
    if (c === '/') {
      let j = fuera.length - 1;
      while (j >= 0 && /\s/.test(fuera[j])) j--;
      const antes = j >= 0 ? fuera[j] : '';
      if (antes === '' || '(=,[:!&|?{;+-*%<>~^'.includes(antes)) {
        i++;
        while (i < n && src[i] !== '/' && src[i] !== '\n') { if (src[i] === '\\') i++; i++; }
        if (src[i] === '/') { i++; while (i < n && /[a-z]/.test(src[i])) i++; fuera += ' '; continue; }
        /* no cerraba en la misma linea: era una division, se deja */
      }
    }
    if (c === '"' || c === "'" || c === '`') {
      const cierra = c; i++;
      while (i < n && src[i] !== cierra) { if (src[i] === '\\') i++; i++; }
      i++; fuera += ' '; continue;
    }
    fuera += c; i++;
  }
  return fuera;
}

/* Cosas del lenguaje y del navegador que siempre estan. */
const DE_SIEMPRE = new Set(['if','for','while','switch','catch','return','typeof','function','new',
  'String','Number','Boolean','Array','Object','JSON','Math','Date','Promise','RegExp','Error','Set','Map',
  'parseInt','parseFloat','isNaN','isFinite','encodeURIComponent','decodeURIComponent','escape','unescape',
  'setTimeout','clearTimeout','setInterval','clearInterval','requestAnimationFrame','cancelAnimationFrame',
  'fetch','alert','confirm','prompt','atob','btoa','console','structuredClone','queueMicrotask','URL',
  'Image','Blob','FileReader','FormData','Headers','Request','Response','Intl','Symbol','WeakMap','Proxy',
  'getComputedStyle','matchMedia','performance','crypto','requestIdleCallback','TextEncoder','TextDecoder','AbortController',
  'AudioContext','webkitAudioContext','BarcodeDetector','DecompressionStream','CompressionStream',
  'ResizeObserver','IntersectionObserver','MutationObserver','Uint8Array','Uint8ClampedArray','Float32Array',
  'Int32Array','ArrayBuffer','DataView','addEventListener','removeEventListener','dispatchEvent',
  'import','WebAssembly','OffscreenCanvas','createImageBitmap','reportError',
  ]);

const r = informe('Modulos');

function analiza(archivo, comoModulo) {
  const tmp = '/tmp/.chk' + (comoModulo ? '.mjs' : '.cjs');
  writeFileSync(tmp, readFileSync(en(archivo)));
  try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); return ''; }
  catch (e) { return String(e.stderr || e.message).split('\n').find(l => /Error/.test(l)) || 'no se analiza'; }
  finally { try { unlinkSync(tmp); } catch (_) {} }
}

for (const f of MODULOS) {
  const err = analiza(f, true);
  r.revisa(`${f} se analiza como modulo`, !err, err);
}
for (const f of CLASICOS) {
  const err = analiza(f, false);
  r.revisa(`${f} se analiza como script clasico`, !err, err);
}

/* Lo que cada modulo llama tiene que estar definido en el mismo archivo,
   importado, o ser algo del navegador. */
for (const f of MODULOS) {
  const crudo = readFileSync(en(f), 'utf8');
  const limpio = crudo
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/"[^"\n]*"/g, '""')
    .replace(/'[^'\n]*'/g, "''")
    .replace(/`[^`]*`/g, '``');
  const llamadas = new Set([...limpio.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]));
  const tiene = new Set([
    ...[...limpio.matchAll(/function\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1]),
    /* var a=1,b=2 declara las dos: hay que mirar la linea entera, no solo el
       primer nombre. */
    ...[...limpio.matchAll(/(?:var|let|const)\s+([^;\n=]*(?:=[^;\n]*)?)/g)]
        .flatMap(m => [...m[1].matchAll(/(?:^|,)\s*([A-Za-z_$][\w$]*)/g)].map(x => x[1])),
    /* los parametros de una funcion tambien son nombres que existen dentro */
    ...[...limpio.matchAll(/function[^(]*\(([^)]*)\)/g)]
        .flatMap(m => m[1].split(',').map(x => x.trim()).filter(Boolean)),
    ...[...limpio.matchAll(/catch\s*\(\s*([A-Za-z_$][\w$]*)/g)].map(m => m[1]),
    ...[...crudo.matchAll(/import\s*\{([^}]*)\}/g)].flatMap(m => m[1].split(',').map(x => x.trim().split(/\s+as\s+/).pop()))
  ]);
  const faltan = [...llamadas].filter(n => !tiene.has(n) && !DE_SIEMPRE.has(n)).sort();
  r.revisa(`${f} no llama a nada que no tenga`, faltan.length === 0, faltan.join(', '));
}

/* Todo lo que un modulo importa tiene que estar de verdad exportado por el
   archivo de donde dice que viene.
   Por que existe: al sacar los nombres de los musculos a datos/musculos.js se
   me quedo DORSAL sin exportar, y app.js lo usa 15 veces. La revision de "no
   llama a nada que no tenga" no lo vio porque DORSAL no se llama, se usa como
   dato. Esta si lo habria visto. */
for (const f of MODULOS) {
  const c = readFileSync(en(f), 'utf8');
  const faltan = [];
  for (const m of c.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const desde = m[2];
    if (!desde.startsWith('.')) continue;                 /* solo lo nuestro */
    const ruta = join(dirname(en(f)), desde);
    if (!existsSync(ruta)) { faltan.push(desde + ' (no existe)'); continue; }
    const fuente = readFileSync(ruta, 'utf8');
    for (const bruto of m[1].split(',')) {
      const nombre = bruto.trim().split(/\s+as\s+/)[0].trim();
      if (!nombre) continue;
      /* Vale declarado con su propio export, nombrado en un export {...}, o
         dentro de un `export let A, B, C;` junto a otros. */
      const exporta = new RegExp(
        'export\\s+(?:function|const|let|var|class)\\s+(?:[A-Za-z_$][\\w$]*\\s*(?:=[^;\\n]*)?,\\s*)*' + nombre + '\\b' +
        '|export\\s*\\{[^}]*\\b' + nombre + '\\b[^}]*\\}').test(fuente);
      if (!exporta) faltan.push(nombre + ' <- ' + desde);
    }
  }
  r.revisa(`${f} importa solo cosas que existen`, faltan.length === 0, faltan.join(', '));
}

/* Y al reves: si un modulo usa un nombre que OTRO de los nuestros exporta,
   tiene que importarlo. Mirar solo nuestros exports y no todo nombre en
   mayusculas deja la revision sin ruido: los colores en hexadecimal, los
   comandos de los SVG y las siglas del texto no son tablas de datos.
   Por que existe: al mudar los catalogos se me quedo TRIL sin importar, y EJ
   lo usa. La app reventaba al cargar y las dos revisiones anteriores no lo
   veian, porque TRIL no se llama ni es un import inventado: simplemente
   falta. */
{
  /* que exporta cada modulo nuestro */
  const exporta = new Map();
  for (const f of MODULOS) {
    const c = readFileSync(en(f), 'utf8');
    const nombres = new Set();
    for (const m of c.matchAll(/export\s*\{([^}]*)\}/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/\s+as\s+/).pop().trim(); if (n) nombres.add(n); }
    /* `export let A, B, C;` declara las tres. Antes solo se tomaba la primera
       y la revision pedia importar cosas que si estaban exportadas. */
    for (const m of c.matchAll(/export\s+(?:function|class)\s+([A-Za-z_$][\w$]*)/g)) nombres.add(m[1]);
    for (const m of c.matchAll(/export\s+(?:const|let|var)\s+([^;=\n]+(?:=[^;\n]*)?)/g))
      for (const x of m[1].split(',')) {
        const n = x.trim().split(/[=\s]/)[0].trim();
        if (/^[A-Za-z_$][\w$]*$/.test(n)) nombres.add(n);
      }
    exporta.set(f, nombres);
  }
  for (const f of MODULOS) {
    const crudo = readFileSync(en(f), 'utf8');
    /* se quitan comentarios y textos entre comillas dobles; las simples NO,
       porque en castellano aparecen como apostrofe y comerselas se traga
       codigo de verdad. Eso fue justo lo que me hizo perder TRIL. */
    /* fuera las lineas de import: ahi los nombres aparecen porque se estan
       importando, no porque se usen. Con `DIAS as DIAC` el que se usa es DIAC. */
    const codigo = soloCodigo(crudo).replace(/import[^;]*;/g, ' ');
    const tiene = new Set();
    for (const m of crudo.matchAll(/import\s*\{([^}]*)\}/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/\s+as\s+/).pop().trim(); if (n) tiene.add(n); }
    /* Con `import * as HOJAS` lo de ese modulo se usa como HOJAS.algo, asi que
       todo lo que exporte ya esta disponible aqui. Sin esto la revision pedia
       importar por nombre cosas que se usan por el espacio de nombres. */
    for (const m of crudo.matchAll(/import\s*\*\s*as\s*[A-Za-z_$][\w$]*\s*from\s*['"]([^'"]+)['"]/g)) {
      const ruta = join(dirname(en(f)), m[1]);
      for (const [otro, nombres] of exporta) if (otro === ruta.replace(en('') + '/', '') || en(otro) === ruta)
        for (const n of nombres) tiene.add(n);
    }
    /* lo que el propio archivo declara */
    for (const m of codigo.matchAll(/\b(?:var|let|const|function|class)\s+([A-Za-z_$][\w$]*)/g)) tiene.add(m[1]);
    for (const m of codigo.matchAll(/[,({\s]([A-Z][A-Z0-9_]+)\s*=[^=]/g)) tiene.add(m[1]);
    /* Los parametros de una funcion tambien son nombres que existen dentro, y
       sin esto la revision acusaba a almacen.js de no importar `key` cuando
       `key` es el parametro de sus propias funciones. */
    for (const m of codigo.matchAll(/function[^(]*\(([^)]*)\)/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/[=\s]/)[0].trim(); if (n) tiene.add(n); }
    for (const m of codigo.matchAll(/\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>/g)) tiene.add(m[1]);
    /* y los nombres que se sacan de un objeto al vuelo */
    for (const m of codigo.matchAll(/(?:var|let|const)\s*\{([^}]*)\}\s*=/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/[:=\s]/)[0].trim(); if (n) tiene.add(n); }
    /* de todo lo que exportan los demas, que usa este sin importarlo */
    const ajenos = new Set();
    for (const [otro, nombres] of exporta) if (otro !== f) for (const n of nombres) ajenos.add(n);
    /* Sin el lookbehind, `e.key` contaba como usar `key`, y la revision acusaba
       a ui/hojas.js de no importar la luz principal de la escena 3D por leer la
       tecla de un evento de teclado. Una propiedad no es un nombre suelto. */
    /* Un nombre de propiedad tampoco es un nombre suelto: espejo.js tiene su
       propio { escucha: function(f){...} } y eso acusaba de no importar la
       escucha() de nucleo/eventos.js. Se quitan antes de mirar. */
    const sinClaves = codigo.replace(/(?<![\w.$])([A-Za-z_$][\w$]*)\s*:/g, ':');
    const usados = new Set([...sinClaves.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*)(?![\w$])/g)]
      .map(m => m[1]));
    const faltan = [...usados].filter(n => ajenos.has(n) && !tiene.has(n)).sort();
    r.revisa(`${f} importa las tablas de otros modulos que usa`, faltan.length === 0, faltan.join(', '));
  }
}

/* ---- reglas de arquitectura ----
   Estas no miran errores de sintaxis sino que la estructura siga siendo la
   que se decidio. Se revisan con busqueda de texto a proposito: si alguien
   las rompe, la prueba avisa antes de que el problema llegue a la pagina. */

/* Usar algo que vive DENTRO de otro modulo pero que ese modulo no exporta.
   No da error de sintaxis ni salta al cargar: revienta recien cuando esa
   linea corre, y como suele estar dentro de un try, no se ve nada. Paso con
   DIETA, que vive en comida.js sin exportarse y app.js la leia: durante la
   sincronizacion el texto salia vacio y nadie se enteraba. */
{
  const declara = new Map();   /* nombre -> [archivos donde se declara] */
  const exporta2 = new Map();  /* archivo -> Set de lo que exporta */
  const cuerpo = new Map();
  for (const f of MODULOS) {
    const crudo = readFileSync(en(f), 'utf8');
    const limpio = crudo
      .replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''")
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    cuerpo.set(f, { crudo, limpio });
    const ex = new Set();
    for (const m of crudo.matchAll(/export\s*\{([^}]*)\}/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/\s+as\s+/).pop().trim(); if (n) ex.add(n); }
    for (const m of crudo.matchAll(/export\s+(?:var|let|const|function)\s+([A-Za-z_$][\w$]*)/g)) ex.add(m[1]);
    for (const m of crudo.matchAll(/export\s+(?:var|let|const)\s+([^;\n]*)/g))
      for (const x of m[1].matchAll(/(?:^|,)\s*([A-Za-z_$][\w$]*)/g)) ex.add(x[1]);
    exporta2.set(f, ex);
    /* solo lo declarado en la raiz del archivo, sin indentar */
    /* Sin ^: `window.A3=null;var A3={...}` declara A3 aunque no empiece la
       linea, y asi se escapaba de esta revision. */
    /* Solo lo declarado en la raiz del archivo, o sea en lineas sin sangrar:
       lo de dentro de una funcion es local y no cuenta. Se admite algo antes
       en la misma linea, porque `window.A3=null;var A3={...}` declara A3 y asi
       se escapaba de esta revision. */
    for (const m of limpio.matchAll(/^(?![ \t])(?:[^\n;]*;\s*)*(?:export\s+)?(?:var|let|const|function)\s+([A-Za-z_$][\w$]*)/gm)) {
      if (!declara.has(m[1])) declara.set(m[1], []);
      declara.get(m[1]).push(f);
    }
  }
  const culpables = [];
  for (const f of MODULOS) {
    const { crudo, limpio } = cuerpo.get(f);
    const mio = new Set();
    for (const m of limpio.matchAll(/function\s+([A-Za-z_$][\w$]*)/g)) mio.add(m[1]);
    /* var a, b=1, c  declara los tres, no solo el primero */
    for (const m of limpio.matchAll(/\b(?:var|let|const)\s+([^;\n]*)/g))
      for (const x of m[1].matchAll(/(?:^|,)\s*([A-Za-z_$][\w$]*)/g)) mio.add(x[1]);
    /* los parametros tambien son suyos: construyeEscena(cv) declara cv */
    for (const m of limpio.matchAll(/function[^(]*\(([^)]*)\)/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/[=\s]/)[0].trim(); if (n) mio.add(n); }
    for (const m of limpio.matchAll(/\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>/g)) mio.add(m[1]);
    for (const m of limpio.matchAll(/catch\s*\(\s*([A-Za-z_$][\w$]*)/g)) mio.add(m[1]);
    for (const m of limpio.matchAll(/\{([^}]*)\}\s*=[^=]/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/[:=\s]/).pop().trim(); if (n) mio.add(n); }
    for (const m of crudo.matchAll(/import\s*\{([^}]*)\}\s*from/g))
      for (const x of m[1].split(',')) { const n = x.trim().split(/\s+as\s+/).pop().trim(); if (n) mio.add(n); }
    for (const m of crudo.matchAll(/import\s*\*\s*as\s+([A-Za-z_$][\w$]*)/g)) mio.add(m[1]);
    const sinClaves = limpio.replace(/(?<![\w.$])([A-Za-z_$][\w$]*)\s*:/g, ':');
    for (const m of sinClaves.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*)(?![\w$])/g)) {
      const n = m[1];
      if (mio.has(n) || DE_SIEMPRE.has(n)) continue;
      const donde = (declara.get(n) || []).filter((o) => o !== f);
      if (!donde.length) continue;                       /* no vive en ningun modulo: no es este fallo */
      if (donde.some((o) => exporta2.get(o).has(n))) continue;  /* alguno si lo exporta */
      culpables.push(`${f} usa ${n}, que vive en ${donde[0]} sin exportarse`);
    }
  }
  r.revisa('no se usa nada que otro modulo tenga guardado para si',
    culpables.length === 0, [...new Set(culpables)].join('; '));
}

/* A una variable que viene de un import NO se le puede asignar: el modulo es
   estricto y tira "Assignment to constant variable". El problema es que casi
   siempre cae dentro de un try y entonces no se ve nada: la pantalla
   simplemente no se actualiza y no hay ni un error en la consola.
   Ya paso tres veces en esta reestructura (sueDia, ONB, selDay), asi que
   mejor que lo vigile una prueba y no mi memoria. */
{
  const culpables = [];
  const mira = (carpeta) => {
    for (const d of readdirSync(en(carpeta), { withFileTypes: true })) {
      const rel = carpeta + '/' + d.name;
      if (d.isDirectory()) { mira(rel); continue; }
      if (!d.name.endsWith('.js')) continue;
      const crudo = readFileSync(en(rel), 'utf8');
      const limpio = crudo
        .replace(/"(?:[^"\\]|\\.)*"/g, '""')
        .replace(/'(?:[^'\\]|\\.)*'/g, "''")
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*/g, '');
      const traidos = new Set();
      for (const m of crudo.matchAll(/import\s*\{([^}]*)\}\s*from/g))
        for (const x of m[1].split(','))
          { const n = x.trim().split(/\s+as\s+/).pop().trim(); if (n) traidos.add(n); }
      for (const n of traidos) {
        /* = que no sea ==, => ni parte de <= >= != ; y tambien += ++ -- */
        /* `var _a = ...` dentro de una funcion no es asignar al import: es
           declarar otra variable que lo tapa. Confuso de leer, pero no rompe
           nada, asi que no cuenta aqui. */
        const asigna = new RegExp(
          '(?<![\\w.$])(?<!\\b(?:var|let|const)\\s)(?<!,\\s)' + n +
          '\\s*(?:(?<![=!<>+\\-*/%])=(?![=>])|[+\\-*/%]=|\\+\\+|--)');
        if (asigna.test(limpio)) culpables.push(rel + ' asigna a ' + n);
      }
    }
  };
  mira('js');
  r.revisa('nadie le asigna a una variable que importo', culpables.length === 0, culpables.join(', '));
}

/* Todo avisa("x") tiene que tener alguien con escucha("x"), y al reves.
   Es el fallo silencioso tipico de este patron: alguien renombra el aviso en
   un lado, el otro lado deja de enterarse y no revienta nada, simplemente la
   pantalla no se repinta y nadie sabe por que. */
{
  const todos = [];
  const mira = (carpeta) => {
    for (const d of readdirSync(en(carpeta), { withFileTypes: true })) {
      const rel = carpeta + '/' + d.name;
      if (d.isDirectory()) { mira(rel); continue; }
      if (!d.name.endsWith('.js')) continue;
      /* eventos.js es quien DEFINE avisa y escucha: su propio texto los
         nombra y se contaria a si mismo */
      if (rel === 'js/nucleo/eventos.js') continue;
      todos.push([rel, readFileSync(en(rel), 'utf8')]);
    }
  };
  mira('js');
  const saca = (fn) => {
    const s = new Set();
    for (const [, src] of todos) {
      for (const m of src.matchAll(new RegExp(fn + '\\s*\\(\\s*["\']([^"\']+)["\']', 'g'))) {
        s.add(m[1]);
      }
    }
    return s;
  };
  const avisados = saca('avisa');
  const escuchados = saca('escucha');
  const sinOyente = [...avisados].filter(x => !escuchados.has(x));
  const sinEmisor = [...escuchados].filter(x => !avisados.has(x));
  r.revisa('todo aviso tiene quien lo escuche', sinOyente.length === 0,
    sinOyente.length ? 'nadie escucha: ' + sinOyente.join(', ') : `(${[...avisados].join(', ')})`);
  r.revisa('nadie escucha un aviso que no existe', sinEmisor.length === 0,
    sinEmisor.join(', '));
}

/* La carpeta ui/ dibuja y nada mas: no sabe que existe el 3D. El tema es el
   caso que lo tienta, porque el color de fondo de la escena cambia con el
   tema; eso se resuelve avisando (alCambiarTema) y que el duenno de la escena
   repinte. Si ui/ empieza a tocar escenas, cualquier pantalla deja de poder
   usarse sin cargar three.js entero. */
{
  const prohibidos = ['scene', 'THREE', 'A3', 'ACTIVE'];
  const culpables = [];
  for (const d of readdirSync(en('js/ui'), { withFileTypes: true })) {
    if (!d.isFile() || !d.name.endsWith('.js')) continue;
    const src = readFileSync(en('js/ui/' + d.name), 'utf8')
      .replace(/"(?:[^"\\]|\\.)*"/g, '""')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '');
    for (const n of prohibidos) {
      if (new RegExp('(?<![\\w.$])' + n + '(?![\\w$])').test(src)) {
        culpables.push('ui/' + d.name + ' usa ' + n);
      }
    }
  }
  r.revisa('la carpeta ui no sabe de 3D', culpables.length === 0, culpables.join(', '));
}

/* three.js se importa en UN solo archivo: js/motor3d/tres.js.
   Esta es la regla que recomienda el libro de referencia de three.js y la
   razon de que sea esta y no otra es que se puede comprobar con una busqueda
   de texto, o sea que una prueba la puede vigilar. Sirve para que el dia que
   haya que cambiar de version, o cambiar three.js por otra cosa, se sepa
   exactamente donde mirar en vez de buscar por todo el proyecto. */
{
  const PUERTA = 'js/motor3d/tres.js';
  const culpables = [];
  const mira = (carpeta) => {
    for (const d of readdirSync(en(carpeta), { withFileTypes: true })) {
      const rel = carpeta + '/' + d.name;
      if (d.isDirectory()) { mira(rel); continue; }
      if (!d.name.endsWith('.js')) continue;
      if (rel === PUERTA) continue;
      const c = readFileSync(en(rel), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
      if (/libs\.module\.js/.test(c)) culpables.push(rel);
    }
  };
  mira('js');
  r.revisa(`solo ${PUERTA} importa three.js`, culpables.length === 0, culpables.join(', '));
  r.revisa(`${PUERTA} existe`, existsSync(en(PUERTA)));
}

for (const f of SIN_DOM) {
  const c = readFileSync(en(f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
  const toques = [...c.matchAll(/\b(document|getElementById|querySelector|createElement)\b/g)].map(m => m[1]);
  r.revisa(`${f} no toca el DOM`, toques.length === 0, [...new Set(toques)].join(', '));
}

/* La lista de variables que puede pintar un tema tiene que coincidir con lo
   que declara tokens.css. Si se agrega una sola en un lado y no en el otro,
   al cambiar de tema queda un color pegado del tema anterior. */
{
  const tema = readFileSync(en('js/ui/tema.js'), 'utf8');
  const tok = readFileSync(en('css/tokens.css'), 'utf8');
  const lista = (tema.match(/THVARS\s*=\s*\[([^\]]*)\]/) || [, ''])[1]
    .split(',').map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  const sinDeclarar = lista.filter(k => !new RegExp('--' + k + '\\s*:').test(tok));
  r.revisa('toda variable de tema esta declarada en tokens.css',
    lista.length > 0 && sinDeclarar.length === 0,
    lista.length === 0 ? 'no se encontro THVARS' : sinDeclarar.join(', '));

  /* Y al reves: el CSS no puede clavar el color del texto encima del acento,
     porque ese es justo el que cambia por tema. */
  let clavados = [];
  for (const f of ['base.css','componentes.css','cuerpo.css','modulos.css','entrada.css']) {
    const c = readFileSync(en('css/' + f), 'utf8');
    for (const l of c.split('\n')) {
      if (/background:\s*var\(--acc\)/.test(l) && /color:\s*#/.test(l)) clavados.push(f);
    }
  }
  r.revisa('ningun boton de acento tiene el texto clavado',
    clavados.length === 0, [...new Set(clavados)].join(', '));
}

/* Lo que pide Google Play para empaquetar la app. Sale mas barato fallar
   aqui que descubrirlo al subir el paquete. */
{
  for (const f of ['manifest.webmanifest', 'sw.js', 'sin-red.html', '.nojekyll', 'icon-192.png']) {
    r.revisa(`existe ${f}`, existsSync(en(f)));
  }
  let m = null;
  try { m = JSON.parse(readFileSync(en('manifest.webmanifest'), 'utf8')); } catch (e) {}
  r.revisa('el manifest es json valido', !!m);
  if (m) {
    const tam = (m.icons || []).map(i => i.sizes);
    r.revisa('el manifest trae icono de 192 y de 512',
      tam.includes('192x192') && tam.includes('512x512'), tam.join(' '));
    r.revisa('el manifest se puede instalar',
      !!(m.name || m.short_name) && !!m.start_url &&
      ['fullscreen','standalone','minimal-ui','window-controls-overlay'].includes(m.display) &&
      m.prefer_related_applications !== true,
      `display=${m.display}`);
  }
  /* El service worker tiene que estar en la raiz: su alcance no puede subir
     de su propia carpeta y GitHub Pages no deja mandar la cabecera que lo
     permitiria. */
  r.revisa('el service worker esta en la raiz', existsSync(en('sw.js')) && !existsSync(en('js/sw.js')));
  const sw = existsSync(en('sw.js')) ? readFileSync(en('sw.js'), 'utf8') : '';
  r.revisa('la cache de modelos no lleva la version de la app',
    /C_MODELO\s*=\s*'modelos-/.test(sw) && !/C_MODELO\s*=\s*['"`][^'"`]*'\s*\+\s*V/.test(sw));
  r.revisa('los modelos no van en el precache del install',
    !/MINIMO[^;]*modelos\//.test(sw));
}

process.exit(r.cierra() ? 0 : 1);
