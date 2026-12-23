/* respaldo.mjs — baja toda la base a un archivo, en tu propio computador.

   POR QUE EXISTE: el plan gratuito de Supabase no respalda la base ni deja
   descargar respaldos. Hoy, si algo se borra, no hay de donde levantarlo.
   Los respaldos automaticos diarios son del plan Pro.

   Esto no cuesta nada y no necesita instalar nada: solo Node 18 o mas nuevo.

   COMO SE USA
     1. Saca la clave de servicio en el panel de Supabase, en
        Project Settings > API Keys > service_role.
        Esa clave salta todas las reglas de acceso: sirve justamente para
        esto y NO se pone nunca en la pagina ni en el repositorio.
     2. En una terminal, parado en la carpeta del proyecto:

        SUPABASE_URL=https://mnhygtipqbvkjzmgwksz.supabase.co \
        SUPABASE_SERVICE_KEY=pega-aqui-la-clave \
        node herramientas/respaldo.mjs

     3. Queda un archivo en respaldos/respaldo-AAAA-MM-DD.json

   OJO: respaldos/ esta en .gitignore a proposito. El repositorio es publico y
   ese archivo lleva datos de personas. Nunca lo subas. */

import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const URL_BASE = process.env.SUPABASE_URL;
const CLAVE = process.env.SUPABASE_SERVICE_KEY;

if (!URL_BASE || !CLAVE) {
  console.error('Faltan SUPABASE_URL y SUPABASE_SERVICE_KEY. Mira las instrucciones arriba en este archivo.');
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

/* El orden importa para restaurar: primero las tablas de las que dependen
   las otras. perfiles va antes que todo lo que apunta a un usuario. */
const TABLAS = ['perfiles', 'dias', 'series', 'comida', 'agua', 'sueno', 'pesos', 'ejercicios', 'amigos'];

async function trae(tabla) {
  /* De a 1000 filas: si algun dia la base crece, esto no se rompe. */
  const filas = [];
  let desde = 0;
  for (;;) {
    const r = await fetch(`${URL_BASE}/rest/v1/${tabla}?select=*`, {
      headers: {
        ...cabecerasClave(),
        Range: `${desde}-${desde + 999}`,
        Prefer: 'count=exact'
      }
    });
    if (!r.ok) throw new Error(`${tabla}: ${r.status} ${await r.text()}`);
    const trozo = await r.json();
    filas.push(...trozo);
    if (trozo.length < 1000) break;
    desde += 1000;
  }
  return filas;
}

const datos = { tomado_en: new Date().toISOString(), origen: URL_BASE, tablas: {} };
let total = 0;
for (const t of TABLAS) {
  const filas = await trae(t);
  datos.tablas[t] = filas;
  total += filas.length;
  console.log(String(filas.length).padStart(6), 'filas  ', t);
}

if (!existsSync('respaldos')) mkdirSync('respaldos');
const nombre = join('respaldos', `respaldo-${datos.tomado_en.slice(0, 10)}.json`);
writeFileSync(nombre, JSON.stringify(datos, null, 1));
console.log(`\n${total} filas en total -> ${nombre}`);
console.log('Guardalo fuera del repositorio tambien, en otro disco o en tu nube.');
