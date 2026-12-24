/* comida.js — la pantalla de Comida: lo que anotas, el agua, y las guias.

   Que hay aqui:
   - las claves donde se guarda el dia (proteina, lista, vasos)
   - el anillo de proteina y la lista de lo comido
   - las tarjetas de alimentos y el carrusel para agregar
   - los vasos de agua
   - las guias segun tu objetivo y el ejemplo de la semana
   - conectaComida(), que engancha todos los botones de esta pantalla

   Lo que NO esta aqui a proposito: el editor de un dia pasado del calendario,
   que toca comida, agua y sueno a la vez y por eso vive en app.js; y el
   cableado de sueno, que antes estaba mezclado con el de aqui dentro del mismo
   bloque anonimo.

   La regla de la app vale en toda esta pantalla: lo que se agrega se puede
   quitar. Cada alimento se saca de la lista, cada vaso se desmarca tocandolo
   de nuevo, y el dia entero se pone a cero. pruebas/comida.mjs lo revisa. */

import { S, LSget, LSset } from '../nucleo/almacen.js';
import { esc } from '../ui/escapa.js';
import { today } from '../nucleo/fechas.js';
import { metaProt, avisoEdad, ONB, esMujer } from '../nucleo/persona.js';
import { FOOD, MEALS } from '../datos/alimentos.js';
import { GUIAS, FRASES } from '../datos/textos.js';
import { INK, ILUS } from '../datos/dibujos.js';
import { celebra } from '../ui/avisos.js';
import { esActiva } from '../ui/pestanas.js';
import * as HOJAS from '../ui/hojas.js';

var DIETA=LSget("g.dieta")||"normal";
function pKey(){return "g.p."+today()}
function lKey(){return "g.plog."+today()}
function comLog(){try{return JSON.parse(S.g(lKey())||"[]")||[]}catch(e){return []}}
function comGuarda(l){S.s(lKey(),JSON.stringify(l));S.s(pKey(),l.reduce(function(a2,r){return a2+r[1]},0))}
function aKey(){return "g.agua."+today()}

function renderProt(){
 var meta=metaProt(),v=Number(S.g(pKey())||0),pct=Math.min(1,v/meta),C=2*Math.PI*34;
 var r=document.getElementById("dRing");
 if(r)r.innerHTML='<svg width="84" height="84"><circle cx="42" cy="42" r="34" stroke="var(--card2)" stroke-width="8" fill="none"/>'
  +'<circle cx="42" cy="42" r="34" stroke="var(--acc)" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-pct))+'"/></svg>'
  +'<i><b>'+v+'</b><span>de '+meta+' g</span></i>';
 if(r)r.setAttribute("role","button");
 try{
  var ae=document.getElementById("edadNota"), tx=avisoEdad();
  if(ae){ae.textContent=tx;ae.hidden=!tx}
 }catch(e){}
 var sub=document.getElementById("tSub");
 if(sub&&esActiva("comida"))sub.textContent=meta+" g de proteína al día";
 pintaTarjetas();
}
function pintaComido(){
 var box=document.getElementById("comidoBox");if(!box)return;
 var l=comLog(),h="",i;
 if(!l.length){box.innerHTML='<p class="nada" style="margin:2px">Todav\u00eda no has sumado nada hoy.</p>';return}
 for(i=0;i<l.length;i++){
  var d2=new Date(l[i][2]||Date.now());
  h+='<div class="cmrow"><b>'+esc(l[i][0])+'</b><span>'+(+l[i][1]||0)+' g</span>'
   +'<em>'+("0"+d2.getHours()).slice(-2)+":"+("0"+d2.getMinutes()).slice(-2)+'</em>'
   +'<button type="button" data-quita="'+i+'" aria-label="Quitar">&#10005;</button></div>';
 }
 box.innerHTML=h;
}

