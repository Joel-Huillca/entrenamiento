/* mover.js - la pantalla Mover: el visor del movimiento y el selector.

   Aqui vive el ejercicio que estas mirando, el visor que lo reproduce, el
   selector con su buscador y los filtros (donde entrenas, a que nivel, que
   implementos tienes, cuales marcaste favoritos) y tus ejercicios propios.

   La pantalla Cuerpo tira de aqui: al tocar un musculo en el dibujo salta a
   Mover con el selector ya filtrado. La dependencia va en un solo sentido,
   Cuerpo -> Mover, nunca al reves. Lo que rompia ese circulo era anLight, que
   es dibujo y se fue a ui/mapa.js. */

import { LSget, LSset, PERFILES, perfilActual, cambiaPerfil } from '../nucleo/almacen.js';
import { ONB, guardaOnb, misEj, guardaMis, JAULA, LUGAR, NIVEL, ponJaula, ponLugar,
         ponNivel } from '../nucleo/persona.js';
import { EX, EST, EXBY, EQ_NOM } from '../datos/ejercicios.js';
import { MB } from '../datos/musculos.js';
import { APOSE } from '../datos/plan.js';
import { A3, CFG, P2, Viewer, views } from '../motor3d/visor.js';
import { AN, anLight } from '../ui/mapa.js';
import { kg } from '../ui/numeros.js';
import { ponGuia } from './comida.js';
import { esActiva } from '../ui/pestanas.js';

/* ---------- visor de movimientos ---------- */

export var vB=new Viewer(document.getElementById("heroB"));views(document.getElementById("vwB"),vB);
var picker=document.getElementById("picker"),exi=document.getElementById("exi2"),
    scrub=document.getElementById("scrub"),playB=document.getElementById("play"),cur=EX[0],playing=true;
/* El ejercicio que estas mirando. Se exporta como ejActual y no como cur
   porque "cur" es un nombre que medio proyecto usa para variables locales:
   exportandolo asi, cualquier archivo con un var cur parecia estar usando
   este. Lo cambia setEx() y quien lo importa ve el valor al dia. */
export { cur as ejActual };
/* MB ya se construye en datos/musculos.js: aqui estaba repetido identico */
/* sinPintar: deja el ejercicio elegido y toda la ficha escrita, pero no
   dibuja. Al arrancar la app se usa asi, porque dibujar es lo que construye
   la escena 3D entera y al abrir no estas mirando el visor: estas en el
   portal o en Hoy. El dibujo ocurre cuando abres la pestana Mover. */
