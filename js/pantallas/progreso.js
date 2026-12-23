/* progreso.js — la pestana de Progreso: sueno, peso, semanas y records.

   Las cuatro van juntas porque son una sola pestana: pintaProgreso() dibuja
   las cuatro de una vez.

   Que hay aqui:
   - el grafico de sueno de la semana, con su luna por noche
   - el peso y como va cambiando
   - cuantas semanas llevas y cuanto entrenaste en cada una
   - los records de cada ejercicio
   - conectaSueno(), que engancha los botones de esta pantalla

   Dejar apretado un dia del grafico de sueno lo pone en modo correccion, y
   sueDia guarda cual. Son 480 ms para no confundirlo con un toque normal, y
   vibra para avisar que cambio de modo.

   El sueno se anota, se corrige y se borra como todo lo demas: es la regla
   general de la app. */

import { S, LSget, LSset } from '../nucleo/almacen.js';
import { today, isoDe, DIAS as DIAC, MESES as MESC } from '../nucleo/fechas.js';
import { hist } from '../nucleo/racha.js';
import { ONB, guardaOnb } from '../nucleo/persona.js';
import { EXBY } from '../datos/ejercicios.js';
import { celebra } from '../ui/avisos.js';
import { kg } from '../ui/numeros.js';

/* A quien avisar cuando cambia el peso. Lo pone app.js, que es quien sabe que
   otras pantallas dependen de ese dato. */
let oyentesPeso = [];
export function alCambiarPeso(fn){ if(typeof fn==="function") oyentesPeso.push(fn) }
function avisaPeso(){ oyentesPeso.forEach(function(f){ try{ f() }catch(e){} }) }

/* ---------- cableado de Sueno ---------- */
function conectaSueno(){
 /* Dejar apretado un dia del grafico lo pone en modo correccion: los botones
    pasan a editar ese dia en vez de hoy. 480 ms para no confundirlo con un
    toque normal, y vibra para avisar que cambio de modo. */
 var gs=document.getElementById("grafSue");
 if(gs){
  var tmr=0;
  gs.addEventListener("pointerdown",function(e){
   var b=e.target.closest&&e.target.closest("[data-dia]");if(!b)return;
   clearTimeout(tmr);
   var d=b.dataset.dia;
   tmr=setTimeout(function(){
    sueDia=(sueDia===d?null:d);pintaSueno();
    try{navigator.vibrate&&navigator.vibrate(14)}catch(e2){}
   },480);
  });
  ["pointerup","pointerleave","pointercancel"].forEach(function(ev){
   gs.addEventListener(ev,function(){clearTimeout(tmr)});
  });
 }
 /* Y "hoy" vuelve al dia de hoy. */
 var nt=document.getElementById("sueNota");
 if(nt)nt.addEventListener("click",function(e){
  if(e.target&&e.target.id==="sueHoy"){sueDia=null;pintaSueno()}
 });
}

conectaSueno();

/* (sigue en pantallas/comida.js) */

/* --- sueño --- */
function sueKey(d){return "g.sue."+(d||today())}
var sueDia=null;   /* si está puesto, los botones editan ese día y no hoy */

/* Se cambia con esta funcion y no asignando sueDia desde fuera, porque a un
   nombre importado no se le puede asignar: es de solo lectura para quien lo
   importa. Me paso al mover esta pantalla, el try de app.js se trago el error
   y el sintoma fue que el calendario dejo de abrir el dia. */
export function ponSueDia(k){ sueDia = k || null; }
/* Una luna sobre cada barra para ver la semana de un vistazo, sin leer
   numeros: llena si descansaste, mitad si fue corto, contorno si fue muy
   poco. A proposito nada rojo ni ningun signo de alarma: la evidencia dice
   que angustiarse por el sueno lo empeora, asi que esto informa, no reta. */
