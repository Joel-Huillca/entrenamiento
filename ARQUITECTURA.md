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
├─ index.html          3.463 líneas · solo estructura y enlaces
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
│   ├─ app.js          la aplicación
│   └─ nucleo/
│       └─ almacen.js  la capa de datos locales
├─ vendor/
│   └─ libs.module.js  three.js r160 + GLTFLoader + MeshoptDecoder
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

Falta: `nucleo/nube.js`, `nucleo/espejo.js`, `nucleo/sesion.js`, luego
`ui/` y `modulos/`.

**Fase 4 — red de seguridad.** Pruebas con Playwright, el SQL versionado en
`sql/`, y auditoría de las 18 políticas RLS contra el servidor.

**Fase 5 — pendientes funcionales.** Piso y sombras en los modelos 3D, el
filtro de músculos que no llega a Mover, el doble clic que agranda de más, el
calendario que no refleja agua y comida.

## Deuda conocida

- `js/app.js` sigue siendo un archivo grande. Los siguientes cortes son nube,
  espejo y sesión.
- El portal de entrada, dentro de `index.html`, tiene su propia copia de los
  ayudantes de almacenamiento. Es un script clásico y no puede importar, así
  que la duplicación sigue ahí hasta que se convierta en módulo.
- Los datos de ejercicios y alimentos están dentro del código; deberían ser
  `datos/*.json`.
- `perfiles.foto` puede guardar una imagen codificada en texto en vez de una
  URL. Engorda la fila y viaja entera a cada amigo.
- `perfiles.tema` se escribe pero nunca se lee: columna muerta.
- Falta confirmar que existan índices en `(usuario, fecha)`.
- Sin cabeceras de seguridad. GitHub Pages no permite ponerlas por cabecera
  HTTP, pero sí por `<meta>`.
