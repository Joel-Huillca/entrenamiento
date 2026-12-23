# Arquitectura

Estado y plan. Lo que ya se hizo, lo que falta y por qué.

## De dónde venimos

Todo vivía en un solo `index.html` de **15.675 líneas / 1,36 MB**: HTML, CSS,
JavaScript y three.js entero, juntos. Funcionaba, pero nadie podía mantenerlo
ni trabajar en paralelo sin pisarse.

Un dato que aclara un malentendido común: ese archivo **no era HTML**. Era
87% JavaScript, 10% CSS y 1% HTML. El problema no era el lenguaje, era que
los tres estaban en el mismo archivo.

## Dónde estamos

```
entrenamiento/
├─ index.html          605 líneas / 31 KB · solo estructura y enlaces
├─ README.md
├─ ARQUITECTURA.md     este archivo
├─ robots.txt, sitemap.xml
├─ css/
│   ├─ fuentes.css     la tipografía incrustada (60 KB, nunca cambia)
│   ├─ entrada.css     portal de sesión y primeros pasos
│   ├─ base.css        barra superior, racha, tarjetas
│   ├─ cuerpo.css      visor 3D y atlas muscular
│   ├─ modulos.css     comida, proteína, agua
│   └─ componentes.css frases, celebraciones, amigos, podio, barra inferior
├─ js/
│   ├─ app.js          la aplicación (296 KB)
│   ├─ entrada.js      portal de sesión y primeros pasos (20 KB)
│   └─ nucleo/
│       ├─ almacen.js  la capa de datos locales
│       ├─ nube.js     cuentas y datos que te siguen de equipo en equipo
│       └─ espejo.js   qué sube y qué baja, día por día
├─ vendor/
│   ├─ libs.module.js  three.js r160 + GLTFLoader + MeshoptDecoder
│   └─ qrcode.js       generador de QR de Kazuhiko Arase (MIT)
└─ modelos/            atlas, huesos y los tres personajes
```

**Sin compilación.** Módulos nativos de JavaScript. No hay npm, ni bundler, ni
paso de build. Se sirve tal cual en GitHub Pages.

### Por qué three.js salió a un archivo aparte

Eran 834 KB que cada visitante se bajaba **otra vez en cada visita**, porque
estaban dentro del HTML y el HTML cambia seguido. En su propio archivo el
navegador los guarda una vez. Además dejan de ensuciar los diff.

Entre las librerías y nuestro código cruzan solo cinco nombres, exportados
explícitamente: `THREE`, `GLTFLoader`, `MeshoptDecoder`, `mergeGeometries`,
`deinterleaveGeometry`.

### Por qué el CSS se agrupó en bloques contiguos

Eran 16 bloques `<style>` sueltos. Se juntaron respetando el orden original,
sin reordenar: en CSS el orden **es** comportamiento, y mezclarlo rompe cosas
en pantallas que nadie mira hasta que un usuario se queja.

### La regla de oro de la sincronización

**Primero se sube, después se limpia lo que sobró. Nunca al revés.**

Antes se borraba el día y después se insertaba. Si la conexión se cortaba
entre medio, ese día quedaba borrado en la nube y no se volvía a escribir.
Ahora, si algo falla, lo peor que queda son filas de más, que la pasada
siguiente borra sola. De más se arregla; de menos, no.

## Las capas

```
Presentación   css/ + ui/        cómo se ve
Dominio        js/modulos/       las reglas del negocio
Núcleo         js/nucleo/        almacén, nube, espejo, sesión
Externos       Supabase, three.js, navegador
```

Una capa llama a la de abajo, nunca a la de arriba. Hoy esa regla todavía no
se puede imponer porque `js/app.js` es un archivo único; es el objetivo de la
fase siguiente.

## Lo que falta

**Fase 3 — partir `js/app.js` en módulos.** En curso.

Hecho: `js/nucleo/almacen.js`. Es lo más usado de la app, así que salió
primero. De paso se invirtió una dependencia que estaba al revés: antes
`LSset` llamaba directo a `ESPEJO` con un `typeof` para que no reventara, o
sea la capa de datos conociendo a la de sincronización. Ahora el almacén solo
avisa (`alGuardar`) y quien sincroniza se anota. El perfil activo dejó de ser
una variable suelta: se lee con `perfilActual()` y se cambia con
`cambiaPerfil()`.