export function setEx(e,sinPintar){
 cur=e;vB.hot=e.m;
 var all=picker.querySelectorAll("button");
 for(var i=0;i<all.length;i++)all[i].setAttribute("aria-pressed",all[i].dataset.i===e.id?"true":"false");
 var cf=CFG[e.id]||{};vB.rack=cf.r||e.rk||null;
 document.getElementById("hnB").textContent=e.n;
 document.getElementById("hwB").textContent=e.m.map(function(k){return MB[k].n.split(" (")[0]}).join(" \u00b7 ");
 exi.innerHTML='<div class="works">'
  +e.m.map(function(k){return "<span>"+MB[k].n.split(" (")[0]+"</span>"}).join("")+'</div>'
  +'<p class="cue2">'+e.cue+'</p><div class="err2"><b>Error típico:</b> '+e.err+'</div>'
  +(cf.k?'<div class="rk"><b>En el soporte:</b> '+cf.k+'</div>':'')
  +(cf.w?'<div class="rk"><b>Peso para empezar:</b> '+cf.w+'</div>':'');
  scrub.disabled=!!e.hold;
 anLight("anMov",e.m);
 if(A3&&A3.ready&&e.p)A3.setEx(e.p,e.s);

 document.getElementById("anWork").innerHTML=
  e.m.map(function(k){return "<span>"+MB[k].n.split(" (")[0]+"</span>"}).join("");
 APAIR=APOSE[e.id]||[{},{}];
 /* Para pruebas/poses.mjs: que ejercicio esta abierto y si es de aguantar.
    Solo se llena si alguien encendio la sonda; en uso normal no existe. */
 try{if(window.__probe)window.__ej={id:e.id,hold:!!e.hold,root:e.root||"stand"}}catch(_e){}
 vB.setView((e.root==="lie"||e.root==="prone")?-62:-26);
 var b=picker.querySelector('[data-i="'+e.id+'"]');if(b&&b.scrollIntoView)b.scrollIntoView({block:"nearest"});
 if(sinPintar)return;
 frame(e.hold?1:0);
}
var APAIR=[{},{}],anMovEl=null;
export function frame(t){
 vB.pose=P2(cur,t);vB.draw();scrub.value=Math.round(t*1000);
 if(!anMovEl)anMovEl=document.getElementById("anMov");
 if(anMovEl)AN.setPose(anMovEl,AN.mix(APAIR[0],APAIR[1],t));
}
/* El boton "ver los ejercicios de este musculo" saltaba a Mover y abria UN
   ejercicio. Desde fuera eso no se distingue de no haber hecho nada: la lista
   seguia mostrandolos todos, asi que parecia que el filtro no existia.
   Ahora la lista se achica de verdad y arriba sale de que musculo es, con
   su manera de salir. */
var FILTM=null;
function pintaPicker(){
 picker.innerHTML="";
 var vistos=0;
 EX.forEach(function(e){
  if(FILTM&&e.m.indexOf(FILTM)<0)return;
  vistos++;
  var b=document.createElement("button");b.type="button";b.textContent=e.n;
  b.dataset.i=e.id;b.setAttribute("aria-pressed",(cur&&cur.id===e.id)?"true":"false");
  b.addEventListener("click",function(){setEx(e)});
  picker.appendChild(b);
 });
 var av=document.getElementById("filtroMus");
 if(av){
  if(FILTM&&MB[FILTM]){
   av.hidden=false;
   av.innerHTML='<span>Solo <b>'+MB[FILTM].n.split(" (")[0]+'</b> \u00b7 '
    +vistos+(vistos===1?" ejercicio":" ejercicios")+'</span>'
    +'<button type="button" id="filtroX">ver todos</button>';
   var fx=document.getElementById("filtroX");
   if(fx)fx.addEventListener("click",function(){FILTM=null;pintaPicker()});
  }else av.hidden=true;
 }
 return vistos;
}
export function filtraPorMusculo(k){
 FILTM=k;
 var n=pintaPicker();
 if(!n){FILTM=null;pintaPicker();return 0}
 /* abre el primero del filtro, que es lo que la persona vino a ver */
 for(var i=0;i<EX.length;i++)if(EX[i].m.indexOf(k)>=0){setEx(EX[i]);break}
 try{picker.scrollTop=0;picker.scrollLeft=0}catch(e){}
 return n;
}
/* El selector NO se pinta al cargar el modulo. app.js completa el catalogo de
   ejercicios despues de que corren los imports (los del atlas y los tuyos
   propios se agregan ahi), asi que pintar aqui dejaba el selector con los 17
   de base en vez de los 64. app.js llama a arrancaMover() cuando el catalogo
   ya esta entero. */
export function arrancaMover(){ pintaPicker(); }
scrub.addEventListener("input",function(){playing=false;playB.innerHTML="&#9654;";frame(scrub.value/1000)});
playB.addEventListener("click",function(){if(cur.hold)return;playing=!playing;playB.innerHTML=playing?"&#10074;&#10074;":"&#9654;"});

