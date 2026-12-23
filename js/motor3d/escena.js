/* escena.js — arma la escena 3D: el contexto WebGL, la camara, las luces, el
   piso, los materiales, la jaula, la silla y los implementos.

   POR QUE ESTA SEPARADO: esto se construia al cargar la pagina, aunque
   entraras solo a ver que comiste. Ahora lo arma construyeEscena() la primera
   vez que hace falta un visor, y una sola vez.

   Los objetos se exportan con let y no con const porque la exportacion de un
   modulo es un enlace vivo: quien los importe los ve vacios antes de construir
   y llenos despues, sin tener que pasarselos de mano en mano.

   Este archivo no sabe nada de la app: no toca el tema ni el personaje. De eso
   se encarga quien lo llama. Y tres funciones se quedaron en app.js a
   proposito, porque necesitan datos que no son de la escena: ponContacto (el
   apoyo en el suelo), ponSilla (donde esta el cuerpo) y aroLiga (los huesos
   del personaje). */

import { THREE } from './tres.js';
import { LSget } from '../nucleo/almacen.js';

/* Lo que usa el resto de la app. Todo lo demas es interno a la escena: las
   luces, las texturas y los materiales no salen de aqui. */
export let BAR, DB, GLOW, JAULA, LATB, LIGA, LIGAP, MANI, POLE_KNEE, RACKX, RK, RKP, SILLA, _D, _E, _E2, _H, _S, _U, _V, _a, _b, _pL, _pM, _pR, _pq, _q, _sv, _v, _wq, cableTo, cam, construyeSilla, contacto, key, rackUse, ren, scene, tenderLiga;

/* Internos de la escena. */
let IMP, JAULA_HECHA, POLE_ARM, R_H, R_HX, R_ZB, R_ZF, SILLA_H, SILLA_HECHA, _cd, _cu, _cy, _ld, _lu, _lv, construyeJaula, contactoTex, disco, fil, floor, g, glowTex, holeTex, kc, mBar, mChrome, mCord, mDisc, mHot, mLiga, mLiga2, mPlate, mPost, mRub, mSilla, mSillaO, mSteel, pisoTex, rim, setHot;

let hecha = false;
export function escenaLista(){ return hecha }

/* cv es el canvas donde se dibuja. Lo crea y lo coloca quien llama, porque
   donde va dentro de la pagina es asunto de la pantalla, no de la escena. */