function lunaSue(v){
 v=Number(v)||0;
 if(!v)return '<u class="zz vacia" aria-hidden="true"></u>';
 var cls = v>=7 ? "llena" : (v>=5 ? "media" : "poca");
 var tit = v>=7 ? "descansado" : (v>=5 ? "corto" : "muy poco");
 return '<u class="zz '+cls+'" title="'+tit+'" aria-hidden="true">'
  +'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/>'
  +(cls==="llena"?'':'<path d="M12 4a8 8 0 0 0 0 16z" class="mitad"/>')
  +'</svg></u>';
}
function pintaSueno(){
 var hoyH=Number(S.g(sueKey(sueDia))||0),hr=document.getElementById("hrow"),i;
 if(!hr)return;
 var h="";
 /* Aparecen 3 y 4 horas. Antes no estaban, y quien duerme asi no tenia
    donde anotarlo: la app le daba a entender que su noche no existia. */
 [3,4,5,6,7,8,9].forEach(function(v){
  h+='<button type="button" data-h="'+v+'" aria-pressed="'+(hoyH===v)+'">'
   +(v===3?"3-":v===9?"9+":v)+'</button>';
 });
 hr.innerHTML=h;
 var g=document.getElementById("grafSue"),dias=["D","L","M","M","J","V","S"],gh="",tot=0,cn=0;
 for(i=6;i>=0;i--){
  var d=new Date();d.setDate(d.getDate()-i);
  var v=Number(S.g(sueKey(isoDe(d)))||0);
  if(v){tot+=v;cn++}
  gh+='<div class="b'+(isoDe(d)===sueDia?" edit":"")+'" data-dia="'+isoDe(d)+'">'
   +lunaSue(v)+'<em>'+(v||"")+'</em><i class="'+(v?"":"cero")+'" style="height:'+(v?Math.round(v/10*66):2)+'%"></i><span>'+dias[d.getDay()]+'</span></div>';
 }
 if(g)g.innerHTML=gh;
 var nt=document.getElementById("sueNota");
 if(nt){
  if(sueDia){
   var dd=new Date(sueDia+"T00:00:00");
   nt.innerHTML='Editando <b>'+DIAC[dd.getDay()]+" "+dd.getDate()+" "+MESC[dd.getMonth()]+'</b>. <button type="button" id="sueHoy" class="minilink">volver a hoy</button>';
  }else{
   var hh=Number(S.g(sueKey(sueDia))||0);
   var pie;
   if(hh&&hh<=4){
    /* Sin alarma y sin reto. La evidencia dice que angustiarse por dormir
       empeora el dormir, asi que el mensaje nombra el hecho y ofrece lo
       unico accionable: la hora de acostarse de manana. */
    pie='<span class="sueCorto">'+(hh<=3?"Tres horas o menos":"Cuatro horas")
     +' no alcanzan para reparar lo que entrenaste.</span> Pasa, y no se arregla hoy: '
     +'se arregla eligiendo a qu\u00e9 hora te acuestas ma\u00f1ana.'
     +'<button type="button" class="info" data-i="corto" aria-expanded="false" aria-label="Qu\u00e9 pasa cuando duermes poco">i</button>';
   }else if(cn){
    pie="Promedio de la semana: "+kg((tot/cn).toFixed(1))+" horas."
     +'<button type="button" class="info" data-i="reg" aria-expanded="false" aria-label="Qu\u00e9 dice la evidencia">i</button>';
   }else{
    pie="Toca las horas que dormiste anoche. Deja apretado un d\u00eda para corregirlo.";
   }
   pie+=' <button type="button" class="info" data-i="siesta" aria-expanded="false" aria-label="Sobre la siesta">i</button>';
   nt.innerHTML=pie+'<div id="sueInfo"></div>';
  }
 }
}
(function(){
 /* Textos cortos y con de donde salen. Son datos, no un diagnostico, y el
    ultimo parrafo lo dice: perseguir el numero perfecto empeora el sueno. */
 var INFOS={
  reg:'<b>La hora pesa m\u00e1s que las horas.</b> En 60.977 adultos seguidos seis a\u00f1os, '
     +'los de horario m\u00e1s regular tuvieron entre 20% y 48% menos riesgo de morir que los m\u00e1s '
     +'irregulares, y la regularidad predijo mejor que la cantidad de horas. Y acostarse a la misma '
     +'hora es m\u00e1s f\u00e1cil de cambiar que dormir m\u00e1s.'
     +'<cite>Windred y cols., revista SLEEP, 2024 \u00b7 cohorte UK Biobank</cite>',
  corto:'<b>Dormir poco se paga en m\u00fasculo.</b> Una sola noche sin dormir baj\u00f3 la s\u00edntesis de '
     +'prote\u00edna muscular un 18%, subi\u00f3 el cortisol un 21% y baj\u00f3 la testosterona un 24%. Una semana '
     +'de noches de cinco horas baj\u00f3 la testosterona entre 10% y 15% en hombres j\u00f3venes.'
     +'<cite>Lamon y cols., 2021 \u00b7 Leproult y Van Cauter, 2011</cite>',
  siesta:'<b>La siesta corta s\u00ed sirve.</b> De 20 a 30 minutos, temprano en la tarde: mejora el estado '
     +'de alerta y la reacci\u00f3n sin dejarte atontado. M\u00e1s larga entra en sue\u00f1o profundo y despiertas '
     +'peor. Y si no te duermes, el rato acostado igual descansa.'
     +'<cite>Revisiones de siesta y rendimiento \u00b7 siesta de 20\u201330 min</cite>'
 };
 var OJO='<span class="ojo">Esto es informaci\u00f3n, no un diagn\u00f3stico. Y ojo: perseguir el n\u00famero '
       +'perfecto de sue\u00f1o tiene nombre y empeora el dormir. Si una noche sale mal, sale mal.</span>';
 var nt0=document.getElementById("sueNota");
 if(nt0)nt0.addEventListener("click",function(e){
  var b=e.target.closest(".info"); if(!b)return;
  var caja=document.getElementById("sueInfo"); if(!caja)return;
  var abierto=b.getAttribute("aria-expanded")==="true";
  nt0.querySelectorAll(".info").forEach(function(o){o.setAttribute("aria-expanded","false")});
  if(abierto){caja.innerHTML="";return}
  b.setAttribute("aria-expanded","true");
  caja.innerHTML='<div class="infoP">'+(INFOS[b.dataset.i]||"")+OJO+'</div>';
 });
 var hr=document.getElementById("hrow");
 if(hr)hr.addEventListener("click",function(e){
  var b=e.target.closest("button[data-h]");if(!b)return;
  var v=Number(b.dataset.h),cur=Number(S.g(sueKey(sueDia))||0);
  var nuevo=(v===cur?0:v);
  S.s(sueKey(sueDia),nuevo);pintaSueno();
  /* solo al anotar hoy: corregir un dia viejo no merece confeti */
  if(!sueDia&&nuevo>=7&&cur<7)
   celebra("\u00a1Dormiste bien!",nuevo+" horas. El m\u00fasculo crece ah\u00ed, no en la pesa.","\ud83d\ude34");
 });
})();

