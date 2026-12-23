/* Revisa que las fechas sean las de la persona y no las de Greenwich,
   en varias zonas horarias del mundo.

   Por que existe: habia cuatro conversiones de fecha a texto repartidas por
   el proyecto y una usaba toISOString(), que convierte a UTC. Para quien vive
   al este de Greenwich eso corria el dia: proximoLunes() devolvia domingo los
   365 dias del ano, y en Tokio los datos de la manana quedaban marcados con
   la fecha de ayer y nunca se subian. En Chile no se notaba, asi que probar
   solo aqui no habria servido de nada.
   Uso:  node pruebas/fechas.mjs */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { informe } from './comun.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const MODULO = join(RAIZ, 'js/nucleo/fechas.js');

/* Media vuelta al mundo: detras de UTC, encima, y delante. */
const ZONAS = ['America/Santiago', 'America/New_York', 'UTC', 'Europe/Madrid',
               'Africa/Nairobi', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney',
               'Pacific/Kiritimati'];

const r = informe('Fechas');

/* Se corre el modulo de verdad dentro de un node con esa zona horaria, en vez
   de simular el desfase a mano: asi se prueba el codigo que se publica. */
function enZona(tz, codigo) {
  const guion = `
    import { isoDe, today, dayAgo, lunesDe, proximoLunes, diaNom, diaMes } from ${JSON.stringify(MODULO)};
    ${codigo}
  `;
  return execFileSync(process.execPath, ['--input-type=module', '-e', guion],
    { env: { ...process.env, TZ: tz }, encoding: 'utf8' }).trim();
}

const DIA = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];

for (const tz of ZONAS) {
  /* 1. El proximo lunes tiene que caer en lunes. En cualquier parte. */
  const dia = enZona(tz, `
    const p = proximoLunes();
    const d = new Date(p + 'T12:00:00');
    console.log(d.getDay() + ' ' + p);
  `);
  const [n, iso] = dia.split(' ');
  r.revisa(`${tz}: el proximo lunes cae en lunes`, Number(n) === 1, `${DIA[Number(n)]} ${iso}`);

  /* 2. today() tiene que coincidir con la fecha del reloj de esa zona, no
        con la de UTC. */
  const coincide = enZona(tz, `
    const d = new Date();
    const local = d.toLocaleDateString('sv-SE');
    console.log(today() === local ? 'si' : 'no ' + today() + ' vs ' + local);
  `);
  r.revisa(`${tz}: hoy es el dia del reloj de la persona`, coincide === 'si', coincide);
}

/* 3. Un ano entero sin un solo dia torcido, en la zona mas al este que hay. */
const anio = enZona('Pacific/Kiritimati', `
  let malos = 0;
  for (let i = 0; i < 365; i++) {
    const base = new Date(2027, 0, 1 + i);
    const lun = lunesDe(base);
    if (lun.getDay() !== 1) malos++;
    if (isoDe(lun) !== lun.toLocaleDateString('sv-SE')) malos++;
  }
  console.log(String(malos));
`);
r.revisa('un ano entero de lunes en la zona mas al este', anio === '0', anio + ' dias torcidos');

/* 4. Nadie puede volver a sacar una fecha con toISOString(). Es la unica
      forma de que esto no vuelva a pasar en el proximo archivo nuevo. */
{
  const { readFileSync, readdirSync } = await import('node:fs');
  const malos = [];
  const mira = (carpeta) => {
    for (const f of readdirSync(join(RAIZ, carpeta), { withFileTypes: true })) {
      if (f.isDirectory()) { mira(join(carpeta, f.name)); continue; }
      if (!f.name.endsWith('.js')) continue;
      const c = readFileSync(join(RAIZ, carpeta, f.name), 'utf8');
      /* saca los comentarios, que si pueden nombrarlo para explicar por que */
      const limpio = c.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
      if (/toISOString\(\)\s*\.\s*slice/.test(limpio)) malos.push(join(carpeta, f.name));
    }
  };
  mira('js');
  r.revisa('nadie saca una fecha con toISOString', malos.length === 0, malos.join(', '));
}

/* 5. Y que nadie vuelva a escribir la conversion a mano. Ya iban cinco copias:
      today y dayAgo en app.js, isoDe, hoyISO en espejo.js, y dkey, que estaba
      escondida entre las funciones de la racha y hacia exactamente lo mismo.
      Cada copia es una oportunidad de que una quede distinta de las otras. */
{
  const { readFileSync, readdirSync } = await import('node:fs');
  const malos = [];
  /* Lo que se busca es armar el formato AAAA-MM-DD a mano, o sea getFullYear
     pegado a un guion y despues getMonth. No vale cualquier uso de esas dos:
     navegar los meses del calendario, sacar el dia del ano o armar una fecha
     para un archivo de calendario son usos legitimos y distintos. */
  const PATRON = /getFullYear\(\)\s*\+\s*["'`]-/;
  const mira = (carpeta) => {
    for (const f of readdirSync(join(RAIZ, carpeta), { withFileTypes: true })) {
      const rel = carpeta + '/' + f.name;
      if (f.isDirectory()) { mira(rel); continue; }
      if (!f.name.endsWith('.js')) continue;
      if (rel === 'js/nucleo/fechas.js') continue;        /* el original */
      if (rel === 'js/entrada.js') continue;              /* script clasico, no puede importar */
      const c = readFileSync(join(RAIZ, rel), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
      if (PATRON.test(c)) malos.push(rel);
    }
  };
  mira('js');
  r.revisa('nadie arma la fecha a mano fuera de nucleo/fechas.js',
    malos.length === 0, malos.join(', '));
}

process.exit(r.cierra() ? 0 : 1);
