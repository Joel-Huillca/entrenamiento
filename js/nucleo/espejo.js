/* ESPEJO: lo que anotas aqui sube a tu cuenta y al entrar en otro telefono
   baja solo. Vive aparte de la app porque no sabe nada de pantallas: solo de
   llaves guardadas, fechas y de la nube, a la que llama por window.NUBE para
   no amarrarse a ella. Sin sesion no hace absolutamente nada y la app sigue
   funcionando entera y sin internet. */
import { LSget, LSset, PERFILES, perfilActual } from './almacen.js';
import { today, dayAgo } from './fechas.js';
import { avisa } from './eventos.js';

/* ============================================================
   ESPEJO — lo que anotas aquí sube a tu cuenta, y al entrar en
   otro teléfono baja solo. Sin sesión no hace absolutamente
   nada: la app sigue funcionando entera y sin internet.
   La unidad de sincronización es el día: para cada día tocado
   se borra lo que había en la nube y se sube lo de ahora. Así
   borrar una comida acá también la borra allá, sin inventar
   mecanismos raros.
   ============================================================ */
/* Que foto viaja a la cuenta: la que te sacaste tu manda sobre la de Google,
   porque si te tomaste una es la que quieres que te vean.
   Esto estaba en app.js y se quedo alla cuando ESPEJO salio a su modulo, asi
   que al subir el perfil reventaba por una funcion que ya no existia aqui.
   Ahora la definicion es esta y app.js usa esta misma, para que no se vuelvan
   a separar. Va fuera del parentesis grande porque lo que se exporta tiene
   que estar al nivel del archivo, no dentro de una funcion. */
export function fotoParaSubir(){
 try{ return LSget("g.foto") || LSget("g.fotoG") || "" }catch(e){ return "" }
}

