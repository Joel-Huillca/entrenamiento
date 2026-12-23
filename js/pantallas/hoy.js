/* hoy.js - la pantalla Hoy: lo que te toca hacer y lo que ya hiciste.

   La sesion del dia con sus series y sus pesos, el temporizador de descanso,
   la racha y el calendario, el recordatorio al calendario del telefono, el
   corrector de dias pasados y la calculadora de discos.

   Para cambiar de pestaña avisa ("ir") en vez de llamar a nadie: quien manda
   las pestañas es app.js. Lo que hay que repintar cuando cambian las cosas lo
   decide app.js tambien, que es quien escucha. */

import { LSget, LSset, S } from '../nucleo/almacen.js';
import { today, isoDe, thisWeek, diaNom, MESES_LARGOS } from '../nucleo/fechas.js';
import { metaProt } from '../nucleo/persona.js';
import { racha, mejorRacha, hist, marcaDia, borraDia } from '../nucleo/racha.js';
import { plan, subHoy, selDay, todayKey, ponSelDay, cuidadoDe, hayCuidado } from '../nucleo/semana.js';
import { DKEY, DNAME, RESTS, INC } from '../datos/plan.js';
import { EXBY } from '../datos/ejercicios.js';
import { setEx } from './mover.js';
import { renderProt, renderAgua, pintaComido, conectaComida } from './comida.js';
import { pintaProgreso, pintaSueno, ponSueDia, alCambiarPeso } from './progreso.js';
import { celebra, conSonido } from '../ui/avisos.js';
import { kg } from '../ui/numeros.js';
import { avisa } from '../nucleo/eventos.js';
import * as HOJAS from '../ui/hojas.js';

/* ---------- temporizador de descanso ---------- */
var AC=null,restEnd=0,restBar=document.getElementById("restBar"),restT=document.getElementById("restT");
function beep(){try{if(!AC)return;var o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);
 o.frequency.value=760;g.gain.setValueAtTime(.0001,AC.currentTime);g.gain.exponentialRampToValueAtTime(.22,AC.currentTime+.02);
 g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.5);o.start();o.stop(AC.currentTime+.52)}catch(e){}}
function startRest(sec){
 try{if(!AC&&window.AudioContext)AC=new AudioContext();if(AC&&AC.state==="suspended")AC.resume()}catch(e){}
 if(!sec)return;restEnd=Date.now()+sec*1000;restBar.classList.add("on");
}
document.getElementById("restSkip").addEventListener("click",function(){restEnd=0;restBar.classList.remove("on")});
setInterval(function(){
 if(!restEnd)return;
 var left=Math.round((restEnd-Date.now())/1000);
 if(left<=0){restEnd=0;restBar.classList.remove("on");beep();try{navigator.vibrate&&navigator.vibrate([120,70,120])}catch(e){}return}
 restT.textContent=Math.floor(left/60)+":"+("0"+(left%60)).slice(-2);
},250);

/* ---------- pestaña Hoy ---------- */
var chips=document.getElementById("dayChips"),sessBox=document.getElementById("sessBox");
/* El descanso largo caia siempre en jueves para todo el mundo, y eso no
   tiene por que calzar con la semana de nadie: hay quien libra el lunes y
   quien trabaja el sabado. GIRO corre el plan entero para que el descanso
   caiga donde la persona pueda. El orden no cambia, solo se desplaza. */
/* DKEY era el mismo arreglo que DKEY con otro nombre: ahora se usa DKEY */
/* ---- el dia de descanso ----
   Se puede cambiar cuando quieras, pero el cambio entra el lunes siguiente.
   Si entrara al instante, a mitad de semana el plan se correria debajo de lo
   que ya anotaste y los dias dejarian de cuadrar. */
