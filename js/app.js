/* La aplicacion. Todo lo escrito por nosotros.
   Primer paso de la division en modulos: aqui ya no hay nada de terceros.
   Los siguientes pasos parten este archivo por areas (nucleo, ui, modulos,
   3d), segun ARQUITECTURA.md. */

/* three.js vive en motor3d/tres.js, que es el unico archivo que lo importa.
   Aqui se usa a traves de ese modulo. */
import { construyeEscena, escenaLista,
         BAR, DB, GLOW, LATB, LIGA, LIGAP, MANI, POLE_KNEE, RACKX, RK, RKP, SILLA, _D, _E, _E2, _H, _S, _U, _V, _a, _b, _pL, _pM, _pR, _pq, _q, _sv, _v, _wq, cableTo, cam, construyeSilla, contacto, key, rackUse, ren, scene, tenderLiga
       } from './motor3d/escena.js';
import { THREE, GLTFLoader, MeshoptDecoder, mergeGeometries, deinterleaveGeometry,
         cargaTres, hayTres } from './motor3d/tres.js';
window.cargaTres=cargaTres;   /* lo comprueba pruebas/humo.mjs */
Object.defineProperty(window,'__tresListo',{get:hayTres});
import { PERFILES, GLOBALES, pkey, LSget, LSset, S, guardaPerfiles,
         perfilActual, listaPerfiles, cambiaPerfil, alGuardar } from './nucleo/almacen.js';
import { ESPEJO, fotoParaSubir } from './nucleo/espejo.js';
/* Todas las fechas salen de aqui. Habia cuatro conversiones distintas
   repartidas por el proyecto y una usaba UTC, que corre el dia para
   quien vive al este de Greenwich. Ver nucleo/fechas.js. */
/* Los nombres de los musculos y su traduccion. Dato puro, sin logica. */
import { ABS, ADU, ANC, ANTE, BIC, BRAQ, BRQR, CUAD, DANT, DLAT, DORSAL, DPOS, ELEV, ERE, GEM, GMAX, GMED, INFRA, ISQ, OBL, PEC, PECC, PECM, PECS, PSOAS, QL, ROMB, SERR, SOL, SUBESC, SUPRA, TIB, TMAY, TMEN, TRANS, TRAPI, TRAPM, TRAPS, TRI, TRIL, J, ES, MUS, MB, MPOS, XMUS, A3DE } from './datos/musculos.js';
/* Los catalogos de ejercicios y sus posturas. Dato puro. */
import { EST, EJ, PORMUS, EX, EXBY, CASA, EQ_NOM } from './datos/ejercicios.js';
/* Como se reparte la semana. Dato puro. */
import { DKEY, DNAME, NM, SESS, APOSE, RESTS, INC, SEMANAS } from './datos/plan.js';
/* Como se reparte tu semana: dias, descansos y lo anotado en cada uno. */
import { DESC, DESCMIN, DESCMAX, DESCREC, GIRO, selDay, todayKey, ponSelDay, ponDesc,
         plan, subHoy, semanaActual, cuantasPesas, nadaAnotadoEstaSemana,
         cuidadoDe, hayCuidado } from './nucleo/semana.js';

/* La pantalla de Ajustes: tu nombre, el tema, tus datos, tu cuenta. */
import { pintaNube } from './pantallas/ajustes.js';

/* El motor 3D: escena, personaje, posado y visores. */
import { A3, CFG, P2, IK3, CHARID, CHARS, PANMODE, MODEL, APOYO, ACTIVE, cv, RAD, STYLE,
         Viewer, views, styleRow, pose, loadChar, a3nom, applyStyle, arranca3D,
         aseguraEscena, snapshot, glow, charDeSexo, attach, ponContacto, ponSilla, aroLiga,
         ponChar, ponPanMode, ponEstilo, ponVisorPrincipal, arrancaEstilo } from './motor3d/visor.js';

/* La pantalla Mover: el visor del movimiento, el selector y los filtros. */
import { vB, setEx, frame, filtraNivel, filtraPorMusculo, tengo, arrancaMover } from './pantallas/mover.js';

/* El cuerpo dibujado a mano en SVG, musculo por musculo. */
import { AN, anFill, anBox, anView, anLight } from './ui/mapa.js';

/* Avisos entre partes: quien cambia algo avisa, quien repinta escucha. */
import { avisa, escucha } from './nucleo/eventos.js';

/* El tema: colores, fondo animado y quien avisa cuando cambia. */
import { THEMES, THID, applyTheme, auroCheck, alCambiarTema } from './ui/tema.js';

/* Las hojas que suben desde abajo. Centraliza abrir, cerrar, Escape y el
   boton atras del telefono, que antes estaban repetidos hoja por hoja. */
