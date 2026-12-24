/* visor.js - el motor 3D: la escena, el personaje, el posado y los visores.

   Todo lo de dibujar un cuerpo en 3D vive aqui: cargar el modelo, moverle los
   huesos, respetar los limites de las articulaciones, apoyarlo en el suelo y
   mostrarlo en pantalla. Lo comparten las pantallas Hoy, Mover y Cuerpo, y por
   eso esta aqui y no dentro de ninguna de ellas.

   Nada de este archivo sabe de pestañas, de comida ni de rachas. Lo que una
   pantalla necesite se pide por las funciones del final.

   three.js entra solo por motor3d/tres.js. */

import { LSget, LSset, alGuardar } from '../nucleo/almacen.js';
import { ESPEJO } from '../nucleo/espejo.js';
import { A3DE, ES, MPOS } from '../datos/musculos.js';
import { EX } from '../datos/ejercicios.js';
import { THREE, GLTFLoader, MeshoptDecoder, mergeGeometries, deinterleaveGeometry,
         cargaTres, hayTres } from './tres.js';
import { construyeEscena, escenaLista, scene, ren, cam, key, contacto, RK, RKP, SILLA, LIGA, LIGAP,
         BAR, DB, LATB, MANI, GLOW, RACKX, POLE_KNEE, cableTo, rackUse, tenderLiga,
         construyeSilla, _v, _a, _b, _q, _pq, _wq, _D, _E, _E2, _H, _S, _U, _V, _pL, _pM, _pR,
         _sv } from './escena.js';
import { THEMES, THID, applyTheme } from '../ui/tema.js';

/* Grados a radianes, y como se ve el cuerpo. Vivian en app.js, pero solo las
   usa el 3D. */
export var RAD = Math.PI / 180;
export var STYLE = "atleta";

var visorPrincipal = null;

var C_SKIN="#c9906f", C_JOINT="#3a3f4c", C_HOT="#f2a33c", C_HOLO="#58c8f0";

export var cv=document.createElement("canvas");
cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
/* ---------- la escena 3D ----------
   Todo lo de aqui abajo se construia al cargar la pagina: el contexto WebGL,
   la camara, las luces, el piso, los materiales, la jaula, la silla y los
   implementos. Pasaba aunque entraras solo a ver que comiste.

   Ahora se construye la primera vez que hace falta un visor, y una sola vez.
   Los nombres se declaran aqui arriba y se asignan adentro porque las casi
   cien funciones de mas abajo los usan por nombre, asi que tienen que seguir
   viviendo en este ambito. Las seis funciones que se llaman desde fuera
   (ponContacto, cableTo, rackUse, ponSilla, tenderLiga, aroLiga) pasan a ser
   asignaciones por el mismo motivo.

   Esta funcion es ademas la costura por donde three.js va a dejar de bajarse
   al abrir la app: en cuanto sea la unica puerta de entrada al 3D, el import
   de arriba se vuelve dinamico sin tocar nada mas. */
/* La escena 3D se mudo a motor3d/escena.js. Aqui quedan solo las tres
   funciones que necesitan datos que no son de la escena. */
export function ponContacto(){
  if(!APOYO)return;
  var d=APOYO.r*2.4;
  contacto.scale.set(d,d,1);
  contacto.position.set(APOYO.cx,0.25,APOYO.cz);
  contacto.visible=true;
 }
export function ponSilla(p){
  var z=(p&&p.silla!=null)?p.silla:null;
  if(z===null){SILLA.visible=false;return}
  construyeSilla();
  SILLA.visible=true;
  SILLA.position.set(MODEL?MODEL.position.x:0,0,z);
  var r=SILLA.userData.resp;
  if(r){r.position.z=(z<0?-19:19); r.visible=true}
 }
export function aroLiga(){
  /* Estaba a la altura de la cintura. En una abduccion de cadera la liga va
     justo POR ENCIMA DE LA RODILLA: ahi es donde hace resistencia y es como
     se ensena en cualquier sitio. Tomando rodilla y cadera, un poco sobre la
     rodilla cae donde corresponde. */
  var A=BONE.LeftLeg||BONE.LeftUpLeg, B=BONE.RightLeg||BONE.RightUpLeg;
  if(!A||!B){LIGAP.visible=false;return}
  var a=new THREE.Vector3(),b=new THREE.Vector3();
  A.getWorldPosition(a); B.getWorldPosition(b);
  var sep=a.distanceTo(b), r=Math.max(7,sep*0.62+5);
  LIGAP.visible=true;
  LIGAP.position.copy(a).add(b).multiplyScalar(.5); LIGAP.position.y+=3;
  LIGAP.scale.set(r,r*0.55,r);
  LIGAP.rotation.set(Math.PI/2,0,0);
 }

/* Arranca el 3D: construye la escena y despues le pone lo que es de la app,
   el tema y el personaje. Ese orden importa: applyTheme pinta el fondo de la
   escena, asi que la escena tiene que existir antes. */
/* Deja la escena lista, sin el personaje. Separado de arranca3D() porque
   loadChar() tambien la necesita: el selector de personaje puede pedir uno
   antes de que se haya abierto ningun visor, y entonces scene.add() reventaba
   con la escena sin construir. */
export function aseguraEscena(){
 if(escenaLista())return;
 construyeEscena(cv);
 /* El tema pinta el fondo de la escena, asi que va despues de construirla. */
 try{ applyTheme(THID); }catch(e){}
}

/* Arranca el 3D completo: la escena y el personaje. */
export function arranca3D(){
 if(escenaLista())return;
 aseguraEscena();
 try{ loadChar(CHARID); }catch(e){}
}

export var MODEL=null,BONE={},MATS=[],ready=false,onReady=[];
/* La carpeta modelos/ vive en la raiz del sitio, no dentro de js/. La ruta se
   arma desde import.meta.url y no a mano, para que siga apuntando bien si este
   archivo cambia de carpeta y para que respete el prefijo de GitHub Pages
   (/entrenamiento/). Escrito a mano ya se rompio una vez al mover el archivo. */
var RAIZ = new URL("../../", import.meta.url).href;
export var CHARS=[["maniqui","Maniquí",RAIZ+"modelos/maniqui.js"],["shannon","Shannon",RAIZ+"modelos/shannon.js"],["jackie","Jackie",RAIZ+"modelos/jackie.js"]];
/* El personaje por defecto sale del genero que pusiste: mujer -> Jackie,
   hombre -> Shannon, no binario -> Maniqui. Antes era siempre Jackie para
   todos, que no tenia ningun sentido. Si lo elegiste a mano alguna vez queda
   marcado y desde entonces manda tu eleccion, no el genero. */
export function charDeSexo(sx){
 if(sx==="m")return "jackie";
 if(sx==="h")return "shannon";
 if(sx==="x")return "maniqui";
 return "jackie";
}
export var CHARID=(function(){
 try{
  if(LSget("g.charManual")==="1"){var g=LSget("g.char");if(g)return g}
  var o={};try{o=JSON.parse(LSget("g.onb")||"{}")||{}}catch(e2){}
  return charDeSexo(o.sexo);
 }catch(e){return "jackie"}
})();
/* la llama el selector de genero, aqui y en el registro */
window.charPorGenero=function(sx){
 try{
  if(LSget("g.charManual")==="1")return;
  var n=charDeSexo(sx);
  if(n===CHARID)return;
  CHARID=n;LSset("g.char",CHARID);
  if(window.__charPinta)window.__charPinta();
  /* el visor principal lo crea app.js y lo deja aqui con ponVisorPrincipal */
  if(visorPrincipal) loadChar(CHARID,function(){try{visorPrincipal.draw()}catch(e3){}});
 }catch(e){}
};

/* los modelos 3D viajan dentro de un PNG: formato permitido y sin pérdida */
function pngBytes(url){
 return new Promise(function(res,rej){
  var img=new Image();
  img.onload=function(){
   try{
    var c=document.createElement("canvas");c.width=img.width;c.height=img.height;
    var ctx=c.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    var d=ctx.getImageData(0,0,c.width,c.height).data, tot=c.width*c.height;
    var out=new Uint8Array(tot*3);
    for(var i=0,j=0;i<tot;i++){var k=i<<2;out[j++]=d[k];out[j++]=d[k+1];out[j++]=d[k+2]}
    var n=out[0]*16777216+out[1]*65536+out[2]*256+out[3];
    res(out.slice(4,4+n).buffer);
   }catch(e){rej(e)}
  };
  img.onerror=function(){rej(new Error("no cargó "+url))};
  img.src=url;
 });
}

/* La capa de datos locales vive ahora en nucleo/almacen.js. El perfil activo
   ya no es una variable suelta: se lee con perfilActual() y se cambia con
   cambiaPerfil(), que ademas recarga la pagina. */
/* ESPEJO vive ahora en nucleo/espejo.js */

/* El almacen avisa de cada cambio y ESPEJO decide que hacer con el. Antes era
   al reves: la capa de datos llamaba a la nube directamente, que es la capa
   de arriba llamando hacia abajo al reves de como debe ser. */
alGuardar(function(k){ try{ESPEJO.marca(k)}catch(e){} });
try{window.ESPEJO=ESPEJO}catch(e){}


/* Los datos de la persona y sus calculos se mudaron a nucleo/persona.js */
/* Dos fotos distintas y una sola ranura: la de Google se guardaba encima de
   la que subia el usuario, asi que el selector de foto no servia de nada si
   entrabas con Google. Ahora cada una tiene su sitio. Manda la propia, que
   la eligio a proposito; si no hay, la de Google; si tampoco, las iniciales. */
function fotoMia(){return LSget("g.foto")||""}
function fotoGoogle(){return LSget("g.fotoG")||""}
/* Una sola definicion, en nucleo/espejo.js, para que lo que se ve en
   pantalla y lo que viaja a la cuenta no puedan decir cosas distintas. */
/* Pone la foto solo si de verdad carga. Las de Google caducan y el navegador
   a veces las bloquea; cuando pasaba quedaba el circulo vacio con la letra
   encima. Si la imagen falla se ven las iniciales, y nunca las dos cosas. */
/* ponFoto e iniciales se mudaron a ui/foto.js */
function b64buf(t){var bin=atob(t),u8=new Uint8Array(bin.length);
 for(var i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);return u8.buffer}
/* ====== catalogo de ejercicios ====== */
// Catalogo de ejercicios -> musculos del atlas Z-Anatomy
// Los nombres de musculo son EXACTOS a las mallas de mus_opt.glb
/* EST, EJ y PORMUS se mudaron a datos/ejercicios.js */
/* Los nombres de musculo y J() se mudaron a datos/musculos.js */