/* ---- cuantos dias descansas ----
   Antes la semana traia dos descansos fijos para todo el mundo y lo unico
   que se podia mover era DONDE caian. Pero cuanto descanso necesita alguien
   no es cosa de la app: depende de la persona, y hay recomendaciones hechas
   para eso.
   Lo que dicen: el Colegio Americano de Medicina del Deporte recomienda
   trabajar cada grupo muscular 2 o 3 dias por semana dejando 48 horas entre
   sesiones del mismo grupo, y la Asociacion Nacional de Entrenadores
   Deportivos recomienda dos dias de descanso a la semana. El minimo de las
   guias de actividad fisica son 2 sesiones de fuerza por semana, y por eso
   el tope aqui son 5 descansos: con 6 ya no se llega a ese minimo.
   Cada fila dice que toca cada dia de la semana, de lunes a domingo, usando
   las mismas claves del plan. Estan escritas a mano y no calculadas, porque
   lo que importa es que los dias de pesas queden separados, y eso no sale de
   repartir numeros a ojo. */
/* El plan de la semana se mudo a nucleo/semana.js: que dia toca que,
   los descansos, cuantos dias de pesas y que se anoto en cada uno. */
/* ---------- premio al completar algo ---------- */
/* La tarjeta de celebracion se mudo a ui/avisos.js. El sonido se le pasa
   desde aqui porque el generador de tonos vive con el audio de la app. */
try{ conSonido(beep) }catch(e){}

/* ---------- racha ---------- */
/* La racha se mudo a nucleo/racha.js */
/* MESES_LARGOS se mudo a nucleo/fechas.js como MESES_LARGOS */
var calVista=(LSget("g.calvista")==="cuidado")?"cuidado":"gym";
/* Cuantos de los tres cuidados quedaron anotados ese dia. Vive solo en el
   telefono y en la nube del dueno: no se comparte, no entra al ranking y no
   se compara con nadie. Comparar comida entre personas es justo lo que la
   evidencia desaconseja, asi que aqui se mira hacia adentro y nada mas. */
/* Antes esto devolvia solo cuantas metas cumpliste. El problema: si anotaste
   4 horas de sueno, no cumpliste ninguna meta, el dia quedaba en blanco y
   desde afuera parecia que lo anotado se habia perdido. Dormir mal no es lo
   mismo que no registrar nada, y el calendario tiene que mostrar la
   diferencia, sin ponerse a retar a nadie por el numero. */
/* cuidadoDe y hayCuidado se mudaron a nucleo/semana.js */
/* El boton de la racha. Estaba metido dentro del bloque de Ajustes sin tener
   nada que ver con el: lo unico que hacia era que Ajustes dependiera de
   renderRacha. Va aqui, al lado de lo que llama. */
