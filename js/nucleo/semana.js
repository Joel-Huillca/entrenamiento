/* semana.js - como se reparte tu semana de entrenamiento.

   Que dia toca que, cuantos descansos tienes, cuantos dias de pesas quedan y
   que se anoto en cada uno. Lo miran Hoy, Mover y Ajustes, y por eso esta
   aqui y no dentro de una pantalla: si viviera en una, las otras dos
   tendrian que importar de ella.

   Vive en nucleo/ porque no toca el DOM ni una vez: son datos y cuentas, y
   la prueba de modulos lo verifica. Eso es lo que permite probarlo sin
   navegador y lo que se lleva tal cual si algun dia hay que migrar. */

import { LSget, LSset, S } from './almacen.js';
import { LUGAR, metaProt } from './persona.js';
import { SEMANAS, SESS, DKEY, DNAME } from '../datos/plan.js';
import { isoDe, lunesDe, fechaHoy } from './fechas.js';
import { hist } from './racha.js';

/* SEMANAS se mudo a datos/plan.js */
export var DESCMIN=1, DESCMAX=5, DESCREC=2;
/* Si no anotaste nada esta semana no hay nada que se pueda descuadrar, asi
   que el cambio entra al tiro. Es el caso de quien recien empieza o de quien
   lo cambia un lunes temprano. Si ya anotaste, entra el lunes. */
export function nadaAnotadoEstaSemana(){
 try{
  var lun=isoDe(lunesDe(new Date())), h=hist(), i;
  for(i=0;i<h.length;i++)if(h[i]>=lun)return false;
  return true;
 }catch(e){
  /* Si esto falla devolver false es lo prudente (el cambio entra el lunes en
     vez de al tiro), pero el error tiene que verse: tragado, parecia que si
     habias anotado y nadie entendia por que. */
  try{console.error("nadaAnotadoEstaSemana:",e)}catch(e2){}
  return false;
 }
}
/* ---------- que dias descansas ----------

   Antes se elegia CUANTOS descansos y la app decidia CUALES, con una tabla
   escrita a mano que ademas rotaba entera. Ahora se eligen los dias y la
   semana se arma alrededor de ellos. Sale lo mismo cuando los descansos caen
   donde los ponia la tabla, asi que a quien ya la usaba no se le mueve nada.

   El tope son 5 descansos porque con 6 o 7 ya no quedan las dos sesiones de
   fuerza por semana que recomiendan las guias. */

/* El orden en que se entrena, repartido sobre los dias que NO descansas.
   Las cuatro primeras son las de pesas; si sobran dias se llenan con
   movimiento libre, que no es pesas pero tampoco es quedarse quieto. */
var CICLO=["lun","mar","mie","vie"], LIBRE="sab", QUIETO="dom";

/* Arma los siete dias a partir de los que descansas. */
export function armaSemana(dias){
 var fuera={},i,k,w=[],c=0;
 for(i=0;i<(dias||[]).length;i++)fuera[dias[i]]=true;
 for(i=0;i<7;i++){
  k=DKEY[i];
  if(fuera[k]){w.push(QUIETO);continue}
  w.push(c<CICLO.length?CICLO[c]:LIBRE);
  c++;
 }
 return w;
}

/* De la forma vieja a la nueva: se mira que dias eran descanso con la tabla
   y el giro que tenia esa persona, y esos pasan a ser sus dias elegidos. Asi
   quien ya usaba la app sigue con la misma semana sin tocar nada. */
function migra(){
 var n,g,sem,i,fuera=[];
 try{
  n=Number(LSget("g.descansos")||DESCREC);
  if(!(n>=DESCMIN&&n<=DESCMAX))n=DESCREC;
  g=Number(LSget("g.giro")||0); if(!(g>=0&&g<=6))g=0;
  sem=SEMANAS[n]||SEMANAS[DESCREC];
  for(i=0;i<7;i++){
   var s=SESS[sem[((i-g)%7+7)%7]];
   if(s&&s.rest&&/descanso/i.test(s.t||""))fuera.push(DKEY[i]);
  }
 }catch(e){}
 return fuera.length?fuera:["jue","dom"];
}

