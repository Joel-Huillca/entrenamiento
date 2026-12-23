/* restaurar.mjs — vuelve a meter en la base lo que guardo respaldo.mjs.

   Para cuando algo se borro y hay que levantarlo.

   COMO SE USA
     SUPABASE_URL=https://mnhygtipqbvkjzmgwksz.supabase.co \
     SUPABASE_SERVICE_KEY=pega-aqui-la-clave \
     node herramientas/restaurar.mjs respaldos/respaldo-2026-12-23.json

   Sin --escribir solo te dice que haria, sin tocar nada. Esa es la forma de
   mirar antes de actuar, y es como corre por defecto a proposito.

   Usa upsert: la fila que ya esta se actualiza y la que falta se crea. No
   borra nada que no venga en el archivo, asi que restaurar nunca deja la base
   con menos datos de los que tenia. Si quieres volver a un estado exacto hay
   que borrar a mano primero, y eso no lo hace este script por algo. */

import { readFileSync } from 'node:fs';

const URL_BASE = process.env.SUPABASE_URL;
const CLAVE = process.env.SUPABASE_SERVICE_KEY;
const archivo = process.argv[2];
const ESCRIBIR = process.argv.includes('--escribir');

if (!URL_BASE || !CLAVE || !archivo) {
  console.error('Uso: SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node herramientas/restaurar.mjs <archivo> [--escribir]');
  process.exit(1);
}

/* Como se manda la clave. Supabase tiene dos formatos y no se mandan igual:
   - las nuevas, que empiezan con sb_secret_, van solo en apikey
   - las viejas service_role son un JWT (empiezan con eyJ) y ademas se
     aceptan como Bearer
   Mandar una clave nueva como Bearer puede hacer que la rechacen, asi que se
   decide mirando el formato. Las viejas se retiran a principios de 2027. */
function cabecerasClave() {
  const h = { apikey: CLAVE };
  if (CLAVE.startsWith('eyJ')) h.Authorization = `Bearer ${CLAVE}`;
  return h;
}

const datos = JSON.parse(readFileSync(archivo, 'utf8'));
console.log('Respaldo tomado el', datos.tomado_en, 'desde', datos.origen);
if (!ESCRIBIR) console.log('\n--- SIMULACION: no se va a escribir nada. Agrega --escribir para hacerlo de verdad ---\n');

/* Mismo orden que al respaldar: perfiles antes que lo que depende de un
   usuario, o la base rechaza las filas por la llave foranea. */
for (const [tabla, filas] of Object.entries(datos.tablas)) {
  if (!filas.length) { console.log('        0 filas  ', tabla, '(nada que hacer)'); continue; }
  if (!ESCRIBIR) { console.log(String(filas.length).padStart(9), 'filas  ', tabla); continue; }
  /* De a 500 para no mandar un cuerpo gigante de una vez */
  let puestas = 0;
  for (let i = 0; i < filas.length; i += 500) {
    const lote = filas.slice(i, i + 500);
    const r = await fetch(`${URL_BASE}/rest/v1/${tabla}`, {
      method: 'POST',
      headers: {
        ...cabecerasClave(),
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(lote)
    });
    if (!r.ok) { console.error(`  ${tabla}: ${r.status} ${await r.text()}`); break; }
    puestas += lote.length;
  }
  console.log(String(puestas).padStart(9), 'filas  ', tabla);
}
console.log(ESCRIBIR ? '\nListo.' : '\nNada se toco. Vuelve a correrlo con --escribir si esto es lo que querias.');
