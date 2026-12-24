/* manual-web.mjs — arma la version para leer de MANUAL.md.

   Por que existe: el manual vive en MANUAL.md, que es donde lo encuentra quien
   clona el repositorio. Pero leer 500 lineas de markdown en un telefono es
   incomodo. Esto genera una pagina con los tres diagramas incrustados.

   La pagina NO es la fuente: se genera. Si se corrige algo, se corrige en
   MANUAL.md y se vuelve a correr esto. Asi no hay dos versiones que se
   contradigan, que es como mueren los manuales.

   Uso:  node herramientas/manual-web.mjs
         (deja manual.html en la raiz; no se commitea, se publica)
*/
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const md = readFileSync(join(RAIZ, 'MANUAL.md'), 'utf8');

/* Se usa el modulo markdown de python, que ya esta en la maquina, en vez de
   sumar una dependencia de node para una sola cosa. */
const cuerpo = execFileSync('python3', ['-c', `
import sys, markdown
sys.stdout.write(markdown.markdown(sys.stdin.read(), extensions=['tables','fenced_code','sane_lists']))
`], { input: md, encoding: 'utf8' });

/* Los diagramas van como archivos aparte, no incrustados: incrustados en
   base64 la pagina pesaba 2,2 MB y en un telefono eso se nota. Aparte, el
   navegador los guarda en cache y la pagina pesa 60 KB. */
function img(ruta, titulo) {
  const abs = join(RAIZ, '..', ruta);
  if (!existsSync(abs)) return '';
  return `<figure><img alt="${titulo}" loading="lazy" src="dia/${ruta}"><figcaption>${titulo}</figcaption></figure>`;
}

const diagramas = [
  img('arquitectura.png', 'La arquitectura por capas'),
  img('base-de-datos.png', 'La base de datos'),
  img('mapa-de-proceso.png', 'El mapa de proceso')
].join('\n');

const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Manual de mantención · Joel Huillca · Entrenamiento</title>
<style>
 :root{--tx:#1a1d24;--mu:#6b7280;--ln:#e3e6ec;--ac:#c2691a;--bg:#fbfcfd;--cd:#f4f6f9}
 @media (prefers-color-scheme:dark){
  :root{--tx:#e8eaf0;--mu:#9aa2b1;--ln:#2d3139;--ac:#f0a44a;--bg:#15171c;--cd:#1e2128}}
 *{box-sizing:border-box}
 body{margin:0;background:var(--bg);color:var(--tx);line-height:1.65;
   font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;
   padding:26px 20px 70px}
 main{max-width:720px;margin:0 auto}
 h1{font-size:27px;line-height:1.25;letter-spacing:-.6px;margin:0 0 6px}
 h2{font-size:21px;letter-spacing:-.3px;margin:38px 0 10px;padding-top:14px;border-top:1px solid var(--ln)}
 h3{font-size:16.5px;margin:24px 0 7px;color:var(--ac)}
 p,li{font-size:15.5px}
 a{color:var(--ac)}
 code{background:var(--cd);padding:1.5px 5px;border-radius:5px;font-size:13.5px;
   font-family:ui-monospace,Menlo,Consolas,monospace;word-break:break-word}
 pre{background:var(--cd);padding:13px 15px;border-radius:11px;overflow-x:auto;font-size:13px}
 pre code{background:none;padding:0}
 table{width:100%;border-collapse:collapse;margin:14px 0;font-size:14px;display:block;overflow-x:auto}
 th,td{border:1px solid var(--ln);padding:7px 10px;text-align:left;vertical-align:top}
 th{background:var(--cd);font-weight:700;white-space:nowrap}
 blockquote{border-left:3px solid var(--ac);margin:14px 0;padding:2px 0 2px 14px;color:var(--mu)}
 hr{border:0;border-top:1px solid var(--ln);margin:30px 0}
 figure{margin:20px 0}
 figure img{width:100%;border:1px solid var(--ln);border-radius:12px;display:block}
 figcaption{font-size:12.5px;color:var(--mu);margin-top:6px;text-align:center}
 .aviso{background:var(--cd);border-radius:12px;padding:12px 15px;font-size:14px;color:var(--mu);margin:0 0 24px}
 ul{padding-left:20px}
</style></head><body><main>
<p class="aviso">Esta página se genera desde <code>MANUAL.md</code> del repositorio.
Si algo hay que corregir, se corrige allá y se vuelve a generar: así no hay dos
versiones que se contradigan.</p>
${cuerpo}
<h2>Los diagramas</h2>
${diagramas}
</main></body></html>`;

writeFileSync(join(RAIZ, 'manual.html'), html);
console.log('manual.html listo —', Math.round(html.length / 1024), 'KB');