(function(){
 var b=document.getElementById("streakB");
 if(b)b.addEventListener("click",function(){renderRacha();HOJAS.abre("shRacha")});
})();
var mesVer=null;
export function renderRacha(){
 var box=document.getElementById("rachaBox");if(!box)return;
 var r=racha(),mej=Math.max(r,mejorRacha()),set={},i;
 hist().forEach(function(d){set[d]=1});
 var hoy=new Date();hoy.setHours(0,0,0,0);
 if(!mesVer)mesVer=new Date(hoy.getFullYear(),hoy.getMonth(),1);
 var y=mesVer.getFullYear(),m=mesVer.getMonth();
 var primero=new Date(y,m,1),dias=new Date(y,m+1,0).getDate();
 var hueco=(primero.getDay()+6)%7, cuenta=0;

 var h='<div class="rtop"><span class="f'+(r>0?"":" apag")+'">\uD83D\uDD25</span><b>'+r+'</b><i>'
   +(r===1?"día seguido":"días seguidos")+'</i>'+(mej>1?'<em>Mejor: '+mej+'</em>':'')+'</div>';
 h+='<div class="calsw"><button type="button" data-cv="gym" aria-pressed="'+(calVista==="gym")+'">Entrenamiento</button>'
   +'<button type="button" data-cv="cuidado" aria-pressed="'+(calVista==="cuidado")+'">Agua, comida y sue\u00f1o</button></div>';
 h+='<div class="rnav"><button type="button" data-mes="-1" aria-label="Mes anterior">&#8249;</button>'
   +'<b>'+MESES_LARGOS[m]+' '+y+'</b>'
   +'<button type="button" data-mes="1" aria-label="Mes siguiente"'+( (y>hoy.getFullYear()||(y===hoy.getFullYear()&&m>=hoy.getMonth()))?' disabled':'')+'>&#8250;</button></div>';
 h+='<div class="rcal">';
 ["L","M","M","J","V","S","D"].forEach(function(d){h+='<span>'+d+'</span>'});
 for(i=0;i<hueco;i++)h+='<i class="vac"></i>';
 for(i=1;i<=dias;i++){
  var d=new Date(y,m,i),k=isoDe(d),cls="";
  var tocable="";
  if(calVista==="cuidado"){
   var cu=cuidadoDe(k); if(cu===3)cuenta++;
   cls=cu?("c"+cu):(hayCuidado(k)?"calgo":"");
   if(d<=hoy)tocable=' data-dia="'+k+'" role="button" tabindex="0"';
  }else if(set[k]){cuenta++;cls="on"}
  h+='<i class="'+cls+(k===today()?" hoy":"")+(d>hoy?" off":"")+'"'+tocable+'>'+i+'</i>';
 }
 h+='</div>';
 if(calVista==="cuidado"){
  /* Tres marcas de hoy, grandes y claras: la pregunta "\u00bfcom\u00ed bien hoy?" se
     responde de un vistazo, sin contar cuadritos del calendario. */
  var hk=today();
  var tres=[["\ud83d\udca7","Agua",Number(S.g("g.agua."+hk)||0)>=8,Number(S.g("g.agua."+hk)||0)+" de 8"],
            ["\ud83c\udf57","Prote\u00edna",Number(S.g("g.p."+hk)||0)>=metaProt(),Number(S.g("g.p."+hk)||0)+" de "+metaProt()+" g"],
            ["\ud83d\ude34","Sue\u00f1o",Number(S.g("g.sue."+hk)||0)>=7,(Number(S.g("g.sue."+hk)||0)||0)+" h"]];
  h+='<div class="hoy3">';
  tres.forEach(function(t){
   h+='<div class="h3'+(t[2]?" ok":"")+'"><span>'+t[0]+'</span><b>'+t[1]+'</b><i>'+t[3]+'</i></div>';
  });
  h+='</div>';
  h+='<p class="rpie">'+(cuenta?(cuenta+(cuenta===1?" d\u00eda completo":" d\u00edas completos")+" en "+MESES_LARGOS[m]):("Ning\u00fan d\u00eda completo en "+MESES_LARGOS[m]))+'</p>'
   +'<div class="calleg"><i></i>nada <i class="c1"></i>1 <i class="c2"></i>2 <i class="c3"></i>los 3'
   +' \u00b7 agua, prote\u00edna y 7 h de sue\u00f1o</div>';
 }else{
  h+='<p class="rpie">'+(cuenta?(cuenta+(cuenta===1?" entrenamiento":" entrenamientos")+" en "+MESES_LARGOS[m]):("Ning\u00fan entrenamiento en "+MESES_LARGOS[m]))+'</p>';
 }
 box.innerHTML=h;
 var tk=document.getElementById("tStreak");
 /* Con racha viva va el fuego; si se cort\u00f3 y antes hab\u00edas entrenado, va el
    hielo. El hielo no reta: avisa que lo de antes sigue ah\u00ed, esperando. */
 if(tk){tk.textContent=(r>0?"\uD83D\uDD25 ":(hist().length?"\u2744\uFE0F ":""))+r;
  var sp=document.querySelector(".streak span");if(sp)sp.textContent=(r===1?"día seguido":"días seguidos")}
}
(function(){
 var box=document.getElementById("rachaBox");if(!box)return;
 function salta(k){
  var hoy=new Date();
  var n=new Date(mesVer.getFullYear(),mesVer.getMonth()+k,1);
  if(n>new Date(hoy.getFullYear(),hoy.getMonth(),1))return;
  if(n<new Date(hoy.getFullYear()-3,hoy.getMonth(),1))return;
  mesVer=n;renderRacha();
 }
 box.addEventListener("click",function(e){
  var cv=e.target.closest("button[data-cv]");
  if(cv){calVista=cv.dataset.cv;LSset("g.calvista",calVista);renderRacha();return}
  /* Tocar un dia abre ese dia para corregirlo. Antes el calendario solo se
     miraba, y la regla de esta app es que todo lo que se puede anotar se
     tiene que poder cambiar. */
  var dd=e.target.closest("i[data-dia]");
  if(dd){
   var k=dd.dataset.dia;
   /* Sin try a proposito: si algo falla aqui, que se vea. Un try mudo aqui me
      costo media hora de buscar por que el calendario dejo de abrir el dia. */
   ponSueDia(k); pintaSueno(); abreDia(k);
   return;
  }
  var b=e.target.closest("button[data-mes]");if(!b||b.disabled)return;
  salta(Number(b.dataset.mes));
 });
 var x0=0,dx=0,arr=false;
 box.addEventListener("touchstart",function(e){x0=e.touches[0].clientX;dx=0;arr=true},{passive:true});
 box.addEventListener("touchmove",function(e){if(arr)dx=e.touches[0].clientX-x0},{passive:true});
 box.addEventListener("touchend",function(){if(arr&&Math.abs(dx)>45)salta(dx<0?1:-1);arr=false});
})();

