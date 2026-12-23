/* ============================================================
   NUBE — cuentas de verdad y datos que te siguen de equipo en equipo.
   Hecho a mano con fetch: la app sigue siendo un solo archivo y
   funciona igual de bien sin internet. Si no hay sesión, nada de
   esto se usa y todo queda en el teléfono como siempre.
   ============================================================ */
window.NUBE=(function(){
 var URL="https://mnhygtipqbvkjzmgwksz.supabase.co";
 var KEY="sb_publishable_tr1cNGYupTwf2zfx1hLEWw_Pvff_47C";
 var SES="nube.sesion";
 var ses=null, refrescando=null;
 try{ses=JSON.parse(localStorage.getItem(SES)||"null")}catch(e){}

 function guarda(s){
  ses=s||null;
  try{ s?localStorage.setItem(SES,JSON.stringify(s)):localStorage.removeItem(SES) }catch(e){}
 }
 function recuerda(j){
  if(!j||!j.access_token)return null;
  guarda({access_token:j.access_token,refresh_token:j.refresh_token,
          expira:Date.now()+((j.expires_in||3600)*1000),
          user:j.user||(ses&&ses.user)||null});
  return ses;
 }

 /* los mensajes de Supabase vienen en inglés; aquí se dicen en cristiano */
 var DICE={
  "Invalid login credentials":"Correo o contraseña incorrectos.",
  "User already registered":"Ese correo ya tiene cuenta. Entra con tu contraseña.",
  "Email not confirmed":"Falta confirmar el correo. Revisa tu bandeja.",
  "Password should be at least 6 characters.":"La contraseña necesita al menos 6 caracteres.",
  "Unable to validate email address: invalid format":"Ese correo no se ve bien escrito.",
  "Signups not allowed for this instance":"Las cuentas nuevas están cerradas por ahora.",
  "For security purposes, you can only request this after 60 seconds.":"Espera un minuto antes de volver a intentarlo."
 };
 function traduce(j,r){
  var m=(j&&(j.msg||j.error_description||j.message||j.error_code||j.error))||"";
  if(DICE[m])return DICE[m];
  if(/rate limit|too many/i.test(m))return "Demasiados intentos. Espera un momento.";
  if(m)return m;
  return r&&r.status?("No se pudo (error "+r.status+")."):"No hay conexión.";
 }

 function pide(ruta,op){
  op=op||{};
  var h={apikey:KEY};
  if(op.body!==undefined)h["Content-Type"]="application/json";
  if(op.auth!==false&&ses&&ses.access_token)h.Authorization="Bearer "+ses.access_token;
  if(op.cab)for(var k in op.cab)h[k]=op.cab[k];
  return fetch(URL+ruta,{method:op.metodo||"GET",headers:h,
    body:op.body===undefined?undefined:JSON.stringify(op.body)})
   .then(function(r){
    return r.text().then(function(t){
     var j=null;try{j=t?JSON.parse(t):null}catch(e){}
     if(!r.ok){var er=new Error(traduce(j,r));er.estado=r.status;er.crudo=j;throw er}
     return j;
    });
   });
 }

 /* el token dura una hora; se renueva solo y una sola vez a la vez */
 function refresca(){
  if(!ses||!ses.refresh_token)return Promise.reject(new Error("Sin sesión."));
  if(refrescando)return refrescando;
  refrescando=pide("/auth/v1/token?grant_type=refresh_token",
    {metodo:"POST",auth:false,body:{refresh_token:ses.refresh_token}})
   .then(function(j){refrescando=null;return recuerda(j)})
   .catch(function(e){refrescando=null;guarda(null);throw e});
  return refrescando;
 }
 function vivo(){
  if(!ses)return Promise.reject(new Error("Sin sesión."));
  if(Date.now()<(ses.expira||0)-60000)return Promise.resolve(ses);
  return refresca();
 }
 /* una llamada con sesión, que reintenta si el token se venció justo ahora */
 function con(ruta,op){
  return vivo().then(function(){return pide(ruta,op)})
   .catch(function(e){
    if(e&&e.estado===401&&ses)return refresca().then(function(){return pide(ruta,op)});
    throw e;
   });
 }

 var API={
  hay:function(){return !!(ses&&ses.access_token)},
  quien:function(){return (ses&&ses.user)||null},
  correo:function(){return (ses&&ses.user&&ses.user.email)||""},
  uid:function(){return (ses&&ses.user&&ses.user.id)||""},

  registrar:function(correo,clave,nombre){
   return pide("/auth/v1/signup",{metodo:"POST",auth:false,
     body:{email:correo,password:clave,data:{full_name:nombre||correo.split("@")[0]}}})
    .then(function(j){
     /* con confirmación activada Supabase devuelve el usuario pero no la sesión */
     if(j&&j.access_token)return {sesion:recuerda(j),confirmar:false};
     return {sesion:null,confirmar:true};
    });
  },
  entrar:function(correo,clave){
   return pide("/auth/v1/token?grant_type=password",{metodo:"POST",auth:false,
     body:{email:correo,password:clave}}).then(recuerda);
  },
  /* Google de verdad: lo valida Supabase, no el navegador.
     Vuelve a esta misma pagina con la sesion en el hash de la URL. */
  entrarGoogle:function(){
   var vuelta=location.origin+location.pathname;
   location.href=URL+"/auth/v1/authorize?provider=google&redirect_to="+encodeURIComponent(vuelta);
  },
  /* sincrono a proposito: el portal necesita saber ya si volvimos con sesion */
  recogeHash:function(){
   var h=location.hash||"";
   if(h.indexOf("access_token")<0&&h.indexOf("error")<0)return null;
   var p={},tr=h.replace(/^#/,"").split("&"),i,kv;
   for(i=0;i<tr.length;i++){
    kv=tr[i].split("=");
    try{p[decodeURIComponent(kv[0])]=decodeURIComponent((kv[1]||"").replace(/\+/g," "))}catch(e){}
   }
   try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}
   if(p.error||p.error_description)return {error:p.error_description||p.error};
   if(!p.access_token)return null;
   guarda({access_token:p.access_token,refresh_token:p.refresh_token||"",
           expira:Date.now()+((+p.expires_in||3600)*1000),user:null});
   return ses;
  },
  /* completa el perfil de la sesion con lo que diga el servidor */
  traeUsuario:function(){
   return con("/auth/v1/user").then(function(u){
    if(u&&u.id&&ses){ses.user=u;guarda(ses)}
    return u;
   });
  },
  /* Cambiar la contrasena estando dentro. Es la unica recuperacion que no
     depende de un correo: mientras la sesion siga viva, la persona puede
     ponerse otra. Por eso existe, y por eso esta a la vista en Ajustes. */
  cambiaClave:function(nueva){
   return con("/auth/v1/user",{metodo:"PUT",body:{password:nueva}})
    .then(function(u){
     if(u&&u.id&&ses){ses.user=u;guarda(ses)}
     return true;
    });
  },
  recuperar:function(correo){
   return pide("/auth/v1/recover",{metodo:"POST",auth:false,
     body:{email:correo}}).then(function(){return true});
  },
  salir:function(){
   var p=ses?pide("/auth/v1/logout",{metodo:"POST",body:{}}).catch(function(){}):Promise.resolve();
   return p.then(function(){guarda(null);return true});
  },

  /* ---- datos ---- */
  leer:function(tabla,consulta){
   return con("/rest/v1/"+tabla+(consulta?"?"+consulta:""));
  },
  subir:function(tabla,filas,clave){
   if(!filas||!filas.length)return Promise.resolve([]);
   return con("/rest/v1/"+tabla+"?on_conflict="+(clave||"usuario"),
     {metodo:"POST",body:filas,cab:{Prefer:"resolution=merge-duplicates,return=minimal"}});
  },
  borrarDonde:function(tabla,consulta){
   return con("/rest/v1/"+tabla+"?"+consulta,{metodo:"DELETE",cab:{Prefer:"return=minimal"}});
  },
  rpc:function(nombre,args){
   return con("/rest/v1/rpc/"+nombre,{metodo:"POST",body:args||{}});
  },
  /* el botón de volver a cero, pero en la base */
  vaciar:function(){return API.rpc("borrar_mis_datos")},

  /* por si algún día quiero mirar qué pasó */
  _url:URL
 };
 return API;
})();
