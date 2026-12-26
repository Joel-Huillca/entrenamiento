/* La pantalla de Ajustes: tu nombre, el tema, tus datos, tu foto, los dias
   de descanso y tu cuenta en la nube.

   Es la pantalla donde todo converge, porque cambiar tu peso o tus descansos
   obliga a repintar media app. Eso no se hace llamando a las otras pantallas
   por su nombre, que es como estaba: se avisa con avisa("plan") y quien
   tenga algo que repintar escucha. Asi esta pantalla no sabe que existen las
   demas, y una pantalla nueva se entera sin tocar este archivo. */

import { LSget, LSset, PERFILES, perfilActual, salDeLaCuenta } from '../nucleo/almacen.js';
import { ONB, guardaOnb, recargaOnb, metaProt, avisoEdad, usuarioNom,
         LUGAR, NIVEL } from '../nucleo/persona.js';
import { DESC, DESDIAS, DESCMIN, DESCMAX, ponDesc, ponDescDias, repartidos, cuantasPesas,
         nadaAnotadoEstaSemana } from '../nucleo/semana.js';
import { DKEY } from '../datos/plan.js';
import { diaMes, proximoLunes } from '../nucleo/fechas.js';
import { ESPEJO, fotoParaSubir } from '../nucleo/espejo.js';
import { THEMES, THID, applyTheme, auroCheck } from '../ui/tema.js';
import { avisa, escucha } from '../nucleo/eventos.js';
import { celebra } from '../ui/avisos.js';
import { iniDe, iniciales, ponFoto } from '../ui/foto.js';
import { esc } from '../ui/escapa.js';
import { kg } from '../ui/numeros.js';
import { esActiva } from '../ui/pestanas.js';
import { DIETA, ponGuia, pintaGuia, renderProt } from './comida.js';
import * as HOJAS from '../ui/hojas.js';
import { vigila } from '../ui/notas.js';
import { VERSION } from '../version.js';
import { queOfrecer, pideInstalar, alPoderInstalar, marca } from '../pwa/instalar.js';

var APPNAME=(function(){try{return LSget("g.name")||"Joel Huillca"}catch(e){return "Joel Huillca"}})();
function applyName(n){
 APPNAME=n||"Joel Huillca";
 var a=document.querySelector(".brand .nm"); if(a)a.textContent=APPNAME;
 var b=document.querySelector(".intro b"); if(b)b.textContent=APPNAME;
 var ini=iniciales(APPNAME,"JH");
 var m=document.querySelector(".brand .mk"); if(m)m.textContent=ini||"JH";
}
/* Ajustes repinta lo suyo cuando alguien termina de configurarse. Antes lo
   llamaban por nombre desde fuera; ahora Ajustes decide que mira. */
escucha("entro", function(){
 try{pintaUsuario()}catch(e){}
 try{pintaCuenta()}catch(e){}
});
/* Lo mismo cuando los datos bajan de la nube: la foto y el nombre llegan
   despues de que la cabecera se pinto. */
escucha("perfil", function(){
 try{pintaUsuario()}catch(e){}
 try{pintaCuenta()}catch(e){}
});

(function(){
 var sh=document.getElementById("sheet"),op=document.getElementById("thOpts"),nm=document.getElementById("nmIn");
 Object.keys(THEMES).forEach(function(k){
  var b=document.createElement("button");b.type="button";b.textContent=THEMES[k][0];b.dataset.t=k;
  /* El destello va DENTRO del click. Estaba una linea mas abajo, o sea en el
     bucle que crea los botones, donde ademas __destelloGuardado todavia no
     existe: no se veia ni al arrancar ni al elegir tema. */
  b.addEventListener("click",function(){
   applyTheme(k);try{LSset("g.theme",k)}catch(e){}mark();auroCheck();
   try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e){}
  });
  op.appendChild(b)});
 function mark(){var bs=op.querySelectorAll("button");
  for(var i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.t===THID?"true":"false")}
 document.getElementById("cogB").addEventListener("click",function(){
  nm.value=APPNAME;mark();sh.classList.add("on");
  try{window.__pintaCogX&&window.__pintaCogX()}catch(e){}
 });
 /* El boton de abajo no hacia nada: solo cerraba. Si habias tocado tus datos
    y te ibas por aqui, el recalculo quedaba pendiente sin que lo supieras.
    Ahora el mismo boton cambia de nombre y de trabajo segun como estes: si
    hay algo sin aplicar, aplica y cierra; si no, cierra y ya. Y si te vas
    tocando fuera, avisa en vez de dejarlo a medias. */
 function sucio(){var g=document.getElementById("dtGuardar");return !!(g&&!g.hidden)}
 /* Hay dos clases de cambio en Ajustes y antes el boton de abajo no reaccionaba
    a ninguna de las dos. El tema, el genero o el personaje se guardan al
    instante, asi que decir "guardar cambios" seria mentira: lo que corresponde
    es confirmar que ya quedo. Los datos (peso, altura, edad) si necesitan un
    recalculo, y esos mantienen el boton de guardar.
    En los dos casos el boton se mueve, que era lo que faltaba: tocar algo y no
    ver ninguna reaccion se siente como que la app no te escucho. */
 var relojDest=null;
 window.__destelloGuardado=function(){
  var b=document.getElementById("cogX"), n=document.getElementById("cogXn");
  if(!b||sucio())return;
  b.textContent="Guardado \u2713";
  b.classList.remove("hay","listo"); void b.offsetWidth; b.classList.add("listo");
  if(n)n.textContent="Se guard\u00f3 solo, no hace falta confirmar.";
  clearTimeout(relojDest);
  relojDest=setTimeout(function(){
   b.classList.remove("listo");
   if(window.__pintaCogX)window.__pintaCogX();
  },1800);
 };
 window.__pintaCogX=function(){
  var b=document.getElementById("cogX"),n=document.getElementById("cogXn");
  if(!b)return;
  if(sucio()){b.textContent="Guardar cambios y cerrar";b.classList.add("hay");
   if(n)n.textContent="Tienes cambios sin aplicar.";}
  else{b.textContent="Cerrar ajustes";b.classList.remove("hay");
   if(n)n.textContent="Todo lo dem\u00e1s se guarda solo.";}
 };
 function salirAj(){
  if(sucio()){
   var g=document.getElementById("dtGuardar");
   sh.dataset.cerrar="1";
   g.click();                       /* aplica, y al terminar cierra solo */
   return;
  }
  sh.classList.remove("on");
 }
 window.__cierraAjustes=function(){
  if(sh.dataset.cerrar){delete sh.dataset.cerrar;sh.classList.remove("on")}
 };
 document.getElementById("cogX").addEventListener("click",salirAj);
 HOJAS.conecta("shRacha",{cerrarCon:["rachaX"]});
 sh.addEventListener("click",function(e){
  if(e.target!==sh)return;
  if(sucio()){
   var av=document.getElementById("dtAviso");
   if(av){av.hidden=false;av.classList.remove("late");void av.offsetWidth;av.classList.add("late");
    try{av.scrollIntoView({block:"center",behavior:"smooth"})}catch(e2){}}
   return;                          /* no se cierra a medias */
  }
  sh.classList.remove("on");
 });
 nm.addEventListener("input",function(){applyName(nm.value);try{LSset("g.name",nm.value)}catch(e){}});
 applyTheme(THID);applyName(APPNAME);mark();auroCheck();
})();

