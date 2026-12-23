/* persona.js — lo que la app sabe de quien la usa, y lo que calcula con eso.

   Vive en nucleo/ porque no toca el DOM ni una vez: son datos y cuentas. Es
   parte de lo que se lleva tal cual si algun dia hay que migrar a otro
   lenguaje, y la prueba de modulos lo verifica.

   ONB se exporta como objeto y no como copia a proposito: las pantallas le
   escriben encima cuando la persona cambia su peso o su edad, y guardaOnb()
   lo persiste. Es el mismo objeto en todos lados.

   Las cifras llevan su fuente al lado porque son decisiones con respaldo y no
   numeros elegidos a ojo. */

import { LSget, LSset } from './almacen.js';

/* ejercicios propios del perfil */
function misEj(){try{return JSON.parse(LSget("g.mis")||"[]")||[]}catch(e){return []}}
function guardaMis(a){LSset("g.mis",JSON.stringify(a))}
/* ---------- datos de la persona (primeros pasos) ---------- */
var ONB=(function(){try{return JSON.parse(LSget("g.onb")||"null")||{}}catch(e){return {}}})();
function guardaOnb(){try{LSset("g.onb",JSON.stringify(ONB))}catch(e){}}
/* 1,6 a 2,2 g por kilo es el rango con respaldo para ganar musculo (Morton 2018). Usamos 1,9. */
function metaProt(){
 var kg=Number(ONB.peso)||0;
 if(!(kg>=30&&kg<=250))return 150;
 return Math.max(80,Math.min(220,Math.round(kg*1.9/5)*5));
}
function esMujer(){return ONB.sexo==="m"}
/* La edad si cambia cosas, y hasta ahora no cambiaba ninguna.
   - Menos de 18: la meta se muestra como referencia y no como deber. Contar
     gramos a esa edad es justo lo que la evidencia desaconseja.
   - 65 o mas: la misma cantidad rinde menos si va toda junta (resistencia
     anabolica). Lo que sirve es repartirla: unos 0,4 g por kilo en cada una
     de 3 comidas (Moore 2015; revision 2023 en Nutrients).
   La cifra diaria no cambia: 1,9 g por kilo sigue dentro del rango con
   respaldo a cualquier edad adulta. Lo que cambia es el consejo. */
function edadUso(){var e=Number(ONB.edad);return (e>=5&&e<=110)?e:0}
function avisoEdad(){
 var e=edadUso(); if(!e)return "";
 if(e<18)return "Tienes "+e+". A tu edad rinde mucho m\u00e1s comer variado y suficiente que contar gramos: toma la meta como referencia, no como obligaci\u00f3n. Si entrenas en serio, que la revise un nutricionista.";
 if(e>=65){
  var kgp=Number(ONB.peso)||0, pm=kgp?Math.round(kgp*0.4/5)*5:0;
  return "Desde los 65 el cuerpo responde menos a la prote\u00edna, as\u00ed que toda junta rinde menos. Rep\u00e1rtela en 3 comidas"+(pm?(" de unos "+pm+" g cada una"):"")+".";
 }
 return "";
}
/* Partir en el nivel mas alto a los 14 o a los 70 no es ambicion, es como se
   lesiona la gente. Solo es una sugerencia la primera vez: tu eleccion manda. */
function nivelSugerido(){var e=edadUso();return (e&&(e<16||e>=65))?1:2}
function usuarioNom(){return LSget("g.user")||""}

/* ---------- donde entrenas y a que nivel ----------
   No son datos del cuerpo, son preferencias, pero viven aqui porque juntas
   deciden que ejercicios te sirven y las mira medio proyecto.
   Van con funcion para cambiarlas y no se asignan desde fuera: a una variable
   importada no se le puede asignar, y el error que sale es silencioso. */
var LUGAR = LSget("g.lugar") || "equipo";
var NIVEL = +(LSget("g.nivel") || 2);
function ponLugar(v){
 LUGAR = (v === "casa") ? "casa" : "equipo";
 LSset("g.lugar", LUGAR);
 return LUGAR;
}
function ponNivel(v){
 var n = +v;
 /* Si viene basura queda en medio. Sin esto NIVEL seria NaN, y como toda
    comparacion con NaN da falso, no apareceria ni un ejercicio y sin ningun
    error a la vista. */
 NIVEL = (n >= 1 && n <= 3) ? n : 2;
 LSset("g.nivel", String(NIVEL));
 return NIVEL;
}

export { misEj, guardaMis, ONB, guardaOnb, metaProt, esMujer, edadUso, avisoEdad, nivelSugerido, usuarioNom,
         LUGAR, NIVEL, ponLugar, ponNivel };