/* ================= Atlas anatómico 3D ================= */
/* El atlas 3D. Se exporta para que las pantallas lo importen, y ademas se
   deja en window porque pruebas/humo.mjs lo mira desde el navegador, donde
   no se puede importar nada. */
export var A3={ready:false,busy:false,host:null,ren:null,sc:null,cam:null,grp:null,M:[],
        yaw:0,pitch:0,dist:3.2,cy:0,lastP:null,need:false};
var A3MAT={},A3LIT={p:new Set(),s:new Set()};
function a3key(s){return String(s||"").replace(/[^a-z0-9]/gi,"").toLowerCase().replace(/\d+$/,"")}
function a3set(list){var w=new Set();(list||[]).forEach(function(n){var k=a3key(n);w.add(k);w.add(k+"l");w.add(k+"r")});return w}
/* ES se mudo a datos/musculos.js */
export function a3nom(raw){var k=a3key(raw);
 if(ES[k])return ES[k];
 if(k.length>1&&(k.slice(-1)==="l"||k.slice(-1)==="r")&&ES[k.slice(0,-1)])return ES[k.slice(0,-1)];
 return String(raw||"").replace(/_/g," ").replace(/\s*(muscle|musclel|muscler)$/i,"").trim();}
function a3ungz(buf){
 if(typeof DecompressionStream==="undefined")return Promise.resolve(buf);
 return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();}
window.A3=A3;
A3.init=function(host){
 if(A3.host)return;
 /* El atlas tiene su propio renderer, asi que tambien necesita three.js. */
 if(!hayTres()){ cargaTres().then(function(ok){ if(ok)A3.init(host) }); return; }
 A3.host=host;
 A3.ren=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
 A3.prFino=Math.min(devicePixelRatio||1,2);
 A3.prRapido=Math.min(devicePixelRatio||1,1);
 A3.ren.setPixelRatio(A3.prFino);
 A3.ren.outputColorSpace=THREE.SRGBColorSpace;
 A3.ren.toneMapping=THREE.ACESFilmicToneMapping; A3.ren.toneMappingExposure=1.06;
 host.appendChild(A3.ren.domElement);
 A3.ren.domElement.style.cssText="width:100%;height:100%;display:block";
 /* El lienzo lleva su clase para que el CSS del gesto lo apunte a el y no a
    su caja. Vive en dos pantallas (#a3host en Mover, #a3cuerpo en Cuerpo) y
    se muda de una a otra, asi que una regla por ancestro solo acertaba en
    una: en la otra el navegador se quedaba el arrastre y el modelo se sentia
    tieso. */
 A3.ren.domElement.className="a3cv";
 A3.sc=new THREE.Scene();
 A3.cam=new THREE.PerspectiveCamera(30,1,0.01,100);
 A3.sc.add(new THREE.HemisphereLight(0xdce8ff,0x1e222c,1.2));
 A3.kl=new THREE.DirectionalLight(0xfff6ec,2.2); A3.kl.position.set(-1.2,1.8,2.6); A3.sc.add(A3.kl);
 var fl=new THREE.DirectionalLight(0x9ec4ff,0.9); fl.position.set(2.2,.6,-1.8); A3.sc.add(fl);
 A3MAT.mus =new THREE.MeshStandardMaterial({color:0xDFE2E7,roughness:.55});
 A3MAT.pri =new THREE.MeshStandardMaterial({color:0xE2362A,roughness:.45,emissive:0x450b06,emissiveIntensity:1});
 A3MAT.sec =new THREE.MeshStandardMaterial({color:0xF2A33C,roughness:.5,emissive:0x3a2103,emissiveIntensity:.8});
 A3MAT.hue =new THREE.MeshStandardMaterial({color:0xE9E3D6,roughness:.62});
 /* Los dos del escaner. Cian frio a proposito: no se confunde ni con el rojo
    de "este musculo trabaja" ni con el naranjo de "este esta elegido". Llevan
    las mismas opciones que A3MAT.pri (color + emisivo) para que three.js
    reaproveche el mismo programa de sombreado y no compile nada nuevo. */
 A3MAT.esc =new THREE.MeshStandardMaterial({color:0x17B9E8,roughness:.3,emissive:0x0a5c7a,emissiveIntensity:1});
 A3MAT.escD=new THREE.MeshStandardMaterial({color:0x8FD4E8,roughness:.5,emissive:0x123a48,emissiveIntensity:1});
 A3MAT.sel =new THREE.MeshStandardMaterial({color:0xF2A33C,roughness:.32,metalness:.05,
   emissive:0xF2A33C,emissiveIntensity:.55});
 /* Los encendidos se dibujan encima de la malla fundida, que ocupa el mismo
    sitio. Un pelo de adelanto evita que peleen por el mismo pixel. */
 [A3MAT.pri,A3MAT.sec,A3MAT.sel,A3MAT.esc,A3MAT.escD].forEach(function(mm){
  mm.polygonOffset=true; mm.polygonOffsetFactor=-1; mm.polygonOffsetUnits=-1;
 });

 a3drag(A3.ren.domElement);
};
A3.load=function(done){
 if(A3.ready){done&&done();return}
 if(A3.busy){A3.need=true;return}
 A3.busy=true;
 Promise.all([import(RAIZ+"modelos/atlas.js"),import(RAIZ+"modelos/huesos.js")])
 .then(function(m){return Promise.all([a3ungz(b64buf(m[0].default)),a3ungz(b64buf(m[1].default))])})
 .then(function(bufs){
   return Promise.all(bufs.map(function(b){
     return new Promise(function(res,rej){
       var gl=new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
       gl.parse(b,"",function(g){res(g.scene)},rej)})}));
 }).then(function(scn){
   var mus=scn[0],hue=scn[1];
   A3.M=[]; mus.traverse(function(n){if(n.isMesh){n.material=A3MAT.mus;n.frustumCulled=false;A3.M.push(n)}});
   hue.traverse(function(n){if(n.isMesh){n.material=A3MAT.hue;n.frustumCulled=false;n.renderOrder=-1}});
   A3.grp=new THREE.Group(); A3.grp.add(hue); A3.grp.add(mus);
   var bb=new THREE.Box3().setFromObject(A3.grp),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());
   A3.grp.position.sub(c); A3.sc.add(A3.grp);
   A3.base=sz.y*1.42; A3.dist=A3.base; A3.alto=sz.y;
   A3.ready=true; A3.busy=false;
   try{var th=THEMES[THID]||THEMES.dia; A3.sc.background=new THREE.Color(th[4])}catch(e){}
   A3.apply(); A3.resize(); A3.draw(); done&&done();
 }).catch(function(e){A3.busy=false;A3.err=String(e&&e.message||e);
   if(A3.host)A3.host.innerHTML='<div class="a3err">No pude cargar el atlas 3D.<br><small>'+A3.err+'</small></div>';});
};
A3.setEx=function(p,s){A3LIT.p=a3set(p);A3LIT.s=a3set(s);A3.apply();A3.draw()};
/* 700 mallas sueltas eran 1281 llamadas de dibujo por cuadro: en el teléfono eso se arrastra.
   Los músculos apagados se funden en una sola malla y quedan ~20 llamadas. */
A3.fusiones=[];
A3.desfusiona=function(){
 A3._fundiendo=0;                 /* si habia una fundida por tandas, se corta */
 var fs=A3.fusiones||[],i;
 for(i=0;i<fs.length;i++){A3.sc.remove(fs[i]);if(fs[i].geometry)fs[i].geometry.dispose()}
 A3.fusiones=[];
 A3.sc.traverse(function(o){
  if(o.isMesh&&o.__visPrev!==undefined){o.visible=o.__visPrev;o.__visPrev=undefined;o.__enFus=0}
 });
};
/* Prepara UNA geometria para la fundida: copia, la lleva a coordenadas del
   mundo y le quita lo que no se usa. Es la parte cara (medimos ~400 ms entre
   las 706), y por eso esta aparte: asi se puede hacer por tandas. */
function preparaGeo(o){
 var g=o.geometry.clone();
 try{deinterleaveGeometry(g)}catch(e2){}    /* meshopt entrelaza los atributos */
 g.applyMatrix4(o.matrixWorld);
 /* el lado derecho del cuerpo son copias en espejo: al fusionarlas quedan
    del revés y se ven oscuras, así que hay que dar vuelta los triángulos */
 if(o.matrixWorld.determinant()<0){
  var ix=g.getIndex();
  if(ix){var ar=ix.array,q;for(q=0;q+2<ar.length;q+=3){var tmp=ar[q];ar[q]=ar[q+2];ar[q+2]=tmp}ix.needsUpdate=true}
  else{var po=g.getAttribute("position"),no=g.getAttribute("normal"),pa=po.array,na=no&&no.array,q2,c;
   for(q2=0;q2+8<pa.length;q2+=9)for(c=0;c<3;c++){
    var t1=pa[q2+c];pa[q2+c]=pa[q2+6+c];pa[q2+6+c]=t1;
    if(na){var t2=na[q2+c];na[q2+c]=na[q2+6+c];na[q2+6+c]=t2}
   }
   po.needsUpdate=true;if(no)no.needsUpdate=true}
 }
 for(var at in g.attributes)if(at!=="position"&&at!=="normal")g.deleteAttribute(at);
 g.morphAttributes={};
 return g;
}
/* Agrupa por material las mallas que pueden fundirse. */
function gruposFundibles(){
 var grupos=[],idx=[];
 A3.sc.updateMatrixWorld(true);
 A3.sc.traverse(function(o){
  if(!o.isMesh||o.__fus||!o.visible)return;
  var m=o.material;
  if(m!==A3MAT.mus&&m!==A3MAT.hue)return;      /* los encendidos siguen sueltos */
  var k=idx.indexOf(m);
  if(k<0){k=idx.length;idx.push(m);grupos.push([])}
  grupos[k].push(o);
 });
 return {grupos:grupos,mats:idx};
}
function cierraGrupo(lista,mat,geos){
 var un=mergeGeometries(geos,false),j;
 for(j=0;j<geos.length;j++)geos[j].dispose();
 if(!un)return;
 /* __enFus dice que esta malla ya esta dentro de la fundida: esconderla no
    hace desaparecer nada. Los grupos de menos de 8 no se funden, y a esos
    no se les puede tocar la visibilidad. */
 for(j=0;j<lista.length;j++){lista[j].__visPrev=lista[j].visible;lista[j].visible=false;lista[j].__enFus=1}
 var f=new THREE.Mesh(un,mat);
 f.__fus=true;f.frustumCulled=false;
 A3.sc.add(f);A3.fusiones.push(f);
}
A3.fusiona=function(){
 if(!A3.ready)return;
 try{
  A3.desfusiona();
  var g=gruposFundibles(),i,j,geos;
  for(i=0;i<g.grupos.length;i++){
   var lista=g.grupos[i];
   if(lista.length<8)continue;
   geos=[];
   for(j=0;j<lista.length;j++)geos.push(preparaGeo(lista[j]));
   cierraGrupo(lista,g.mats[i],geos);
  }
 }catch(err){ try{A3.desfusiona()}catch(e3){} }
};
/* La misma fundida, pero por tandas de 10 ms para no congelar la pantalla.
   Medido: preparar las geometrias cuesta ~400 ms y mezclarlas ~110. De un
   tiron eran ~500 ms de pantalla quieta al abrir el visor; asi lo unico que
   queda de un tiron es la mezcla. */