/* ---------- quien entro y sus datos ---------- */
/* ---------- el tema Aurora trae la misma luz de la entrada ---------- */
var _auroRaf=0;
/* ---------- fondos vivos ----------
   Aurora y Hierba comparten motor. Se dibuja chico y se escala: en un
   telefono eso es la diferencia entre fluido y caliente. */
/* se declara como funcion y no como objeto: al arrancar, el tema se aplica
   antes de llegar a esta linea, y un objeto no estaria listo todavia */


/* ---------- los dias de descanso ----------
   Vive fuera de pintaCuenta a proposito: aqui se engancha una sola vez y se
   expone pinta() para que quien repinte la pantalla lo llame sin volver a
   enganchar nada. */
var DESCANSOS=(function(){
 /* ---- cuantos dias descansas ----
    La cantidad de descanso no la puede fijar la app por la persona. Aqui se
    elige, con la recomendacion al lado para que la eleccion sea informada y
    no a ojo: lo habitual son 2, el tope son 5 porque con 6 ya no se llega a
    las dos sesiones de fuerza por semana que recomiendan las guias. */
 var nOps=document.getElementById("ndescOpts"), nNota=document.getElementById("ndescNota");
 function pintaNDesc(){
  var pend=LSget("g.descDiasProx");
  var efectivos=(pend?String(pend).split(","):DESDIAS);
  var efectivo=efectivos.length;
  if(nOps)nOps.querySelectorAll("button").forEach(function(x){
   x.setAttribute("aria-pressed",Number(x.dataset.n)===efectivo?"true":"false")});
  if(!nNota)return;
  var pesas=cuantasPesas(efectivo);
  nNota.textContent="Con "+efectivo+(efectivo===1?" descanso":" descansos")
   +" te quedan "+pesas+(pesas===1?" día":" días")+" de pesas. "
   +"Lo habitual son 2. El Colegio Americano de Medicina del Deporte recomienda "
   +"entrenar cada grupo muscular 2 o 3 días por semana dejando al menos 48 horas "
   +"entre sesiones del mismo grupo, y por eso el tope aquí son 5: con 6 o 7 "
   +"descansos ya no caben las dos sesiones de fuerza que recomiendan.";
 }
 if(nOps)nOps.addEventListener("click",function(e){
  var x=e.target.closest&&e.target.closest("button"); if(!x||!x.dataset.n)return;
  var n=Number(x.dataset.n);
  if(n<DESCMIN||n>DESCMAX)return;
  try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e3){}
  /* Cambiar la cantidad vuelve a colocar los dias en el reparto por defecto,
     que es el que deja las pesas mas separadas. Desde ahi se mueven a mano. */
  var l=repartidos(n);
  cola=l.slice();
  guardaDias(l);
 });
 pintaNDesc();

 /* ---- que dias descansas ----
    Se eligen los dias, no un desplazamiento. Siempre hay exactamente tantos
    marcados como descansos elegiste: si tocas uno nuevo estando llenos, se
    apaga el que llevaba mas tiempo puesto, asi nunca quedan ni de mas ni de
    menos y no hay que acordarse de apagar antes de encender. */
 var dOps=document.getElementById("descOpts"), dNota=document.getElementById("descNota");
 var DLARGO={lun:"lunes",mar:"martes",mie:"mi\u00e9rcoles",jue:"jueves",vie:"viernes",sab:"s\u00e1bado",dom:"domingo"};
 /* lo elegido en el orden en que se fue tocando, para saber a quien le toca salir */
 var cola=DESDIAS.slice();

 function listaBonita(l){
  var n=l.map(function(k){return DLARGO[k]});
  if(n.length===1)return n[0];
  return n.slice(0,-1).join(", ")+" y "+n[n.length-1];
 }

 /* Juntos o separados: las guias piden dejar al menos un dia entre sesiones
    del mismo grupo muscular y no mas de tres. Como el plan rota los grupos,
    entrenar dos dias seguidos no es problema; lo que si lo es son los huecos
    largos. Esto mide el hueco mas grande sin pesas. */
 function huecoMayor(dias){
  var fuera={},i,seg=0,peor=0;
  for(i=0;i<dias.length;i++)fuera[dias[i]]=true;
  /* dos vueltas, porque la semana se repite y el hueco puede cruzar el domingo */
  for(i=0;i<14;i++){
   if(fuera[DKEY[i%7]]){seg++; if(seg>peor)peor=seg}
   else seg=0;
  }
  return Math.min(peor,dias.length);
 }

 function pintaDesc(){
  var pend=LSget("g.descDiasProx"), desde=LSget("g.descDesde");
  var efectivos=(pend?String(pend).split(","):DESDIAS);
  var puesto={},i;
  for(i=0;i<efectivos.length;i++)puesto[efectivos[i]]=true;
  if(dOps)dOps.querySelectorAll("button").forEach(function(x){
   x.setAttribute("aria-pressed",puesto[x.dataset.d]?"true":"false")});
  if(!dNota)return;
  var hueco=huecoMayor(efectivos);
  var base="Toca otro d\u00eda para moverlo; el que llevaba m\u00e1s tiempo puesto se apaga solo. Para descansar menos d\u00edas, baja el n\u00famero de arriba. Cumplir el descanso tambi\u00e9n suma a tu racha.";
  /* Solo se avisa cuando pasa de verdad, no por costumbre. */
  if(hueco>=3)base="Te quedan "+hueco+" d\u00edas seguidos sin pesas. Las gu\u00edas de entrenamiento piden no dejar m\u00e1s de tres d\u00edas entre sesiones del mismo grupo muscular, as\u00ed que convi\u00e9ne separarlos. "+base;
  if(pend){
   dNota.innerHTML='<b>Queda tomado para '+listaBonita(efectivos)+'.</b> '
    +'Entra el lunes '+diaMes(desde)+', no hoy: as\u00ed no se te mueve lo que ya '
    +'anotaste esta semana. Hasta entonces descansas '+listaBonita(DESDIAS)+'. '+base;
  }else{
   dNota.textContent="Descansas "+listaBonita(efectivos)+". "+base;
  }
 }

 /* Guarda los dias: al tiro si no hay nada anotado esta semana, y el lunes si
    ya anotaste, para no moverte lo que ya hiciste. */
 function guardaDias(l){
  if(nadaAnotadoEstaSemana()){
   LSset("g.descDias",l.join(","));
   LSset("g.descDiasProx","");LSset("g.descDesde","");
   ponDescDias(l);
  }else{
   LSset("g.descDiasProx",l.join(","));
   LSset("g.descDesde",proximoLunes());
  }
  pintaNDesc(); pintaDesc();
  avisa("plan");
 }

 if(dOps)dOps.addEventListener("click",function(e){
  var x=e.target.closest&&e.target.closest("button"); if(!x||!x.dataset.d)return;
  var k=x.dataset.d, pend=LSget("g.descDiasProx");
  var l=(pend?String(pend).split(","):DESDIAS).slice();
  var cuantos=l.length, i=l.indexOf(k);
  if(i>=0){
   /* Ya descansas ese dia. No se apaga: siempre tienen que quedar tantos
      marcados como descansos elegiste arriba, o el de arriba y el de abajo
      dirian cosas distintas. Para tener menos se baja la cantidad. */
   return;
  }else{
   l.push(k);
   /* si ya estaban llenos, sale el que llevaba mas tiempo puesto */
   if(l.length>cuantos){
    var fuera=null,j;
    for(j=0;j<cola.length&&fuera===null;j++)if(l.indexOf(cola[j])>=0&&cola[j]!==k)fuera=cola[j];
    if(fuera===null)fuera=l[0];
    l.splice(l.indexOf(fuera),1);
    cola=cola.filter(function(d){return d!==fuera});
   }
   cola.push(k);
  }
  l.sort(function(a,b){return DKEY.indexOf(a)-DKEY.indexOf(b)});
  try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e2){}
  guardaDias(l);
 });
 pintaNDesc(); pintaDesc();
 return { pinta:function(){ pintaNDesc(); pintaDesc(); } };
})();