function renderAgua(){
 var n=Number(S.g(aKey())||0),h="",i;
 for(i=1;i<=8;i++)h+='<button type="button" class="'+(i<=n?"on":"")+'" data-v="'+i+'" aria-label="Vaso '+i+'"></button>';
 var c=document.getElementById("vasos");if(c)c.innerHTML=h;
 var t=document.getElementById("aTxt");if(t)t.textContent=n+" de 8";
}
function pintaTarjetas(){
 var car=document.getElementById("fcar");if(!car)return;
 var h="",hoy=Number(S.g(pKey())||0);
 FOOD[DIETA].forEach(function(f,i){
  h+='<article class="fc"><svg viewBox="0 0 120 120">'+(ILUS[f[0]]||"")+'</svg>'
   +'<div class="nm"><b>'+f[1]+'</b><span>'+f[2]+' g</span></div>'
   +'<p>'+f[3]+'</p><cite>'+f[4]+'</cite>'
   +'<button type="button" class="add" data-add="'+i+'">Sumar '+f[2]+' g</button></article>';
 });
 /* Al final, para lo que comiste y no esta en la lista. Dos campos y listo:
    si anotar cuesta, la gente deja de anotar y el registro miente. */
 h+='<article class="fc otro"><svg viewBox="0 0 120 120">'
  +'<circle cx="60" cy="60" r="38" fill="none" stroke="var(--acc)" stroke-width="4" stroke-dasharray="7 9" stroke-linecap="round" opacity=".7"/>'
  +'<path d="M60 42v36M42 60h36" stroke="var(--acc)" stroke-width="6" stroke-linecap="round"/></svg>'
  +'<div class="nm"><b>Otro alimento</b></div>'
  +'<p>Lo que comiste y no sale aqu&iacute;. Escr&iacute;belo y s&uacute;malo.</p>'
  +'<div class="otroIn"><input id="otroNm" type="text" maxlength="28" placeholder="Qu&eacute; comiste">'
  +'<input id="otroG" type="number" inputmode="numeric" min="1" max="200" placeholder="g"></div>'
  +'<p class="oerr" id="otroErr"></p>'
  +'<button type="button" class="add" data-otro="1">Sumar</button></article>';
 car.innerHTML=h;
}
/* El numero sube contando y el anillo lo sigue, en vez de saltar de golpe.
   Celebra el gesto de anotar, nunca la cifra. */
function animaProt(desde,hasta){
 var b=document.querySelector("#dRing i b");
 var cir=document.querySelector("#dRing svg circle:last-of-type");
 if(!b)return;
 var meta=metaProt(), C=2*Math.PI*34, t0=0, dur=520;
 b.classList.remove("sube"); void b.offsetWidth; b.classList.add("sube");
 function paso(t){
  if(!t0)t0=t;
  var k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3), v=desde+(hasta-desde)*e;
  b.textContent=Math.round(v);
  if(cir)cir.setAttribute("stroke-dashoffset", C*(1-Math.min(1,v/meta)));
  if(k<1)requestAnimationFrame(paso); else b.textContent=hasta;
 }
 requestAnimationFrame(paso);
}
/* Premio al LLEGAR a la proteina del dia, que es un piso: celebra haber
   comido suficiente, no haber comido poco. Esa direccion importa. Felicitar
   por quedarse bajo un numero es de lo que la evidencia advierte en apps de
   comida; empujar a cubrir lo que el musculo necesita es lo contrario. */
function premioProt(antes,ahora){
 var mp=metaProt();
 if(antes<mp&&ahora>=mp){
  setTimeout(function(){
   celebra("\u00a1Cubriste tu prote\u00edna!",mp+" g hoy. Eso es lo que repara el m\u00fasculo.","\ud83d\udcaa");
  },760);
 }
}
/* ---------- cableado de Comida ----------
   Antes esto y lo de sueno vivian juntos dentro de un mismo bloque anonimo de
   83 lineas, sin ninguna relacion entre si mas que haber crecido ahi. Separado
   por tema, cada pantalla se puede mover a su archivo sin arrastrar la otra. */