export var ESPEJO=(function(){
 var VENT=400;            /* días hacia atrás que se miran */
 var TROZO=60;            /* fechas por petición, para no armar URLs gigantes */
 var pend={}, timer=0, yendo=false, cola=false, bajando=false;
 var estado={ultima:0,error:"",subiendo:false};

 function esFecha(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)}
 /* Estas dos usaban toISOString(), que da la fecha de Greenwich y no la de
    la persona. Para quien vive al este, hoyISO() devolvia la fecha de ayer
    durante las primeras horas del dia (en Tokio hasta las 9 de la manana),
    asi que lo que se guardaba con la fecha local de hoy quedaba marcado como
    pendiente con la de ayer y no se subia nunca. */
 function limite(){return dayAgo(VENT)}
 function hoyISO(){return today()}

 /* todas las llaves del cajón del perfil activo que empiezan con algo */
 function bases(pref){
  var out={},i,k,pfx="p."+perfilActual()+".",n=0;
  try{n=localStorage.length}catch(e){}
  for(i=0;i<n;i++){
   try{k=localStorage.key(i)}catch(e){continue}
   if(!k)continue;
   var b=null;
   if(k.indexOf(pfx)===0)b=k.slice(pfx.length);
   else if(perfilActual()===PERFILES[0]&&k.indexOf("g.")===0)b=k;
   if(b&&b.indexOf(pref)===0&&b.length>pref.length)out[b.slice(pref.length)]=1;
  }
  return Object.keys(out);
 }
 function jsonDe(k,poro){try{return JSON.parse(LSget(k)||poro)||JSON.parse(poro)}catch(e){return JSON.parse(poro)}}
 function num(v){v=Number(v);return isFinite(v)?v:0}
 function dentro(v,a,b){v=Number(v);return (isFinite(v)&&v>=a&&v<=b)?v:null}
 function uno(v,lista,poro){return lista.indexOf(v)>=0?v:poro}

 /* ---------- lo que se manda ---------- */
 /* Ajustes que tienen que seguir a la CUENTA y no al telefono.
    El tema ya se subia desde hacia tiempo, pero no se bajaba nunca, asi que
    al entrar en un navegador limpio volvia al valor por defecto aunque la
    persona lo hubiera cambiado hacia meses. Y el resto de los ajustes ni
    siquiera se subia.
    La lista esta aqui escrita a mano a proposito: cuando se agregue un ajuste
    nuevo hay que acordarse de ponerlo, y si no esta, no viaja. Eso fue
    exactamente lo que paso con el tema. */
 var AJUSTES=["g.theme","g.style","g.char","g.charManual","g.jaula","g.burbuja",
              "g.calvista","g.guia","g.name","g.giro","g.giroDesde","g.giroProx",
              "g.descansos","g.descProx","g.descDesde"];
 /* Familias con algo detras: el dia en que se completo cada plan de la semana
    y el ultimo peso usado en cada ejercicio. */
 var AJUSTES_PREF=["g.done.","g.lw."];

 function esAjuste(k){
  if(AJUSTES.indexOf(k)>=0)return true;
  for(var i=0;i<AJUSTES_PREF.length;i++)if(k.indexOf(AJUSTES_PREF[i])===0)return true;
  return false;
 }
 function recogeAjustes(){
  var o={},i,v;
  for(i=0;i<AJUSTES.length;i++){v=LSget(AJUSTES[i]);if(v!==null)o[AJUSTES[i]]=String(v)}
  for(i=0;i<AJUSTES_PREF.length;i++){
   (function(pref){
    bases(pref).forEach(function(suf){
     var k=pref+suf, vv=LSget(k);
     if(vv!==null)o[k]=String(vv);
    });
   })(AJUSTES_PREF[i]);
  }
  return o;
 }
 /* Solo se escribe lo que de verdad cambia, porque la cuenta de cambios
    decide si la app se repinta al entrar. Si escribiera siempre, se
    recargaria en cada arranque sin motivo. */
 function aplicaAjustes(a){
  var n=0,k,v;
  if(!a||typeof a!=="object")return 0;
  for(k in a){
   if(!Object.prototype.hasOwnProperty.call(a,k))continue;
   if(!esAjuste(k))continue;        /* nada que no este en la lista de arriba */
   v=String(a[k]);
   if(LSget(k)!==v){LSset(k,v);n++}
  }
  return n;
 }

 function filaPerfil(uid){
  var o=jsonDe("g.onb","{}");
  return {id:uid,
   nombre:LSget("g.user")||null,
   /* Subia solo la foto que te sacaste tu. Si entrabas con Google y no te
      habias subido ninguna, viajaba null y tus amigos te veian sin foto. */
   foto:(function(){var f=fotoParaSubir();return f?String(f).slice(0,24000):null})(),
   sexo:uno(o.sexo,["h","m","x"],null),
   anio:dentro(o.anio,1920,2020),
   estatura:dentro(o.alt,120,230),
   peso:dentro(o.peso,30,250),
   objetivo:uno(o.obj,["masa","peso","tono","fuerza"],null),
   nivel:dentro(LSget("g.nivel"),1,3)||2,
   lugar:uno(LSget("g.lugar"),["casa","equipo"],"equipo"),
   dieta:uno(LSget("g.dieta"),["normal","vegano"],"normal"),
   tema:LSget("g.theme")||"dia",
   ajustes:recogeAjustes(),
   favoritos:(function(){try{var x=JSON.parse(LSget("g.fav")||"[]");
     return Array.isArray(x)?x.slice(0,60).map(String):[]}catch(e){return []}})(),
   equipo:(function(){try{var x=JSON.parse(LSget("g.equipo")||"null");
     return (x&&typeof x==="object")?x:null}catch(e){return null}})(),
   actualizado:new Date().toISOString()};
 }
 function filasDias(uid,D){
  var h=jsonDe("g.hist","[]"),o=[],i;
  for(i=0;i<h.length;i++)if(esFecha(h[i])&&D[h[i]])o.push({usuario:uid,fecha:h[i]});
  return o;
 }
 function filasSeries(uid,D){
  var o=[],lim=limite();
  bases("g.s.").forEach(function(r){
   var f=r.slice(0,10),id=r.slice(11);
   if(!esFecha(f)||!id||f<lim||!D[f])return;
   var n=num(LSget("g.s."+r));if(n<=0)return;
   var w=num(LSget("g.w."+id))||num(LSget("g.lw."+id));
   o.push({usuario:uid,fecha:f,ejercicio:id.slice(0,80),hechas:Math.min(99,Math.round(n)),
           kilos:(w>0&&w<=999)?w:null});
  });
  return o;
 }
 function filasComida(uid,D){
  var o=[],lim=limite();
  bases("g.plog.").forEach(function(f){
   if(!esFecha(f)||f<lim||!D[f])return;
   var l=jsonDe("g.plog."+f,"[]"),i;
   for(i=0;i<l.length;i++){
    var r=l[i];if(!r||!r[0])continue;
    var g=Math.round(num(r[1]));if(g<0||g>5000)continue;
    o.push({usuario:uid,fecha:f,alimento:String(r[0]).slice(0,80),gramos:g,
            ts:Math.round(num(r[2]))||(Date.parse(f+"T12:00:00Z")+i)});
   }
  });
  return o;
 }
 function filasPorDia(uid,D,pref,campo,min,max,entero){
  var o=[],lim=limite();
  bases(pref).forEach(function(f){
   if(!esFecha(f)||f<lim||!D[f])return;
   var v=dentro(LSget(pref+f),min,max);
   if(v===null||v===0)return;
   var fila={usuario:uid,fecha:f};fila[campo]=entero?Math.round(v):v;o.push(fila);
  });
  return o;
 }
 function filasPesos(uid,D){
  var h=jsonDe("g.pesoh","[]"),o=[],i;
  for(i=0;i<h.length;i++){
   var r=h[i];if(!r||!esFecha(r[0])||!D[r[0]])continue;
   var v=dentro(r[1],30,250);if(v===null)continue;
   o.push({usuario:uid,fecha:r[0],kilos:v});
  }
  return o;
 }
 function filasEjercicios(uid){
  var l=jsonDe("g.mis","[]"),o=[],i,vistos={};
  for(i=0;i<l.length;i++){
   var e=l[i];if(!e||!e.n)continue;
   var n=String(e.n).slice(0,60);if(vistos[n])continue;vistos[n]=1;
   o.push({usuario:uid,nombre:n,
     musculos:Array.isArray(e.m)?e.m.slice(0,12).map(function(x){return String(x).slice(0,40)}):[],
     series:dentro(e.ser,0,20)||3, reps:String(dentro(e.rep,0,100)||10),
     estilo:e.e?String(e.e).slice(0,20):null, kilos:dentro(e.kg,0,999)});
  }
  return o;
 }

 /* ---------- qué días hay que tocar ---------- */
 function todosLosDias(){
  var D={},lim=limite(),i;
  function mete(f){if(esFecha(f)&&f>=lim)D[f]=1}
  jsonDe("g.hist","[]").forEach(mete);
  bases("g.plog.").forEach(mete);
  bases("g.agua.").forEach(mete);
  bases("g.sue.").forEach(mete);
  bases("g.s.").forEach(function(r){mete(r.slice(0,10))});
  jsonDe("g.pesoh","[]").forEach(function(r){if(r)mete(r[0])});
  mete(hoyISO());
  return D;
 }
 function trozos(ds){
  var o=[],i;for(i=0;i<ds.length;i+=TROZO)o.push(ds.slice(i,i+TROZO));return o;
 }
 /* agrupa filas por su fecha, para saber que conservar y que borrar */
 function porFecha(filas){
  var m={},i;
  for(i=0;i<filas.length;i++){
   var f=filas[i].fecha; if(!f)continue;
   (m[f]=m[f]||[]).push(filas[i]);
  }
  return m;
 }
 /* PostgREST necesita comillas si el valor trae comas o espacios, y el nombre
    de un ejercicio casi siempre las trae */
 function entreComillas(v){return '"'+String(v).replace(/["\\]/g,"")+'"'}

 /* ---------- subir ---------- */
 /* El token de la sesion dice que hay cuenta, pero no siempre dice QUIEN es:
    el id del usuario lo da el servidor aparte, y hasta que se pide, uid()
    viene vacio. Eso pasaba al volver de Google y cada vez que la sesion se
    restauraba del disco sin haberlo pedido antes.
    Antes, con el uid vacio, subir y bajar devolvian false en silencio y no se
    sincronizaba nada mas en toda la sesion: ni los ajustes, ni el tema, ni
    nada. Y como no reventaba, no habia forma de notarlo salvo mirando que los
    datos no viajaban. Ahora, si falta, se pregunta. */
 var pidiendoUid=null;
 function conUid(){
  if(!window.NUBE||!NUBE.hay())return Promise.resolve("");
  var u=NUBE.uid();
  if(u)return Promise.resolve(u);
  if(!NUBE.traeUsuario)return Promise.resolve("");
  if(!pidiendoUid){           /* una sola pregunta aunque llamen varios a la vez */
   pidiendoUid=NUBE.traeUsuario()
    .then(function(){return NUBE.uid()||""})
    .catch(function(){return ""})
    .then(function(x){pidiendoUid=null;return x});
  }
  return pidiendoUid;
 }

 function sube(completo){
  if(!window.NUBE||!NUBE.hay())return Promise.resolve(false);
  if(yendo){cola=true;return Promise.resolve(false)}
  var uid=NUBE.uid();
  if(!uid)return conUid().then(function(u){return u?sube(completo):false});
  var D=completo?todosLosDias():pend;
  var ds=Object.keys(D).filter(esFecha);
  pend={};yendo=true;estado.subiendo=true;

  var tareas=[NUBE.subir("perfiles",[filaPerfil(uid)],"id")];

  if(ds.length){
   var porTabla=[
    ["dias",      filasDias(uid,D)],
    ["series",    filasSeries(uid,D)],
    ["comida",    filasComida(uid,D)],
    ["agua",      filasPorDia(uid,D,"g.agua.","vasos",0,20,true)],
    ["sueno",     filasPorDia(uid,D,"g.sue.","horas",0,16,false)],
    ["pesos",     filasPesos(uid,D)]
   ];
   /* ------------------------------------------------------------------
      El orden de estas dos operaciones importa mucho mas de lo que parece.

      Antes se borraba el dia entero y despues se insertaba lo nuevo. Si la
      conexion se cortaba justo entre medio, ese dia quedaba BORRADO en la
      nube y nunca se volvia a escribir. En un celular con señal mala eso no
      es hipotetico, pasa. Y lo perdido no se recupera.

      Ahora va al reves: primero sube todo, y recien cuando eso termino bien
      se limpia lo que sobro. Si algo falla a mitad de camino, lo peor que
      queda son filas de mas en la nube, que la proxima sincronizacion borra
      sola. De mas se arregla; de menos, no.
      ------------------------------------------------------------------ */
   tareas.push(
    Promise.all(porTabla.map(function(p){
     var cl=(p[0]==="comida")?"usuario,ts":"usuario,fecha"+(p[0]==="series"?",ejercicio":"");
     return NUBE.subir(p[0],p[1],cl);
    }))
    .then(function(){
     return Promise.all(porTabla.map(function(p){
      var tabla=p[0], mapa=porFecha(p[1]), faena=[];
      /* dias que se tocaron y quedaron sin nada: se van enteros */
      var vacios=ds.filter(function(d){return !mapa[d]});
      trozos(vacios).forEach(function(t){
       faena.push(NUBE.borrarDonde(tabla,
         "usuario=eq."+uid+"&fecha=in.("+t.join(",")+")").catch(function(){}));
      });
      /* en series y comida un mismo dia puede conservar unas filas y haber
         perdido otras, asi que ahi la limpieza va fila por fila */
      if(tabla==="series"||tabla==="comida"){
       var campo=(tabla==="series")?"ejercicio":"ts";
       Object.keys(mapa).forEach(function(d){
        var vals=mapa[d].map(function(r){
         return (campo==="ts")?String(r.ts):entreComillas(r[campo]);
        });
        faena.push(NUBE.borrarDonde(tabla,
          "usuario=eq."+uid+"&fecha=eq."+d+"&"+campo+"=not.in.("+vals.join(",")+")")
          .catch(function(){}));
       });
      }
      return Promise.all(faena);
     }));
    })
   );
  }
  var mios=filasEjercicios(uid);
  tareas.push(
   NUBE.subir("ejercicios",mios,"usuario,nombre").then(function(){
    /* y se quitan de la nube solo los que borraste aca */
    return NUBE.leer("ejercicios","usuario=eq."+uid+"&select=nombre").then(function(hay){
     var tengo={},i;for(i=0;i<mios.length;i++)tengo[mios[i].nombre]=1;
     var sobran=(hay||[]).filter(function(e){return !tengo[e.nombre]});
     return Promise.all(sobran.slice(0,40).map(function(e){
      return NUBE.borrarDonde("ejercicios","usuario=eq."+uid+"&nombre=eq."+encodeURIComponent(e.nombre)).catch(function(){});
     }));
    });
   })
  );

  return Promise.all(tareas).then(function(){
   estado.ultima=Date.now();estado.error="";return true;
  }).catch(function(e){
   estado.error=(e&&e.message)||"No se pudo guardar en la nube.";
   ds.forEach(function(d){pend[d]=1});   /* se reintenta después */
   return false;
  }).then(function(r){
   yendo=false;estado.subiendo=false;
   if(cola){cola=false;setTimeout(function(){sube(false)},1200)}
   avisa();return r;
  });
 }

 /* ---------- bajar ---------- */
 /* regla: lo de la nube rellena huecos, lo de este teléfono manda
    si los dos tienen algo. Así nunca se pierde lo que acabas de anotar. */
 function baja(){
  if(!window.NUBE||!NUBE.hay())return Promise.resolve(false);
  var uid=NUBE.uid();
  if(!uid)return conUid().then(function(u){return u?baja():0});
  var q="usuario=eq."+uid+"&select=*&limit=5000", nuevos=0;
  bajando=true;
  function pon(k,v){if(LSget(k)===null){LSset(k,v);nuevos++;return true}return false}
  return Promise.all([
   NUBE.leer("perfiles","id=eq."+uid+"&select=*").catch(function(){return []}),
   NUBE.leer("dias",q+"&order=fecha.desc").catch(function(){return []}),
   NUBE.leer("series",q).catch(function(){return []}),
   NUBE.leer("comida",q).catch(function(){return []}),
   NUBE.leer("agua",q).catch(function(){return []}),
   NUBE.leer("sueno",q).catch(function(){return []}),
   NUBE.leer("pesos",q).catch(function(){return []}),
   NUBE.leer("ejercicios",q).catch(function(){return []})
  ]).then(function(r){
   var P=r[0]&&r[0][0], dias=r[1]||[], ser=r[2]||[], com=r[3]||[],
       ag=r[4]||[], su=r[5]||[], pe=r[6]||[], ej=r[7]||[];

   /* perfil: solo lo que acá esté vacío */
   if(P){
    var o=jsonDe("g.onb","{}"),cambio=false;
    if(!o.sexo&&P.sexo){o.sexo=P.sexo;cambio=true}
    if(!o.anio&&P.anio){o.anio=P.anio;o.edad=(new Date()).getFullYear()-P.anio;cambio=true}
    if(!o.alt&&P.estatura){o.alt=P.estatura;cambio=true}
    if(!o.peso&&P.peso){o.peso=Number(P.peso);cambio=true}
    if(!o.obj&&P.objetivo){o.obj=P.objetivo;cambio=true}
    if(cambio){o.v=o.v||2;o.saltado=!!o.saltado;LSset("g.onb",JSON.stringify(o));nuevos++}
    if(P.nombre)pon("g.user",P.nombre);
    if(P.foto)pon("g.foto",P.foto);
    if(P.nivel)pon("g.nivel",String(P.nivel));
    if(P.lugar)pon("g.lugar",P.lugar);
    if(P.dieta)pon("g.dieta",P.dieta);
    /* si mis amigos ven mi racha: lo manda la nube, que es donde vive de
       verdad. pon() solo lo escribe si aqui no habia nada, asi que no pisa
       lo que la persona acaba de elegir en este telefono. */
    if(P.publico!==undefined&&P.publico!==null)pon("g.racpub",P.publico?"1":"0");
    if(P.favoritos&&P.favoritos.length)pon("g.fav",JSON.stringify(P.favoritos));
    if(P.equipo)pon("g.equipo",JSON.stringify(P.equipo));
    /* Los ajustes SI pisan lo que haya aqui, al reves que los datos. Esto
       corre solo al entrar, que es justo el momento en que la persona dice
       "esta es mi cuenta, traeme lo mio". Despues, cualquier cambio de aqui
       sube como siempre. */
    if(P.tema&&LSget("g.theme")!==String(P.tema)){LSset("g.theme",String(P.tema));nuevos++}
    nuevos+=aplicaAjustes(P.ajustes);
   }
   /* racha: la unión de los dos lados */
   var h=jsonDe("g.hist","[]"),set={},i;
   for(i=0;i<h.length;i++)set[h[i]]=1;
   for(i=0;i<dias.length;i++)set[dias[i].fecha]=1;
   var todas=Object.keys(set).filter(esFecha).sort();
   if(todas.length>500)todas=todas.slice(-500);
   if(todas.length!==h.length){nuevos++}
   LSset("g.hist",JSON.stringify(todas));

   /* el resto: solo donde acá no hay nada */
   for(i=0;i<ser.length;i++){
    pon("g.s."+ser[i].fecha+"."+ser[i].ejercicio,String(ser[i].hechas));
    if(ser[i].kilos!==null&&ser[i].kilos!==undefined)
     pon("g.w."+ser[i].ejercicio,String(Number(ser[i].kilos)));
   }
   for(i=0;i<ag.length;i++)pon("g.agua."+ag[i].fecha,String(ag[i].vasos));
   for(i=0;i<su.length;i++)pon("g.sue."+su[i].fecha,String(Number(su[i].horas)));

   var porDia={};
   for(i=0;i<com.length;i++){(porDia[com[i].fecha]=porDia[com[i].fecha]||[]).push(com[i])}
   for(var f in porDia){
    if(LSget("g.plog."+f)!==null)continue;
    var l=porDia[f].sort(function(a,b){return (a.ts||0)-(b.ts||0)})
      .map(function(c){return [c.alimento,c.gramos,Number(c.ts)||Date.parse(f+"T12:00:00Z")]});
    LSset("g.plog."+f,JSON.stringify(l));nuevos++;
    LSset("g.p."+f,String(l.reduce(function(a,b){return a+b[1]},0)));
   }
   if(pe.length&&!jsonDe("g.pesoh","[]").length){
    LSset("g.pesoh",JSON.stringify(pe.map(function(p){return [p.fecha,Number(p.kilos)]})
      .sort(function(a,b){return a[0]<b[0]?-1:1})));nuevos++;
   }
   if(ej.length&&!jsonDe("g.mis","[]").length){
    LSset("g.mis",JSON.stringify(ej.map(function(e){
     return {n:e.nombre,e:e.estilo||"mn",m:e.musculos||[],
             kg:Number(e.kilos)||0,ser:e.series||3,rep:Number(e.reps)||10};
    })));nuevos++;
   }
   bajando=false;
   estado.ultima=Date.now();estado.error="";avisa();
   /* Aviso aparte para la interfaz: al entrar en un telefono nuevo, el
      nombre y la foto llegan aqui, despues de que la cabecera ya se pinto.
      Sin este aviso quedaban las iniciales hasta la siguiente carga, y por
      eso parecia que la foto "tardaba" o que habia que borrar la cache. */
   try{avisa("perfil")}catch(e){}
   return nuevos;
  }).catch(function(er){
   bajando=false;
   estado.error=(er&&er.message)||"No se pudo bajar tus datos.";avisa();return 0;
  });
 }

 /* ---------- enganche: cada cambio marca su día ---------- */
 var FECHADAS=["g.plog.","g.agua.","g.sue.","g.p."];
 function marca(k){
  if(!window.NUBE||!NUBE.hay())return;
  if(bajando)return;   /* esto vino de la nube: no hay que devolverlo */
  var i;
  /* Antes esta lista no incluia los ajustes, asi que cambiar el personaje o
     el modo casa no subia nada: se quedaba en el telefono y nadie se
     enteraba hasta cambiar de aparato. */
  if(esAjuste(k)||
     k==="g.hist"||k==="g.pesoh"||k==="g.mis"||k==="g.onb"||
     k==="g.user"||k==="g.foto"||k==="g.theme"||k==="g.nivel"||k==="g.lugar"||
     k==="g.dieta"||k==="g.fav"||k==="g.equipo"){
   pend[hoyISO()]=1;
   if(k==="g.hist"||k==="g.pesoh")jsonDe(k==="g.hist"?"g.hist":"g.pesoh","[]")
     .slice(-10).forEach(function(r){var f=(k==="g.hist")?r:(r&&r[0]);if(esFecha(f))pend[f]=1});
   luego();return;
  }
  if(k.indexOf("g.s.")===0){var f2=k.slice(4,14);if(esFecha(f2)){pend[f2]=1;luego()}return}
  if(k.indexOf("g.w.")===0||k.indexOf("g.lw.")===0){pend[hoyISO()]=1;luego();return}
  for(i=0;i<FECHADAS.length;i++)if(k.indexOf(FECHADAS[i])===0){
   var f3=k.slice(FECHADAS[i].length);
   if(esFecha(f3)){pend[f3]=1;luego()}
   return;
  }
 }
 function luego(){clearTimeout(timer);timer=setTimeout(function(){sube(false)},2500)}

 /* ---------- avisos a la interfaz ---------- */
 var oyentes=[];
 function avisa(){oyentes.forEach(function(f){try{f(estado)}catch(e){}})}

 return {
  sube:sube, baja:baja, marca:marca, estado:estado,
  escucha:function(f){oyentes.push(f)},
  /* entrar: baja lo que haya y deja subido lo de acá */
  entrada:function(){
   return baja().then(function(n){
    return sube(true).then(function(){return n});
   });
  },
  /* volver a cero en la nube, igual que el botón de acá */
  vaciarNube:function(){
   if(!window.NUBE||!NUBE.hay())return Promise.resolve(false);
   return NUBE.vaciar().then(function(){pend={};return true});
  }
 };
})();