/* ---------- la burbuja de amigos ---------- */
(function(){
 /* ---- la burbuja de amigos se puede apagar ----
    Hay gente que entrena sola y no quiere una invitaci\u00f3n permanente en
    pantalla. Sale encendida siempre la primera vez; apagarla es decisi\u00f3n suya. */
 var bo=document.getElementById("burB");
 if(bo){
  var bt=document.getElementById("burT");
  function pintaBur(){
   var on=LSget("g.burbuja")!=="0";
   /* El boton dice lo que VA A HACER, no como esta: "Ocultar burbuja" cuando
      se ve. El punto de al lado es el que dice como esta. */
   bo.setAttribute("aria-pressed",on?"true":"false");
   bo.classList.toggle("on",on);
   if(bt)bt.textContent=on?"Ocultar burbuja":"Mostrar burbuja";
   var f=document.getElementById("fabAmi"); if(f)f.hidden=!on;
  }
  bo.addEventListener("click",function(){
   LSset("g.burbuja",LSget("g.burbuja")==="0"?"1":"0"); pintaBur();
   try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e){}
  });
  pintaBur();
  /* la burbuja tambien se puede apagar desde ella misma, asi que hace falta
     poder repintar este ajuste desde fuera de este bloque */
  window.__pintaBurOpts=pintaBur;
 }
})();

