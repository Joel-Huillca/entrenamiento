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
export var DESC=(function(){
 try{
  var pend=LSget("g.descProx"), desde=LSget("g.descDesde");
  if(pend!==null&&pend!==""&&desde){
   var hoy=new Date(); hoy.setHours(0,0,0,0);
   if(hoy>=new Date(desde+"T00:00:00")){
    LSset("g.descansos",String(Number(pend)));
    LSset("g.descProx","");LSset("g.descDesde","");
   }
  }
  var n=Number(LSget("g.descansos")||DESCREC);
  return (n>=DESCMIN&&n<=DESCMAX)?n:DESCREC;
 }catch(e){return DESCREC}
})();
export function semanaActual(){return SEMANAS[DESC]||SEMANAS[DESCREC]}
export function cuantasPesas(n){
 var w=SEMANAS[n]||[],c=0,i;
 for(i=0;i<w.length;i++)if(SESS[w[i]]&&SESS[w[i]].x)c++;
 return c;
}
/* Ventanita de solo lectura para pruebas/descansos.mjs: devuelve como quedan
   armadas las cinco semanas y cuantos descansos hay puestos ahora. No deja
   cambiar nada, solo mirar. */
try{window.__semana=function(){
 var o={desc:DESC,semanas:{}},n,w;
 for(n=DESCMIN;n<=DESCMAX;n++){
  w=SEMANAS[n]||[];
  o.semanas[n]={dias:w.length,pesas:cuantasPesas(n),
   descansos:w.filter(function(k){return SESS[k]&&SESS[k].rest&&/descanso/i.test(SESS[k].t)}).length};
 }
 return o;
}}catch(e){}

export var GIRO=(function(){
 try{
  /* si ya llego el lunes que tocaba, el cambio pendiente pasa a ser el vigente */
  var pend=LSget("g.giroProx"), desde=LSget("g.giroDesde");
  if(pend!==null&&pend!==""&&desde){
   var hoy=new Date(); hoy.setHours(0,0,0,0);
   if(hoy>=new Date(desde+"T00:00:00")){
    LSset("g.giro",String(Number(pend)));
    LSset("g.giroProx","");LSset("g.giroDesde","");
   }
  }
  var n=Number(LSget("g.giro")||0);
  return (n>=0&&n<=6)?n:0;
 }catch(e){return 0}
})();
export function plan(d){
 var i=DKEY.indexOf(d);
 if(i<0)return SESS[d];
 /* GIRO corre la semana entera para que el descanso caiga donde la persona
    pueda; SEMANAS decide que trae cada dia segun cuantos descansos eligio. */
 return SESS[semanaActual()[((i-GIRO)%7+7)%7]];
}
export var todayKey=(function(){var m={1:"lun",2:"mar",3:"mie",4:"jue",5:"vie",6:"sab",0:"dom"};return m[new Date().getDay()]})();
export var selDay=todayKey;

/* Las dos se cambian desde fuera, asi que van con funcion: a una variable
   importada no se le puede asignar, y el error que sale no se ve. */
export function ponSelDay(k){ if(DKEY.indexOf(k)>=0) selDay=k; return selDay }
export function ponDesc(n){
 var v=+n;
 if(v>=DESCMIN&&v<=DESCMAX) DESC=v;
 return DESC;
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
