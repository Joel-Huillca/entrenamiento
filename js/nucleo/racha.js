/* racha.js — los dias que entrenaste y cuantos llevas seguidos.

   Sin DOM, y sin depender de mas que del almacen y de las fechas, asi que
   entra en lo que se migra tal cual a otro lenguaje.

   La lista se guarda como fechas en texto y se corta en 500 dias: mas de ano y
   medio seguido es mas de lo que nadie necesita ver, y evita que el dato
   crezca sin tope en el telefono.

   Ojo con racha(): si hoy todavia no esta anotado, mira ayer antes de dar
   cero. Sin eso, a quien entrena de noche le apareceria la racha en cero toda
   la manana siguiente. */

import { LSget, LSset } from './almacen.js';
import { dayAgo } from './fechas.js';

function hist(){try{return JSON.parse(LSget("g.hist")||"[]")||[]}catch(e){return []}}
function marcaDia(d){var h=hist();if(h.indexOf(d)<0){h.push(d);if(h.length>500)h=h.slice(-500);LSset("g.hist",JSON.stringify(h))}}
function borraDia(d){var h=hist(),i=h.indexOf(d);if(i>=0){h.splice(i,1);LSset("g.hist",JSON.stringify(h))}}
/* dkey hacia exactamente lo mismo que isoDe de nucleo/fechas.js: era la
   quinta copia de convertir una fecha a texto. Ahora se usa isoDe. */
function racha(){
 var set={},n=0,i=0;hist().forEach(function(d){set[d]=1});
 if(!set[dayAgo(0)]){if(!set[dayAgo(1)])return 0;i=1}
 while(set[dayAgo(i)]){n++;i++}
 return n;
}
function mejorRacha(){
 var h=hist().slice().sort();if(!h.length)return 0;
 var best=1,run=1,i;
 for(i=1;i<h.length;i++){
  var a=new Date(h[i-1]+"T00:00:00"),b=new Date(h[i]+"T00:00:00");
  if(Math.round((b-a)/86400000)===1){run++;if(run>best)best=run}else run=1;
 }
 return best;
}

export { hist, marcaDia, borraDia, racha, mejorRacha };