A3.fusionaSuave=function(){
 if(!A3.ready||A3._fundiendo)return;
 /* La bandera se enciende DESPUES de desfusionar: desfusiona la apaga a
    proposito (asi corta una fundida a medias), y encenderla antes dejaba la
    fundida muerta al nacer, sin ruido ninguno. */
 try{ A3.desfusiona() }catch(e){ return }
 A3._fundiendo=1;
 var g,i=0,j=0,geos=[];
 try{ g=gruposFundibles() }catch(e2){ A3._fundiendo=0; return }
 function tanda(){
  if(!A3._fundiendo)return;              /* alguien pidio parar */
  var hasta=performance.now()+10;
  try{
   while(i<g.grupos.length){
    var lista=g.grupos[i];
    if(lista.length<8){i++;j=0;geos=[];continue}
    while(j<lista.length){
     geos.push(preparaGeo(lista[j])); j++;
     if(performance.now()>hasta)return void requestAnimationFrame(tanda);
    }
    cierraGrupo(lista,g.mats[i],geos);
    geos=[]; i++; j=0;
    return void requestAnimationFrame(tanda);   /* mezclar ya fue bastante */
   }
  }catch(e3){ try{A3.desfusiona()}catch(e4){} }
  A3._fundiendo=0;
  A3.draw();
 }
 requestAnimationFrame(tanda);
};/* se hace después de pintar, para que el toque se sienta instantáneo */
var _fusT=0;
A3.fusionaLuego=function(){
 clearTimeout(_fusT);
 _fusT=setTimeout(function(){A3.fusionaSuave()},40);
};
/* Encender musculos ya NO vuelve a fundir. Fundir las 706 mallas cuesta ~540
   ms medidos, y se hacia en cada toque: eso era medio segundo de pantalla
   congelada cada vez que tocabas un musculo.
   La malla fundida ya contiene el cuerpo entero, asi que basta con soltar
   encima las encendidas: se dibujan a la misma profundidad y, al ir despues,
   ganan. El polygonOffset de sus materiales las adelanta un pelo para que no
   peleen con la fundida en las curvas. */
A3.apply=function(){ if(!A3.ready)return;
 var sel=A3.sel,i,m,k,mat;
 if(!A3.fusiones.length&&!A3._fusPedida){
  /* la primera vez se funde todo el cuerpo neutro, y en diferido: fundir aqui
     mismo frenaria el primer cuadro del visor */
  A3._fusPedida=1;
  for(i=0;i<A3.M.length;i++)A3.M[i].material=A3MAT.mus;
  A3.fusionaLuego();
 }
 for(i=0;i<A3.M.length;i++){
  m=A3.M[i]; k=a3key(m.name); mat=null;
  if(sel&&k.replace(/(l|r)$/,'')===sel)mat=A3MAT.sel;
  else if(A3LIT.p.has(k))mat=A3MAT.pri;
  else if(A3LIT.s.has(k))mat=A3MAT.sec;
  if(mat){m.material=mat;m.visible=true}
  else{m.material=A3MAT.mus;m.visible=!m.__enFus}
 }};
A3.resize=function(){ if(!A3.ren)return;
 /* Se mide la caja donde ESTA el lienzo, no la del init. Como el mismo visor
    se usa en las dos pantallas, medir siempre #a3host dejaba a Cuerpo con el
    tamano de una caja escondida: 300x400 fijos. Por eso al maximizar Mover
    crecia y Cuerpo no. */
 var caja=A3.ren.domElement.parentNode||A3.host; if(!caja)return;
 var w=caja.clientWidth||300,h=caja.clientHeight||400;
 A3.ren.setSize(w,h,false); A3.cam.aspect=w/h; A3.cam.updateProjectionMatrix();};
A3.pide=function(){ if(A3._raf)return; A3._raf=requestAnimationFrame(function(){A3._raf=0;A3.draw()}) };
A3.draw=function(){ if(!A3.ready||!A3.ren)return;
 var cp=Math.cos(A3.pitch),x=Math.sin(A3.yaw)*cp,z=Math.cos(A3.yaw)*cp,y=Math.sin(A3.pitch);
 var ox=A3.cx||0;
 A3.cam.position.set(x*A3.dist+ox,y*A3.dist+A3.cy,z*A3.dist);
 A3.cam.lookAt(ox,A3.cy,0);
 A3.kl.position.set(x*3+1,2,z*3+1);
 A3.ren.render(A3.sc,A3.cam);};
A3.view=function(deg){A3.yaw=deg*Math.PI/180;A3.pitch=0.06;A3.draw()};

/* ---------- el escaner de entrada ----------
   Un anillo de luz que baja por el cuerpo encendiendo los musculos a su paso.
   Esta para que se entienda sin leer nada que el cuerpo se toca.

   Por que a mano y no con setEx: encender por grupos obliga a refundir las
   706 mallas en cada paso, y medimos que fundir cuesta ~370 ms. Aqui se
   desfunde UNA vez, se cambian materiales a mano (que es gratis) y se vuelve
   a fundir UNA sola vez al final, con el modelo ya quieto. */