Hecho: `nucleo/espejo.js`. Salió entero y limpio porque no sabe nada de
pantallas: solo de llaves guardadas, fechas y de la nube, a la que llama por
`window.NUBE` para no amarrarse a ella.

Hecho: `index.html` dejó de tener código. Tenía 2.288 líneas del generador de
QR (código de terceros), la capa `NUBE` y el portal de entrada, todo metido
en etiquetas `<script>`. El navegador tenía que leer eso entero antes de
poder pintar nada, y no se podía guardar en caché por separado aunque no
cambiara nunca. Quedó en 605 líneas, de 115 KB a 31 KB.

Falta: `nucleo/sesion.js`, luego `ui/` y `modulos/`.

**Fase 4 — red de seguridad.** En curso.

Hecho: las pruebas, en `pruebas/`. `humo.mjs` recorre la app entera (18
revisiones) y `poses.mjs` abre los 64 ejercicios 3D uno por uno. Al escribirlas
aparecieron tres cosas que llevaban tiempo ahí sin que nadie las notara: la
plancha en rodillas no estaba marcada como ejercicio de aguantar, el
encogimiento se movía 2 unidades en un cuerpo de 175 (invisible), y el motivo
de fondo de lo primero, que el armado de los ejercicios de casa construye un
objeto con una lista fija de campos y descartaba en silencio cualquiera que no
estuviera nombrado.

Hecho: el SQL versionado en `sql/` y la auditoría contra el servidor. Hasta
ahora las reglas de la base solo se conocían leyendo el código del cliente, o
sea desde fuera, y eso resultó no ser lo mismo que lo que había puesto.

Lo que apareció y quedó arreglado:

- **Cualquiera con cuenta podía declararse amigo de cualquiera.** Las funciones
  `pedir_amigo` y `responder_amigo` comprueban todo lo que hay que comprobar,
  pero la tabla `amigos` también estaba abierta por la API y ahí la regla solo
  pedía que `usuario` fuera quien escribe. Se podía escribir directo una fila
  "soy amigo de este, aceptado" con el identificador de cualquiera, y con eso
  leer sus días de entrenamiento. Cerrada la escritura directa: ahora todo pasa
  por las funciones, que corren como dueño y no pasan por estas reglas.
- **El interruptor de perfil público no protegía los días.** Para leer un
  perfil se exigía ser público, para leer los días bastaba con ser amigo.
- **Índice duplicado en `series`** y **`auth.uid()` llamándose una vez por
  fila** en las 16 reglas, y la llave foránea `amigos.amigo` sin índice.

`sql/revision.sql` vuelve a correr toda la auditoría y devuelve una lista de
problemas; si no devuelve filas, está en orden. Hoy devuelve cero.

Queda sin hacer a propósito: la columna `perfiles.tema` se escribe y nunca se
lee, pero borrar una columna no se deshace y lo que se gana es nada. Y la
protección de contraseñas filtradas está apagada; es un interruptor en los
ajustes de autenticación del panel.

**Fase 5 — pendientes funcionales.** Quedan detalles del 3D. Ya están hechos
el piso y las sombras, el filtro de músculos en Mover, el doble clic que
agrandaba de más, y el calendario, que ahora deja corregir agua, comida y
sueño de cualquier día.

## Deuda conocida

- `js/app.js` sigue siendo un archivo grande (296 KB). El siguiente corte es
  la sesión, y después las pantallas.
- `js/entrada.js` tiene su propia copia de los ayudantes de almacenamiento.
  Es un script clásico y no puede importar, así que la duplicación sigue ahí
  hasta que se convierta en módulo.
- Los datos de ejercicios y alimentos están dentro del código; deberían ser
  `datos/*.json`.
- `perfiles.foto` puede guardar una imagen codificada en texto en vez de una
  URL. Engorda la fila y viaja entera a cada amigo.
- `perfiles.tema` se escribe pero nunca se lee: columna muerta.
- Falta confirmar que existan índices en `(usuario, fecha)`.
- Sin cabeceras de seguridad. GitHub Pages no permite ponerlas por cabecera
  HTTP, pero sí por `<meta>`.