export function setsDone(id,d){return Number(S.g("g.s."+(d||today())+"."+id)||0)}
function weekCount(){var c=0;DKEY.forEach(function(k){if(plan(k).x&&thisWeek(S.g("g.done."+k)))c++});return c}
export function renderChips(){
 chips.innerHTML="";
 DKEY.forEach(function(k){
  var b=document.createElement("button");b.type="button";b.textContent=DNAME[k];
  b.setAttribute("aria-pressed",k===selDay?"true":"false");
  if(plan(k).x&&thisWeek(S.g("g.done."+k)))b.classList.add("ok");
  b.addEventListener("click",function(){ponSelDay(k);renderChips();renderSess();document.getElementById("tSub").textContent=subHoy()});
  chips.appendChild(b)});
 renderRacha();
}
/* Los oyentes se juntaron al final, con el resto del armado. */

var abierto=null;
export function renderSess(){
 var s=plan(selDay);
 if(!s.x){
  /* El descanso tambien se anota. Antes no habia como marcarlo, asi que la
     racha se cortaba todos los jueves por disenio: seguir el plan al pie de
     la letra bastaba para perderla. Ahora cumplir el descanso cuenta, porque
     la racha premia seguir el plan y no levantar fierro siete dias. */
  var hechoR=!!S.g("g.done."+selDay);
  sessBox.innerHTML='<div class="card restday"><div class="big">—</div><p>'+s.rest+'</p>'
   +(selDay===todayKey
     ? '<button type="button" class="restok'+(hechoR?" ya":"")+'" id="restB">'
       +(hechoR?"Anotado \u2713":"Lo cumpl\u00ed")+'</button>'
       +'<p class="restn">Caminar, estirar o descansar de verdad: cuenta igual. '
       +'Y si te equivocaste, vuelve a tocarlo y se borra.</p>'
     : '<p class="restn">Este d\u00eda solo se mira. Lo \u00fanico que puedes anotar es hoy.</p>')
   +'</div>';
  var rb=document.getElementById("restB");
  if(rb)rb.addEventListener("click",function(){
   if(S.g("g.done."+selDay)){S.s("g.done."+selDay,"");borraDia(today())}
   else{
    var cong=(racha()===0&&hist().length>0);
    S.s("g.done."+selDay,String(Date.now()));marcaDia(today());
    if(cong)celebra("\u00a1Rompiste el hielo!","Volviste. La racha arranca de nuevo hoy.","&#128293;");
   }
   try{renderRacha()}catch(e){}
   renderChips();renderSess();
  });
  return;
 }
 var tot=0,don=0;s.x.forEach(function(r){tot+=r[1];don+=Math.min(r[1],setsDone(r[0]))});
 var pct=tot?don/tot:0,C=2*Math.PI*19;
 var h=(selDay!==todayKey
   ? '<p class="soloHoy" id="soloHoy">Est\u00e1s mirando otro d\u00eda. Anotar solo se puede hoy, '
     +'para que tu racha diga la verdad.</p>'
   : '')
  +'<div class="card sesh"><div class="ring"><svg width="46" height="46">'
  +'<circle cx="23" cy="23" r="19" stroke="var(--card2)" stroke-width="5" fill="none"/>'
  +'<circle cx="23" cy="23" r="19" stroke="var(--acc)" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-pct))+'"/></svg>'
  +'<i>'+Math.round(pct*100)+'</i></div><div><h2>'+s.t+'</h2><div class="s">'+s.s+' · '+s.m+'</div></div></div>';
 /* el primero sin terminar es el que queda abierto: así no hay que buscar nada */
 var prox=null;
 s.x.forEach(function(r){if(prox===null&&setsDone(r[0])<r[1])prox=r[0]});
 s.x.forEach(function(r,n){
  var id=r[0],e=EXBY[id],ns=r[1],done=Math.min(ns,setsDone(id));
  var w=S.g("g.w."+id)||"",lastW=S.g("g.lw."+id),lleno=done>=ns;
  var abre=(abierto===id)||(abierto===null&&id===prox);
  if(!abre){
   h+='<article class="card exmin'+(lleno?" ok":"")+'" data-abre="'+id+'">'
    +'<i>'+(lleno?"\u2713":(n+1))+'</i><b>'+e.n+'</b><span>'+(lleno?(w?kg(w)+" kg":"listo"):(ns+" \u00d7 "+r[2]))+'</span></article>';
   return;
  }
  h+='<article class="card ex" data-ex="'+id+'"><div class="exh"><div class="nm"><b>'+(n+1)+'. '+e.n+'</b><span>'+ns+' × '+r[2]+'</span></div>'
   +'<button class="ver" type="button" data-see="'+id+'">Ver en 3D</button></div>';
  if(lastW)h+='<div class="last">La vez pasada: <b>'+kg(lastW)+' kg</b></div>';
  if(INC[id]!==0)h+='<div class="wt"><button type="button" data-w="'+id+'" data-d="-1">&minus;</button>'
   +'<input type="number" inputmode="decimal" step="0.5" placeholder="kg" value="'+w+'" data-wi="'+id+'">'
   +'<button type="button" data-w="'+id+'" data-d="1">+</button><span class="u">kg</span></div>';
  h+='<div class="sets">';
  for(var k=1;k<=ns;k++)h+='<button type="button" class="'+(k<=done?"done":"")+'" data-set="'+id+'" data-k="'+k+'">'+k+'</button>';
  h+='</div>';
  if(lleno&&w){var inc=(INC[id]===undefined?2.5:INC[id]);
   if(inc>0)h+='<div class="up">Completo. Si te sobr\u00f3 fuerza, la pr\u00f3xima prueba con '+kg(Number(w)+inc)+' kg.</div>';
   else h+='<div class="up">Completo.</div>';}
  h+='</article>';
 });
 sessBox.innerHTML=h;
}
sessBox.addEventListener("click",function(ev){
 var ab=ev.target.closest?ev.target.closest("[data-abre]"):null;
 if(ab){abierto=(abierto===ab.dataset.abre)?null:ab.dataset.abre;renderSess();return}
 var t=ev.target.closest?ev.target.closest("button"):null;if(!t)return;
 if(t.dataset.see){avisa("ir","mover");setEx(EXBY[t.dataset.see]);return}
 if(t.dataset.w){
  var id=t.dataset.w,inp=sessBox.querySelector('[data-wi="'+id+'"]');
  var inc=(INC[id]===undefined?2.5:INC[id])||1;
  var v=Math.max(0,(Number(inp.value)||0)+inc*Number(t.dataset.d));
  inp.value=v;S.s("g.w."+id,v);renderSess();return}
 if(t.dataset.set){
  /* Solo se marca el dia de hoy. Antes se podia abrir el lunes un jueves y
     marcar sus series, y quedaba guardado con la fecha de HOY: la racha que
     ve tu amigo dejaba de significar nada. Los otros dias se miran. */
  if(selDay!==todayKey){
   var av=document.getElementById("soloHoy");
   if(av){av.classList.remove("late");void av.offsetWidth;av.classList.add("late")}
   return;
  }
  var id2=t.dataset.set,k=Number(t.dataset.k),cur=setsDone(id2);
  var nv=(k<=cur)?k-1:k;
  S.s("g.s."+today()+"."+id2,nv);
  if(nv>cur){var w2=S.g("g.w."+id2);if(w2)S.s("g.lw."+id2,w2);startRest(RESTS[id2]||90);
   try{navigator.vibrate&&navigator.vibrate(16)}catch(e){}}
  abierto=null;
  var ss=plan(selDay).x,all=true;
  ss.forEach(function(r){if(setsDone(r[0])<r[1])all=false});
  if(!all&&S.g("g.done."+selDay)){
   /* si desmarcas una serie, el día deja de estar completo */
   S.s("g.done."+selDay,"");
   if(selDay===todayKey)borraDia(today());
   try{renderRacha()}catch(e4){}
  }
  if(all&&!S.g("g.done."+selDay)){
   /* Se mira la racha ANTES de marcar: si venia en cero y ya habias
      entrenado antes, este dia rompe el hielo, y eso se celebra distinto. */
   var congelado=(racha()===0 && hist().length>0);
   S.s("g.done."+selDay,String(Date.now()));marcaDia(today());
   var rr=racha();
   if(congelado)
    celebra("\u00a1Rompiste el hielo!","Volviste. La racha arranca de nuevo hoy.","&#128293;");
   else
    celebra("\u00a1D\u00eda completo!", rr>1?("Llevas "+rr+" d\u00edas seguidos"):"Primer d\u00eda de tu racha","&#128293;");
  }else if(all){S.s("g.done."+selDay,String(Date.now()));marcaDia(today())}
  renderChips();renderSess();return}
});
sessBox.addEventListener("input",function(ev){
 var id=ev.target.dataset&&ev.target.dataset.wi;if(id)S.s("g.w."+id,ev.target.value)});