A3.alturas=function(){
 if(A3._ys||!A3.ready)return;
 A3.sc.updateMatrixWorld(true);
 var c=new THREE.Vector3(),i,g,m;
 for(i=0;i<A3.M.length;i++){
  m=A3.M[i]; g=m.geometry; if(!g)continue;
  if(!g.boundingBox)g.computeBoundingBox();
  if(!g.boundingBox)continue;
  g.boundingBox.getCenter(c); c.applyMatrix4(m.matrixWorld); m.__y=c.y;
 }
 A3._ys=1;
};
A3.paraEscaner=function(){ A3._esc=0 };
A3.escaner=function(ms){
 if(!A3.ready||!A3.ren||A3._esc||A3.sel)return;
 try{ if(matchMedia("(prefers-reduced-motion: reduce)").matches)return }catch(e){}
 var caja=new THREE.Box3().setFromObject(A3.grp||A3.sc);
 var yTop=caja.max.y, alto=Math.max(.001,yTop-caja.min.y);
 if(!isFinite(alto))return;
 A3.alturas();
 var radio=Math.max(caja.max.x-caja.min.x,caja.max.z-caja.min.z)*.66;
 var ox=A3.cx||0;
 /* El recorrido se recorta a lo que la camara ve de verdad. Sin esto el aro
    arrancaba sobre la cabeza, fuera de cuadro, y el primer medio segundo del
    escaner no se veia: parecia que no pasaba nada. */
 var medio=(A3.dist||3)*Math.tan((A3.cam?A3.cam.fov:30)*Math.PI/360)*.80;
 var yIni=Math.min(yTop,(A3.cy||0)+medio);
 var yFin=Math.max(caja.min.y,(A3.cy||0)-medio);
 var paseo=Math.max(.001,yIni-yFin);

 /* El aro, su halo y un disco tenue. Aditivos y sin escribir profundidad:
    asi brillan sobre el cuerpo en vez de taparlo. */
 /* Nada de mezcla aditiva: el fondo del visor es claro en la mitad de los
    temas y sobre claro el aditivo no pinta nada. Color solido, sin mapeo de
    tonos (que apaga los colores vivos) y sin prueba de profundidad, para que
    el aro se vea entero por delante del cuerpo. */
 var MB=THREE.MeshBasicMaterial;
 var gr=new THREE.Group();
 var aro=new THREE.Mesh(new THREE.TorusGeometry(radio,radio*.016,6,72),
   new MB({color:0x12B8E6,transparent:true,opacity:1,depthWrite:false,depthTest:false,toneMapped:false}));
 /* Inclinado unos ocho grados a proposito: de perfil exacto un aro se ve
    como una raya. Asi se lee siempre como un circulo que rodea el cuerpo. */
 aro.rotation.x=Math.PI/2-.14; aro.renderOrder=20; gr.add(aro);
 var halo=new THREE.Mesh(new THREE.TorusGeometry(radio*1.02,radio*.07,6,48),
   new MB({color:0x67DAF5,transparent:true,opacity:.3,depthWrite:false,depthTest:false,toneMapped:false}));
 halo.rotation.x=Math.PI/2-.14; halo.renderOrder=19; gr.add(halo);
 /* El disco SI respeta la profundidad: el cuerpo lo tapa, y verlo asomar solo
    por fuera es lo que lo hace leer como un plano que atraviesa. */
 var disco=new THREE.Mesh(new THREE.RingGeometry(radio*.05,radio,40,1),
   new MB({color:0x3FC4EC,transparent:true,opacity:.17,depthWrite:false,
           side:THREE.DoubleSide,toneMapped:false}));
 disco.rotation.x=-Math.PI/2+.14; gr.add(disco);
 /* cuatro marcas en la circunferencia: lo que lo hace leer como instrumento
    y no como un aro suelto */
 var marcas=new THREE.Group(),i,a2,mk;
 for(i=0;i<4;i++){
  a2=i*Math.PI/2;
  mk=new THREE.Mesh(new THREE.BoxGeometry(radio*.13,radio*.018,radio*.018),
    new MB({color:0x0E9AC4,transparent:true,opacity:.95,depthWrite:false,depthTest:false,toneMapped:false}));
  mk.renderOrder=21;
  mk.position.set(Math.cos(a2)*radio*1.1,0,Math.sin(a2)*radio*1.1);
  mk.rotation.y=-a2; marcas.add(mk);
 }
 gr.add(marcas);
 gr.position.set(ox,yTop,0);
 A3.sc.add(gr);

 /* El cuerpo se queda FUNDIDO y solo se sueltan las mallas de la onda: se
    dibujan encima de la fundida, a la misma profundidad, y ganan. Desfundir
    las 706 para animarlas costaba 1281 llamadas de dibujo por cuadro y
    medimos 2 fps. Asi son ~60.
    Aqui NO se fuerza la fundida: quien llama espera a que termine la que va
    por tandas. Forzarla era medio segundo de pantalla quieta justo antes de
    una animacion, que es el peor momento posible. */
 var banda=alto*.05, estela=alto*.2, dur=ms||2600, t0=performance.now();
 gr.position.set(ox,yIni,0);
 var vivas=[], cuadro=0;
 A3._esc=1;
 (function paso(ahora){
  if(!A3._esc)return fin();
  var t=Math.min(1,(ahora-t0)/dur);
  var y=yIni-paseo*1.04*t, k, m2, d, nuevas=[];
  cuadro++;
  for(k=0;k<A3.M.length;k++){
   m2=A3.M[k]; if(m2.__y===undefined)continue;
   d=m2.__y-y;
   if(d<=-banda||d>=estela)continue;
   if(m2.__v0===undefined)m2.__v0=m2.visible;
   m2.material=(d<banda)?A3MAT.esc:A3MAT.escD;
   m2.visible=true; m2.__c=cuadro; nuevas.push(m2);
  }
  for(k=0;k<vivas.length;k++){ m2=vivas[k]; if(m2.__c!==cuadro)apaga(m2) }
  vivas=nuevas;
  gr.position.y=y;
  gr.rotation.y=t*2.1;                     /* gira despacio: se ve vivo */
  var f=Math.max(0,Math.min(1,Math.sin(Math.min(1,t*1.06)*Math.PI)*3));  /* entra y sale */
  aro.material.opacity=f; halo.material.opacity=.3*f;
  disco.material.opacity=.17*f; marcas.children.forEach(function(x){x.material.opacity=.95*f});
  A3.draw();
  if(t<1)requestAnimationFrame(paso); else fin();
 })(performance.now());

 function apaga(m2){
  m2.material=A3MAT.mus;
  m2.visible=(m2.__v0===undefined)?m2.visible:m2.__v0;
  m2.__v0=undefined;
 }
 function fin(){
  if(!A3._esc&&!gr.parent)return;          /* ya se limpio */
  A3._esc=0;
  for(var k=0;k<vivas.length;k++)apaga(vivas[k]);
  vivas=[];
  A3.sc.remove(gr);
  gr.traverse(function(o){ if(o.geometry)o.geometry.dispose(); if(o.material)o.material.dispose() });
  A3.draw();
 }
};
A3.center=function(){A3.yaw=0;A3.pitch=.06;A3.dist=A3.base||3;A3.cy=0;A3.cx=0;A3.draw()};
function a3drag(el){
 var dn=false,px=0,py=0,pd=0,moved=0,gira=false,acx=0,acy=0;
 function dist2(t){var a=t[0],b=t[1];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 /* mientras el dedo se mueve se dibuja a menos resolución: va fluido y no se nota */
 var finoT=0;
 function rapido(){
  if(!A3.ren||A3.ren.getPixelRatio()===A3.prRapido)return;
  A3.ren.setPixelRatio(A3.prRapido);A3.resize&&A3.resize();
 }
 function fino(){
  clearTimeout(finoT);
  finoT=setTimeout(function(){
   if(!A3.ren||A3.ren.getPixelRatio()===A3.prFino)return;
   A3.ren.setPixelRatio(A3.prFino);A3.resize&&A3.resize();A3.draw&&A3.draw();
  },170);
 }
 el.addEventListener("pointerdown",function(e){dn=true;moved=0;gira=false;acx=0;acy=0;px=e.clientX;py=e.clientY;rapido();clearTimeout(finoT);el.setPointerCapture&&el.setPointerCapture(e.pointerId)});
 el.addEventListener("pointermove",function(e){ if(!dn)return;
  var dx=e.clientX-px,dy=e.clientY-py; px=e.clientX;py=e.clientY; moved+=Math.abs(dx)+Math.abs(dy);
  if(document.body.classList.contains("panon")){
   A3.cy+=dy*(A3.dist/640); A3.cx=(A3.cx||0)-dx*(A3.dist/640); A3.pide(); return}
  if(e.pointerType==="touch"&&!gira){
   acx+=Math.abs(dx); acy+=Math.abs(dy);
   if(acx+acy<6)return;
   var libre=document.body.classList.contains("panon")||document.body.classList.contains("cufull")||document.getElementById("stage").classList.contains("full");
   if(!libre&&acy>acx){dn=false;return}   // va a desplazar la página, no a girar
   gira=true;
  }
  A3.yaw-=dx*0.009; A3.pitch=Math.max(-1.2,Math.min(1.2,A3.pitch+dy*0.006)); A3.pide()});
 el.addEventListener("pointerup",function(e){ if(dn&&moved<6)a3pick(e); dn=false; fino()});
 el.addEventListener("pointercancel",function(){dn=false;fino()});
 el.addEventListener("wheel",function(e){e.preventDefault();
  A3.dist=Math.max((A3.base||3)*0.14,Math.min((A3.base||3)*2.2,A3.dist*(1+(e.deltaY>0?.12:-.12))));A3.pide()},{passive:false});
 el.addEventListener("touchstart",function(e){if(e.touches.length===2){dn=false;pd=dist2(e.touches)}},{passive:true});
 el.addEventListener("touchmove",function(e){ if(e.touches.length!==2)return; e.preventDefault();
  rapido();
  var d=dist2(e.touches); if(pd>0){A3.dist=Math.max((A3.base||3)*0.14,Math.min((A3.base||3)*2.2,A3.dist*pd/d));A3.pide()} pd=d},{passive:false});
 el.addEventListener("touchend",function(){fino()},{passive:true});
}
/* ---------- controles del visor de Cuerpo ---------- */
(function(){
 var mv=document.getElementById("cuMove"),fu=document.getElementById("cuFull");
 if(!mv||!fu)return;
 /* la imagen manda: los botones se apagan solos */
 var wrap=document.querySelector(".a3cu"),tl=0;
 function vivo(){
  if(!wrap)return;
  wrap.classList.remove("limpio");
  clearTimeout(tl);tl=setTimeout(function(){wrap.classList.add("limpio")},2800);
 }
 if(wrap){
  wrap.addEventListener("pointerdown",vivo,{passive:true});
  wrap.addEventListener("touchstart",vivo,{passive:true});
  wrap.addEventListener("mousemove",vivo,{passive:true});
 }
 window.__vivoCuerpo=vivo;
 mv.addEventListener("click",function(){
  var on=document.body.classList.toggle("panon");
  mv.setAttribute("aria-pressed",on?"true":"false");
 });
 function redibuja(){
  setTimeout(function(){try{if(window.A3&&A3.ready){A3.resize();A3.draw()}}catch(e){}},70);
 }
 fu.addEventListener("click",function(){
  document.body.classList.toggle("cufull");
  fu.innerHTML=document.body.classList.contains("cufull")?"&#10005;":"&#9974;";
  redibuja();
 });
 /* Antes un doble toque sobre el cuerpo entraba y salia de pantalla completa.
    Suena comodo, pero girar el modelo con el dedo produce toques seguidos sin
    querer, asi que la pantalla saltaba sola mientras uno miraba un musculo.
    Agrandar se hace solo con el boton, que para eso esta. */
 addEventListener("keydown",function(e){
  if(e.key==="Escape"&&document.body.classList.contains("cufull"))fu.click();
 });
})();

var a3ray=null,a3v2=null;
function a3pick(e){ if(!A3.ready)return;
 a3ray=a3ray||new THREE.Raycaster(); a3v2=a3v2||new THREE.Vector2();
 var r=A3.ren.domElement.getBoundingClientRect();
 a3v2.x=((e.clientX-r.left)/r.width)*2-1; a3v2.y=-((e.clientY-r.top)/r.height)*2+1;
 a3ray.setFromCamera(a3v2,A3.cam);
 var _oc=[],_i;
 for(_i=0;_i<A3.M.length;_i++)if(!A3.M[_i].visible){A3.M[_i].visible=true;_oc.push(A3.M[_i])}
 var hit=a3ray.intersectObjects(A3.M,false);
 for(_i=0;_i<_oc.length;_i++)_oc[_i].visible=false;
 /* ojo: las fusionadas vuelven a esconderse arriba, no hay que tocarlas más */
 if(!hit.length){A3.marca(null);if(A3.onName)A3.onName("");return}
 var nom=a3nom(hit[0].object.name);
 A3.marca(a3key(hit[0].object.name));
 if(A3.onName)A3.onName(nom);
 /* Tocar el modelo encendia el musculo pero abajo seguia marcado otro chip,
    asi que la ficha de texto no correspondia con lo que estaba encendido. */
 try{
  var kk=a3key(hit[0].object.name).replace(/(l|r)$/,""),g;
  for(g in A3DE){
   if(A3DE[g].some(function(n){return a3key(n)===kk})){
    var bs=document.querySelectorAll("#mchips button"),i;
    for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.k===g?"true":"false");
    break;
   }
  }
 }catch(e){}
}
/* enciende el músculo tocado, los dos lados, con un brillo que sube y baja */
A3.marca=function(k){
 if(!A3.ready)return;
 A3.sel = k ? a3key(k).replace(/(l|r)$/,'') : null;
 A3.apply();
 if(A3._pulso)cancelAnimationFrame(A3._pulso);
 if(!A3.sel){A3.pide();return}
 var t0=performance.now();
 (function late(){
   var t=(performance.now()-t0)/1000;
   A3MAT.sel.emissiveIntensity=0.40+0.30*Math.sin(t*4.2);
   A3.draw();
   if(t<2.6)A3._pulso=requestAnimationFrame(late);
   else{A3MAT.sel.emissiveIntensity=0.5;A3.draw();A3._pulso=0}
 })();
};

export function loadChar(id,done){
 if(!hayTres()){ cargaTres().then(function(ok){ if(ok)loadChar(id,done) }); return; }
 aseguraEscena();   /* sin escena no hay donde poner el personaje */
 var c=CHARS[0],i;for(i=0;i<CHARS.length;i++)if(CHARS[i][0]===id)c=CHARS[i];
 import(c[2]).then(function(mod){
  var _gl=new GLTFLoader(); _gl.setMeshoptDecoder(MeshoptDecoder);
  _gl.parse(b64buf(mod.default),"",function(g){
   if(MODEL)scene.remove(MODEL);
   MODEL=g.scene;BONE={};MATS=[];
   MODEL.traverse(function(o){
    if(o.isBone){var n=o.name.replace(/^mixamorig\d*:?/,"").replace(/_\d+$/,"");if(!BONE[n])BONE[n]=o}
    if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
     (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){MATS.push(m);m.roughness=0.72;m.metalness=0.03})}});
   MODEL.updateMatrixWorld(true);
   var bb=new THREE.Box3().setFromObject(MODEL),h=bb.max.y-bb.min.y;
   if(h>1)MODEL.scale.setScalar(170/h);
   scene.add(MODEL);applyStyle();
   REST={};RESTHIP=null;snapshot();
   ready=true;
   try{window.__ready3d=true}catch(e){}
   onReady.forEach(function(f){f()});onReady=[];
   if(done)done();
  },function(e){console.error("personaje",e)});
 });
}
/* El personaje ya no se baja al abrir la app: lo pide arranca3D(), o sea la
   primera vez que hace falta un visor. Eran 480 KB mas que bajaba todo el
   mundo aunque no abriera Mover ni Cuerpo. */