import * as HOJAS from './ui/hojas.js';
import { pestanaActiva, esActiva, ponPestana } from './ui/pestanas.js';
import { kg } from './ui/numeros.js';
/* La pantalla de Comida. */
import { GSEL, DIETA, ponGuia, conectaComida, pintaComido, pintaComidas, pintaGuia, renderAgua, renderProt } from './pantallas/comida.js';
import { AMI, cargaAmigos, pintaAmigos, pintaAmiSh, pintaQRSh, cargaQR,
         amPara } from './pantallas/amigos.js';
import { pintaProgreso, pintaSueno, sueDia, ponSueDia, conectaSueno, pesoHist,
         alCambiarPeso } from './pantallas/progreso.js';
import { iniciales, iniDe, ponFoto } from './ui/foto.js';
import { celebra, conSonido } from './ui/avisos.js';
/* Quien usa la app y lo que se calcula con eso. Sin DOM. */
import { misEj, guardaMis, ONB, guardaOnb, recargaOnb, metaProt, esMujer, edadUso, avisoEdad, nivelSugerido, usuarioNom,
         LUGAR, NIVEL, JAULA, ponLugar, ponNivel, ponJaula } from './nucleo/persona.js';
import { FOOD, MEALS } from './datos/alimentos.js';
import { INK, ILUS } from './datos/dibujos.js';
import { GUIAS, FRASES } from './datos/textos.js';
import { hist, marcaDia, borraDia, racha, mejorRacha } from './nucleo/racha.js';
import { MESES_LARGOS } from './nucleo/fechas.js';
import { DIAS as DIAC, MESES as MESC, isoDe, today, dayAgo, lunesDe,
         weekStart, thisWeek, proximoLunes, diaMes, diaNom, fechaHoy
       } from './nucleo/fechas.js';


