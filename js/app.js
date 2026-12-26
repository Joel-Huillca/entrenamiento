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
import { DESC, DESCMIN, DESCMAX, DESCREC, selDay, todayKey, ponSelDay, ponDesc,
         plan, subHoy, semanaActual, cuantasPesas, nadaAnotadoEstaSemana,
         cuidadoDe, hayCuidado } from './nucleo/semana.js';

/* La pantalla de Ajustes: tu nombre, el tema, tus datos, tu cuenta. */
import { pintaNube } from './pantallas/ajustes.js';

/* El motor 3D: escena, personaje, posado y visores. */
import { A3, CFG, P2, IK3, CHARID, CHARS, PANMODE, MODEL, APOYO, ACTIVE, cv, RAD, STYLE,
         Viewer, views, styleRow, pose, loadChar, a3nom, applyStyle, arranca3D,
         aseguraEscena, snapshot, glow, charDeSexo, attach, ponContacto, ponSilla, aroLiga,
         ponChar, ponPanMode, ponEstilo, ponVisorPrincipal, arrancaEstilo } from './motor3d/visor.js';

/* La pantalla Hoy: la sesion del dia, la racha y el calendario. */
import { renderChips, renderSess, setsDone, calcPlates, renderRacha, abreDia } from './pantallas/hoy.js';

/* La pantalla Cuerpo: el atlas de musculos, plano y en 3D. */
import { a3cuerpo, showMus, sinMus } from './pantallas/cuerpo.js';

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
import { enganchaDestellos } from './ui/destello.js';
import { enganchaGrupos, pintaResumenes } from './ui/grupos.js';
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
 /* Deja el nombre de la pantalla en el body. El css lo necesita: en pantalla
    grande Mover y Cuerpo ocupan el doble de ancho que las demas, y lo que va
    fijo (el engranaje, la burbuja) tiene que colgarse de ese borde y no del
    de la columna angosta. */
 try{document.body.dataset.pan=t}catch(e){}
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

/* Parte de la pantalla Hoy se mudo a pantallas/hoy.js. */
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
/* Parte de la pantalla Hoy se mudo a pantallas/hoy.js. */
/* ---------- comida ---------- */
/* Las ilustraciones de los alimentos se mudaron a datos/dibujos.js */


/* alimentos: proteina por porcion y un dato con fuente real */
/* FOOD y MEALS se mudaron a datos/alimentos.js */

/* La pantalla de Comida se mudo a pantallas/comida.js */
/* Parte de la pantalla Hoy se mudo a pantallas/hoy.js. */
/* ---------- quien se entera de que cambiaron las cosas ----------
   Todo el armado junto y al final, que es lo que hace este archivo: las
   pantallas avisan y aqui se decide quien repinta. Antes cada sitio que
   tocaba el perfil llamaba a mano a los repintados, repetido en varios
   lugares y facil de olvidar al agregar uno nuevo. */
/* Quien se entera de que cambiaron las cosas. Antes cada sitio que tocaba
   el perfil llamaba a mano a los repintados, repetido en varios lugares y
   facil de olvidar al agregar uno nuevo. Ahora avisan y aqui se escucha. */
escucha("plan", function(){
 /* cambio como se reparte la semana: descansos, genero, nivel */
 try{renderChips()}catch(e){}   /* renderChips ya repinta la racha */
 try{renderSess()}catch(e){}
});
/* Cambiar de pestaña lo manda app.js: las pantallas solo avisan. */
escucha("ir", function(t){ try{ go(t) }catch(e){} });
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

/* ---------- arranque ---------- */
/* Casi todo en esta app se guarda solo. Sin una senal visual, guardado y no
   guardado se ven igual y la gente vuelve a tocar por las dudas. */
try{enganchaDestellos()}catch(e){}
/* Ajustes era una lista plana de dieciseis bloques; ahora son cinco grupos
   cerrados con el valor de hoy al lado del titulo. */
try{enganchaGrupos()}catch(e){}
arrancaEstilo();
function redraw(){vB.draw()}
styleRow(document.getElementById("stB"),redraw);
renderChips();renderSess();renderProt();calcPlates();sinMus();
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