/* --- peso en el tiempo --- */
function pesoHist(){try{return JSON.parse(LSget("g.pesoh")||"[]")||[]}catch(e){return []}}
function pintaPeso(){
 var hh=pesoHist(),g=document.getElementById("grafPeso"),dl=document.getElementById("pesoDelta");
 if(!g)return;
 if(!hh.length){g.innerHTML="";if(dl){dl.className="delta";dl.textContent="Anota tu peso una vez por semana, el mismo día y a la misma hora."}return}
 var ult=hh.slice(-8),vs=ult.map(function(r){return r[1]});
 var mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs),rg=Math.max(1.5,mx-mn),gh="";
 ult.forEach(function(r){
  var alt=18+Math.round((r[1]-mn)/rg*74);
  var d=new Date(r[0]+"T00:00:00");
  gh+='<div class="b"><em>'+kg(r[1])+'</em><i style="height:'+alt+'%"></i><span>'+d.getDate()+"/"+(d.getMonth()+1)+'</span></div>';
 });
 g.innerHTML=gh;
 if(dl&&ult.length>1){
  var df=ult[ult.length-1][1]-ult[0][1];
  dl.className="delta "+(df>0?"sube":(df<0?"baja":""));
  dl.textContent=df===0?"Igual que al principio.":((df>0?"+":"")+kg(df)+" kg desde la primera marca.");
 }else if(dl){dl.className="delta";dl.textContent="Con dos marcas ya te muestro la diferencia."}
}
(function(){
 var b=document.getElementById("pesoOk"),inp=document.getElementById("pesoIn");
 if(!b)return;
 /* viene con tu último peso puesto: anotar es un solo toque */
 function rellena(){
  var hh=pesoHist(),v=hh.length?hh[hh.length-1][1]:(ONB.peso||0);
  if(v)inp.value=kg(v);
 }
 rellena();
 window.__rellenaPeso=rellena;
 b.addEventListener("click",function(){
  var v=parseFloat(String(inp.value).replace(",","."));
  if(!(v>=30&&v<=250))return;
  var hh=pesoHist(),d=today(),i,puesto=false;
  for(i=0;i<hh.length;i++)if(hh[i][0]===d){hh[i][1]=v;puesto=true}
  if(!puesto)hh.push([d,v]);
  hh.sort(function(a,b2){return a[0]<b2[0]?-1:1});
  if(hh.length>60)hh=hh.slice(-60);
  LSset("g.pesoh",JSON.stringify(hh));
  ONB.peso=v;guardaOnb();
  pintaPeso();rellena();
  /* Cambiar el peso cambia la meta de proteina, que se ve en la pantalla de
     Comida. En vez de llamar a Comida desde aqui, que seria una pantalla
     metiendose en otra, se avisa y app.js decide a quien repintar. */
  avisaPeso();
 });
})();