/* ---------- cerrar sesion ----------
   El orden importa y no es casual:
   1. subir lo de hoy, para que nada quede viviendo solo en este telefono;
   2. soltar la sesion en la nube;
   3. recien ahi borrar de este telefono el cajon de esa cuenta;
   4. recargar como invitado.
   Si el paso 1 falla (sin internet, o la nube caida) el 3 no se hace solo: se
   avisa y la persona decide. Salir sin avisar y borrar seria perder lo de hoy.
   Sea cual sea el camino, el cajon activo deja de ser el de esa cuenta: esa
   es la parte que tapa la fuga de la foto y los datos del que acaba de salir. */
var _salirIgual=0;
function fuera(borrar){
 try{salDeLaCuenta(!!borrar)}catch(e){}
 /* Se reemplaza la entrada del historial en vez de agregar una. Antes, con
    el boton de atras del navegador se volvia a la pagina con la sesion
    puesta y reaparecia el perfil de quien acababa de salir. */
 try{sessionStorage.setItem("reentrar","1")}catch(e){}
 try{location.replace(location.pathname)}catch(e){location.reload()}
}
function cierraSesion(sb){
 if(!(window.NUBE&&NUBE.hay())){fuera(true);return}
 function suelta(borrar){
  NUBE.salir().then(function(){fuera(borrar)},function(){fuera(borrar)});
 }
 if(_salirIgual){_salirIgual=0;suelta(false);return}
 ESPEJO.sube(true).catch(function(){return false}).then(function(ok){
  if(ok){suelta(true);return}
  _salirIgual=1;
  sb.disabled=false; sb.textContent="Salir igual";
  try{pintaNube()}catch(e){}
  try{celebra("No pude guardar en la nube","Si sales igual, lo de hoy se queda en este tel\u00e9fono hasta que vuelvas a entrar con internet.","\u26a0\ufe0f")}catch(e){}
 });
}
/* ---------- que mis amigos vean (o no) mi racha ----------
   La base tenia la columna 'publico' y la funcion ver_mi_racha desde el
   principio, y las politicas la respetaban, pero no habia ni un boton: todo
   el mundo quedaba visible sin haberlo elegido. Un control de privacidad que
   existe en la base y no en la pantalla no existe.

   En su propio IIFE y no dentro de pintaCuenta porque pintaCuenta se llama
   cinco veces, y cada llamada volveria a enganchar el mismo boton. */
var RACHAPUB=(function(){
 var b=document.getElementById("racB"),
     t=document.getElementById("racT"),
     nota=document.getElementById("racN");
 if(!b)return {pinta:function(){}};
 function visible(){ return LSget("g.racpub")!=="0" }   /* por defecto, si */
 function pinta(){
  var hay=!!(window.NUBE&&NUBE.hay());
  b.hidden=!hay; if(nota)nota.hidden=!hay;             /* sin cuenta no aplica */
  var v=visible();
  b.setAttribute("aria-pressed",v?"true":"false");
  b.classList.toggle("on",v);
  t.textContent=v?"Ocultar mi racha":"Mostrar mi racha";
 }
 b.addEventListener("click",function(){
  if(b.disabled)return;
  var quiero=!visible();
  b.disabled=true;
  LSset("g.racpub",quiero?"1":"0");   /* se nota al toque, aunque la nube tarde */
  pinta();
  NUBE.rpc("ver_mi_racha",{permitir:quiero}).then(function(){
   b.disabled=false;
  },function(){
   /* si la nube no contesta se deshace: mentir sobre un ajuste de privacidad
      es peor que no tenerlo */
   LSset("g.racpub",quiero?"0":"1"); pinta(); b.disabled=false;
   try{celebra("No pude guardar ese ajuste","Qued\u00f3 como estaba. Revisa tu conexi\u00f3n y vuelve a intentarlo.","\u26a0\ufe0f")}catch(e){}
  });
 });
 return {pinta:pinta};
})();