/* La pantalla Mover (visor del movimiento, selector y filtros) se mudo a
   pantallas/mover.js. */
/* La pantalla Cuerpo (el atlas de musculos, plano y en 3D) se mudo a
   pantallas/cuerpo.js. */

/* ---------- recordatorio al calendario ---------- */
(function(){
 var btn=document.getElementById("remB");if(!btn)return;
 function two(n){return (n<10?"0":"")+n}
 btn.addEventListener("click",function(){
  var v=(document.getElementById("remH").value||"21:00").split(":");
  var hh=two(Number(v[0])||21), mm=two(Number(v[1])||0);
  var d=new Date(); d.setSeconds(0,0);
  d.setHours(Number(hh),Number(mm),0,0);
  if(d.getTime()<Date.now())d.setDate(d.getDate()+1);
  function fmt(x){return x.getFullYear()+two(x.getMonth()+1)+two(x.getDate())+"T"+two(x.getHours())+two(x.getMinutes())+"00"}
  var end=new Date(d.getTime()+40*60000);
  var ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Joel Huillca//Entrenamiento//ES","CALSCALE:GREGORIAN",
   "BEGIN:VEVENT","UID:joelhuillca-entreno@local","DTSTAMP:"+fmt(new Date()),
   "DTSTART:"+fmt(d),"DTEND:"+fmt(end),
   "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,FR",
   "SUMMARY:Entrenar","DESCRIPTION:Tu sesion de hoy te espera. 35 minutos.",
   "BEGIN:VALARM","TRIGGER:-PT10M","ACTION:DISPLAY","DESCRIPTION:Entrenar en 10 minutos","END:VALARM",
   "END:VEVENT","END:VCALENDAR"].join("\r\n");
  var fn="entrenar-joel-huillca.ics";
  function fallback(){
   var a=document.createElement("a");
   a.href=URL.createObjectURL(new Blob([ics],{type:"text/calendar"}));
   a.download=fn;document.body.appendChild(a);a.click();
   setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1200);
  }
  function done(t){btn.textContent=t;setTimeout(function(){btn.textContent="Agregar a mi calendario"},3400)}
  (async function(){
   var dl=null;
   try{if(window.claude&&window.claude.use)dl=await window.claude.use("downloads")}catch(e){}
   if(dl){
    try{await dl.save({filename:fn,data:ics});return done("Listo, ábrelo")}catch(e){}
    try{await dl.save({filename:fn,data:new Blob([ics],{type:"text/calendar"})});return done("Listo, ábrelo")}catch(e){}
    return done("No se pudo guardar");
   }
   fallback();done("Listo, ábrelo");
  })();
 });
})();


