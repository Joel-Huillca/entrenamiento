/* El tema: los colores de la app y el fondo animado de cada uno.
   Solo pinta. No sabe de la escena 3D ni de pantallas: quien necesite
   repintar algo al cambiar de tema se apunta con alCambiarTema().
   Los nombres de las variables tienen que coincidir con css/tokens.css. */
import { LSget } from '../nucleo/almacen.js';

export var THEMES={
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
  line:"rgba(70,110,140,.17)",txt:"#1B2A36",mut:"#5F7585",acc:"#2F7CA6",acc2:"#5FA3C6",onacc:"#FFFFFF",
  ok:"#3C8F6B",bad:"#C2654A",glass:"rgba(255,255,255,.72)",onglass:"#1B2A36"}],
 /* Rosa: de princesa, no de aviso. Nacar en los fondos, un lila apenas
    insinuado en los bordes y un rosa fuerte solo donde hay que tocar. El
    acento no se aclaro a proposito: sobre blanco mantiene el contraste que
    pide la norma y el rosa palido lo perderia. */
 rosa:["Rosa",{bg:"#FCF4F8",bg2:"#FFFFFF",card:"#FFFFFF",card2:"#FAECF3",line:"#F0DCE8",
  txt:"#3B2533",mut:"#8D6A7B",acc:"#C2497A",acc2:"#E89CC0",onacc:"#FFFFFF",ok:"#4F9E6E",bad:"#C4604A",
  glass:"rgba(255,255,255,.76)",onglass:"#3B2533"}]};
/* Las variables que un tema puede pintar. Tiene que coincidir con lo que
   declara css/tokens.css: si se agrega una alla, se agrega aqui. */
export var THVARS=["bg","bg2","card","card2","line","txt","mut","acc","acc2","ok","bad","glass","onglass","onacc"];
export var THID=(function(){try{return LSget("g.theme")||"dia"}catch(e){return "dia"}})();
var heroCSS=null;
/* Las pruebas lo llaman desde el navegador, donde no pueden importar. */
window.applyTheme=applyTheme;
/* El emoji de la racha. Vive aqui y no en cada pantalla para que el dia que
   otro tema quiera el suyo se cambie en un solo sitio. En Rosa es un
   destello en vez de una llama: el tema entero es de nacar y brillos, y una
   llama naranja ahi dentro se ve prestada de otro sitio. */
export function iconoRacha(encendida){
 var rosa=false;
 try{rosa=document.documentElement.classList.contains("rosa")}catch(e){}
 if(encendida)return rosa?"\u2728":"\ud83d\udd25";
 return rosa?"\ud83c\udf3a":"\u2744\ufe0f";
}

export function applyTheme(id){
 var t=THEMES[id]||THEMES.noche; THID=id;
 var r=document.documentElement.style, v=t[1], i, k;
 /* Se recorre la lista completa, no solo lo que trae el tema: lo que este
    tema no define se borra del estilo en linea para que vuelva al valor por
    defecto de tokens.css. Antes solo se escribia, nunca se borraba, asi que
    un color del tema anterior se quedaba pegado (Hierba -> Noche dejaba el
    verde palido de Hierba en las marcas de hecho). */
 for(i=0;i<THVARS.length;i++){
  k=THVARS[i];
  if(v[k]!=null)r.setProperty("--"+k,v[k]); else r.removeProperty("--"+k);
 }
 document.body.style.backgroundImage=t[2];
 if(!heroCSS){heroCSS=document.createElement("style");document.head.appendChild(heroCSS)}
 heroCSS.textContent=".hero{background:"+t[3]+"}";
 /* El 3D no se toca desde aqui. Quien tenga escenas que repintar se apunta
    con alCambiarTema() y se entera. Asi este archivo no depende de three.js
    y se puede probar, o reusar, sin nada de 3D cargado. */
 for(var j=0;j<oyentes.length;j++){try{oyentes[j](id,t)}catch(e){}}
}
/* Avisa cada vez que cambia el tema. Devuelve como desapuntarse. */
var oyentes=[];
export function alCambiarTema(fn){
 if(typeof fn==="function")oyentes.push(fn);
 return function(){var i=oyentes.indexOf(fn);if(i>=0)oyentes.splice(i,1)};
}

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
 if(id==="rosa"){
  /* Rosa: luz de nacar que respira, con destellos chicos que suben. Las
     luces se pintan encima y no se suman, porque sumar sobre un fondo claro
     lo lava hasta dejarlo blanco. Los destellos si se suman: son diminutos
     y asi brillan de verdad en vez de ensuciar. */
  var P=.0000019;
  return {base:"#FBEFF5",respira:true,mezcla:"source-over",
   luces:[
    {x:.22,y:.22,r:1.00,c:"252,222,236",a:.60,sx: P,     sy: P*.5},
    {x:.82,y:.30,r:.82,c:"236,222,248",a:.46,sx:-P*1.3,  sy: P*.4},
    {x:.50,y:.84,r:1.15,c:"255,240,230",a:.52,sx: P*1.8, sy:-P*.6}],
   motas:{tipo:"brillo",n:14,c:"255,208,232"}};
 }
 return null;
}
var _fonRaf=0,_fonLimpia=null;
function fondoCheck(){
 var cfg=fondoDe(THID), raiz=document.documentElement;
 raiz.classList.toggle("fondo",!!cfg);
 raiz.classList.toggle("hierba",THID==="lino");
 raiz.classList.toggle("cielo",THID==="cielo");
 raiz.classList.toggle("rosa",THID==="rosa");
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
 /* un destello: un nucleo chico con dos rayos cruzados, como el brillo de
    una joya. Dos ovalos finos bastan; mas detalle no se ve a este tamano. */
 function brillo(c,x,y,r,col,a){
  c.save();c.translate(x,y);
  for(var i=0;i<2;i++){
   c.save();c.rotate(i?1.5708:0);c.scale(1,.13);
   var g=c.createRadialGradient(0,0,0,0,0,r);
   g.addColorStop(0,"rgba("+col+","+a.toFixed(3)+")");
   g.addColorStop(1,"rgba("+col+",0)");
   c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,6.2832);c.fill();c.restore();
  }
  var n=c.createRadialGradient(0,0,0,0,0,r*.3);
  n.addColorStop(0,"rgba("+col+","+Math.min(1,a*1.6).toFixed(3)+")");
  n.addColorStop(1,"rgba("+col+",0)");
  c.fillStyle=n;c.beginPath();c.arc(0,0,r*.3,0,6.2832);c.fill();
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
    }else if(mm.tipo==="brillo"){
     /* suben despacio y titilan cada uno a su ritmo: si parpadearan todos
        juntos se veria como una falla y no como brillo */
     var bx=(((f*1.07+Math.sin(t*0.000017+ph)*0.05)%1.1)-0.05)*w;
     var by=((1.08-((f+t*0.0000029*(1+(k%4)*0.35))%1.16))-0.04)*h;
     var tt=0.5+0.5*Math.sin(t*0.00052+ph*2.3);
     brillo(cx,bx,by,(0.012+((k*0.27)%1)*0.012)*R,mm.c,0.05+tt*0.16);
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
export function auroCheck(){return fondoCheck()}