function pintaCuenta(){
 var box=document.getElementById("cuentaBox");if(!box)return;
 var n=usuarioNom(),f=fotoParaSubir(), ini=iniDe(n);
 box.innerHTML='<div class="av">'+esc(ini)+'</div>'
  +'<div class="dt"><b>'+esc(n||"Entraste sin cuenta")+'</b><span>'+esc(n?(LSget("g.via")==="google"?"Entraste con Google":(LSget("g.cuenta")||"Entraste con tu correo")):"Tus datos solo est\u00e1n en este tel\u00e9fono")+'</span></div>'
  +(n?'<button type="button" id="salirB">Salir</button>':'<button type="button" id="entrarB">Entrar</button>');
 try{ponFoto(box.querySelector(".av"),fotoParaSubir(),ini)}catch(e){}
 try{RACHAPUB.pinta()}catch(e){}
 var sn=document.getElementById("salirN");
 if(sn){
  sn.hidden=!n;
  sn.textContent="Al salir, lo de tu cuenta se borra de este tel\u00e9fono. Queda en tu cuenta y vuelve cuando entres otra vez.";
 }
 var sb=document.getElementById("salirB");
 if(sb){
  _salirIgual=0;
  sb.addEventListener("click",function(){
   if(sb.disabled)return;
   sb.disabled=true; sb.textContent="Saliendo\u2026";
   cierraSesion(sb);
  });
 }
 var eb=document.getElementById("entrarB");
 if(eb)eb.addEventListener("click",function(){
  try{sessionStorage.setItem("reentrar","1")}catch(e){}
  location.reload();
 });

 /* ---- cambiar la contrasena ----
    Regla de la casa: si algo se puede poner, se tiene que poder cambiar.
    Una contrasena no es la excepcion. Y como no hay correo de recuperacion,
    esta es ademas la unica forma de arreglarla sin perder la cuenta, mientras
    la sesion siga viva. En las cuentas de Google no se muestra: ahi no hay
    contrasena que cambiar, la guarda Google. */
 /* Los descansos se enganchan una sola vez, fuera de aqui: pintaCuenta se
    llama cinco veces y cada llamada volvia a enganchar los mismos botones.
    Con el selector viejo no se notaba porque poner el mismo valor dos veces
    da igual; con botones que alternan, el segundo toque deshacia al primero. */
 try{DESCANSOS.pinta()}catch(e){}

 /* ---- tu foto de perfil ----
    Sube una del telefono: tuya, tu gato, lo que sea. Se recorta cuadrada y
    se baja a 160 px antes de guardarla, porque una foto de camara pesa
    varios megas y esto tiene que caber en el telefono y viajar a la nube en
    cada sincronizacion. A ese tamano se ve bien dentro de un circulo. */
 var fb=document.getElementById("fotoBox");
 if(fb){
  var hayF=!!fotoParaSubir();
  fb.innerHTML='<div class="cuentaAcc"><button type="button" id="fotoB">'
   +(hayF?"Cambiar foto":"Poner una foto")+'</button>'
   +(hayF?'<button type="button" id="fotoX">Quitar</button>':'')+'</div>'
   +'<input type="file" id="fotoIn" accept="image/*" hidden>'
   +'<p class="n" id="fotoNota">La que quieras. Sale arriba y dentro de tu QR.</p>';
  var fin2=document.getElementById("fotoIn");
  var fnota=document.getElementById("fotoNota");
  document.getElementById("fotoB").addEventListener("click",function(){if(fin2)fin2.click()});
  var fx=document.getElementById("fotoX");
  if(fx)fx.addEventListener("click",function(){
   LSset("g.foto","");           /* quita la tuya; si hay de Google, vuelve esa */
   pintaCuenta(); try{pintaUsuario()}catch(e){}
  });
  if(fin2)fin2.addEventListener("change",function(){
   var f=fin2.files&&fin2.files[0]; if(!f)return;
   if(!/^image\//.test(f.type||"")){if(fnota)fnota.textContent="Eso no es una imagen.";return}
   if(fnota)fnota.textContent="Preparando\u2026";
   var fr=new FileReader();
   fr.onload=function(){
    var im=new Image();
    im.onload=function(){
     try{
      var L=160,c=document.createElement("canvas");c.width=c.height=L;
      var g=c.getContext("2d"),lado=Math.min(im.width,im.height);
      g.drawImage(im,(im.width-lado)/2,(im.height-lado)/2,lado,lado,0,0,L,L);
      LSset("g.foto",c.toDataURL("image/jpeg",0.78));
      pintaCuenta(); try{pintaUsuario()}catch(e2){}
     }catch(e3){if(fnota)fnota.textContent="No se pudo guardar la foto."}
    };
    im.onerror=function(){if(fnota)fnota.textContent="No se pudo leer esa imagen."};
    im.src=fr.result;
   };
   fr.onerror=function(){if(fnota)fnota.textContent="No se pudo leer el archivo."};
   fr.readAsDataURL(f);
  });
 }

 /* ---- traer tus datos de antes ----
    Cada cuenta de Google tiene su propio caj\u00f3n de datos. La primera cuenta
    que entra se queda con el caj\u00f3n que ya exist\u00eda; si despu\u00e9s entras con otra,
    te toca uno vac\u00edo y parece que se perdi\u00f3 todo. No se perdi\u00f3: est\u00e1 al lado.
    Esto lo trae, sin tocar el nombre, el correo ni la foto de esta cuenta. */
 var tb=document.getElementById("traeBox");
 if(tb){
  var mios=0, otros=[];
  try{
   PERFILES.forEach(function(q){
    var tiene=false, pfx="p."+q+".";
    for(var i=0;i<localStorage.length;i++){
     var k=localStorage.key(i);
     /* g.onb no cuenta como dato: lo crea el registro, y si contara, el
        ofrecimiento no aparecer\u00eda nunca justo para quien acaba de registrarse
        con otra cuenta, que es exactamente el caso que esto resuelve. */
     if(k&&k.indexOf(pfx)===0&&/g\.(hist|pesoh|plog\.|w\.|agua\.|sue\.|done\.)/.test(k.slice(pfx.length))){tiene=true;break}
    }
    if(!tiene)return;
    if(q===perfilActual())mios=1; else otros.push(q);
   });
  }catch(e){}
  if(otros.length&&!mios){
   tb.innerHTML='<div class="cuentaAcc"><button type="button" id="traeB">Traer mis datos de antes</button></div>'
    +'<p class="n">Hay entrenamientos guardados de antes en este tel\u00e9fono, de otra cuenta. '
    +'Se copian a esta y la otra queda intacta.</p>';
   document.getElementById("traeB").addEventListener("click",function(){
    var bt=this; bt.disabled=true; bt.textContent="Trayendo\u2026";
    var desde=otros[0], pfx="p."+desde+".", mio="p."+perfilActual()+".";
    var salta={"g.cuenta":1,"g.via":1,"g.user":1,"g.foto":1,"g.ultima":1}, cop=0, lista=[];
    try{
     for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(pfx)===0)lista.push(k)}
     lista.forEach(function(k){
      var corta=k.slice(pfx.length);
      if(salta[corta])return;
      localStorage.setItem(mio+corta, localStorage.getItem(k)); cop++;
     });
    }catch(e){}
    bt.textContent=cop?("Listo, "+cop+" cosas"):"No hab\u00eda nada";
    setTimeout(function(){location.reload()},900);
   });
  }else{tb.innerHTML=""}
 }

 /* La burbuja se engancha una sola vez, fuera de aqui: pintaCuenta se llama
    varias veces y cada llamada enganchaba otro oyente, asi que los toques
    se anulaban entre si y el boton no hacia nada. */
 try{window.__pintaBurOpts&&window.__pintaBurOpts()}catch(e){}

 var cb=document.getElementById("claveBox");
 if(cb){
  if(!(window.NUBE&&NUBE.hay&&NUBE.hay())||LSget("g.via")==="google"){cb.innerHTML=""}
  else{
   cb.innerHTML='<div class="cuentaAcc"><button type="button" id="clvAbrir">Cambiar contrase\u00f1a</button></div>';
   document.getElementById("clvAbrir").addEventListener("click",function(){
    cb.innerHTML='<div class="inv" style="margin-top:8px">'
     +'<label>Nueva<input type="password" id="clv1" autocomplete="new-password"></label>'
     +'<label>Repite<input type="password" id="clv2" autocomplete="new-password"></label></div>'
     +'<p class="n" id="clvMsg" style="margin:6px 2px 0"></p>'
     +'<div class="cuentaAcc"><button type="button" id="clvNo">Cancelar</button>'
     +'<button type="button" id="clvOk">Guardar</button></div>';
    var m=document.getElementById("clvMsg"),i1=document.getElementById("clv1"),
        i2=document.getElementById("clv2"),ok=document.getElementById("clvOk");
    document.getElementById("clvNo").addEventListener("click",function(){pintaCuenta()});
    ok.addEventListener("click",function(){
     var a=i1.value||"",b=i2.value||"";
     if(a.length<6){m.textContent="M\u00ednimo 6 caracteres.";i1.focus();return}
     if(a!==b){m.textContent="Las dos no son iguales.";i2.focus();return}
     ok.disabled=true;m.textContent="Guardando\u2026";
     NUBE.cambiaClave(a).then(function(){
      m.textContent="Lista. Esa es tu contrase\u00f1a desde ahora.";
      setTimeout(function(){pintaCuenta()},1700);
     },function(e){
      ok.disabled=false;
      m.textContent=(e&&e.message)||"No se pudo. Revisa tu conexi\u00f3n.";
     });
    });
    i1.focus();
   });
  }
 }
 pintaNube();
}
/* ---------- tu cuenta en la nube: estado, guardar ahora, volver a cero ---------- */
function haceRato(t){
 if(!t)return "";
 var m=Math.floor((Date.now()-t)/60000);
 if(m<1)return "reci\u00e9n";
 if(m<60)return "hace "+m+" min";
 var h=Math.floor(m/60); if(h<24)return "hace "+h+" h";
 return "hace "+Math.floor(h/24)+" d\u00edas";
}
/* La pantalla de Amigos se mudo a pantallas/amigos.js */
var _vaciarArmado=0;
export function pintaNube(){
 var b=document.getElementById("nubeBox"); if(!b)return;
 if(!window.NUBE||!NUBE.hay()){
  b.innerHTML='<div class="nube gris"><i></i><div>Sin cuenta, todo vive solo en este tel\u00e9fono. '
   +'Si lo cambias o borras la app, tus pesos y tu racha se van con \u00e9l.</div></div>';
  return;
 }
 var e=ESPEJO.estado, txt;
 if(e.subiendo)txt="Guardando\u2026";
 else if(e.error)txt=e.error;
 else if(e.ultima)txt="Todo guardado en tu cuenta, "+haceRato(e.ultima)+".";
 else txt="Conectado. En unos segundos se guarda todo.";
 var quien=NUBE.correo()||LSget("g.cuenta")||"Tu cuenta";
 b.innerHTML='<div class="nube'+(e.error?" mal":"")+'"><i></i><div><b>'+esc(quien)+'</b><br>'+esc(txt)+'</div></div>'
  +'<div class="cuentaAcc">'
  +'<button type="button" id="nbSync">Guardar ahora</button>'
  +'<button type="button" class="peli" id="nbVaciar">'+(_vaciarArmado?"\u00bfSeguro? toca otra vez":"Vaciar mi cuenta")+'</button>'
  +'</div>';
 var sy=document.getElementById("nbSync");
 if(sy)sy.addEventListener("click",function(){
  sy.disabled=true;sy.textContent="Guardando\u2026";
  ESPEJO.sube(true).then(function(){pintaNube()});
 });
 var vb=document.getElementById("nbVaciar");
 if(vb)vb.addEventListener("click",function(){
  if(!_vaciarArmado){
   _vaciarArmado=1; pintaNube();
   setTimeout(function(){if(_vaciarArmado){_vaciarArmado=0;pintaNube()}},6000);
   return;
  }
  _vaciarArmado=0; vb.disabled=true; vb.textContent="Vaciando\u2026";
  ESPEJO.vaciarNube().then(function(){
   ESPEJO.estado.ultima=Date.now(); ESPEJO.estado.error="";
   pintaNube();
   try{celebra("Cuenta vac\u00eda","Tu cuenta qued\u00f3 en cero. Lo de este tel\u00e9fono sigue intacto.","\ud83e\uddf9")}catch(e2){}
  },function(er){
   ESPEJO.estado.error=(er&&er.message)||"No se pudo vaciar."; pintaNube();
  });
 });
}
function pintaUsuario(){
 var m=document.querySelector(".brand .mk"); if(!m)return;
 ponFoto(m,fotoParaSubir(),iniDe(usuarioNom()||"JH"));
}
(function(){
 var sx=document.getElementById("dtSex"),iE=document.getElementById("dtEdad"),
     iA=document.getElementById("dtAlt"),iP=document.getElementById("dtPeso"),nt=document.getElementById("dtNota");
 if(!sx)return;
 function nota(){
  var base = ONB.peso
   ? ("Con "+ONB.peso+" kg tu meta es "+metaProt()+" g de proteína al día: 1,9 g por kilo, dentro del rango de 1,6 a 2,2 que usan los estudios para ganar músculo.")
   : "Escribe tu peso y calculo cuánta proteína necesitas al día.";
  var ae=""; try{ae=avisoEdad()}catch(e9){}
  nt.textContent = base + (ae?(" "+ae):"");
 }
 window.pintaDatos=function(){
  var bs=sx.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.s===ONB.sexo?"true":"false");
  iE.value=ONB.edad||"";iA.value=ONB.alt||"";iP.value=ONB.peso||"";
  nota();
 };
 sx.addEventListener("click",function(ev){
  var b=ev.target.closest("button[data-s]");if(!b)return;
  ONB.sexo=b.dataset.s;guardaOnb();window.pintaDatos();
  try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e){}
  try{window.charPorGenero&&window.charPorGenero(b.dataset.s)}catch(e3){}
  /* Elegir mujer deja puesta la gu\u00eda de hierro y calcio, que es la que suele
     hacer falta. Solo si no hab\u00edas elegido una a mano: tu eleccion manda. */
  try{
   if(b.dataset.s==="m"&&!LSget("g.guia")){ponGuia("minerales")}
  }catch(e2){}
  /* Era pintaSesion, que tampoco existe: fallaba callado en cada cambio de
     genero y la sesion del dia no se repintaba. La que hace eso es esta. */
  avisa("plan");
 });
 function liga(el,k,mn,mx){
  el.addEventListener("input",function(){
   var v=parseFloat(el.value);
   if(v>=mn&&v<=mx){ONB[k]=v}else if(el.value===""){delete ONB[k]}else{return}
   guardaOnb();nota();try{renderProt()}catch(e){}
   try{if(esActiva("comida"))document.getElementById("tSub").textContent=metaProt()+" g de proteína al día"}catch(e){}
  });
 }
 liga(iE,"edad",12,99);liga(iA,"alt",120,230);liga(iP,"peso",30,250);

 /* al cambiar tus medidas, el sistema entero se recalcula y se ve que pasa */
 var gb=document.getElementById("dtGuardar");
 window.__marcaSucio=function(){
  if(gb)gb.hidden=false;
  var av=document.getElementById("dtAviso"); if(av)av.hidden=false;
  try{window.__pintaCogX&&window.__pintaCogX()}catch(e){}
 };
 [sx,iE,iA,iP].forEach(function(el){
  if(el)el.addEventListener(el.tagName==="INPUT"?"input":"click",function(){window.__marcaSucio()});
 });
 if(gb)gb.addEventListener("click",function(){
  gb.hidden=true;
  var av0=document.getElementById("dtAviso"); if(av0)av0.hidden=true;
  try{window.__pintaCogX&&window.__pintaCogX()}catch(e){}
  var pasos=[
   ["Recalculando tu prote\u00edna del d\u00eda", function(){return metaProt()+" g, por tus "+kg(ONB.peso||0)+" kg"}],
   ["Ajustando tus pesos de partida", function(){return "nivel "+["","f\u00e1cil","medio","hardcore"][NIVEL]}],
   ["Actualizando tu plan de comida", function(){return DIETA==="vegano"?"men\u00fa vegano":"men\u00fa completo"}],
   ["Revisando tus ejercicios", function(){return (LUGAR==="casa"?"en casa":"con equipo")}]
  ];
  var cg=document.getElementById("carga"),tx=document.getElementById("carTxt"),
      sb2=document.getElementById("carSub"),br=document.getElementById("carBar");
  cg.hidden=false;br.style.width="0%";
  var i=0;
  (function paso(){
   if(i>=pasos.length){
    tx.textContent="Listo";sb2.textContent="Todo qued\u00f3 al d\u00eda con tus datos";br.style.width="100%";
    try{navigator.vibrate&&navigator.vibrate(18)}catch(e){}
    setTimeout(function(){
     cg.hidden=true;
     avisa("datos");
     try{window.pintaDatos&&window.pintaDatos()}catch(e2){}
     try{window.__cierraAjustes&&window.__cierraAjustes()}catch(e4){}
    },700);
    return;
   }
   tx.textContent=pasos[i][0];
   try{sb2.textContent=pasos[i][1]()}catch(e3){sb2.textContent=""}
   br.style.width=Math.round((i+1)/pasos.length*100)+"%";
   i++;setTimeout(paso,620);
  })();
 });
 window.pintaDatos();
})();
/* Lo llama entrada.js, que es script clasico y no puede importar. Solo
   recarga los datos y avisa: quien tenga algo que repintar escucha "entro".
   Antes nombraba a mano cinco funciones de tres pantallas distintas. */
