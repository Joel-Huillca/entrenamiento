/* La aplicacion. Todo lo escrito por nosotros.
   Primer paso de la division en modulos: aqui ya no hay nada de terceros.
   Los siguientes pasos parten este archivo por areas (nucleo, ui, modulos,
   3d), segun ARQUITECTURA.md. */

import { THREE, GLTFLoader, MeshoptDecoder, mergeGeometries, deinterleaveGeometry } from '../vendor/libs.module.js';
import { PERFILES, GLOBALES, pkey, LSget, LSset, S, guardaPerfiles,
         perfilActual, listaPerfiles, cambiaPerfil, alGuardar } from './nucleo/almacen.js';


(function(){
var RAD=Math.PI/180, STYLE="atleta";

/* ===== mapa muscular: cuerpo en grafito, músculo trabajado encendido ===== */
var AN=(function(){
function cr(p){var n=p.length,d="M"+p[0][0].toFixed(1)+","+p[0][1].toFixed(1),i,a,b,c,e;
 for(i=0;i<n;i++){a=p[(i-1+n)%n];b=p[i];c=p[(i+1)%n];e=p[(i+2)%n];
  d+="C"+(b[0]+(c[0]-a[0])/6).toFixed(1)+","+(b[1]+(c[1]-a[1])/6).toFixed(1)
    +" "+(c[0]-(e[0]-b[0])/6).toFixed(1)+","+(c[1]-(e[1]-b[1])/6).toFixed(1)
    +" "+c[0].toFixed(1)+","+c[1].toFixed(1)}
 return d+"Z"}
function off(c,w){var L=[],R=[],i,dx,dy,m,nx,ny,pa,pb;
 for(i=0;i<c.length;i++){pa=c[Math.max(0,i-1)];pb=c[Math.min(c.length-1,i+1)];
  dx=pb[0]-pa[0];dy=pb[1]-pa[1];m=Math.sqrt(dx*dx+dy*dy)||1;nx=-dy/m;ny=dx/m;
  L.push([c[i][0]+nx*w[i],c[i][1]+ny*w[i]]);R.push([c[i][0]-nx*w[i],c[i][1]-ny*w[i]])}
 return L.concat(R.reverse())}
function bbox(p){var a=1e9,b=1e9,c=-1e9,d=-1e9;p.forEach(function(q){
 a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1])});return [a,b,c,d]}

/* fibras paralelas en un ángulo dado, recortadas luego por el músculo */
function fpar(pts,ang,step){
 var B=bbox(pts),cx=(B[0]+B[2])/2,cy=(B[1]+B[3])/2,
     R=Math.sqrt(Math.pow(B[2]-B[0],2)+Math.pow(B[3]-B[1],2))/2+3,
     s=Math.sin(ang),c=Math.cos(ang),d="",t;
 for(t=-R;t<=R;t+=(step||4)){
  d+="M"+(cx+c*t-s*R).toFixed(1)+","+(cy+s*t+c*R).toFixed(1)
    +"L"+(cx+c*t+s*R).toFixed(1)+","+(cy+s*t-c*R).toFixed(1)}
 return d}
/* fibras en abanico desde un origen (pectoral, dorsal, trapecio, glúteo) */
function ffan(pts,o,n){
 var B=bbox(pts),R=Math.sqrt(Math.pow(B[2]-B[0],2)+Math.pow(B[3]-B[1],2))+14,
     a0=Math.atan2(B[1]-o[1],B[0]-o[0]),a1=Math.atan2(B[3]-o[1],B[2]-o[0]),i,a,d="";
 if(a1<a0){var tmp=a0;a0=a1;a1=tmp}
 if(a1-a0>Math.PI){a0+=2*Math.PI;var t2=a0;a0=a1;a1=t2}
 for(i=0;i<=n;i++){a=a0+(a1-a0)*i/n;
  d+="M"+o[0].toFixed(1)+","+o[1].toFixed(1)
    +"L"+(o[0]+Math.cos(a)*R).toFixed(1)+","+(o[1]+Math.sin(a)*R).toFixed(1)}
 return d}
/* ang = dirección de la fibra a lo largo de una línea central */
function cang(c){var a=c[0],b=c[c.length-1];return Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2}

var ID=0;
/* M(clave, nombre, puntos, fibras) → objeto listo para dibujar */
function M(k,n,pts,fib){return {k:k||"",n:n||"",d:cr(pts),f:fib||"",id:"anc"+(++ID)}}
function B_(k,n,cen,w,st){var p=off(cen,w);return {k:k||"",n:n||"",d:cr(p),f:(st===0?"":fpar(p,cang(cen),st||4.2)),id:"anc"+(++ID)}}
function F_(k,n,pts,o,n2){return {k:k||"",n:n||"",d:cr(pts),f:ffan(pts,o,n2||11),id:"anc"+(++ID)}}
function P_(k,n,pts,ang,st){return {k:k||"",n:n||"",d:cr(pts),f:fpar(pts,ang,st||4.2),id:"anc"+(++ID)}}

var CABEZA=M("","cabeza",[[120,5],[135,11],[140,32],[132,52],[120,59],[108,52],[100,32],[105,11]]),
    CUELLO=P_("","cuello",[[110,50],[130,50],[133,76],[107,76]],0,5),
    TORSO =M("","torso",[[107,72],[97,83],[87,100],[84,130],[88,165],[95,198],[100,226],[96,252],[92,282],
             [100,302],[120,310],[140,302],[148,282],[144,252],[140,226],[145,198],[152,165],[156,130],[153,100],[143,83],[133,72]]),
    PIE   =M("","pie",[[96,506],[87,519],[72,536],[73,546],[95,546],[102,528],[102,510]]);
function muslo(){return B_("","muslo",[[110,292],[101,338],[96,382],[99,414]],[20,22,19,14],0)}
function pierna(){return B_("","pierna",[[99,416],[93,450],[93,486],[96,508]],[15,15,10,7],0)}
function antebrazo(){return B_("antebrazo","Antebrazo",[[55,208],[47,238],[40,266],[37,286]],[10,9,7,6],3.6)}
function mano(){return M("","mano",[[37,286],[29,300],[27,316],[34,324],[42,316],[45,298]])}

/* ---------------- FRENTE ---------------- */
var F_MID=[CABEZA,CUELLO,TORSO],
F_TRUNK=[
 P_("trapecio","Trapecio",[[108,72],[98,82],[89,98],[93,108],[105,95],[115,84],[116,76]],-0.72,3.4),
 F_("pecho","Pectoral (haz superior)",[[92,99],[118,103],[118,120],[99,119],[90,112]],[122,112],9),
 F_("pecho","Pectoral (haz esternal)",[[90,115],[118,122],[118,150],[110,155],[98,149],[90,133]],[122,124],11),
 M("abdomen","Recto abdominal",[[107,148],[118,147],[118,170],[106,169],[104,158]]),
 M("abdomen","Recto abdominal",[[106,173],[118,172],[118,195],[105,194],[103,183]]),
 M("abdomen","Recto abdominal",[[105,198],[118,197],[118,219],[106,218],[103,208]]),
 M("abdomen","Recto abdominal",[[106,222],[118,221],[119,246],[113,252],[107,243],[104,232]]),
 P_("oblicuo","Oblicuo",[[96,172],[104,180],[106,226],[100,241],[93,222],[91,194]],0.5,6.5)],
F_ARM=[
 B_("biceps","Bíceps braquial",[[75,140],[66,170],[58,196],[56,206]],[12,11,9,8],3.4),
 P_("hombro","Deltoides (haz frontal)",[[89,92],[80,96],[74,112],[78,131],[87,129],[90,110]],-0.35,3.4),
 P_("hombro","Deltoides (haz lateral)",[[80,94],[69,101],[63,119],[68,139],[77,136],[81,114]],-0.1,3.4)],
F_THIGH=[muslo(),
 B_("cuadriceps","Recto femoral",[[110,306],[106,344],[102,382],[104,408]],[9,10,8,7],3.4),
 B_("cuadriceps","Vasto lateral",[[99,310],[93,344],[91,374],[95,398]],[8,9,8,6],3.4),
 B_("cuadriceps","Vasto medial",[[118,342],[115,374],[112,402]],[5,8,7],3.2)],
F_SHIN=[pierna(),B_("","tibial anterior",[[101,424],[96,456],[96,486]],[6,6,5],3.4),PIE],
F_TOP=[];

/* ---------------- ESPALDA ---------------- */
var B_MID=[CABEZA,CUELLO,TORSO],
B_TRUNK=[
 F_("dorsal","Dorsal ancho",[[95,126],[87,144],[84,172],[90,200],[102,218],[113,224],[115,194],[108,162],[102,138]],[96,122],13),
 P_("","redondo mayor",[[90,112],[102,120],[104,136],[92,136],[85,124]],0.35,3.4)],
B_ARM=[
 B_("triceps","Tríceps (cabeza larga)",[[79,138],[71,168],[63,194],[61,205]],[7,7,6,5],3.2),
 B_("triceps","Tríceps (cabeza lateral)",[[71,142],[62,170],[55,195],[53,205]],[7,7,6,5],3.2),
 P_("hombro","Deltoides (haz lateral)",[[80,94],[69,101],[63,119],[68,139],[77,136],[81,114]],-0.1,3.4),
 P_("hombro","Deltoides (haz posterior)",[[89,93],[81,97],[76,113],[80,132],[88,130],[91,111]],-0.35,3.4)],
B_THIGH=[
 F_("gluteo","Glúteo mayor",[[100,262],[118,264],[119,304],[109,316],[96,306],[93,282]],[98,258],10),
 muslo(),
 B_("isquios","Bíceps femoral",[[102,320],[96,354],[93,386],[96,406]],[9,10,8,6],3.2),
 B_("isquios","Semitendinoso",[[113,322],[108,354],[105,386],[106,404]],[7,8,7,5],3.2)],
B_SHIN=[pierna(),
 B_("gemelo","Gemelo lateral",[[93,420],[89,446],[90,474]],[7,8,5],3),
 B_("gemelo","Gemelo medial",[[103,422],[100,450],[98,478],[96,504]],[7,8,5,4],3),PIE],
B_TOP=[
 F_("trapecio","Trapecio",[[120,56],[107,64],[93,82],[88,102],[104,130],[113,160],[120,188],[127,160],[136,130],[152,102],[147,82],[133,64]],[120,60],15),
 P_("lumbar","Erectores lumbares",[[109,196],[120,192],[131,196],[135,228],[128,254],[120,260],[112,254],[105,228]],0,4.5)];
var FORE=[antebrazo(),mano()];

/* centros de giro: hombro, codo, cadera, rodilla */
var JT={sh:[84,103],el:[56,204],hp:[108,296],kn:[99,415]};

function one(m){
 var a='<path class="mu tap"'+(m.k?' data-m="'+m.k+'"':"")
  +(m.n?' data-n="'+m.n+'"':"")+' d="'+m.d+'"/>';
 return m.f?a+'<g class="fib" clip-path="url(#'+m.id+')"><path d="'+m.f+'"/></g>':a}
function clips(l){return l.filter(function(m){return m.f})
 .map(function(m){return '<clipPath id="'+m.id+'"><path d="'+m.d+'"/></clipPath>'}).join("")}
function g(l){return l.map(one).join("")}

function half(b){
 var arm=b?B_ARM:F_ARM, th=b?B_THIGH:F_THIGH, sh=b?B_SHIN:F_SHIN, tr=b?B_TRUNK:F_TRUNK;
 return '<g class="jl">'+g(th)+'<g class="js">'+g(sh)+'</g></g>'
  +'<g class="jk">'+g(tr)+'</g>'
  +'<g class="ja">'+g(arm)+'<g class="jf">'+g(FORE)+'</g></g>';
}
function defs(){
 var all=F_MID.concat(F_TRUNK,F_ARM,F_THIGH,F_SHIN,F_TOP,B_MID,B_TRUNK,B_ARM,B_THIGH,B_SHIN,B_TOP,FORE);
 return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
 +'<linearGradient id="anG" x1="0" y1="0" x2=".85" y2="1">'
 +'<stop offset="0" stop-color="#555D6B"/><stop offset=".5" stop-color="#3E4551"/><stop offset="1" stop-color="#2A2F39"/></linearGradient>'
 +'<linearGradient id="anH" x1="0" y1="0" x2=".85" y2="1">'
 +'<stop offset="0" stop-color="#FFC269"/><stop offset=".42" stop-color="#F58A33"/>'
 +'<stop offset="1" stop-color="#C33A1C"/></linearGradient>'
 +clips(all)+'</defs></svg>';
}
function svg(v){
 var b=v==="b",mid=b?B_MID:F_MID,top=b?B_TOP:F_TOP;
 return '<svg viewBox="0 0 240 560" class="anat" role="img" aria-label="'
  +(b?"Vista de espalda":"Vista de frente")+'">'
  +'<g class="jb"><g class="jt">'+g(mid)
  +'<g class="side">'+half(b)+'</g>'
  +'<g class="side" transform="translate(240,0) scale(-1,1)">'+half(b)+'</g>'
  +g(top)+'</g></g></svg>'}

/* --------- articulación: cada parte gira sobre su centro --------- */
function R(a,c){return a?"rotate("+a.toFixed(1)+","+c[0]+","+c[1]+")":""}
function setPose(box,p){
 p=p||{};
 var el=box.querySelectorAll?box:document.getElementById(box);
 if(!el)return;
 var dy=p.dy||0, ln=p.ln||0;
 el.querySelectorAll(".jb").forEach(function(n){
  n.setAttribute("transform",dy?"translate(0,"+dy.toFixed(1)+")":"")});
 el.querySelectorAll(".jt").forEach(function(n){
  n.setAttribute("transform",R(ln,[120,300]))});
 var sy=p.sy||0;
 el.querySelectorAll(".ja").forEach(function(n){
  n.setAttribute("transform",(sy?"translate(0,"+(-sy).toFixed(1)+")":"")+R(p.sh,JT.sh))});
 el.querySelectorAll(".jf").forEach(function(n){n.setAttribute("transform",R(p.el,JT.el))});
 el.querySelectorAll(".jl").forEach(function(n){n.setAttribute("transform",R(p.hp,JT.hp))});
 el.querySelectorAll(".js").forEach(function(n){n.setAttribute("transform",R(p.kn,JT.kn))});
}
function mix(a,b,t){
 var o={},k,K=["sh","el","hp","kn","ln","dy","sy"];
 for(var i=0;i<K.length;i++){k=K[i];o[k]=(a[k]||0)+((b[k]||0)-(a[k]||0))*t}
 return o;
}
return {svg:svg,defs:defs,setPose:setPose,mix:mix};
})();


var C_SKIN="#c9906f", C_JOINT="#3a3f4c", C_HOT="#f2a33c", C_HOLO="#58c8f0";

var cv=document.createElement("canvas");
cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
var ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});
ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
ren.shadowMap.enabled=true; ren.shadowMap.type=THREE.PCFSoftShadowMap;
ren.outputColorSpace=THREE.SRGBColorSpace;
var scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(30,1,1,4000);
scene.add(new THREE.HemisphereLight(new THREE.Color("#cfe0ff"),new THREE.Color("#1b1b24"),1.0));
var key=new THREE.DirectionalLight(new THREE.Color("#fff2e2"),2.4); key.position.set(-170,300,215);
key.castShadow=true; key.shadow.mapSize.set(1024,1024);
var kc=key.shadow.camera; kc.left=-180;kc.right=180;kc.top=320;kc.bottom=-40;kc.near=1;kc.far=950;
key.shadow.bias=-0.0016; scene.add(key); scene.add(key.target);
var rim=new THREE.DirectionalLight(new THREE.Color("#7fb4ff"),1.4); rim.position.set(215,140,-245); scene.add(rim);
var fil=new THREE.DirectionalLight(new THREE.Color("#ffffff"),0.45); fil.position.set(130,70,230); scene.add(fil);
/* ---- el piso ----
   Habia un plano, pero con ShadowMaterial: ese material es invisible salvo
   justo donde cae la sombra. Con el fondo transparente el resultado era una
   mancha oscura flotando y ninguna referencia de suelo. Y sin suelo no se
   puede saber si el cuerpo esta apoyado, si salta o si quedo en el aire, que
   es exactamente lo que hay que ver para juzgar un ejercicio.
   Ahora son dos capas: un disco visible que se degrada hacia afuera (da el
   suelo y la escala) y encima el plano que recibe la sombra (da el contacto).
   El disco no escribe profundidad para que nunca tape al modelo. */
var floor=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.ShadowMaterial({opacity:0.46}));
floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);

var pisoTex=(function(){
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
var disco=new THREE.Mesh(new THREE.PlaneGeometry(560,560),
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
var contactoTex=(function(){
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
var contacto=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
 new THREE.MeshBasicMaterial({map:contactoTex,transparent:true,depthWrite:false}));
contacto.rotation.x=-Math.PI/2; contacto.position.y=0.25; contacto.renderOrder=-1;
contacto.visible=false; scene.add(contacto);
function ponContacto(){
 if(!APOYO)return;
 var d=APOYO.r*2.4;
 contacto.scale.set(d,d,1);
 contacto.position.set(APOYO.cx,0.25,APOYO.cz);
 contacto.visible=true;
}

var glowTex=(function(){var c=document.createElement("canvas");c.width=c.height=128;var g=c.getContext("2d");
 var r=g.createRadialGradient(64,64,1,64,64,62);
 r.addColorStop(0,"rgba(255,206,140,0.85)");r.addColorStop(0.25,"rgba(246,164,62,0.38)");r.addColorStop(1,"rgba(246,150,40,0)");
 g.fillStyle=r;g.fillRect(0,0,128,128);var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
var GLOW=[];
for(var gi=0;gi<14;gi++){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending}));
 sp.visible=false;scene.add(sp);GLOW.push(sp)}

var RK=new THREE.Group(); RK.visible=false; scene.add(RK);
var RACKX=0;

/* ====== Ten Series WR80 real de Joel: 220 alto x 140 ancho x 110 fondo, perfil 50x50 mm ====== */
var R_H=220, R_HX=67.5, R_ZF=52.5, R_ZB=-52.5;

var mSteel =new THREE.MeshStandardMaterial({color:new THREE.Color("#262a31"),roughness:0.44,metalness:0.52});
var mHot   =new THREE.MeshStandardMaterial({color:new THREE.Color("#d9902f"),roughness:0.40,metalness:0.30});
var mChrome=new THREE.MeshStandardMaterial({color:new THREE.Color("#bcc1cb"),roughness:0.20,metalness:0.88});
var mDisc  =new THREE.MeshStandardMaterial({color:new THREE.Color("#17191e"),roughness:0.74,metalness:0.10});
var mCord  =new THREE.MeshStandardMaterial({color:new THREE.Color("#0e1014"),roughness:0.55,metalness:0.35});
var mRub   =new THREE.MeshStandardMaterial({color:new THREE.Color("#1b1d22"),roughness:0.9,metalness:0.0});

/* agujeros reales de los postes, pintados en la textura: uno cada 10 cm */
var holeTex=(function(){var c=document.createElement("canvas");c.width=c.height=64;var g=c.getContext("2d");
 g.fillStyle="#ffffff";g.fillRect(0,0,64,64);
 g.fillStyle="#08090b";g.beginPath();g.arc(32,32,13,0,6.2832);g.fill();
 g.strokeStyle="#777e8a";g.lineWidth=3;g.beginPath();g.arc(32,32,14,0,6.2832);g.stroke();
 var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,22);
 t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t})();
var mPost=new THREE.MeshStandardMaterial({color:new THREE.Color("#2d313a"),roughness:0.44,metalness:0.52,map:holeTex});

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

var RKP={};
(function(){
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
})();
var _cu=new THREE.Vector3(),_cd=new THREE.Vector3(),_cy=new THREE.Vector3(0,1,0);
function cableTo(pt,low,pull){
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

function setHot(g,on){g.traverse(function(m){if(m.isMesh)m.material=on?mHot:(m.userData.m0||mSteel)})}
var JAULA=true;
try{JAULA=LSget("g.jaula")!=="0"}catch(e){}
function rackUse(u){
 RK.visible=JAULA&&!!u;
 if(!u)return;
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
var mBar=new THREE.MeshStandardMaterial({color:new THREE.Color("#b9bcc6"),roughness:0.35,metalness:0.7});
var mPlate=new THREE.MeshStandardMaterial({color:new THREE.Color("#23262e"),roughness:0.6,metalness:0.2});
var IMP=new THREE.Group(); scene.add(IMP);
var BAR=new THREE.Group();
(function(){var b=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,190,12),mBar);b.rotation.z=Math.PI/2;b.castShadow=true;BAR.add(b);
 [-72,72].forEach(function(x){var pl=new THREE.Mesh(new THREE.CylinderGeometry(21,21,6,20),mPlate);
  pl.rotation.z=Math.PI/2;pl.position.x=x;pl.castShadow=true;BAR.add(pl)})})();
var DB=[0,1].map(function(){var g=new THREE.Group();
 var b=new THREE.Mesh(new THREE.CylinderGeometry(2,2,26,10),mBar);b.rotation.z=Math.PI/2;b.castShadow=true;g.add(b);
 [-10,10].forEach(function(x){var pl=new THREE.Mesh(new THREE.CylinderGeometry(7,7,5,14),mPlate);
  pl.rotation.z=Math.PI/2;pl.position.x=x;pl.castShadow=true;g.add(pl)});return g});
IMP.add(BAR);DB.forEach(function(d){IMP.add(d)});
/* ---- barra de jalón (sin discos, puntas dobladas) ---- */
var LATB=new THREE.Group();
(function(){var b=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,118,12),mBar);
 b.rotation.z=Math.PI/2;b.castShadow=true;LATB.add(b);
 [-1,1].forEach(function(sg){
  var e=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,20,10),mBar);
  e.castShadow=true;e.position.set(sg*57,-7,0);e.rotation.z=sg*0.62;LATB.add(e)});
 var g=new THREE.Mesh(new THREE.BoxGeometry(5,4.5,4.5),mBar);g.position.y=4;LATB.add(g)})();
LATB.visible=false; IMP.add(LATB);
/* ---- manilla corta de polea baja ---- */
var MANI=new THREE.Group();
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
var mSilla=new THREE.MeshStandardMaterial({color:0x9A7A58,roughness:.86,metalness:0});
var mSillaO=new THREE.MeshStandardMaterial({color:0x7E6145,roughness:.9,metalness:0});
var SILLA=new THREE.Group(); SILLA.visible=false; scene.add(SILLA);
var SILLA_H=45;
(function(){
 function pz(x,y,z,w,h,d,m){var b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
  b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;SILLA.add(b);return b}
 pz(0,SILLA_H,0,42,4.5,42,mSilla);                       /* asiento */
 [[-17.5,-17.5],[17.5,-17.5],[-17.5,17.5],[17.5,17.5]].forEach(function(q){
  pz(q[0],SILLA_H/2,q[1],4,SILLA_H,4,mSillaO);           /* patas */
 });
 SILLA.userData.resp=pz(0,SILLA_H+23,-19,42,42,3.5,mSilla);  /* respaldo */
})();
/* El respaldo va siempre al lado contrario del cuerpo, para que nunca quede
   atravesado entre la persona y el asiento. */
function ponSilla(p){
 var z=(p&&p.silla!=null)?p.silla:null;
 if(z===null){SILLA.visible=false;return}
 SILLA.visible=true;
 SILLA.position.set(MODEL?MODEL.position.x:0,0,z);
 var r=SILLA.userData.resp;
 if(r){r.position.z=(z<0?-19:19); r.visible=true}
}
/* ---- ligas elásticas ----
   Eran de un verde y un vino muy apagados y bastante finas, asi que contra la
   ropa clara del modelo casi no se distinguian. Una liga de verdad es de
   colores fuertes justamente para que se vea, asi que estas tambien. */