export function applyStyle(){
 MATS.forEach(function(m){
  var joint=(m.name||"").indexOf("Joints")>=0;
  if(STYLE==="holo"){m.color.set(C_HOLO);m.wireframe=true;m.emissive.set(C_HOLO);m.emissiveIntensity=0.5;m.transparent=true;m.opacity=0.9}
  else{m.wireframe=false;m.transparent=false;m.opacity=1;m.emissive.set("#000000");
   m.color.set(m.map?"#ffffff":(joint?C_JOINT:C_SKIN))}
  m.needsUpdate=true});
}

/* ---------- posado por huesos ---------- */
/* _a, _b, _q, _pq, _wq: se asignan en arranca3D() */
function aim(bn,ch,d){
 var bone=BONE[bn],child=BONE[ch]; if(!bone||!child)return;
 bone.updateMatrixWorld(true);child.updateMatrixWorld(true);
 _a.setFromMatrixPosition(bone.matrixWorld);_b.setFromMatrixPosition(child.matrixWorld);
 var cur=_b.sub(_a); if(cur.lengthSq()<1e-8)return; cur.normalize();
 _q.setFromUnitVectors(cur,d); bone.getWorldQuaternion(_wq);
 var tq=_q.clone().multiply(_wq); bone.parent.getWorldQuaternion(_pq);
 bone.quaternion.copy(_pq.invert().multiply(tq)); bone.updateMatrixWorld(true);
}
/* --- cinemática inversa: fijo dónde va la mano y el codo cae donde debe --- */
/* _S, _E, _H: se asignan en arranca3D() */
/* ---------- limites articulares ----------
   Rangos de goniometria clinica (AAOS / Physiopedia). El dato que importa
   aqui no es cuanto flexionan, sino que su EXTENSION es cero: ni la rodilla
   ni el codo doblan hacia el otro lado. El solucionador no sabia eso y por
   eso aparecian brazos y piernas quebrados al reves.
     rodilla  flexion 150, extension 0
     codo     flexion 140, extension 0
   Tambien se limita cuanto pueden cerrarse: una rodilla no se dobla 170. */
var FLEX_MAX={pierna:150, brazo:140};
function ik2(up,lo,end,target,pole,flexMax){
 var A=BONE[up],B=BONE[lo],C=BONE[end];
 if(!A||!B||!C)return;
 A.getWorldPosition(_S);B.getWorldPosition(_E);C.getWorldPosition(_H);
 var a=_S.distanceTo(_E), b=_E.distanceTo(_H);
 _U.subVectors(target,_S); var d=_U.length();
 if(d<1e-4||a<1e-4||b<1e-4)return;
 _U.divideScalar(d);
 /* Tope de cierre: si la mano o el pie se pide tan cerca que la articulacion
    tendria que doblarse mas de lo humano, se aleja el objetivo hasta el
    maximo real. Antes el unico tope era geometrico (|a-b|), que permite
    cerrar casi 180 grados: de ahi los codos plegados sobre si mismos. */
 if(flexMax){
  var th=(180-flexMax)*RAD;                    /* angulo interno minimo */
  var dMin=Math.sqrt(Math.max(0,a*a+b*b-2*a*b*Math.cos(th)));
  if(d<dMin)d=dMin;
 }
 d=Math.max(Math.abs(a-b)+0.6, Math.min(a+b-0.6, d));
 var c=(a*a+d*d-b*b)/(2*a*d); c=Math.max(-1,Math.min(1,c));
 var ang=Math.acos(c);
 _V.copy(pole); _V.addScaledVector(_U,-_V.dot(_U));
 if(_V.lengthSq()<1e-6){_V.set(0,0,1);_V.addScaledVector(_U,-_V.dot(_U))}
 _V.normalize();
 _E2.copy(_S).addScaledVector(_U,a*Math.cos(ang)).addScaledVector(_V,a*Math.sin(ang));
 aim(up,lo,_D.subVectors(_E2,_S).normalize());
 B.getWorldPosition(_E);
 aim(lo,end,_D.subVectors(target,_E).normalize());
}
var REST={},RESTHIP=null;
/* ---------- apoyar en el suelo de verdad ----------
   Box3.setFromObject sobre una malla con esqueleto devuelve la caja del
   modelo EN REPOSO, no la de la pose: three.js no recalcula la deformacion
   del skinning al armar esa caja. Por eso al agacharse, tumbarse o hacer una
   plancha el cuerpo quedaba flotando o medio hundido. Y como la sombra si se
   calcula con la geometria real, caia en otro sitio: de ahi que sombra y
   cuerpo no coincidieran.
   La solucion esta justo debajo: medir la malla ya deformada. */
/* ---------- el punto mas bajo DE VERDAD ----------
   Los huesos no sirven para esto: van en el centro de la articulacion y cada
   uno esta a una distancia distinta de la piel. El tobillo esta a 3 cm de la
   suela, pero el antebrazo apoyado en una plancha esta a otra cosa, asi que
   un margen unico no puede valer para las dos poses.
   Lo unico que no miente es la malla ya deformada. three.js no la recalcula
   sola, pero si deja pedir vertice por vertice como queda despues del
   skinning. Se muestrean unos cientos por malla, que es de sobra para saber
   donde apoya y no cuesta nada: esto corre una vez por cambio de pose, no
   por fotograma. */
/* _sv: se asignan en arranca3D() */
export var APOYO={y:0,cx:0,cz:0,r:30};
function suelaReal(){
 if(!MODEL)return null;
 var min=Infinity, pts=[];
 MODEL.traverse(function(o){
  if(!o.isSkinnedMesh||!o.geometry||!o.geometry.attributes||!o.geometry.attributes.position)return;
  var pos=o.geometry.attributes.position;
  var paso=Math.max(1,Math.floor(pos.count/700));
  for(var i=0;i<pos.count;i+=paso){
   _sv.fromBufferAttribute(pos,i);
   if(o.applyBoneTransform)o.applyBoneTransform(i,_sv);
   else if(o.boneTransform)o.boneTransform(i,_sv);
   o.localToWorld(_sv);
   if(_sv.y<min)min=_sv.y;
   pts.push(_sv.x,_sv.y,_sv.z);
  }
 });
 if(min===Infinity)return null;
 /* De todos los puntos muestreados, los que estan a menos de 18 de lo mas
    bajo son los que de verdad tocan el suelo: pies de pie, antebrazos y pies
    en una plancha, espalda tumbado. Su centro y su extension dicen donde va
    la sombra de contacto y de que tamano. */
 var sx=0,sz=0,n=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(var k=0;k<pts.length;k+=3){
  if(pts[k+1]-min>18)continue;
  sx+=pts[k];sz+=pts[k+2];n++;
  if(pts[k]<x0)x0=pts[k]; if(pts[k]>x1)x1=pts[k];
  if(pts[k+2]<z0)z0=pts[k+2]; if(pts[k+2]>z1)z1=pts[k+2];
 }
 if(n){
  APOYO.cx=sx/n; APOYO.cz=sz/n;
  APOYO.r=Math.max(16,Math.min(90,Math.max(x1-x0,z1-z0)*0.62));
 }
 APOYO.y=min;
 return min;
}
export function snapshot(){
 for(var n in BONE)REST[n]=BONE[n].quaternion.clone();
 if(BONE.Hips)RESTHIP=BONE.Hips.position.clone();
}
function grip(im){
 var on=(im==="bar"||im==="barf"||im==="barback"||im==="db"||im==="ct"||im==="cl");
 if(!on)return;
 ["Left","Right"].forEach(function(sd){var sg=(sd==="Left")?1:-1;
  ["HandIndex","HandMiddle","HandRing","HandPinky"].forEach(function(f){
   for(var i=1;i<=3;i++){var b=BONE[sd+f+i];if(b)b.rotation.z+=sg*(i===1?0.55:0.75)}});
  for(var t=1;t<=3;t++){var tb=BONE[sd+"HandThumb"+t];if(tb)tb.rotation.y+=sg*0.3}});
}
function reset(){for(var n in REST)if(BONE[n])BONE[n].quaternion.copy(REST[n]);
 if(RESTHIP&&BONE.Hips)BONE.Hips.position.copy(RESTHIP);
 if(MODEL)MODEL.updateMatrixWorld(true)}
function dirOf(p,a,side){return p.plane==="f"
 ? new THREE.Vector3(Math.cos(a*RAD)*side,Math.sin(a*RAD),0)
 : new THREE.Vector3(0,Math.sin(a*RAD),Math.cos(a*RAD))}
/* POLE_ARM, POLE_KNEE: se asignan en arranca3D() */
/* Puesta la pierna, el pie se quedaba con la orientacion que le tocara por
   herencia del hueso de arriba. En cuanto la rodilla se doblaba mucho la
   punta se metia hacia dentro o se clavaba en el suelo, y una rodilla no se
   articula asi. Un tobillo de verdad compensa y mantiene la planta plana.
   El recorrido del tobillo son unos 20 grados de dorsiflexion y 40 de
   flexion plantar, asi que la correccion se queda dentro de eso: si hiciera
   falta mas, el pie se queda como pueda, que es lo que pasa de verdad.
   El eje local del pie no apunta igual en todos los esqueletos, asi que en
   vez de adivinar el signo se prueba y se comprueba si quedo mas plano. */