window.__onbListo=function(){
 recargaOnb();
 avisa("entro");
};
pintaUsuario();pintaCuenta();


/* ---------- tener la app a mano ----------
   El cartel que Chrome sacaba solo esta apagado (entrada.js), asi que la
   oferta vive aqui. Tres casos: el navegador deja instalar de una y basta un
   boton; es un iPhone y hay que explicar los pasos porque Safari no ofrece
   nada; o ya esta instalada y no se muestra nada. */
function pintaInstalar(){
 var lab=document.getElementById("insLab"), b=document.getElementById("insB"), n=document.getElementById("insN");
 if(!lab||!b||!n)return;
 var que=queOfrecer();
 lab.hidden=(que==="no");
 b.hidden=(que==="no"||que==="pasos");
 n.hidden=(que==="no");
 b.classList.toggle("ok", que==="instalada");
 b.disabled=(que==="instalada");
 if(que==="instalada"){
  /* Instalar algo da gusto, asi que se nota. Y se nota solo en el navegador
     que la instalo: ninguno puede ver las instalaciones de otro. */
  b.innerHTML='<span class="tic" aria-hidden="true">\u2713</span> Instalada en este tel\u00e9fono';
  n.textContent="Búscala con su icono, fuera del navegador. Si la borras del teléfono, aquí vuelve a aparecer el botón para instalarla.";
 }else if(que==="boton"){
  b.textContent="Instalar en este tel\u00e9fono";
  n.textContent="Queda como una app más, con su icono, y abre sin la barra del navegador. Sigue siendo la misma, no ocupa casi nada.";
 }else if(que==="pasos"){
  n.textContent="Toca Compartir abajo en Safari y elige Agregar a inicio. Queda con su icono y abre sin la barra del navegador.";
 }
}
(function(){
 var b=document.getElementById("insB");
 if(b)b.addEventListener("click",function(){
  b.disabled=true;
  pideInstalar().then(function(r){
   b.disabled=false;
   var n=document.getElementById("insN");
   if(r==="si"){ marca(true); pintaInstalar(); return }
   /* El evento del navegador sirve una sola vez. Si dijo que no, el boton ya
      no hace nada: en vez de dejarlo ahi mintiendo, se esconde y se dice por
      donde se puede. Si el navegador vuelve a ofrecerlo, alPoderInstalar lo
      trae de vuelta solo. */
   b.hidden=true;
   if(n)n.textContent=(r==="no")
    ? "Lo dejamos así. Si cambias de idea, está en el menú de tu navegador, en \u201cInstalar app\u201d."
    : "Tu navegador no deja instalarla desde aquí ahora. Prueba desde su propio menú.";
  });
 });
 pintaInstalar();
 /* el navegador puede decir "ya se puede" despues de que esto se dibujo */
 alPoderInstalar(pintaInstalar);
})();

/* Las notas largas de esta pantalla se guardan detras de un "ver mas". Se
   vigila el bloque entero en vez de llamar a recortar despues de cada
   repintado, que es lo que se olvida al agregar un ajuste nuevo. */
try{ vigila(document.getElementById("sheet")); }catch(e){}

/* Que version estas viendo. Cuando algo parece no arreglado, lo primero es
   saber si el telefono muestra lo nuevo o algo guardado de antes. */
try{
 var vn=document.getElementById("verN");
 if(vn)vn.textContent="Versi\u00f3n "+VERSION;
}catch(e){}