/* ---------- con jaula / solo mancuernas ---------- */
(function(){
 var box=document.getElementById("rkOpts"); if(!box)return;
 function pinta(){var bs=box.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",(bs[i].dataset.rk==="1")===JAULA?"true":"false")}
 pinta();
 box.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("button"); if(!b||!b.dataset.rk)return;
  ponJaula(b.dataset.rk==="1");
  pinta();
  if(typeof cur!=="undefined"&&cur)setEx(cur);
 });
})();

/* la pista del visor se apaga sola para no taparse con el título */
(function(){var h=document.getElementById("hint3d"); if(!h)return;
 var t=setTimeout(function(){h.classList.add("ido")},4200);
 ["pointerdown","wheel","touchstart"].forEach(function(ev){
  document.addEventListener(ev,function(){clearTimeout(t);h.classList.add("ido")},{once:true,passive:true})});
})();


/* ---------- dónde entrenas y a qué nivel ---------- */
/* ---------- favoritos: se marcan manteniendo apretado, sin botones a la vista ---------- */
var FAV=(function(){try{var a=JSON.parse(LSget("g.fav")||"[]");return Array.isArray(a)?a:[]}catch(e){return []}})();
function esFav(id){return FAV.indexOf(id)>=0}
function pintaFav(){
 var ps=document.querySelectorAll("#picker button"),i;
 for(i=0;i<ps.length;i++)ps[i].classList.toggle("fav",esFav(ps[i].dataset.i));
 var ch=document.querySelector("#estRow button[data-e='fav']");
 if(ch)ch.style.display=FAV.length?"":"none";
 var tip=document.getElementById("favTip");
 if(tip)tip.textContent=FAV.length
   ? (FAV.length===1?"1 favorito. Mantén apretado para quitarlo o marcar otro."
                    :FAV.length+" favoritos. Mantén apretado para quitar o marcar otro.")
   : "Mantén apretado un ejercicio para dejarlo en favoritos.";
}
function cambiaFav(id){
 if(!id)return;
 var i=FAV.indexOf(id);
 if(i>=0)FAV.splice(i,1); else FAV.push(id);
 if(FAV.length>60)FAV=FAV.slice(-60);
 LSset("g.fav",JSON.stringify(FAV));
 try{navigator.vibrate&&navigator.vibrate(13)}catch(e){}
 pintaFav();
}

/* ---------- lo que tienes: si no lo tienes, no te lo muestro ---------- */
/* EQ_NOM se mudo a datos/ejercicios.js */
var EQUIPO=(function(){try{var o=JSON.parse(LSget("g.equipo")||"null");
  return (o&&typeof o==="object")?o:null}catch(e){return null}})();
export function tengo(est){
 if(!est||est==="piso")return true;
 if(!EQUIPO)return true;        /* mientras no toques nada, se ve todo */
 return EQUIPO[est]!==false;
}
/* LUGAR y NIVEL se mudaron a nucleo/persona.js, con ponLugar() y ponNivel(). */
var NIVNOTA={
 1:"Para partir de cero. La OMS recomienda empezar con poco y subir de a poco: 1 a 2 series de 8 a 12 repeticiones, 2 días a la semana.",
 2:"El punto en que la mayoría avanza: 2 a 3 series de 8 a 12 repeticiones, 3 días a la semana, más 150 minutos de caminata o cardio repartidos en la semana.",
 3:"Todo el catálogo, sin filtro. 3 series o más, trabajando cerca del fallo, con 3 o más días de fuerza a la semana."};
