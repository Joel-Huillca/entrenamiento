/* nucleo/almacen.js
   La capa de datos locales. Es lo mas usado de toda la app, asi que es lo
   primero que sale a su propio archivo.

   Dos cosas que conviene saber antes de tocar esto:

   1. Cada cuenta de este telefono tiene su propio cajon. Las claves van con
      prefijo "p.<perfil>.", salvo las de GLOBALES, que son del aparato y no
      de la cuenta (el tema no tiene por que cambiar porque entre otra
      persona).

   2. Este modulo NO conoce la nube. Antes LSset llamaba directo a ESPEJO con
      un typeof para que no reventara; eso ataba la capa de abajo a la de
      arriba, que es justo la regla que ARQUITECTURA.md dice no romper. Ahora
      quien sincroniza se anota con alGuardar() y este archivo solo avisa. */

/* ---------- perfiles: cada uno guarda sus propios datos ---------- */
var PERFILES=(function(){try{return JSON.parse(localStorage.getItem("gp.lista")||"null")||["Joel"]}catch(e){return ["Joel"]}})();
var PERFIL=(function(){try{return localStorage.getItem("gp.actual")||PERFILES[0]}catch(e){return PERFILES[0]}})();
if(PERFILES.indexOf(PERFIL)<0)PERFIL=PERFILES[0];
/* El tema, el nombre de la app y la burbuja son de ESTE telefono, no de la
   cuenta: si entras con otro correo no tiene sentido que la pantalla cambie
   de color sola. Antes vivian dentro del cajon de cada cuenta y por eso al
   cerrar y abrir sesion todo volvia al tema de fabrica. */
var GLOBALES={"g.theme":1,"g.name":1,"g.burbuja":1};
function pkey(k){return GLOBALES[k]?("gp."+k):("p."+PERFIL+"."+k)}
(function(){                      /* lo ya guardado adentro se sube una vez */
 try{
  for(var k in GLOBALES){
   if(localStorage.getItem("gp."+k)!==null)continue;
   var i,n=localStorage.length,hall=null;
   for(i=0;i<n;i++){
    var kk=localStorage.key(i);
    if(kk&&kk.indexOf("p.")===0&&kk.slice(-(k.length+1))==="."+k){hall=localStorage.getItem(kk);break}
   }
   if(hall===null)hall=localStorage.getItem(k);
   if(hall!==null)localStorage.setItem("gp."+k,hall);
  }
 }catch(e){}
})();
function LSget(k){try{var v=localStorage.getItem(pkey(k)); if(v===null&&PERFIL===PERFILES[0])v=localStorage.getItem(k); return v}catch(e){return null}}
var oyentes=[];
/* quien quiera enterarse de cada cambio se anota aqui (lo usa ESPEJO) */
export function alGuardar(fn){if(typeof fn==="function")oyentes.push(fn)}
function LSset(k,v){
 try{localStorage.setItem(pkey(k),v)}catch(e){}
 for(var i=0;i<oyentes.length;i++){try{oyentes[i](k)}catch(e){}}
}
function guardaPerfiles(){try{localStorage.setItem("gp.lista",JSON.stringify(PERFILES));localStorage.setItem("gp.actual",PERFIL)}catch(e){}}

/* PERFIL es una variable interna: fuera se lee con estas funciones, para que
   nadie la cambie por su cuenta y deje el cajon y el disco en desacuerdo. */
export function perfilActual(){return PERFIL}
export function listaPerfiles(){return PERFILES}
export function hayVariosPerfiles(){return PERFILES.length>1}

/* Cambiar de perfil obliga a recargar: media app ya leyo datos del anterior,
   y repintar todo a mano seria pedir que alguien se acuerde de cada sitio. */
export function cambiaPerfil(n){
 if(!n||n===PERFIL)return false;
 if(PERFILES.indexOf(n)<0)PERFILES.push(n);
 PERFIL=n; guardaPerfiles();
 try{location.reload()}catch(e){}
 return true;
}

/* ---------- cerrar sesion de verdad ----------
   Al salir, lo de esa cuenta se va de ESTE telefono. No se pierde: esta en la
   nube y vuelve solo al volver a entrar. Lo que no puede pasar es que el
   siguiente que agarre el telefono vea la foto, la edad o la racha del
   anterior, que es justo lo que pasaba: salir solo borraba cuatro claves y
   dejaba el cajon de esa cuenta puesto. */

/* El cajon del invitado. Mientras ninguna cuenta haya reclamado el de siempre
   es ese mismo; en cuanto una se lo quedo (gp.duenio, lo pone ataCuenta), el
   invitado tiene el suyo aparte y vacio. */
export function cajonInvitado(){
 try{ return localStorage.getItem("gp.duenio") ? "_invitado" : PERFILES[0] }
 catch(e){ return PERFILES[0] }
}

/* Borra de este telefono todas las claves de un cajon. Devuelve cuantas.
   Tambien borra las sueltas (sin prefijo, de la version vieja) cuando el
   cajon es el primero: LSget cae en ellas si no encuentra la del cajon, asi
   que dejarlas seria dejar los datos puestos igual.
   Las gp.* no se tocan nunca: el tema, el nombre de la app y la burbuja son
   del aparato, no de la persona. */
export function borraCajon(nombre){
 if(!nombre)return 0;
 var pre="p."+nombre+".", fuera=[], i, k;
 try{
  for(i=0;i<localStorage.length;i++){
   k=localStorage.key(i); if(!k)continue;
   if(k.indexOf(pre)===0){fuera.push(k);continue}
   if(nombre===PERFILES[0]&&k.indexOf("g.")===0&&!GLOBALES[k])fuera.push(k);
  }
  for(i=0;i<fuera.length;i++)localStorage.removeItem(fuera[i]);
 }catch(e){}
 return fuera.length;
}

/* Deja el telefono en modo invitado. Con borrar=true se lleva por delante el
   cajon de la cuenta que sale; con false lo deja quieto, que es lo que hay
   que hacer cuando no se pudo subir a la nube: ahi borrar seria perder.
   En los dos casos el cajon activo pasa a ser el del invitado, que es lo que
   tapa la fuga. */
export function salDeLaCuenta(borrar){
 var inv=cajonInvitado(), mio=PERFIL;
 if(borrar)borraCajon(mio);
 if(inv!==mio){
  if(PERFILES.indexOf(inv)<0)PERFILES.push(inv);
  PERFIL=inv;
 }
 guardaPerfiles();
 return PERFIL;
}

/* S es el atajo de toda la vida: S.g("clave") y S.s("clave", valor) */
export var S={g:function(k){return LSget(k)},s:function(k,v){LSset(k,v)}};

export { PERFILES, GLOBALES, pkey, LSget, LSset, guardaPerfiles };