function nivelaPie(fn,tn){
 var F=BONE[fn], T=BONE[tn]; if(!F||!T)return;
 var _a=new THREE.Vector3(), _b=new THREE.Vector3();
 function incl(){
  F.getWorldPosition(_a); T.getWorldPosition(_b);
  var dx=_b.x-_a.x, dy=_b.y-_a.y, dz=_b.z-_a.z;
  var L=Math.sqrt(dx*dx+dz*dz);
  return (L<0.001)?0:Math.atan2(dy,L);
 }
 var e0=incl();
 var corr=Math.max(-40*RAD,Math.min(20*RAD,-e0));
 if(Math.abs(corr)<0.5*RAD)return;
 F.rotation.x+=corr; MODEL.updateMatrixWorld(true);
 if(Math.abs(incl())>Math.abs(e0)){
  F.rotation.x-=2*corr; MODEL.updateMatrixWorld(true);
  if(Math.abs(incl())>Math.abs(e0)){F.rotation.x+=corr; MODEL.updateMatrixWorld(true)}
 }
}
function nivelaPies(modo){
 if(!modo||modo==="no")return;
 if(modo==="amb"||modo==="L")nivelaPie("LeftFoot","LeftToeBase");
 if(modo==="amb"||modo==="R")nivelaPie("RightFoot","RightToeBase");
}
function V3(x,y,z){return new THREE.Vector3(x,y,z)}
export function pose(p){
 if(!MODEL)return;
 reset();
 MODEL.rotation.set(0,0,0); MODEL.position.set(0,0,0);
 var r=p.root||"stand";
 MODEL.rotation.x=(r==="lie")?-Math.PI/2:((r==="prone")?Math.PI/2:0);
 /* Una flexion no se podia hacer. Boca abajo el cuerpo queda plano contra el
    suelo y despues se apoya ahi, asi que subir y bajar era imposible: el
    torso siempre terminaba a la misma altura y el movimiento se quedaba en
    los brazos. Faltaba la inclinacion.
    Arriba de una flexion el cuerpo es una linea recta de los pies a los
    hombros, con los hombros a unos 40 sobre el suelo y un cuerpo de 175 de
    largo: eso son unos 13 grados. Abajo, con el pecho casi tocando, son 4.
    Con eso el cuerpo sube y baja de verdad, apoyado en manos y punta de pie. */
 if(p.tilt)MODEL.rotation.x-=(r==="lie"?-1:1)*p.tilt*RAD;
 var fz=p.face?-1:1; if(p.face)MODEL.rotation.y=Math.PI;
 MODEL.updateMatrixWorld(true);
 var bx=new THREE.Box3().setFromObject(MODEL);
 MODEL.position.y-=bx.min.y;
 MODEL.position.x=RK.visible?RACKX:0;
 MODEL.updateMatrixWorld(true);
 var ox=MODEL.position.x;
 var FL=new THREE.Vector3(),FR=new THREE.Vector3();
 if(BONE.LeftFoot)BONE.LeftFoot.getWorldPosition(FL);
 if(BONE.RightFoot)BONE.RightFoot.getWorldPosition(FR);
 /* La columna dorso-lumbar flexiona unos 45-50 grados en total y extiende
    unos 25. Repartido entre tres vertebras del esqueleto, el tope por hueso
    sale de ahi. Antes no habia tope y el tronco podia plegarse entero. */
 if(p.ln){
  var porHueso=Math.max(-25/3, Math.min(48/3, p.ln/3))*RAD;
  ["Spine","Spine1","Spine2"].forEach(function(n){if(BONE[n])BONE[n].rotation.x+=porHueso});
 }
 if(p.sy&&BONE.LeftShoulder&&BONE.RightShoulder){
  BONE.LeftShoulder.rotation.z-=p.sy*RAD;BONE.RightShoulder.rotation.z+=p.sy*RAD}
 if(p.dy&&BONE.Hips)BONE.Hips.position.y-=p.dy/(MODEL.scale.y||1);
 /* Un puente de gluteo sube la cadera dejando quietos los hombros y los pies.
    Con dy no se puede: dy corre la cadera a lo largo del cuerpo, y tendido
    eso es horizontal, no hacia arriba. Esto la sube hacia arriba de verdad,
    en el mundo, y como va ANTES de la cinematica los pies y las manos se
    quedan donde estan y son las piernas y los brazos los que se acomodan,
    que es justo lo que hace el cuerpo. La extension de cadera da unos 20 o
    30 grados, asi que el tope de 26 deja el recorrido entero sin pasarse. */
 if(p.hipW&&BONE.Hips&&BONE.Hips.parent){
  /* nombres propios y no _pq/_ps: con el mismo nombre que los compartidos de
     escena.js, el de aqui los tapaba y la revision de arquitectura creia que
     el archivo entero los tenia, asi que no vio que faltaba importarlos. */
  var qCad=new THREE.Quaternion(), escCad=new THREE.Vector3();
  BONE.Hips.parent.getWorldQuaternion(qCad); qCad.invert();
  BONE.Hips.parent.getWorldScale(escCad);
  var _hd=new THREE.Vector3(0,Math.max(-26,Math.min(26,p.hipW)),0).applyQuaternion(qCad);
  BONE.Hips.position.x+=_hd.x/(escCad.x||1);
  BONE.Hips.position.y+=_hd.y/(escCad.y||1);
  BONE.Hips.position.z+=_hd.z/(escCad.z||1);
 }
 MODEL.updateMatrixWorld(true);
 if(p.fy!=null){
  /* Antes los dos pies iban al mismo sitio, asi que una marcha levantaba las
     dos piernas a la vez y el cuerpo se hundia para compensar. Cualquier
     movimiento de una sola pierna -marcha, escalador, puente a una pierna-
     necesita poder mover un pie sin mover el otro. */
  var fyL=(p.fyL!=null)?p.fyL:p.fy, fyR=(p.fyR!=null)?p.fyR:p.fy;
  var fzL=(p.fzL!=null)?p.fzL:(p.fz||0), fzR=(p.fzR!=null)?p.fzR:(p.fz||0);
  /* La rodilla apuntaba siempre hacia +Z. De pie eso es "hacia adelante" y
     esta bien, pero tendido el cuerpo va a lo largo de ese mismo eje, asi
     que la rodilla terminaba apuntando hacia los pies: una rodilla no se
     dobla en esa direccion. Tumbado tiene que apuntar hacia arriba. */
  var PK=p.polek?V3(p.polek[0],p.polek[1],p.polek[2]):POLE_KNEE;
  ik2("LeftUpLeg","LeftLeg","LeftFoot",V3(ox+(p.fx||12),fyL,fzL*fz),PK,FLEX_MAX.pierna);
  ik2("RightUpLeg","RightLeg","RightFoot",V3(ox-(p.fx||12),fyR,fzR*fz),PK,FLEX_MAX.pierna);
 }else if(r==="stand"){
  if(p.flz)FL.z+=p.flz; if(p.frz)FR.z+=p.frz;
  ik2("LeftUpLeg","LeftLeg","LeftFoot",FL,POLE_KNEE,FLEX_MAX.pierna);
  ik2("RightUpLeg","RightLeg","RightFoot",FR,POLE_KNEE,FLEX_MAX.pierna);
 }
 /* De pie la planta va plana por defecto; tumbado o boca abajo solo donde
    la pose lo pida, porque en una plancha la punta va clavada en el suelo
    a proposito y nivelarla seria estropearla. */
 if(!p.pf)nivelaPies(p.plano||((r==="stand")?"amb":"no"));
 /* Una elevacion de talones no se puede hacer subiendo la cadera: la
    cinematica inversa devuelve los pies a su sitio y el cuerpo vuelve abajo.
    Lo que pasa de verdad es que el tobillo gira y el cuerpo sube apoyado en
    la punta. El recorrido normal de esa flexion plantar es de unos 40 grados
    (valores de goniometria clinica), asi que 32 es un talon bien subido sin
    forzar. Al apoyar, la punta queda en el suelo y el resto sube solo. */
 if(p.pf){
  var g=Math.max(-40,Math.min(40,p.pf))*RAD, pies=["LeftFoot","RightFoot"];
  pies.forEach(function(n){if(BONE[n])BONE[n].rotation.x+=g});
  MODEL.updateMatrixWorld(true);
  /* El eje local del pie no apunta igual en todos los esqueletos, y adivinar
     el signo es como tirar una moneda. Mejor comprobarlo: en una elevacion de
     talones el tobillo tiene que quedar POR ENCIMA de la punta. Si salio al
     reves, se gira al otro lado y listo. Asi esto sigue funcionando aunque
     manana se cambie el modelo por otro con el esqueleto distinto. */
  var pt=new THREE.Vector3(), tb=new THREE.Vector3();
  if(BONE.LeftToeBase&&BONE.LeftFoot){
   BONE.LeftToeBase.getWorldPosition(pt); BONE.LeftFoot.getWorldPosition(tb);
   if(tb.y-pt.y<5){
    pies.forEach(function(n){if(BONE[n])BONE[n].rotation.x-=2*g});
    MODEL.updateMatrixWorld(true);
   }
  }
 }
 var e0=p.ep||[0.2,-1,-0.25];
 ik2("LeftArm","LeftForeArm","LeftHand",V3(ox+p.hx,p.hy,p.hz*fz),V3(e0[0],e0[1],e0[2]*fz),FLEX_MAX.brazo);
 ik2("RightArm","RightForeArm","RightHand",V3(ox-p.hx,p.hy,p.hz*fz),V3(-e0[0],e0[1],e0[2]*fz),FLEX_MAX.brazo);
 grip(p.im);
 MODEL.updateMatrixWorld(true);
 if(r==="hang"&&BONE.LeftHand){var hp=new THREE.Vector3();BONE.LeftHand.getWorldPosition(hp);
  MODEL.position.y+=(p.hy-hp.y)}
 else{
  var b2=new THREE.Box3().setFromObject(MODEL);
  MODEL.position.y-=b2.min.y;
  MODEL.updateMatrixWorld(true);
  /* La caja deja al cuerpo cerca; los huesos lo dejan donde va. El margen se
     aprende la primera vez, de pie, que es la unica pose donde la caja y la
     realidad coinciden. */
  var suela=suelaReal();
  if(suela!==null&&Math.abs(suela)>0.3){
   MODEL.position.y-=suela;
   MODEL.updateMatrixWorld(true);
   suelaReal();            /* otra pasada: ya apoyado, el centro es el bueno */
  }
  ponContacto();
 }
 MODEL.updateMatrixWorld(true);
 placeImp(p);
 ponSilla(p);
 try{if(window.__probe){var o={},ns=["Hips","LeftArm","LeftForeArm","LeftHand","LeftUpLeg","LeftLeg","LeftFoot","RightFoot","RightLeg","Spine2","Head"];
  ns.forEach(function(n){var v=new THREE.Vector3();if(BONE[n]){BONE[n].getWorldPosition(v);
   o[n]=[Math.round(v.x),Math.round(v.y),Math.round(v.z)]}else o[n]="FALTA"});
  o.suela=(function(){var x=suelaReal();return x===null?null:+x.toFixed(2)})();
  o.posY=+MODEL.position.y.toFixed(2);
  o.root=p.root||"stand";   /* lo usa pruebas/poses.mjs para saber que esperar */
  var _fr=new THREE.Vector3(0,0,1).applyQuaternion(MODEL.quaternion);
  o.pecho=[+_fr.x.toFixed(2),+_fr.y.toFixed(2),+_fr.z.toFixed(2)];
  o.scale=+(MODEL.scale.y.toFixed(3));o.target=[Math.round(p.hx),Math.round(p.hy),Math.round(p.hz)];
  var bb=new THREE.Box3().setFromObject(MODEL);o.bbox=[Math.round(bb.min.y),Math.round(bb.max.y)];
  window.__probe=o}}catch(e){window.__probe={err:String(e)}}
}