export function filtraNivel(){
 var ps=document.querySelectorAll("#picker button"),i,vis=0;
 for(i=0;i<ps.length;i++){
  var e=EXBY[ps[i].dataset.i]; if(!e){continue}
  var esCasa=!!e.casa, mio=!!e.mio;
  var okLugar = mio || (LUGAR==="casa" ? esCasa : (!esCasa && tengo(e.est)));
  var okNivel = mio || ((e.niv||2)<=NIVEL);
  ps[i].dataset.fuera = (okLugar&&okNivel)?"":"1";
  if(okLugar&&okNivel)vis++;
 }
 if(window.__filtraEst){var a=document.querySelector("#estRow button[aria-pressed='true']");
  window.__filtraEst(a?a.dataset.e:"todo")}
 return vis;
}
(function(){
 var lb=document.getElementById("lugarOpts"), nb=document.getElementById("nivelOpts"), nn=document.getElementById("nivNota");
 function pinta(){
  if(lb)lb.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.l===LUGAR?"true":"false")});
  if(nb)nb.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",+b.dataset.v===NIVEL?"true":"false")});
  if(nn)nn.textContent=NIVNOTA[NIVEL]||"";
 }
 if(lb)lb.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");
  if(!b||!b.dataset.l)return; ponLugar(b.dataset.l); pinta();
  try{window.__pintaEquipo&&window.__pintaEquipo()}catch(e2){}
  filtraNivel(); saltaSiOculto()});
 if(nb)nb.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");
  if(!b||!b.dataset.v)return; ponNivel(b.dataset.v); pinta(); filtraNivel(); saltaSiOculto()});

 /* El objetivo se elegia una sola vez al entrar y despues quedaba preso.
    Las metas cambian: se cambia aqui, como todo lo demas. Y cambiarlo mueve
    algo de verdad, la guia de comida, en vez de quedar de adorno. */
 var ob=document.getElementById("objOpts"), on2=document.getElementById("objNota");
 var OBJNOTA={masa:"La gu\u00eda de comida se pone en Subir masa.",
              peso:"La gu\u00eda de comida se pone en Bajar grasa.",
              tono:"Sin cambios en la comida: tonificar es entrenar fuerte y comer parejo.",
              fuerza:"Sin cambios en la comida: la fuerza se trabaja con series cortas y pesadas."};
 function pintaObj(){
  if(ob)ob.querySelectorAll("button").forEach(function(b){
   b.setAttribute("aria-pressed",b.dataset.o===(ONB.obj||"")?"true":"false")});
  if(on2)on2.textContent=ONB.obj?(OBJNOTA[ONB.obj]||""):"Elige para qu\u00e9 entrenas. Puedes cambiarlo cuando quieras.";
 }
 if(ob)ob.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("button");
  if(!b||!b.dataset.o)return;
  ONB.obj=b.dataset.o; guardaOnb(); pintaObj();
  if(b.dataset.o==="masa"||b.dataset.o==="peso"){
   try{ponGuia(b.dataset.o)}catch(e2){}
  }
 });
 pintaObj();
 window.pintaObjetivo=pintaObj;
 pinta();
})();
function saltaSiOculto(){
 try{
  var b=document.querySelector("#picker button[data-i='"+(cur&&cur.id)+"']");
  if(b&&b.dataset.fuera!=="1")return;
  var v=document.querySelector("#picker button:not([data-fuera='1'])");
  if(v)v.click();
 }catch(e){}
}
/* ---------- filtro por estación en el selector ---------- */
(function(){
 var row=document.getElementById("estRow"); if(!row)return;
 var ORD=["todo","fav","pa","pb","dom","bar","mn","pal","piso","liga"];
 var NOM={todo:"Todos",fav:"\u2605 Favoritos",pa:"Polea alta",pb:"Polea baja",dom:"Dominadas",bar:"Barra",mn:"Mancuernas",pal:"Palanca",piso:"Piso",liga:"Ligas"};
 var hay={}; EX.forEach(function(e){if(e.est)hay[e.est]=1});
 function filtra(k){
  var bs=row.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.e===k?"true":"false");
  var ps=document.querySelectorAll("#picker button");
  for(i=0;i<ps.length;i++){var e=EXBY[ps[i].dataset.i];
   var fuera = ps[i].dataset.fuera==="1";
   var pasa = (k==="todo") || (k==="fav" ? esFav(ps[i].dataset.i) : (e&&e.est===k));
   ps[i].classList.toggle("vacio", fuera || !pasa)}
 }
 ORD.forEach(function(k){
  if(k!=="todo"&&k!=="fav"&&!hay[k])return;
  var b=document.createElement("button");b.type="button";b.textContent=NOM[k];b.dataset.e=k;
  b.setAttribute("aria-pressed",k==="todo"?"true":"false");
  b.addEventListener("click",function(){filtra(k)});
  row.appendChild(b)});
 window.__filtraEst=filtra;
 pintaFav();
})();

