/* amigos.js — la pantalla de Amigos: el codigo, el QR, el podio y la lista.

   Que hay aqui:
   - AMI, el estado de esta pantalla (tu codigo, la lista, lo que esta cargando)
   - el QR y el lector de codigos con la camara
   - pedir, aceptar y quitar un amigo
   - el podio y el ranking por racha
   - pintaAmigos(), que dibuja todo

   Lo que ve tu amigo es tu racha y nada mas. Tu comida, tu peso y tus series
   siguen siendo solo tuyos, y eso no es un detalle de esta pantalla sino una
   regla que tambien esta escrita en la base de datos: las politicas de acceso
   solo dejan leer los dias de alguien que te acepto, y solo si tiene el perfil
   publico.

   El dibujante de QR son 56 KB que se piden recien cuando abres tu codigo, no
   al abrir la app. */

import { S, LSget, LSset } from '../nucleo/almacen.js';
import { today, isoDe, diaMes, lunesDe } from '../nucleo/fechas.js';
import { racha, mejorRacha, hist } from '../nucleo/racha.js';
import { ONB, usuarioNom } from '../nucleo/persona.js';
import { fotoParaSubir } from '../nucleo/espejo.js';
import { iniciales, iniDe, ponFoto } from '../ui/foto.js';
import { iconoRacha } from '../ui/tema.js';
import { esc } from '../ui/escapa.js';
import { celebra } from '../ui/avisos.js';
import * as HOJAS from '../ui/hojas.js';

/* ============================================================
   AMIGOS — por codigo corto, que se pasa por WhatsApp.
   No se busca por correo a proposito: asi nadie puede averiguar
   si un correo tiene cuenta aqui. Tu amigo ve tu racha y nada mas;
   tu comida, tu peso y tus series siguen siendo solo tuyos.
   ============================================================ */
var AMI={lista:null,codigo:"",cargando:false,error:"",quitando:null,aviso:"",
          semana:null,todos:false};

var amStream=null;
/* El link lleva el codigo puesto: quien lo abre ya entra con el campo lleno.
   Es el camino mas corto entre "te paso mi codigo" y "ya somos amigos". */
function amLink(){return location.origin+location.pathname+"?amigo="+(AMI.codigo||"")}
/* Si llegaste por un link de invitacion, el codigo se guarda para rellenar
   el campo y la direccion se limpia, para que no quede pegado al recargar. */
var AMIURL=(function(){
 try{
  var m=(location.search||"").match(/[?&]amigo=([A-Za-z0-9]{4,8})/);
  if(!m)return "";
  history.replaceState(null,"",location.pathname);
  return m[1].toUpperCase();
 }catch(e){return ""}
})();
function amPara(){
 try{if(amStream){amStream.getTracks().forEach(function(t){t.stop()});amStream=null}}catch(e){}
 var c=document.getElementById("amCam"); if(c){c.hidden=true;c.innerHTML=""}
}

/* ---------- la semana de todos ----------
   Que se compara: los dias que te moviste esta semana. Y nada mas.

   No kilos ni repeticiones: entre dos cuerpos distintos eso nunca es
   justo, y hasta en competencias que escalan las cargas por sexo la
   diferencia se reduce pero no desaparece. Aparecer, en cambio, cuesta
   lo mismo para cualquiera: da igual tu peso, tu edad, tu genero o si
   partiste ayer.

   Tampoco se comparte tu comida, tu sueno ni tus pesos. Solo el "vine".
   Se reinicia cada lunes a proposito: estar abajo nunca es permanente,
   que es justo lo que hace que la gente abandone estas listas. Y se
   muestran tres, no diez: listas cortas presionan menos. */
function cargaSemana(){
 if(!(window.NUBE&&NUBE.hay()))return Promise.resolve(null);
 var lun=lunesDe(new Date()), ant=new Date(lun); ant.setDate(ant.getDate()-7);
 /* la base ya filtra: solo llegan tus dias y los de quienes aceptaste */
 return NUBE.leer("dias","select=usuario,fecha&fecha=gte."+isoDe(ant)+"&limit=400")
  .then(function(filas){
   var estaL=isoDe(lun), yo={}, ayer={};
   (filas||[]).forEach(function(f){
    if(!f||!f.fecha)return;
    var d=(f.fecha>=estaL)?yo:ayer;
    (d[f.usuario]=d[f.usuario]||{})[f.fecha]=1;
   });
   function cuenta(o){var r={};for(var k in o)r[k]=Object.keys(o[k]).length;return r}
   return {ahora:cuenta(yo), antes:cuenta(ayer)};
  }).catch(function(){return null});
}
/* Las ventanas y el premio viven dentro del contenedor que hace scroll, y en
   los temas con fondo vivo ese contenedor crea su propio contexto de apilado:
   ahi quedaban por debajo de la barra de abajo y sus botones no se podian
   tocar. Se mudan al body al arrancar y deja de pasar en todos los temas. */
(function(){
 try{
  var fuera=document.querySelectorAll(".sheet,.fiesta");
  for(var i=0;i<fuera.length;i++)
   if(fuera[i].parentNode!==document.body)document.body.appendChild(fuera[i]);
 }catch(e){}
})();

