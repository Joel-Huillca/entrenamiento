/* Revisa los archivos de javascript sin abrir el navegador. Dos cosas:
   que cada uno se analice bien segun lo que es (modulo o script clasico), y
   que ningun modulo llame a algo que no tiene.
   Lo segundo es por un error propio: al sacar ESPEJO de app.js a su archivo,
   una funcion que usaba se quedo en app.js. El archivo se analizaba bien, no
   daba ningun aviso, y la subida del perfil reventaba en silencio al entrar
   con cuenta. Esta revision lo habria visto en un segundo.
   Uso:  node pruebas/modulos.mjs */
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { informe } from './comun.mjs';

/* Las rutas se arman desde donde esta ESTE archivo, no desde donde se llamo.
   Antes se usaban relativas y la prueba reventaba con ENOENT si se corria
   parada dentro de pruebas/ en vez de en la raiz. */
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const en = (p) => join(RAIZ, p);

const MODULOS = ['js/app.js', 'js/nucleo/espejo.js', 'js/nucleo/almacen.js', 'js/nucleo/fechas.js', 'js/pwa/registro.js'];
const CLASICOS = ['js/entrada.js', 'js/nucleo/nube.js', 'vendor/qrcode.js'];
/* nucleo/ es la capa que se podria llevar tal cual a otro lenguaje o a otro
   framework. Lo que la mantiene asi es no tocar el DOM. */
const SIN_DOM = ['js/nucleo/espejo.js', 'js/nucleo/almacen.js', 'js/nucleo/nube.js', 'js/nucleo/fechas.js'];

/* Cosas del lenguaje y del navegador que siempre estan. */
const DE_SIEMPRE = new Set(['if','for','while','switch','catch','return','typeof','function','new',
  'String','Number','Boolean','Array','Object','JSON','Math','Date','Promise','RegExp','Error','Set','Map',
  'parseInt','parseFloat','isNaN','isFinite','encodeURIComponent','decodeURIComponent','escape','unescape',
  'setTimeout','clearTimeout','setInterval','clearInterval','requestAnimationFrame','cancelAnimationFrame',
  'fetch','alert','confirm','prompt','atob','btoa','console','structuredClone','queueMicrotask','URL',
  'Image','Blob','FileReader','FormData','Headers','Request','Response','Intl','Symbol','WeakMap','Proxy',
  'getComputedStyle','matchMedia','performance','crypto','TextEncoder','TextDecoder','AbortController',
  'AudioContext','webkitAudioContext','BarcodeDetector','DecompressionStream','CompressionStream',
  'ResizeObserver','IntersectionObserver','MutationObserver','Uint8Array','Uint8ClampedArray','Float32Array',
  'Int32Array','ArrayBuffer','DataView','addEventListener','removeEventListener','dispatchEvent',
  'import','WebAssembly','OffscreenCanvas','createImageBitmap','reportError',
  /* viene de vendor/qrcode.js, que es un script clasico y deja esto global */
  'qrcode']);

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

/* ---- reglas de arquitectura ----
   Estas no miran errores de sintaxis sino que la estructura siga siendo la
   que se decidio. Se revisan con busqueda de texto a proposito: si alguien
   las rompe, la prueba avisa antes de que el problema llegue a la pagina. */

for (const f of SIN_DOM) {
  const c = readFileSync(en(f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
  const toques = [...c.matchAll(/\b(document|getElementById|querySelector|createElement)\b/g)].map(m => m[1]);
  r.revisa(`${f} no toca el DOM`, toques.length === 0, [...new Set(toques)].join(', '));
}

/* La lista de variables que puede pintar un tema tiene que coincidir con lo
   que declara tokens.css. Si se agrega una sola en un lado y no en el otro,
   al cambiar de tema queda un color pegado del tema anterior. */
{
  const app = readFileSync(en('js/app.js'), 'utf8');
  const tok = readFileSync(en('css/tokens.css'), 'utf8');
  const lista = (app.match(/var THVARS=\[([^\]]*)\]/) || [, ''])[1]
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