/* ---------- el cuadro de lo que tienes, en Ajustes ---------- */
(function(){
 var g=document.getElementById("eqGrid"), nota=document.getElementById("eqNota"),
     lab=document.getElementById("eqLab");
 if(!g)return;
 var hay={}; EX.forEach(function(e){if(e.est&&e.est!=="piso"&&!e.casa)hay[e.est]=1});
 var orden=["bar","mn","dom","pa","pb","liga","pal"].filter(function(k){return hay[k]});
 function cuantos(){
  var n=0;
  EX.forEach(function(e){
   if(e.casa||e.mio)return;
   if((e.niv||2)>NIVEL)return;
   if(tengo(e.est))n++;
  });
  return n;
 }
 function pinta(){
  var ve = (LUGAR==="equipo");
  g.style.display   = ve?"":"none";
  lab.style.display = ve?"":"none";
  nota.style.display= ve?"":"none";
  if(!ve)return;
  g.innerHTML=orden.map(function(k){
   return '<button type="button" data-q="'+k+'" aria-pressed="'+(tengo(k)?"true":"false")+'">'
    +'<i>✓</i>'+EQ_NOM[k]+'</button>';
  }).join("");
  var n=cuantos();
  nota.textContent="Desmarca lo que no tienes y esos ejercicios dejan de aparecer. "
   +(n?("Con lo marcado te quedan "+n+" ejercicios."):"Marca algo o no te queda ninguno.");
 }
 g.addEventListener("click",function(ev){
  var b=ev.target.closest&&ev.target.closest("button[data-q]"); if(!b)return;
  if(!EQUIPO){EQUIPO={};orden.forEach(function(k){EQUIPO[k]=true})}
  var k=b.dataset.q;
  EQUIPO[k]=!(EQUIPO[k]!==false);
  LSset("g.equipo",JSON.stringify(EQUIPO));
  pinta(); filtraNivel(); saltaSiOculto();
 });
 window.__pintaEquipo=pinta;
 pinta();
})();

/* ---------- mantener apretado un ejercicio para marcarlo favorito ---------- */
(function(){
 var pk=document.getElementById("picker"); if(!pk)return;
 var t=0, largo=false, cual=null;
 pk.addEventListener("pointerdown",function(ev){
  var b=ev.target.closest&&ev.target.closest("button[data-i]"); if(!b)return;
  cual=b.dataset.i; largo=false;
  clearTimeout(t);
  t=setTimeout(function(){largo=true;cambiaFav(cual)},480);
 });
 function suelta(){clearTimeout(t)}
 pk.addEventListener("pointerup",suelta);
 pk.addEventListener("pointercancel",suelta);
 pk.addEventListener("pointerleave",suelta);
 /* si fue apretón largo, el toque no debe además cambiar de ejercicio */
 pk.addEventListener("click",function(ev){
  if(largo){largo=false;ev.stopPropagation();ev.preventDefault()}
 },true);
})();

/* el visor se mide solo: ocupa lo que sobra en cada celular */
(function(){
 /* el visor manda: se queda grande y lo demás baja con el scroll */
 function mide(){
  var pane=document.getElementById("p-mover");
  if(!pane||!pane.classList.contains("on"))return;
  var vh=(window.visualViewport?visualViewport.height:innerHeight);
  var act=Math.max(300,Math.min(620,Math.round(vh*0.50)));
  document.documentElement.style.setProperty("--visorh",act+"px");
  try{if(!document.getElementById("heroB").hidden){vB.resize();vB.draw()}}catch(e){}
  try{if(window.A3&&A3.ready){A3.resize();A3.draw()}}catch(e){}
 }
 window.__mide=mide;
 addEventListener("resize",mide);
 if(window.visualViewport)visualViewport.addEventListener("resize",mide);
 setTimeout(mide,180); setTimeout(mide,900);
})();

