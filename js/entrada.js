/* ---------- entrada: Google + primeros pasos (independiente del motor 3D) ---------- */

/* El ancho de la barra de desplazamiento, en una variable.
   La cabecera tiene que llegar de borde a borde de la pantalla aunque el
   contenido vaya en una columna angosta. Para eso hace falta 100vw, pero vw
   cuenta la barra de desplazamiento del escritorio y la banda se pasaba unos
   pixeles, apareciendo una barra horizontal. Midiendola se puede restar.
   En telefono y tablet da 0 y no cambia nada. */
(function(){
 function mide(){
  try{
   var b=Math.max(0,(window.innerWidth||0)-(document.documentElement.clientWidth||0));
   document.documentElement.style.setProperty("--barra",b+"px");
  }catch(e){}
 }
 mide();
 try{window.addEventListener("resize",mide)}catch(e){}
})();


/* Se atrapa aqui y no en un modulo porque este archivo corre mientras se lee
   la pagina y los modulos corren despues, cuando el evento ya paso.
   preventDefault() quita el cartelito que Chrome saca solo encima de la app
   apenas entras; la oferta de instalar queda en Ajustes, que es donde la vas
   a buscar cuando ya decidiste. js/pwa/instalar.js recoge esto. */
(function(){
 try{
  window.__instalar=null;
  window.addEventListener("beforeinstallprompt",function(e){
   try{e.preventDefault()}catch(x){}
   window.__instalar=e;
   /* Este evento NO llega si la app ya esta instalada. Que llegue significa
      que no lo esta, o sea que la desinstalaron: se borra la marca y el
      boton vuelve a ofrecerla. */
   try{localStorage.removeItem("g.instalada")}catch(x){}
   /* por si Ajustes ya se dibujo sin la fila */
   try{window.dispatchEvent(new Event("instalable"))}catch(x){}
  });
  window.addEventListener("appinstalled",function(){
   window.__instalar=null;
   /* Llega se instale por donde se instale, tambien desde el menu del
      navegador, no solo desde nuestro boton. */
   try{localStorage.setItem("g.instalada","1")}catch(x){}
   try{window.dispatchEvent(new Event("instalable"))}catch(x){}
  });
 }catch(e){}
})();