/* ---- corregir un dia pasado ----
   El calendario solo llevaba al grafico de sueno, asi que de un dia viejo se
   podia arreglar el sueno y nada mas: el agua y la comida quedaban como
   hubieran quedado. La regla de esta app es que todo lo que se puede anotar
   se tiene que poder cambiar y borrar, y eso vale para cualquier dia, no
   solo para hoy. */
var DIA_K=null;
function diaLog(k){try{return JSON.parse(S.g("g.plog."+k)||"[]")||[]}catch(e){return []}}
function diaGuardaLog(k,l){
 S.s("g.plog."+k,JSON.stringify(l));
 S.s("g.p."+k,String(l.reduce(function(a,r){return a+(Number(r[1])||0)},0)));
}
function pintaDia(){
 if(!DIA_K)return;
 var t=document.getElementById("shDiaT"); if(t)t.textContent=diaNom(DIA_K);
 var sb=document.getElementById("shDiaS");
 if(sb)sb.textContent=(DIA_K===today())?"Hoy. Lo que cambies aquí se ve en el resto de la app."
                                       :"Corrige lo que quedó mal anotado ese día.";
 var ag=Number(S.g("g.agua."+DIA_K)||0), su=Number(S.g("g.sue."+DIA_K)||0);
 var ea=document.getElementById("dAgua"); if(ea)ea.textContent=ag+" de 8";
 var es=document.getElementById("dSue");  if(es)es.textContent=(Math.round(su*2)/2)+" h";
 var l=diaLog(DIA_K);
 var pr=l.reduce(function(a,r){return a+(Number(r[1])||0)},0);
 var ep=document.getElementById("dProt"); if(ep)ep.textContent=pr?("\u00b7 "+pr+" g"):"";
 var box=document.getElementById("dComida"); if(!box)return;
 if(!l.length){box.innerHTML='<p class="nada" style="margin:2px">Ese d\u00eda no anotaste comida.</p>';return}
 var h="",i;
 for(i=0;i<l.length;i++){
  var d2=new Date(l[i][2]||0), hh=l[i][2]?(("0"+d2.getHours()).slice(-2)+":"+("0"+d2.getMinutes()).slice(-2)):"";
  h+='<div class="cmrow"><b>'+l[i][0]+'</b><span>'+l[i][1]+' g</span><em>'+hh+'</em>'
   +'<button type="button" data-dq="'+i+'" aria-label="Quitar">&#10005;</button></div>';
 }
 box.innerHTML=h;
}
export function abreDia(k){
 DIA_K=k; pintaDia();
 var sh=document.getElementById("shDia"); if(sh)sh.classList.add("on");
}
(function(){
 var sh=document.getElementById("shDia"); if(!sh)return;
 function refresca(){
  try{renderRacha()}catch(e){}
  try{pintaSueno()}catch(e){}
  if(DIA_K===today()){
   try{renderAgua()}catch(e){}
   try{renderProt()}catch(e){}
   try{pintaComido()}catch(e){}
  }
 }
 sh.addEventListener("click",function(e){
  if(e.target===sh||(e.target.id==="dX")){sh.classList.remove("on");return}
  var b=e.target.closest&&e.target.closest("button");
  if(!b||!DIA_K)return;
  if(b.dataset.d){
   var paso=parseFloat(b.dataset.v)||0;
   if(b.dataset.d==="agua")S.s("g.agua."+DIA_K,String(Math.max(0,Math.min(20,Number(S.g("g.agua."+DIA_K)||0)+paso))));
   else S.s("g.sue."+DIA_K,String(Math.max(0,Math.min(14,Number(S.g("g.sue."+DIA_K)||0)+paso))));
   pintaDia(); refresca(); return;
  }
  if(b.dataset.clr){
   S.s((b.dataset.clr==="agua"?"g.agua.":"g.sue.")+DIA_K,"0");
   pintaDia(); refresca(); return;
  }
  if(b.dataset.dq!=null){
   var l=diaLog(DIA_K); l.splice(Number(b.dataset.dq),1);
   diaGuardaLog(DIA_K,l); pintaDia(); refresca(); return;
  }
 });
})();
/* (sigue en pantallas/comida.js) */

