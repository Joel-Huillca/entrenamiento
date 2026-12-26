/* cuerpo.js - la pantalla Cuerpo: el atlas de musculos.

   Dos formas de ver lo mismo. El dibujo plano en SVG, que pesa poco y sale al
   instante, y el modelo 3D, que se baja aparte y tarda mas. Se puede cambiar
   de uno a otro y tocar un musculo en cualquiera de los dos.

   Al tocar un musculo salta a Mover con el selector filtrado por el. Esa es
   la unica dependencia hacia otra pantalla y va en un solo sentido. Para
   cambiar de pestaña avisa ("ir") en vez de llamar a nadie: quien manda las
   pestañas es app.js, y esta pantalla no tiene por que saberlo. */

import { EX } from '../datos/ejercicios.js';
import { MB, MUS, XMUS, A3DE } from '../datos/musculos.js';
import { A3, CHARID, CHARS, a3nom, loadChar, ponChar, ponPanMode } from '../motor3d/visor.js';
import { vB, ejActual as cur, filtraPorMusculo } from './mover.js';
import { anFill, anLight } from '../ui/mapa.js';
import { avisa } from '../nucleo/eventos.js';

/* ---------- mapa muscular ---------- */
var mchips=document.getElementById("mchips"),minfo=document.getElementById("minfo");
/* músculos que no se entrenan por separado pero que conviene reconocer */
/* XMUS se mudo a datos/musculos.js */
var CURM=null,ZOOM=false;
/* anFill, anBox, anView y anLight se mudaron a ui/mapa.js. */
/* El atlas 3D de la pestana Cuerpo se veia todo blanco por mucho que se
   tocara un musculo. No lo rompio ningun cambio reciente: nunca estuvo
   conectado. Los chips encendian la figura plana (anStage) y nadie le decia
   nada al modelo 3D, porque cada uno nombra los musculos a su manera: los
   chips usan nombres cortos (pecho, gluteo) y el atlas usa los nombres
   anatomicos de sus mallas. Esto es el puente que faltaba entre los dos. */
/* A3DE se mudo a datos/musculos.js */
function a3deChip(k){
 try{
  if(typeof A3==="undefined"||!A3.ready||!A3DE[k])return;
  A3.sel=null;            /* el grupo entero, no una sola malla */
  A3.setEx(A3DE[k],[]);
 }catch(e){}
}
/* El estado de "todavia no tocaste nada". La app arrancaba llamando a
   showMus("hombro"), asi que el Deltoides salia encendido sin que nadie lo
   eligiera: parecia un error porque lo era. Ahora arranca limpio e invita. */
export function sinMus(){
 CURM=null;
 try{var all=mchips.querySelectorAll("button"),i;
  for(i=0;i<all.length;i++)all[i].setAttribute("aria-pressed","false")}catch(e){}
 try{anLight("anStage",[])}catch(e){}
 var t=document.getElementById("anTag"); if(t)t.textContent="Toca un m\u00fasculo";
 var sb=document.getElementById("anSub"); if(sb)sb.textContent="Se enciende donde est\u00e1 en tu cuerpo";
 var nm=document.getElementById("a3nameC"); if(nm)nm.textContent="toca un m\u00fasculo";
 if(minfo)minfo.innerHTML='<p>Toca cualquier m\u00fasculo, en el cuerpo o en la lista, y te digo c\u00f3mo se llama y con qu\u00e9 ejercicios lo trabajas.</p>';
 try{if(window.A3&&A3.ready){A3.sel=null;A3.setEx([],[])}}catch(e){}
}
export function showMus(k){
 var m=MB[k]||XMUS[k]; if(!m)return;
 /* Tocar el que ya esta encendido lo apaga. Antes se podia elegir pero no
    deselegir, y de paso esta es la forma natural de volver a ver el barrido
    sin agregar ningun boton. */
 if(CURM===k){sinMus();barrido(true);return}
 var all=mchips.querySelectorAll("button");
 for(var i=0;i<all.length;i++)all[i].setAttribute("aria-pressed",all[i].dataset.k===k?"true":"false");
 CURM=k; anLight("anStage",[k],true); a3deChip(k);
 document.getElementById("anTag").textContent=m.n.split(" (")[0];
 document.getElementById("anSub").textContent=m.w;
 minfo.innerHTML='<p>'+m.d+'</p>'
  +'<p class="doit"><b>Lo entrenas con:</b> '+m.e+'</p><p class="doit">'+m.why+'</p>'
  +(MB[k]?'<button class="jump" type="button" data-jump="'+k+'">Ver los ejercicios de este músculo &rarr;</button>':'');
 var jb=minfo.querySelector("[data-jump]");
 if(jb)jb.addEventListener("click",function(){
  avisa("ir","mover");
  if(typeof filtraPorMusculo==="function")filtraPorMusculo(k);
 });
}
MUS.forEach(function(m){var b=document.createElement("button");b.type="button";b.textContent=m.n.split(" (")[0];
 b.dataset.k=m.k;b.setAttribute("aria-pressed","false");
 b.addEventListener("click",function(){showMus(m.k)});mchips.appendChild(b)});
