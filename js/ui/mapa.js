/* mapa.js - el cuerpo dibujado a mano, en SVG.

   Un cuerpo visto de frente y de espalda, musculo por musculo, con sus fibras.
   Cada musculo es un trazo cerrado con su clave, asi que se puede encender el
   que toque sin tocar el resto del dibujo.

   Es la alternativa al 3D: pesa muy poco, se ve igual en cualquier telefono y
   no necesita three.js. Por eso la pantalla Cuerpo puede mostrarla mientras el
   modelo 3D todavia se baja, o si el telefono no da para 3D.

   No importa nada: son coordenadas y cuentas. Dibuja y nada mas, no sabe de
   pantallas ni de que ejercicio estas haciendo. */

export var AN=(function(){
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
/* Antes se llamaba g(), una sola letra en la raiz del modulo. Dos problemas:
   nadie entiende que hace al leerlo, y la revision de modulos la confundia con
   la bandera /g de cualquier expresion regular de otro archivo. */
function piezas(l){return l.map(one).join("")}

function half(b){
 var arm=b?B_ARM:F_ARM, th=b?B_THIGH:F_THIGH, sh=b?B_SHIN:F_SHIN, tr=b?B_TRUNK:F_TRUNK;
 return '<g class="jl">'+piezas(th)+'<g class="js">'+piezas(sh)+'</g></g>'
  +'<g class="jk">'+piezas(tr)+'</g>'
  +'<g class="ja">'+piezas(arm)+'<g class="jf">'+piezas(FORE)+'</g></g>';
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
  +'<g class="jb"><g class="jt">'+piezas(mid)
  +'<g class="side">'+half(b)+'</g>'
  +'<g class="side" transform="translate(240,0) scale(-1,1)">'+half(b)+'</g>'
  +piezas(top)+'</g></g></svg>'}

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

/* ---------- encender musculos sobre el dibujo ----------
   Estaban en app.js, pero son DOM puro y van con el SVG que pintan: poner la
   clase .on en los trazos que tocan y hacerlos latir dos segundos para que se
   vea CUAL tocaste. Sin esto, Mover y Cuerpo se llamaban en circulo.
   No saben de 3D a proposito: la carpeta ui/ no lo toca. */
export function anFill(){
 var d=document.createElement("div");d.innerHTML=AN.defs();
 document.body.insertBefore(d.firstChild,document.body.firstChild);
 document.getElementById("anF").innerHTML=AN.svg("f");
 document.getElementById("anB").innerHTML=AN.svg("b");
 document.getElementById("amF").innerHTML=AN.svg("f");
 document.getElementById("amB").innerHTML=AN.svg("b");
}
/* caja que ocupa un músculo dentro del dibujo, aunque esté espejado */
export function anBox(sv,els){
 var r=sv.getBoundingClientRect(); if(!r.width)return null;
 var c=(sv.getAttribute("viewBox")||"0 0 240 560").split(/[ ,]+/).map(Number);
 var sx=c[2]/r.width, sy=c[3]/r.height, x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,i,b;
 for(i=0;i<els.length;i++){b=els[i].getBoundingClientRect();
  if(!b.width&&!b.height)continue;
  x0=Math.min(x0,c[0]+(b.left-r.left)*sx); x1=Math.max(x1,c[0]+(b.right-r.left)*sx);
  y0=Math.min(y0,c[1]+(b.top-r.top)*sy);   y1=Math.max(y1,c[1]+(b.bottom-r.top)*sy)}
 return x1<x0?null:[x0,y0,x1,y1];
}
export function anView(sv,b){
 if(!b){sv.setAttribute("viewBox","0 0 240 560");return}
 var p=16,x=b[0]-p,y=b[1]-p,w=b[2]-b[0]+p*2,h=b[3]-b[1]+p*2,ar=240/560,n;
 if(w/h>ar){n=w/ar;y-=(n-h)/2;h=n}else{n=h*ar;x-=(n-w)/2;w=n}
 sv.setAttribute("viewBox",x.toFixed(1)+" "+y.toFixed(1)+" "+w.toFixed(1)+" "+h.toFixed(1));
}
export function anLight(box,keys,latir){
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