(function(){
 var CID="613560987421-e1j1dp3hb5ighmng0jo42rdcahpdrkf8.apps.googleusercontent.com";
 function LS(k){try{return localStorage.getItem(k)}catch(e){return null}}
 function LSs(k,v){try{localStorage.setItem(k,v)}catch(e){}}
 var lista=(function(){try{return JSON.parse(LS("gp.lista")||"null")||["Joel"]}catch(e){return ["Joel"]}})();
 var perfil=LS("gp.actual")||lista[0];
 /* El tema, el nombre de la app y la burbuja son del APARATO, no de la
    cuenta, y por eso van sin prefijo de perfil. Esta lista tiene que decir lo
    mismo que GLOBALES en js/nucleo/almacen.js: este archivo es un script
    clasico y no puede importarla, asi que esta repetida a mano.
    Mientras no coincidian, el portal leia el tema de una llave que nadie
    escribia, no lo encontraba y pintaba de blanco; despues la app lo
    corregia, y se veia un destello. */
 var GLOB={"g.theme":1,"g.name":1,"g.burbuja":1};
 function pk(k){return GLOB[k]?("gp."+k):("p."+perfil+"."+k)}
 function get(k){var v=LS(pk(k));if(v===null&&perfil===lista[0])v=LS(k);return v}
 function set(k,v){LSs(pk(k),v)}

 /* tema temprano: sin esto el día arranca con un destello negro */
 var TH={
  noche:{bg:"#15171D",bg2:"#1B1E26",card:"#1E222B",card2:"#262B36",line:"#333948",txt:"#EEF0F5",mut:"#98A0B0",acc:"#F2A33C"},
  dia:{bg:"#F1F2F5",bg2:"#FFFFFF",card:"#FFFFFF",card2:"#F6F7FA",line:"#E0E3E9",txt:"#171A20",mut:"#6B7280",acc:"#D97A24"},
  titanio:{bg:"#26262A",bg2:"#2E2F34",card:"#303036",card2:"#393940",line:"#4A4A53",txt:"#F1EFEA",mut:"#A8A59E",acc:"#CFA84A"}};
 var thid=get("g.theme")||"dia",th=TH[thid]||TH.dia,rs=document.documentElement.style,k;
 for(k in th)rs.setProperty("--"+k,th[k]);

 var gate=document.getElementById("gate");
 var reentra=false;
 try{reentra=sessionStorage.getItem("reentrar")==="1";if(reentra)sessionStorage.removeItem("reentrar")}catch(e){}
 if(!gate)return;

 /* ---- vuelta de Google ----
    Supabase devuelve la sesion en el hash de la URL. Se recoge aqui,
    antes de decidir si el portal se abre, porque si ya hiciste los
    primeros pasos esta funcion se corta mas abajo. */
 var deGoogle=null, errGoogle="";
 try{
  if(window.NUBE&&NUBE.recogeHash){
   var rg=NUBE.recogeHash();
   if(rg&&rg.error){errGoogle=rg.error}
   else if(rg&&rg.access_token){
    var pl=jwt(rg.access_token)||{}, md=pl.user_metadata||{};
    deGoogle={nom:md.full_name||md.name||"",
              foto:md.avatar_url||md.picture||"",
              correo:pl.email||md.email||""};
    /* solo si ya hizo los primeros pasos: si es cuenta nueva, los hace igual */
    if(get("g.onb"))reentra=true;
   }
  }
 }catch(e){}
 if(errGoogle){reentra=true}

 if(get("g.onb")&&!reentra)return;

 /* luz que se mueve despacio: la idea es una sala oscura bien iluminada */
 (function(){
  var cv=document.getElementById("gfx");if(!cv)return;
  var cx=cv.getContext("2d");if(!cx)return;
  var ESC=0.42,raf=0,t0=performance.now();
  var luces=[
   {x:.22,y:.24,r:.78,c:"242,163,60", a:.42,sx:.000021,sy:.000013},
   {x:.80,y:.20,r:.64,c:"224,123,74", a:.34,sx:-.000017,sy:.000022},
   {x:.60,y:.84,r:.92,c:"126,92,196", a:.22,sx:.000013,sy:-.000016},
   {x:.12,y:.76,r:.60,c:"255,215,154",a:.17,sx:.000025,sy:-.000011}];
  var polvo=[],i;
  for(i=0;i<24;i++)polvo.push({x:Math.random(),y:Math.random(),r:Math.random()*1.1+.35,
    v:Math.random()*.000035+.00001,o:Math.random()*.32+.12});
  function mide(){
   var w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;
   cv.width=Math.max(1,Math.round(w*ESC));cv.height=Math.max(1,Math.round(h*ESC));
  }
  function dib(now){
   var t=now-t0,w=cv.width,h=cv.height,R=Math.max(w,h);
   cx.globalCompositeOperation="source-over";
   cx.fillStyle="#08080B";cx.fillRect(0,0,w,h);
   cx.globalCompositeOperation="lighter";
   for(var k=0;k<luces.length;k++){
    var b=luces[k];
    var x=(b.x+Math.sin(t*b.sx)*.14)*w,y=(b.y+Math.cos(t*b.sy)*.12)*h,r=b.r*R*.62;
    var g=cx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"rgba("+b.c+","+b.a+")");
    g.addColorStop(.55,"rgba("+b.c+","+(b.a*.3).toFixed(3)+")");
    g.addColorStop(1,"rgba("+b.c+",0)");
    cx.fillStyle=g;cx.fillRect(0,0,w,h);
   }
   cx.globalCompositeOperation="source-over";
   for(var j=0;j<polvo.length;j++){
    var p=polvo[j],yy=(p.y-t*p.v)%1;if(yy<0)yy+=1;
    cx.fillStyle="rgba(255,236,208,"+p.o+")";
    cx.beginPath();cx.arc(p.x*w,yy*h,p.r,0,6.2832);cx.fill();
   }
   raf=requestAnimationFrame(dib);
  }
  mide();addEventListener("resize",mide);
  raf=requestAnimationFrame(dib);
  window.__paraFondo=function(){if(raf)cancelAnimationFrame(raf);raf=0};
 })();
 document.documentElement.classList.add("gating");
 gate.hidden=false;
 /* si venimos de Google ya hay sesion: se entra solo */
 if(deGoogle){
  /* el token trae lo justo; el servidor tiene el perfil completo */
  try{if(window.NUBE&&NUBE.traeUsuario)NUBE.traeUsuario().catch(function(){})}catch(e){}
  setTimeout(function(){
   entro(deGoogle.nom||(deGoogle.correo||"").split("@")[0],
         deGoogle.foto, deGoogle.correo, "google");
  },60);
 }else if(errGoogle){
  setTimeout(function(){
   ve("gs1b");
   var e2=document.getElementById("gMailErr");
   if(e2)e2.textContent=/provider|not enabled|disabled/i.test(errGoogle)
     ? "Entrar con Google todav\u00eda no est\u00e1 habilitado. Usa tu correo y contrase\u00f1a."
     : errGoogle;
  },60);
 }

 var nombreApp=get("g.name")||"Joel Huillca";
 document.getElementById("gName").textContent=nombreApp;
 /* Las mismas iniciales que ui/foto.js, pero escritas aqui a proposito:
    este archivo es un script clasico y no un modulo, porque el portal
    tiene que pintarse de inmediato y los modulos se cargan diferidos.
    Un script clasico no puede importar, asi que son tres lineas repetidas
    a cambio de que la primera pantalla no espere. */
 var ini=nombreApp.trim().split(/\s+/).map(function(w){return w.charAt(0)}).join("").slice(0,2).toUpperCase();
 document.getElementById("gLogo").textContent=ini||"JH";

 function jwt(t){
  try{
   var b=String(t).split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
   while(b.length%4)b+="=";
   var s=atob(b),p="",i;
   for(i=0;i<s.length;i++)p+="%"+("00"+s.charCodeAt(i).toString(16)).slice(-2);
   return JSON.parse(decodeURIComponent(p));
  }catch(e){return null}
 }

 /* ---- navegación entre pasos ---- */
 /* gs0 ("buscando tus datos") faltaba en esta lista, asi que D["gs0"] era
    undefined y ve("gs0") reventaba. El error quedaba tragado por un catch y
    la ejecucion caia al cuestionario: por eso, aunque la espera estaba
    escrita, en la practica nunca llego a verse y las preguntas seguian
    apareciendo al entrar con Google. */
 var ORD=["gs0","gs1","gs1b","gs2","gs3","gs4","gs5"],pila=["gs1"],D={};
 ORD.forEach(function(id){D[id]=document.getElementById(id)});
 var barW=document.getElementById("gBarW"),bar=document.getElementById("gBar"),back=document.getElementById("gBack");
 /* ---- la espera antes de preguntar ----
    Los primeros pasos se mostraban por tres caminos distintos y ninguno
    miraba si la persona ya tenia cuenta. Resultado: al entrar con Google
    aparecian "hombre o mujer" y "tu peso" un par de segundos y despues se
    iban solos, porque los datos venian bajando de la nube por detras.
    Preguntarle a alguien lo que ya respondio es el peor primer segundo
    posible para una app, asi que ahora hay una sola puerta y espera.

    La sesion de Supabase se guarda en localStorage bajo "nube.sesion", sin
    prefijo de perfil, asi que se puede mirar de inmediato: antes incluso de
    que el cliente de la nube este listo ya sabemos si hay cuenta. */
 function hayCuentaGuardada(){
  try{
   var s=JSON.parse(localStorage.getItem("nube.sesion")||"null");
   return !!(s&&s.access_token);
  }catch(e){return false}
 }
 var esperaNube=null;
 function vePasos(){
  if(get("g.onb")){cerrar();return}
  if(!hayCuentaGuardada()){ve("gs2");return}
  /* hay cuenta: los datos estan en camino */
  ve("gs0");
  if(esperaNube)return;
  var t0=Date.now();
  esperaNube=setInterval(function(){
   if(get("g.onb")){clearInterval(esperaNube);esperaNube=null;cerrar();return}
   if(Date.now()-t0>9000){
    /* se acabo la paciencia: o es cuenta nueva de verdad, o la nube no
       responde. En los dos casos lo correcto es preguntar. */
    clearInterval(esperaNube);esperaNube=null;ve("gs2");
   }
  },250);
 }
 function ve(id){
  var ant=pila[pila.length-1];
  if(ant!==id){D[ant].classList.remove("on");D[id].classList.add("on");pila.push(id)}
  pinta();try{gate.scrollTop=0}catch(e){}
 }
 /* Atras no siempre tiene sentido y salia igual.
    Desde "buscando tus datos" no hay a donde volver, porque no es un paso que
    la persona haya elegido. Y una vez que entraste con tu cuenta, volver a la
    pantalla de entrar solo confunde: ya estas dentro y el boton parecia
    ofrecer deshacerlo. */
 function puedeAtras(){
  if(pila.length<2)return false;
  if(pila[pila.length-1]==="gs0")return false;
  var ant=pila[pila.length-2];
  if(hayCuentaGuardada()&&(ant==="gs1"||ant==="gs1b"))return false;
  return true;
 }
 function atras(){
  if(!puedeAtras())return;
  D[pila.pop()].classList.remove("on");
  D[pila[pila.length-1]].classList.add("on");
  pinta();
 }
 function pinta(){
  var id=pila[pila.length-1],n={gs1:0,gs1b:0,gs2:1,gs3:2,gs4:3,gs5:4}[id];
  barW.classList.toggle("on",n>0);
  bar.style.width=(n/4*100)+"%";
  back.classList.toggle("on",puedeAtras());
 }
 back.addEventListener("click",atras);

 /* ---- paso 1: entrar ---- */
 var datos={};
 /* cada cuenta tiene su propio cajón de datos en este teléfono */
 function ataCuenta(id){
  if(!id)return false;
  id=String(id).toLowerCase().replace(/[^a-z0-9._@-]/g,"").slice(0,40);
  var mapa={};
  try{mapa=JSON.parse(LS("gp.cuentas")||"{}")||{}}catch(e){}
  var destino=mapa[id];
  if(!destino){
   /* si nadie reclamó el perfil de siempre, se lo queda esta cuenta y no se pierde nada */
   var duenio=LS("gp.duenio");
   if(!duenio){destino=lista[0];LSs("gp.duenio",id)}
   else{destino="c_"+id;if(lista.indexOf(destino)<0){lista.push(destino);LSs("gp.lista",JSON.stringify(lista))}}
   mapa[id]=destino;LSs("gp.cuentas",JSON.stringify(mapa));
  }
  if(destino!==perfil){LSs("gp.actual",destino);perfil=destino;return true}
  return false;
 }
 /* Google entrega la foto como enlace a su CDN, y ese enlace no siempre
    carga: devuelve 403 cuando la peticion lleva referente, y hay navegadores
    que bloquean ese dominio entero. Por eso las fotos de los amigos salian
    como una letra aunque en la base hubiera un enlace guardado, mientras que
    las subidas a mano, que van incrustadas, se ven siempre.
    Se baja una vez al entrar, se recorta cuadrada, se encoge a 96 y se
    guarda incrustada: lo mismo que ya hacen las subidas a mano. Asi deja de
    depender de un servidor ajeno cada vez que alguien abre la app, y de paso
    les llega bien a tus amigos. Si no se puede bajar, se queda el enlace y
    no se pierde nada. */
 function fotoIncrustada(url){
  return new Promise(function(res){
   var listo=false, fin=function(v){if(!listo){listo=true;res(v||"")}};
   setTimeout(function(){fin("")},6000);
   try{
    var im=new Image();
    im.crossOrigin="anonymous";
    im.referrerPolicy="no-referrer";
    im.onerror=function(){fin("")};
    im.onload=function(){
     try{
      var L=96, c=document.createElement("canvas"); c.width=L; c.height=L;
      var g=c.getContext("2d"), m=Math.min(im.width,im.height);
      if(!m){fin("");return}
      g.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,L,L);
      fin(c.toDataURL("image/jpeg",0.82));
     }catch(e2){fin("")}
    };
    im.src=url;
   }catch(e3){fin("")}
  });
 }

 function entro(nom,foto,correo,via){
  var cambia=ataCuenta(correo||nom);
  if(correo)set("g.cuenta",correo);
  set("g.via",via||"");
  if(nom)set("g.user",nom);
  if(foto){
   set("g.fotoG",foto);          /* el enlace primero, por si lo otro falla */
   fotoIncrustada(foto).then(function(d){ if(d)set("g.fotoG",d) });
   var lg=document.getElementById("gLogo");
   if(lg){lg.style.backgroundImage='url("'+String(foto).replace(/["\\]/g,"")+'")';lg.textContent=""}
  }
  if(nom){var gn=document.getElementById("gName");if(gn)gn.textContent=String(nom).split(" ")[0]}
  /* si ya habías hecho los primeros pasos, no se repiten */
  if(reentra||get("g.onb")){
   if(cambia){location.reload();return}
   cerrar();return;
  }
  if(cambia){
   /* perfil nuevo: los primeros pasos se hacen sobre ese cajón */
   try{sessionStorage.setItem("reentrar","0")}catch(e){}
  }
  vePasos();
 }
 document.getElementById("gSinCuenta").addEventListener("click",function(){
  /* Mira el cajon, no la bandera de reentrada: despues de cerrar sesion el
     cajon del invitado esta vacio y los primeros pasos hacen falta de verdad,
     porque sin peso ni edad la meta de proteina y el personaje salen mal. */
  if(get("g.onb")){cerrar();return}
  vePasos();
 });
 document.getElementById("gCorreo").addEventListener("click",function(){ve("gs1b")});
 /* ---- cuenta de verdad: correo y contrasena contra la nube ---- */
 (function(){
  var mail=document.getElementById("gMail"), clave=document.getElementById("gClave"),
      ok=document.getElementById("gMailOk"), crear=document.getElementById("gCrear"),
      olv=document.getElementById("gOlvide"), err=document.getElementById("gMailErr"),
      tit=document.getElementById("gMailTit"), nota=document.getElementById("gMailNota"),
      ver=document.getElementById("gVer");
  if(!ok)return;
  var modo="entrar", ocupado=false;
  function di(t){err.textContent=t||""}
  function pinta(){
   tit.textContent = modo==="entrar" ? "Entra a tu cuenta" : "Crea tu cuenta";
   ok.textContent  = ocupado ? "Un momento\u2026" : (modo==="entrar" ? "Entrar" : "Crear mi cuenta");
   crear.textContent = modo==="entrar" ? "Crear una cuenta nueva" : "Ya tengo cuenta";
   clave.setAttribute("autocomplete", modo==="entrar" ? "current-password" : "new-password");
   nota.textContent = modo==="entrar"
    ? "Con cuenta, tus pesos y tus rachas quedan guardados y te siguen a cualquier tel\u00e9fono."
    : "Elige una contrase\u00f1a de 6 letras o m\u00e1s. Solo t\u00fa la sabes: viaja cifrada y no la puedo ver.";
   ok.disabled=ocupado; crear.disabled=ocupado; olv.disabled=ocupado;
  }
  function trabaja(s2){ocupado=s2;pinta()}
  function lee(){
   var c=(mail.value||"").trim().toLowerCase(), p=clave.value||"";
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)){di("Escribe un correo v\u00e1lido.");mail.focus();return null}
   /* 8 y no 6, y con letras y numeros. El minimo tiene que coincidir con el
      que pide Supabase: si aqui se deja pasar algo que alla se rechaza, la
      persona recibe un error en ingles del servidor en vez de este aviso. */
   if(p.length<8){di("La contrase\u00f1a necesita al menos 8 caracteres.");clave.focus();return null}
   if(!(/[a-z\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1]/i.test(p)&&/[0-9]/.test(p))){
    di("La contrase\u00f1a necesita al menos una letra y un n\u00famero.");clave.focus();return null
   }
   di(""); return {c:c,p:p};
  }
  function adentro(correo){
   var u=NUBE.quien(), nom="";
   try{nom=(u&&u.user_metadata&&u.user_metadata.full_name)||""}catch(e){}
   entro(nom||correo.split("@")[0], "", correo, "correo");
  }
  ver.addEventListener("click",function(){
   var esc=clave.type==="password";
   clave.type=esc?"text":"password"; ver.textContent=esc?"ocultar":"ver";
  });
  /* Comprueba, gratis, que el dominio del correo pueda recibir correos.
     No prueba que la direccion sea de quien la escribe: eso solo lo prueba
     un correo enviado de verdad, o Google. Pero atrapa lo que de verdad
     pasa seguido: el dedo que escribe gmial.com y los dominios inventados.
     Pregunta al DNS publico de Google, que no pide cuenta, ni llave, ni cobra.
     Si la consulta falla o demora, deja pasar: nadie se queda sin cuenta
     porque se cayo nuestra comprobacion. */
  function dominioRecibe(correo){
   var dom=(correo.split("@")[1]||"").trim();
   if(!dom)return Promise.resolve(true);
   var corta=new Promise(function(r){setTimeout(function(){r(true)},4000)});
   var busca=fetch("https://dns.google/resolve?name="+encodeURIComponent(dom)+"&type=MX")
    .then(function(r){return r.json()})
    .then(function(j){
     if(j&&j.Status===3)return false;                 /* el dominio no existe */
     if(j&&j.Answer&&j.Answer.length)return true;     /* tiene donde recibir */
     return false;                                    /* existe, pero no recibe */
    })
    .catch(function(){return true});
   return Promise.race([busca,corta]);
  }
  ok.addEventListener("click",function(){
   var d=lee(); if(!d||ocupado)return;
   trabaja(true);
   /* solo al crear: al entrar, un correo malo ya falla solo */
   var antes = modo==="crear" ? dominioRecibe(d.c).then(function(bien){
     if(bien)return;
     trabaja(false);
     di("Ese correo no existe: "+(d.c.split("@")[1]||"")+" no recibe correos. Rev\u00edsalo.");
     mail.focus();
     throw {manejado:true};
    }) : Promise.resolve();
   var pr = antes.then(function(){ return modo==="entrar"
     ? NUBE.entrar(d.c,d.p).then(function(){adentro(d.c)})
     : NUBE.registrar(d.c,d.p,d.c.split("@")[0]).then(function(r){
        if(r.confirmar){
         trabaja(false);
         di("Cuenta creada. Te mandamos un correo para confirmarla; \u00e1brelo y vuelve a entrar.");
         modo="entrar";pinta();
         throw {manejado:true};
        }
        adentro(d.c);
       });
   });
   pr.catch(function(e){
    if(e&&e.manejado)return;
    trabaja(false); di((e&&e.message)||"No se pudo. Revisa tu conexi\u00f3n.");
   });
  });
  crear.addEventListener("click",function(){
   if(ocupado)return; modo=(modo==="entrar"?"crear":"entrar"); di(""); pinta();
  });
  olv.addEventListener("click",function(){
   /* No se le pide el correo: ya no se envia nada, pedirselo seria un
      tramite para nada justo cuando la persona esta trabada. */
   /* El correo de recuperacion esta apagado a proposito, no es un olvido.
      El servidor de correo que viene incluido solo entrega a las direcciones
      del duenio del proyecto: a cualquier otra le responde "Email address not
      authorized". Entonces decir "te mandamos un correo" seria mentir, y la
      persona se quedaria esperando algo que nunca llega. Mejor la verdad, y
      el dato que de verdad tranquiliza: lo suyo no se borra, esta en el
      telefono. Cuando haya un remitente de verdad, se vuelve a encender. */
   di("Por ahora no hay correo de recuperaci\u00f3n. Si tu cuenta es de Gmail, vuelve atr\u00e1s "
      +"y entra con Google con ese mismo correo. Tus datos no se pierden: siguen en este tel\u00e9fono.");
  });
  clave.addEventListener("keydown",function(e){if(e.key==="Enter")ok.click()});
  mail.addEventListener("keydown",function(e){if(e.key==="Enter")clave.focus()});
  pinta();
 })();

 /* ---- paso 2: género ---- */
 function elige(cont,campo,luego){
  document.getElementById(cont).addEventListener("click",function(e){
   var b=e.target.closest("button[data-v]");if(!b)return;
   var bs=this.querySelectorAll("button"),i;
   for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i]===b?"true":"false");
   datos[campo]=b.dataset.v;
   setTimeout(function(){luego()},170);
  });
 }
 elige("gGen","sexo",function(){ve("gs3")});
 elige("gObj","obj",function(){ve("gs5")});

 /* ---- paso 3: año de nacimiento ---- */
 var wh=document.getElementById("gYear"),ahora=new Date().getFullYear(),h="",y;
 for(y=ahora-13;y>=ahora-85;y--)h+="<b data-y='"+y+"'>"+y+"</b>";
 wh.innerHTML='<div class="wpad"></div>'+h+'<div class="wpad"></div>';
 var items=wh.querySelectorAll("b"),selY=ahora-28,tmr=0;
 function marca(){
  var idx=Math.round(wh.scrollTop/40),i;
  for(i=0;i<items.length;i++)items[i].classList.toggle("sel",i===idx);
  if(items[idx])selY=Number(items[idx].dataset.y);
 }
 wh.addEventListener("scroll",function(){clearTimeout(tmr);tmr=setTimeout(marca,60)});
 wh.addEventListener("click",function(e){
  var b=e.target.closest("b[data-y]");if(!b)return;
  wh.scrollTo({top:b.offsetTop-74,behavior:"smooth"});
 });
 function ponAnio(){
  var i=(ahora-13)-selY;
  wh.scrollTop=i*40;marca();
 }

 /* ---- paso 5: medidas ---- */
 var iA=document.getElementById("gAlt"),iP=document.getElementById("gPeso"),err=document.getElementById("gErr");
 function cerrar(){
  gate.hidden=true;document.documentElement.classList.remove("gating");
  try{window.__paraFondo&&window.__paraFondo()}catch(e){}
  try{window.__onbListo&&window.__onbListo()}catch(e){}
 }
 function guardar(saltado){
  var o={v:2,saltado:!!saltado,fecha:Date.now()};
  if(datos.sexo)o.sexo=datos.sexo;
  if(datos.obj)o.obj=datos.obj;
  if(datos.anio){o.anio=datos.anio;o.edad=ahora-datos.anio}
  if(!saltado){
   var a=parseInt(iA.value,10),p=parseFloat(iP.value);
   if(a>=120&&a<=230)o.alt=a;
   if(p>=30&&p<=250)o.peso=p;
  }
  set("g.onb",JSON.stringify(o));
  /* La edad por fin sirve de algo: a los 14 o a los 70 no conviene arrancar
     en el mismo nivel. Es solo el punto de partida, se cambia en Ajustes. */
  try{
   if(o.edad&&!get("g.nivel"))set("g.nivel",String((o.edad<16||o.edad>=65)?1:2));
  }catch(e1){}
  try{window.charPorGenero&&window.charPorGenero(o.sexo)}catch(e2){}
  cerrar();
 }
 document.getElementById("gYearOk").addEventListener("click",function(){datos.anio=selY;ve("gs4")});
 document.getElementById("gListo").addEventListener("click",function(){
  var p=parseFloat(iP.value);
  if(!(p>=30&&p<=250)){err.textContent="Escribe tu peso, o toca Saltar.";return}
  guardar(false);
 });
 document.getElementById("gSaltar").addEventListener("click",function(){guardar(true)});

 /* el scroll de la rueda necesita que el paso esté visible para medir */
 var obs=setInterval(function(){
  if(D.gs3.classList.contains("on")&&wh.clientHeight>0&&!wh.dataset.listo){wh.dataset.listo="1";ponAnio()}
 },120);
 setTimeout(function(){clearInterval(obs)},60000);

 /* ---- Google ---- */
 (function(){
  var c=document.getElementById("gBtn");
  if(!c)return;
  if(!window.NUBE||!NUBE.entrarGoogle){
   c.innerHTML='<p class="gleg" style="margin:0">Entrar con Google necesita internet.</p>';
   return;
  }
  var b=document.createElement("button");
  b.type="button"; b.className="gprim"; b.id="gGoogle";
  b.style.cssText="display:flex;align-items:center;justify-content:center;gap:10px;width:100%";
  b.innerHTML='<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">'
   +'<path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/>'
   +'<path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>'
   +'<path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>'
   +'<path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.3 5.3C37.2 40.8 44 36 44 24c0-1.3-.1-2.4-.4-3.5z"/>'
   +'</svg>Continuar con Google';
  b.addEventListener("click",function(){
   b.disabled=true; b.textContent="Abriendo Google\u2026";
   NUBE.entrarGoogle();
  });
  c.innerHTML=""; c.appendChild(b);
 })();
})();