export function construyeEscena(cv){
 if(hecha)return;
 /* La marca se pone al FINAL, no al principio. Si algo revienta a mitad de
    camino, la escena queda sin construir y se puede volver a intentar, en vez
    de quedar marcada como hecha y a medias. Me paso: una guarda vieja que
    quedo dentro reventaba en la primera linea, la marca ya estaba puesta, y
    el sintoma que se veia era otro error treinta lineas mas alla. */
 ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});
 ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 ren.shadowMap.enabled=true; ren.shadowMap.type=THREE.PCFSoftShadowMap;
 ren.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(30,1,1,4000);
 scene.add(new THREE.HemisphereLight(new THREE.Color("#cfe0ff"),new THREE.Color("#1b1b24"),1.0));
 key=new THREE.DirectionalLight(new THREE.Color("#fff2e2"),2.4); key.position.set(-170,300,215);
 key.castShadow=true; key.shadow.mapSize.set(1024,1024);
 kc=key.shadow.camera; kc.left=-180;kc.right=180;kc.top=320;kc.bottom=-40;kc.near=1;kc.far=950;
 key.shadow.bias=-0.0016; scene.add(key); scene.add(key.target);
 rim=new THREE.DirectionalLight(new THREE.Color("#7fb4ff"),1.4); rim.position.set(215,140,-245); scene.add(rim);
 fil=new THREE.DirectionalLight(new THREE.Color("#ffffff"),0.45); fil.position.set(130,70,230); scene.add(fil);
 /* ---- el piso ----
    Habia un plano, pero con ShadowMaterial: ese material es invisible salvo
    justo donde cae la sombra. Con el fondo transparente el resultado era una
    mancha oscura flotando y ninguna referencia de suelo. Y sin suelo no se
    puede saber si el cuerpo esta apoyado, si salta o si quedo en el aire, que
    es exactamente lo que hay que ver para juzgar un ejercicio.
    Ahora son dos capas: un disco visible que se degrada hacia afuera (da el
    suelo y la escala) y encima el plano que recibe la sombra (da el contacto).
    El disco no escribe profundidad para que nunca tape al modelo. */
 floor=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.ShadowMaterial({opacity:0.46}));
 floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
 
 pisoTex=(function(){
  var c=document.createElement("canvas"); c.width=c.height=256;
  var g=c.getContext("2d");
  var r=g.createRadialGradient(128,128,4,128,128,126);
  r.addColorStop(0,    "rgba(148,160,184,0.42)");
  r.addColorStop(0.42, "rgba(138,150,176,0.22)");
  r.addColorStop(0.76, "rgba(128,142,168,0.07)");
  r.addColorStop(1,    "rgba(128,142,168,0)");
  g.fillStyle=r; g.fillRect(0,0,256,256);
  /* dos anillos apenas visibles: dan sensacion de escala sin robar atencion */
  g.strokeStyle="rgba(176,190,214,0.17)"; g.lineWidth=1.6;
  [62,100].forEach(function(rad){g.beginPath();g.arc(128,128,rad,0,6.2832);g.stroke()});
  var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
 })();
 disco=new THREE.Mesh(new THREE.PlaneGeometry(560,560),
  new THREE.MeshBasicMaterial({map:pisoTex,transparent:true,depthWrite:false}));
 disco.rotation.x=-Math.PI/2; disco.position.y=-0.8; disco.renderOrder=-1;
 scene.add(disco);
 
 /* ---- sombra de contacto ----
    La luz principal viene de un lado, asi que su sombra cae lejos del cuerpo.
    Es correcta fisicamente y queda bien, pero el ojo necesita ademas una
    mancha JUSTO debajo para creerse que algo esta apoyado: sin ella un cuerpo
    bien apoyado se sigue viendo flotando. Eso es lo que faltaba.
    Se dibuja donde de verdad tocan los pies o los antebrazos, no bajo el
    centro del modelo, que en una plancha o una zancada no es lo mismo. */
 contactoTex=(function(){
  var c=document.createElement("canvas"); c.width=c.height=128;
  var g=c.getContext("2d");
  var r=g.createRadialGradient(64,64,2,64,64,62);
  r.addColorStop(0,   "rgba(18,22,30,0.62)");
  r.addColorStop(0.42,"rgba(18,22,30,0.30)");
  r.addColorStop(0.75,"rgba(18,22,30,0.08)");
  r.addColorStop(1,   "rgba(18,22,30,0)");
  g.fillStyle=r; g.fillRect(0,0,128,128);
  var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
 })();
 contacto=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
  new THREE.MeshBasicMaterial({map:contactoTex,transparent:true,depthWrite:false}));
 contacto.rotation.x=-Math.PI/2; contacto.position.y=0.25; contacto.renderOrder=-1;
 contacto.visible=false; scene.add(contacto);
  /* ponContacto vive en app.js: necesita datos que no son de la escena */
 
 glowTex=(function(){var c=document.createElement("canvas");c.width=c.height=128;var g=c.getContext("2d");
  var r=g.createRadialGradient(64,64,1,64,64,62);
  r.addColorStop(0,"rgba(255,206,140,0.85)");r.addColorStop(0.25,"rgba(246,164,62,0.38)");r.addColorStop(1,"rgba(246,150,40,0)");
  g.fillStyle=r;g.fillRect(0,0,128,128);var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
 GLOW=[];
 for(var gi=0;gi<14;gi++){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending}));
  sp.visible=false;scene.add(sp);GLOW.push(sp)}
 
 RK=new THREE.Group(); RK.visible=false; scene.add(RK);
 RACKX=0;
 
 /* ====== Ten Series WR80 real de Joel: 220 alto x 140 ancho x 110 fondo, perfil 50x50 mm ====== */
 R_H=220, R_HX=67.5, R_ZF=52.5, R_ZB=-52.5;
 
 mSteel =new THREE.MeshStandardMaterial({color:new THREE.Color("#262a31"),roughness:0.44,metalness:0.52});
 mHot   =new THREE.MeshStandardMaterial({color:new THREE.Color("#d9902f"),roughness:0.40,metalness:0.30});
 mChrome=new THREE.MeshStandardMaterial({color:new THREE.Color("#bcc1cb"),roughness:0.20,metalness:0.88});
 mDisc  =new THREE.MeshStandardMaterial({color:new THREE.Color("#17191e"),roughness:0.74,metalness:0.10});
 mCord  =new THREE.MeshStandardMaterial({color:new THREE.Color("#0e1014"),roughness:0.55,metalness:0.35});
 mRub   =new THREE.MeshStandardMaterial({color:new THREE.Color("#1b1d22"),roughness:0.9,metalness:0.0});
 
 /* agujeros reales de los postes, pintados en la textura: uno cada 10 cm */
 holeTex=(function(){var c=document.createElement("canvas");c.width=c.height=64;var g=c.getContext("2d");
  g.fillStyle="#ffffff";g.fillRect(0,0,64,64);
  g.fillStyle="#08090b";g.beginPath();g.arc(32,32,13,0,6.2832);g.fill();
  g.strokeStyle="#777e8a";g.lineWidth=3;g.beginPath();g.arc(32,32,14,0,6.2832);g.stroke();
  var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,22);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t})();
 mPost=new THREE.MeshStandardMaterial({color:new THREE.Color("#2d313a"),roughness:0.44,metalness:0.52,map:holeTex});
 
 function add(b,grp){b.castShadow=true;b.receiveShadow=true;b.userData.m0=b.material;(grp||RK).add(b);return b}
 function box(x,y,z,w,h,d,m,grp){var b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m||mSteel);b.position.set(x,y,z);return add(b,grp)}
 function cyl(x,y,z,r,len,ax,m,grp,sg){var b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,sg||14),m||mSteel);
  if(ax==="x")b.rotation.z=Math.PI/2; else if(ax==="z")b.rotation.x=Math.PI/2;
  b.position.set(x,y,z);return add(b,grp)}
 function wheel(x,y,z,r,grp){var g=new THREE.Group();
  cyl(0,0,0,r,2.6,"x",mSteel,g,18); cyl(0,0,0,r*0.62,3.4,"x",mChrome,g,14);
  g.position.set(x,y,z);(grp||RK).add(g);return g}
 function cord(a,b,r,grp){var d=new THREE.Vector3().subVectors(b,a),L=d.length();
  var c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,7),mCord);
  c.position.copy(a).addScaledVector(d,0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());
  return add(c,grp)}
 function path(pts,r,grp){for(var i=0;i<pts.length-1;i++)cord(pts[i],pts[i+1],r,grp)}
 function V(x,y,z){return new THREE.Vector3(x,y,z)}
 
 RKP={};
 /* Las 98 lineas de geometria de la jaula se construian al cargar la pagina,
    aunque entraras solo a ver que comiste: cuatro postes con sus agujeros,
    la barra de dominadas, los ganchos, la polea. Ahora se construyen la
    primera vez que un ejercicio la pide, y una sola vez.
    El grupo RK sigue creandose al arrancar porque es un objeto vacio y
    nace invisible: lo que costaba era llenarlo. */
 JAULA_HECHA=false;
 construyeJaula=function(){
  if(JAULA_HECHA)return; JAULA_HECHA=true;
  /* --- 4 postes de 50x50 con sus agujeros --- */
  [[-R_HX,R_ZF],[R_HX,R_ZF],[-R_HX,R_ZB],[R_HX,R_ZB]].forEach(function(c){
    box(c[0],R_H/2,c[1],5,R_H,5,mPost)});
 
  /* --- base en el suelo, con los pies que sobresalen hacia adelante --- */
  [-R_HX,R_HX].forEach(function(x){box(x,2.5,11,5,5,133,mSteel)});
  box(0,2.5,R_ZB,135,5,5); box(0,2.5,R_ZF,135,5,5);
  [-R_HX,R_HX].forEach(function(x){box(x,1.6,R_ZF+38,7,3,10,mRub)});
 
  /* --- marco superior --- */
  [-R_HX,R_HX].forEach(function(x){box(x,R_H-2.5,0,5,5,110,mSteel)});
  box(0,R_H-2.5,R_ZB,135,5,5); box(0,R_H-2.5,R_ZF,135,5,5);
 
  /* --- travesaño frontal "Ten Series", donde va montada la polea alta --- */
  RKP.front=box(0,R_H-19,R_ZF,135,5,5,mSteel);
 
  /* --- barra de dominadas multiagarre, sobresale hacia adelante --- */
  RKP.pullup=new THREE.Group();RK.add(RKP.pullup);
  var PY=R_H-6.5, PZ=R_ZF+24;
  cyl(0,PY,R_ZF+2,1.9,118,"x",mChrome,RKP.pullup,16);          /* agarre ancho */
  [-19,19].forEach(function(x){cyl(x,PY,(R_ZF+2+PZ)/2,1.9,PZ-R_ZF-2,"z",mChrome,RKP.pullup,14)}); /* agarre neutro */
  cyl(0,PY,PZ,1.9,38,"x",mChrome,RKP.pullup,14);               /* agarre cerrado */
  [-1,1].forEach(function(s){box(s*55,PY-1,R_ZF+2,10,6,8,mSteel,RKP.pullup)});  /* soportes al marco */
  [-1,1].forEach(function(s){box(s*19,PY-4,PZ,5,5,5,mSteel,RKP.pullup)});
 
  /* --- ganchos J en los postes delanteros --- */
  RKP.hooks=new THREE.Group();RK.add(RKP.hooks);
  [-1,1].forEach(function(s){var X=s*R_HX, inw=-s;
   box(X+inw*3.4,118,R_ZF,2.2,15,7.5,mSteel,RKP.hooks);        /* placa contra el poste */
   box(X+inw*8.5,113.5,R_ZF,11,3.2,6.5,mSteel,RKP.hooks);      /* brazo del gancho */
   box(X+inw*13.5,117,R_ZF,2.8,8,6.5,mSteel,RKP.hooks);        /* labio que sujeta la barra */
   cyl(X,118,R_ZF,1.4,7,"x",mChrome,RKP.hooks,10);             /* perno pasante */
  });
  /* pines de seguridad: cruzan la jaula de adelante hacia atrás */
  [-1,1].forEach(function(s){var X=s*(R_HX-3.5);
   cyl(X,86,0,2.2,112,"z",mSteel,RKP.hooks,12);
   cyl(X,86,R_ZF+4,3.4,3,"z",mChrome,RKP.hooks,12)});
 
  /* --- pernos guarda-discos en los postes traseros, con discos puestos --- */
  [-1,1].forEach(function(s){[62,104].forEach(function(Y){
    cyl(s*R_HX,Y,R_ZB-10,2,17,"z",mSteel,null,12);
    for(var i=0;i<3;i++){var d=new THREE.Mesh(new THREE.CylinderGeometry(11.5-i*0.6,11.5-i*0.6,3.2,20),mDisc);
     d.rotation.x=Math.PI/2;d.position.set(s*R_HX,Y,R_ZB-4-i*3.6);add(d)}})});
 
  /* ===== COLUMNA DE POLEA: al centro, por DENTRO y contra la viga trasera ===== */
  var PX=0, RZ=R_ZB+9;                  /* riel vertical: centro, pegado al fondo, adentro */
  var YTOP=R_H-14, YBOT=13;
 
  /* cabezal de polea colgando de la viga trasera de arriba, mirando hacia adentro */
  RKP.ph=new THREE.Group();RK.add(RKP.ph);
  box(PX,R_H-9,R_ZB+4,14,10,16,mSteel,RKP.ph);                 /* caja del cabezal */
  wheel(PX,YTOP,R_ZB+9,5.0,RKP.ph);                            /* rueda de arriba */
  box(PX,YTOP,R_ZB+9,10,12,2.4,mSteel,RKP.ph);
  var hk=cyl(PX-8,R_H-4,R_ZB+4,1,9,"y",mChrome,RKP.ph,8); hk.rotation.z=.5;
 
  /* riel vertical por dentro, del cabezal al piso */
  RKP.rail=box(PX,(YTOP+YBOT)/2,RZ,6.5,YTOP-YBOT,6.5,mSteel);
  [-1,1].forEach(function(s){box(PX,YTOP+2,RZ+s*0,11,4,11,mSteel)});
 
  /* carro de discos sobre el riel: perno horizontal, discos, cadena abajo */
  RKP.car=new THREE.Group();RK.add(RKP.car);
  var CY=104;                                                  /* en reposo queda al pecho */
  box(PX,CY,RZ,15,20,13,mSteel,RKP.car);                       /* cuerpo del carro */
  cyl(PX,CY,RZ+13,1.7,26,"z",mChrome,RKP.car,12);              /* perno porta-discos hacia adentro */
  for(var i=0;i<4;i++){
    var d=new THREE.Mesh(new THREE.CylinderGeometry(13.5-i*0.5,13.5-i*0.5,3.4,24),mDisc);
    d.rotation.x=Math.PI/2; d.position.set(PX,CY,RZ+8+i*3.8); add(d,RKP.car)}
  cyl(PX,CY,RZ+24,2.9,2.6,"z",mChrome,RKP.car,10);             /* seguro */
  for(var ch=0;ch<9;ch++)cyl(PX,CY-11-ch*2.7,RZ+2,0.55,2.5,"y",mChrome,RKP.car,6);  /* cadena */
  cyl(PX,CY-36,RZ+2,1.9,1.3,"x",mChrome,RKP.car,12);           /* mosquetón */
 
  /* polea de piso, dentro de la jaula, al pie del riel */
  RKP.pl=new THREE.Group();RK.add(RKP.pl);
  wheel(PX,YBOT,RZ+3,5.0,RKP.pl);
  box(PX,YBOT,RZ+3,11,13,2.4,mSteel,RKP.pl);
  box(PX,5,RZ+3,13,7,10,mSteel,RKP.pl);
 
  /* cable: cabezal -> carro  (tramo fijo) */
  var A=V(PX,CY+12,RZ), B=V(PX,YTOP,R_ZB+9);
  RKP.cabH=new THREE.Group();RK.add(RKP.cabH);
  path([A,B,V(PX,YTOP-4,R_ZB+14),V(PX,R_H-58,R_ZB+16)],0.55,RKP.cabH);
  /* barra de jalón colgando por dentro */
  cyl(PX,R_H-60,R_ZB+16,1.5,64,"x",mChrome,RKP.cabH,14);
  [-1,1].forEach(function(s){var e=cyl(PX+s*32,R_H-64,R_ZB+16,1.4,11,"y",mChrome,RKP.cabH,10);e.rotation.z=s*.55});
  box(PX,R_H-56,R_ZB+16,5,4,4,mSteel,RKP.cabH);
 
  /* recorrido bajo: carro -> polea de piso -> fierro corto en el suelo */
  RKP.cabL=new THREE.Group();RK.add(RKP.cabL);
  path([A,B,V(PX,YTOP-4,R_ZB+14),V(PX,YBOT+4,RZ+6),V(PX,YBOT,RZ+8),V(PX,YBOT,RZ+42)],0.55,RKP.cabL);
  cyl(PX,YBOT,RZ+46,1.4,24,"x",mChrome,RKP.cabL,12);           /* fierro corto */
  [-1,1].forEach(function(s){cyl(PX+s*12,YBOT,RZ+44,1.2,6,"z",mChrome,RKP.cabL,10)});
  RKP.cabL.visible=false;
  RKP.out=new THREE.Vector3(PX,R_H-58,R_ZB+16);
  RKP.outLow=new THREE.Vector3(PX,YBOT,RZ+8);
  var lv=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,1,7),mCord);
  lv.castShadow=true;lv.userData.m0=mCord;lv.visible=false;RK.add(lv);RKP.live=lv;
 }
 _cu=new THREE.Vector3(),_cd=new THREE.Vector3(),_cy=new THREE.Vector3(0,1,0);
 cableTo=function(pt,low,pull){
  if(!RKP.live)return;
  var A=low?RKP.outLow:RKP.out;
  _cd.subVectors(pt,A); var L=_cd.length(); if(L<1)return;
  RKP.live.visible=true;
  RKP.live.position.copy(A).addScaledVector(_cd,0.5);
  RKP.live.scale.set(1,L,1);
  _cu.copy(_cd).normalize();
  RKP.live.quaternion.setFromUnitVectors(_cy,_cu);
  if(RKP.car)RKP.car.position.y=(pull||0)*36;
 }
 
 setHot=function(g,on){g.traverse(function(m){if(m.isMesh)m.material=on?mHot:(m.userData.m0||mSteel)})}
 JAULA=true;
 try{JAULA=LSget("g.jaula")!=="0"}catch(e){}
 rackUse=function(u){
  RK.visible=JAULA&&!!u;
  if(!u)return;
  construyeJaula();          /* recien aqui hace falta de verdad */
  setHot(RKP.hooks,u==="hooks");
  setHot(RKP.pullup,u==="pullup");
  setHot(RKP.ph,u==="ph");
  setHot(RKP.pl,u==="pl");
  setHot(RKP.car,u==="ph"||u==="pl");
  RACKX=0;
  /* en los de polea manda el cable vivo + la barra en las manos; la barra colgante es decorado */
  RKP.cabH.visible=(u!=="ph"&&u!=="pl");
  RKP.cabL.visible=false;
 }
 
 /* ---------- implemento en las manos ---------- */
 mBar=new THREE.MeshStandardMaterial({color:new THREE.Color("#b9bcc6"),roughness:0.35,metalness:0.7});
 mPlate=new THREE.MeshStandardMaterial({color:new THREE.Color("#23262e"),roughness:0.6,metalness:0.2});
 IMP=new THREE.Group(); scene.add(IMP);
 BAR=new THREE.Group();
 (function(){var b=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,190,12),mBar);b.rotation.z=Math.PI/2;b.castShadow=true;BAR.add(b);
  [-72,72].forEach(function(x){var pl=new THREE.Mesh(new THREE.CylinderGeometry(21,21,6,20),mPlate);
   pl.rotation.z=Math.PI/2;pl.position.x=x;pl.castShadow=true;BAR.add(pl)})})();
 DB=[0,1].map(function(){var g=new THREE.Group();
  var b=new THREE.Mesh(new THREE.CylinderGeometry(2,2,26,10),mBar);b.rotation.z=Math.PI/2;b.castShadow=true;g.add(b);
  [-10,10].forEach(function(x){var pl=new THREE.Mesh(new THREE.CylinderGeometry(7,7,5,14),mPlate);
   pl.rotation.z=Math.PI/2;pl.position.x=x;pl.castShadow=true;g.add(pl)});return g});
 IMP.add(BAR);DB.forEach(function(d){IMP.add(d)});
 /* ---- barra de jalón (sin discos, puntas dobladas) ---- */
 LATB=new THREE.Group();
 (function(){var b=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,118,12),mBar);
  b.rotation.z=Math.PI/2;b.castShadow=true;LATB.add(b);
  [-1,1].forEach(function(sg){
   var e=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,20,10),mBar);
   e.castShadow=true;e.position.set(sg*57,-7,0);e.rotation.z=sg*0.62;LATB.add(e)});
  var g=new THREE.Mesh(new THREE.BoxGeometry(5,4.5,4.5),mBar);g.position.y=4;LATB.add(g)})();
 LATB.visible=false; IMP.add(LATB);
 /* ---- manilla corta de polea baja ---- */
 MANI=new THREE.Group();
 (function(){var b=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,26,10),mBar);
  b.rotation.z=Math.PI/2;b.castShadow=true;MANI.add(b);
  [-1,1].forEach(function(sg){var t=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,7,8),mBar);
   t.rotation.x=Math.PI/2;t.position.set(sg*13,0,-3);MANI.add(t)});
  var g=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),mBar);g.position.y=3.6;MANI.add(g)})();
 MANI.visible=false; IMP.add(MANI);
 /* ---- silla ----
    Cuatro ejercicios de casa se hacen con una silla y no habia ninguna: la
    persona veia a alguien sentandose en el aire. Una silla de verdad no hace
    falta, basta con que se entienda donde esta el apoyo y a que altura. Un
    asiento normal queda a unos 45 del suelo, que es justo bajo la rodilla de
    este modelo (la rodilla le da 50), asi que la altura sale sola. */
 mSilla=new THREE.MeshStandardMaterial({color:0x9A7A58,roughness:.86,metalness:0});
 mSillaO=new THREE.MeshStandardMaterial({color:0x7E6145,roughness:.9,metalness:0});
 SILLA=new THREE.Group(); SILLA.visible=false; scene.add(SILLA);
 SILLA_H=45;
 /* La silla se arma la primera vez que un ejercicio la pide. */
 SILLA_HECHA=false;
 construyeSilla=function(){
  if(SILLA_HECHA)return; SILLA_HECHA=true;
  function pz(x,y,z,w,h,d,m){var b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
   b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;SILLA.add(b);return b}
  pz(0,SILLA_H,0,42,4.5,42,mSilla);                       /* asiento */
  [[-17.5,-17.5],[17.5,-17.5],[-17.5,17.5],[17.5,17.5]].forEach(function(q){
   pz(q[0],SILLA_H/2,q[1],4,SILLA_H,4,mSillaO);           /* patas */
  });
  SILLA.userData.resp=pz(0,SILLA_H+23,-19,42,42,3.5,mSilla);  /* respaldo */
 }
 /* El respaldo va siempre al lado contrario del cuerpo, para que nunca quede
    atravesado entre la persona y el asiento. */
  /* ponSilla vive en app.js: necesita datos que no son de la escena */
 /* ---- ligas elásticas ----
    Eran de un verde y un vino muy apagados y bastante finas, asi que contra la
    ropa clara del modelo casi no se distinguian. Una liga de verdad es de
    colores fuertes justamente para que se vea, asi que estas tambien. */
 mLiga=new THREE.MeshStandardMaterial({color:0x17A66B,roughness:.62,metalness:0});
 mLiga2=new THREE.MeshStandardMaterial({color:0xD93B6A,roughness:.62,metalness:0});
 LIGA=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,1,12),mLiga);
 LIGA.visible=false; LIGA.castShadow=true; IMP.add(LIGA);
 LIGAP=new THREE.Mesh(new THREE.TorusGeometry(1,0.17,10,32),mLiga2);
 LIGAP.visible=false; LIGAP.castShadow=true; IMP.add(LIGAP);
 _lu=new THREE.Vector3(0,1,0),_ld=new THREE.Vector3(),_lv=new THREE.Vector3();
 tenderLiga=function(a,b){
  _ld.subVectors(b,a); var L=_ld.length(); if(L<2){LIGA.visible=false;return}
  LIGA.visible=true;
  LIGA.position.copy(a).addScaledVector(_ld,.5);
  LIGA.scale.set(1,L,1);
  _lv.copy(_ld).normalize();
  LIGA.quaternion.setFromUnitVectors(_lu,_lv);
 }
  /* aroLiga vive en app.js: necesita datos que no son de la escena */
 
 /* ---------- modelo ---------- */
 _a=new THREE.Vector3(),_b=new THREE.Vector3(),_q=new THREE.Quaternion(),_pq=new THREE.Quaternion(),_wq=new THREE.Quaternion();
 _S=new THREE.Vector3(),_E=new THREE.Vector3(),_H=new THREE.Vector3(),
     _U=new THREE.Vector3(),_V=new THREE.Vector3(),_E2=new THREE.Vector3(),_D=new THREE.Vector3();
 _sv=new THREE.Vector3();
 POLE_ARM=new THREE.Vector3(0.2,-1,-0.25), POLE_KNEE=new THREE.Vector3(0,0,1);
 _v=new THREE.Vector3();
 _pL=new THREE.Vector3(),_pR=new THREE.Vector3(),_pM=new THREE.Vector3();
 /* El tema y el personaje los pone quien llama: son asunto de la app, no
    de la escena. Ver arranca3D() en app.js. */
 hecha=true;
}