/* ---------- perfiles y ejercicios propios ---------- */
(function(){
 var MUSOP=[["pecho","Pecho"],["dorsal","Dorsal"],["hombro","Hombro"],["biceps","Bíceps"],
   ["triceps","Tríceps"],["trapecio","Trapecio"],["abdomen","Abdomen"],["cuadriceps","Cuádriceps"],
   ["isquios","Isquios"],["gluteo","Glúteo"],["gemelo","Gemelo"]];
 var ATL={pecho:["Clavicular head of pectoralis major muscle","Sternocostal head of pectoralis major muscle","(Abdominal part of pectoralis major muscle)"],
  dorsal:["Latissimus dorsi muscle","Teres major muscle"],
  hombro:["Clavicular part of deltoid muscle","Acromial part of deltoid muscle","Scapular spinal part of deltoid muscle"],
  biceps:["Long head of biceps brachii","Short head of biceps brachii","Brachialis muscle"],
  triceps:["Long head of triceps brachii","Lateral head of triceps brachii","Medial head of triceps brachii"],
  trapecio:["Descending part of trapezius muscle","Transverse part of trapezius muscle","Ascending part of trapezius muscle"],
  abdomen:["Rectus abdominis muscle","External abdominal oblique muscle","Transversus abdominis muscle"],
  cuadriceps:["Rectus femoris muscle","Vastus lateralis muscle","Vastus medialis muscle"],
  isquios:["Long head of biceps femoris","Semitendinosus muscle","Semimembranosus muscle"],
  gluteo:["Gluteus maximus muscle","Gluteus medius muscle"],
  gemelo:["Medial head of gastrocnemius","Lateral head of gastrocnemius","Soleus muscle"]};
 var sel={};
 function pintaPerfiles(){
  var box=document.getElementById("pfOpts"); if(!box)return;
  box.innerHTML="";
  /* Los cajones de las cuentas (c_<correo>) y el del invitado no se listan:
     se llega a ellos entrando, no por aqui, y listarlos dejaba a la vista el
     correo de cualquiera que haya entrado alguna vez en este telefono. */
  PERFILES.filter(function(n){return n.indexOf("c_")!==0&&n.charAt(0)!=="_"})
  .forEach(function(n){
   var b=document.createElement("button");b.type="button";b.textContent=n;
   b.setAttribute("aria-pressed",n===perfilActual()?"true":"false");
   b.addEventListener("click",function(){
    if(n===perfilActual())return;
    cambiaPerfil(n);
   });
   box.appendChild(b)});
 }
 function pintaMis(){
  var box=document.getElementById("misLista"); if(!box)return;
  var a=misEj(); box.innerHTML="";
  if(!a.length){box.innerHTML='<div class="vacia">Todavía no agregas ninguno.</div>';return}
  a.forEach(function(e,i){
   var d=document.createElement("div");d.className="it";
   var det=[]; if(e.kg)det.push(e.kg+" kg"); if(e.ser&&e.rep)det.push(e.ser+"x"+e.rep);
   d.innerHTML='<b></b><small></small><button type="button" aria-label="Quitar">&#10005;</button>';
   d.querySelector("b").textContent=e.n;
   d.querySelector("small").textContent=det.join(" · ");
   d.querySelector("button").addEventListener("click",function(){
    var l=misEj(); l.splice(i,1); guardaMis(l); pintaMis();
   });
   box.appendChild(d)});
 }
 var estSel=document.getElementById("miEst");
 if(estSel){ Object.keys(EST).forEach(function(k){
   var o=document.createElement("option");o.value=k;o.textContent=EST[k].n;estSel.appendChild(o)}) }
 var musBox=document.getElementById("miMus");
 if(musBox){ MUSOP.forEach(function(o){
   var b=document.createElement("button");b.type="button";b.textContent=o[1];b.dataset.m=o[0];
   b.setAttribute("aria-pressed","false");
   b.addEventListener("click",function(){
    sel[o[0]]=!sel[o[0]]; b.setAttribute("aria-pressed",sel[o[0]]?"true":"false")});
   musBox.appendChild(b)}) }
 var add=document.getElementById("miAdd");
 if(add)add.addEventListener("click",function(){
  var nom=(document.getElementById("miNom").value||"").trim();
  var ms=Object.keys(sel).filter(function(k){return sel[k]});
  if(!nom||!ms.length){alert("Ponle nombre y marca al menos un músculo.");return}
  var l=misEj();
  l.push({n:nom,e:estSel?estSel.value:"mn",m:ms,
   kg:+document.getElementById("miKg").value||0,
   ser:+document.getElementById("miSer").value||0,
   rep:+document.getElementById("miRep").value||0});
  guardaMis(l); pintaMis();
  document.getElementById("miNom").value="";
  musBox.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed","false")});
  sel={};
  alert("Listo. Vuelve a abrir la app para verlo en Mover.");
 });
 var nuevo=document.getElementById("pfAdd");
 if(nuevo)nuevo.addEventListener("click",function(){
  var n=(document.getElementById("pfNew").value||"").trim();
  if(!n)return;
  cambiaPerfil(n);
 });
 pintaPerfiles(); pintaMis();
 try{filtraNivel();saltaSiOculto()}catch(e){}
 window.__ATLMUS=ATL;
})();
/* ---------- pestañas de la pantalla Mover ---------- */
(function(){
 var tabs=document.getElementById("mTabs"),box=document.getElementById("mBox");
 if(!tabs||!box)return;
 function pick(m){
  var bs=tabs.querySelectorAll("button"),ps=box.querySelectorAll(".mpan"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.m===m?"true":"false");
  for(i=0;i<ps.length;i++)ps[i].classList.toggle("on",ps[i].dataset.m===m);
 }
 tabs.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");if(b&&b.dataset.m){pick(b.dataset.m);if(window.__mide)setTimeout(window.__mide,30)}});
 window.__mtab=pick;
})();