(function(){
 var fab=document.getElementById("fabAmi"),
     shA=document.getElementById("shAmi"),
     shQ=document.getElementById("shQR");
 /* Solo se usan para comprobar que la pagina trae las dos hojas. Abrirlas y
    cerrarlas pasa por HOJAS, que ademas se encarga de Escape y del boton
    atras del telefono. */
 if(!fab||!shA||!shQ)return;
 function estado(){
  var l=AMI.lista||[];
  var hay=l.filter(function(x){return x.estado==="aceptado"}).length;
  var piden=l.filter(function(x){return x.estado==="pendiente"&&x.dir==="suya"}).length;
  fab.hidden=(LSget("g.burbuja")==="0");
  fab.classList.toggle("llama",hay===0);
  var pt=document.getElementById("fabPt"); if(pt)pt.hidden=!piden;
 }
 window.pintaFab=estado;
 fab.addEventListener("click",function(){
  if(window.NUBE&&NUBE.hay&&NUBE.hay()&&!AMI.lista){try{cargaAmigos(true)}catch(e){}}
  pintaAmiSh(); HOJAS.abre("shAmi");
 });
 HOJAS.conecta("shAmi",{cerrarCon:["amiX"]});
 document.getElementById("amiAdd").addEventListener("click",function(){
  if(!(window.NUBE&&NUBE.hay&&NUBE.hay())){
   try{sessionStorage.setItem("reentrar","1")}catch(e){}
   location.reload(); return;
  }
  pintaQRSh(); HOJAS.abre("shQR");
 });
 /* alCerrar suelta la camara del lector de codigos, se cierre como se cierre:
    con la X, tocando el fondo, con Escape o con el boton atras. Antes eso
    estaba escrito dos veces y el boton atras no existia. */
 HOJAS.conecta("shQR",{cerrarCon:["qrX"],alCerrar:amPara});
 document.getElementById("qrLink").addEventListener("click",function(){
  var bt=this, antes=bt.textContent;
  var txt="Entrena conmigo. Mi c\u00f3digo es "+(AMI.codigo||"")+" \u00b7 "+amLink();
  if(navigator.share){navigator.share({text:txt}).catch(function(){})}
  else if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(txt).then(function(){
    bt.textContent="Copiado"; setTimeout(function(){bt.textContent=antes},1700);
   },function(){});
  }
 });
 document.getElementById("qrScan").addEventListener("click",function(){
  var bt=this;
  escanea(document.getElementById("qrCam"),bt,"Escanear",function(cod){
   HOJAS.cierra("shQR"); pideAmigo(cod);
  });
 });
 /* ---- el codigo a mano ---- */
 (function(){
  var mb=document.getElementById("qrManB"), caja=document.getElementById("qrMan"),
      inp=document.getElementById("qrManIn"), ok=document.getElementById("qrManOk"),
      nota=document.getElementById("qrManN");
  if(!mb||!caja||!inp||!ok)return;
  mb.addEventListener("click",function(){
   var abre=caja.hidden;
   caja.hidden=!abre; if(nota)nota.hidden=!abre;
   mb.textContent=abre?"mejor escaneo el QR":"o escribe su c\u00f3digo";
   if(abre){try{inp.focus()}catch(e){}}
  });
  function manda(){
   var c=(inp.value||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
   if(c.length<4){if(nota){nota.hidden=false;nota.textContent="Faltan letras: el c\u00f3digo tiene seis."}return}
   ok.disabled=true; ok.textContent="\u2026";
   pideAmigo(c,function(){
    ok.disabled=false; ok.textContent="Buscar"; inp.value="";
    HOJAS.cierra("shQR");
   });
  }
  ok.addEventListener("click",manda);
  inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();manda()}});
  inp.addEventListener("input",function(){
   inp.value=inp.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);
  });
 })();
 estado();

 /* ---- volver se nota ----
    Si volviste el mismo dia no pasa nada: saludar cada vez cansa y deja de
    significar. Despues de una pausa la app te recibe por tu nombre, y si la
    pausa fue larga lo celebra. El mensaje nunca reprocha la ausencia: quien
    vuelve despues de dejarlo necesita una puerta abierta, no una factura. */
 (function(){
  try{
   var ahora=Date.now(), ant=Number(LSget("g.ultima")||0);
   LSset("g.ultima",String(ahora));
   if(!LSget("g.onb")||!ant)return;
   var horas=(ahora-ant)/3600000;
   if(horas<10)return;
   var nom=String(usuarioNom()||"").trim().split(" ")[0];
   setTimeout(function(){
    if(horas>=72){
     celebra(nom?("Qu\u00e9 bueno verte, "+nom):"Qu\u00e9 bueno verte",
       "Te est\u00e1bamos esperando. Nada se borr\u00f3: todo qued\u00f3 donde lo dejaste.","\ud83d\udc4b");
    }else{
     celebra(nom?("Hola de nuevo, "+nom):"Hola de nuevo",
       "Todo qued\u00f3 donde lo dejaste.","\ud83d\udc4b");
    }
   },1100);
  }catch(e){}
 })();

 /* Se pregunta una vez al arrancar, para que el punto rojo de solicitudes sea
    verdad desde el principio y no solo despues de entrar a Progreso. */
 setTimeout(function(){
  try{if(window.NUBE&&NUBE.hay&&NUBE.hay()&&!AMI.lista)cargaAmigos(true)}catch(e){}
 },2600);
})();

