/* sw.js — el service worker de la app.

   POR QUE ESTE ARCHIVO ESTA EN LA RAIZ Y NO EN js/:
   el alcance de un service worker no puede subir de su propia carpeta. Desde
   js/ solo controlaria js/, y la unica forma de ampliarlo es la cabecera
   Service-Worker-Allowed, que GitHub Pages no deja configurar. Moverlo
   despues cambia su URL y le borra la cache a todos, asi que vive aqui.

   QUE RESUELVE, ademas de funcionar sin senal:
   GitHub Pages tampoco deja mandar Cache-Control, asi que sin esto los 6,4 MB
   de modelos 3D se vuelven a bajar cada tanto. Con cache-first son para
   siempre. Es la mejora de rendimiento mas grande disponible en este
   alojamiento.

   TRES CACHES SEPARADAS A PROPOSITO. La de modelos NO lleva la version de la
   app: si la llevara, arreglar una coma del CSS costaria 6,4 MB de datos
   moviles a cada persona. */

var V = 'v2';
var C_APP = 'app-' + V;        /* html, css, js: se renueva en cada version */
var C_MODELO = 'modelos-v1';   /* modelos y three.js: casi nunca cambian */
var C_FUENTE = 'fuentes-v1';   /* tipografias: un ano */

/* Solo el esqueleto minimo. Los modelos NO van aca: colgarian la instalacion
   y le gastarian datos a quien nunca abre el visor. Y si un solo archivo de
   addAll falla, se descartan todos, asi que la lista es corta a proposito. */
var MINIMO = ['./', './index.html', './sin-red.html', './css/tokens.css'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(C_APP).then(function (c) { return c.addAll(MINIMO); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) {
        /* solo las de la app y solo las viejas. El prefijo importa: este
           dominio puede alojar otros proyectos y las caches se comparten
           por origen. */
        return k.indexOf('app-') === 0 && k !== C_APP;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* No se llama a skipWaiting(): la app carga pantallas y modelos con import()
   dinamico, asi que si un worker nuevo tomara el control a mitad de sesion
   podria servirle piezas nuevas a una pagina vieja. La version nueva entra
   en la proxima apertura, que es lo correcto aqui. */

/* La pagina pide saltar cuando la persona toca "Actualizar". Solo entonces:
   tomar el mando por la fuerza con la pagina vieja puesta mezcla lo viejo con
   lo nuevo a media carga. */
self.addEventListener('message', function (e) {
  if (e && e.data && e.data.tipo === 'salta') self.skipWaiting();
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                 /* nada de POST */

  var u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;    /* Supabase va a la red */

  /* Modelos 3D y librerias: cache-first. Si esta, ni se le pregunta a la red. */
  if (u.pathname.indexOf('/modelos/') > -1 || u.pathname.indexOf('/vendor/') > -1) {
    e.respondWith(primeroCache(req, C_MODELO));
    return;
  }

  /* Tipografias: cache-first aparte, para que renovar la app no las bote. */
  if (u.pathname.indexOf('/css/fuentes') > -1 || /\.woff2?$/.test(u.pathname)) {
    e.respondWith(primeroCache(req, C_FUENTE));
    return;
  }

  /* Navegaciones: primero la red. Esto es lo que evita que la app empaquetada
     se cuente como caida por un 404 o por falta de senal. */
  if (req.mode === 'navigate') {
    e.respondWith(primeroRed(req));
    return;
  }

  /* El resto del codigo (css y js): primero la red, con un limite de espera.

     Antes se pintaba de la cache y se actualizaba por detras. Eso se ve muy
     rapido, pero tiene un precio que en esta app se noto: cada arreglo
     llegaba una apertura TARDE. Abrias, veias lo viejo, y recien al volver a
     abrir aparecia lo nuevo. Por eso un arreglo de CSS podia parecer que no
     funcionaba, o que funcionaba solo en una parte.

     Los modelos 3D, que son los 6,4 MB, siguen con cache-first en su propia
     cache: esto solo afecta a css y js, que pesan poco. Si la red tarda mas
     de lo permitido o no hay, responde la cache igual que antes. */
  e.respondWith(redConLimite(req, C_APP, 2500));
});

function primeroCache(req, nombre) {
  return caches.open(nombre).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        /* Si se paso la cuota, igual se devuelve la respuesta: vale mas que
           el visor funcione bajando de la red que que se caiga. */
        if (res && res.ok) { try { c.put(req, res.clone()); } catch (err) {} }
        return res;
      });
    });
  });
}

function primeroRed(req) {
  return caches.open(C_APP).then(function (c) {
    return fetch(req).then(function (res) {
      if (res && res.ok) { try { c.put(req, res.clone()); } catch (err) {} return res; }
      /* 404 y 5xx no se muestran crudos: caen al respaldo de abajo. */
      throw new Error('respuesta ' + (res && res.status));
    }).catch(function () {
      return c.match(req)
        .then(function (h) { return h || c.match('./index.html'); })
        .then(function (h) { return h || c.match('./sin-red.html'); })
        .then(function (h) { return h || new Response('Sin conexion', { status: 503 }); });
    });
  });
}

/* Pide a la red y, si tarda demasiado o falla, responde con lo guardado.
   El limite existe para que con mala senal la app siga abriendo rapido. */
function redConLimite(req, nombre, ms) {
  return caches.open(nombre).then(function (c) {
    return new Promise(function (listo) {
      var dado = false;
      function da(r) { if (!dado && r) { dado = true; listo(r); } }
      var t = setTimeout(function () {
        if (dado) return;
        c.match(req).then(da);
      }, ms);
      fetch(req).then(function (res) {
        clearTimeout(t);
        if (res && res.ok) { try { c.put(req, res.clone()); } catch (err) {} }
        da(res);
      }).catch(function () {
        clearTimeout(t);
        /* sin red: lo guardado, y si tampoco hay, que el fallo se vea */
        c.match(req).then(function (h) {
          da(h || new Response('', { status: 504, statusText: 'sin red' }));
        });
      });
    });
  });
}

function cacheYActualiza(req, nombre) {
  return caches.open(nombre).then(function (c) {
    return c.match(req).then(function (hit) {
      var red = fetch(req).then(function (res) {
        if (res && res.ok) { try { c.put(req, res.clone()); } catch (err) {} }
        return res;
      }).catch(function () { return hit; });
      return hit || red;
    });
  });
}