/* ---------- el movimiento, cuadro a cuadro ----------
   El bucle de animacion se quedo en app.js cuando se mudo el resto y usaba
   playing y cur, que ya vivian aqui. Va con ellos. */
var RM=false;try{RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
if(RM){playing=false;playB.innerHTML="&#9654;";frame(1)}
/* El movimiento se veia duro por tres cosas a la vez: iba a 29 cuadros por
   segundo, cada repeticion duraba 1,7 segundos y la curva de velocidad era
   cuadratica, que frena y acelera de golpe en el medio. Ahora va a unos 45
   cuadros, la repeticion dura 2,2 segundos -mas cerca de una repeticion de
   verdad- y la curva es de seno, que entra y sale suave. Asi la articulacion
   se alcanza a ver doblarse en vez de pasar de una punta a la otra. */
var DUR=2200,HOLD=520,CYC=2*(DUR+HOLD),last=0;
(function loop(){
 requestAnimationFrame(loop);
 if(!playing||cur.hold||!esActiva("mover"))return;
 var nw=Date.now();if(nw-last<22)return;last=nw;
 var ms=nw%CYC,t;
 if(ms<HOLD)t=0;else if(ms<HOLD+DUR)t=(ms-HOLD)/DUR;else if(ms<2*HOLD+DUR)t=1;else t=1-(ms-2*HOLD-DUR)/DUR;
 frame(0.5-0.5*Math.cos(Math.PI*t));
})();
