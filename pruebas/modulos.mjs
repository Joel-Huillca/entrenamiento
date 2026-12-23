/* Revisa los archivos de javascript sin abrir el navegador. Dos cosas:
   que cada uno se analice bien segun lo que es (modulo o script clasico), y
   que ningun modulo llame a algo que no tiene.
   Lo segundo es por un error propio: al sacar ESPEJO de app.js a su archivo,
   una funcion que usaba se quedo en app.js. El archivo se analizaba bien, no
   daba ningun aviso, y la subida del perfil reventaba en silencio al entrar
   con cuenta. Esta revision lo habria visto en un segundo.
   Uso:  node pruebas/modulos.mjs */
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { informe } from './comun.mjs';

const MODULOS = ['js/app.js', 'js/nucleo/espejo.js', 'js/nucleo/almacen.js'];
const CLASICOS = ['js/entrada.js', 'js/nucleo/nube.js', 'vendor/qrcode.js'];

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
  writeFileSync(tmp, readFileSync(archivo));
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
  const crudo = readFileSync(f, 'utf8');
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

process.exit(r.cierra() ? 0 : 1);