function conectaComida(){
 /* El anillo abre la lista de lo comido, y desde ahi se quita lo que entro
    por error. La hoja va por HOJAS, asi se cierra tambien con Escape y con el
    boton atras, como las otras siete. */
 var ring=document.getElementById("dRing");
 if(ring){
  ring.addEventListener("click",function(){pintaComido();HOJAS.abre("shComido")});
  HOJAS.conecta("shComido",{cerrarCon:["comidoX"]});
  var sh=document.getElementById("shComido");
  if(sh)sh.addEventListener("click",function(e){
   var q=e.target.closest&&e.target.closest("button[data-quita]");if(!q)return;
   var l=comLog();l.splice(Number(q.dataset.quita),1);comGuarda(l);
   pintaComido();renderProt();
  });
 }

 /* El carrusel: un solo escuchador para los dos botones. Antes habia dos
    escuchadores de click sobre el mismo elemento, uno por cada tipo. */
 var car=document.getElementById("fcar");
 if(car)car.addEventListener("click",function(e){
  var add=e.target.closest&&e.target.closest("button[data-add]");
  var otro=e.target.closest&&e.target.closest("button[data-otro]");
  if(!add&&!otro)return;
  var t,g;
  if(add){
   var f=FOOD[DIETA][Number(add.dataset.add)];
   t=f[1]; g=f[2];
  }else{
   /* "Otro": lo escribe la persona, asi que hay que revisarlo. */
   var nm=document.getElementById("otroNm"), gr=document.getElementById("otroG"),
       er=document.getElementById("otroErr");
   t=((nm&&nm.value)||"").trim();
   g=Math.round(Number((gr&&gr.value)||0));
   if(!t){if(er)er.textContent="Escribe qu\u00e9 comiste.";if(nm)nm.focus();return}
   if(!(g>=1&&g<=200)){if(er)er.textContent="Cu\u00e1ntos gramos de prote\u00edna, de 1 a 200.";if(gr)gr.focus();return}
   if(er)er.textContent="";
  }
  var b=add||otro;
  var antes=Number(S.g(pKey())||0);
  var l=comLog();l.push([t,g,Date.now()]);comGuarda(l);
  b.classList.add("hecho");b.textContent="Sumado";
  var ahora=Number(S.g(pKey())||0);
  animaProt(antes,ahora); premioProt(antes,ahora);
  try{navigator.vibrate&&navigator.vibrate(12)}catch(e2){}
  setTimeout(function(){renderProt()},900);
 });

 /* Los vasos de agua: tocar el que ya esta marcado lo desmarca, que es la
    regla general de la app. */
 var v=document.getElementById("vasos");
 if(v)v.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("button[data-v]");if(!b)return;
  var k=Number(b.dataset.v),cur=Number(S.g(aKey())||0),nv=(k<=cur?k-1:k);
  S.s(aKey(),nv);renderAgua();
  if(nv===8&&cur<8)celebra("\u00a18 vasos!","Dos litros. El cuerpo te lo agradece","&#128167;");
 });

 /* Borrar lo del dia. */
 var c0=document.getElementById("protCero");
 if(c0)c0.addEventListener("click",function(){S.s(lKey(),"[]");S.s(pKey(),0);S.s(aKey(),0);renderProt();renderAgua()});

 /* El selector de dieta cambia que alimentos se ofrecen. */
 var sd=document.getElementById("segDieta");
 if(sd)sd.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("button[data-d]");if(!b)return;
  DIETA=b.dataset.d;LSset("g.dieta",DIETA);
  var bs=this.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i]===b?"true":"false");
  pintaTarjetas();pintaComidas();
 });
 marcaDieta();
}

/* Deja el selector mostrando la dieta guardada. Separado porque tambien hay
   que llamarlo cuando la dieta cambia desde otro dispositivo. */
function marcaDieta(){
 var sd=document.getElementById("segDieta");
 if(!sd)return;
 var bs=sd.querySelectorAll("button"),i;
 for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.d===DIETA?"true":"false");
}

/* ---------- guias por objetivo y por persona ---------- */
/* GUIAS y FRASES se mudaron a datos/textos.js */
var GSEL=LSget("g.guia")||"masa";
/* Cambiar la guia pasa por aqui y no asignando GSEL desde fuera: a una
   variable importada no se le puede asignar y el error es mudo. */