var mLiga=new THREE.MeshStandardMaterial({color:0x17A66B,roughness:.62,metalness:0});
var mLiga2=new THREE.MeshStandardMaterial({color:0xD93B6A,roughness:.62,metalness:0});
var LIGA=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,1,12),mLiga);
LIGA.visible=false; LIGA.castShadow=true; IMP.add(LIGA);
var LIGAP=new THREE.Mesh(new THREE.TorusGeometry(1,0.17,10,32),mLiga2);
LIGAP.visible=false; LIGAP.castShadow=true; IMP.add(LIGAP);
var _lu=new THREE.Vector3(0,1,0),_ld=new THREE.Vector3(),_lv=new THREE.Vector3();
function tenderLiga(a,b){
 _ld.subVectors(b,a); var L=_ld.length(); if(L<2){LIGA.visible=false;return}
 LIGA.visible=true;
 LIGA.position.copy(a).addScaledVector(_ld,.5);
 LIGA.scale.set(1,L,1);
 _lv.copy(_ld).normalize();
 LIGA.quaternion.setFromUnitVectors(_lu,_lv);
}
function aroLiga(){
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

/* ---------- modelo ---------- */
var MODEL=null,BONE={},MATS=[],ready=false,onReady=[];
var CHARS=[["maniqui","Maniquí","../modelos/maniqui.js"],["shannon","Shannon","../modelos/shannon.js"],["jackie","Jackie","../modelos/jackie.js"]];
/* El personaje por defecto sale del genero que pusiste: mujer -> Jackie,
   hombre -> Shannon, no binario -> Maniqui. Antes era siempre Jackie para
   todos, que no tenia ningun sentido. Si lo elegiste a mano alguna vez queda
   marcado y desde entonces manda tu eleccion, no el genero. */
function charDeSexo(sx){
 if(sx==="m")return "jackie";
 if(sx==="h")return "shannon";
 if(sx==="x")return "maniqui";
 return "jackie";
}
var CHARID=(function(){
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
  if(typeof loadChar==="function"&&typeof vB!=="undefined"&&vB)
   loadChar(CHARID,function(){try{vB.draw()}catch(e3){}});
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
/* ============================================================
   ESPEJO — lo que anotas aquí sube a tu cuenta, y al entrar en
   otro teléfono baja solo. Sin sesión no hace absolutamente
   nada: la app sigue funcionando entera y sin internet.
   La unidad de sincronización es el día: para cada día tocado
   se borra lo que había en la nube y se sube lo de ahora. Así
   borrar una comida acá también la borra allá, sin inventar
   mecanismos raros.
   ============================================================ */
var ESPEJO=(function(){
 var VENT=400;            /* días hacia atrás que se miran */
 var TROZO=60;            /* fechas por petición, para no armar URLs gigantes */
 var pend={}, timer=0, yendo=false, cola=false, bajando=false;
 var estado={ultima:0,error:"",subiendo:false};

 function esFecha(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)}
 function limite(){return new Date(Date.now()-VENT*86400000).toISOString().slice(0,10)}
 function hoyISO(){return new Date().toISOString().slice(0,10)}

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
 function filaPerfil(uid){
  var o=jsonDe("g.onb","{}");
  return {id:uid,
   nombre:LSget("g.user")||null,
   /* Subia solo la foto que te sacaste tu. Si entrabas con Google y no te
      habias subido ninguna, viajaba null y tus amigos te veian sin foto. */
   foto:(function(){var f=usuarioFoto();return f?String(f).slice(0,24000):null})(),
   sexo:uno(o.sexo,["h","m","x"],null),
   anio:dentro(o.anio,1920,2020),
   estatura:dentro(o.alt,120,230),
   peso:dentro(o.peso,30,250),
   objetivo:uno(o.obj,["masa","peso","tono","fuerza"],null),
   nivel:dentro(LSget("g.nivel"),1,3)||2,
   lugar:uno(LSget("g.lugar"),["casa","equipo"],"equipo"),
   dieta:uno(LSget("g.dieta"),["normal","vegano"],"normal"),
   tema:LSget("g.theme")||"dia",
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
 function sube(completo){
  if(!window.NUBE||!NUBE.hay())return Promise.resolve(false);
  if(yendo){cola=true;return Promise.resolve(false)}
  var uid=NUBE.uid();if(!uid)return Promise.resolve(false);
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
  var uid=NUBE.uid();if(!uid)return Promise.resolve(false);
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
    if(P.favoritos&&P.favoritos.length)pon("g.fav",JSON.stringify(P.favoritos));
    if(P.equipo)pon("g.equipo",JSON.stringify(P.equipo));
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
  if(k==="g.hist"||k==="g.pesoh"||k==="g.mis"||k==="g.onb"||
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

/* El almacen avisa de cada cambio y ESPEJO decide que hacer con el. Antes era
   al reves: la capa de datos llamaba a la nube directamente, que es la capa
   de arriba llamando hacia abajo al reves de como debe ser. */
alGuardar(function(k){ try{ESPEJO.marca(k)}catch(e){} });
try{window.ESPEJO=ESPEJO}catch(e){}


/* ejercicios propios del perfil */
function misEj(){try{return JSON.parse(LSget("g.mis")||"[]")||[]}catch(e){return []}}
function guardaMis(a){LSset("g.mis",JSON.stringify(a))}
/* ---------- datos de la persona (primeros pasos) ---------- */
var ONB=(function(){try{return JSON.parse(LSget("g.onb")||"null")||{}}catch(e){return {}}})();
function guardaOnb(){try{LSset("g.onb",JSON.stringify(ONB))}catch(e){}}
/* 1,6 a 2,2 g por kilo es el rango con respaldo para ganar musculo (Morton 2018). Usamos 1,9. */
function metaProt(){
 var kg=Number(ONB.peso)||0;
 if(!(kg>=30&&kg<=250))return 150;
 return Math.max(80,Math.min(220,Math.round(kg*1.9/5)*5));
}
function esMujer(){return ONB.sexo==="m"}
/* La edad si cambia cosas, y hasta ahora no cambiaba ninguna.
   - Menos de 18: la meta se muestra como referencia y no como deber. Contar
     gramos a esa edad es justo lo que la evidencia desaconseja.
   - 65 o mas: la misma cantidad rinde menos si va toda junta (resistencia
     anabolica). Lo que sirve es repartirla: unos 0,4 g por kilo en cada una
     de 3 comidas (Moore 2015; revision 2023 en Nutrients).
   La cifra diaria no cambia: 1,9 g por kilo sigue dentro del rango con
   respaldo a cualquier edad adulta. Lo que cambia es el consejo. */
function edadUso(){var e=Number(ONB.edad);return (e>=5&&e<=110)?e:0}
function avisoEdad(){
 var e=edadUso(); if(!e)return "";
 if(e<18)return "Tienes "+e+". A tu edad rinde mucho m\u00e1s comer variado y suficiente que contar gramos: toma la meta como referencia, no como obligaci\u00f3n. Si entrenas en serio, que la revise un nutricionista.";
 if(e>=65){
  var kgp=Number(ONB.peso)||0, pm=kgp?Math.round(kgp*0.4/5)*5:0;
  return "Desde los 65 el cuerpo responde menos a la prote\u00edna, as\u00ed que toda junta rinde menos. Rep\u00e1rtela en 3 comidas"+(pm?(" de unos "+pm+" g cada una"):"")+".";
 }
 return "";
}
/* Partir en el nivel mas alto a los 14 o a los 70 no es ambicion, es como se
   lesiona la gente. Solo es una sugerencia la primera vez: tu eleccion manda. */
function nivelSugerido(){var e=edadUso();return (e&&(e<16||e>=65))?1:2}
function usuarioNom(){return LSget("g.user")||""}
/* Dos fotos distintas y una sola ranura: la de Google se guardaba encima de
   la que subia el usuario, asi que el selector de foto no servia de nada si
   entrabas con Google. Ahora cada una tiene su sitio. Manda la propia, que
   la eligio a proposito; si no hay, la de Google; si tampoco, las iniciales. */
function fotoMia(){return LSget("g.foto")||""}
function fotoGoogle(){return LSget("g.fotoG")||""}
function usuarioFoto(){return fotoMia()||fotoGoogle()}
function iniDe(n){
 return String(n||"Invitado").trim().split(/\s+/)
  .map(function(w){return w.charAt(0)}).join("").slice(0,2).toUpperCase();
}
/* Pone la foto solo si de verdad carga. Las de Google caducan y el navegador
   a veces las bloquea; cuando pasaba quedaba el circulo vacio con la letra
   encima. Si la imagen falla se ven las iniciales, y nunca las dos cosas. */
function ponFoto(el,f,ini){
 if(!el)return;
 el.textContent=ini||"";
 el.classList.remove("ph"); el.style.backgroundImage="";
 if(!f)return;
 var im=new Image();
 im.onload=function(){el.classList.add("ph");el.style.backgroundImage='url("'+String(f).replace(/["\\]/g,"")+'")';el.textContent=""};
 im.src=f;
}
function b64buf(t){var bin=atob(t),u8=new Uint8Array(bin.length);
 for(var i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);return u8.buffer}
/* ====== catalogo de ejercicios ====== */
// Catalogo de ejercicios -> musculos del atlas Z-Anatomy
// Los nombres de musculo son EXACTOS a las mallas de mus_opt.glb
var EST={
 pa  :{n:"Polea alta",    ic:"↓"},
 pb  :{n:"Polea baja",    ic:"↑"},
 dom :{n:"Barra dominadas",ic:"⧉"},
 bar :{n:"Barra y ganchos",ic:"—"},
 mn  :{n:"Mancuernas",    ic:"⚫"},
 pal :{n:"Brazos palanca",ic:"↗"},
 piso:{n:"Piso",          ic:"▬"},
 liga:{n:"Ligas",         ic:"〜"}
};
const DORSAL=["Latissimus dorsi muscle"], TMAY=["Teres major muscle"], TMEN=["Teres minor muscle"],
 INFRA=["Infraspinatus muscle"], SUPRA=["Supraspinatus muscle"], SUBESC=["Subscapularis muscle"],
 ROMB=["Rhomboid major muscle","Rhomboid minor muscle"],
 TRAPS=["Descending part of trapezius muscle"], TRAPM=["Transverse part of trapezius muscle"],
 TRAPI=["Ascending part of trapezius muscle"],
 BIC=["Long head of biceps brachii","Short head of biceps brachii"],
 BRAQ=["Brachialis muscle"], BRQR=["Brachioradialis muscle"],
 TRI=["Long head of triceps brachii","Lateral head of triceps brachii","Medial head of triceps brachii"],
 TRIL=["Long head of triceps brachii"], ANC=["Anconeus muscle"],
 DANT=["Clavicular part of deltoid muscle"], DLAT=["Acromial part of deltoid muscle"],
 DPOS=["Scapular spinal part of deltoid muscle"],
 PEC=["Clavicular head of pectoralis major muscle","Sternocostal head of pectoralis major muscle","(Abdominal part of pectoralis major muscle)"],
 PECS=["Sternocostal head of pectoralis major muscle","(Abdominal part of pectoralis major muscle)"],
 PECC=["Clavicular head of pectoralis major muscle"], PECM=["Pectoralis minor muscle"],
 SERR=["Serratus anterior muscle"], ELEV=["Levator scapulae"],
 ABS=["Rectus abdominis muscle"], OBL=["External abdominal oblique muscle","Internal abdominal oblique muscle"],
 TRANS=["Transversus abdominis muscle"], QL=["Quadratus lumborum muscle"],
 PSOAS=["Psoas major"],
 ERE=["Iliocostalis lumborum muscle","Iliocostalis thoracis muscle","Longissimus thoracis muscle","Spinalis thoracis muscle"],
 GMAX=["Gluteus maximus muscle"], GMED=["Gluteus medius muscle","Gluteus minimus muscle"],
 CUAD=["Rectus femoris muscle","Vastus lateralis muscle","Vastus medialis muscle","Vastus intermedius muscle"],
 ISQ=["Long head of biceps femoris","Short head of biceps femoris","Semitendinosus muscle","Semimembranosus muscle"],
 ADU=["Adductor magnus","Adductor longus","Adductor brevis","Gracilis muscle"],
 GEM=["Medial head of gastrocnemius","Lateral head of gastrocnemius"], SOL=["Soleus muscle"],
 TIB=["Tibialis anterior muscle"],
 ANTE=["Flexor carpi radialis","Humeral head of flexor carpi ulnaris","Extensor carpi radialis longus","Extensor carpi radialis brevis"];
const J=(...a)=>[].concat(...a);
var EJ=[
// ---- POLEA ALTA ----
{id:"ja",n:"Jalón al pecho, agarre amplio",e:"pa",niv:1,p:J(DORSAL,TMAY),s:J(ROMB,TRAPM,BIC,BRAQ,DPOS),t:"Codos hacia abajo y atrás, pecho al frente."},
{id:"jal_neu",n:"Jalón agarre neutro",e:"pa",niv:1,p:J(DORSAL,TMAY),s:J(BRAQ,BIC,ROMB,TRAPM),t:"Agarre estrecho, tira hasta el pecho alto."},
{id:"jal_tras",n:"Jalón tras nuca",e:"pa",niv:3,p:J(DORSAL,TRAPM),s:J(ROMB,DPOS,TMAY),t:"Solo si tienes hombro sano y movilidad."},
{id:"pull_rec",n:"Pullover en polea, brazo recto",e:"pa",niv:2,p:J(DORSAL),s:J(TRIL,TMAY,PECS,SERR),t:"Brazos casi rectos, solo gira el hombro."},
{id:"et",n:"Extensión de tríceps en polea",e:"pa",niv:1,p:J(TRI),s:J(ANC,ANTE),t:"Codos pegados al cuerpo, solo abre el antebrazo."},
{id:"fp",n:"Face pull",e:"pa",niv:1,p:J(DPOS,ROMB),s:J(TRAPM,INFRA,TMEN),t:"Tira a la cara, codos altos. Salva el hombro."},
// ---- POLEA BAJA ----
{id:"rp",n:"Remo sentado en polea",e:"pb",niv:1,p:J(DORSAL,ROMB),s:J(TRAPM,TRAPI,BIC,BRAQ,DPOS),t:"Espalda recta, junta los omóplatos."},
{id:"curl_pb",n:"Curl de bíceps en polea",e:"pb",niv:1,p:J(BIC),s:J(BRAQ,BRQR,ANTE),t:"Tensión constante, codos quietos."},
{id:"ment_pb",n:"Remo al mentón en polea",e:"pb",niv:2,p:J(DLAT,TRAPS),s:J(DANT,BIC,ELEV),t:"Codos por sobre las muñecas, sube hasta el pecho."},
{id:"front_pb",n:"Elevación frontal en polea",e:"pb",niv:1,p:J(DANT),s:J(DLAT,PECC,SERR),t:"Brazo recto, sube hasta la altura del hombro."},
{id:"enc_pb",n:"Encogimientos en polea",e:"pb",niv:1,p:J(TRAPS),s:J(ELEV,TRAPM),t:"Sube los hombros a las orejas, sin girar."},
{id:"glut_pb",n:"Patada de glúteo en polea",e:"pb",niv:2,p:J(GMAX),s:J(ISQ,ERE),t:"Tobillo en la polea, lleva el talón atrás."},
{id:"apert_pb",n:"Aperturas bajas a altas",e:"pb",niv:2,p:J(PECC,DANT),s:J(SERR,PECM),t:"De la cadera al pecho, brazos semirrectos."},
// ---- BARRA DE DOMINADAS ----
{id:"dom_amp",n:"Dominadas agarre amplio",e:"dom",niv:3,p:J(DORSAL,TMAY),s:J(ROMB,TRAPM,BIC,INFRA),t:"Lleva el pecho a la barra, codos abajo."},
{id:"dom_neu",n:"Dominadas agarre neutro",e:"dom",niv:2,p:J(DORSAL,BRAQ),s:J(BIC,TMAY,ROMB),t:"El agarre más amable para el codo."},
{id:"dom_sup",n:"Dominadas supinas (chin-up)",e:"dom",niv:2,p:J(BIC,DORSAL),s:J(BRAQ,TMAY,ABS),t:"Palmas hacia ti. La variante con más bíceps."},
{id:"er",n:"Elevación de rodillas colgado",e:"dom",niv:2,p:J(ABS,PSOAS),s:J(OBL,TRANS,ANTE),t:"Sube las rodillas al pecho, sin balanceo."},
{id:"colg_act",n:"Colgado activo de escápulas",e:"dom",niv:1,p:J(TRAPI,DORSAL),s:J(ROMB,TRAPM,ANTE),t:"Cuelga y baja los hombros sin doblar el codo."},
// ---- BARRA Y GANCHOS ----
{id:"se",n:"Sentadilla con barra",e:"bar",niv:2,p:J(CUAD,GMAX),s:J(ADU,ERE,ISQ,SOL),t:"Barra en el trapecio, baja hasta el paralelo."},
{id:"sent_fron",n:"Sentadilla frontal",e:"bar",niv:3,p:J(CUAD),s:J(GMAX,ABS,ERE,TRAPS),t:"Barra al frente. Más cuádriceps, más core."},
{id:"pm",n:"Press militar de pie",e:"bar",niv:2,p:J(DANT,DLAT),s:J(TRI,SERR,TRAPS,ABS),t:"Glúteo y abdomen apretados, no arquees."},
{id:"rb",n:"Remo con barra",e:"bar",niv:2,p:J(DORSAL,ROMB),s:J(TRAPM,DPOS,BIC,ERE),t:"Tronco inclinado, tira al ombligo."},
{id:"rm",n:"Peso muerto rumano",e:"bar",niv:2,p:J(ISQ,GMAX),s:J(ERE,QL,DORSAL,ANTE),t:"Cadera atrás, barra pegada a la pierna."},
{id:"en",n:"Encogimientos con barra",e:"bar",niv:1,p:J(TRAPS),s:J(ELEV,TRAPM,ANTE),t:"Solo suben los hombros. Nada de girar."},
{id:"cu",n:"Curl con barra",e:"bar",niv:1,p:J(BIC),s:J(BRAQ,BRQR,ANTE),t:"Codos fijos al costado."},
{id:"rack_pull",n:"Rack pull desde pines",e:"bar",niv:3,p:J(ERE,TRAPS),s:J(DORSAL,GMAX,ISQ,ANTE),t:"Barra a la altura de la rodilla. Espalda neutra."},
{id:"za",n:"Zancadas con mancuernas",e:"mn",niv:2,p:J(CUAD,GMAX),s:J(ISQ,ADU,GMED,SOL),t:"Paso largo, rodilla de atrás al suelo."},
// ---- MANCUERNAS ----
{id:"pp",n:"Press de piso con mancuernas",e:"mn",niv:1,p:J(PECS,TRI),s:J(DANT,SERR),t:"Codos a 45°, frena cuando el brazo toca el piso."},
{id:"el",n:"Elevaciones laterales",e:"mn",niv:1,p:J(DLAT),s:J(DANT,TRAPS,SUPRA),t:"Sube hasta el hombro, codo apenas doblado."},
{id:"pa",n:"Pájaros (elevación posterior)",e:"mn",niv:2,p:J(DPOS),s:J(ROMB,TRAPM,INFRA,TMEN),t:"Tronco inclinado, abre hacia afuera, no hacia arriba."},
{id:"curl_mart",n:"Curl martillo",e:"mn",niv:1,p:J(BRQR,BRAQ),s:J(BIC,ANTE),t:"Palmas enfrentadas todo el recorrido."},
{id:"tri_sent",n:"Extensión de tríceps sentado",e:"mn",niv:1,p:J(TRI),s:J(ANC,SERR),t:"Codos pegados a la cabeza, solo abre el antebrazo."},
{id:"remo_1m",n:"Remo a una mano",e:"mn",niv:1,p:J(DORSAL,ROMB),s:J(TRAPM,DPOS,BIC,OBL),t:"Tira al bolsillo, no al pecho."},
{id:"ph",n:"Press de hombros con mancuernas",e:"mn",niv:1,p:J(DANT,DLAT),s:J(TRI,SERR,TRAPS),t:"Sube recto sobre la cabeza, sin arquear la espalda."},
{id:"arnold",n:"Press Arnold",e:"mn",niv:2,p:J(DANT,DLAT),s:J(DPOS,TRI,SERR),t:"Gira las palmas mientras subes."},
{id:"sent_cop",n:"Sentadilla goblet",e:"mn",niv:1,p:J(CUAD,GMAX),s:J(ADU,ABS,ERE),t:"Mancuerna al pecho. La mejor para aprender a sentarte."},
// ---- BRAZOS DE PALANCA ----
{id:"press_pal",n:"Press en brazo de palanca",e:"pal",niv:2,p:J(DANT,PECC),s:J(TRI,SERR,ABS),t:"Empuja arriba y al frente, en diagonal."},
{id:"remo_pal",n:"Remo en brazo de palanca",e:"pal",niv:2,p:J(DORSAL,ROMB),s:J(TRAPM,BIC,DPOS,ERE),t:"Tira el codo hacia atrás y abajo."},
// ---- PISO ----
{id:"pl",n:"Plancha",e:"piso",niv:1,p:J(TRANS,ABS),s:J(OBL,SERR,GMAX,QL),t:"Costillas abajo, glúteo apretado. Línea recta."},
{id:"plan_lat",n:"Plancha lateral",e:"piso",niv:2,p:J(OBL,QL),s:J(TRANS,GMED,SERR),t:"Cadera arriba, no la dejes caer."},
{id:"puente",n:"Puente de glúteo",e:"piso",niv:1,p:J(GMAX),s:J(ISQ,ERE,TRANS),t:"Empuja con el talón, aprieta arriba."},
// ---- LIGAS ----
{id:"rot_liga",n:"Rotación externa con liga",e:"liga",niv:1,p:J(INFRA,TMEN),s:J(DPOS,ROMB),t:"Codo pegado al costado. Protege el hombro."},
{id:"abd_liga",n:"Abducción de cadera con liga",e:"liga",niv:1,p:J(GMED),s:J(GMAX,QL),t:"Liga sobre la rodilla, abre sin mover el tronco."}
];
var PORMUS=(()=>{const m={};EJ.forEach(e=>{e.p.forEach(x=>{(m[x]=m[x]||[]).push(e.id)})});return m})();

/* ================= Atlas anatómico 3D ================= */
window.A3=window.A3||null;var A3={ready:false,busy:false,host:null,ren:null,sc:null,cam:null,grp:null,M:[],
        yaw:0,pitch:0,dist:3.2,cy:0,lastP:null,need:false};
var A3MAT={},A3LIT={p:new Set(),s:new Set()};
function a3key(s){return String(s||"").replace(/[^a-z0-9]/gi,"").toLowerCase().replace(/\d+$/,"")}
function a3set(list){var w=new Set();(list||[]).forEach(function(n){var k=a3key(n);w.add(k);w.add(k+"l");w.add(k+"r")});return w}
var ES={
 "latissimusdorsimuscle":"Dorsal ancho","teresmajormuscle":"Redondo mayor","teresminormuscle":"Redondo menor",
 "infraspinatusmuscle":"Infraespinoso","supraspinatusmuscle":"Supraespinoso","subscapularismuscle":"Subescapular",
 "rhomboidmajormuscle":"Romboides mayor","rhomboidminormuscle":"Romboides menor","levatorscapulae":"Elevador de la escápula",
 "descendingpartoftrapeziusmuscle":"Trapecio superior","transversepartoftrapeziusmuscle":"Trapecio medio",
 "ascendingpartoftrapeziusmuscle":"Trapecio inferior",
 "clavicularpartofdeltoidmuscle":"Deltoides anterior","acromialpartofdeltoidmuscle":"Deltoides lateral",
 "scapularspinalpartofdeltoidmuscle":"Deltoides posterior",
 "clavicularheadofpectoralismajormuscle":"Pectoral superior","sternocostalheadofpectoralismajormuscle":"Pectoral mayor",
 "abdominalpartofpectoralismajormuscle":"Pectoral inferior","pectoralisminormuscle":"Pectoral menor",
 "longheadofbicepsbrachii":"Bíceps, porción larga","shortheadofbicepsbrachii":"Bíceps, porción corta",
 "brachialismuscle":"Braquial","brachioradialismuscle":"Braquiorradial",
 "longheadoftricepsbrachii":"Tríceps, porción larga","lateralheadoftricepsbrachii":"Tríceps, porción lateral",
 "medialheadoftricepsbrachii":"Tríceps, porción medial","anconeusmuscle":"Ancóneo",
 "serratusanteriormuscle":"Serrato anterior","rectusabdominismuscle":"Recto abdominal",
 "externalabdominalobliquemuscle":"Oblicuo externo","internalabdominalobliquemuscle":"Oblicuo interno",
 "transversusabdominismuscle":"Transverso del abdomen","quadratuslumborummuscle":"Cuadrado lumbar",
 "psoasmajor":"Psoas mayor","gluteusmaximusmuscle":"Glúteo mayor","gluteusmediusmuscle":"Glúteo medio",
 "gluteusminimusmuscle":"Glúteo menor","rectusfemorismuscle":"Recto femoral","vastuslateralismuscle":"Vasto lateral",
 "vastusmedialismuscle":"Vasto medial","vastusintermediusmuscle":"Vasto intermedio",
 "longheadofbicepsfemoris":"Femoral, porción larga","shortheadofbicepsfemoris":"Femoral, porción corta",
 "semitendinosusmuscle":"Semitendinoso","semimembranosusmuscle":"Semimembranoso",
 "adductormagnus":"Aductor mayor","adductorlongus":"Aductor largo","adductorbrevis":"Aductor corto",
 "gracilismuscle":"Recto interno","sartoriusmuscle":"Sartorio","pectineusmuscle":"Pectíneo",
 "medialheadofgastrocnemius":"Gemelo interno","lateralheadofgastrocnemius":"Gemelo externo",
 "soleusmuscle":"Sóleo","tibialisanteriormuscle":"Tibial anterior",
 "iliocostalislumborummuscle":"Iliocostal lumbar","iliocostalisthoracismuscle":"Iliocostal torácico",
 "longissimusthoracismuscle":"Dorsal largo","spinalisthoracismuscle":"Espinoso torácico",
 "flexorcarpiradialis":"Flexor radial del carpo","extensorcarpiradialislongus":"Extensor radial largo",
 "extensorcarpiradialisbrevis":"Extensor radial corto","sternocleidomastoidmuscle":"Esternocleidomastoideo"};
function a3nom(raw){var k=a3key(raw);
 if(ES[k])return ES[k];
 if(k.length>1&&(k.slice(-1)==="l"||k.slice(-1)==="r")&&ES[k.slice(0,-1)])return ES[k.slice(0,-1)];
 return String(raw||"").replace(/_/g," ").replace(/\s*(muscle|musclel|muscler)$/i,"").trim();}
function a3ungz(buf){
 if(typeof DecompressionStream==="undefined")return Promise.resolve(buf);
 return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();}
window.A3=A3;
A3.init=function(host){
 if(A3.host)return; A3.host=host;
 A3.ren=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
 A3.prFino=Math.min(devicePixelRatio||1,2);
 A3.prRapido=Math.min(devicePixelRatio||1,1);
 A3.ren.setPixelRatio(A3.prFino);
 A3.ren.outputColorSpace=THREE.SRGBColorSpace;
 A3.ren.toneMapping=THREE.ACESFilmicToneMapping; A3.ren.toneMappingExposure=1.06;
 host.appendChild(A3.ren.domElement);
 A3.ren.domElement.style.cssText="width:100%;height:100%;display:block";
 A3.sc=new THREE.Scene();
 A3.cam=new THREE.PerspectiveCamera(30,1,0.01,100);
 A3.sc.add(new THREE.HemisphereLight(0xdce8ff,0x1e222c,1.2));
 A3.kl=new THREE.DirectionalLight(0xfff6ec,2.2); A3.kl.position.set(-1.2,1.8,2.6); A3.sc.add(A3.kl);
 var fl=new THREE.DirectionalLight(0x9ec4ff,0.9); fl.position.set(2.2,.6,-1.8); A3.sc.add(fl);
 A3MAT.mus =new THREE.MeshStandardMaterial({color:0xDFE2E7,roughness:.55});
 A3MAT.pri =new THREE.MeshStandardMaterial({color:0xE2362A,roughness:.45,emissive:0x450b06,emissiveIntensity:1});
 A3MAT.sec =new THREE.MeshStandardMaterial({color:0xF2A33C,roughness:.5,emissive:0x3a2103,emissiveIntensity:.8});
 A3MAT.hue =new THREE.MeshStandardMaterial({color:0xE9E3D6,roughness:.62});
 A3MAT.sel =new THREE.MeshStandardMaterial({color:0xF2A33C,roughness:.32,metalness:.05,
   emissive:0xF2A33C,emissiveIntensity:.55});
 a3drag(A3.ren.domElement);
};
A3.load=function(done){
 if(A3.ready){done&&done();return}
 if(A3.busy){A3.need=true;return}
 A3.busy=true;
 Promise.all([import("../modelos/atlas.js"),import("../modelos/huesos.js")])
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
 var fs=A3.fusiones||[],i;
 for(i=0;i<fs.length;i++){A3.sc.remove(fs[i]);if(fs[i].geometry)fs[i].geometry.dispose()}
 A3.fusiones=[];
 A3.sc.traverse(function(o){
  if(o.isMesh&&o.__visPrev!==undefined){o.visible=o.__visPrev;o.__visPrev=undefined}
 });
};
A3.fusiona=function(){
 if(!A3.ready)return;
 try{
  A3.desfusiona();
  A3.sc.updateMatrixWorld(true);
  var grupos=[],idx=[],i;
  A3.sc.traverse(function(o){
   if(!o.isMesh||o.__fus||!o.visible)return;
   var m=o.material;
   if(m!==A3MAT.mus&&m!==A3MAT.hue)return;      /* los encendidos siguen sueltos */
   var k=idx.indexOf(m);
   if(k<0){k=idx.length;idx.push(m);grupos.push([])}
   grupos[k].push(o);
  });
  for(i=0;i<grupos.length;i++){
   var lista=grupos[i];
   if(lista.length<8)continue;
   var geos=[],j;
   for(j=0;j<lista.length;j++){
    var g=lista[j].geometry.clone();
    try{deinterleaveGeometry(g)}catch(e2){}    /* meshopt entrelaza los atributos */
    g.applyMatrix4(lista[j].matrixWorld);
    /* el lado derecho del cuerpo son copias en espejo: al fusionarlas quedan
       del revés y se ven oscuras, así que hay que dar vuelta los triángulos */
    if(lista[j].matrixWorld.determinant()<0){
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
    geos.push(g);
   }
   var un=mergeGeometries(geos,false);
   for(j=0;j<geos.length;j++)geos[j].dispose();
   if(!un)continue;
   for(j=0;j<lista.length;j++){lista[j].__visPrev=lista[j].visible;lista[j].visible=false}
   var f=new THREE.Mesh(un,idx[i]);
   f.__fus=true;f.frustumCulled=false;
   A3.sc.add(f);A3.fusiones.push(f);
  }
 }catch(err){ try{A3.desfusiona()}catch(e3){} }
};
/* se hace después de pintar, para que el toque se sienta instantáneo */
var _fusT=0;
A3.fusionaLuego=function(){
 clearTimeout(_fusT);
 _fusT=setTimeout(function(){A3.fusiona();A3.draw()},40);
};
A3.apply=function(){ if(!A3.ready)return;
 var sel=A3.sel;
 for(var i=0;i<A3.M.length;i++){var k=a3key(A3.M[i].name);
  if(sel&&k.replace(/(l|r)$/,'')===sel){A3.M[i].material=A3MAT.sel;continue}
  A3.M[i].material=A3LIT.p.has(k)?A3MAT.pri:(A3LIT.s.has(k)?A3MAT.sec:A3MAT.mus)}
 A3.fusionaLuego()};
A3.resize=function(){ if(!A3.ren||!A3.host)return;
 var w=A3.host.clientWidth||300,h=A3.host.clientHeight||400;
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

function loadChar(id,done){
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
loadChar(CHARID);
function applyStyle(){
 MATS.forEach(function(m){
  var joint=(m.name||"").indexOf("Joints")>=0;
  if(STYLE==="holo"){m.color.set(C_HOLO);m.wireframe=true;m.emissive.set(C_HOLO);m.emissiveIntensity=0.5;m.transparent=true;m.opacity=0.9}
  else{m.wireframe=false;m.transparent=false;m.opacity=1;m.emissive.set("#000000");
   m.color.set(m.map?"#ffffff":(joint?C_JOINT:C_SKIN))}
  m.needsUpdate=true});
}

/* ---------- posado por huesos ---------- */
var _a=new THREE.Vector3(),_b=new THREE.Vector3(),_q=new THREE.Quaternion(),_pq=new THREE.Quaternion(),_wq=new THREE.Quaternion();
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
var _S=new THREE.Vector3(),_E=new THREE.Vector3(),_H=new THREE.Vector3(),
    _U=new THREE.Vector3(),_V=new THREE.Vector3(),_E2=new THREE.Vector3(),_D=new THREE.Vector3();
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
var _sv=new THREE.Vector3();
var APOYO={y:0,cx:0,cz:0,r:30};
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
function snapshot(){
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
var POLE_ARM=new THREE.Vector3(0.2,-1,-0.25), POLE_KNEE=new THREE.Vector3(0,0,1);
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
function pose(p){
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
  var _pq=new THREE.Quaternion(), _ps=new THREE.Vector3();
  BONE.Hips.parent.getWorldQuaternion(_pq); _pq.invert();
  BONE.Hips.parent.getWorldScale(_ps);
  var _hd=new THREE.Vector3(0,Math.max(-26,Math.min(26,p.hipW)),0).applyQuaternion(_pq);
  BONE.Hips.position.x+=_hd.x/(_ps.x||1);
  BONE.Hips.position.y+=_hd.y/(_ps.y||1);
  BONE.Hips.position.z+=_hd.z/(_ps.z||1);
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
  var _fr=new THREE.Vector3(0,0,1).applyQuaternion(MODEL.quaternion);
  o.pecho=[+_fr.x.toFixed(2),+_fr.y.toFixed(2),+_fr.z.toFixed(2)];
  o.scale=+(MODEL.scale.y.toFixed(3));o.target=[Math.round(p.hx),Math.round(p.hy),Math.round(p.hz)];
  var bb=new THREE.Box3().setFromObject(MODEL);o.bbox=[Math.round(bb.min.y),Math.round(bb.max.y)];
  window.__probe=o}}catch(e){window.__probe={err:String(e)}}
}

var MPOS={hombro:[["LeftArm",0,0,0],["RightArm",0,0,0]],pecho:[["Spine2",0,4,10]],
 dorsal:[["Spine1",-11,2,-9],["Spine1",11,2,-9]],trapecio:[["Neck",0,-4,-8]],
 biceps:[["LeftForeArm",0,6,6],["RightForeArm",0,6,6]],triceps:[["LeftForeArm",0,6,-7],["RightForeArm",0,6,-7]],
 abdomen:[["Spine",0,6,10]],gluteo:[["Hips",-8,-2,-10],["Hips",8,-2,-10]],
 cuadriceps:[["LeftLeg",0,18,7],["RightLeg",0,18,7]],isquios:[["LeftLeg",0,18,-8],["RightLeg",0,18,-8]],
 gemelo:[["LeftFoot",0,18,-7],["RightFoot",0,18,-7]]};
var _v=new THREE.Vector3();
function glow(list){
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
var _pL=new THREE.Vector3(),_pR=new THREE.Vector3(),_pM=new THREE.Vector3();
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
function Viewer(host){
 var self=this; self.host=host; self.yaw=-26*RAD; self.pitch=0.10; self.zoom=1; self.px=0; self.py=0;
 self.pose=null; self.hot=[]; self.rack=null;
 self.resize=function(){attach(self);var w=host.clientWidth||330,h=host.clientHeight||420;
  ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
 self.draw=function(){attach(self);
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
function attach(v){ try{window.ACTIVE=v}catch(e){}if(ENGhost!==v.host){v.host.insertBefore(cv,v.host.firstChild);ENGhost=v.host;
 var w=v.host.clientWidth||330,h=v.host.clientHeight||420;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
 ACTIVE=v}
var ENGhost=null,ACTIVE=null;
var PANMODE=false;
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

function views(el,vw){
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
function styleRow(el,on){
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

var MUS=[
{k:"hombro",v:-26,n:"Deltoides (hombro)",w:"El casquete redondo que corona el brazo.",
 d:"Levanta el brazo hacia los lados, al frente y hacia arriba.",e:"Elevaciones laterales · Press militar · Press de hombros",
 why:"Es el que levanta cualquier cosa por encima de la cabeza. Mantenerlo fuerte es lo que cuida el hombro con los años."},
{k:"pecho",v:0,n:"Pectoral",w:"La placa ancha del frente, bajo la clavícula.",
 d:"Empuja hacia adelante y junta los brazos.",e:"Press de piso · Flexiones",
 why:"Es el que empuja: una puerta pesada, el suelo al levantarte, un coche cuesta arriba."},
{k:"dorsal",v:180,n:"Dorsal ancho",w:"El abanico grande de la espalda, justo bajo la axila.",
 d:"Tira los brazos hacia abajo y hacia el cuerpo.",e:"Jalón al pecho · Remo con barra · Remo en polea",
 why:"Sostiene la espalda cuando cargas o tiras de algo. Es el que evita que los hombros se vayan adelante."},
{k:"trapecio",v:180,n:"Trapecio",w:"La zona entre el cuello y los hombros, y el centro de la espalda alta.",
 d:"Sube los hombros y junta los omóplatos.",e:"Encogimientos · Face pull · Remo",
 why:"Da volumen al cuello y es el que te sostiene los hombros atrás. Postura."},
{k:"biceps",v:0,n:"Bíceps",w:"El bulto del frente del brazo.",
 d:"Dobla el codo.",e:"Curl · Jalón al pecho · Remo",
 why:"Acerca las cosas al cuerpo: una bolsa, una caja, un niño en brazos."},
{k:"triceps",v:180,n:"Tríceps",w:"Toda la parte de atrás del brazo.",
 d:"Estira el codo.",e:"Extensión en polea · Press militar · Press de piso",
 why:"Son dos tercios del grosor del brazo, bastante más que el bíceps. Si quieres brazos, es acá."},
{k:"abdomen",v:0,n:"Abdomen",w:"La franja del frente, entre las costillas y la cadera.",
 d:"Flexiona el tronco y aguanta firme la cintura.",e:"Plancha · Elevación de rodillas",
 why:"Es el cinturón que protege la espalda baja en todo lo demás que hagas."},
{k:"gluteo",v:180,n:"Glúteo",w:"El músculo grande de la cadera, por detrás.",
 d:"Empuja la cadera hacia adelante y te endereza.",e:"Sentadilla · Peso muerto rumano · Zancadas",
 why:"Es el músculo más fuerte del cuerpo y el que te sostiene derecho de pie."},
{k:"cuadriceps",v:0,n:"Cuádriceps",w:"Todo el frente del muslo.",
 d:"Estira la rodilla.",e:"Sentadilla · Zancadas",
 why:"Es el que te levanta de la silla y te sube las escaleras. El primero que se pierde si dejas de usarlo."},
{k:"isquios",v:180,n:"Isquiotibiales",w:"La parte de atrás del muslo.",
 d:"Dobla la rodilla y lleva la cadera hacia atrás.",e:"Peso muerto rumano",
 why:"Es donde debes sentir el tirón en el rumano. Si lo sientes en la espalda, lo haces mal."},
{k:"gemelo",v:180,n:"Gemelos",w:"El bulto de atrás de la pierna, bajo la rodilla.",
 d:"Te pone en punta de pie.",e:"Sentadilla · Zancadas · Tu partido",
 why:"Te sostienen en cada paso y en cada subida. Trabajan solos cuando caminas."}
];



var EX=[
{id:"pm",d:["lun"],n:"Press militar de pie",pl:"s",im:"bar",m:["hombro","triceps","trapecio"],
 cue:"La barra sube <b>pegada a la cara</b> y termina sobre la cabeza, no adelante. Aprieta los glúteos para no arquear la espalda.",
 err:"Empujar la barra hacia adelante y terminar con los brazos delante de la cara.",
 a:{t:90,ua:250,fa:75,th:267,sh:269},b:{t:90,ua:95,fa:90,th:267,sh:269}},
{id:"pp",d:["lun"],n:"Press de piso con mancuernas",pl:"s",im:"db",root:"lie",m:["pecho","triceps","hombro"],
 cue:"Acostado, codos a <b>45 grados</b> del cuerpo. Baja hasta que el codo roce el piso y empuja al techo.",
 err:"Abrir los codos a 90 grados: le carga todo al hombro en vez del pecho.",
 a:{t:90,ua:203,fa:18,th:271,sh:270},b:{t:90,ua:2,fa:0,th:271,sh:270}},
{id:"el",d:["lun","vie"],n:"Elevaciones laterales",pl:"f",im:"db",m:["hombro"],
 cue:"Sube los brazos <b>hacia los lados</b> hasta la altura del hombro, no más. Baja contando 2 segundos.",
 err:"Usar impulso de cadera. Si te balanceas, pesa demasiado: es el error más común del gimnasio.",
 a:{ua:267,fa:268,th:272,sh:270},b:{ua:365,fa:363,th:272,sh:270}},
{id:"et",d:["lun"],n:"Extensión de tríceps en polea",pl:"s",im:"ct",m:["triceps"],
 cue:"<b>Los codos no se mueven</b>, quedan pegados al costado. Solo baja el antebrazo hasta estirar del todo.",
 err:"Despegar los codos del cuerpo y convertirlo en un empujón de hombro.",
 a:{t:90,ua:263,fa:55,th:267,sh:269},b:{t:90,ua:263,fa:-88,th:267,sh:269}},
{id:"pl",d:["lun"],n:"Plancha",pl:"s",root:"prone",m:["abdomen"],
 cue:"Codos bajo los hombros, cuerpo <b>recto como tabla</b>. Aprieta el abdomen y los glúteos. Aguanta 40 segundos.",
 err:"Subir la cadera para descansar, o dejarla caer y arquear la espalda baja.",
 a:{t:90,ua:2,fa:86,th:272,sh:270},b:{t:90,ua:2,fa:86,th:272,sh:270}},
{id:"ja",d:["mar"],n:"Jalón al pecho",pl:"f",im:"ct",m:["dorsal","biceps"],
 cue:"Piensa en llevar <b>los codos abajo y atrás</b>, no en tirar con las manos. Pecho afuera, barra al pecho alto.",
 err:"Tirar solo con los brazos y echarse muy atrás. La espalda casi no trabaja.",
 a:{ua:62,fa:70,th:272,sh:270},b:{ua:-110,fa:35,th:272,sh:270}},
{id:"rb",d:["mar"],n:"Remo con barra",pl:"s",im:"bar",m:["dorsal","trapecio","biceps"],
 cue:"Tronco inclinado 45 grados, <b>espalda recta</b>. Lleva la barra al ombligo y junta los omóplatos.",
 err:"Curvar la espalda baja. Si no puedes mantenerla recta, el peso es demasiado.",
 a:{t:45,ua:270,fa:270,th:255,sh:280},b:{t:45,ua:235,fa:305,th:255,sh:280}},
{id:"rp",d:["mar"],n:"Remo en polea baja",pl:"s",im:"cl",m:["dorsal","trapecio","biceps"],
 cue:"Sentado, pecho afuera. Tira hasta el abdomen y <b>aguanta un segundo</b> apretando la espalda.",
 err:"Mecer el tronco adelante y atrás para ayudarse con el impulso.",
 a:{t:80,ua:345,fa:350,th:355,sh:265},b:{t:92,ua:250,fa:330,th:355,sh:265}},
{id:"fp",d:["mar"],n:"Face pull",pl:"f",im:"ct",m:["trapecio","hombro"],
 cue:"Tira hacia la <b>cara</b>, con los codos altos y abiertos. Las manos terminan a los lados de la cabeza.",
 err:"Bajar los codos y convertirlo en un remo. Pierde todo el efecto sobre la postura.",
 a:{ua:28,fa:22,th:272,sh:270},b:{ua:12,fa:140,th:272,sh:270}},
{id:"cu",d:["mar","vie"],n:"Curl de bíceps",pl:"s",im:"bar",m:["biceps"],
 cue:"<b>Codos quietos</b> al costado del cuerpo. Solo sube el antebrazo. Baja lento.",
 err:"Impulsar con la cadera y mover los codos hacia adelante.",
 a:{t:90,ua:268,fa:270,th:267,sh:269},b:{t:90,ua:275,fa:420,th:267,sh:269}},
{id:"se",d:["mie"],n:"Sentadilla con barra",pl:"s",im:"barback",m:["cuadriceps","gluteo"],
 cue:"Pines de seguridad puestos. Baja hasta que el <b>muslo quede paralelo</b> al piso, pecho arriba.",
 err:"Levantar los talones o dejar caer el pecho adelante.",
 a:{t:90,ua:245,fa:70,th:266,sh:269},b:{t:68,ua:245,fa:70,th:352,sh:248}},
{id:"rm",d:["mie"],n:"Peso muerto rumano",pl:"s",im:"bar",m:["isquios","gluteo"],
 cue:"Piernas casi rectas. <b>Manda la cadera hacia atrás</b> y deja que la barra baje rozando el muslo.",
 err:"Doblar la espalda en vez de la cadera. Si lo sientes en la espalda baja, lo estás haciendo mal.",
 a:{t:90,ua:270,fa:270,th:267,sh:269},b:{t:38,ua:272,fa:272,th:258,sh:275}},
{id:"za",d:["mie"],n:"Zancadas con mancuernas",pl:"s",im:"db",m:["cuadriceps","gluteo"],
 cue:"Paso largo hacia adelante. La <b>rodilla de atrás baja casi al suelo</b> y el tronco se mantiene vertical.",
 err:"Dar un paso corto: la rodilla de adelante se pasa del pie.",
 a:{t:88,ua:270,fa:270,th:266,sh:269,th2:266,sh2:269},b:{t:85,ua:270,fa:270,th:340,sh:250,th2:215,sh2:280}},
{id:"er",d:["mie"],n:"Elevación de rodillas colgado",pl:"s",root:"hang",root:"hang",m:["abdomen"],
 cue:"Colgado de la barra, sube las rodillas <b>sin columpiarte</b>. Lento al bajar.",
 err:"Tomar envión con todo el cuerpo. Si te meces, hazlo con menos recorrido.",
 a:{t:90,ua:90,fa:90,th:268,sh:269},b:{t:90,ua:90,fa:90,th:350,sh:298}},
{id:"ph",d:["vie"],n:"Press de hombros con mancuernas",pl:"f",im:"db",m:["hombro","triceps"],
 cue:"Desde la altura de la oreja hacia arriba. Las mancuernas <b>se juntan arriba</b> sin chocar.",
 err:"Arquear la espalda baja para ayudarse. Aprieta el abdomen.",
 a:{ua:-110,fa:35,th:272,sh:270},b:{ua:95,fa:88,th:272,sh:270}},
{id:"pa",d:["vie"],n:"Pájaros",pl:"f",im:"db",m:["hombro","trapecio"],
 cue:"Inclinado hacia adelante, <b>abre los brazos como alas</b>. Peso muy liviano, se siente atrás del hombro.",
 err:"Encoger los hombros hacia las orejas en vez de abrir los brazos.",
 a:{ua:272,fa:274,bend:52,th:272,sh:270},b:{ua:368,fa:366,bend:52,th:272,sh:270}},
{id:"en",d:["vie"],n:"Encogimientos",pl:"f",im:"barf",m:["trapecio"],
 cue:"Sube los <b>hombros hacia las orejas</b> y aguanta un segundo arriba. Los brazos solo cuelgan.",
 err:"Rotar los hombros en círculos. Es solo arriba y abajo.",
 a:{ua:284,fa:279,shDy:7,th:272,sh:270},b:{ua:284,fa:279,shDy:-7,th:272,sh:270}}
];
/* Recorria solo las claves de A, asi que cualquier valor que apareciera solo
   en B se perdia por el camino y el movimiento no ocurria. Costaba de ver
   porque falla en silencio: la pose sale, pero incompleta. */
function P2(e,t){var A=e.a,B=e.b,o={plane:e.pl,root:e.root||"stand",im:e.im,face:e.face,sup:A.sup,ep:(t<0.5?A.ep:B.ep)};
 var k;
 for(k in A){o[k]=(typeof A[k]==="number"&&typeof B[k]==="number")?A[k]+(B[k]-A[k])*t:A[k]}
 for(k in B){
  if(k in o)continue;
  o[k]=(typeof B[k]==="number")?B[k]*t:B[k];   /* lo que solo esta en B entra desde cero */
 }
 return o}

var IK3={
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
 en:[{hx:28,hy:74,hz:20,sy:0,ep:[.1,-1,-.2]},{hx:28,hy:82,hz:20,sy:7,ep:[.1,-1,-.2]}]
};
EX.forEach(function(e){if(IK3[e.id]){e.a=IK3[e.id][0];e.b=IK3[e.id][1]}});

var CFG={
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
var RM=false;try{RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
var NM={lun:"Lunes",mar:"Martes",mie:"Miércoles",vie:"Viernes"};
var MB={};MUS.forEach(function(m){MB[m.k]=m});


/* ---------- almacenamiento ---------- */
/* todo lo que se guarda pasa por el perfil activo */
/* S viene de nucleo/almacen.js */
function today(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function dayAgo(n){var d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function weekStart(){var d=new Date(),g=(d.getDay()+6)%7;d.setHours(0,0,0,0);d.setDate(d.getDate()-g);return d.getTime()}
function thisWeek(ts){return ts&&Number(ts)>=weekStart()}

var DKEY=["lun","mar","mie","jue","vie","sab","dom"],DNAME={lun:"Lun",mar:"Mar",mie:"Mié",jue:"Jue",vie:"Vie",sab:"Sáb",dom:"Dom"};
var SESS={
 lun:{t:"Empuje",s:"Pecho · Hombros · Tríceps",m:"35 min",x:[["pm",4,"6-8"],["pp",3,"8-10"],["el",4,"12-15"],["et",3,"10-12"],["pl",3,"40 seg"]]},
 mar:{t:"Tracción",s:"Espalda · Postura · Bíceps",m:"35 min",x:[["ja",4,"6-10"],["rb",4,"8-10"],["rp",3,"10-12"],["fp",3,"15"],["cu",3,"10-12"]]},
 mie:{t:"Piernas y core",s:"Corto, pero no opcional",m:"25 min",x:[["se",4,"8"],["rm",3,"10"],["za",3,"10 por pierna"],["er",3,"12"]]},
 jue:{t:"Descanso",rest:"El músculo no crece mientras entrenas, crece hoy. Si quieres moverte, camina 20 o 30 minutos. Nada de pesas."},
 vie:{t:"Hombros y brazos",s:"Corto y específico",m:"35 min",x:[["ph",3,"8-10"],["el",4,"12-15"],["pa",3,"15"],["en",3,"12"],["cu",3,"12"]]},
 sab:{t:"Movimiento libre",rest:"Una hora de lo que te guste: caminar, nadar, bicicleta, bailar, una cancha. El corazón no distingue de qué se trata, solo cuenta que te muevas."},
 dom:{t:"Descanso",rest:"Sin pesas. El cuerpo repara el trabajo de la semana hoy, no mientras entrenas. Si te mueves, que sea suave."}
};
var APOSE={
 pm:[{sh:72,el:-98},{sh:148,el:-8}],
 pp:[{sh:62,el:-92},{sh:72,el:-6}],
 el:[{sh:2},{sh:80}],
 et:[{sh:14,el:-112},{sh:12,el:-6}],
 pl:[{hp:8,dy:12},{hp:8,dy:12}],
 ja:[{sh:152,el:-14},{sh:74,el:-96}],
 rb:[{sh:12,el:-12,dy:10},{sh:22,el:-92,dy:10}],
 rp:[{sh:40,el:-8},{sh:16,el:-88}],
 fp:[{sh:88,el:-18},{sh:92,el:-96}],
 cu:[{el:-4},{el:-104}],
 se:[{},{dy:52,kn:-22,hp:10}],
 rm:[{},{dy:26,hp:6}],
 za:[{},{dy:40,kn:-18}],
 er:[{sh:150,el:-6},{sh:150,el:-6,hp:-58,kn:-62}],
 ph:[{sh:74,el:-96},{sh:146,el:-10}],
 pa:[{sh:14,el:-16,dy:10},{sh:76,el:-16,dy:10}],
 en:[{},{sy:9}]
};
var RESTS={pm:120,pp:110,se:150,rm:130,rb:120,ja:110,za:120,en:90,ph:110,rp:100,cu:75,el:60,et:75,fp:60,pa:60,pl:60,er:70};
var INC={el:1,fp:1,pa:1,er:0,pl:0};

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
var CASA=[
 // ---- nivel 1: nunca ha entrenado ----
 {id:"h_sentsilla",n:"Sentadilla a la silla",niv:1,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ADU.concat(ERE),t:"Siéntate y levántate sin impulso. La silla te marca hasta dónde bajar.",
  a:{hx:16,hy:120,hz:34,dy:0,silla:-17,ep:[.3,-1,-.3]},b:{hx:16,hy:104,hz:40,dy:44,silla:-17,ep:[.3,-1,-.3]}},
 {id:"h_flexpared",n:"Flexiones en la pared",niv:1,e:"piso",m:["pecho","triceps"],
  p:PECS.concat(TRI),s:DANT.concat(SERR),t:"De pie frente a la pared, manos a la altura del pecho.",
  a:{hx:26,hy:140,hz:44,ep:[.6,-.4,.3]},b:{hx:24,hy:140,hz:26,ep:[.8,-.3,.1]}},
 {id:"h_talones",n:"Elevación de talones",niv:1,e:"piso",m:["gemelo"],
  p:GEM.concat(SOL),s:[],t:"Sube a la punta de los pies y baja lento. Apóyate en una pared.",
  a:{hx:18,hy:74,hz:6,fx:11,fy:2,fz:0,pf:0,ep:[.2,-1,-.2]},b:{hx:18,hy:83,hz:6,fx:11,fy:2,fz:0,pf:32,ep:[.2,-1,-.2]}},
 {id:"h_plancharod",n:"Plancha en rodillas",niv:1,e:"piso",m:["abdomen"],
  p:TRANS.concat(ABS),s:OBL.concat(SERR),t:"Apoya las rodillas. Costillas abajo, glúteo apretado.",root:"prone",
  a:{hx:18,hy:8,hz:-80,tilt:9,ln:10,ep:[.4,0,.8]},b:{hx:18,hy:8,hz:-80,tilt:8,ln:-2,ep:[.4,0,.8]}},
 {id:"h_superman",n:"Superman",niv:1,e:"piso",m:["abdomen","gluteo"],
  p:ERE.concat(GMAX),s:ISQ.concat(TRAPM),t:"Boca abajo, levanta pecho y piernas a la vez, sin tirón.",root:"prone",
  a:{hx:30,hy:12,hz:-70,ln:0,ep:[.5,0,.6]},b:{hx:34,hy:28,hz:-66,ln:-26,ep:[.5,0,.6]}},
 {id:"h_marcha",n:"Marcha en el lugar",niv:1,e:"piso",m:["cuadriceps","abdomen"],
  p:CUAD.concat(PSOAS),s:GMAX.concat(GEM),t:"Rodillas a la altura de la cadera. Empieza con 2 minutos.",
  a:{hx:20,hy:84,hz:14,fx:12,fy:4,fz:0,fyL:4,fzL:0,ep:[.2,-1,-.3]},b:{hx:22,hy:92,hz:20,fx:12,fy:4,fz:0,fyL:42,fzL:26,ep:[.2,-1,-.3]}},
 // ---- nivel 2: ya se mueve ----
 {id:"h_sentlibre",n:"Sentadilla libre",niv:2,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ADU.concat(ERE,SOL),t:"Pies al ancho de los hombros, baja hasta el paralelo.",
  a:{hx:18,hy:128,hz:40,dy:0,ep:[.3,-1,-.2]},b:{hx:18,hy:112,hz:46,dy:44,ep:[.3,-1,-.2]}},
 {id:"h_flexsilla",n:"Flexiones inclinadas en silla",niv:2,e:"piso",m:["pecho","triceps"],
  p:PECS.concat(TRI),s:DANT.concat(SERR,TRANS),t:"Manos en el borde de la silla. Más fácil que en el suelo.",root:"prone",
  a:{hx:24,hy:45,hz:-84,tilt:26,silla:88,ep:[.7,0,.5]},b:{hx:24,hy:45,hz:-84,tilt:17,silla:88,ep:[.9,0,.3]}},
 {id:"h_fondossilla",n:"Fondos en silla",niv:2,e:"piso",m:["triceps","hombro"],
  p:TRI,s:DANT.concat(PECS),t:"Espalda a la silla, manos en el borde. Baja doblando el codo.",
  /* Las manos SUBIAN de 56 a 76 mientras el cuerpo bajaba. En un fondo las
     manos no se mueven: estan apoyadas en el borde del asiento todo el rato
     y lo unico que baja es el cuerpo. Quedan a 47, la altura del asiento. */
  a:{hx:22,hy:47,hz:-27,fx:12,fy:11,fz:54,dy:30,silla:-31,ep:[.2,-1,-.5]},
  b:{hx:22,hy:47,hz:-27,fx:12,fy:11,fz:54,dy:52,silla:-31,ep:[.2,-1,-.6]}},
 {id:"h_zanclibre",n:"Zancadas sin peso",niv:2,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ISQ.concat(ADU,GMED),t:"Paso largo, rodilla de atrás casi al suelo.",
  a:{hx:16,hy:74,hz:6,dy:0,flz:0,frz:0,ep:[.2,-1,-.2]},b:{hx:16,hy:60,hz:6,dy:28,flz:36,frz:-32,ep:[.2,-1,-.2]}},
 {id:"h_puente1",n:"Puente a una pierna",niv:2,e:"piso",m:["gluteo","isquios"],
  p:GMAX,s:ISQ.concat(ERE,TRANS),t:"Una pierna estirada, empuja con el talón de la otra.",root:"lie",
  /* Estaba al reves: arriba levantaba los DOS pies y estiraba las dos
     rodillas, o sea se iba de espaldas con las piernas al aire. Un puente a
     una pierna es lo contrario: el pie que trabaja NO se mueve del suelo, la
     otra pierna se estira en el aire, y lo que sube es la cadera hasta dejar
     hombro, cadera y rodilla en linea recta. */
  a:{hx:23,hy:6,hz:-54,fx:12,fy:11,fz:-44,fyL:11,fzL:-44,fyR:11,fzR:-44,polek:[0,1,0],plano:"amb",ln:0,ep:[.9,0,.2]},
  b:{hx:23,hy:6,hz:-54,fx:12,fy:11,fz:-44,fyL:11,fzL:-44,fyR:60,fzR:-14,tilt:-26,ln:-11,polek:[0,1,0],plano:"L",ep:[.9,0,.2]}},
 {id:"h_tijera",n:"Saltos de tijera",niv:2,e:"piso",m:["hombro","gemelo","cuadriceps"],
  p:DLAT.concat(GEM),s:CUAD.concat(GMED,SOL),t:"Clásico calentamiento. Sube el pulso rápido.",
  a:{hx:18,hy:74,hz:4,fx:11,fy:2,fz:0,ep:[.2,-1,-.2]},b:{hx:40,hy:196,hz:6,fx:30,fy:3,fz:0,ep:[.5,-.6,0]}},
 {id:"h_escalador",n:"Escaladores",niv:2,e:"piso",m:["abdomen","hombro"],
  p:ABS.concat(PSOAS),s:OBL.concat(DANT,SERR,TRANS),t:"En plancha, lleva una rodilla al pecho y cambia rápido.",root:"prone",
  a:{hx:18,hy:8,hz:-92,fx:12,fy:4,fz:60,ep:[.4,0,.8]},b:{hx:18,hy:8,hz:-92,fx:14,fy:24,fz:-18,ep:[.4,0,.8]}},
 {id:"h_cuerda",n:"Saltar la cuerda",niv:2,e:"liga",m:["gemelo","hombro"],
  p:GEM.concat(SOL),s:CUAD.concat(DLAT,ANTE),t:"Saltos bajos, muñecas sueltas. Si no tienes cuerda, salta igual.",
  a:{hx:22,hy:86,hz:18,fx:10,fy:2,fz:0,ep:[.3,-1,-.4]},b:{hx:22,hy:86,hz:18,fx:10,fy:12,fz:0,ep:[.3,-1,-.4]}},
 // ---- nivel 3: hardcore sin fierros ----
 {id:"h_flexion",n:"Flexiones completas",niv:3,e:"piso",m:["pecho","triceps"],
  p:PECS.concat(TRI),s:DANT.concat(SERR,TRANS),t:"Cuerpo en línea recta, codos a 45 grados.",root:"prone",
  a:{hx:24,hy:7,hz:-90,tilt:13,ep:[.7,0,.5]},b:{hx:24,hy:7,hz:-90,tilt:4,ep:[.95,0,.2]}},
 {id:"h_diamante",n:"Flexiones diamante",niv:3,e:"piso",m:["triceps","pecho"],
  p:TRI,s:PECS.concat(DANT,ANC),t:"Manos juntas bajo el pecho. Todo el peso al tríceps.",root:"prone",
  a:{hx:7,hy:7,hz:-88,tilt:13,ep:[.35,0,.6]},b:{hx:7,hy:7,hz:-88,tilt:4,ep:[.5,0,.35]}},
 {id:"h_bulgara",n:"Sentadilla búlgara en silla",niv:3,e:"piso",m:["cuadriceps","gluteo"],
  p:CUAD.concat(GMAX),s:ISQ.concat(ADU,GMED),t:"Pie de atrás sobre la silla. Brutal con una sola pierna.",
  /* El pie de atras tiene que ir SOBRE la silla, que es lo que hace dura a
     la bulgara. Antes los dos pies estaban en el suelo y era una zancada. */
  a:{hx:16,hy:76,hz:8,dy:0,fx:12,fy:12,fyL:12,fzL:26,fyR:48,fzR:-36,silla:-42,ep:[.2,-1,-.2]},
  b:{hx:16,hy:60,hz:8,dy:34,fx:12,fy:12,fyL:12,fzL:26,fyR:48,fzR:-36,silla:-42,ep:[.2,-1,-.2]}},
 {id:"h_burpee",n:"Burpee",niv:3,e:"piso",m:["cuadriceps","pecho","abdomen"],
  p:CUAD.concat(PECS),s:TRI.concat(GMAX,ABS,DANT),t:"Bajas, plancha, flexión, saltas. El más completo que hay.",
  a:{hx:22,hy:70,hz:30,dy:34,ep:[.3,-1,-.2]},b:{hx:34,hy:198,hz:8,dy:0,ep:[.5,-.7,0]}},
 {id:"h_pica",n:"Flexión pica",niv:3,e:"piso",m:["hombro","triceps"],
  p:DANT.concat(DLAT),s:TRI.concat(SERR,TRAPS),t:"Cadera arriba en V. Es el press militar sin fierros.",root:"prone",
  a:{hx:22,hy:7,hz:-78,tilt:34,ln:40,ep:[.6,0,.5]},b:{hx:22,hy:7,hz:-74,tilt:22,ln:40,ep:[.8,0,.25]}},
 {id:"h_sentsalto",n:"Sentadilla con salto",niv:3,e:"piso",m:["cuadriceps","gluteo","gemelo"],
  p:CUAD.concat(GMAX),s:GEM.concat(SOL,ADU,ERE),t:"Baja y explota hacia arriba. Cae suave, rodilla blanda.",
  a:{hx:18,hy:96,hz:40,dy:42,ep:[.3,-1,-.2]},b:{hx:26,hy:150,hz:14,dy:0,ep:[.3,-1,-.2]}},
 {id:"h_piernas",n:"Elevación de piernas en el suelo",niv:3,e:"piso",m:["abdomen"],
  p:ABS.concat(PSOAS),s:OBL.concat(TRANS,ADU),t:"Boca arriba, piernas rectas, baja lento sin arquear.",root:"lie",
  a:{hx:22,hy:5,hz:-48,fx:11,fy:5,fz:-86,ep:[.9,0,.2]},b:{hx:22,hy:5,hz:-48,fx:11,fy:62,fz:-30,ep:[.9,0,.2]}}
];
 var tengo={}; EX.forEach(function(e){tengo[e.id]=1});
 CASA.forEach(function(c){
  EX.push({id:c.id,d:[],n:c.n,pl:"s",m:c.m,p:c.p,s:c.s||[],est:c.e,niv:c.niv,tip:c.t,
   casa:true, root:c.root||null, im:null, rk:null,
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
var EXBY={};EX.forEach(function(e){EXBY[e.id]=e});
try{window.EX=EX;window.EXBY=EXBY}catch(e){}
function kg(v){var n=Math.round(Number(v)*10)/10;return String(isNaN(n)?v:n).replace(".",",")}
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
var nav=document.getElementById("nav"),curTab="hoy";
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

function go(t){ if(t==="jaula"){try{pintaProgreso()}catch(e){}try{cargaAmigos()}catch(e){}}
 if(t==="mover"||t==="cuerpo"){try{window.__muestraCtrl&&window.__muestraCtrl()}catch(e){}}
 
 curTab=t;
 var ps=document.querySelectorAll(".pane");
 for(var i=0;i<ps.length;i++)ps[i].classList.toggle("on",ps[i].id==="p-"+t);
 var bs=nav.querySelectorAll("button");
 for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.t===t?"true":"false");
 document.getElementById("tTitle").textContent=HEAD[t][0];
 document.getElementById("tSub").textContent=(t==="hoy")?subHoy():(t==="comida"?(metaProt()+" g de proteína al día"):HEAD[t][1]);
 if(t==="mover"){vB.resize();vB.draw();if(window.__mide)setTimeout(window.__mide,40);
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
var DKEY7=["lun","mar","mie","jue","vie","sab","dom"];
/* ---- el dia de descanso ----
   Se puede cambiar cuando quieras, pero el cambio entra el lunes siguiente.
   Si entrara al instante, a mitad de semana el plan se correria debajo de lo
   que ya anotaste y los dias dejarian de cuadrar. */
function proximoLunes(){
 var d=new Date(); d.setHours(0,0,0,0);
 d.setDate(d.getDate()+((8-(d.getDay()||7))%7||7));
 return d.toISOString().slice(0,10);
}
function diaMes(iso){
 try{
  var d=new Date(iso+"T00:00:00");
  var M=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  return d.getDate()+" "+M[d.getMonth()];
 }catch(e){return "que viene"}
}
var GIRO=(function(){
 try{
  /* si ya llego el lunes que tocaba, el cambio pendiente pasa a ser el vigente */
  var pend=LSget("g.giroProx"), desde=LSget("g.giroDesde");
  if(pend!==null&&pend!==""&&desde){
   var hoy=new Date(); hoy.setHours(0,0,0,0);
   if(hoy>=new Date(desde+"T00:00:00")){
    LSset("g.giro",String(Number(pend)));
    LSset("g.giroProx","");LSset("g.giroDesde","");
   }
  }
  var n=Number(LSget("g.giro")||0);
  return (n>=0&&n<=6)?n:0;
 }catch(e){return 0}
})();
function plan(d){
 var i=DKEY7.indexOf(d);
 if(i<0)return SESS[d];
 return SESS[DKEY7[((i-GIRO)%7+7)%7]];
}
var todayKey=(function(){var m={1:"lun",2:"mar",3:"mie",4:"jue",5:"vie",6:"sab",0:"dom"};return m[new Date().getDay()]})();
var selDay=todayKey;
var MESC=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
var DIAC=["dom","lun","mar","mié","jue","vie","sáb"];
function fechaHoy(){var d=new Date();return DIAC[d.getDay()]+" "+d.getDate()+" "+MESC[d.getMonth()]}
function subHoy(){
 if(selDay===todayKey)return fechaHoy()+" · "+(LUGAR==="casa"?"En casa":"Con equipo");
 var s=plan(selDay);return DNAME[selDay]+" · "+s.t;
}
/* ---------- premio al completar algo ---------- */
var _fTmr=0;
function celebra(tit,sub,emo){
 var f=document.getElementById("fiesta");if(!f)return;
 document.getElementById("fEm").innerHTML=emo||"&#128293;";
 document.getElementById("fTit").textContent=tit;
 document.getElementById("fSub").textContent=sub||"";
 f.classList.remove("sale");f.hidden=false;
 try{navigator.vibrate&&navigator.vibrate([24,70,24,70,120])}catch(e){}
 try{beep&&beep()}catch(e){}
 clearTimeout(_fTmr);
 _fTmr=setTimeout(cierraFiesta,2900);
 f.onclick=cierraFiesta;
}
function cierraFiesta(){
 var f=document.getElementById("fiesta");if(!f||f.hidden)return;
 clearTimeout(_fTmr);f.classList.add("sale");
 setTimeout(function(){f.hidden=true;f.classList.remove("sale")},420);
}

/* ---------- racha ---------- */
function hist(){try{return JSON.parse(LSget("g.hist")||"[]")||[]}catch(e){return []}}
function marcaDia(d){var h=hist();if(h.indexOf(d)<0){h.push(d);if(h.length>500)h=h.slice(-500);LSset("g.hist",JSON.stringify(h))}}
function borraDia(d){var h=hist(),i=h.indexOf(d);if(i>=0){h.splice(i,1);LSset("g.hist",JSON.stringify(h))}}
function dkey(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function racha(){
 var set={},n=0,i=0;hist().forEach(function(d){set[d]=1});
 if(!set[dayAgo(0)]){if(!set[dayAgo(1)])return 0;i=1}
 while(set[dayAgo(i)]){n++;i++}
 return n;
}
function mejorRacha(){
 var h=hist().slice().sort();if(!h.length)return 0;
 var best=1,run=1,i;
 for(i=1;i<h.length;i++){
  var a=new Date(h[i-1]+"T00:00:00"),b=new Date(h[i]+"T00:00:00");
  if(Math.round((b-a)/86400000)===1){run++;if(run>best)best=run}else run=1;
 }
 return best;
}
var MESL=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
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
function cuidadoDe(k){
 var n=0;
 if(Number(S.g("g.agua."+k)||0)>=8)n++;
 if(Number(S.g("g.p."+k)||0)>=metaProt())n++;
 if(Number(S.g("g.sue."+k)||0)>=7)n++;
 return n;
}
function hayCuidado(k){
 return Number(S.g("g.agua."+k)||0)>0
     || Number(S.g("g.p."+k)||0)>0
     || Number(S.g("g.sue."+k)||0)>0;
}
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
   +'<b>'+MESL[m]+' '+y+'</b>'
   +'<button type="button" data-mes="1" aria-label="Mes siguiente"'+( (y>hoy.getFullYear()||(y===hoy.getFullYear()&&m>=hoy.getMonth()))?' disabled':'')+'>&#8250;</button></div>';
 h+='<div class="rcal">';
 ["L","M","M","J","V","S","D"].forEach(function(d){h+='<span>'+d+'</span>'});
 for(i=0;i<hueco;i++)h+='<i class="vac"></i>';
 for(i=1;i<=dias;i++){
  var d=new Date(y,m,i),k=dkey(d),cls="";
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
  h+='<p class="rpie">'+(cuenta?(cuenta+(cuenta===1?" d\u00eda completo":" d\u00edas completos")+" en "+MESL[m]):("Ning\u00fan d\u00eda completo en "+MESL[m]))+'</p>'
   +'<div class="calleg"><i></i>nada <i class="c1"></i>1 <i class="c2"></i>2 <i class="c3"></i>los 3'
   +' \u00b7 agua, prote\u00edna y 7 h de sue\u00f1o</div>';
 }else{
  h+='<p class="rpie">'+(cuenta?(cuenta+(cuenta===1?" entrenamiento":" entrenamientos")+" en "+MESL[m]):("Ning\u00fan entrenamiento en "+MESL[m]))+'</p>';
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
   try{ sueDia=k; pintaSueno(); abreDia(k); }catch(e2){}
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
  b.addEventListener("click",function(){selDay=k;renderChips();renderSess();document.getElementById("tSub").textContent=subHoy()});
  chips.appendChild(b)});
 renderRacha();
}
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

/* ---------- visor de movimientos ---------- */

var vB=new Viewer(document.getElementById("heroB"));views(document.getElementById("vwB"),vB);
var picker=document.getElementById("picker"),exi=document.getElementById("exi2"),
    scrub=document.getElementById("scrub"),playB=document.getElementById("play"),cur=EX[0],playing=true;
var MB={};MUS.forEach(function(m){MB[m.k]=m});
function setEx(e){
 cur=e;vB.hot=e.m;
 var all=picker.querySelectorAll("button");
 for(var i=0;i<all.length;i++)all[i].setAttribute("aria-pressed",all[i].dataset.i===e.id?"true":"false");
 var cf=CFG[e.id]||{};vB.rack=cf.r||e.rk||null;
 document.getElementById("hnB").textContent=e.n;
 document.getElementById("hwB").textContent=e.m.map(function(k){return MB[k].n.split(" (")[0]}).join(" \u00b7 ");
 exi.innerHTML='<div class="works">'
  +e.m.map(function(k){return "<span>"+MB[k].n.split(" (")[0]+"</span>"}).join("")+'</div>'
  +'<p class="cue2">'+e.cue+'</p><div class="err2"><b>Error típico:</b> '+e.err+'</div>'
  +(cf.k?'<div class="rk"><b>En el soporte:</b> '+cf.k+'</div>':'')
  +(cf.w?'<div class="rk"><b>Peso para empezar:</b> '+cf.w+'</div>':'');
  scrub.disabled=!!e.hold;
 anLight("anMov",e.m);
 if(A3&&A3.ready&&e.p)A3.setEx(e.p,e.s);

 document.getElementById("anWork").innerHTML=
  e.m.map(function(k){return "<span>"+MB[k].n.split(" (")[0]+"</span>"}).join("");
 APAIR=APOSE[e.id]||[{},{}];
 vB.setView((e.root==="lie"||e.root==="prone")?-62:-26);
 var b=picker.querySelector('[data-i="'+e.id+'"]');if(b&&b.scrollIntoView)b.scrollIntoView({block:"nearest"});
 frame(e.hold?1:0);
}
var APAIR=[{},{}],anMovEl=null;
function frame(t){
 vB.pose=P2(cur,t);vB.draw();scrub.value=Math.round(t*1000);
 if(!anMovEl)anMovEl=document.getElementById("anMov");
 if(anMovEl)AN.setPose(anMovEl,AN.mix(APAIR[0],APAIR[1],t));
}
/* El boton "ver los ejercicios de este musculo" saltaba a Mover y abria UN
   ejercicio. Desde fuera eso no se distingue de no haber hecho nada: la lista
   seguia mostrandolos todos, asi que parecia que el filtro no existia.
   Ahora la lista se achica de verdad y arriba sale de que musculo es, con
   su manera de salir. */
var FILTM=null;
function pintaPicker(){
 picker.innerHTML="";
 var vistos=0;
 EX.forEach(function(e){
  if(FILTM&&e.m.indexOf(FILTM)<0)return;
  vistos++;
  var b=document.createElement("button");b.type="button";b.textContent=e.n;
  b.dataset.i=e.id;b.setAttribute("aria-pressed",(cur&&cur.id===e.id)?"true":"false");
  b.addEventListener("click",function(){setEx(e)});
  picker.appendChild(b);
 });
 var av=document.getElementById("filtroMus");
 if(av){
  if(FILTM&&MB[FILTM]){
   av.hidden=false;
   av.innerHTML='<span>Solo <b>'+MB[FILTM].n.split(" (")[0]+'</b> \u00b7 '
    +vistos+(vistos===1?" ejercicio":" ejercicios")+'</span>'
    +'<button type="button" id="filtroX">ver todos</button>';
   var fx=document.getElementById("filtroX");
   if(fx)fx.addEventListener("click",function(){FILTM=null;pintaPicker()});
  }else av.hidden=true;
 }
 return vistos;
}
function filtraPorMusculo(k){
 FILTM=k;
 var n=pintaPicker();
 if(!n){FILTM=null;pintaPicker();return 0}
 /* abre el primero del filtro, que es lo que la persona vino a ver */
 for(var i=0;i<EX.length;i++)if(EX[i].m.indexOf(k)>=0){setEx(EX[i]);break}
 try{picker.scrollTop=0;picker.scrollLeft=0}catch(e){}
 return n;
}
pintaPicker();
scrub.addEventListener("input",function(){playing=false;playB.innerHTML="&#9654;";frame(scrub.value/1000)});
playB.addEventListener("click",function(){if(cur.hold)return;playing=!playing;playB.innerHTML=playing?"&#10074;&#10074;":"&#9654;"});

/* ---------- mapa muscular ---------- */
var mchips=document.getElementById("mchips"),minfo=document.getElementById("minfo");
/* músculos que no se entrenan por separado pero que conviene reconocer */
var XMUS={
 oblicuo:{n:"Oblicuos",w:"Los dos costados de la cintura.",d:"Giran el tronco y lo aguantan firme de lado.",
  e:"Plancha · Elevación de rodillas colgado",why:"No necesitan ejercicio propio: trabajan en todo lo que cargas de pie."},
 antebrazo:{n:"Antebrazo",w:"Del codo a la muñeca.",d:"Cierra la mano y dobla la muñeca.",
  e:"Encogimientos · Remo · Jalón al pecho",why:"Se entrena solo, con el agarre. Si se te suelta la barra antes de cansarse la espalda, ese es tu límite real."},
 lumbar:{n:"Erectores lumbares",w:"Las dos columnas a los lados de la espalda baja.",d:"Te mantienen derecho y evitan que la espalda se redondee al levantar.",
  e:"Peso muerto rumano · Sentadilla · Remo con barra",why:"Es lo que te sostiene la postura las nueve horas que pasas sentado."}};
var CURM=null,ZOOM=false;
function anFill(){
 var d=document.createElement("div");d.innerHTML=AN.defs();
 document.body.insertBefore(d.firstChild,document.body.firstChild);
 document.getElementById("anF").innerHTML=AN.svg("f");
 document.getElementById("anB").innerHTML=AN.svg("b");
 document.getElementById("amF").innerHTML=AN.svg("f");
 document.getElementById("amB").innerHTML=AN.svg("b");
}
/* caja que ocupa un músculo dentro del dibujo, aunque esté espejado */
function anBox(sv,els){
 var r=sv.getBoundingClientRect(); if(!r.width)return null;
 var c=(sv.getAttribute("viewBox")||"0 0 240 560").split(/[ ,]+/).map(Number);
 var sx=c[2]/r.width, sy=c[3]/r.height, x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,i,b;
 for(i=0;i<els.length;i++){b=els[i].getBoundingClientRect();
  if(!b.width&&!b.height)continue;
  x0=Math.min(x0,c[0]+(b.left-r.left)*sx); x1=Math.max(x1,c[0]+(b.right-r.left)*sx);
  y0=Math.min(y0,c[1]+(b.top-r.top)*sy);   y1=Math.max(y1,c[1]+(b.bottom-r.top)*sy)}
 return x1<x0?null:[x0,y0,x1,y1];
}
function anView(sv,b){
 if(!b){sv.setAttribute("viewBox","0 0 240 560");return}
 var p=16,x=b[0]-p,y=b[1]-p,w=b[2]-b[0]+p*2,h=b[3]-b[1]+p*2,ar=240/560,n;
 if(w/h>ar){n=w/ar;y-=(n-h)/2;h=n}else{n=h*ar;x-=(n-w)/2;w=n}
 sv.setAttribute("viewBox",x.toFixed(1)+" "+y.toFixed(1)+" "+w.toFixed(1)+" "+h.toFixed(1));
}
function anLight(box,keys,latir){
 var c=document.getElementById(box),i,on=c.querySelectorAll(".mu.on");
 for(i=0;i<on.length;i++)on[i].classList.remove("on");
 var rec=c.querySelectorAll(".recien");
 for(i=0;i<rec.length;i++)rec[i].classList.remove("recien");
 (keys||[]).forEach(function(k){var e=c.querySelectorAll('[data-m="'+k+'"]');
  for(var j=0;j<e.length;j++){
   e[j].classList.add("on");
   /* Un cuerpo entero encendido en naranja y uno con un musculo mas encendido
      se parecen demasiado en una pantalla de telefono. El latido de dos
      segundos es lo que hace que el usuario vea CUAL toco. */
   if(latir){void e[j].offsetWidth;e[j].classList.add("recien")}
  }});
}
/* El atlas 3D de la pestana Cuerpo se veia todo blanco por mucho que se
   tocara un musculo. No lo rompio ningun cambio reciente: nunca estuvo
   conectado. Los chips encendian la figura plana (anStage) y nadie le decia
   nada al modelo 3D, porque cada uno nombra los musculos a su manera: los
   chips usan nombres cortos (pecho, gluteo) y el atlas usa los nombres
   anatomicos de sus mallas. Esto es el puente que faltaba entre los dos. */
var A3DE={
 hombro:DANT.concat(DLAT,DPOS),
 pecho:PEC,
 dorsal:DORSAL.concat(TMAY,TMEN,ROMB),
 trapecio:TRAPS.concat(TRAPM,TRAPI),
 biceps:BIC.concat(BRAQ,BRQR),
 triceps:TRI.concat(ANC),
 abdomen:ABS.concat(OBL,TRANS),
 gluteo:GMAX.concat(GMED),
 cuadriceps:CUAD,
 isquios:ISQ,
 gemelo:GEM.concat(SOL)
};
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



/* ---------- con jaula / solo mancuernas ---------- */
(function(){
 var box=document.getElementById("rkOpts"); if(!box)return;
 function pinta(){var bs=box.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",(bs[i].dataset.rk==="1")===JAULA?"true":"false")}
 pinta();
 box.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("button"); if(!b||!b.dataset.rk)return;
  JAULA=b.dataset.rk==="1";
  try{LSset("g.jaula",JAULA?"1":"0")}catch(err){}
  pinta();
  if(typeof cur!=="undefined"&&cur)setEx(cur);
 });
})();

/* la pista del visor se apaga sola para no taparse con el título */
(function(){var h=document.getElementById("hint3d"); if(!h)return;
 var t=setTimeout(function(){h.classList.add("ido")},4200);
 ["pointerdown","wheel","touchstart"].forEach(function(ev){
  document.addEventListener(ev,function(){clearTimeout(t);h.classList.add("ido")},{once:true,passive:true})});
})();


/* ---------- dónde entrenas y a qué nivel ---------- */
/* ---------- favoritos: se marcan manteniendo apretado, sin botones a la vista ---------- */
var FAV=(function(){try{var a=JSON.parse(LSget("g.fav")||"[]");return Array.isArray(a)?a:[]}catch(e){return []}})();
function esFav(id){return FAV.indexOf(id)>=0}
function pintaFav(){
 var ps=document.querySelectorAll("#picker button"),i;
 for(i=0;i<ps.length;i++)ps[i].classList.toggle("fav",esFav(ps[i].dataset.i));
 var ch=document.querySelector("#estRow button[data-e='fav']");
 if(ch)ch.style.display=FAV.length?"":"none";
 var tip=document.getElementById("favTip");
 if(tip)tip.textContent=FAV.length
   ? (FAV.length===1?"1 favorito. Mantén apretado para quitarlo o marcar otro."
                    :FAV.length+" favoritos. Mantén apretado para quitar o marcar otro.")
   : "Mantén apretado un ejercicio para dejarlo en favoritos.";
}
function cambiaFav(id){
 if(!id)return;
 var i=FAV.indexOf(id);
 if(i>=0)FAV.splice(i,1); else FAV.push(id);
 if(FAV.length>60)FAV=FAV.slice(-60);
 LSset("g.fav",JSON.stringify(FAV));
 try{navigator.vibrate&&navigator.vibrate(13)}catch(e){}
 pintaFav();
}

/* ---------- lo que tienes: si no lo tienes, no te lo muestro ---------- */
var EQ_NOM={bar:"Barra y discos",mn:"Mancuernas",dom:"Barra de dominadas",
            pa:"Polea alta",pb:"Polea baja",liga:"Ligas",pal:"Palanca"};
var EQUIPO=(function(){try{var o=JSON.parse(LSget("g.equipo")||"null");
  return (o&&typeof o==="object")?o:null}catch(e){return null}})();
function tengo(est){
 if(!est||est==="piso")return true;
 if(!EQUIPO)return true;        /* mientras no toques nada, se ve todo */
 return EQUIPO[est]!==false;
}
var LUGAR=LSget("g.lugar")||"equipo";
var NIVEL=+(LSget("g.nivel")||2);
var NIVNOTA={
 1:"Para partir de cero. La OMS recomienda empezar con poco y subir de a poco: 1 a 2 series de 8 a 12 repeticiones, 2 días a la semana.",
 2:"El punto en que la mayoría avanza: 2 a 3 series de 8 a 12 repeticiones, 3 días a la semana, más 150 minutos de caminata o cardio repartidos en la semana.",
 3:"Todo el catálogo, sin filtro. 3 series o más, trabajando cerca del fallo, con 3 o más días de fuerza a la semana."};
function filtraNivel(){
 var ps=document.querySelectorAll("#picker button"),i,vis=0;
 for(i=0;i<ps.length;i++){
  var e=EXBY[ps[i].dataset.i]; if(!e){continue}
  var esCasa=!!e.casa, mio=!!e.mio;
  var okLugar = mio || (LUGAR==="casa" ? esCasa : (!esCasa && tengo(e.est)));
  var okNivel = mio || ((e.niv||2)<=NIVEL);
  ps[i].dataset.fuera = (okLugar&&okNivel)?"":"1";
  if(okLugar&&okNivel)vis++;
 }
 if(window.__filtraEst){var a=document.querySelector("#estRow button[aria-pressed='true']");
  window.__filtraEst(a?a.dataset.e:"todo")}
 return vis;
}
(function(){
 var lb=document.getElementById("lugarOpts"), nb=document.getElementById("nivelOpts"), nn=document.getElementById("nivNota");
 function pinta(){
  if(lb)lb.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.l===LUGAR?"true":"false")});
  if(nb)nb.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",+b.dataset.v===NIVEL?"true":"false")});
  if(nn)nn.textContent=NIVNOTA[NIVEL]||"";
 }
 if(lb)lb.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");
  if(!b||!b.dataset.l)return; LUGAR=b.dataset.l; LSset("g.lugar",LUGAR); pinta();
  try{window.__pintaEquipo&&window.__pintaEquipo()}catch(e2){}
  filtraNivel(); saltaSiOculto()});
 if(nb)nb.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");
  if(!b||!b.dataset.v)return; NIVEL=+b.dataset.v; LSset("g.nivel",String(NIVEL)); pinta(); filtraNivel(); saltaSiOculto()});

 /* El objetivo se elegia una sola vez al entrar y despues quedaba preso.
    Las metas cambian: se cambia aqui, como todo lo demas. Y cambiarlo mueve
    algo de verdad, la guia de comida, en vez de quedar de adorno. */
 var ob=document.getElementById("objOpts"), on2=document.getElementById("objNota");
 var OBJNOTA={masa:"La gu\u00eda de comida se pone en Subir masa.",
              peso:"La gu\u00eda de comida se pone en Bajar grasa.",
              tono:"Sin cambios en la comida: tonificar es entrenar fuerte y comer parejo.",
              fuerza:"Sin cambios en la comida: la fuerza se trabaja con series cortas y pesadas."};
 function pintaObj(){
  if(ob)ob.querySelectorAll("button").forEach(function(b){
   b.setAttribute("aria-pressed",b.dataset.o===(ONB.obj||"")?"true":"false")});
  if(on2)on2.textContent=ONB.obj?(OBJNOTA[ONB.obj]||""):"Elige para qu\u00e9 entrenas. Puedes cambiarlo cuando quieras.";
 }
 if(ob)ob.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("button");
  if(!b||!b.dataset.o)return;
  ONB.obj=b.dataset.o; guardaOnb(); pintaObj();
  if(b.dataset.o==="masa"||b.dataset.o==="peso"){
   try{GSEL=b.dataset.o;LSset("g.guia",GSEL);pintaGuia()}catch(e2){}
  }
 });
 pintaObj();
 window.pintaObjetivo=pintaObj;
 pinta();
})();
function saltaSiOculto(){
 try{
  var b=document.querySelector("#picker button[data-i='"+(cur&&cur.id)+"']");
  if(b&&b.dataset.fuera!=="1")return;
  var v=document.querySelector("#picker button:not([data-fuera='1'])");
  if(v)v.click();
 }catch(e){}
}
/* ---------- filtro por estación en el selector ---------- */
(function(){
 var row=document.getElementById("estRow"); if(!row)return;
 var ORD=["todo","fav","pa","pb","dom","bar","mn","pal","piso","liga"];
 var NOM={todo:"Todos",fav:"\u2605 Favoritos",pa:"Polea alta",pb:"Polea baja",dom:"Dominadas",bar:"Barra",mn:"Mancuernas",pal:"Palanca",piso:"Piso",liga:"Ligas"};
 var hay={}; EX.forEach(function(e){if(e.est)hay[e.est]=1});
 function filtra(k){
  var bs=row.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.e===k?"true":"false");
  var ps=document.querySelectorAll("#picker button");
  for(i=0;i<ps.length;i++){var e=EXBY[ps[i].dataset.i];
   var fuera = ps[i].dataset.fuera==="1";
   var pasa = (k==="todo") || (k==="fav" ? esFav(ps[i].dataset.i) : (e&&e.est===k));
   ps[i].classList.toggle("vacio", fuera || !pasa)}
 }
 ORD.forEach(function(k){
  if(k!=="todo"&&k!=="fav"&&!hay[k])return;
  var b=document.createElement("button");b.type="button";b.textContent=NOM[k];b.dataset.e=k;
  b.setAttribute("aria-pressed",k==="todo"?"true":"false");
  b.addEventListener("click",function(){filtra(k)});
  row.appendChild(b)});
 window.__filtraEst=filtra;
 pintaFav();
})();

/* ---------- el cuadro de lo que tienes, en Ajustes ---------- */
(function(){
 var g=document.getElementById("eqGrid"), nota=document.getElementById("eqNota"),
     lab=document.getElementById("eqLab");
 if(!g)return;
 var hay={}; EX.forEach(function(e){if(e.est&&e.est!=="piso"&&!e.casa)hay[e.est]=1});
 var orden=["bar","mn","dom","pa","pb","liga","pal"].filter(function(k){return hay[k]});
 function cuantos(){
  var n=0;
  EX.forEach(function(e){
   if(e.casa||e.mio)return;
   if((e.niv||2)>NIVEL)return;
   if(tengo(e.est))n++;
  });
  return n;
 }
 function pinta(){
  var ve = (LUGAR==="equipo");
  g.style.display   = ve?"":"none";
  lab.style.display = ve?"":"none";
  nota.style.display= ve?"":"none";
  if(!ve)return;
  g.innerHTML=orden.map(function(k){
   return '<button type="button" data-q="'+k+'" aria-pressed="'+(tengo(k)?"true":"false")+'">'
    +'<i>✓</i>'+EQ_NOM[k]+'</button>';
  }).join("");
  var n=cuantos();
  nota.textContent="Desmarca lo que no tienes y esos ejercicios dejan de aparecer. "
   +(n?("Con lo marcado te quedan "+n+" ejercicios."):"Marca algo o no te queda ninguno.");
 }
 g.addEventListener("click",function(ev){
  var b=ev.target.closest&&ev.target.closest("button[data-q]"); if(!b)return;
  if(!EQUIPO){EQUIPO={};orden.forEach(function(k){EQUIPO[k]=true})}
  var k=b.dataset.q;
  EQUIPO[k]=!(EQUIPO[k]!==false);
  LSset("g.equipo",JSON.stringify(EQUIPO));
  pinta(); filtraNivel(); saltaSiOculto();
 });
 window.__pintaEquipo=pinta;
 pinta();
})();

/* ---------- mantener apretado un ejercicio para marcarlo favorito ---------- */
(function(){
 var pk=document.getElementById("picker"); if(!pk)return;
 var t=0, largo=false, cual=null;
 pk.addEventListener("pointerdown",function(ev){
  var b=ev.target.closest&&ev.target.closest("button[data-i]"); if(!b)return;
  cual=b.dataset.i; largo=false;
  clearTimeout(t);
  t=setTimeout(function(){largo=true;cambiaFav(cual)},480);
 });
 function suelta(){clearTimeout(t)}
 pk.addEventListener("pointerup",suelta);
 pk.addEventListener("pointercancel",suelta);
 pk.addEventListener("pointerleave",suelta);
 /* si fue apretón largo, el toque no debe además cambiar de ejercicio */
 pk.addEventListener("click",function(ev){
  if(largo){largo=false;ev.stopPropagation();ev.preventDefault()}
 },true);
})();

/* el visor se mide solo: ocupa lo que sobra en cada celular */
(function(){
 /* el visor manda: se queda grande y lo demás baja con el scroll */
 function mide(){
  var pane=document.getElementById("p-mover");
  if(!pane||!pane.classList.contains("on"))return;
  var vh=(window.visualViewport?visualViewport.height:innerHeight);
  var act=Math.max(300,Math.min(620,Math.round(vh*0.50)));
  document.documentElement.style.setProperty("--visorh",act+"px");
  try{if(!document.getElementById("heroB").hidden){vB.resize();vB.draw()}}catch(e){}
  try{if(window.A3&&A3.ready){A3.resize();A3.draw()}}catch(e){}
 }
 window.__mide=mide;
 addEventListener("resize",mide);
 if(window.visualViewport)visualViewport.addEventListener("resize",mide);
 setTimeout(mide,180); setTimeout(mide,900);
})();

/* ---------- perfiles y ejercicios propios ---------- */
(function(){
 var MUSOP=[["pecho","Pecho"],["dorsal","Dorsal"],["hombro","Hombro"],["biceps","Bíceps"],
   ["triceps","Tríceps"],["trapecio","Trapecio"],["abdomen","Abdomen"],["cuadriceps","Cuádriceps"],
   ["isquios","Isquios"],["gluteo","Glúteo"],["gemelo","Gemelo"]];
 var ATL={pecho:["Clavicular head of pectoralis major muscle","Sternocostal head of pectoralis major muscle","(Abdominal part of pectoralis major muscle)"],
  dorsal:["Latissimus dorsi muscle","Teres major muscle"],
  hombro:["Clavicular part of deltoid muscle","Acromial part of deltoid muscle","Scapular spinal part of deltoid muscle"],
  biceps:["Long head of biceps brachii","Short head of biceps brachii","Brachialis muscle"],
  triceps:["Long head of triceps brachii","Lateral head of triceps brachii","Medial head of triceps brachii"],
  trapecio:["Descending part of trapezius muscle","Transverse part of trapezius muscle","Ascending part of trapezius muscle"],
  abdomen:["Rectus abdominis muscle","External abdominal oblique muscle","Transversus abdominis muscle"],
  cuadriceps:["Rectus femoris muscle","Vastus lateralis muscle","Vastus medialis muscle"],
  isquios:["Long head of biceps femoris","Semitendinosus muscle","Semimembranosus muscle"],
  gluteo:["Gluteus maximus muscle","Gluteus medius muscle"],
  gemelo:["Medial head of gastrocnemius","Lateral head of gastrocnemius","Soleus muscle"]};
 var sel={};
 function pintaPerfiles(){
  var box=document.getElementById("pfOpts"); if(!box)return;
  box.innerHTML="";
  PERFILES.forEach(function(n){
   var b=document.createElement("button");b.type="button";b.textContent=n;
   b.setAttribute("aria-pressed",n===perfilActual()?"true":"false");
   b.addEventListener("click",function(){
    if(n===perfilActual())return;
    cambiaPerfil(n);
   });
   box.appendChild(b)});
 }
 function pintaMis(){
  var box=document.getElementById("misLista"); if(!box)return;
  var a=misEj(); box.innerHTML="";
  if(!a.length){box.innerHTML='<div class="vacia">Todavía no agregas ninguno.</div>';return}
  a.forEach(function(e,i){
   var d=document.createElement("div");d.className="it";
   var det=[]; if(e.kg)det.push(e.kg+" kg"); if(e.ser&&e.rep)det.push(e.ser+"x"+e.rep);
   d.innerHTML='<b></b><small></small><button type="button" aria-label="Quitar">&#10005;</button>';
   d.querySelector("b").textContent=e.n;
   d.querySelector("small").textContent=det.join(" · ");
   d.querySelector("button").addEventListener("click",function(){
    var l=misEj(); l.splice(i,1); guardaMis(l); pintaMis();
   });
   box.appendChild(d)});
 }
 var estSel=document.getElementById("miEst");
 if(estSel){ Object.keys(EST).forEach(function(k){
   var o=document.createElement("option");o.value=k;o.textContent=EST[k].n;estSel.appendChild(o)}) }
 var musBox=document.getElementById("miMus");
 if(musBox){ MUSOP.forEach(function(o){
   var b=document.createElement("button");b.type="button";b.textContent=o[1];b.dataset.m=o[0];
   b.setAttribute("aria-pressed","false");
   b.addEventListener("click",function(){
    sel[o[0]]=!sel[o[0]]; b.setAttribute("aria-pressed",sel[o[0]]?"true":"false")});
   musBox.appendChild(b)}) }
 var add=document.getElementById("miAdd");
 if(add)add.addEventListener("click",function(){
  var nom=(document.getElementById("miNom").value||"").trim();
  var ms=Object.keys(sel).filter(function(k){return sel[k]});
  if(!nom||!ms.length){alert("Ponle nombre y marca al menos un músculo.");return}
  var l=misEj();
  l.push({n:nom,e:estSel?estSel.value:"mn",m:ms,
   kg:+document.getElementById("miKg").value||0,
   ser:+document.getElementById("miSer").value||0,
   rep:+document.getElementById("miRep").value||0});
  guardaMis(l); pintaMis();
  document.getElementById("miNom").value="";
  musBox.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed","false")});
  sel={};
  alert("Listo. Vuelve a abrir la app para verlo en Mover.");
 });
 var nuevo=document.getElementById("pfAdd");
 if(nuevo)nuevo.addEventListener("click",function(){
  var n=(document.getElementById("pfNew").value||"").trim();
  if(!n)return;
  cambiaPerfil(n);
 });
 pintaPerfiles(); pintaMis();
 try{filtraNivel();saltaSiOculto()}catch(e){}
 window.__ATLMUS=ATL;
})();
/* ---------- pestañas de la pantalla Mover ---------- */
(function(){
 var tabs=document.getElementById("mTabs"),box=document.getElementById("mBox");
 if(!tabs||!box)return;
 function pick(m){
  var bs=tabs.querySelectorAll("button"),ps=box.querySelectorAll(".mpan"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.m===m?"true":"false");
  for(i=0;i<ps.length;i++)ps[i].classList.toggle("on",ps[i].dataset.m===m);
 }
 tabs.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");if(b&&b.dataset.m){pick(b.dataset.m);if(window.__mide)setTimeout(window.__mide,30)}});
 window.__mtab=pick;
})();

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
  PANMODE=on;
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
   CHARID=c[0];try{LSset("g.char",CHARID);LSset("g.charManual","1")}catch(e){}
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

/* ---------- temas y ajustes ---------- */
var THEMES={
 noche:["Noche",{bg:"#15171D",bg2:"#1B1E26",card:"#1E222B",card2:"#262B36",line:"#333948",txt:"#EEF0F5",mut:"#98A0B0",acc:"#F2A33C",glass:"rgba(10,12,16,.68)",onglass:"#EEF0F5"},
  "radial-gradient(1100px 620px at 50% -140px,#232836 0%,transparent 62%)",
  "radial-gradient(ellipse 85% 60% at 50% 34%,#24242E 0%,#121218 48%,#07070A 100%)","#101218"],
 dia:["Día",{bg:"#F1F2F5",bg2:"#FFFFFF",card:"#FFFFFF",card2:"#F6F7FA",line:"#E0E3E9",txt:"#171A20",mut:"#6B7280",acc:"#D97A24",glass:"rgba(255,255,255,.86)",onglass:"#171A20"},
  "radial-gradient(1100px 620px at 50% -160px,#FFFFFF 0%,transparent 64%)",
  "radial-gradient(ellipse 85% 60% at 50% 34%,#FFFFFF 0%,#EDEFF3 52%,#DFE3EA 100%)","#E9ECF1"],
 titanio:["Titanio",{bg:"#22252B",bg2:"#2A2E36",card:"#2E323B",card2:"#373C47",line:"#474D5A",txt:"#EDF0F4",mut:"#99A2B0",acc:"#7FA8C9",acc2:"#A8C4DB",glass:"rgba(26,29,35,.66)",onglass:"#EDF0F4"},
  "radial-gradient(1100px 620px at 50% -140px,#3A3A41 0%,transparent 62%)",
  "radial-gradient(ellipse 85% 60% at 50% 34%,#3C3C44 0%,#2A2A30 50%,#1C1C20 100%)","#24242A"],
 aurora:["Aurora",{bg:"#0B0B10",bg2:"#121219",card:"rgba(30,30,40,.74)",card2:"rgba(44,44,58,.62)",
  line:"rgba(255,255,255,.12)",txt:"#F2EFEA",mut:"#9C98A8",acc:"#F2A33C",acc2:"#E07B4A",
  ok:"#5BC98B",bad:"#E8795A",glass:"rgba(16,16,22,.62)",onglass:"#F2EFEA"}],
 /* Hierba: luz verde entre hojas, viva y en calma. El fondo respira. */
 lino:["Hierba",{bg:"#070D09",bg2:"#0E1711",card:"rgba(23,35,27,.72)",card2:"rgba(35,50,40,.58)",
  line:"rgba(190,214,196,.15)",txt:"#E4EDE6",mut:"#93A89A",acc:"#9FC9AC",acc2:"#CBE0D2",
  ok:"#9FC9AC",bad:"#D4A28C",glass:"rgba(7,13,9,.62)",onglass:"#E4EDE6"}],
 /* Cielo: el mismo encargo que Hierba, resuelto en claro. */
 cielo:["Cielo",{bg:"#E8F1F7",bg2:"#FFFFFF",card:"rgba(255,255,255,.82)",card2:"rgba(238,246,251,.74)",
  line:"rgba(70,110,140,.17)",txt:"#1B2A36",mut:"#5F7585",acc:"#2F7CA6",acc2:"#5FA3C6",
  ok:"#3C8F6B",bad:"#C2654A",glass:"rgba(255,255,255,.72)",onglass:"#1B2A36"}],
 rosa:["Rosa",{bg:"#FBF3F5",bg2:"#FFFFFF",card:"#FFFFFF",card2:"#F8EBEF",line:"#EEDCE3",
  txt:"#3A2630",mut:"#8C6B78",acc:"#C2497A",acc2:"#E0789F",ok:"#4F9E6E",bad:"#C4604A",
  glass:"rgba(255,255,255,.74)",onglass:"#3A2630"}]};
var THID=(function(){try{return LSget("g.theme")||"dia"}catch(e){return "dia"}})();
var APPNAME=(function(){try{return LSget("g.name")||"Joel Huillca"}catch(e){return "Joel Huillca"}})();
var heroCSS=null;
window.applyTheme=applyTheme;
function applyTheme(id){
 var t=THEMES[id]||THEMES.noche; THID=id;
 var r=document.documentElement.style;
 for(var k in t[1])r.setProperty("--"+k,t[1][k]);
 document.body.style.backgroundImage=t[2];
 if(!heroCSS){heroCSS=document.createElement("style");document.head.appendChild(heroCSS)}
 heroCSS.textContent=".hero{background:"+t[3]+"}";
 try{scene.background=new THREE.Color(t[4])}catch(e){}
 try{if(A3&&A3.sc){A3.sc.background=new THREE.Color(t[4]);if(A3.ready)A3.draw()}}catch(e){}
 try{if(ACTIVE)ACTIVE.draw()}catch(e){}
}
function applyName(n){
 APPNAME=n||"Joel Huillca";
 var a=document.querySelector(".brand .nm"); if(a)a.textContent=APPNAME;
 var b=document.querySelector(".intro b"); if(b)b.textContent=APPNAME;
 var ini=APPNAME.trim().split(/\s+/).map(function(w){return w.charAt(0)}).join("").slice(0,2).toUpperCase();
 var m=document.querySelector(".brand .mk"); if(m)m.textContent=ini||"JH";
}
(function(){
 var sh=document.getElementById("sheet"),op=document.getElementById("thOpts"),nm=document.getElementById("nmIn");
 Object.keys(THEMES).forEach(function(k){
  var b=document.createElement("button");b.type="button";b.textContent=THEMES[k][0];b.dataset.t=k;
  b.addEventListener("click",function(){applyTheme(k);try{LSset("g.theme",k)}catch(e){}mark();auroCheck()});
  try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e){}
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
 var shR=document.getElementById("shRacha");
 document.getElementById("streakB").addEventListener("click",function(){renderRacha();shR.classList.add("on")});
 document.getElementById("rachaX").addEventListener("click",function(){shR.classList.remove("on")});
 shR.addEventListener("click",function(ev){if(ev.target===shR)shR.classList.remove("on")});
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
function fondoDe(id){
 if(id==="aurora")return {base:"#0B0B10",luces:[
  {x:.20,y:.18,r:.80,c:"242,163,60",a:.26,sx:.000018,sy:.000011},
  {x:.84,y:.30,r:.68,c:"224,123,74",a:.21,sx:-.000015,sy:.00002},
  {x:.50,y:.88,r:.95,c:"126,92,196",a:.16,sx:.000012,sy:-.000014}]};
 /* Hierba: mas lento que Aurora a proposito. Tiene que calmar, no llamar. */
 /* Hierba: cuatro verdes de la misma familia, de pasto a lima. Las
    velocidades no son al azar: todas son multiplos simples de una sola
    (1, 1.5, 2 y 3). Asi los recorridos se cierran y vuelven a juntarse
    cada tanto, y el fondo respira en conjunto en vez de ir cada luz por
    su lado. Es lento a proposito: tiene que calmar, no llamar. */
 if(id==="lino"){
  /* Hierba, tercera vuelta, y esta vez con el encargo bien entendido: no
     tiene que impresionar, tiene que calmar. Antes eran verdes de neon a
     toda velocidad; eso llama la atencion, que es justo lo contrario. Ahora
     son cuatro verdes lavados (salvia, musgo, pino y una niebla casi blanca)
     muy tenues, y se mueven como diez veces mas lento: si miras un segundo
     parece quieto. Encima bajan hojas con el viento. */
  var B=.0000011;
  return {base:"#070D09",respira:true,
   luces:[
    {x:.22,y:.20,r:1.00,c:"138,173,146",a:.20,sx: B,    sy: B*1.5},
    {x:.80,y:.34,r:.86,c:"96,134,106", a:.18,sx:-B*1.5, sy: B},
    {x:.50,y:.84,r:1.10,c:"74,110,84",  a:.16,sx: B*2,  sy:-B*1.5},
    {x:.70,y:.10,r:.60,c:"200,219,205",a:.07,sx:-B*3,   sy: B*2}],
   motas:{tipo:"hoja",n:15,c:"176,206,184"}};
 }
 if(id==="cielo"){
  /* Cielo: el otro camino para lo mismo. Claro, con nubes que cruzan de
     verdad, lentas. Aca las luces no se suman (eso blanquea un fondo claro):
     se pintan encima, que es como se ve una nube sobre el azul. */
  var C=.0000016;
  return {base:"#BBD8EE",respira:true,mezcla:"source-over",
   luces:[
    {x:.24,y:.26,r:1.05,c:"214,233,246",a:.55,sx: C,    sy: C*.35},
    {x:.80,y:.16,r:.80,c:"226,240,250",a:.45,sx:-C*1.4, sy: C*.3},
    {x:.52,y:.82,r:1.20,c:"236,245,252",a:.60,sx: C*2,  sy:-C*.5}],
   motas:{tipo:"nube",n:8,c:"255,255,255"}};
 }
 return null;
}
var _fonRaf=0,_fonLimpia=null;
function fondoCheck(){
 var cfg=fondoDe(THID), raiz=document.documentElement;
 raiz.classList.toggle("fondo",!!cfg);
 raiz.classList.toggle("hierba",THID==="lino");
 raiz.classList.toggle("cielo",THID==="cielo");
 var cv=document.getElementById("auro");if(!cv)return;
 /* al cambiar de tema se apaga el anterior y se suelta su oyente de resize */
 if(_fonLimpia){_fonLimpia();_fonLimpia=null}
 if(_fonRaf){cancelAnimationFrame(_fonRaf);_fonRaf=0}
 if(!cfg)return;
 var cx=cv.getContext("2d");if(!cx)return;
 var ESC=0.34,t0=performance.now(),luces=cfg.luces;
 var quieto=false;
 try{quieto=matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
 function mide(){
  var w=innerWidth,h=innerHeight;
  cv.width=Math.max(1,Math.round(w*ESC));
  cv.height=Math.max(1,Math.round(h*ESC));
 }
 /* 30 por segundo basta: el movimiento es lento y a 60 no se nota la
    diferencia, pero si se nota en la bateria y al desplazar la pagina */
 var ultimo=-999, MINMS=33;
 /* una hoja: un ovalo suave e inclinado. A esta escala no hace falta mas
    detalle, y asi no cuesta nada de bateria. */
 function hoja(c,x,y,r,rot,col,a){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(1,.42);
  var g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,"rgba("+col+","+a.toFixed(3)+")");
  g.addColorStop(.6,"rgba("+col+","+(a*.45).toFixed(3)+")");
  g.addColorStop(1,"rgba("+col+",0)");
  c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,6.2832);c.fill();c.restore();
 }
 /* una nube: tres bultos pegados y achatados. Con uno solo parece una
    mancha; con tres ya lee como nube. */
 function nube(c,x,y,r,col,a){
  c.save();c.translate(x,y);c.scale(1,.46);
  var i,off=[[-r*.55,0,r*.62],[0,-r*.16,r*.84],[r*.6,r*.04,r*.56]];
  for(i=0;i<3;i++){
   var g=c.createRadialGradient(off[i][0],off[i][1],0,off[i][0],off[i][1],off[i][2]);
   g.addColorStop(0,"rgba("+col+","+a.toFixed(3)+")");
   g.addColorStop(.55,"rgba("+col+","+(a*.5).toFixed(3)+")");
   g.addColorStop(1,"rgba("+col+",0)");
   c.fillStyle=g;c.beginPath();c.arc(off[i][0],off[i][1],off[i][2],0,6.2832);c.fill();
  }
  c.restore();
 }
 function dib(now){
  if(!quieto)_fonRaf=requestAnimationFrame(dib);
  if(document.hidden)return;                        /* en segundo plano no gasta */
  if(document.body.classList.contains("fullon")||
     document.body.classList.contains("cufull"))return;   /* tapado por el visor 3D */
  if(!quieto&&now-ultimo<MINMS)return;
  ultimo=now;
  var t=now-t0,w=cv.width,h=cv.height,R=Math.max(w,h),k;
  var resp=cfg.respira?(1+Math.sin(t*0.00014)*0.13):1;
  cx.globalCompositeOperation="source-over";
  cx.fillStyle=cfg.base;cx.fillRect(0,0,w,h);
  cx.globalCompositeOperation=cfg.mezcla||"lighter";
  for(k=0;k<luces.length;k++){
   var L=luces[k];
   var x=(L.x+Math.sin(t*L.sx)*.13)*w, y=(L.y+Math.cos(t*L.sy)*.11)*h, r=L.r*R*.62;
   var al=L.a*resp;
   var g=cx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,"rgba("+L.c+","+al.toFixed(3)+")");
   g.addColorStop(.55,"rgba("+L.c+","+(al*.3).toFixed(3)+")");
   g.addColorStop(1,"rgba("+L.c+",0)");
   cx.fillStyle=g;cx.fillRect(0,0,w,h);
  }
  /* hojas o nubes. La posicion sale del reloj, no de una lista guardada:
     asi al girar el telefono no saltan ni hay que volver a repartirlas. */
  var mm=cfg.motas;
  if(mm){
   cx.globalCompositeOperation=(mm.tipo==="nube")?"source-over":"lighter";
   for(k=0;k<mm.n;k++){
    var f=k/mm.n, ph=f*6.2832+k*1.7;
    if(mm.tipo==="nube"){
     var nx=(((f+t*0.0000055*(1+(k%3)*0.4))%1.3)-0.15)*w;
     var ny=(0.06+((k*0.37)%1)*0.80)*h;
     nube(cx,nx,ny,(0.13+((k*0.23)%1)*0.13)*R,mm.c,0.42+((k*0.17)%1)*0.26);
    }else{
     var hx=(((f+Math.sin(t*0.000021+ph)*0.07+t*0.0000026*(1+(k%4)*0.3))%1.1)-0.05)*w;
     var hy=(((f*0.9+t*0.0000041*(1+(k%3)*0.3))%1.15)-0.075)*h;
     hoja(cx,hx,hy,(0.013+((k*0.31)%1)*0.017)*R,
          Math.sin(t*0.000065+ph)*0.9,mm.c,0.07+((k*0.19)%1)*0.07);
    }
   }
  }
  cx.globalCompositeOperation="source-over";
 }
 mide();
 function vuelve(){if(!document.hidden){ultimo=-999}}
 addEventListener("resize",mide);
 document.addEventListener("visibilitychange",vuelve);
 _fonLimpia=function(){
  removeEventListener("resize",mide);
  document.removeEventListener("visibilitychange",vuelve);
 };
 _fonRaf=requestAnimationFrame(dib);
}
function auroCheck(){return fondoCheck()}

function pintaCuenta(){
 var box=document.getElementById("cuentaBox");if(!box)return;
 var n=usuarioNom(),f=usuarioFoto(), ini=iniDe(n);
 box.innerHTML='<div class="av">'+ini+'</div>'
  +'<div class="dt"><b>'+(n||"Entraste sin cuenta")+'</b><span>'+(n?(LSget("g.via")==="google"?"Entraste con Google":(LSget("g.cuenta")||"Entraste con tu correo")):"Tus datos solo est\u00e1n en este tel\u00e9fono")+'</span></div>'
  +(n?'<button type="button" id="salirB">Salir</button>':'<button type="button" id="entrarB">Entrar</button>');
 try{ponFoto(box.querySelector(".av"),usuarioFoto(),ini)}catch(e){}
 var sb=document.getElementById("salirB");
 if(sb)sb.addEventListener("click",function(){
  function limpia(){
   LSset("g.user","");LSset("g.foto","");LSset("g.cuenta","");LSset("g.via","");
   /* Se reemplaza la entrada del historial en vez de agregar una. Antes, con
      el boton de atras del navegador se volvia a la pagina con la sesion
      puesta y reaparecia el perfil de quien acababa de salir. */
   try{sessionStorage.setItem("reentrar","1")}catch(e){}
   try{location.replace(location.pathname)}catch(e){location.reload()}
  }
  /* se agrego la sesion, se puede retirar: tambien en la nube */
  if(window.NUBE&&NUBE.hay())NUBE.salir().then(limpia,limpia); else limpia();
 });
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
 /* ---- donde cae el descanso ----
    El plan tiene cuatro dias de pesas, uno de movimiento libre y dos de
    descanso. Lo que se elige aqui es donde cae el descanso largo; el resto
    del plan se corre con el, manteniendo el mismo orden. */
 var dOps=document.getElementById("descOpts"), dNota=document.getElementById("descNota");
 var DLARGO=["lunes","martes","mi\u00e9rcoles","jueves","viernes","s\u00e1bado","domingo"];
 function pintaDesc(){
  var pend=LSget("g.giroProx"), desde=LSget("g.giroDesde");
  var efectivo=(pend!==null&&pend!=="")?Number(pend):GIRO;
  var cae=DKEY7[(3+efectivo)%7];
  if(dOps)dOps.querySelectorAll("button").forEach(function(x){
   x.setAttribute("aria-pressed",x.dataset.d===cae?"true":"false")});
  if(!dNota)return;
  var base="El plan se corre contigo: pesas, tir\u00f3n, piernas, descanso, y as\u00ed. "
   +"Cumplir el descanso tambi\u00e9n suma a tu racha.";
  if(pend!==null&&pend!==""&&Number(pend)!==GIRO){
   dNota.innerHTML='<b>Queda tomado para el '+DLARGO[DKEY7.indexOf(cae)]+'.</b> '
    +'Entra el lunes '+diaMes(desde)+', no hoy: as\u00ed no se te mueve lo que ya '
    +'anotaste esta semana. Tu descanso sigue siendo el '
    +DLARGO[(3+GIRO)%7]+' hasta entonces. '+base;
  }else{
   dNota.textContent="Tu descanso largo cae el "+DLARGO[DKEY7.indexOf(cae)]+". "+base;
  }
 }
 if(dOps)dOps.addEventListener("click",function(e){
  var x=e.target.closest&&e.target.closest("button"); if(!x||!x.dataset.d)return;
  /* Antes el plan se corria al instante. Si estabas a mitad de semana y ya
     habias entrenado el martes, de pronto el martes mostraba otra sesion y lo
     anotado dejaba de cuadrar. Ahora el cambio queda tomado y entra el lunes:
     la semana en curso se respeta. */
  var nuevo=((DKEY7.indexOf(x.dataset.d)-3)%7+7)%7;
  LSset("g.giroProx",String(nuevo));
  try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e){}
  LSset("g.giroDesde",proximoLunes());
  pintaDesc();
  try{renderChips();renderSess();pintaHoy()}catch(e2){try{renderChips();renderSess()}catch(e3){}}
 });
 pintaDesc();

 /* ---- tu foto de perfil ----
    Sube una del telefono: tuya, tu gato, lo que sea. Se recorta cuadrada y
    se baja a 160 px antes de guardarla, porque una foto de camara pesa
    varios megas y esto tiene que caber en el telefono y viajar a la nube en
    cada sincronizacion. A ese tamano se ve bien dentro de un circulo. */
 var fb=document.getElementById("fotoBox");
 if(fb){
  var hayF=!!usuarioFoto();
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

 /* ---- la burbuja de amigos se puede apagar ----
    Hay gente que entrena sola y no quiere una invitaci\u00f3n permanente en
    pantalla. Sale encendida siempre la primera vez; apagarla es decisi\u00f3n suya. */
 var bo=document.getElementById("burOpts");
 if(bo){
  function pintaBur(){
   var on=LSget("g.burbuja")!=="0";
   bo.querySelectorAll("button").forEach(function(x){
    x.setAttribute("aria-pressed",(x.dataset.b==="1")===on?"true":"false")});
   var f=document.getElementById("fabAmi"); if(f)f.hidden=!on;
  }
  bo.addEventListener("click",function(e){
   var x=e.target.closest&&e.target.closest("button"); if(!x||!x.dataset.b)return;
   LSset("g.burbuja",x.dataset.b); pintaBur();
   try{window.__destelloGuardado&&window.__destelloGuardado()}catch(e){}
  });
  pintaBur();
  /* la burbuja tambien se puede apagar desde ella misma, asi que hace falta
     poder repintar este ajuste desde fuera de este bloque */
  window.__pintaBurOpts=pintaBur;
 }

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
function lunesDe(d){
 var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());
 var dia=(x.getDay()+6)%7;           /* lunes = 0 */
 x.setDate(x.getDate()-dia);
 return x;
}
function isoDe(d){
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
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
  pintaAmiSh(); shA.classList.add("on");
 });
 document.getElementById("amiX").addEventListener("click",function(){shA.classList.remove("on")});
 shA.addEventListener("click",function(e){if(e.target===shA)shA.classList.remove("on")});
 document.getElementById("amiAdd").addEventListener("click",function(){
  if(!(window.NUBE&&NUBE.hay&&NUBE.hay())){
   try{sessionStorage.setItem("reentrar","1")}catch(e){}
   location.reload(); return;
  }
  pintaQRSh(); shQ.classList.add("on");
 });
 document.getElementById("qrX").addEventListener("click",function(){amPara();shQ.classList.remove("on")});
 shQ.addEventListener("click",function(e){if(e.target===shQ){amPara();shQ.classList.remove("on")}});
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
   shQ.classList.remove("on"); pideAmigo(cod);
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
    shQ.classList.remove("on");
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
function pintaQRSh(){
 var b=document.getElementById("qrShBox"); if(!b)return;
 var cod=AMI.codigo||"";
 if(!cod){b.innerHTML='<p>Necesitas una cuenta para tener c\u00f3digo.</p>';return}
 var svg="";
 /* Correccion de errores alta: al tapar el centro con la foto se pierde
    parte del dibujo, y con "H" el codigo sigue leyendose igual. */
 try{var q=qrcode(0,"H");q.addData(amLink());q.make();svg=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch(e){}
 var foto=usuarioFoto(), nom=String(usuarioNom()||"").trim();
 var ini=nom?nom.split(/\s+/).slice(0,2).map(function(x){return x.charAt(0)}).join("").toUpperCase():"";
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
  +'<b class="cod">'+cod+'</b>'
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
   +'<span class="qn">'+g.n+'</span><span class="pts">'+pts+'</span>'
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

function amIni(n){
 return String(n||"?").trim().split(/\s+/).map(function(w){return w.charAt(0)})
   .join("").slice(0,2).toUpperCase();
}
/* Antes la foto del amigo se pintaba de una, y cuando Google bloqueaba o
   caducaba su URL quedaba un circulo vacio: ni foto ni iniciales, porque el
   CSS ya habia escondido las letras. Ahora se marca con data-f y la pinta
   ponFoto despues, que solo cambia el circulo si la imagen cargo de verdad.
   Si no carga, se ven las iniciales, que es informacion; un hueco no lo es. */
function amAvatar(n,f){
 return '<div class="av" data-f="'+(f?String(f).replace(/["\\<>]/g,""):"")+'">'+amIni(n)+'</div>';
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
  AMI.lista=r[0]||[]; AMI.codigo=r[1]||AMI.codigo; AMI.semana=r[2]||AMI.semana; AMI.error="";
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
 var gente=[{id:yo,n:"T\u00fa",yo:true,f:usuarioFoto(),d:misDias}];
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
   +(g?iniDe(g.n):"\u00b7")+'</div></div>'
   +'<div class="col" style="height:'+alt+'px"><span>'+(g?g.d:"\u2014")+'</span></div>'
   +'<div class="nm">'+(g?g.n:(pos===2?"libre":"libre"))+'</div></div>';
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
   ? ("Est\u00e1s empatado con "+delante.n+". El pr\u00f3ximo d\u00eda desempata.")
   : ("Te "+(dif===1?"falta 1 d\u00eda":"faltan "+dif+" d\u00edas")+" para alcanzar a "+delante.n+".");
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
var QUITA_BUR='<button type="button" class="quitaBur" id="quitaBur">no uso esto, ocultar la burbuja</button>';
function enganchaQuitaBur(){
 var qb=document.getElementById("quitaBur"); if(!qb)return;
 qb.addEventListener("click",function(){
  LSset("g.burbuja","0");
  var sh=document.getElementById("shAmi"); if(sh)sh.classList.remove("on");
  if(window.__pintaBurOpts)window.__pintaBurOpts();
  else{var f=document.getElementById("fabAmi"); if(f)f.hidden=true}
 });
}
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
  b.insertAdjacentHTML("beforeend",QUITA_BUR); enganchaQuitaBur();
  return;
 }
 if(AMI.lista===null){
  b.innerHTML='<p class="amNota" style="margin-top:0">'+(AMI.cargando?"Buscando\u2026":"\u2014")+'</p>'+QUITA_BUR;
  enganchaQuitaBur();
  if(!AMI.cargando)cargaAmigos();
  return;
 }
 var l=AMI.lista,i,h="";
 /* Arriba, tu racha: es lo primero que uno viene a ver al abrir esto. */
 var rr=racha();
 h+='<div class="amiMi"><span class="fu">'+(rr>0?"\ud83d\udd25":"\u2744\ufe0f")+'</span>'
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
    +'<div class="dt"><b>'+q.nombre+'</b><span>quiere ver tu racha</span></div>'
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
   h+='<div class="amFila'+(q2?" quita":"")+'" data-am="'+a.id+'">'+amAvatar(a.nombre,a.foto)
    +'<div class="dt"><b>'+a.nombre+'</b><span>'+(q2?"mantener para quitar \u00b7 suelta para dejarlo":sub)+'</span></div>'
    +(q2?'<button type="button" class="no" data-quitar="'+a.id+'">Quitar</button>'
        :'<div class="rch">'+(a.racha>0?"\ud83d\udd25 "+a.racha:"\u2014")+'</div>')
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
    +'<div class="dt"><b>'+m.nombre+'</b><span>le lleg\u00f3 tu solicitud</span></div>'
    +'<button type="button" class="no" data-no="'+m.id+'">\u2715</button></div>';
  }
 }
 /* Antes aqui iba un "todavia no sigues a nadie". Con la tabla de la semana
    siempre a la vista, su pie ya dice lo mismo y mejor: dos avisos seguidos
    diciendo que estas solo era insistir. */
 /* El ajuste para quitar la burbuja estaba en Ajustes, correcto y rotulado,
    pero al final de una hoja larga: existia sin que nadie lo encontrara.
    Aqui, al pie de la propia burbuja, es donde la persona esta justo cuando
    piensa "esto no lo uso". Discreto a proposito, no un boton grande. */
 h+=QUITA_BUR;
 b.innerHTML=h;
 enganchaQuitaBur();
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
var _vaciarArmado=0;
function pintaNube(){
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
 b.innerHTML='<div class="nube'+(e.error?" mal":"")+'"><i></i><div><b>'+quien+'</b><br>'+txt+'</div></div>'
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
 ponFoto(m,usuarioFoto(),iniDe(usuarioNom()||"JH"));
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
   if(b.dataset.s==="m"&&!LSget("g.guia")){GSEL="minerales";LSset("g.guia",GSEL);pintaGuia()}
  }catch(e2){}
  try{pintaSesion&&pintaSesion()}catch(e){}
 });
 function liga(el,k,mn,mx){
  el.addEventListener("input",function(){
   var v=parseFloat(el.value);
   if(v>=mn&&v<=mx){ONB[k]=v}else if(el.value===""){delete ONB[k]}else{return}
   guardaOnb();nota();try{renderProt()}catch(e){}
   try{if(curTab==="comida")document.getElementById("tSub").textContent=metaProt()+" g de proteína al día"}catch(e){}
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
     try{renderProt();renderAgua();pintaGuia();pintaComidas();renderSess();renderChips();
         if(typeof filtraNivel==="function")filtraNivel();
         window.pintaDatos&&window.pintaDatos()}catch(e2){}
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
window.__onbListo=function(){
 try{ONB=JSON.parse(LSget("g.onb")||"null")||{}}catch(e){ONB={}}
 pintaUsuario();pintaCuenta();
 try{renderProt()}catch(e){}
 try{window.pintaDatos&&window.pintaDatos()}catch(e){}
 try{document.getElementById("tSub").textContent=(curTab==="hoy")?subHoy():(curTab==="comida"?(metaProt()+" g de proteína al día"):HEAD[curTab][1])}catch(e){}
};
pintaUsuario();pintaCuenta();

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
var INK="#4A3426";
var /* Ilustraciones de comida: SVG dibujado a mano, trazo cálido sobre fondo propio.
   Paleta independiente del tema: cada dibujo trae su disco de fondo. */

ILUS={

huevo:'<circle cx="60" cy="60" r="52" fill="#FFF6E2"/>'+
 '<path d="M32 70c-6-9-3-20 6-25 3-2 4-5 4-8 1-9 10-15 19-12 4 1 8 1 12-1 9-4 19 2 20 12 0 3 2 6 4 8 7 7 5 18-4 23-3 2-5 4-6 7-3 9-14 13-22 8-3-2-7-2-10 0-8 4-18 0-21-8-1-2-1-3-2-4z" fill="#FFFDF8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<circle cx="62" cy="58" r="17" fill="#F7B13C" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M54 52c2-3 6-5 9-5" stroke="#FFE09A" stroke-width="3.4" stroke-linecap="round" fill="none"/>',

palta:'<circle cx="60" cy="60" r="52" fill="#EEF6E4"/>'+
 '<path d="M60 16c14 0 25 13 25 29 0 6-2 11-3 16-2 8 1 13-2 22-3 8-11 13-20 13s-17-5-20-13c-3-9 0-14-2-22-1-5-3-10-3-16 0-16 11-29 25-29z" fill="#5E9637" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M60 25c10 0 18 10 18 21 0 5-2 9-3 14-2 8 1 12-1 19-2 6-8 10-14 10s-12-4-14-10c-2-7 1-11-1-19-1-5-3-9-3-14 0-11 8-21 18-21z" fill="#CFE08A" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<ellipse cx="60" cy="68" rx="15" ry="17" fill="#8C5A2B" stroke="'+INK+'" stroke-width="2.4"/>'+
 '<path d="M52 60c2-4 6-6 9-6" stroke="#C08B4F" stroke-width="3" stroke-linecap="round" fill="none"/>',

avena:'<circle cx="60" cy="60" r="52" fill="#FBF1DF"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#E3C98E" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<ellipse cx="48" cy="51" rx="8" ry="4.4" fill="#F0E0B8" stroke="'+INK+'" stroke-width="1.9" transform="rotate(-16 48 51)"/>'+
 '<ellipse cx="70" cy="53" rx="8" ry="4.4" fill="#F0E0B8" stroke="'+INK+'" stroke-width="1.9" transform="rotate(12 70 53)"/>'+
 '<ellipse cx="59" cy="58" rx="7.5" ry="4.2" fill="#EDD9A8" stroke="'+INK+'" stroke-width="1.9" transform="rotate(-4 59 58)"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>',

lenteja:'<circle cx="60" cy="60" r="52" fill="#FBEDE2"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#C4652F" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<circle cx="47" cy="51" r="5.4" fill="#E08B4C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="61" cy="48" r="5.4" fill="#D9793C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="73" cy="53" r="5.4" fill="#E08B4C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="54" cy="58" r="5" fill="#D9793C" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<circle cx="67" cy="59" r="4.6" fill="#C4652F" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>',

pollo:'<circle cx="60" cy="60" r="52" fill="#FDF0E6"/>'+
 '<path d="M36 76c-5-2-10 0-12 5-1 4 1 7 4 8 0 4 3 7 7 7 5 0 8-4 7-9 3-2 4-5 3-8z" fill="#FBF7F0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/>'+
 '<path d="M72 22c13 0 23 11 23 25 0 10-5 18-13 23-6 4-9 7-13 12-6 7-17 7-23 0-4-5-5-11-3-17 2-5 2-9 0-14-4-12 4-24 16-25 4 0 7-2 9-4z" fill="#EFC396" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M66 36c6 1 11 6 12 12" stroke="#FFE2C4" stroke-width="3.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M50 64c5 4 12 5 18 3" stroke="#D29A69" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".8"/>',

atun:'<circle cx="60" cy="60" r="52" fill="#EAF2F7"/>'+
 '<ellipse cx="60" cy="74" rx="34" ry="12" fill="#9AA7B2" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M26 56v18M94 56v18" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round"/>'+
 '<ellipse cx="60" cy="56" rx="34" ry="12" fill="#C3CED7" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<ellipse cx="60" cy="56" rx="25" ry="8" fill="#E4A86A" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<path d="M48 54h8M62 58h10M54 59h4" stroke="#B9763C" stroke-width="2.4" stroke-linecap="round"/>'+
 '<path d="M84 46c7-7 13-9 16-7 2 2 0 8-6 15" fill="#DCE4EA" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>',

platano:'<circle cx="60" cy="60" r="52" fill="#FDF6DC"/>'+
 '<path d="M30 40c0 26 16 46 40 46 10 0 17-3 20-7 2-3 1-6-3-6-18 0-35-14-39-33-1-5-4-7-9-7-6 0-9 3-9 7z" fill="#F4CE3E" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M34 37c3 22 18 38 38 40" stroke="#FFE785" stroke-width="3.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M30 40c-1-5-3-7-6-8" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M90 79c4 1 6 3 7 6" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M44 68c6 8 14 13 23 15" stroke="#D8A92C" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".8"/>',

yogur:'<circle cx="60" cy="60" r="52" fill="#F6EFFA"/>'+
 '<path d="M36 44h48l-5 42c-1 6-6 9-19 9s-18-3-19-9z" fill="#FBFBFD" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<ellipse cx="60" cy="44" rx="24" ry="7" fill="#FFFFFF" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M39 60c7 4 14 6 21 6s14-2 21-6l-3 26c-1 5-5 8-18 8s-17-3-18-8z" fill="#F0E4F6" stroke="'+INK+'" stroke-width="2.2" stroke-linejoin="round"/>'+
 '<circle cx="54" cy="42" r="4.6" fill="#D1537E" stroke="'+INK+'" stroke-width="2"/>'+
 '<circle cx="67" cy="43" r="4" fill="#B23A66" stroke="'+INK+'" stroke-width="2"/>'+
 '<path d="M80 36c6-9 11-13 14-11 3 2 2 8-3 16" fill="none" stroke="'+INK+'" stroke-width="2.4" stroke-linecap="round"/>',

whey:'<circle cx="60" cy="60" r="52" fill="#FBF0E4"/>'+
 '<path d="M34 46h52v38c0 8-9 13-26 13s-26-5-26-13z" fill="#E9EDF2" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<rect x="36" y="34" width="48" height="12" rx="4" fill="#D97A24" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<rect x="44" y="58" width="32" height="24" rx="3" fill="#F7F9FB" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<path d="M50 66h20M50 74h13" stroke="#C3CED7" stroke-width="2.6" stroke-linecap="round"/>'+
 '<path d="M90 62c7 0 12 6 12 12s-5 12-12 12z" fill="#E0C79D" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>'+
 '<path d="M90 62v24" stroke="'+INK+'" stroke-width="2.4" stroke-linecap="round"/>',

carne:'<circle cx="60" cy="60" r="52" fill="#FBEBEA"/>'+
 '<path d="M44 28c16-5 34 0 43 13 8 12 6 29-5 39-9 8-23 11-35 8-13-4-22-15-23-28-1-14 7-28 20-32z" fill="#F3E8D8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M47 36c13-4 28 0 35 11 7 10 5 24-4 32-8 7-19 9-29 6-11-3-18-12-19-23-1-11 6-23 17-26z" fill="#C4524C" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"/>'+
 '<path d="M53 44c8-3 17-1 23 5" stroke="#E08A82" stroke-width="3.4" stroke-linecap="round" fill="none"/>'+
 '<path d="M50 62c6 2 12 2 17 0M56 72c6 1 11 0 15-2M66 54c4 1 7 3 9 6" stroke="#9B3A36" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".75"/>'
};

ILUS.garbanzo='<circle cx="60" cy="60" r="52" fill="#FBF4E4"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#D9B263" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<path d="M47 48c4 0 6 2 6 5s-2 6-6 6-6-3-6-6c0-2 1-3 2-4 0-2 1-3 4-1z" fill="#EBCB8A" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M61 44c4 0 6 2 6 5s-2 6-6 6-6-3-6-6c0-2 1-3 2-4 0-2 1-3 4-1z" fill="#F0D79E" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M74 50c4 0 6 2 6 5s-2 6-6 6-6-3-6-6c0-2 1-3 2-4 0-2 1-3 4-1z" fill="#EBCB8A" stroke="'+INK+'" stroke-width="1.9"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.tofu='<circle cx="60" cy="60" r="52" fill="#F7F4EA"/>'+
 '<path d="M30 52l24-13 36 10-24 14z" fill="#FFFDF4" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M30 52v22l36 11V63z" fill="#F3EFDE" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M66 63v22l24-14V49z" fill="#E7E1CA" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M38 60l8 2M38 68l8 2" stroke="#D5CEB4" stroke-width="2.4" stroke-linecap="round"/>'+
 '<path d="M74 60l8-5" stroke="#CFC7AC" stroke-width="2.4" stroke-linecap="round"/>';

ILUS.nuez='<circle cx="60" cy="60" r="52" fill="#F7EFE6"/>'+
 '<path d="M42 34c11-6 24-2 30 8 6 11 3 25-7 32-9 6-21 4-28-4-8-9-7-24 5-36z" fill="#C98B4B" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M50 38c8-3 16 0 20 7 4 8 2 18-5 23-7 5-15 3-20-3-6-7-5-18 5-27z" fill="#E6B377" stroke="'+INK+'" stroke-width="2.2"/>'+
 '<path d="M57 40c2 10 0 22-4 30M50 48c6 2 13 2 18-1M51 62c6 2 13 1 18-2" stroke="#A86B32" stroke-width="2.2" stroke-linecap="round" fill="none"/>'+
 '<ellipse cx="84" cy="78" rx="12" ry="9" fill="#8C5A2B" stroke="'+INK+'" stroke-width="2.4" transform="rotate(-20 84 78)"/>';

ILUS.quinoa='<circle cx="60" cy="60" r="52" fill="#F4F1E6"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#D8C9A0" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<circle cx="48" cy="50" r="3.4" fill="#EFE6C9" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="58" cy="46" r="3.4" fill="#E3D5AE" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="69" cy="50" r="3.4" fill="#EFE6C9" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="53" cy="57" r="3.2" fill="#E3D5AE" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<circle cx="65" cy="58" r="3.2" fill="#EFE6C9" stroke="'+INK+'" stroke-width="1.7"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.arroz='<circle cx="60" cy="60" r="52" fill="#F6F4EE"/>'+
 '<ellipse cx="60" cy="54" rx="33" ry="11" fill="#F2EFE4" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<ellipse cx="49" cy="50" rx="5" ry="2.6" fill="#FFFFFF" stroke="'+INK+'" stroke-width="1.6" transform="rotate(-24 49 50)"/>'+
 '<ellipse cx="61" cy="47" rx="5" ry="2.6" fill="#FFFFFF" stroke="'+INK+'" stroke-width="1.6" transform="rotate(12 61 47)"/>'+
 '<ellipse cx="72" cy="52" rx="5" ry="2.6" fill="#FFFFFF" stroke="'+INK+'" stroke-width="1.6" transform="rotate(-8 72 52)"/>'+
 '<ellipse cx="56" cy="57" rx="4.6" ry="2.4" fill="#FBFAF6" stroke="'+INK+'" stroke-width="1.6" transform="rotate(20 56 57)"/>'+
 '<path d="M27 54h66c0 19-15 32-33 32S27 73 27 54z" fill="#EDE3F0" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M36 68c3 7 11 12 19 13" stroke="#DCCFE0" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.fideo='<circle cx="60" cy="60" r="52" fill="#FDF6E4"/>'+
 '<ellipse cx="60" cy="56" rx="34" ry="12" fill="#F0D98E" stroke="'+INK+'" stroke-width="2.5"/>'+
 '<path d="M36 52c7-7 16-9 24-5M44 46c7-5 16-5 23 0M52 42c6-3 13-3 19 1M62 50c7-4 15-3 21 2" stroke="#D9B85E" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M38 56c8-6 18-8 26-4M58 58c8-5 17-4 24 1" stroke="#E8CC79" stroke-width="2.6" stroke-linecap="round" fill="none"/>'+
 '<path d="M26 56h68c0 20-15 33-34 33S26 76 26 56z" fill="#F3F6F8" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M35 70c3 7 11 12 19 13" stroke="#D8DEE4" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

ILUS.pan='<circle cx="60" cy="60" r="52" fill="#FBF0DF"/>'+
 '<path d="M26 58c0-16 15-26 34-26s34 10 34 26c0 15-13 24-34 24S26 73 26 58z" fill="#E3B472" stroke="'+INK+'" stroke-width="2.6"/>'+
 '<path d="M34 54c6-5 15-8 26-8s20 3 26 8" stroke="#F0C98A" stroke-width="3.4" stroke-linecap="round" fill="none"/>'+
 '<path d="M44 40c2-4 5-6 8-6M60 36c3-3 7-4 10-3M74 42c3-2 6-2 9 0" stroke="'+INK+'" stroke-width="2.2" stroke-linecap="round" fill="none"/>';

ILUS.papa='<circle cx="60" cy="60" r="52" fill="#FAF3E4"/>'+
 '<path d="M38 36c12-7 28-6 38 3 9 9 10 24 2 34-8 11-24 15-36 9-13-6-18-21-13-33 2-6 5-10 9-13z" fill="#C99A5E" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M46 44c8-4 17-3 23 3" stroke="#E0BA87" stroke-width="3.4" stroke-linecap="round" fill="none"/>'+
 '<ellipse cx="50" cy="60" rx="3.4" ry="2.4" fill="#9B6E3C" transform="rotate(-20 50 60)"/>'+
 '<ellipse cx="68" cy="56" rx="3" ry="2.1" fill="#9B6E3C" transform="rotate(14 68 56)"/>'+
 '<ellipse cx="62" cy="72" rx="3.2" ry="2.2" fill="#9B6E3C" transform="rotate(-6 62 72)"/>';

ILUS.leche='<circle cx="60" cy="60" r="52" fill="#F2F6FA"/>'+
 '<path d="M44 34h32v14l6 9v39c0 4-3 6-8 6H46c-5 0-8-2-8-6V57l6-9z" fill="#FBFCFE" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M38 66h44" stroke="'+INK+'" stroke-width="2.3"/>'+
 '<path d="M38 66v30c0 4 3 6 8 6h28c5 0 8-2 8-6V66z" fill="#E6EFF7" stroke="'+INK+'" stroke-width="2.3" stroke-linejoin="round"/>'+
 '<path d="M44 34h32" stroke="'+INK+'" stroke-width="2.6" stroke-linecap="round"/>'+
 '<circle cx="60" cy="82" r="8" fill="#FFFFFF" stroke="'+INK+'" stroke-width="2.2"/>';

ILUS.queso='<circle cx="60" cy="60" r="52" fill="#FDF5DE"/>'+
 '<path d="M24 56l50-20 24 14v24l-24 12-50-6z" fill="#F2C94C" stroke="'+INK+'" stroke-width="2.6" stroke-linejoin="round"/>'+
 '<path d="M24 56l50 6 24-12M74 62v30" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round" fill="none"/>'+
 '<ellipse cx="42" cy="62" rx="6" ry="4.4" fill="#E0AE2C" stroke="'+INK+'" stroke-width="1.8"/>'+
 '<ellipse cx="60" cy="68" rx="5" ry="3.6" fill="#E0AE2C" stroke="'+INK+'" stroke-width="1.8"/>'+
 '<ellipse cx="86" cy="70" rx="4" ry="6" fill="#D9A92C" stroke="'+INK+'" stroke-width="1.8"/>';

ILUS.semilla='<circle cx="60" cy="60" r="52" fill="#F1F6E8"/>'+
 '<path d="M48 34c7 0 12 8 12 17s-5 16-12 16-12-7-12-16 5-17 12-17z" fill="#9BBF5C" stroke="'+INK+'" stroke-width="2.3" transform="rotate(-24 48 45)"/>'+
 '<path d="M74 40c7 0 12 8 12 17s-5 16-12 16-12-7-12-16 5-17 12-17z" fill="#B4D06F" stroke="'+INK+'" stroke-width="2.3" transform="rotate(20 74 51)"/>'+
 '<path d="M60 64c7 0 12 8 12 17s-5 16-12 16-12-7-12-16 5-17 12-17z" fill="#8FB150" stroke="'+INK+'" stroke-width="2.3" transform="rotate(-6 60 75)"/>'+
 '<path d="M44 40c2 5 2 11 0 16M70 46c2 5 2 11 0 16M56 70c2 5 2 11 0 16" stroke="#6F8F3C" stroke-width="1.9" stroke-linecap="round" fill="none"/>';

/* alimentos: proteina por porcion y un dato con fuente real */
var FOOD={
 normal:[
  ["huevo","Huevo",6,"El huevo <b>entero</b> construye 40% m&aacute;s m&uacute;sculo despu&eacute;s de entrenar que la misma prote&iacute;na solo de clara. La yema no sobra.","Am J Clin Nutr, 2017"],
  ["whey","1 scoop",25,"Un scoop <b>al ras</b> son 30 g de polvo y 25 g de prote&iacute;na. Copeteado te sube la cuenta sin que te des cuenta.","Etiqueta del tarro"],
  ["pollo","Pollo, una palma",35,"100 g de pechuga cocida llevan <b>31 g</b> de prote&iacute;na. Es la m&aacute;s barata por gramo en Chile.","USDA FoodData Central"],
  ["carne","Carne, una palma",38,"El hierro de la carne se absorbe <b>mucho mejor</b> que el de las plantas: tu cuerpo lo reconoce distinto.","Int J Vitam Nutr Res"],
  ["atun","Lata de at&uacute;n",25,"El at&uacute;n <b>light</b> tiene bastante menos mercurio que el albacora. Para comer seguido, elige light.","FDA"],
  ["palta","Media palta",2,"Media palta en la ensalada multiplica por <b>15</b> el betacaroteno que alcanzas a absorber de las verduras.","J Nutr, 2005"],
  ["avena","Avena, un plato",8,"3 g de betaglucano al d&iacute;a <b>bajan el colesterol malo</b>. Un plato de avena trae cerca de la mitad.","EFSA"],
  ["lenteja","Lentejas, un plato",18,"Con tomate o lim&oacute;n al lado absorbes <b>varias veces m&aacute;s hierro</b> de ese plato. Sin eso, se pierde.","Am J Clin Nutr"],
  ["yogur","Yogur",8,"El <b>griego</b> tiene casi el doble de prote&iacute;na que el normal, por el mismo precio del pote.","USDA FoodData Central"],
  ["platano","Pl&aacute;tano",1,"Un pl&aacute;tano lleva cerca de <b>400 mg de potasio</b>, el mineral que te ayuda a bajar la presi&oacute;n.","USDA FoodData Central"],
  ["arroz","Arroz, un plato",4,"Es el combustible, no el enemigo. Si entrenas fuerte, <b>sin arroz no rindes</b>. El problema es el plato de m&aacute;s, no el arroz.","Br J Sports Med"],
  ["fideo","Fideos, un plato",8,"Los fideos al dente suben <b>menos la glucosa</b> que los recocidos. Mismo paquete, distinto efecto.","Am J Clin Nutr"],
  ["pan","Pan, dos marraquetas",8,"La marraqueta trae harina, agua, sal y levadura. Es <b>comida de verdad</b>, sin grasa agregada.","Tabla chilena de composici&oacute;n"],
  ["papa","Papas, dos medianas",5,"La papa cocida y <b>enfriada</b> hace almid&oacute;n resistente: alimenta tus bacterias y llena m&aacute;s.","Food Chem"],
  ["leche","Leche, un vaso grande",8,"Despu&eacute;s de entrenar, la leche funciona tan bien como muchos batidos, y <b>cuesta la cuarta parte</b>.","Am J Clin Nutr"],
  ["queso","Queso, dos rebanadas",10,"Diez gramos de prote&iacute;na y buen calcio. Vigila la sal: es <b>lo m&aacute;s salado</b> de la mesa.","USDA FoodData Central"]
 ],
 vegano:[
  ["tofu","Tofu firme, 100 g",17,"El tofu firme llega a <b>17 g</b> de prote&iacute;na por 100 g y trae calcio si est&aacute; cuajado con sales de calcio.","USDA FoodData Central"],
  ["lenteja","Lentejas, un plato",18,"Con tomate o lim&oacute;n al lado absorbes <b>varias veces m&aacute;s hierro</b>. Sin vitamina C, se pierde casi todo.","Am J Clin Nutr"],
  ["garbanzo","Garbanzos, un plato",15,"Garbanzo m&aacute;s arroz se <b>completan</b>: juntos traen todos los amino&aacute;cidos que te faltan por separado.","FAO"],
  ["quinoa","Quinoa, un plato",8,"La quinoa es de las pocas plantas con los <b>nueve amino&aacute;cidos esenciales</b> completos.","FAO"],
  ["avena","Avena, un plato",8,"3 g de betaglucano al d&iacute;a <b>bajan el colesterol malo</b>. Un plato trae cerca de la mitad.","EFSA"],
  ["nuez","Pu&ntilde;ado de nueces",6,"Un pu&ntilde;ado son <b>180 calor&iacute;as</b>. Rinden mucho para subir de peso, poco si quieres bajar.","USDA FoodData Central"],
  ["palta","Media palta",2,"Media palta multiplica por <b>15</b> el betacaroteno que absorbes de las verduras del plato.","J Nutr, 2005"],
  ["platano","Pl&aacute;tano",1,"Cerca de <b>400 mg de potasio</b>. Despu&eacute;s de entrenar repone lo que botaste sudando.","USDA FoodData Central"],
  ["arroz","Arroz, un plato",4,"Arroz con legumbres es la pareja de siempre: <b>juntos arman la prote&iacute;na completa</b>.","FAO"],
  ["fideo","Fideos, un plato",8,"El trigo trae m&aacute;s prote&iacute;na de la que crees: un plato llega a <b>8 g</b>.","USDA FoodData Central"],
  ["pan","Pan, dos marraquetas",8,"Pan con hummus o con palta y tomate: <b>barato, r&aacute;pido y completo</b>.","Tabla chilena de composici&oacute;n"],
  ["papa","Papas, dos medianas",5,"Cocida y <b>enfriada</b> hace almid&oacute;n resistente, que alimenta tus bacterias buenas.","Food Chem"],
  ["leche","Bebida de soya, un vaso",7,"De las vegetales es la &uacute;nica con <b>prote&iacute;na parecida a la leche</b>. La de almendra casi no trae.","USDA FoodData Central"],
  ["semilla","Semillas, dos cucharadas",5,"Las de z&aacute;pallo traen hierro y zinc, dos de los que m&aacute;s <b>faltan en dieta vegana</b>.","J Acad Nutr Diet"]
 ]};

var DIETA=LSget("g.dieta")||"normal";
function pKey(){return "g.p."+today()}
function lKey(){return "g.plog."+today()}
function comLog(){try{return JSON.parse(S.g(lKey())||"[]")||[]}catch(e){return []}}
function comGuarda(l){S.s(lKey(),JSON.stringify(l));S.s(pKey(),l.reduce(function(a2,r){return a2+r[1]},0))}
function aKey(){return "g.agua."+today()}

function renderProt(){
 var meta=metaProt(),v=Number(S.g(pKey())||0),pct=Math.min(1,v/meta),C=2*Math.PI*34;
 var r=document.getElementById("dRing");
 if(r)r.innerHTML='<svg width="84" height="84"><circle cx="42" cy="42" r="34" stroke="var(--card2)" stroke-width="8" fill="none"/>'
  +'<circle cx="42" cy="42" r="34" stroke="var(--acc)" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+(C*(1-pct))+'"/></svg>'
  +'<i><b>'+v+'</b><span>de '+meta+' g</span></i>';
 if(r)r.setAttribute("role","button");
 try{
  var ae=document.getElementById("edadNota"), tx=avisoEdad();
  if(ae){ae.textContent=tx;ae.hidden=!tx}
 }catch(e){}
 var sub=document.getElementById("tSub");
 if(sub&&curTab==="comida")sub.textContent=meta+" g de proteína al día";
 pintaTarjetas();
}
function pintaComido(){
 var box=document.getElementById("comidoBox");if(!box)return;
 var l=comLog(),h="",i;
 if(!l.length){box.innerHTML='<p class="nada" style="margin:2px">Todav\u00eda no has sumado nada hoy.</p>';return}
 for(i=0;i<l.length;i++){
  var d2=new Date(l[i][2]||Date.now());
  h+='<div class="cmrow"><b>'+l[i][0]+'</b><span>'+l[i][1]+' g</span>'
   +'<em>'+("0"+d2.getHours()).slice(-2)+":"+("0"+d2.getMinutes()).slice(-2)+'</em>'
   +'<button type="button" data-quita="'+i+'" aria-label="Quitar">&#10005;</button></div>';
 }
 box.innerHTML=h;
}
/* ---- corregir un dia pasado ----
   El calendario solo llevaba al grafico de sueno, asi que de un dia viejo se
   podia arreglar el sueno y nada mas: el agua y la comida quedaban como
   hubieran quedado. La regla de esta app es que todo lo que se puede anotar
   se tiene que poder cambiar y borrar, y eso vale para cualquier dia, no
   solo para hoy. */
var DIA_K=null;
function diaNom(k){
 var p=String(k).split("-"), d=new Date(+p[0],(+p[1])-1,+p[2]);
 return DIAC[d.getDay()]+" "+d.getDate()+" "+MESC[d.getMonth()];
}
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
function renderAgua(){
 var n=Number(S.g(aKey())||0),h="",i;
 for(i=1;i<=8;i++)h+='<button type="button" class="'+(i<=n?"on":"")+'" data-v="'+i+'" aria-label="Vaso '+i+'"></button>';
 var c=document.getElementById("vasos");if(c)c.innerHTML=h;
 var t=document.getElementById("aTxt");if(t)t.textContent=n+" de 8";
}
function pintaTarjetas(){
 var car=document.getElementById("fcar");if(!car)return;
 var h="",hoy=Number(S.g(pKey())||0);
 FOOD[DIETA].forEach(function(f,i){
  h+='<article class="fc"><svg viewBox="0 0 120 120">'+(ILUS[f[0]]||"")+'</svg>'
   +'<div class="nm"><b>'+f[1]+'</b><span>'+f[2]+' g</span></div>'
   +'<p>'+f[3]+'</p><cite>'+f[4]+'</cite>'
   +'<button type="button" class="add" data-add="'+i+'">Sumar '+f[2]+' g</button></article>';
 });
 /* Al final, para lo que comiste y no esta en la lista. Dos campos y listo:
    si anotar cuesta, la gente deja de anotar y el registro miente. */
 h+='<article class="fc otro"><svg viewBox="0 0 120 120">'
  +'<circle cx="60" cy="60" r="38" fill="none" stroke="var(--acc)" stroke-width="4" stroke-dasharray="7 9" stroke-linecap="round" opacity=".7"/>'
  +'<path d="M60 42v36M42 60h36" stroke="var(--acc)" stroke-width="6" stroke-linecap="round"/></svg>'
  +'<div class="nm"><b>Otro alimento</b></div>'
  +'<p>Lo que comiste y no sale aqu&iacute;. Escr&iacute;belo y s&uacute;malo.</p>'
  +'<div class="otroIn"><input id="otroNm" type="text" maxlength="28" placeholder="Qu&eacute; comiste">'
  +'<input id="otroG" type="number" inputmode="numeric" min="1" max="200" placeholder="g"></div>'
  +'<p class="oerr" id="otroErr"></p>'
  +'<button type="button" class="add" data-otro="1">Sumar</button></article>';
 car.innerHTML=h;
}
/* El numero sube contando y el anillo lo sigue, en vez de saltar de golpe.
   Celebra el gesto de anotar, nunca la cifra. */
function animaProt(desde,hasta){
 var b=document.querySelector("#dRing i b");
 var cir=document.querySelector("#dRing svg circle:last-of-type");
 if(!b)return;
 var meta=metaProt(), C=2*Math.PI*34, t0=0, dur=520;
 b.classList.remove("sube"); void b.offsetWidth; b.classList.add("sube");
 function paso(t){
  if(!t0)t0=t;
  var k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3), v=desde+(hasta-desde)*e;
  b.textContent=Math.round(v);
  if(cir)cir.setAttribute("stroke-dashoffset", C*(1-Math.min(1,v/meta)));
  if(k<1)requestAnimationFrame(paso); else b.textContent=hasta;
 }
 requestAnimationFrame(paso);
}
/* Premio al LLEGAR a la proteina del dia, que es un piso: celebra haber
   comido suficiente, no haber comido poco. Esa direccion importa. Felicitar
   por quedarse bajo un numero es de lo que la evidencia advierte en apps de
   comida; empujar a cubrir lo que el musculo necesita es lo contrario. */
function premioProt(antes,ahora){
 var mp=metaProt();
 if(antes<mp&&ahora>=mp){
  setTimeout(function(){
   celebra("\u00a1Cubriste tu prote\u00edna!",mp+" g hoy. Eso es lo que repara el m\u00fasculo.","\ud83d\udcaa");
  },760);
 }
}
(function(){
 /* el anillo abre la lista, y desde ahí se saca lo que agregaste por error */
 var ring=document.getElementById("dRing"),sh=document.getElementById("shComido");
 if(ring&&sh){
  ring.addEventListener("click",function(){pintaComido();sh.classList.add("on")});
  document.getElementById("comidoX").addEventListener("click",function(){sh.classList.remove("on")});
  sh.addEventListener("click",function(e){
   if(e.target===sh){sh.classList.remove("on");return}
   var q=e.target.closest("button[data-quita]");if(!q)return;
   var l=comLog();l.splice(Number(q.dataset.quita),1);comGuarda(l);
   pintaComido();renderProt();
  });
 }
 /* deja apretado un día del gráfico de sueño para corregirlo */
 var gs=document.getElementById("grafSue");
 if(gs){
  var tmr=0;
  gs.addEventListener("pointerdown",function(e){
   var b=e.target.closest("[data-dia]");if(!b)return;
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
 var nt2=document.getElementById("sueNota");
 if(nt2)nt2.addEventListener("click",function(e){
  if(e.target&&e.target.id==="sueHoy"){sueDia=null;pintaSueno()}
 });
 var car=document.getElementById("fcar");
 if(car)car.addEventListener("click",function(e){
  var b=e.target.closest("button[data-add]");if(!b)return;
  var f=FOOD[DIETA][Number(b.dataset.add)];
  var antes=Number(S.g(pKey())||0);
  var l=comLog();l.push([f[1],f[2],Date.now()]);comGuarda(l);
  b.classList.add("hecho");b.textContent="Sumado";
  var ahora=Number(S.g(pKey())||0);
  animaProt(antes,ahora); premioProt(antes,ahora);
  try{navigator.vibrate&&navigator.vibrate(12)}catch(e2){}
  setTimeout(function(){renderProt()},900);
 });
 var carO=document.getElementById("fcar");
 if(carO)carO.addEventListener("click",function(e){
  var b=e.target.closest("button[data-otro]");if(!b)return;
  var nm=document.getElementById("otroNm"), gr=document.getElementById("otroG"),
      er=document.getElementById("otroErr");
  var t=((nm&&nm.value)||"").trim(), g=Math.round(Number((gr&&gr.value)||0));
  if(!t){if(er)er.textContent="Escribe qu\u00e9 comiste.";if(nm)nm.focus();return}
  if(!(g>=1&&g<=200)){if(er)er.textContent="Cu\u00e1ntos gramos de prote\u00edna, de 1 a 200.";if(gr)gr.focus();return}
  if(er)er.textContent="";
  var antes=Number(S.g(pKey())||0);
  var l=comLog();l.push([t,g,Date.now()]);comGuarda(l);
  b.classList.add("hecho");b.textContent="Sumado";
  var ahora2=Number(S.g(pKey())||0);
  animaProt(antes,ahora2); premioProt(antes,ahora2);
  try{navigator.vibrate&&navigator.vibrate(12)}catch(e2){}
  setTimeout(function(){renderProt()},900);
 });
 var v=document.getElementById("vasos");
 if(v)v.addEventListener("click",function(e){
  var b=e.target.closest("button[data-v]");if(!b)return;
  var k=Number(b.dataset.v),cur=Number(S.g(aKey())||0),nv=(k<=cur?k-1:k);
  S.s(aKey(),nv);renderAgua();
  if(nv===8&&cur<8)celebra("\u00a18 vasos!","Dos litros. El cuerpo te lo agradece","&#128167;");
 });
 var c0=document.getElementById("protCero");
 if(c0)c0.addEventListener("click",function(){S.s(lKey(),"[]");S.s(pKey(),0);S.s(aKey(),0);renderProt();renderAgua()});
 var sd=document.getElementById("segDieta");
 if(sd)sd.addEventListener("click",function(e){
  var b=e.target.closest("button[data-d]");if(!b)return;
  DIETA=b.dataset.d;LSset("g.dieta",DIETA);
  var bs=this.querySelectorAll("button"),i;
  for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i]===b?"true":"false");
  pintaTarjetas();pintaComidas();
 });
 var bs=sd?sd.querySelectorAll("button"):[],i;
 for(i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].dataset.d===DIETA?"true":"false");
})();

/* ---------- guias por objetivo y por persona ---------- */
var GUIAS=[
 ["masa","Subir masa","Comer un poco m&aacute;s de lo que gastas, sin pasarte.",[
   "<b>1,6 a 2,2 g</b> de prote&iacute;na por kilo al d&iacute;a. En tu caso ya lo calcula la app arriba.",
   "<b>300 a 500 calor&iacute;as</b> por sobre tu gasto. M&aacute;s que eso es grasa, no m&uacute;sculo.",
   "Reparte la prote&iacute;na en <b>3 o 4 comidas</b>, no toda junta en la noche.",
   "Pesas <b>3 o 4 veces por semana</b>. Sin eso el extra se va a grasa."],
  "Morton 2018 (Br J Sports Med) · ISSN position stand"],
 ["peso","Bajar grasa","Comer menos sin perder el músculo que te costó.",[
   "<b>Sube</b> la prote&iacute;na, no la bajes: es lo que protege el m&uacute;sculo mientras adelgazas.",
   "<b>300 a 500 calor&iacute;as</b> por debajo de tu gasto. M&aacute;s r&aacute;pido no es mejor.",
   "Entre <b>0,5% y 1%</b> de tu peso por semana. Con 75 kg son 400 a 750 g.",
   "Sigue levantando pesas. Solo cardio te hace bajar tambi&eacute;n de m&uacute;sculo."],
  "Helms 2014 (Int J Sport Nutr Exerc Metab)"],
 ["cardio","Días de cardio largo","El carbohidrato es el combustible de una sesión larga.",[
   "<b>El d&iacute;a antes</b>: arroz, fideos, papas o pan en cada comida.",
   "<b>3 horas antes</b>, una comida con carbohidrato y poca grasa.",
   "<b>Durante</b>: agua. Si hace calor y sudas mucho, agua con algo de sal.",
   "<b>Dentro de 1 a 2 horas</b> de terminar: prote&iacute;na m&aacute;s carbohidrato."],
  "UEFA Expert Group Statement 2021 (Br J Sports Med)"],
 ["minerales","Hierro y calcio","Dos minerales que se quedan cortos con facilidad.",[
   "La prote&iacute;na por kilo es <b>la misma para todos</b>. No menos.",
   "<b>Hierro</b>: lentejas, carne o esp&iacute;naca siempre con tomate o lim&oacute;n al lado.",
   "<b>Calcio y vitamina D</b> todos los d&iacute;as, para el hueso.",
   "Comer <b>suficiente</b>. Entrenar comiendo de menos frena el avance y, si tienes ciclo menstrual, lo altera o lo corta."],
  "Mountjoy 2023 (Br J Sports Med), consenso REDs"],
 ["ninos","Crecer sano","Comida de verdad, a su hora, sin dietas.",[
   "<b>Sin dietas</b> ni contar calor&iacute;as. Comida de verdad en horarios fijos.",
   "Algo de prote&iacute;na en <b>cada comida</b>: huevo, leche, legumbres, carne.",
   "<b>Calcio todos los d&iacute;as</b>: est&aacute;n construyendo el hueso de toda su vida.",
   "<b>Sin suplementos</b>, salvo que lo indique el pediatra. Tampoco creatina."],
  "Consulta siempre al pediatra antes de cambiar su alimentaci&oacute;n"]
];
var GSEL=LSget("g.guia")||"masa";
function pintaGuia(){
 var ch=document.getElementById("gchips"),bx=document.getElementById("guiaBox");
 if(!ch||!bx)return;
 var h="";
 GUIAS.forEach(function(g){h+='<button type="button" data-g="'+g[0]+'" aria-pressed="'+(g[0]===GSEL)+'">'+g[1]+'</button>'});
 ch.innerHTML=h;
 var g=GUIAS.filter(function(x){return x[0]===GSEL})[0]||GUIAS[0];
 /* Cada punto ya venia con su parte en negrita: esa es la cara del cuadro,
    y el resto es lo que se abre al tocar. No hay texto nuevo que mantener. */
 var li="";
 g[3].forEach(function(t,i){
  /* la cara del cuadro es la negrita, este donde este dentro del punto;
     adentro va el punto completo, con su negrita en su lugar */
  var m=t.match(/<b>([\s\S]*?)<\/b>/);
  var cara=m?m[1]:t.replace(/<[^>]+>/g,"").split(/[.:]/)[0];
  var resto=t;
  li+='<button type="button" class="gpt" data-p="'+i+'" aria-expanded="false">'
     +'<b>'+cara+'</b><span>'+resto+'</span></button>';
 });
 bx.innerHTML='<h4>'+g[1]+'</h4><p class="pq">'+g[2]
  +' <em>Toca cada punto para verlo completo.</em></p>'
  +'<div class="gpts">'+li+'</div><cite>'+g[4]+'</cite>';
}
(function(){
 var ch=document.getElementById("gchips");
 if(ch)ch.addEventListener("click",function(e){
  var b=e.target.closest("button[data-g]");if(!b)return;
  GSEL=b.dataset.g;LSset("g.guia",GSEL);pintaGuia();
 });
 /* uno abierto a la vez: si no, vuelve a ser el muro de texto */
 var bx=document.getElementById("guiaBox");
 if(bx)bx.addEventListener("click",function(e){
  var b=e.target.closest(".gpt");if(!b)return;
  var abierto=b.getAttribute("aria-expanded")==="true";
  bx.querySelectorAll(".gpt").forEach(function(o){o.setAttribute("aria-expanded","false")});
  b.setAttribute("aria-expanded",abierto?"false":"true");
 });
})();

/* ---------- lo que comes hoy ---------- */
var MEALS={
 normal:{
  lun:["Pollo a la plancha + arroz + ensalada","Tortilla de 3 huevos + pan + palta"],
  mar:["Carne molida + pur&eacute; + zanahoria","At&uacute;n + ensalada + pan"],
  mie:["Lentejas con arroz + un huevo duro","El pollo que sobr&oacute; + ensalada"],
  jue:["At&uacute;n + fideos + ensalada","Yogur grande + avena + pl&aacute;tano"],
  vie:["Pollo al horno + papas + br&oacute;coli","Huevos revueltos + queso + tomate"],
  sab:["Bistec + arroz + porotos verdes","Porotos con riendas, porci&oacute;n chica"],
  dom:["Cazuela, comi&eacute;ndote toda la carne","Carne molida + verduras salteadas"]},
 vegano:{
  lun:["Garbanzos con arroz + ensalada","Tofu salteado + pan + palta"],
  mar:["Lentejas + arroz + zanahoria","Hummus + pan pita + tomate"],
  mie:["Porotos con quinoa + ensalada","Tofu revuelto + palta"],
  jue:["Quinoa + verduras salteadas + nueces","Avena con leche vegetal + pl&aacute;tano"],
  vie:["Curry de garbanzos + arroz","Pan con hummus y tomate"],
  sab:["Porotos negros + arroz + palta","Tofu a la plancha + ensalada"],
  dom:["Charquic&aacute;n de verduras + legumbres","Lentejas que sobraron + pan"]}};
function pintaComidas(){
 var mk=["dom","lun","mar","mie","jue","vie","sab"][new Date().getDay()];
 var m=MEALS[DIETA][mk],bat=(DIETA==="vegano"?"prote&iacute;na de arveja":"1 scoop");
 var box=document.getElementById("mealBox");if(!box)return;
 box.innerHTML='<div class="hh">Lo que comes hoy</div><div class="dl">'
  +'<div class="d"><b>1</b><span>Desayuno: '+(DIETA==="vegano"?"avena + "+bat+" + pl&aacute;tano":"3 huevos + 2 panes + 1 scoop en leche")+'</span><i>'+(DIETA==="vegano"?"33":"51")+' g</i></div>'
  +'<div class="d"><b>2</b><span>Almuerzo: '+m[0]+'</span><i>'+(DIETA==="vegano"?"20":"35")+' g</i></div>'
  +'<div class="d"><b>3</b><span>Media tarde: '+(DIETA==="vegano"?"pu&ntilde;ado de nueces + fruta":"yogur + man&iacute;, o una fruta")+'</span><i>'+(DIETA==="vegano"?"8":"15")+' g</i></div>'
  +'<div class="d"><b>4</b><span>Despu&eacute;s de entrenar: '+bat+' en agua</span><i>25 g</i></div>'
  +'<div class="d"><b>5</b><span>Cena: '+m[1]+'</span><i>'+(DIETA==="vegano"?"18":"25")+' g</i></div></div>';
}
renderProt();renderAgua();pintaGuia();pintaComidas();

/* ---------- progreso: frases, sueño, peso, semanas, récords ---------- */
var FRASES=[
 ["Lo que se interpone en el camino se convierte en el camino.","Marco Aurelio · Meditaciones"],
 ["No nos atrevemos porque sea difícil; es difícil porque no nos atrevemos.","Séneca · Cartas a Lucilio"],
 ["No puedes aprender lo que crees que ya sabes.","Epicteto · Discursos"],
 ["Entre el estímulo y la respuesta hay un espacio: ahí está tu libertad.","Viktor Frankl · El hombre en busca de sentido"],
 ["No te elevas al nivel de tus metas; caes al de tus sistemas.","James Clear · Hábitos atómicos"],
 ["Quien tiene un porqué soporta casi cualquier cómo.","Nietzsche · Crepúsculo de los ídolos"],
 ["El dolor es inevitable. El sufrimiento es opcional.","Murakami · De qué hablo cuando hablo de correr"],
 ["Somos lo que hacemos repetidamente.","Will Durant · La historia de la filosofía"],
 ["Primero hacemos los hábitos; después los hábitos nos hacen.","John Dryden"],
 ["Un viaje de mil millas empieza con un solo paso.","Lao Tsé · Tao Te Ching"],
 ["El que mueve montañas empieza apartando piedras pequeñas.","Confucio"],
 ["Nadie se baña dos veces en el mismo río.","Heráclito"],
 ["Lo que no se mide, no se mejora.","Peter Drucker"],
 ["Nunca es demasiado tarde para ser quien podrías haber sido.","George Eliot"],
 ["Lo esencial es invisible a los ojos.","Saint-Exupéry · El principito"],
 ["Caer siete veces, levantarse ocho.","Proverbio japonés"],
 ["El cuerpo logra lo que la mente cree.","Napoleon Hill · Piense y hágase rico"],
 ["La disciplina pesa gramos; el arrepentimiento pesa toneladas.","Jim Rohn"],
 ["Empiezo a contar cuando empieza a doler.","Muhammad Ali"],
 ["El éxito es la suma de pequeños esfuerzos repetidos cada día.","Robert Collier"],
 ["Haz hoy lo que otros no quieren y vivirás como otros no pueden.","Jerry Rice"],
 ["Si quieres llegar lejos, ve acompañado.","Proverbio africano"],
 ["Vivir es lo más raro del mundo; casi todos solo existen.","Oscar Wilde"],
 ["La suerte favorece a la mente preparada.","Louis Pasteur"],
 ["La mente lo es todo: en lo que piensas, te conviertes.","Atribuido a Buda"],
 ["Conócete a ti mismo.","Inscripción del templo de Delfos"],
 ["El que tiene paciencia obtiene lo que desea.","Benjamin Franklin"],
 ["Nuestra mayor gloria no es no caer, sino levantarnos siempre.","Confucio · Analectas"]
];
(function(){
 var box=document.getElementById("fraseBox");if(!box)return;
 /* una distinta cada día; el que quiera más, la toca */
 var d=new Date(),dia=Math.floor((d-new Date(d.getFullYear(),0,0))/86400000);
 var n=(dia*7)%FRASES.length;
 function pinta(){box.innerHTML='<q>'+FRASES[n][0]+'</q><cite>'+FRASES[n][1]+'</cite>'}
 function otra(k){n=(n+k+FRASES.length)%FRASES.length;pinta()}
 var x0=0,dx=0,arr=false;
 box.addEventListener("touchstart",function(e){x0=e.touches[0].clientX;dx=0;arr=true},{passive:true});
 box.addEventListener("touchmove",function(e){if(arr)dx=e.touches[0].clientX-x0},{passive:true});
 box.addEventListener("touchend",function(){if(arr&&Math.abs(dx)>40)otra(dx<0?1:-1);arr=false});
 box.addEventListener("click",function(){otra(1)});
 pinta();
})();

/* --- sueño --- */
function sueKey(d){return "g.sue."+(d||today())}
var sueDia=null;   /* si está puesto, los botones editan ese día y no hoy */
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
  var v=Number(S.g(sueKey(dkey(d)))||0);
  if(v){tot+=v;cn++}
  gh+='<div class="b'+(dkey(d)===sueDia?" edit":"")+'" data-dia="'+dkey(d)+'">'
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
  try{renderProt();window.pintaDatos&&window.pintaDatos()}catch(e){}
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
  for(j=0;j<7;j++){var d=new Date(ini);d.setDate(d.getDate()+j);if(set[dkey(d)])c++}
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
try{var sv=LSget("g.style");if(sv)STYLE=((sv==="maniqui"||sv==="anat")?"atleta":sv);applyStyle()}catch(e){}
function redraw(){vB.draw()}
styleRow(document.getElementById("stB"),redraw);
renderChips();renderSess();renderProt();calcPlates();showMus("hombro");setEx(EX[0]);
document.getElementById("tSub").textContent=subHoy();
var RM=false;try{RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
if(RM){playing=false;playB.innerHTML="&#9654;";frame(1)}
/* El movimiento se veia duro por tres cosas a la vez: iba a 29 cuadros por
   segundo, cada repeticion duraba 1,7 segundos y la curva de velocidad era
   cuadratica, que frena y acelera de golpe en el medio. Ahora va a unos 45
   cuadros, la repeticion dura 2,2 segundos -mas cerca de una repeticion de
   verdad- y la curva es de seno, que entra y sale suave. Asi la articulacion
   se alcanza a ver doblarse en vez de pasar de una punta a la otra. */
var DUR=2200,HOLD=520,CYC=2*(DUR+HOLD),last=0;
(function loop(){
 requestAnimationFrame(loop);
 if(!playing||cur.hold||curTab!=="mover")return;
 var nw=Date.now();if(nw-last<22)return;last=nw;
 var ms=nw%CYC,t;
 if(ms<HOLD)t=0;else if(ms<HOLD+DUR)t=(ms-HOLD)/DUR;else if(ms<2*HOLD+DUR)t=1;else t=1-(ms-2*HOLD-DUR)/DUR;
 frame(0.5-0.5*Math.cos(Math.PI*t));
})();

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