export var DESDIAS=(function(){
 try{
  /* si ya llego el lunes que tocaba, lo pendiente pasa a ser lo vigente */
  var pend=LSget("g.descDiasProx"), desde=LSget("g.descDesde");
  if(pend&&desde){
   var hoy=new Date(); hoy.setHours(0,0,0,0);
   if(hoy>=new Date(desde+"T00:00:00")){
    LSset("g.descDias",pend);
    LSset("g.descDiasProx","");LSset("g.descDesde","");
   }
  }
  var g=LSget("g.descDias");
  if(g){
   var l=String(g).split(",").filter(function(k){return DKEY.indexOf(k)>=0});
   if(l.length>=DESCMIN&&l.length<=DESCMAX)return l;
  }
 }catch(e){}
 var m=migra();
 try{LSset("g.descDias",m.join(","))}catch(e){}
 return m;
})();

/* Cuantos descansas. Ya no se guarda: es cuantos dias elegiste. */
export var DESC=DESDIAS.length;

/* Cambia los dias. Devuelve los que quedaron. */
export function ponDescDias(dias){
 var l=(dias||[]).filter(function(k){return DKEY.indexOf(k)>=0});
 if(l.length<DESCMIN||l.length>DESCMAX)return DESDIAS;
 /* en el orden de la semana, para que la nota se lea natural */
 l.sort(function(a,b){return DKEY.indexOf(a)-DKEY.indexOf(b)});
 DESDIAS=l; DESC=l.length;
 return DESDIAS;
}

export function semanaActual(){return armaSemana(DESDIAS)}
/* Cuantos dias de pesas quedan con n descansos. Son las cuatro sesiones del
   ciclo, o menos si no caben. */
export function cuantasPesas(n){
 return Math.max(0,Math.min(CICLO.length,7-n));
}
/* Ventanita de solo lectura para pruebas/descansos.mjs: devuelve como quedan
   armadas las cinco semanas y cuantos descansos hay puestos ahora. No deja
   cambiar nada, solo mirar. */
try{window.__semana=function(){
 var o={desc:DESC,dias:DESDIAS.slice(),semanas:{}},n,w;
 for(n=DESCMIN;n<=DESCMAX;n++){
  w=armaSemana(repartidos(n));
  o.semanas[n]={dias:w.length,pesas:cuantasPesas(n),
   descansos:w.filter(function(k){return SESS[k]&&SESS[k].rest&&/descanso/i.test(SESS[k].t)}).length};
 }
 return o;
}}catch(e){}

/* GIRO ya no existe: se eligen los dias, no un desplazamiento. */

export function plan(d){
 var i=DKEY.indexOf(d);
 if(i<0)return SESS[d];
 /* Ya no hay giro: la semana se arma directamente sobre los dias que
    elegiste descansar, asi que cada dia es el que es. */
 return SESS[semanaActual()[i]];
}
export var todayKey=(function(){var m={1:"lun",2:"mar",3:"mie",4:"jue",5:"vie",6:"sab",0:"dom"};return m[new Date().getDay()]})();
export var selDay=todayKey;

/* Las dos se cambian desde fuera, asi que van con funcion: a una variable
   importada no se le puede asignar, y el error que sale no se ve. */
export function ponSelDay(k){ if(DKEY.indexOf(k)>=0) selDay=k; return selDay }
/* Cambiar solo la CANTIDAD: devuelve donde caen esos n descansos por defecto.
   El reparto no se calcula con una formula, sale de SEMANAS, que esta escrita
   a mano justamente para que los dias de pesas no queden pegados. Desde ahi
   se pueden mover a mano al dia que a cada uno le sirva. */
export function repartidos(n){
 var v=Math.max(DESCMIN,Math.min(DESCMAX,+n||DESCREC));
 var sem=SEMANAS[v]||SEMANAS[DESCREC],l=[],i,s;
 for(i=0;i<7;i++){
  s=SESS[sem[i]];
  if(s&&s.rest&&/descanso/i.test(s.t||""))l.push(DKEY[i]);
 }
 return l.length?l:["jue","dom"];
}
export function ponDesc(n){
 return ponDescDias(repartidos(n));
}
export function subHoy(){
 if(selDay===todayKey)return fechaHoy()+" · "+(LUGAR==="casa"?"En casa":"Con equipo");
 var s=plan(selDay);return DNAME[selDay]+" · "+s.t;
}

export function cuidadoDe(k){
 var n=0;
 if(Number(S.g("g.agua."+k)||0)>=8)n++;
 if(Number(S.g("g.p."+k)||0)>=metaProt())n++;
 if(Number(S.g("g.sue."+k)||0)>=7)n++;
 return n;
}
export function hayCuidado(k){
 return Number(S.g("g.agua."+k)||0)>0
     || Number(S.g("g.p."+k)||0)>0
     || Number(S.g("g.sue."+k)||0)>0;
}