/* MPOS se mudo a datos/musculos.js */
/* _v: se asignan en arranca3D() */
export function glow(list){
 var n=0;
 (list||[]).forEach(function(k){(MPOS[k]||[]).forEach(function(o){
  var bn=BONE[o[0]]; if(!bn||n>=GLOW.length)return;
  bn.getWorldPosition(_v);
  var g=GLOW[n++]; g.position.set(_v.x+o[1],_v.y+o[2],_v.z+o[3]);
  g.scale.setScalar(k==="hombro"?21:24); g.material.opacity=0.72; g.visible=false})});
 for(;n<GLOW.length;n++)GLOW[n].visible=false;
}
function palm(side){
 var h=BONE[side+"Hand"],m=BONE[side+"HandMiddle1"]||BONE[side+"HandIndex1"];
 var v=new THREE.Vector3(); if(!h)return v;
 if(m){var a=new THREE.Vector3(),b=new THREE.Vector3();
  h.getWorldPosition(a);m.getWorldPosition(b);
  return v.copy(a).lerp(b,1.3)}
 h.getWorldPosition(v);return v;
}
/* _pL, _pR, _pM: se asignan en arranca3D() */
function placeImp(p){
 BAR.visible=false;DB[0].visible=false;DB[1].visible=false;
 LIGA.visible=false;LIGAP.visible=false;LATB.visible=false;MANI.visible=false;
 if(RKP.live)RKP.live.visible=false;
 if(RKP.car)RKP.car.position.y=0;
 if(!BONE.LeftHand||!BONE.RightHand)return;
 _pL.copy(palm("Left"));_pR.copy(palm("Right"));
 _pM.copy(_pL).add(_pR).multiplyScalar(0.5);
 if(p.im==="barback"){BAR.visible=true;var nk=new THREE.Vector3();
  (BONE.Neck||BONE.Spine2).getWorldPosition(nk);nk.z-=7;nk.y-=2;BAR.position.copy(nk)}
 else if(p.im==="bar"||p.im==="barf"){BAR.visible=true;BAR.position.copy(_pM)}
 else if(p.im==="db"){DB[0].visible=DB[1].visible=true;DB[0].position.copy(_pL);DB[1].position.copy(_pR)}
 else if(p.im==="ct"){
  LATB.visible=true;LATB.position.copy(_pM);
  if(RK.visible)cableTo(_pM,false,p.pull==null?0.5:p.pull);
 }
 else if(p.im==="cl"){
  MANI.visible=true;MANI.position.copy(_pM);
  if(RK.visible)cableTo(_pM,true,p.pull==null?0.5:p.pull);
 }
 else if(p.im==="liga"){ tenderLiga(_pL,_pR) }
 else if(p.im==="ligap"){ aroLiga() }
}