/* --- entrenamientos por semana --- */
function pintaSemanas(){
 var g=document.getElementById("grafSem");if(!g)return;
 var set={},i,j;hist().forEach(function(d){set[d]=1});
 var hoy=new Date();hoy.setHours(0,0,0,0);
 var lun=new Date(hoy);lun.setDate(lun.getDate()-((hoy.getDay()+6)%7));
 var gh="",mx=1,filas=[];
 for(i=7;i>=0;i--){
  var ini=new Date(lun);ini.setDate(ini.getDate()-i*7);var c=0;
  for(j=0;j<7;j++){var d=new Date(ini);d.setDate(d.getDate()+j);if(set[isoDe(d)])c++}
  if(c>mx)mx=c;filas.push([ini,c]);
 }
 filas.forEach(function(f){
  gh+='<div class="b"><em>'+(f[1]||"")+'</em><i class="'+(f[1]?"":"cero")+'" style="height:'+(f[1]?Math.round(f[1]/mx*86)+14:2)+'%"></i><span>'+f[0].getDate()+"/"+(f[0].getMonth()+1)+'</span></div>';
 });
 g.innerHTML=gh;
}

/* --- récords --- */
function pintaRecords(){
 var box=document.getElementById("recs");if(!box)return;
 var out=[],id;
 for(id in EXBY){
  if(!EXBY.hasOwnProperty(id))continue;
  var v=Math.max(Number(S.g("g.lw."+id)||0),Number(S.g("g.w."+id)||0));
  if(v>0)out.push([EXBY[id].n,v]);
 }
 out.sort(function(a,b){return b[1]-a[1]});
 if(!out.length){box.innerHTML='<p class="nada" style="margin:4px 2px">Apenas anotes tus kilos en la pesta&ntilde;a Hoy, aparecen aqu&iacute;.</p>';return}
 var h="";
 out.slice(0,8).forEach(function(r){h+='<div class="rec"><b>'+r[0]+'</b><span>'+kg(r[1])+' kg</span></div>'});
 box.innerHTML=h;
}
function pintaProgreso(){pintaSueno();pintaPeso();pintaSemanas();pintaRecords()}

export { pintaProgreso, pintaSueno, sueDia, conectaSueno, pesoHist };
