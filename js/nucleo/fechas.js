/* fechas.js — la unica forma de convertir una fecha a texto en toda la app.

   POR QUE EXISTE: habia cuatro implementaciones de lo mismo repartidas por el
   proyecto (today y dayAgo en app.js, isoDe en app.js, hoyISO en espejo.js).
   Tres usaban la fecha local y una usaba toISOString(), que convierte a UTC.
   Para cualquier persona al este de Greenwich eso daba un dia de menos: el
   ajuste de descansos se activaba el domingo en vez del lunes los 365 dias
   del ano, y en Tokio los datos de la manana quedaban marcados con la fecha
   de ayer y no se subian. En Chile no se notaba porque estamos detras de UTC
   y la medianoche local cae de madrugada el mismo dia UTC.

   Regla: aqui nunca se usa toISOString() para sacar una fecha. La persona
   entrena en su dia, no en el dia de Greenwich.

   Este archivo no toca el DOM a proposito: es parte de la capa que se puede
   llevar tal cual a otro lenguaje. La prueba de modulos lo verifica. */

export const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
/* Los meses en largo, para el encabezado del calendario. */
export const MESES_LARGOS = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];

export const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul",
                      "ago", "sep", "oct", "nov", "dic"];

/* Fecha -> "2026-12-23", siempre en la zona de quien usa la app. */
export function isoDe(d) {
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}

export function today() { return isoDe(new Date()); }

export function dayAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDe(d);
}

/* El lunes de la semana de esa fecha, a las 00:00 locales. */
export function lunesDe(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));   /* lunes = 0 */
  return x;
}

export function weekStart() { return lunesDe(new Date()).getTime(); }

export function thisWeek(ts) { return !!ts && Number(ts) >= weekStart(); }

/* El proximo lunes. Si hoy es lunes, el de la semana que viene: los ajustes
   de descanso empiezan a regir en una semana nueva, nunca a mitad de esta. */
export function proximoLunes() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + ((8 - (d.getDay() || 7)) % 7 || 7));
  return isoDe(d);
}

/* "23 dic", para avisar desde cuando corre un cambio. */
export function diaMes(iso) {
  const d = deIso(iso);
  return d ? d.getDate() + " " + MESES[d.getMonth()] : "que viene";
}

/* "mié 23 dic" */
export function diaNom(iso) {
  const d = deIso(iso);
  return d ? DIAS[d.getDay()] + " " + d.getDate() + " " + MESES[d.getMonth()] : "";
}

export function fechaHoy() {
  const d = new Date();
  return DIAS[d.getDay()] + " " + d.getDate() + " " + MESES[d.getMonth()];
}

/* "2026-12-23" -> Date local. Se arma por partes y no con new Date(iso)
   porque esa forma interpreta la cadena como UTC y vuelve a correr el dia. */
function deIso(iso) {
  const p = String(iso || "").split("-");
  if (p.length !== 3) return null;
  const d = new Date(+p[0], (+p[1]) - 1, +p[2]);
  return isNaN(d.getTime()) ? null : d;
}