/* La pestana de Progreso (sueno, peso, semanas, records) se mudo a
   pantallas/progreso.js */
/* Las dos pantallas se enganchan desde aqui, que es el sitio donde se sabe
   como se relacionan entre si. Cambiar el peso cambia la meta de proteina, y
   eso se ve en Comida. */
conectaComida();
alCambiarPeso(function(){ try{ renderProt(); if(window.pintaDatos) window.pintaDatos() }catch(e){} });
pintaProgreso();

/* ---------- calculadora de discos ---------- */
export function calcPlates(){
 var bar=Number(document.getElementById("pcBar").value)||10,t=Number(document.getElementById("pcT").value)||0;
 var have=[[10,Number(document.getElementById("pcA").value)||0],[5,Number(document.getElementById("pcB").value)||0],
           [2.5,Number(document.getElementById("pcC").value)||0],[1.25,Number(document.getElementById("pcD").value)||0]];
 var out=document.getElementById("pcOut");
 if(t<bar){out.innerHTML="La barra sola ya pesa "+bar+" kg.";return}
 var side=(t-bar)/2,use=[],rem=side;
 have.forEach(function(h){var n=Math.min(h[1],Math.floor(rem/h[0]+1e-9));if(n>0){use.push(n+" × "+String(h[0]).replace(".",",")+" kg");rem-=n*h[0]}});
 var real=bar+2*(side-rem);
 out.innerHTML=(use.length?"Por cada lado: "+use.join(" + "):"Sin discos, solo la barra")
  +'<small>'+(Math.abs(real-t)<.01?"Da exactamente "+t+" kg.":"Con tus discos lo más cerca es "+String(real).replace(".",",")+" kg.")+'</small>';
 ["pcBar","pcT","pcA","pcB","pcC","pcD"].forEach(function(k){S.s("g."+k,document.getElementById(k).value)});
}
["pcBar","pcT","pcA","pcB","pcC","pcD"].forEach(function(k){var el=document.getElementById(k);
 var v=S.g("g."+k);if(v)el.value=v;el.addEventListener("input",calcPlates)});
document.getElementById("pcM").addEventListener("click",function(){var i=document.getElementById("pcT");i.value=Math.max(0,(Number(i.value)||0)-2.5);calcPlates()});
document.getElementById("pcP").addEventListener("click",function(){var i=document.getElementById("pcT");i.value=(Number(i.value)||0)+2.5;calcPlates()});