anFill();
document.getElementById("anStage").addEventListener("click",function(ev){
 var g=ev.target.getAttribute?ev.target:null; if(!g)return;
 var k=g.getAttribute("data-m"), n=g.getAttribute("data-n");
 if(k){showMus(k);return}
 if(n){CURM=null;anLight("anStage",[]);
  document.getElementById("anTag").textContent=n.charAt(0).toUpperCase()+n.slice(1);
  document.getElementById("anSub").textContent="Esta parte no se entrena por separado";
  minfo.innerHTML='<p>Es parte del cuerpo, pero no lleva un ejercicio propio en tu rutina. Toca un músculo encendido para ver el suyo.</p>'}
});
/* pellizcar para acercar, sin botones */
function pinchZoom(host){
 var sc=1,tx=0,ty=0,d0=0,s0=1,mode=0,lx=0,ly=0,el=host;
 function target(){return el.querySelector("svg")}
 function apply(){var t=target();if(t)t.style.transform="translate("+tx.toFixed(1)+"px,"+ty.toFixed(1)+"px) scale("+sc.toFixed(3)+")"}
 function gap(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
 el.addEventListener("touchstart",function(e){
  if(e.touches.length===2){mode=2;d0=gap(e.touches);s0=sc;e.preventDefault()}
  else if(e.touches.length===1&&sc>1.03){mode=1;lx=e.touches[0].clientX;ly=e.touches[0].clientY}
  else mode=0},{passive:false});
 el.addEventListener("touchmove",function(e){
  if(mode===2&&e.touches.length===2){e.preventDefault();
   sc=Math.max(1,Math.min(5,s0*gap(e.touches)/d0));
   if(sc<=1.01){tx=0;ty=0}
   apply()}
  else if(mode===1&&e.touches.length===1){e.preventDefault();
   var lim=160*(sc-1);
   tx=Math.max(-lim,Math.min(lim,tx+(e.touches[0].clientX-lx)));
   ty=Math.max(-lim,Math.min(lim,ty+(e.touches[0].clientY-ly)));
   lx=e.touches[0].clientX;ly=e.touches[0].clientY;apply()}},{passive:false});
 el.addEventListener("touchend",function(e){if(e.touches.length===0)mode=0});
 el.addEventListener("dblclick",function(){sc=1;tx=0;ty=0;apply()});
 el.addEventListener("wheel",function(e){e.preventDefault();
  sc=Math.max(1,Math.min(5,sc*(e.deltaY<0?1.14:0.88)));if(sc<=1.01){tx=0;ty=0}apply()},{passive:false});
}
["anF","anB","amF","amB"].forEach(function(id){
 var e=document.getElementById(id); if(e){e.classList.add("anpz");pinchZoom(e)}});



/* Los filtros y los ejercicios propios se mudaron a pantallas/mover.js. */
/* El escaner de entrada: un aro de luz que baja encendiendo los musculos.
   Lo hace el visor (A3.escaner); aqui solo se dispara y se corta en cuanto
   la persona toca, porque si ya esta tocando ya entendio la invitacion. */
function barrido(forzar){
 if(!window.A3||!A3.ready||!A3.escaner)return;
 /* Saltar a Hoy y volver no tiene por que repetir la animacion: a los pocos
    segundos ya cansa. Apagar el musculo a proposito si la repite, porque ahi
    la persona la esta pidiendo. */
 if(!forzar&&barrido.ultimo&&Date.now()-barrido.ultimo<20000)return;
 /* Se espera a que el cuerpo termine de fundirse. Si arrancara antes, la
    fundida por tandas estaria escondiendo mallas mientras el escaner las
    enciende, y ademas el escaner correria con 1281 llamadas de dibujo. */
 if(A3._fundiendo||!A3.fusiones.length){
  if(barrido.intentos===undefined)barrido.intentos=0;
  /* el reintento pasa forzar: si volviera a pasar por el guardia de arriba
     se bloquearia a si mismo y el barrido no saldria nunca */
  if(barrido.intentos++<40){setTimeout(function(){barrido(true)},120);return}
 }
 barrido.intentos=0;
 barrido.ultimo=Date.now();   /* se marca recien cuando de verdad arranca */
 var w=document.querySelector(".a3wrap.a3cu");
 if(w){
  w.classList.add("escaneando");
  setTimeout(function(){w.classList.remove("escaneando")},2800);
  w.addEventListener("pointerdown",function corta(){
   try{A3.paraEscaner()}catch(e){}
   w.classList.remove("escaneando");
   w.removeEventListener("pointerdown",corta);
  });
 }
 try{A3.escaner()}catch(e){}
}

/* ---------- el atlas 3D también vive en el módulo Cuerpo ---------- */
export function a3cuerpo(){
 var host=document.getElementById("a3cuerpo"); if(!host)return;
 A3.init(document.getElementById("a3host")||host);
 function pegar(){
  if(A3.ren&&A3.ren.domElement.parentNode!==host)host.appendChild(A3.ren.domElement);
  A3.onName=function(n){
   var el=document.getElementById("a3nameC"); if(el)el.textContent=n;
   var t=document.getElementById("anTag"); if(t)t.textContent=n;
   var sb=document.getElementById("anSub");
   if(sb){
    var ej=[]; try{EX.forEach(function(e){
      if(ej.length<3&&(e.p||[]).some(function(x){return a3nom(x).toLowerCase()===n.toLowerCase()}))ej.push(e.n)})}catch(err){}
    sb.textContent = ej.length ? ("Lo entrenas con: "+ej.join(" · ")) : "Toca otro músculo para verlo encendido";
   }
  };
  /* Antes esto apagaba todo al entrar, asi que la pestana siempre arrancaba
     en blanco aunque hubiera un musculo elegido abajo. */
  if(typeof CURM!=="undefined"&&CURM&&A3DE&&A3DE[CURM])a3deChip(CURM); else A3.setEx([],[]);
  setTimeout(function(){
   A3.resize();A3.draw();
   /* Sin nada elegido, una banda baja por el cuerpo: se entiende de un
      vistazo que se puede tocar, sin tener que leer un cartel. */
   if(!CURM)barrido();
  },30);
 }
 if(!A3.ready)A3.load(function(){var l=document.getElementById("a3load");if(l)l.remove();pegar()});
 else pegar();
}
(function(){
 var box=document.getElementById("a3viewsC"); if(!box)return;
 [["Frente",0],["3/4",35],["Lado",90],["Espalda",180]].forEach(function(o,i){
  var b=document.createElement("button");b.type="button";b.textContent=o[0];
  b.setAttribute("aria-pressed",i===0?"true":"false");
  b.addEventListener("click",function(){
   var all=box.querySelectorAll("button"),j;
   for(j=0;j<all.length;j++)all[j].setAttribute("aria-pressed","false");
   b.setAttribute("aria-pressed","true"); A3.view(o[1])});
  box.appendChild(b)});
 var c=document.createElement("button");c.type="button";c.textContent="Centrar";
 c.addEventListener("click",function(){A3.center()});box.appendChild(c);
})();
/* ---------- arranque del atlas anatómico ---------- */
function a3open(){
 var host=document.getElementById("a3host");if(!host)return;
 A3.init(host);
 A3.onName=function(n){var el=document.getElementById("a3name");if(el)el.textContent=n};
 if(!A3.ready){ A3.load(function(){
   var l=document.getElementById("a3load"); if(l)l.remove();
   a3sync(); }); }
 else { setTimeout(function(){A3.resize();A3.draw()},20); a3sync(); }
}
function a3sync(){ var e=cur; if(e&&e.p)A3.setEx(e.p,e.s); setTimeout(function(){A3.resize();A3.draw()},20) }
(function(){
 var box=document.getElementById("a3views"); if(!box)return;
 [["Frente",0],["3/4",35],["Lado",90],["Espalda",180]].forEach(function(o,i){
  var b=document.createElement("button");b.type="button";b.textContent=o[0];
  b.setAttribute("aria-pressed",i===0?"true":"false");
  b.addEventListener("click",function(){
   var all=box.querySelectorAll("button"),j;
   for(j=0;j<all.length;j++)all[j].setAttribute("aria-pressed","false");
   b.setAttribute("aria-pressed","true"); A3.view(o[1])});
  box.appendChild(b)});
 var c=document.createElement("button");c.type="button";c.textContent="Centrar";
 c.addEventListener("click",function(){A3.center()});box.appendChild(c);
})();
/* ---------- un solo cuadro: 3D o músculos ---------- */
(function(){
 var stage=document.getElementById("stage"),hero=document.getElementById("heroB"),
     pane=document.getElementById("anPane"),seg=document.getElementById("segVw");
 function show(v){
  var d3=(v==="3d");
  hero.hidden=!d3; pane.hidden=d3;
  var bs=seg.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.v===v?"true":"false");
  if(d3)setTimeout(function(){vB.resize();vB.draw()},20);
  else a3open();
 }
 window.__show=show;
 seg.addEventListener("click",function(e){var v=e.target.dataset&&e.target.dataset.v;if(v)show(v)});
 document.getElementById("tFull").addEventListener("click",function(){
  var on=!stage.classList.contains("full");
  document.body.classList.toggle("fullon",on);
  stage.classList.toggle("full",on);
  document.body.style.overflow=on?"hidden":"";
  var t=document.getElementById("tFull");
  t.setAttribute("aria-pressed",on?"true":"false");
  t.innerHTML=on?"&#10005;":"&#9974;";
  setTimeout(function(){
    if(!hero.hidden){vB.resize();vB.draw()}
    if(!pane.hidden&&window.A3&&A3.ready){A3.resize();A3.draw()}
  },70);});
 var mv=document.getElementById("tMove");
 mv.addEventListener("click",function(){
  var on=mv.getAttribute("aria-pressed")!=="true";
  mv.setAttribute("aria-pressed",on?"true":"false");
  ponPanMode(on);
  document.body.classList.toggle("panon",on);
  var h=document.getElementById("hint3d");
  if(h)h.textContent=on?"arrastra para mover el modelo":"gira · pellizca para acercar"});
})();

(function(){
 var row=document.getElementById("charRow");
 function mark(){var bs=row.querySelectorAll("button");
  for(var i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.c===CHARID?"true":"false")}
 window.__charPinta=mark;
 CHARS.forEach(function(c){
  var b=document.createElement("button");b.type="button";b.textContent=c[1];b.dataset.c=c[0];
  b.addEventListener("click",function(){
   if(CHARID===c[0])return;
   ponChar(c[0]);
   try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e){}
   mark();
   var bs=row.querySelectorAll("button");for(var i=0;i<bs.length;i++)bs[i].disabled=true;
   loadChar(CHARID,function(){
    for(var i=0;i<bs.length;i++)bs[i].disabled=false;
    vB.draw();
   });
  });
  row.appendChild(b)});
 mark();
})();