/* ---------- la ventana emergente de amigos ----------
   La idea viene de donde el usuario ya la conoce: abres, ves la tabla, y
   los dos botones que importan estan abajo. Nada de bajar por la pantalla
   buscando donde estaba el codigo. */
/* La burbuja y la pesta\u00f1a muestran lo mismo porque ahora son lo mismo:
   un solo sitio donde vive todo lo de amigos. */
function pintaAmiSh(){ pintaAmigos(); }
/* El dibujante de QR son 56 KB que solo hacen falta aqui. Se pide la primera
   vez y queda cargado; si no llega, se avisa en vez de quedar en blanco. */
var qrPedido=null;
function cargaQR(){
 if(typeof window.qrcode==="function")return Promise.resolve(true);
 if(qrPedido)return qrPedido;
 qrPedido=new Promise(function(res){
  var s=document.createElement("script");
  s.src="vendor/qrcode.js";
  s.onload=function(){res(typeof window.qrcode==="function")};
  s.onerror=function(){qrPedido=null;res(false)};
  document.head.appendChild(s);
 });
 return qrPedido;
}
window.cargaQR=cargaQR;   /* la prueba de humo comprueba que llegue cuando se pide */
function pintaQRSh(){
 var b=document.getElementById("qrShBox"); if(!b)return;
 var cod=AMI.codigo||"";
 if(!cod){b.innerHTML='<p>Necesitas una cuenta para tener c\u00f3digo.</p>';return}
 if(typeof window.qrcode!=="function"){
  b.innerHTML='<p>Preparando tu c\u00f3digo\u2026</p>';
  cargaQR().then(function(ok){
   if(ok)pintaQRSh();
   else b.innerHTML='<p>No se pudo preparar el c\u00f3digo. Revisa tu conexi\u00f3n y vuelve a abrir.</p>';
  });
  return;
 }
 var svg="";
 /* Correccion de errores alta: al tapar el centro con la foto se pierde
    parte del dibujo, y con "H" el codigo sigue leyendose igual. */
 try{var q=window.qrcode(0,"H");q.addData(amLink());q.make();svg=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch(e){}
 var foto=fotoParaSubir(), nom=String(usuarioNom()||"").trim();
 var ini=iniciales(nom,"");
 var medio='<span class="qrFoto"'+(foto?(' style="background-image:url(\''+String(foto).replace(/['\\]/g,"")+'\')"'):'')
   +'>'+(foto?'':ini)+'</span>';
 /* El QR clasico es un cuadrado negro sobre blanco y punto. Las cuatro
    esquinas en angulo son las de una mira de escaner, que es justo lo que la
    persona del otro lado va a hacer, y de paso el codigo deja de parecer una
    factura. El QR en si no se toca: recolorear o tapar sus modulos es lo que
    hace que despues no se lea. */
 b.innerHTML=(svg?('<div class="qrWrap qrGym">'
    +'<i class="esq e1"></i><i class="esq e2"></i><i class="esq e3"></i><i class="esq e4"></i>'
    +svg+medio+'</div>'):'<p>No se pudo dibujar el QR.</p>')
  +'<b class="cod">'+esc(cod)+'</b>'
  +'<p>Quien escanee este c\u00f3digo entra a tu lista de amigos. Tambi\u00e9n puedes mandarle el enlace.</p>'
  +'<div id="qrCam" hidden style="margin-top:12px"></div>';
}
/* Pedir amistad, separado del formulario: lo llaman el campo de texto, el
   escaner de la pantalla de progreso y el de la ventana emergente. */
function pideAmigo(cod,alTerminar){
 var v=String(cod||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 if(v.length<4){AMI.error="Escribe el c\u00f3digo completo.";AMI.aviso="";pintaAmigos();return}
 AMI.error="";AMI.aviso="Buscando\u2026";pintaAmigos();
 NUBE.rpc("pedir_amigo",{cod:v}).then(function(r){
  if(!r||!r.ok){
   AMI.error=(r&&r.motivo==="eres tu")?"Ese es tu propio c\u00f3digo."
            :"No existe nadie con ese c\u00f3digo. Rev\u00edsalo.";
   AMI.aviso="";pintaAmigos();return;
  }
  AMI.error="";
  if(r.estado==="aceptado"){
   AMI.aviso="";
   try{celebra("Ya son amigos",r.nombre+" tambi\u00e9n te hab\u00eda pedido. Ahora ven sus rachas.","\ud83e\udd1d")}catch(e){}
  }else{
   AMI.aviso="Le lleg\u00f3 tu solicitud a "+r.nombre+". Falta que la acepte.";
  }
  cargaAmigos(true);
  if(alTerminar)alTerminar();
 }).catch(function(e){
  AMI.error=(e&&e.message)||"No se pudo. Revisa tu conexi\u00f3n.";AMI.aviso="";pintaAmigos();
 });
}
/* Un solo escaner para los dos lugares donde se puede escanear. */
function escanea(cont,btn,etiqueta,alHallar){
 if(!cont)return;
 /* Al apagarlo solo se cortaba la camara, pero el recuadro quedaba abierto
    y vacio. En el siguiente toque la funcion lo veia "ya abierto" y lo
    volvia a apagar: desde fuera, el boton dejaba de servir para siempre.
    Ahora apagar tambien cierra y limpia el recuadro. */
 if(!cont.hidden){
  amPara(); cont.hidden=true; cont.innerHTML="";
  if(btn)btn.textContent=etiqueta;
  return;
 }
 if(!("BarcodeDetector" in window)||!navigator.mediaDevices){
  cont.innerHTML='<p class="amNota" style="margin:9px 0 0">Este navegador no sabe leer QR. '
   +'P\u00eddele el c\u00f3digo y escr\u00edbelo abajo: son seis letras.</p>';
  cont.hidden=false;
  if(btn)btn.textContent=etiqueta;        /* el boton sigue sirviendo */
  try{var mm=document.getElementById("qrMan");if(mm&&mm.hidden)document.getElementById("qrManB").click()}catch(e){}
  return;
 }
 cont.innerHTML='<video playsinline muted></video>';
 cont.hidden=false; if(btn)btn.textContent="Cancelar";
 var vd=cont.querySelector("video");
 navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}).then(function(st){
  amStream=st; vd.srcObject=st; vd.play().catch(function(){});
  var det=new BarcodeDetector({formats:["qr_code"]});
  (function mira(){
   if(!amStream)return;
   det.detect(vd).then(function(cs){
    if(!amStream)return;
    if(cs&&cs.length){
     var t=String(cs[0].rawValue||"");
     var m=t.match(/[?&]amigo=([A-Za-z0-9]{4,8})/)||t.match(/^\s*([A-Za-z0-9]{4,8})\s*$/);
     if(m){amPara();if(btn)btn.textContent=etiqueta;alHallar(m[1].toUpperCase());return}
    }
    setTimeout(mira,320);
   },function(){setTimeout(mira,520)});
  })();
 },function(){
  cont.innerHTML='<p class="amNota" style="margin:9px 0 0">No se pudo abrir la c\u00e1mara. '
   +'Escribe el c\u00f3digo y funciona igual.</p>';
  if(btn)btn.textContent=etiqueta;
 });
}
function pintaSemana(){
 if(!AMI.semana||!AMI.lista)return "";
 var yo=NUBE.uid(); if(!yo)return "";
 var amigos=AMI.lista.filter(function(x){return x.estado==="aceptado"});
 if(!amigos.length){
  /* Sin amigos la tabla igual se muestra, con tus dias de verdad y dos
     lugares libres. Ver el lugar vacio es lo que da ganas de invitar: una
     seccion que no existe todavia no invita a nada. */
  var mios=(AMI.semana&&AMI.semana.ahora[yo])||0, pts0="",vac="",q;
  for(q=0;q<7;q++){pts0+='<i class="'+(q<mios?"on":"")+'"></i>';vac+='<i></i>'}
  return '<div class="eyebrow" style="margin-top:18px">La semana</div>'
   +'<div class="sem"><div class="semF yo"><span class="pos">1</span>'
   +'<span class="qn">T&uacute;</span><span class="pts">'+pts0+'</span>'
   +'<span class="nd">'+mios+'</span></div>'
   +'<div class="semF vacia"><span class="pos">2</span>'
   +'<span class="qn">Aqu&iacute; va tu amigo</span><span class="pts">'+vac+'</span>'
   +'<span class="nd">&mdash;</span></div>'
   +'<div class="semF vacia"><span class="pos">3</span>'
   +'<span class="qn">Y aqu&iacute; otro</span><span class="pts">'+vac+'</span>'
   +'<span class="nd">&mdash;</span></div></div>'
   +'<p class="semPie">P&aacute;sale tu c&oacute;digo a alguien y la tabla se llena. '
   +'Se borra cada lunes, as&iacute; que estar abajo nunca dura.</p>';
 }

 var gente=[{id:yo,n:"Tú",yo:true}].concat(amigos.map(function(a){
  return {id:a.id,n:a.nombre,yo:false};
 }));
 gente.forEach(function(g){g.d=AMI.semana.ahora[g.id]||0});
 gente.sort(function(a,b){return (b.d-a.d) || (a.yo?-1:b.yo?1:a.n.localeCompare(b.n))});

 var verTodos=AMI.todos||gente.length<=4;
 var muestra=verTodos?gente:gente.slice(0,3);
 /* si no cabes en los tres primeros, igual sales: nadie abre esto para no verse */
 if(!verTodos && muestra.every(function(g){return !g.yo})){
  muestra=muestra.slice(0,2).concat(gente.filter(function(g){return g.yo}));
 }

 var h='<div class="eyebrow" style="margin-top:18px">La semana</div>'
      +'<p class="amNota" style="margin-top:4px">D&iacute;as que cada uno se movi&oacute;, de lunes a hoy. '
      +'Se borra cada lunes.</p><div class="sem">';
 muestra.forEach(function(g){
  var pos=gente.indexOf(g)+1, pts="";
  for(var i=0;i<7;i++)pts+='<i class="'+(i<g.d?"on":"")+'"></i>';
  h+='<div class="semF'+(g.yo?" yo":"")+'"><span class="pos">'+pos+'</span>'
   +'<span class="qn">'+esc(g.n)+'</span><span class="pts">'+pts+'</span>'
   +'<span class="nd">'+g.d+'</span></div>';
 });
 h+='</div>';
 if(!verTodos)h+='<button type="button" class="semMas" id="semMas">Ver a los '+gente.length+'</button>';

 /* un logro propio, que no depende de ganarle a nadie */
 var mio=AMI.semana.ahora[yo]||0, antes=AMI.semana.antes[yo]||0, dif=mio-antes;
 var pie;
 if(mio===0)pie="Todav&iacute;a no marcas d&iacute;as esta semana. Con uno ya apareces.";
 else if(dif>0)pie="Vas <b>"+dif+(dif===1?" d&iacute;a":" d&iacute;as")+" mejor</b> que la semana pasada.";
 else if(dif===0&&antes>0)pie="Vas <b>igual</b> que la semana pasada. Eso tambi&eacute;n es constancia.";
 else if(dif<0)pie="La semana pasada llevabas "+antes+". Todav&iacute;a queda semana.";
 else pie="<b>"+mio+(mio===1?" d&iacute;a":" d&iacute;as")+"</b> esta semana. Vas bien.";
 h+='<p class="semPie">'+pie+'</p>';
 return h;
}

function amIni(n){return iniciales(n,"?")}
/* Antes la foto del amigo se pintaba de una, y cuando Google bloqueaba o
   caducaba su URL quedaba un circulo vacio: ni foto ni iniciales, porque el
   CSS ya habia escondido las letras. Ahora se marca con data-f y la pinta
   ponFoto despues, que solo cambia el circulo si la imagen cargo de verdad.
   Si no carga, se ven las iniciales, que es informacion; un hueco no lo es. */
function amAvatar(n,f){
 /* La foto es una URL o un data: y ya se limpiaba; las iniciales salen de un
    nombre que escribio otra persona, asi que van escapadas. */
 return '<div class="av" data-f="'+esc(f||"")+'">'+esc(amIni(n))+'</div>';
}
function pintaAvatares(raiz){
 if(!raiz)return;
 var ls=raiz.querySelectorAll(".av[data-f]"),i;
 for(i=0;i<ls.length;i++){
  var el=ls[i], f=el.getAttribute("data-f");
  el.removeAttribute("data-f");
  ponFoto(el,f,el.textContent);
 }
}
function cargaAmigos(forzar){
 var b=document.getElementById("amigosBox"); if(!b)return;
 if(!(window.NUBE&&NUBE.hay())){AMI.lista=null;pintaAmigos();return}
 if(AMI.cargando)return;
 if(AMI.lista&&!forzar){pintaAmigos();return}
 AMI.cargando=true;pintaAmigos();
 Promise.all([
  NUBE.rpc("mis_amigos").catch(function(){return []}),
  AMI.codigo?Promise.resolve(AMI.codigo):NUBE.rpc("mi_codigo").catch(function(){return ""}),
  cargaSemana()
 ]).then(function(r){
  /* Array.isArray y no "||[]": si la base devuelve algo que no es una lista
     (un error envuelto, un true, lo que sea), "||[]" lo deja pasar y la
     pantalla revienta despues con un filter que no existe. Lo cazo una
     prueba, pero el que paga seria quien abre la app. */
  AMI.lista=Array.isArray(r[0])?r[0]:[];
  AMI.codigo=r[1]||AMI.codigo; AMI.semana=r[2]||AMI.semana; AMI.error="";
 }).catch(function(e){
  AMI.error=(e&&e.message)||"No se pudo cargar.";
 }).then(function(){AMI.cargando=false;pintaAmigos()});
}
/* Todo lo de amigos vive en la burbuja. En Progreso queda un resumen corto
   que la abre: tener el codigo, el QR y el buscador repetidos en dos lugares
   solo hacia dudar de cual era el bueno. */
/* ---------- el podio, solo para Progreso ----------
   En la burbuja la comparacion es una tabla: nombres, puntos, posicion. Aca
   no se repite esa tabla, porque ver lo mismo dos veces no aporta. Aca se
   mira de un vistazo: tres lugares, barras que suben segun los dias que cada
   uno se movio esta semana, y una sola linea abajo que dice que falta para
   pasar al de adelante. Eso es lo que empuja; un numero no empuja nada.
   Se compara dias de la semana, nunca comida ni sueno: esos son privados y
   compararlos hace dano documentado. Y se borra cada lunes. */
function rnkBadge(pos){
 if(pos===1)return '<svg class="bdg b1" viewBox="0 0 24 24" aria-hidden="true">'
  +'<path d="M12 2c1.6 3.2.6 5-1 6.6C9.1 10.5 8 12 8 14a4 4 0 0 0 8 0c0-1.3-.5-2.4-1.2-3.4'
  +'.9.3 1.6.9 2.2 1.7C18.6 10 19 11.9 19 13.5a7 7 0 1 1-14 0C5 9.6 8.4 6.6 10 4c.8-1.3 1.4-1.6 2-2z"/></svg>';
 if(pos===2)return '<svg class="bdg b2" viewBox="0 0 24 24" aria-hidden="true">'
  +'<rect x="4" y="13" width="5" height="8" rx="1.4"/><rect x="11" y="9" width="5" height="12" rx="1.4"/></svg>';
 return '<svg class="bdg b3" viewBox="0 0 24 24" aria-hidden="true">'
  +'<rect x="7" y="12" width="5" height="9" rx="1.4"/></svg>';
}
function pintaResumenAmigos(){
 var r=document.getElementById("amigosBox"); if(!r)return;
 if(!(window.NUBE&&NUBE.hay())){
  r.innerHTML='<p class="amNota" style="margin-top:0">Para comparar tu semana con alguien necesitas una cuenta: '
   +'es la \u00fanica forma de que su avance llegue a tu tel\u00e9fono.</p>'
   +'<div class="amAdd"><button type="button" id="amEntrar" style="flex:1">Crear cuenta o entrar</button></div>';
  var ee=document.getElementById("amEntrar");
  if(ee)ee.addEventListener("click",function(){
   try{sessionStorage.setItem("reentrar","1")}catch(e){}
   location.reload();
  });
  return;
 }
 if(AMI.lista===null){
  r.innerHTML='<p class="amNota" style="margin-top:0">'+(AMI.cargando?"Buscando\u2026":"\u2014")+'</p>';
  if(!AMI.cargando)cargaAmigos();
  return;
 }
 var yo=NUBE.uid()||"yo", sem=(AMI.semana&&AMI.semana.ahora)||{};
 var amigos=(AMI.lista||[]).filter(function(x){return x.estado==="aceptado"});
 var piden=(AMI.lista||[]).filter(function(x){return x.estado==="pendiente"&&x.dir==="suya"}).length;

 /* mis dias salen de aca, que es lo fresco; los de ellos, de lo que subieron */
 /* Mis dias salen del telefono, no del servidor: lo mio ya lo se, y si
    todavia no termino de subir, el servidor me mostraria menos de lo que hice.
    Los de ellos solo pueden venir del servidor. */
 var misDias=(function(){
  try{
   var lunX=lunesDe(new Date()), n=0;
   hist().forEach(function(f){if(f>=isoDe(lunX))n++});
   return n;
  }catch(e){return Number(sem[yo])||0}
 })();
 var gente=[{id:yo,n:"T\u00fa",yo:true,f:fotoParaSubir(),d:misDias}];
 amigos.forEach(function(a){
  gente.push({id:a.id,n:a.nombre||"Amigo",yo:false,f:a.foto||"",d:Number(sem[a.id])||0});
 });
 gente.sort(function(a,b){return (b.d-a.d)||(a.yo?-1:(b.yo?1:String(a.n).localeCompare(b.n)))});

 var tope=Math.max(1,gente[0].d), h="";
 h+='<div class="eyebrow" style="margin-top:0">El podio de la semana</div>';

 /* tres lugares siempre, aunque esten vacios: el hueco es la invitacion */
 var podio=[gente[1]||null, gente[0]||null, gente[2]||null];  /* 2, 1, 3 */
 var orden=[2,1,3];
 h+='<div class="podio">';
 podio.forEach(function(g,k){
  var pos=orden[k], alt=g?Math.round(26+(g.d/tope)*54):26;
  h+='<div class="p'+(g&&g.yo?" yo":"")+(g?"":" vac")+'">'
   +'<div class="cab">'+rnkBadge(pos)
   +'<div class="av'+(g&&g.f?" ph":"")+'" data-f="'+(g&&g.f?String(g.f).replace(/"/g,""):"")+'">'
   +(g?esc(iniDe(g.n)):"\u00b7")+'</div></div>'
   +'<div class="col" style="height:'+alt+'px"><span>'+(g?g.d:"\u2014")+'</span></div>'
   +'<div class="nm">'+(g?esc(g.n):"libre")+'</div></div>';
 });
 h+='</div>';

 /* del cuarto en adelante, barras finas: ocupan poco y se entienden igual */
 if(gente.length>3){
  h+='<div class="rnk">';
  for(var i=3;i<gente.length;i++){
   var g2=gente[i];
   h+='<div class="rnkF'+(g2.yo?" yo":"")+'"><span class="pos">'+(i+1)+'</span>'
    +'<span class="qn">'+g2.n+'</span>'
    +'<span class="bar"><i style="width:'+Math.round((g2.d/tope)*100)+'%"></i></span>'
    +'<span class="nd">'+g2.d+'</span></div>';
  }
  h+='</div>';
 }

 /* una sola linea, y que sirva para algo */
 var mi=0,delante=null;
 for(var k2=0;k2<gente.length;k2++){if(gente[k2].yo){mi=k2;break}}
 if(mi>0)delante=gente[mi-1];
 var pie;
 if(gente.length<2)
  pie="P\u00e1sale tu c\u00f3digo a alguien y el podio se llena. Se borra cada lunes, as\u00ed que estar abajo nunca dura.";
 else if(!delante)
  pie="Vas primero. Falta que termine la semana para que cuente.";
 else {
  var dif=delante.d-gente[mi].d;
  pie = dif<=0
   ? ("Est\u00e1s empatado con "+esc(delante.n)+". El pr\u00f3ximo d\u00eda desempata.")
   : ("Te "+(dif===1?"falta 1 d\u00eda":"faltan "+dif+" d\u00edas")+" para alcanzar a "+esc(delante.n)+".");
 }
 h+='<p class="semPie">'+pie+'</p>';
 /* Un numero ajeno nunca esta tan fresco como el propio: llega cuando ESA
    persona abre su app. Decirlo evita que un cero desactualizado se lea como
    "no ha entrenado", que no es lo mismo y ademas es injusto con el otro. */
 if(amigos.length)
  h+='<p class="semPie flojo">Los d\u00edas de cada uno se actualizan cuando esa persona abre su app. Si reci\u00e9n entren\u00f3, puede tardar un rato en aparecer.</p>';
 h+='<div class="amAdd"><button type="button" id="abreBur" style="flex:1">'
  +(piden?("Ver qui\u00e9n te busca ("+piden+")"):"Abrir amigos")+'</button></div>';
 r.innerHTML=h;

 /* las fotos solo si cargan de verdad */
 r.querySelectorAll(".av[data-f]").forEach(function(el){
  var f=el.getAttribute("data-f");
  if(f)ponFoto(el,f,el.textContent);
 });
 var ab=document.getElementById("abreBur");
 if(ab)ab.addEventListener("click",function(){
  var f=document.getElementById("fabAmi"); if(f)f.click();
 });
 if(AMI.lista===null&&!AMI.cargando)cargaAmigos();
}
/* Tiene que salir pase lo que pase, tambien cuando todavia no hay cuenta:
   esa es justo la persona que entrena sola y no quiere la invitacion. */
function pintaAmigos(){
 try{pintaResumenAmigos()}catch(e){}
 var b=document.getElementById("amiShBox"); if(!b)return;

 if(!(window.NUBE&&NUBE.hay())){
  b.innerHTML='<p class="amNota" style="margin-top:0">Para seguir a un amigo necesitas una cuenta: '
   +'es la \u00fanica forma de que su racha llegue a tu tel\u00e9fono.</p>'
   +'<div class="amAdd"><button type="button" id="amEntrar" style="flex:1">Crear cuenta o entrar</button></div>';
  var ee=document.getElementById("amEntrar");
  if(ee)ee.addEventListener("click",function(){
   try{sessionStorage.setItem("reentrar","1")}catch(e){}
   location.reload();
  });
  return;
 }
 if(AMI.lista===null){
  b.innerHTML='<p class="amNota" style="margin-top:0">'+(AMI.cargando?"Buscando\u2026":"\u2014")+'</p>';
  if(!AMI.cargando)cargaAmigos();
  return;
 }
 var l=AMI.lista,i,h="";
 /* Arriba, tu racha: es lo primero que uno viene a ver al abrir esto. */
 var rr=racha();
 h+='<div class="amiMi"><span class="fu">'+iconoRacha(rr>0)+'</span>'
  +'<div><b>'+rr+'</b><span>'+(rr===1?"d\u00eda seguido":"d\u00edas seguidos")+'</span></div></div>';
 /* Si llegaste por un link de invitacion, no se agrega solo: se ofrece. */
 if(AMIURL){
  h+='<div class="amInvita"><b>Te invitaron</b><span>C\u00f3digo '+AMIURL+'</span>'
   +'<button type="button" id="amAcepta">Agregar</button></div>';
 }
 if(AMI.error)h+='<p class="amErr">'+AMI.error+'</p>';
 if(AMI.aviso)h+='<p class="amNota" style="color:var(--acc);font-weight:650">'+AMI.aviso+'</p>';

 var piden=l.filter(function(x){return x.estado==="pendiente"&&x.dir==="suya"});
 var mande=l.filter(function(x){return x.estado==="pendiente"&&x.dir==="mia"});
 var son  =l.filter(function(x){return x.estado==="aceptado"});

 if(piden.length){
  h+='<div class="eyebrow" style="margin-top:18px">Te quieren seguir</div>';
  for(i=0;i<piden.length;i++){
   var q=piden[i];
   h+='<div class="amFila">'+amAvatar(q.nombre,q.foto)
    +'<div class="dt"><b>'+esc(q.nombre)+'</b><span>quiere ver tu racha</span></div>'
    +'<button type="button" class="si" data-si="'+q.id+'">\u2713</button>'
    +'<button type="button" class="no" data-no="'+q.id+'">\u2715</button></div>';
  }
 }
 h+=pintaSemana();

 if(son.length){
  h+='<div class="eyebrow" style="margin-top:18px">Tus amigos</div>';
  /* Cinco a la vista y el resto con scroll: una lista larga de rachas ajenas
     presiona sin aportar, y cinco ya dan la sensacion de estar acompanado. */
  h+='<div class="amLista'+(son.length>5?" scroll":"")+'">';
  for(i=0;i<son.length;i++){
   var a=son[i], q2=(AMI.quitando===a.id);
   var sub = a.racha>0
     ? (a.racha===1?"1 d\u00eda seguido":a.racha+" d\u00edas seguidos")+" \u00b7 "+a.dias30+" de los \u00faltimos 30"
     : (a.dias30>0? a.dias30+" de los \u00faltimos 30 d\u00edas" : "a\u00fan no empieza su racha");
   /* Antes habia que MANTENER APRETADA la fila 480 ms para que apareciera
      "Quitar". Nadie descubre eso solo, asi que en la practica no se podia
      quitar a nadie. Ahora hay un menos a la vista, y pregunta antes: dos
      toques, igual que "vaciar cuenta" y "salir". */
   h+='<div class="amFila'+(q2?" quita":"")+'" data-am="'+a.id+'">'+amAvatar(a.nombre,a.foto)
    +'<div class="dt"><b>'+esc(a.nombre)+'</b><span>'
      +(q2?"dejar\u00e1s de ver su racha y \u00e9l la tuya":sub)+'</span></div>'
    +(q2?'<button type="button" class="no" data-quitar="'+a.id+'">S\u00ed, quitar</button>'
         +'<button type="button" class="noNo" data-cancelar="1">No</button>'
        :'<div class="rch">'+(a.racha>0?iconoRacha(true)+" "+a.racha:"")+'</div>'
         +'<button type="button" class="quitaX" data-arma="'+a.id+'" '
         +'aria-label="Quitar a '+esc(a.nombre)+'">\u2212</button>')
    +'</div>';
  }
  h+='</div>';
  if(son.length>5)h+='<p class="amNota" style="margin-top:6px">'+son.length+' amigos \u00b7 desliza para ver el resto</p>';
 }
 if(mande.length){
  h+='<div class="eyebrow" style="margin-top:18px">Esperando respuesta</div>';
  for(i=0;i<mande.length;i++){
   var m=mande[i];
   h+='<div class="amFila">'+amAvatar(m.nombre,m.foto)
    +'<div class="dt"><b>'+esc(m.nombre)+'</b><span>le lleg\u00f3 tu solicitud</span></div>'
    +'<button type="button" class="no" data-no="'+m.id+'">\u2715</button></div>';
  }
 }
 /* Antes aqui iba un "todavia no sigues a nadie". Con la tabla de la semana
    siempre a la vista, su pie ya dice lo mismo y mejor: dos avisos seguidos
    diciendo que estas solo era insistir. */
 /* El "no uso esto, ocultar la burbuja" que iba aqui se fue: el mismo ajuste
    esta en Ajustes, rotulado y junto a los demas. Repetirlo al pie de la
    burbuja no sumaba y gastaba la unica linea que se lee al final. */
 b.innerHTML=h;
 try{pintaAvatares(b)}catch(e){}   /* las fotos, solo si cargan */
 try{if(window.pintaFab)window.pintaFab()}catch(e){}

 var vm=document.getElementById("semMas");
 if(vm)vm.addEventListener("click",function(){AMI.todos=true;pintaAmigos()});

 /* el boton de la invitacion que llego por link */
 var ia=document.getElementById("amAcepta");
 if(ia)ia.addEventListener("click",function(){
  var cod=AMIURL; AMIURL=""; ia.disabled=true; ia.textContent="\u2026";
  pideAmigo(cod);
 });

 /* aceptar, rechazar y quitar */
 b.querySelectorAll("[data-si]").forEach(function(x){
  x.addEventListener("click",function(){
   x.disabled=true;
   NUBE.rpc("responder_amigo",{quien:x.dataset.si,acepta:true}).then(function(){
    AMI.aviso="";try{celebra("Nuevo amigo","Ahora ve tu racha, y t\u00fa la suya.","\ud83e\udd1d")}catch(e){}
    cargaAmigos(true);
   },function(){AMI.error="No se pudo aceptar.";pintaAmigos()});
  });
 });
 b.querySelectorAll("[data-no]").forEach(function(x){
  x.addEventListener("click",function(){
   x.disabled=true;
   NUBE.rpc("responder_amigo",{quien:x.dataset.no,acepta:false})
    .catch(function(){return NUBE.rpc("quitar_amigo",{quien:x.dataset.no})})
    .then(function(){AMI.aviso="";cargaAmigos(true)},
          function(){AMI.error="No se pudo.";pintaAmigos()});
  });
 });
 /* el menos solo pregunta; quitar de verdad es el boton de al lado */
 b.querySelectorAll("[data-arma]").forEach(function(x){
  x.addEventListener("click",function(e){
   e.stopPropagation();
   AMI.quitando=x.dataset.arma; pintaAmigos();
   /* se desarma solo a los 6 s: una pregunta abierta para siempre termina
      apretandose sin querer */
   setTimeout(function(){
    if(AMI.quitando===x.dataset.arma){AMI.quitando=null;pintaAmigos()}
   },6000);
  });
 });
 b.querySelectorAll("[data-cancelar]").forEach(function(x){
  x.addEventListener("click",function(e){
   e.stopPropagation(); AMI.quitando=null; pintaAmigos();
  });
 });
 b.querySelectorAll("[data-quitar]").forEach(function(x){
  x.addEventListener("click",function(){
   x.disabled=true;
   NUBE.rpc("quitar_amigo",{quien:x.dataset.quitar}).then(function(){
    AMI.quitando=null;AMI.aviso="";cargaAmigos(true);
   },function(){AMI.error="No se pudo quitar.";pintaAmigos()});
  });
 });
 /* mantener apretado sobre un amigo para quitarlo: sin botones a la vista */
 b.querySelectorAll("[data-am]").forEach(function(x){
  var t=0;
  function arma(){clearTimeout(t);t=setTimeout(function(){
   AMI.quitando=x.dataset.am;
   try{navigator.vibrate&&navigator.vibrate(14)}catch(e){}
   pintaAmigos();
   setTimeout(function(){if(AMI.quitando===x.dataset.am){AMI.quitando=null;pintaAmigos()}},5000);
  },480)}
  function suelta(){clearTimeout(t)}
  x.addEventListener("pointerdown",arma);
  x.addEventListener("pointerup",suelta);
  x.addEventListener("pointercancel",suelta);
  x.addEventListener("pointerleave",suelta);
 });
}

export { AMI, cargaAmigos, pintaAmigos, pintaAmiSh, pintaQRSh, cargaQR, amPara };