/* ---------- visores ---------- */
export function Viewer(host){
 var self=this; self.host=host; self.yaw=-26*RAD; self.pitch=0.10; self.zoom=1; self.px=0; self.py=0;
 self.pose=null; self.hot=[]; self.rack=null;
 self.resize=function(){if(!attach(self))return;var w=host.clientWidth||330,h=host.clientHeight||420;
  ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
 self.draw=function(){if(!attach(self))return;
  if(!ready){onReady.push(function(){self.draw()});return}
  if(!self.pose)return;
  rackUse(self.rack); pose(self.pose); glow(STYLE==="anat"?Object.keys(MPOS):self.hot);
  var rt2=(self.pose.root||"stand");
  var tgt=new THREE.Vector3(self.px,((rt2==="lie"||rt2==="prone")?26:(self.rack?114:((rt2==="hang")?120:98)))+self.py,0);
  var ech=(rt2==="lie"||rt2==="prone");
  /* Acostado, el cuerpo mide casi dos metros y la c\u00e1mara apuntaba siempre al
     mismo punto fijo. Como la postura mueve manos y pies, el centro real del
     cuerpo se corre, y lo que sobraba se sal\u00eda del cuadro: por eso asomaban
     los pies por el borde. Ahora la mira va al centro de la caja que ocupa el
     modelo y la distancia sale de su diagonal y del ancho real del visor.
     Solo aleja, nunca acerca, para no cambiar las poses que ya se ve\u00edan bien. */
  var base=(ech?505:(self.rack?700:430));
  if(ech){
   try{
    var bb=new THREE.Box3().setFromObject(MODEL);
    var c=bb.getCenter(new THREE.Vector3()), sz=bb.getSize(new THREE.Vector3());
    tgt.set(c.x+self.px, c.y+self.py, c.z);
    var vf=cam.fov*RAD, hf=2*Math.atan(Math.tan(vf/2)*(cam.aspect||0.86));
    var ancho=Math.sqrt(sz.x*sz.x+sz.z*sz.z);
    var dh=(ancho/2)/Math.tan(hf/2), dv=(sz.y/2)/Math.tan(vf/2);
    base=Math.max(base, Math.max(dh,dv)*1.16);
   }catch(e){}
  }
  var d=base/(self.zoom||1);
  cam.position.set(tgt.x+Math.sin(self.yaw)*d*Math.cos(self.pitch),tgt.y+Math.sin(self.pitch)*d+18,tgt.z+Math.cos(self.yaw)*d*Math.cos(self.pitch));
  cam.lookAt(tgt); key.target.position.copy(tgt);
  var w=host.clientWidth||330,h=host.clientHeight||420;
  if(ren.domElement.width!==Math.round(w*ren.getPixelRatio())){ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  ren.render(scene,cam)};
 self.setView=function(deg){self.yaw=deg*RAD;self.pitch=0.10};
 self.setZoom=function(z){self.zoom=Math.max(0.55,Math.min(3.4,z))};
 self.pan=function(dx,dy){self.px=Math.max(-200,Math.min(200,self.px+dx));
  self.py=Math.max(-140,Math.min(200,self.py+dy))};
 self.home=function(){self.px=0;self.py=0;self.zoom=1};
}
/* Unica puerta de entrada al visor: resize() y draw() pasan las dos por aqui
   antes de tocar nada. Devuelve false mientras three.js no haya llegado, y en
   ese caso lo pide y reintenta el dibujo cuando este. Quien la llama tiene que
   cortar si devuelve false. */
export function attach(v){
 if(!hayTres()){
  cargaTres().then(function(ok){ if(ok){try{v.resize();v.draw()}catch(e){}} });
  return false;
 }
 arranca3D();
 try{window.ACTIVE=v}catch(e){}if(ENGhost!==v.host){v.host.insertBefore(cv,v.host.firstChild);ENGhost=v.host;
 var w=v.host.clientWidth||330,h=v.host.clientHeight||420;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
 ACTIVE=v;
 return true;}
export var ENGhost=null,ACTIVE=null;
export var PANMODE=false;
(function(){var drag=false,px=0,py=0,pinch=0,z0=1;
 function gap(t){var a=t[0],b=t[1];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 cv.addEventListener("touchstart",function(e){
  if(e.touches.length===2&&ACTIVE){pinch=gap(e.touches);z0=ACTIVE.zoom||1;drag=false;e.preventDefault()}},{passive:false});
 cv.addEventListener("touchmove",function(e){
  if(e.touches.length===2&&pinch&&ACTIVE){e.preventDefault();
   ACTIVE.setZoom(z0*gap(e.touches)/pinch);ACTIVE.draw()}},{passive:false});
 cv.addEventListener("touchend",function(e){if(e.touches.length<2)pinch=0});
 cv.addEventListener("wheel",function(e){if(!ACTIVE)return;e.preventDefault();
  ACTIVE.setZoom((ACTIVE.zoom||1)*(e.deltaY<0?1.12:0.89));ACTIVE.draw()},{passive:false});
 cv.addEventListener("dblclick",function(){if(ACTIVE){ACTIVE.home();ACTIVE.draw()}});
 var vgira=false,vax=0,vay=0;
 cv.addEventListener("pointerdown",function(e){if(pinch)return;drag=true;vgira=false;vax=0;vay=0;px=e.clientX;py=e.clientY;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener("pointermove",function(e){if(!drag||!ACTIVE||pinch)return;
  if(e.pointerType==="touch"&&!vgira){
   vax+=Math.abs(e.clientX-px); vay+=Math.abs(e.clientY-py);
   if(vax+vay<9){px=e.clientX;py=e.clientY;return}
   var libre=PANMODE||document.getElementById("stage").classList.contains("full");
   if(!libre&&vay>vax){drag=false;return}
   vgira=true;
  }
  if(PANMODE){var k=0.6/(ACTIVE.zoom||1);ACTIVE.pan(-(e.clientX-px)*k,(e.clientY-py)*k)}
  else{ACTIVE.yaw-=(e.clientX-px)*0.009;
   ACTIVE.pitch=Math.max(-1.2,Math.min(1.2,ACTIVE.pitch+(e.clientY-py)*0.005))}
  px=e.clientX;py=e.clientY;ACTIVE.draw()});
 function end(){drag=false}
 cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
 window.addEventListener("resize",function(){if(ACTIVE)ACTIVE.resize(),ACTIVE.draw()});
})();
/* ---------- los controles se esconden solos ---------- */
(function(){
 var st=document.getElementById("stage"),t=0;
 if(!st)return;
 function muestra(){
  st.classList.remove("limpio");
  clearTimeout(t);
  t=setTimeout(function(){st.classList.add("limpio")},2800);
 }
 st.addEventListener("pointerdown",muestra,{passive:true});
 st.addEventListener("touchstart",muestra,{passive:true});
 st.addEventListener("mousemove",muestra,{passive:true});
 window.__muestraCtrl=muestra;
 muestra();
})();

export function views(el,vw){
 [["Frente",0],["3/4",-26],["Lado",-90],["Espalda",180]].forEach(function(o){
  var b=document.createElement("button");b.type="button";b.textContent=o[0];b.dataset.deg=o[1];
  b.setAttribute("aria-pressed",o[1]===-26?"true":"false");
  b.addEventListener("click",function(){var all=el.querySelectorAll("button");
   for(var j=0;j<all.length;j++)all[j].setAttribute("aria-pressed","false");
   b.setAttribute("aria-pressed","true");vw.setView(o[1]);vw.draw()});
  el.appendChild(b)});
 vw.setView=function(deg){var all=el.querySelectorAll("button");
  for(var j=0;j<all.length;j++)all[j].setAttribute("aria-pressed",(+all[j].dataset.deg===deg)?"true":"false");
  vw.yaw=deg*RAD;vw.pitch=0.10};
}
export function styleRow(el,on){
 [["atleta","Atleta"],["holo","Holograma"]].forEach(function(o){
  var b=document.createElement("button");b.type="button";b.textContent=o[1];b.dataset.st=o[0];
  b.setAttribute("aria-pressed",STYLE===o[0]?"true":"false");
  b.addEventListener("click",function(){STYLE=o[0];applyStyle();
   var all=document.querySelectorAll("[data-st]");
   for(var j=0;j<all.length;j++)all[j].setAttribute("aria-pressed",all[j].dataset.st===STYLE?"true":"false");
   try{LSset("g.style",STYLE)}catch(e){}
   on()});
  el.appendChild(b)});
}

onReady.push(snapshot);

/* MUS se mudo a datos/musculos.js */




/* ---------- lo que las pantallas le piden al motor ----------
   Van por funcion y no asignando la variable: a una variable importada no se
   le puede asignar y el error que sale no se ve en ninguna parte. */

/* El visor principal, el de la pantalla Hoy. Lo crea app.js y lo deja aqui
   para poder repintarlo cuando cambia el personaje. */
export function ponVisorPrincipal(v){ visorPrincipal = v || null; return visorPrincipal }

export function ponChar(id){
 if(!id || id === CHARID) return CHARID;
 CHARID = id;
 try{ LSset("g.char", CHARID); LSset("g.charManual", "1") }catch(e){}
 return CHARID;
}

export function ponPanMode(on){ PANMODE = !!on; return PANMODE }
export function ponEstilo(v){ if(v) STYLE = v; return STYLE }

/* Lee el estilo guardado y lo aplica. La llama app.js en su arranque, en el
   mismo punto donde estaba, para no cambiar el orden de las cosas.
   maniqui y anat son nombres viejos que ya no existen: caen en atleta. */
export function arrancaEstilo(){
 try{
  var sv = LSget("g.style");
  if(sv) STYLE = ((sv === "maniqui" || sv === "anat") ? "atleta" : sv);
  applyStyle();
 }catch(e){}
}

/* ---------- posturas y ajustes de cada ejercicio ----------
   Se quedaron en app.js cuando se mudo el resto del motor, aunque son 3D
   puro: la postura de inicio y fin de cada movimiento, y con que implemento
   se hace. Van aqui, con lo demas que las usa. */
/* Recorria solo las claves de A, asi que cualquier valor que apareciera solo
   en B se perdia por el camino y el movimiento no ocurria. Costaba de ver
   porque falla en silencio: la pose sale, pero incompleta. */
export function P2(e,t){var A=e.a,B=e.b,o={plane:e.pl,root:e.root||"stand",im:e.im,face:e.face,sup:A.sup,ep:(t<0.5?A.ep:B.ep)};
 var k;
 for(k in A){o[k]=(typeof A[k]==="number"&&typeof B[k]==="number")?A[k]+(B[k]-A[k])*t:A[k]}
 for(k in B){
  if(k in o)continue;
  o[k]=(typeof B[k]==="number")?B[k]*t:B[k];   /* lo que solo esta en B entra desde cero */
 }
 return o}

export var IK3={
 pm:[{hx:26,hy:140,hz:16,ep:[.3,-1,.35]},{hx:26,hy:198,hz:2,ep:[.3,-1,.25]}],
 pp:[{hx:26,hy:30,hz:-118,ep:[1,-.5,0]},{hx:24,hy:64,hz:-118,ep:[1,-.4,0]}],
 el:[{hx:24,hy:74,hz:6,ep:[.2,-1,-.3]},{hx:80,hy:142,hz:0,ep:[.2,-1,-.3]}],
 et:[{hx:13,hy:120,hz:26,pull:0.15,ep:[.2,-1,-.5]},{hx:15,hy:88,hz:20,pull:0.95,ep:[.2,-1,-.5]}],
 pl:[{hx:18,hy:8,hz:-96,ln:14,dy:0,ep:[.4,0,.8]},{hx:18,hy:8,hz:-96,ln:-2,dy:7,ep:[.4,0,.8]}],
 ja:[{hx:34,hy:192,hz:18,pull:0.05,ep:[.5,-1,.2]},{hx:28,hy:134,hz:14,pull:0.95,ep:[.6,-1,-.2]}],
 rb:[{hx:26,hy:66,hz:36,ln:55,ep:[.9,-.55,.15]},{hx:27,hy:100,hz:16,ln:55,ep:[1,-.4,-.35]}],
 rp:[{hx:16,hy:100,hz:56,pull:0.1,ep:[.2,-1,.2]},{hx:16,hy:104,hz:12,pull:0.9,ep:[.2,-1,-.6]}],
 fp:[{hx:18,hy:150,hz:48,pull:0.1,ep:[.3,-1,.2]},{hx:48,hy:158,hz:4,pull:0.9,ep:[.4,-1,-.4]}],
 cu:[{hx:24,hy:74,hz:16,ep:[.15,-1,-.3]},{hx:24,hy:126,hz:26,ep:[.15,-1,-.5]}],
 /* Sentadilla con barra. Estaba mal de dos maneras a la vez y por eso parecia
    que no se agachaba.
    1) Las manos iban a 150 de altura. El hombro del modelo esta a 119, asi que
       la barra quedaba por encima de la cabeza: brazos levantados, como quien
       se rinde, no como quien sostiene una barra en los trapecios. La barra de
       una sentadilla trasera apoya JUSTO bajo la nuca, a la altura del hombro
       o un pelo mas abajo: 126.
    2) La cadera bajaba 24. La cadera esta a 72 y la rodilla a 43, asi que para
       llegar a paralelo -que es la referencia de una sentadilla- tiene que
       bajar unos 28, no 24. Y la barra baja lo mismo que la cadera, porque va
       apoyada en la espalda: 126-28=98. Antes bajaba 26 con la cadera bajando
       24, que es otra incoherencia: el torso no se estira. */
 se:[{hx:32,hy:126,hz:-14,dy:0,ep:[.45,-1,-.7]},{hx:32,hy:98,hz:-14,dy:28,ep:[.45,-1,-.7]}],
 rm:[{hx:24,hy:78,hz:16,ln:0,ep:[.2,-1,-.2]},{hx:24,hy:52,hz:34,ln:62,ep:[.2,-1,-.2]}],
 za:[{hx:24,hy:74,hz:6,dy:0,flz:0,frz:0,ep:[.2,-1,-.2]},{hx:24,hy:50,hz:6,dy:26,flz:34,frz:-30,ep:[.2,-1,-.2]}],
 er:[{hx:24,hy:213.5,hz:54.5,root:"hang",fx:13,fy:6,fz:2,ep:[.5,-1,.1]},{hx:24,hy:213.5,hz:54.5,root:"hang",fx:15,fy:58,fz:44,ep:[.5,-1,.1]}],
 ph:[{hx:32,hy:142,hz:16,ep:[.5,-1,.2]},{hx:30,hy:200,hz:6,ep:[.4,-1,.2]}],
 pa:[{hx:18,hy:62,hz:36,ln:62,ep:[.2,-1,.3]},{hx:74,hy:104,hz:14,ln:62,ep:[.2,-1,.1]}],
 /* Subia 2 unidades en un cuerpo de 175: invisible. Un encogimiento de
    verdad sube el hombro unos 4 o 5 centimetros, que aqui son 8, y en una
    demostracion conviene que se note un poco mas que en la vida real. */
 en:[{hx:28,hy:74,hz:20,sy:0,ep:[.1,-1,-.2]},{hx:28,hy:88,hz:20,sy:12,ep:[.1,-1,-.2]}]
};
EX.forEach(function(e){if(IK3[e.id]){e.a=IK3[e.id][0];e.b=IK3[e.id][1]}});

export var CFG={
 pm:{r:"hooks",w:"Empieza con la barra sola. A la tercera semana ya deberías sumar discos.",k:"Ganchos a la altura del pecho. Sacas la barra, das un paso atrás y presionas."},
 pp:{w:"7,5 kg por mano está bien para partir."},
 el:{w:"4 kg por mano. Tus 7,5 kg son demasiado para este: si no puedes subir sin balancearte, no está trabajando el hombro."},
 et:{r:"ph",w:"10 a 15 kg en la polea.",k:"Engancha en la polea de arriba y ponte de pie bajo ella."},
 pl:{w:"Solo tu peso."},
 ja:{r:"ph",w:"20 a 25 kg en la polea.",k:"Polea de arriba. Siéntate o arrodíllate de frente a ella."},
 rb:{r:"hooks",w:"20 kg en total para empezar.",k:"Saca la barra de los ganchos y da un paso atrás antes de inclinarte."},
 rp:{r:"pl",w:"20 kg en la polea.",k:"Polea de abajo, sentado en el suelo con los pies apoyados."},
 fp:{r:"ph",w:"8 a 10 kg. Es poco a propósito: acá manda la técnica.",k:"Polea de arriba, a la altura de tu cara o un poco más arriba."},
 cu:{r:"hooks",w:"Barra con 10 a 15 kg en total.",k:"Saca la barra de los ganchos y aléjate un paso del soporte."},
 se:{r:"hooks",w:"Barra sola las dos primeras semanas. Después sube de a 5 kg.",k:"Ganchos a la altura del pecho. Pines de seguridad justo bajo donde queda la barra en tu punto más bajo: esos pines son lo que te salva si fallas."},
 rm:{r:"hooks",w:"20 kg. Acá pesa menos de lo que crees porque el recorrido es corto.",k:"Saca la barra de los ganchos y da un paso atrás."},
 za:{w:"7,5 kg por mano, justo lo que tienes."},
 er:{r:"pullup",w:"Solo tu peso.",k:"Cuélgate de la barra de dominadas de arriba."},
 ph:{w:"7,5 kg por mano."},
 pa:{w:"3 a 4 kg por mano. Menos de lo que te imaginas."},
 en:{r:"hooks",w:"Lo más pesado que puedas sostener: acá sí van tus discos grandes.",k:"Saca la barra de los ganchos y quédate de pie, brazos colgando."}
};