(function(){

/* El cuerpo dibujado en SVG se mudo a ui/mapa.js. */


/* El motor 3D (escena, personaje, posado y visores) se mudo a
   motor3d/visor.js. Lo comparten Hoy, Mover y Cuerpo. */
/* EX se mudo a datos/ejercicios.js */
/* Las posturas de cada ejercicio (P2, IK3, CFG) se mudaron a motor3d/visor.js. */
/* Habia aqui un segundo var RM identico al de mas abajo, sin usar. */
/* MB se mudo a datos/musculos.js */


/* ---------- almacenamiento ---------- */
/* todo lo que se guarda pasa por el perfil activo */
/* S viene de nucleo/almacen.js */

/* DKEY, DNAME, NM, SESS, APOSE, RESTS, INC y SEMANAS se mudaron a datos/plan.js */

/* ====== fusión: músculos del atlas + ejercicios nuevos ====== */
(function(){
 var EJBY={}; EJ.forEach(function(e){EJBY[e.id]=e});
 // 1) a los 17 que ya tienen pose 3D les pego los músculos del atlas
 EX.forEach(function(e){var j=EJBY[e.id]; if(j){e.p=j.p;e.s=j.s;e.est=j.e;e.niv=j.niv;e.tip=j.t}});
 // 2) los nuevos entran como ficha anatómica (sin pose todavía)
 var K={"Latissimus dorsi muscle":"dorsal","Teres major muscle":"dorsal","Rhomboid major muscle":"trapecio",
  "Rhomboid minor muscle":"trapecio","Descending part of trapezius muscle":"trapecio",
  "Transverse part of trapezius muscle":"trapecio","Ascending part of trapezius muscle":"trapecio",
  "Levator scapulae":"trapecio","Infraspinatus muscle":"hombro","Teres minor muscle":"hombro",
  "Supraspinatus muscle":"hombro","Clavicular part of deltoid muscle":"hombro",
  "Acromial part of deltoid muscle":"hombro","Scapular spinal part of deltoid muscle":"hombro",
  "Clavicular head of pectoralis major muscle":"pecho","Sternocostal head of pectoralis major muscle":"pecho",
  "(Abdominal part of pectoralis major muscle)":"pecho","Pectoralis minor muscle":"pecho",
  "Serratus anterior muscle":"pecho","Long head of biceps brachii":"biceps","Short head of biceps brachii":"biceps",
  "Brachialis muscle":"biceps","Brachioradialis muscle":"biceps","Long head of triceps brachii":"triceps",
  "Lateral head of triceps brachii":"triceps","Medial head of triceps brachii":"triceps","Anconeus muscle":"triceps",
  "Rectus abdominis muscle":"abdomen","External abdominal oblique muscle":"abdomen",
  "Internal abdominal oblique muscle":"abdomen","Transversus abdominis muscle":"abdomen",
  "Quadratus lumborum muscle":"abdomen","Psoas major":"abdomen",
  "Gluteus maximus muscle":"gluteo","Gluteus medius muscle":"gluteo","Gluteus minimus muscle":"gluteo",
  "Rectus femoris muscle":"cuadriceps","Vastus lateralis muscle":"cuadriceps","Vastus medialis muscle":"cuadriceps",
  "Vastus intermedius muscle":"cuadriceps","Long head of biceps femoris":"isquios","Short head of biceps femoris":"isquios",
  "Semitendinosus muscle":"isquios","Semimembranosus muscle":"isquios",
  "Medial head of gastrocnemius":"gemelo","Lateral head of gastrocnemius":"gemelo","Soleus muscle":"gemelo"};

 /* poses de los 26 ejercicios nuevos (objetivo de mano en el mundo, cuerpo de 170) */
 var POSE2={
  jal_neu :[{hx:16,hy:190,hz:14,pull:.05,ep:[.4,-1,.2]},{hx:14,hy:128,hz:8,pull:.95,ep:[.5,-1,-.3]}],
  jal_tras:[{hx:34,hy:192,hz:2,pull:.05,ep:[.6,-1,.1]},{hx:31,hy:152,hz:-20,pull:.95,ep:[.7,-1,-.1]}],
  pull_rec:[{hx:20,hy:170,hz:36,pull:.1,ep:[.2,-1,.45]},{hx:20,hy:86,hz:20,pull:.9,ep:[.2,-1,.2]}],
  curl_pb :[{hx:22,hy:70,hz:10,pull:.1,ep:[.15,-1,-.3]},{hx:22,hy:126,hz:28,pull:.9,ep:[.15,-1,-.5]}],
  ment_pb :[{hx:15,hy:70,hz:14,pull:.1,ep:[.3,-1,-.2]},{hx:21,hy:142,hz:14,pull:.9,ep:[.9,-.3,-.2]}],
  front_pb:[{hx:16,hy:70,hz:16,pull:.1,ep:[.2,-1,-.2]},{hx:16,hy:146,hz:36,pull:.9,ep:[.2,-1,.1]}],
  enc_pb  :[{hx:20,hy:72,hz:8,sy:0,pull:.1,ep:[.2,-1,-.2]},{hx:20,hy:86,hz:8,sy:10,pull:.9,ep:[.2,-1,-.2]}],
  glut_pb :[{hx:18,hy:104,hz:44,ln:28,fx:13,fy:3,fz:6,ep:[.3,-1,.2]},{hx:18,hy:104,hz:44,ln:28,fx:13,fy:34,fz:-46,ep:[.3,-1,.2]}],
  apert_pb:[{hx:13,hy:64,hz:20,pull:.1,ep:[.3,-1,.1]},{hx:54,hy:150,hz:32,pull:.9,ep:[.5,-.6,.2]}],
  dom_amp :[{hx:37,hy:214,hz:6,root:"hang",ep:[.6,-1,.1]},{hx:35,hy:176,hz:12,root:"hang",ep:[.7,-1,-.2]}],
  dom_neu :[{hx:16,hy:214,hz:6,root:"hang",ep:[.3,-1,.1]},{hx:16,hy:170,hz:14,root:"hang",ep:[.3,-1,-.3]}],
  dom_sup :[{hx:18,hy:214,hz:3,root:"hang",ep:[.2,-1,-.1]},{hx:18,hy:168,hz:18,root:"hang",ep:[.2,-1,-.5]}],
  colg_act:[{hx:24,hy:214,hz:4,root:"hang",sy:9,ep:[.4,-1,0]},{hx:24,hy:214,hz:4,root:"hang",sy:-5,ep:[.4,-1,0]}],
  sent_fron:[{hx:20,hy:148,hz:20,dy:0,ep:[.8,-.5,-.4]},{hx:20,hy:106,hz:20,dy:44,ep:[.8,-.5,-.4]}],
  rack_pull:[{hx:22,hy:58,hz:24,ln:48,ep:[.2,-1,.1]},{hx:22,hy:88,hz:12,ln:2,ep:[.2,-1,-.1]}],
  press_pal:[{hx:17,hy:138,hz:24,ep:[.5,-1,.1]},{hx:23,hy:194,hz:36,ep:[.4,-.8,.2]}],
  remo_pal :[{hx:20,hy:78,hz:36,ln:46,ep:[.85,-.6,.15]},{hx:20,hy:106,hz:16,ln:46,ep:[.95,-.45,-.3]}],
  plan_lat :[{hx:16,hy:8,hz:-92,root:"prone",ln:16,dy:0,ep:[.4,0,.8]},{hx:16,hy:8,hz:-92,root:"prone",ln:-2,dy:9,ep:[.4,0,.8]}],
  puente   :[{hx:23,hy:5,hz:-54,root:"lie",fx:12,fy:5,fz:-44,ln:0,ep:[.9,0,.2]},{hx:23,hy:5,hz:-54,root:"lie",fx:12,fy:5,fz:-44,ln:-46,ep:[.9,0,.2]}],
  rot_liga :[{hx:11,hy:98,hz:32,ep:[.08,-1,-.7]},{hx:40,hy:100,hz:20,ep:[.08,-1,-.7]}],
  abd_liga :[{hx:20,hy:76,hz:6,fx:10,fy:2,fz:0,ep:[.2,-1,-.2]},{hx:20,hy:76,hz:6,fx:28,fy:2,fz:0,ep:[.2,-1,-.2]}],
  arnold   :[{hx:13,hy:130,hz:24,ep:[.2,-1,-.5]},{hx:31,hy:200,hz:4,ep:[.4,-1,-.1]}],
  curl_mart:[{hx:22,hy:72,hz:8,ep:[.1,-1,-.3]},{hx:22,hy:124,hz:22,ep:[.1,-1,-.5]}],
  tri_sent :[{hx:13,hy:188,hz:4,ep:[.3,-1,.3]},{hx:15,hy:150,hz:-20,ep:[.3,-1,.3]}],
  remo_1m  :[{hx:22,hy:60,hz:32,ln:56,ep:[.85,-.6,.15]},{hx:22,hy:98,hz:14,ln:56,ep:[.95,-.45,-.3]}],
  sent_cop :[{hx:11,hy:122,hz:24,dy:0,ep:[.3,-1,-.4]},{hx:11,hy:98,hz:24,dy:46,ep:[.3,-1,-.4]}]
 };
 var IMP2={jal_neu:"ct",jal_tras:"ct",pull_rec:"ct",curl_pb:"cl",ment_pb:"cl",front_pb:"cl",
  enc_pb:"cl",glut_pb:"cl",apert_pb:"cl",sent_fron:"barf",rack_pull:"bar",press_pal:"bar",
  remo_pal:"bar",rot_liga:"liga",abd_liga:"ligap",arnold:"db",curl_mart:"db",tri_sent:"db",remo_1m:"db",sent_cop:"db"};
 var RACK2={jal_neu:"ph",jal_tras:"ph",pull_rec:"ph",curl_pb:"pl",ment_pb:"pl",front_pb:"pl",
  enc_pb:"pl",glut_pb:"pl",apert_pb:"pl",dom_amp:"pullup",dom_neu:"pullup",dom_sup:"pullup",
  colg_act:"pullup",sent_fron:"hooks",rack_pull:"hooks"};
 function keys(list){var o=[],seen={};list.forEach(function(n){var k=K[n];if(k&&!seen[k]){seen[k]=1;o.push(k)}});return o.length?o:["abdomen"]}

/* ====== modo casa: sin fierros, solo cuerpo, silla, piso y cuerda ======
   Dosis segun OMS 2020 y Physical Activity Guidelines for Americans:
   fuerza 2-3 dias por semana, 1 a 3 series de 8 a 12 repeticiones,
   empezando de a poco y subiendo con el tiempo. */
/* CASA se mudo a datos/ejercicios.js */
 var tengo={}; EX.forEach(function(e){tengo[e.id]=1});
 CASA.forEach(function(c){
  /* Esto arma un objeto nuevo con una lista fija de campos, asi que
     cualquier campo que no este nombrado aqui se pierde en silencio. Asi se
     perdia hold, y una plancha quedaba como si fuera de repeticiones. */
  EX.push({id:c.id,d:[],n:c.n,pl:"s",m:c.m,p:c.p,s:c.s||[],est:c.e,niv:c.niv,tip:c.t,
   casa:true, root:c.root||null, im:null, rk:null, hold:c.hold||0,
   a:c.a,b:c.b, cue:c.t, err:"Movimiento de casa: sin fierros, solo tu cuerpo."});
 });
 EJ.forEach(function(j){ if(tengo[j.id])return;
  var pz=POSE2[j.id];
  EX.push({id:j.id,d:[],n:j.n,pl:"s",m:keys(j.p.concat(j.s)).slice(0,3),
   p:j.p,s:j.s,est:j.e,niv:j.niv,tip:j.t,
   im:IMP2[j.id]||null, rk:RACK2[j.id]||null,
   root:(pz&&pz[0].root)||null, hold:pz?0:1, solo2d:!pz,
   a:pz?pz[0]:{hx:24,hy:74,hz:6,ep:[.2,-1,-.3]},
   b:pz?pz[1]:{hx:24,hy:74,hz:6,ep:[.2,-1,-.3]},
   cue:j.t, err:"Movimiento nuevo: dime si algo se ve raro y lo afino."});
 });
})();
EX.forEach(function(e){var st=e.est||"", rk=e.rk||(CFG[e.id]||{}).r;
  if(st==="pa"||st==="pb"||rk==="ph"||rk==="pl")e.face=180});
/* ejercicios propios del perfil, al final de la lista */
(function(){
 var ATL={pecho:["Clavicular head of pectoralis major muscle","Sternocostal head of pectoralis major muscle"],
  dorsal:["Latissimus dorsi muscle","Teres major muscle"],
  hombro:["Clavicular part of deltoid muscle","Acromial part of deltoid muscle","Scapular spinal part of deltoid muscle"],
  biceps:["Long head of biceps brachii","Short head of biceps brachii","Brachialis muscle"],
  triceps:["Long head of triceps brachii","Lateral head of triceps brachii","Medial head of triceps brachii"],
  trapecio:["Descending part of trapezius muscle","Transverse part of trapezius muscle"],
  abdomen:["Rectus abdominis muscle","External abdominal oblique muscle","Transversus abdominis muscle"],
  cuadriceps:["Rectus femoris muscle","Vastus lateralis muscle","Vastus medialis muscle"],
  isquios:["Long head of biceps femoris","Semitendinosus muscle","Semimembranosus muscle"],
  gluteo:["Gluteus maximus muscle","Gluteus medius muscle"],
  gemelo:["Medial head of gastrocnemius","Lateral head of gastrocnemius","Soleus muscle"]};
 try{
  misEj().forEach(function(x,i){
   var p=[]; (x.m||[]).forEach(function(k){ (ATL[k]||[]).forEach(function(n){if(p.indexOf(n)<0)p.push(n)}) });
   var det=[]; if(x.kg)det.push(x.kg+" kg"); if(x.ser&&x.rep)det.push(x.ser+" series de "+x.rep);
   EX.push({id:"mio"+i,d:[],n:x.n,pl:"s",m:(x.m||["abdomen"]).slice(0,3),p:p,s:[],est:x.e||"mn",mio:true,
    hold:1,a:{hx:24,hy:74,hz:6,ep:[.2,-1,-.3]},b:{hx:24,hy:74,hz:6,ep:[.2,-1,-.3]},
    cue:det.length?("Tu ejercicio: "+det.join(" · ")):"Ejercicio que agregaste tú.",
    err:"Lo agregaste tú, así que no tiene animación. En Músculos ves lo que trabaja."});
  });
 }catch(e){}
})();
/* EXBY se mudo a datos/ejercicios.js */
try{window.EX=EX;window.EXBY=EXBY}catch(e){}
/* El catalogo ya esta entero: recien ahora Mover puede pintar su selector. */
arrancaMover();
/* kg() se mudo a ui/numeros.js */
EX.forEach(function(e){var old=S.g("joel.w."+e.id);if(old&&!S.g("g.w."+e.id))S.s("g.w."+e.id,old)});

/* ---------- pestañas ---------- */
var IC={
 hoy:'<path d="M4 7h3v10H4zM17 7h3v10h-3zM7 12h10M2 10v4M22 10v4"/>',
 mover:'<circle cx="12" cy="4.6" r="2.1"/><path d="M12 7.5v6M12 13.5l-3.2 6M12 13.5l3.2 6M6.5 10l5.5 1.4L17.5 10"/>',
 cuerpo:'<path d="M12 2.6a2 2 0 110 4 2 2 0 010-4zM8 8h8l1 6h-2.2l-.5 7h-2.1l-.6-5-.6 5H8.9l-.5-7H6z"/>',
 comida:'<path d="M6 3v8a2.5 2.5 0 005 0V3M8.5 11v10M18 3c-1.6 1-2.4 3-2.4 5.2 0 1.6.7 2.4 2.4 2.6V21"/>',
 jaula:'<path d="M4 20h16M7.5 16.5l3.5-5 3 3 5.5-7.5"/><circle cx="7.5" cy="16.5" r="1.3"/><circle cx="11" cy="11.5" r="1.3"/><circle cx="14" cy="14.5" r="1.3"/>'
};
var TABS=[["hoy","Hoy"],["mover","Mover"],["cuerpo","Cuerpo"],["comida","Comida"],["jaula","Progreso"]];
var nav=document.getElementById("nav");
/* La pestana activa vive en ui/pestanas.js para que las pantallas puedan
   preguntarla sin importar de app.js, que esta por encima de ellas. */

TABS.forEach(function(t){
 var b=document.createElement("button");b.type="button";b.dataset.t=t[0];
 b.setAttribute("aria-pressed",t[0]==="hoy"?"true":"false");
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[t[0]]+'</svg>'+t[1];
 b.addEventListener("click",function(){go(t[0])});nav.appendChild(b);
});
/* La barra de abajo no siempre mide lo mismo (letra del sistema, gestos).
   Se mide de verdad y se reserva justo eso: si no, queda una franja muerta
   encima de la barra en todas las pantallas. */
function midaNav(){
 if(!nav)return;
 var h=Math.round(nav.getBoundingClientRect().height);
 if(h>24&&h<160)document.documentElement.style.setProperty("--nav",h+"px");
}
midaNav();
addEventListener("resize",midaNav);
/* Si el navegador devuelve la pagina desde su cache al apretar atras, puede
   traer a la vista una sesion que ya se cerro. Si la pantalla dice que hay
   cuenta y ya no la hay, se recarga. */
addEventListener("pageshow",function(e){
 if(!e||!e.persisted)return;
 try{
  var hay=!!(window.NUBE&&NUBE.hay&&NUBE.hay());
  if(LSget("g.user")&&!hay)location.reload();
 }catch(x){}
});
addEventListener("orientationchange",function(){setTimeout(midaNav,220)});
if(window.ResizeObserver){try{new ResizeObserver(midaNav).observe(nav)}catch(e){}}
setTimeout(midaNav,400);
var HEAD={hoy:["Hoy",""],mover:["Movimientos","Cómo se hace cada uno"],cuerpo:["Tu cuerpo","Dónde está cada músculo"],comida:["Comida",""],jaula:["Tu progreso","Lo que vas midiendo"]};
/* El titulo y el subtitulo de la pestaña. Estaba escrito en dos sitios casi
   igual, y el de abajo (al terminar los primeros pasos) no tocaba el titulo,
   asi que podian quedar diciendo cosas distintas. */
function pintaCabecera(t){
 var h=HEAD[t]; if(!h)return;
 var tit=document.getElementById("tTitle"), sub=document.getElementById("tSub");
 if(tit)tit.textContent=h[0];
 if(sub)sub.textContent=(t==="hoy")?subHoy():(t==="comida"?(metaProt()+" g de prote\u00edna al d\u00eda"):h[1]);
}
/* el encabezado se va al bajar y vuelve apenas subes un poco */
(function(){
 var top=document.querySelector(".top");if(!top)return;
 var ult=0,acum=0;
 addEventListener("scroll",function(){
  var y=Math.max(0,window.scrollY||document.documentElement.scrollTop||0),d=y-ult;
  if(Math.abs(d)<2){ult=y;return}
  if(d>0){acum=Math.max(0,acum)+d}else{acum=Math.min(0,acum)+d}
  if(y<60){top.classList.remove("fuera");acum=0}
  else if(acum>70){top.classList.add("fuera");acum=0}
  else if(acum<-18){top.classList.remove("fuera");acum=0}
  ult=y;
 },{passive:true});
})();

var moverPintado=false;
function go(t){ if(t==="jaula"){try{pintaProgreso()}catch(e){}try{cargaAmigos()}catch(e){}}
 if(t==="mover"||t==="cuerpo"){try{window.__muestraCtrl&&window.__muestraCtrl()}catch(e){}}
 
 ponPestana(t);
 var ps=document.querySelectorAll(".pane");
 for(var i=0;i<ps.length;i++)ps[i].classList.toggle("on",ps[i].id==="p-"+t);
 var bs=nav.querySelectorAll("button");
 for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.t===t?"true":"false");
 pintaCabecera(t);
 if(t==="mover"){
  /* La primera vez hay que pintar el cuadro: draw() solo no basta porque
     la postura la calcula frame(), y al arrancar se salto a proposito. */
  if(!moverPintado){moverPintado=true;try{frame(cur&&cur.hold?1:0)}catch(e){}}
  vB.resize();vB.draw();if(window.__mide)setTimeout(window.__mide,40);
  var hm=document.getElementById("a3host");
  if(hm&&window.A3&&A3.ren&&A3.ren.domElement.parentNode!==hm){hm.appendChild(A3.ren.domElement);
   A3.onName=function(n){var e=document.getElementById("a3name");if(e)e.textContent=n};
   if(typeof cur!=="undefined"&&cur&&cur.p)A3.setEx(cur.p,cur.s);
   setTimeout(function(){A3.resize();A3.draw()},40)}}
 if(t==="cuerpo"){renderVol();a3cuerpo();try{window.__vivoCuerpo&&window.__vivoCuerpo()}catch(e){}}
 window.scrollTo(0,0);
}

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
function renderRacha(){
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

function setsDone(id,d){return Number(S.g("g.s."+(d||today())+"."+id)||0)}
function weekCount(){var c=0;DKEY.forEach(function(k){if(plan(k).x&&thisWeek(S.g("g.done."+k)))c++});return c}
function renderChips(){
 chips.innerHTML="";
 DKEY.forEach(function(k){
  var b=document.createElement("button");b.type="button";b.textContent=DNAME[k];
  b.setAttribute("aria-pressed",k===selDay?"true":"false");
  if(plan(k).x&&thisWeek(S.g("g.done."+k)))b.classList.add("ok");
  b.addEventListener("click",function(){ponSelDay(k);renderChips();renderSess();document.getElementById("tSub").textContent=subHoy()});
  chips.appendChild(b)});
 renderRacha();
}
/* Quien se entera de que cambiaron las cosas. Antes cada sitio que tocaba
   el perfil llamaba a mano a los repintados, repetido en varios lugares y
   facil de olvidar al agregar uno nuevo. Ahora avisan y aqui se escucha. */
escucha("plan", function(){
 /* cambio como se reparte la semana: descansos, genero, nivel */
 try{renderChips()}catch(e){}   /* renderChips ya repinta la racha */
 try{renderSess()}catch(e){}
});
escucha("entro", function(){
 /* termino de configurarse: lo que depende de sus datos */
 try{renderProt()}catch(e){}
 try{window.pintaDatos&&window.pintaDatos()}catch(e){}
 try{pintaCabecera(pestanaActiva())}catch(e){}
});
escucha("datos", function(){
 /* llegaron datos nuevos (entro alguien, o bajo la nube): repinta lo visible */
 try{renderProt()}catch(e){}
 try{renderAgua()}catch(e){}
 try{pintaGuia()}catch(e){}
 try{pintaComidas()}catch(e){}
 try{renderSess()}catch(e){}
 try{renderChips()}catch(e){}
 try{filtraNivel()}catch(e){}
});

var abierto=null;
function renderSess(){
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
 if(t.dataset.see){go("mover");setEx(EXBY[t.dataset.see]);return}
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
function showMus(k){
 var m=MB[k]||XMUS[k]; if(!m)return;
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
  go("mover");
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
/* ---------- el atlas 3D también vive en el módulo Cuerpo ---------- */
function a3cuerpo(){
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
  setTimeout(function(){A3.resize();A3.draw()},30);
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

/* ---------- tu semana por musculo ----------
   Antes era una lista de numeros que no pedian nada. Ahora dice en una
   linea que te falto, pone arriba lo mas descuidado (que es lo unico que
   hay que hacer distinto esta semana) y de un toque te deja en el
   ejercicio, eligiendo uno que puedas hacer con lo que tienes. */
var META_SERIES=6;
function unirY(l){
 if(l.length===1)return l[0];
 if(l.length===2)return l[0]+" y "+l[1];
 return l.slice(0,-1).join(", ")+" y "+l[l.length-1];
}
function ejercicioDe(k){
 var cand=[],i,e;
 for(i=0;i<EX.length;i++){
  e=EX[i]; if(!e.m||e.m.indexOf(k)<0)continue;
  var puedo = (e.niv||2)<=NIVEL && (LUGAR==="casa" ? !!e.casa : (!e.casa && tengo(e.est)));
  cand.push({e:e, principal:(e.m[0]===k), puedo:puedo});
 }
 if(!cand.length)return null;
 cand.sort(function(a,b){
  if(a.puedo!==b.puedo)return a.puedo?-1:1;          /* primero lo que si puedes hacer */
  if(a.principal!==b.principal)return a.principal?-1:1;
  return 0;
 });
 return cand[0].e;
}
function vaAlMusculo(k){
 var e=ejercicioDe(k); if(!e)return;
 go("mover");
 try{setEx(e)}catch(x){}
 try{window.scrollTo({top:0,behavior:"smooth"})}catch(x){window.scrollTo(0,0)}
}
function renderVol(){
 var caja=document.getElementById("volBox"); if(!caja)return;
 var tot={};MUS.forEach(function(m){tot[m.k]=0});
 for(var d=0;d<7;d++){var dd=dayAgo(d);
  EX.forEach(function(e){var n=setsDone(e.id,dd);
   if(n&&e.m)e.m.forEach(function(k){if(tot[k]!==undefined)tot[k]+=n})})}

 var filas=MUS.map(function(m){
  return {k:m.k, n:m.n.split(" (")[0], v:tot[m.k], va:!!ejercicioDe(m.k)};
 });
 var suma=0; filas.forEach(function(f){suma+=f.v});
 var flojos=filas.filter(function(f){return f.v<META_SERIES});

 /* lo descuidado arriba; a igual numero, orden estable por nombre */
 filas.sort(function(a,b){return (a.v-b.v) || a.n.localeCompare(b.n)});

 var top;
 if(!suma){
  top='<div class="volTop">Todav&iacute;a no marcas series esta semana. '
     +'Apenas marques una, ac&aacute; te voy diciendo qu&eacute; te falta.</div>';
 }else if(!flojos.length){
  top='<div class="volTop ok">Semana <b>pareja</b>: todos pasaron de '+META_SERIES
     +' series. As&iacute; se crece sin que nada quede atr&aacute;s.</div>';
 }else{
  var orden2=flojos.slice().sort(function(x,y){return (x.v-y.v)||x.n.localeCompare(y.n)});
  var nn=orden2.slice(0,3).map(function(f){return f.n.toLowerCase()});
  if(flojos.length<=3){
   top='<div class="volTop">Esta semana te falt&oacute; <b>'+unirY(nn)
      +'</b>. Toca el que quieras y te dejo en su ejercicio.</div>';
  }else{
   top='<div class="volTop">Esta semana quedaron <b>'+flojos.length
      +' m&uacute;sculos cortos</b>. Los m&aacute;s atrasados: '+unirY(nn)
      +'. Toca cualquiera y te dejo en su ejercicio.</div>';
  }
 }

 var mx=Math.max(10,META_SERIES), h="";
 filas.forEach(function(f){
  var p=Math.min(100,f.v/mx*100);
  h+='<button type="button" class="r'+(f.v<META_SERIES?" low":"")+(f.va?" va":"")+'"'
   +(f.va?' data-mus="'+f.k+'"':' disabled')+'>'
   +'<span>'+f.n+'</span><div><i style="width:'+p+'%"></i></div>'
   +'<b>'+f.v+'</b><em class="ch">&rsaquo;</em></button>';
 });
 caja.innerHTML=h;
 var cont=caja.parentElement;
 var antes=cont.querySelector(".volTop"); if(antes)antes.remove();
 cont.insertAdjacentHTML("afterbegin",top);

 caja.querySelectorAll("[data-mus]").forEach(function(b){
  b.addEventListener("click",function(){vaAlMusculo(b.dataset.mus)});
 });
}

/* El tema lo pinta ui/tema.js. Lo unico que queda aqui es repintar las
   escenas 3D cuando cambia, porque el 3D es de app.js y no de ui/. */
alCambiarTema(function(id,t){
 try{scene.background=new THREE.Color(t[4])}catch(e){}
 try{if(A3&&A3.sc){A3.sc.background=new THREE.Color(t[4]);if(A3.ready)A3.draw()}}catch(e){}
 try{if(ACTIVE)ACTIVE.draw()}catch(e){}
});

/* La pantalla de Ajustes se mudo a pantallas/ajustes.js. */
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

/* ---------- comida ---------- */
/* Las ilustraciones de los alimentos se mudaron a datos/dibujos.js */


/* alimentos: proteina por porcion y un dato con fuente real */
/* FOOD y MEALS se mudaron a datos/alimentos.js */

/* La pantalla de Comida se mudo a pantallas/comida.js */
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
function abreDia(k){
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
function calcPlates(){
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

/* ---------- arranque ---------- */
arrancaEstilo();
function redraw(){vB.draw()}
styleRow(document.getElementById("stB"),redraw);
renderChips();renderSess();renderProt();calcPlates();showMus("hombro");
/* Sin pintar: dibujar aqui construia la escena 3D entera al abrir la app,
   con su contexto WebGL y sus materiales, estuvieras mirando el visor o no. */
setEx(EX[0],true);
document.getElementById("tSub").textContent=subHoy();
/* La app ya es usable: ahora si se pide three.js, en segundo plano y sin
   frenar nada, para que al tocar Mover normalmente ya este. */
try{
 if(window.requestIdleCallback)requestIdleCallback(function(){cargaTres()},{timeout:4000});
 else setTimeout(function(){cargaTres()},1200);
}catch(e){ setTimeout(function(){cargaTres()},1200) }
/* El bucle de animacion se mudo a pantallas/mover.js, con playing y cur. */

/* ---------- arranque de la nube ----------
   Si hay cuenta: se baja lo que falte y se sube lo de aqui. Si no hay,
   esto no corre y la app funciona igual de bien sin internet. */
(function(){
 try{ if(window.ESPEJO) ESPEJO.escucha(function(){try{pintaNube()}catch(e){}}); }catch(e){}
 try{ pintaNube(); }catch(e){}
 if(!(window.NUBE&&NUBE.hay()&&window.ESPEJO))return;
 var yaRecargo=false;
 try{yaRecargo=sessionStorage.getItem("nubeRecarga")==="1"}catch(e){}
 setTimeout(function(){
  ESPEJO.entrada().then(function(n){
   /* si bajaron datos de otro telefono, se repinta una sola vez */
   if(n>0&&!yaRecargo){
    try{sessionStorage.setItem("nubeRecarga","1")}catch(e){}
    try{sessionStorage.setItem("reentrar","0")}catch(e){}
    location.reload();
   }
  }).catch(function(){});
 },900);
 /* al cerrar la pestana, un ultimo empujon */
 addEventListener("visibilitychange",function(){
  if(document.visibilityState==="hidden"){try{ESPEJO.sube(false)}catch(e){}}
 });
})();
})();