function ponGuia(k){
 if(!k)return GSEL;
 GSEL=k; LSset("g.guia",GSEL); pintaGuia();
 return GSEL;
}
function pintaGuia(){
 var ch=document.getElementById("gchips"),bx=document.getElementById("guiaBox");
 if(!ch||!bx)return;
 var h="";
 GUIAS.forEach(function(g){h+='<button type="button" data-g="'+g[0]+'" aria-pressed="'+(g[0]===GSEL)+'">'+g[1]+'</button>'});
 ch.innerHTML=h;
 var g=GUIAS.filter(function(x){return x[0]===GSEL})[0]||GUIAS[0];
 /* Cada punto ya venia con su parte en negrita: esa es la cara del cuadro,
    y el resto es lo que se abre al tocar. No hay texto nuevo que mantener. */
 var li="";
 g[3].forEach(function(t,i){
  /* la cara del cuadro es la negrita, este donde este dentro del punto;
     adentro va el punto completo, con su negrita en su lugar */
  var m=t.match(/<b>([\s\S]*?)<\/b>/);
  var cara=m?m[1]:t.replace(/<[^>]+>/g,"").split(/[.:]/)[0];
  var resto=t;
  li+='<button type="button" class="gpt" data-p="'+i+'" aria-expanded="false">'
     +'<b>'+cara+'</b><span>'+resto+'</span></button>';
 });
 bx.innerHTML='<h4>'+g[1]+'</h4><p class="pq">'+g[2]
  +' <em>Toca cada punto para verlo completo.</em></p>'
  +'<div class="gpts">'+li+'</div><cite>'+g[4]+'</cite>';
}
(function(){
 var ch=document.getElementById("gchips");
 if(ch)ch.addEventListener("click",function(e){
  var b=e.target.closest("button[data-g]");if(!b)return;
  ponGuia(b.dataset.g);
 });
 /* uno abierto a la vez: si no, vuelve a ser el muro de texto */
 var bx=document.getElementById("guiaBox");
 if(bx)bx.addEventListener("click",function(e){
  var b=e.target.closest(".gpt");if(!b)return;
  var abierto=b.getAttribute("aria-expanded")==="true";
  bx.querySelectorAll(".gpt").forEach(function(o){o.setAttribute("aria-expanded","false")});
  b.setAttribute("aria-expanded",abierto?"false":"true");
 });
})();

/* ---------- lo que comes hoy ---------- */
function pintaComidas(){
 var mk=["dom","lun","mar","mie","jue","vie","sab"][new Date().getDay()];
 var m=MEALS[DIETA][mk],bat=(DIETA==="vegano"?"prote&iacute;na de arveja":"1 scoop");
 var box=document.getElementById("mealBox");if(!box)return;
 box.innerHTML='<div class="hh">Lo que comes hoy</div><div class="dl">'
  +'<div class="d"><b>1</b><span>Desayuno: '+(DIETA==="vegano"?"avena + "+bat+" + pl&aacute;tano":"3 huevos + 2 panes + 1 scoop en leche")+'</span><i>'+(DIETA==="vegano"?"33":"51")+' g</i></div>'
  +'<div class="d"><b>2</b><span>Almuerzo: '+m[0]+'</span><i>'+(DIETA==="vegano"?"20":"35")+' g</i></div>'
  +'<div class="d"><b>3</b><span>Media tarde: '+(DIETA==="vegano"?"pu&ntilde;ado de nueces + fruta":"yogur + man&iacute;, o una fruta")+'</span><i>'+(DIETA==="vegano"?"8":"15")+' g</i></div>'
  +'<div class="d"><b>4</b><span>Despu&eacute;s de entrenar: '+bat+' en agua</span><i>25 g</i></div>'
  +'<div class="d"><b>5</b><span>Cena: '+m[1]+'</span><i>'+(DIETA==="vegano"?"18":"25")+' g</i></div></div>';
}
renderProt();renderAgua();pintaGuia();pintaComidas();

/* ---------- progreso: frases, sueño, peso, semanas, récords ---------- */
(function(){
 var box=document.getElementById("fraseBox");if(!box)return;
 /* una distinta cada día; el que quiera más, la toca */
 var d=new Date(),dia=Math.floor((d-new Date(d.getFullYear(),0,0))/86400000);
 var n=(dia*7)%FRASES.length;
 function pinta(){box.innerHTML='<q>'+FRASES[n][0]+'</q><cite>'+FRASES[n][1]+'</cite>'}
 function otra(k){n=(n+k+FRASES.length)%FRASES.length;pinta()}
 var x0=0,dx=0,arr=false;
 box.addEventListener("touchstart",function(e){x0=e.touches[0].clientX;dx=0;arr=true},{passive:true});
 box.addEventListener("touchmove",function(e){if(arr)dx=e.touches[0].clientX-x0},{passive:true});
 box.addEventListener("touchend",function(){if(arr&&Math.abs(dx)>40)otra(dx<0?1:-1);arr=false});
 box.addEventListener("click",function(){otra(1)});
 pinta();
})();

export { GSEL, DIETA, ponGuia, conectaComida, pintaComido, pintaComidas, pintaGuia, renderAgua, renderProt };
