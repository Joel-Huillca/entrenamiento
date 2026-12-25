# Manual de mantención

**Joel Huillca · Entrenamiento** — app de entrenamiento con visor 3D, atlas
muscular, comida, agua, sueño, rachas y amigos.

Este documento es para quien llega sin saber nada: otra persona, otra IA, o tú
mismo dentro de seis meses. Está escrito para que no tengas que leer el código
entero antes de poder tocar algo. Si algo aquí contradice al código, manda el
código y este archivo está desactualizado: arréglalo en el mismo commit.

Última revisión: 2026-12-24 · versión de la app 2026-12-24.7

---

## 1. Empezar en diez minutos

```bash
git clone https://github.com/Joel-Huillca/entrenamiento
cd entrenamiento
python3 -m http.server 8744          # cualquier servidor estático sirve
# abrir http://localhost:8744
```

Eso es todo. **No hay que compilar nada, ni instalar dependencias, ni levantar
un servidor de desarrollo.** La app son módulos ES nativos que el navegador
carga directo.

Para correr las pruebas sí hace falta Node y Playwright:

```bash
npm install playwright@1.63.0        # la versión importa: ver §11
node pruebas/humo.mjs                # la prueba más rápida, para ver que todo anda
```

### Dos reglas que no se negocian

1. **No se agrega un paso de compilación.** Ni bundler, ni framework, ni
   TypeScript. Es una decisión, no una carencia: la app tiene que poder abrirse
   desde cualquier carpeta servida como archivos estáticos, hoy y en diez años.
2. **Nunca se publica en un solo lado.** La app vive en GitHub Pages *y* en un
   artefacto de Claude. Publicar en uno solo las desincroniza y empieza el
   "pero si yo lo arreglé".

---

## 2. Qué es la app y para quién

Una app de entrenamiento **para cualquier persona**, no para una sola. Eso tiene
consecuencias de diseño que conviene no deshacer sin pensarlo:

- Funciona **sin cuenta**. Todo queda en el teléfono. Pedir una cuenta para
  empezar espanta a la mitad de la gente.
- Con cuenta, los datos siguen a la persona de un teléfono a otro.
- Funciona **sin internet**, incluso la primera vez que se abre después de
  instalada.
- Se adapta al aparato: teléfono, tablet y computador.
- No asume el cuerpo ni el género de nadie. El personaje del visor y la guía de
  comida se ajustan a lo que la persona dice de sí misma.

### Regla general del producto

**Todo lo que se puede agregar se tiene que poder editar y borrar.** Iniciar y
cerrar sesión, agregar y quitar comida, sumar y restar vasos, marcar y
desmarcar un entrenamiento, corregir un día pasado. Sin excepciones. Si estás
agregando algo que no se puede deshacer, todavía no terminaste.

---

## 3. El mapa del terreno

```
entrenamiento/
├─ index.html              650  solo marcas, ni una línea de lógica
├─ sw.js                   service worker (caché y modo sin red)
├─ manifest.webmanifest    para instalarla como app
├─ sin-red.html            lo que se ve si no hay señal y no está en caché
├─ css/                    9 hojas, 1.396 líneas
├─ js/                     37 módulos, 7.843 líneas
├─ pruebas/                18 archivos, 415 revisiones
├─ herramientas/           respaldo, restaurar, versión
├─ sql/                    los cambios aplicados a la base, en orden
├─ modelos/                las mallas 3D (6,4 MB, no se tocan)
├─ vendor/                 three.js y el generador de QR
├─ .github/workflows/      respaldo diario y guardia de versión
├─ ARQUITECTURA.md         de dónde venimos y por qué se partió así
└─ MANUAL.md               este archivo
```

---

## 4. La regla de las capas

**Cada capa solo puede usar las de abajo. Nunca al revés, y nunca de lado a
lado entre pantallas.** Es toda la arquitectura. Si entiendes esto, puedes
moverte por el proyecto sin leerlo entero.

```
index.html + entrada.js      lo que abre el navegador
        ↓
app.js                       el director: arma y reparte, nada más
        ↓
pantallas/                   una por pestaña
        ↓
ui/  motor3d/  pwa/          piezas que se reusan
        ↓
nucleo/                      no toca la pantalla ni una vez
        ↓
datos/                       dato puro: ni DOM, ni 3D, ni lógica
```

**Por qué importa.** Las dos capas de abajo no saben que existe una pantalla,
así que se llevan tal cual a otro lenguaje o a una app nativa sin reescribir
nada. Y para cambiar una pantalla abres un archivo de 300 líneas, no uno de
15.584.

Cómo se respeta en la práctica: una capa de abajo **nunca llama** a una de
arriba. Cuando necesita avisar algo, publica un evento y quien quiera se anota.
Ejemplo real: `almacen.js` no conoce la nube; expone `alGuardar(fn)` y
`espejo.js` se anota ahí. Si mañana se saca la nube, `almacen.js` no se entera.

`pruebas/modulos.mjs` vigila esto: 176 revisiones que fallan si una capa
importa hacia arriba.

---

## 5. Archivo por archivo

### Lo que abre el navegador

| Archivo | Líneas | Qué hace |
|---|---|---|
| `index.html` | 650 | Solo estructura. Si le estás poniendo lógica, va en otro lado. |
| `js/entrada.js` | 551 | Script clásico, no módulo, **a propósito**: corre durante el parseo, que es lo único suficientemente temprano para pintar el tema sin parpadeo y para capturar el evento de instalación. También el portal de sesión y los primeros pasos. |
| `js/version.js` | 10 | El número de versión. Lo sube `herramientas/version.mjs`. |

### El director

| Archivo | Líneas | Qué hace |
|---|---|---|
| `js/app.js` | 495 | Arma la app y reparte las pestañas. Era de 5.451 líneas; si vuelve a crecer, algo se está metiendo donde no va. |

### Pantallas — `js/pantallas/`

| Archivo | Líneas | Qué hace |
|---|---|---|
| `hoy.js` | 461 | La pestaña Hoy: el plan del día, la racha, el recordatorio de calendario. |
| `mover.js` | 463 | Los ejercicios, el selector, los filtros y el visor del movimiento. |
| `cuerpo.js` | 262 | El atlas muscular: figura plana en SVG y atlas 3D, el escáner de entrada. |
| `comida.js` | 287 | Comida, agua y la meta de proteína. |
| `progreso.js` | 261 | Peso, sueño, semanas y records. |
| `amigos.js` | 711 | Amigos, código, QR, podio y la burbuja. |
| `ajustes.js` | 709 | Cuenta, foto, tema, días de descanso, instalación, vaciar cuenta. |

### Piezas que se reusan

| Archivo | Líneas | Qué hace |
|---|---|---|
| `ui/avisos.js` | 47 | Los avisos que celebran o advierten. |
| `ui/foto.js` | 41 | Foto de perfil e iniciales de respaldo. `referrerPolicy` es obligatorio: el CDN de Google devuelve 403 con referente. |
| `ui/hojas.js` | 93 | Las hojas que suben desde abajo. El botón atrás del teléfono cierra la hoja en vez de salir de la app. |
| `ui/mapa.js` | 218 | Encender músculos en la figura plana. |
| `ui/notas.js` | 100 | Recorta notas largas a dos líneas con un "···". Mide la altura real, no cuenta caracteres. |
| `ui/numeros.js` | 12 | Formato de kilos. |
| `ui/pestanas.js` | 17 | Qué pestaña está activa. |
| `ui/tema.js` | 206 | Los 7 temas y el contraste. |
| `motor3d/tres.js` | 46 | Carga three.js cuando de verdad hace falta. |
| `motor3d/escena.js` | 377 | El visor del ejercicio: el muñeco, la jaula, las poses. |
| `motor3d/visor.js` | 1302 | El atlas 3D: mallas, materiales, fusión, escáner. **El archivo más grande del proyecto.** Si sigue creciendo, hay que partirlo. |
| `pwa/registro.js` | 97 | Registra el service worker y avisa cuando hay versión nueva. |
| `pwa/instalar.js` | 95 | El botón de instalar y su estado. |

### Núcleo — `js/nucleo/` (no toca la pantalla)

| Archivo | Líneas | Qué hace |
|---|---|---|
| `almacen.js` | 121 | La capa de datos locales. Cada cuenta tiene su cajón (`p.<perfil>.*`); el tema y el nombre de la app son del aparato (`gp.*`). Aquí vive el cierre de sesión que borra el cajón. |
| `espejo.js` | 482 | Sube y baja de la nube. Junta cambios 2,5 s antes de viajar; si falla, deja pendiente y reintenta. |
| `nube.js` | 174 | Supabase a mano con `fetch`. Sesión, cuentas, RPC. Traduce los errores al español. |
| `persona.js` | 96 | Lo que la app sabe de la persona y lo que calcula con eso (meta de proteína, avisos por edad). Las cifras llevan su fuente al lado. |
| `racha.js` | 38 | Cálculo de la racha. |
| `semana.js` | 183 | El modelo de la semana y los días de descanso. |
| `fechas.js` | 84 | Fechas en la zona de la persona, no en la de Greenwich. |
| `eventos.js` | 39 | Avisos entre capas, para no llamar hacia arriba. |

### Dato puro — `js/datos/`

`ejercicios.js` (275) · `musculos.js` (150) · `alimentos.js` (65) ·
`plan.js` (67) · `textos.js` (74) · `dibujos.js` (174).

Ni DOM, ni three.js, ni lógica. Son los que se llevan tal cual si algún día
hay que migrar.

**Los ángulos de las poses (`a` y `b`) no son decorativos:** salen de los
rangos clínicos de cada articulación. No se tocan a ojo; si los cambias, corre
`pruebas/poses.mjs` y míralos.

### Herramientas

`herramientas/respaldo.mjs` (86) baja la base cifrada ·
`restaurar.mjs` (69) la devuelve · `version.mjs` (66) sube el número.

---

## 6. La base de datos

Supabase (Postgres). Proyecto `mnhygtipqbvkjzmgwksz`.

**Nueve tablas.** Todo cuelga de `perfiles`, que tiene una fila por persona y
cuyo `id` es el mismo de `auth.users`. Las demás apuntan ahí con la columna
`usuario`:

| Tabla | Llave | Guarda |
|---|---|---|
| `perfiles` | `id` | quién eres, tu cuerpo, cómo entrenas, tu código, tu tema |
| `dias` | `usuario + fecha` | un día entrenado (minutos) |
| `series` | `id`, única por `usuario+fecha+ejercicio` | ejercicio, kilos, series hechas |
| `pesos` | `usuario + fecha` | tu peso corporal |
| `sueno` | `usuario + fecha` | horas |
| `agua` | `usuario + fecha` | vasos |
| `comida` | `id` | fecha, alimento, gramos |
| `ejercicios` | `id` | los ejercicios que inventa la persona |
| `amigos` | `usuario + amigo` | estado: pendiente / aceptado / bloqueado |

**La llave `usuario + fecha` no es un capricho:** hace que subir dos veces el
mismo día no duplique nada. El espejo sube con `on_conflict` y la base resuelve.

### Seguridad de la base

- Las nueve tablas tienen **RLS encendido** con sus políticas. La base filtra
  por `auth.uid()`: aunque la app pidiera datos ajenos, no se los dan.
- Seis funciones forman el API que llama el navegador: `mis_amigos`,
  `mi_codigo`, `pedir_amigo`, `responder_amigo`, `quitar_amigo`,
  `borrar_mis_datos`. Son `SECURITY DEFINER` y solo las puede ejecutar quien
  entró.
- `racha(uuid)` exige ser el dueño o amigo aceptado. `es_amigo` y `racha` las
  usa `mis_amigos` por dentro.
- **Aviso aceptado, no pendiente:** el revisor de Supabase advierte que
  `authenticated` puede ejecutar nueve funciones `SECURITY DEFINER`. Tiene que
  poder: son el API de la app, y cada una filtra por `auth.uid()`.

Los cambios aplicados están en `sql/`, en orden. Si tocas la base, deja el SQL
ahí: el servidor no es documentación.

---

## 7. Cómo viaja un dato

1. La persona marca algo (una serie, un vaso, horas de sueño).
2. `almacen.js` lo guarda en el teléfono, en el cajón de esa cuenta.
3. `almacen.js` avisa a quien se haya anotado con `alGuardar()`. No sabe quién
   es; resulta ser `espejo.js`.
4. `espejo.js` espera 2,5 segundos para juntar varios cambios en un viaje.
5. `nube.js` lo sube a Supabase. Si no hay señal, queda pendiente y reintenta.
6. Al entrar en otro teléfono, `espejo.entrada()` baja lo que haya y sube lo de
   acá.

**Al cerrar sesión**, en este orden y no en otro: sube lo pendiente, suelta la
sesión en la nube, borra el cajón de esa cuenta de este teléfono, y vuelve al
cajón de invitado. Si el primer paso falla (sin internet), el tercero **no** se
hace y se avisa: perder lo de hoy sería peor que dejarlo un rato más en el
aparato.

---

## 8. Publicar

Siempre en los dos lados, en la misma tanda:

```bash
node herramientas/version.mjs      # sube el número (obligatorio si tocaste la app)
node pruebas/humo.mjs              # y las que correspondan al cambio
git add -A && git commit -m "..."
git push origin main               # → GitHub Pages
# y actualizar el artefacto con los archivos cambiados
```

El artefacto es `47179532-bdf4-43f2-aa31-21781c46fa16`
(`https://claude.ai/artifact/9nAk3w7R6xqbQdcBk8FSTo`).

En el teléfono, el service worker detecta la versión nueva y aparece una barra
**"Hay una versión nueva · Actualizar"**. Un toque y listo, sin cerrar la app.

---

## 9. Versionamiento

El número (`FECHA.N`, hora de Chile) sale abajo en Ajustes. Es lo único que le
contesta a una persona "¿qué estoy viendo?".

```bash
node herramientas/version.mjs              # sube el número
node herramientas/version.mjs --ver        # solo lo muestra
node herramientas/version.mjs --historial  # qué versión trajo cada commit
```

Un workflow (`.github/workflows/version.yml`) **falla el push** si cambia
código de la app y `js/version.js` no se movió. Sin eso, el número se olvida y
deja de servir.

No se usan etiquetas de git: el proxy por el que empujamos devuelve 403 al
subir refs de etiqueta, así que quedarían solo en una máquina y mentirían. El
historial de `js/version.js` hace el mismo trabajo.

---

## 10. Respaldos y secretos

El plan gratis de Supabase no respalda la base ni deja descargar respaldos.
`.github/workflows/respaldo.yml` lo hace todos los días a las 04:37 de Chile,
cifrado, con 90 días de retención.

**GitHub atrasa los trabajos programados en los planes gratis**, a veces horas.
Verlo correr a mediodía no es una falla.

Para abrir un respaldo bajado:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
  -in respaldo-2026-12-24.json.enc -out respaldo.json
```

### Por qué el repositorio es público

Dos razones, y la segunda es la que manda:

1. **Hacerlo privado no esconde nada.** Esto es una app web: el navegador de
   cualquiera que la abra ya recibe todo el JavaScript y todo el CSS. Lo que
   protege los datos es RLS en la base, no que el código esté oculto.
2. **Hacerlo privado apagaría la app.** GitHub Pages en un repositorio privado
   es del plan Pro; el plan gratis solo publica desde repositorios públicos.

Se auditó el historial completo de git: nunca se commiteó un secreto, ni un
`.env`, ni una llave, ni un respaldo de la base.

### Lo que NUNCA entra a git

Este repositorio es **público**. En `.gitignore` y por buenas razones:

- `respaldos/` — llevan datos personales de otras personas.
- `*.keystore`, `*.jks`, `*.p12`, `twa-manifest.json` — la llave con que se
  firmaría el APK. Si se pierde, se pierde la app en Play para siempre; si se
  filtra, cualquiera publica actualizaciones.

### Los tres secretos

En Settings → Secrets and variables → Actions:

| Secreto | Qué es |
|---|---|
| `SUPABASE_URL` | `https://mnhygtipqbvkjzmgwksz.supabase.co` |
| `SUPABASE_SERVICE_KEY` | la clave secreta del panel (`sb_secret_…`) |
| `RESPALDO_CLAVE` | una contraseña inventada por Joel, para cifrar |

**`RESPALDO_CLAVE` no está escrita en ningún lado.** Si se pierde, los
respaldos quedan ilegibles para siempre. La clave secreta de Supabase nunca
pasa por un chat ni por el código: se copia directo del panel a GitHub.

---

## 11. Pruebas

18 archivos, **421 revisiones**. Abren la app de verdad en un navegador: no
prueban funciones sueltas, prueban lo que ve una persona.

```bash
node pruebas/humo.mjs        # la general y la más rápida
node pruebas/modulos.mjs     # 176: vigila la regla de las capas
node pruebas/poses.mjs       # las 66 poses: que se muevan y no floten
node pruebas/sesion.mjs      # que cerrar sesión deje el teléfono limpio
node pruebas/cuerpo.mjs      # el atlas, el escáner, el gesto, el tamaño
node pruebas/seguridad.mjs   # que un nombre con código no ejecute nada
```

Las demás: `ajustes` `cache` `comida` `descansos` `entrar` `estilos` `fechas`
`fotos` `hojas` `sueno` `temas`.

### Tres cosas que hay que saber

1. **La versión de Playwright importa.** Tiene que coincidir con el navegador
   instalado. Aquí es `playwright@1.63.0` con chromium 1243. Con otra versión
   falla con "Executable doesn't exist".
2. **Los scripts de prueba viven en `pruebas/`**, no en `/tmp`. Fuera del
   repositorio, `import 'playwright'` no resuelve.
3. **La máquina influye.** Hay dos pruebas que miden tiempos; si la máquina va
   cargada, avisan que la medición no es concluyente en vez de dar por roto
   algo que funciona.

### Cómo se escribe una prueba que no miente

- Esperar a que algo se cumpla, nunca dormir una cantidad fija. Dormir hace que
  la prueba pase en una máquina rápida y falle en una lenta: la peor clase de
  prueba.
- Comparar píxeles de verdad cuando lo que se revisa es visual. Una prueba de
  la cabecera comparaba `elementFromPoint` y **no cazó una regresión
  reintroducida a propósito**; comparando el color real del píxel, sí.
- Después de escribirla, **volver a meter el error a propósito** y confirmar
  que falla. Una prueba que nunca falló no demostró nada.

---

## 12. Trampas que ya costaron tiempo

Esto es lo más valioso del manual. Cada una costó horas.

**Los módulos ES no dejan reasignar lo importado.** `export var X` se puede
cambiar dentro de su módulo, pero quien lo importa no puede asignarle. En
modo estricto (y los módulos siempre lo son) lanza error, y si hay un `try`
alrededor, el error se lo traga y no pasa nada visible. Por eso `ONB` se
rellena en vez de reemplazarse, y por eso hay funciones `pon…()` en vez de
asignaciones.

**Un `pintaX()` que se llama cinco veces engancha cinco veces.** Pasó con los
días de descanso y con la burbuja de amigos: cada llamada volvía a enganchar
los mismos botones, y el segundo toque deshacía al primero. Con el selector
viejo no se notaba porque poner el mismo valor dos veces da igual. Solución:
los bloques que enganchan eventos viven en un IIFE de módulo y exponen
`pinta()`.

**La mezcla aditiva no pinta nada sobre fondo claro.** El primer escáner del
atlas era literalmente invisible en la mitad de los temas. Color sólido y
`toneMapped:false`.

**Fundir las 706 mallas cuesta ~540 ms.** Se hacía en cada toque de músculo.
La malla fundida ya contiene el cuerpo entero, así que basta con soltar encima
las encendidas: se dibujan a la misma profundidad y ganan por ir después, con
un `polygonOffset` para que no peleen por el píxel. De 540 ms a 2.

**`touch-action` se declara sobre el lienzo, no sobre su caja.** El visor 3D es
uno solo y se muda entre dos pantallas; una regla por ancestro solo acertaba en
una, y en la otra el navegador se quedaba el arrastre y el modelo se sentía
tieso.

**`A3.resize()` mide dónde ESTÁ el lienzo**, no el host del `init`, por lo
mismo.

**El service worker viejo manda hasta que la app se cierre del todo.** Un
cambio publicado llegaba una carga tarde. Se arregló pasando a red-primero con
2,5 s de espera, y agregando la barra de "Actualizar".

**Cuidado al recargar en `controllerchange`.** El worker hace `clients.claim()`,
así que también toma el mando en la primera visita: recargar ahí le regalaba
una recarga a todo el mundo al abrir la app por primera vez. Solo se recarga si
la persona tocó Actualizar.

**Postgres concede EXECUTE a PUBLIC al crear una función.** Quitarle el permiso
a `anon` no hace nada, porque lo hereda de PUBLIC. En `proacl` se ve como
`=X/postgres`, sin nombre de rol delante.

**Un `transform` en un padre rompe `position: fixed` adentro.** Por eso el
diseño de dos columnas en computador se centra con margen y no con transform:
dentro de esas pantallas vive la pantalla completa del visor.

**El sandbox de pruebas pinta por software.** Las mediciones de fps no son
representativas de un teléfono: Mover daba 17 fps aquí y 60 allá, al revés que
en la realidad. Para medir rendimiento, medir **costo de CPU por cuadro**, no
fps.

---

## 13. Deuda conocida

- `js/motor3d/visor.js` tiene 1.302 líneas. Es el único archivo que pasa de
  mil. Cuando toque crecer de nuevo, partirlo.
- Bajar y descomprimir los 3,5 MB del atlas 3D bloquea la pantalla en tandas de
  cerca de un segundo al abrir Cuerpo por primera vez. Es lo que queda por
  optimizar ahí.
- El índice `amigos_amigo` figura como no usado: con 2 filas Postgres no lo
  mira. **No lo borres**, sirve cuando la tabla crezca.
- La protección contra contraseñas filtradas **no se puede encender**: es del
  plan Pro de Supabase. A cambio, la política de contraseñas quedó en mínimo 12
  caracteres sin exigir tipos de carácter, que es lo que recomienda NIST
  SP 800-63B: el largo pesa más que la mezcla, y las reglas de composición
  empeoran las contraseñas porque la gente responde de forma predecible.
- **"Confirmar correo electrónico" está apagado, y no se puede encender
  todavía.** La app sí sabe manejarlo (`NUBE.registrar` detecta que Supabase
  devolvió usuario sin sesión y muestra "te mandamos un correo"), pero el
  límite de envío del proyecto es de **2 correos por hora**. Con eso, el
  tercero que intente registrarse en una hora no recibe nada y no puede
  entrar. Para encenderlo hay que configurar antes un SMTP propio; hay
  servicios con plan gratis que alcanzan de sobra para este volumen.
- La pantalla de amigos todavía no muestra la frescura del dato, aunque la base
  ya la entrega (`mis_amigos` devuelve `visto`). Quedó en espera a pedido.
- `ver_mi_racha` ya no está sin usar: la llama el interruptor "Ocultar mi
  racha" de Ajustes.

---

## 14. Lo que falta para que esto sea un producto

Lo técnico está sano. Lo que no existe todavía:

**Medición.** No hay ninguna forma de saber qué usa la gente. Sin eso, las
decisiones de producto son corazonadas. Lo mínimo honesto: contar eventos sin
identificar a nadie (qué pantallas se abren, qué ejercicios se marcan, dónde se
abandona el onboarding). Hay opciones gratis y respetuosas.

**Una forma de que la gente reclame.** No hay botón de "esto está malo" ni
dónde escribir. Hoy los errores llegan porque Joel los ve. Un formulario que
mande a un correo ya sería un salto.

**Accesibilidad revisada de verdad.** Hay `aria-pressed` y foco razonable, pero
nadie ha pasado un lector de pantalla por la app ni ha revisado el contraste de
los 7 temas contra WCAG. Para una app "para todas las personas", eso es una
deuda incómoda.

**Textos legales.** Si la app guarda datos de salud de otras personas y algún
día se publica en Play, hace falta política de privacidad y términos. Hoy no
existen.

**Pruebas en teléfonos de verdad.** Todo se prueba en un navegador de
escritorio con pintado por software. Nadie ha medido en un Android de gama
baja, que es justo donde el 3D puede ir mal.

**El APK.** Está decidido que se hará (TWA), pero falta: la llave de firma,
la cuenta de Play (gratis limitada a 50 aparatos, o 25.000 pesos chilenos por
una vez para publicación abierta) y las capturas.

**Más contenido.** 23 ejercicios de casa y 43 de gimnasio. Para que alguien se
quede meses, hacen falta más, y sobre todo progresiones: qué hago cuando esto
ya me resulta fácil.

---

## 15. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Código | https://github.com/Joel-Huillca/entrenamiento |
| App publicada | https://joel-huillca.github.io/entrenamiento/ |
| Artefacto | https://claude.ai/artifact/9nAk3w7R6xqbQdcBk8FSTo |
| Base de datos | Supabase, proyecto `mnhygtipqbvkjzmgwksz` |
| Respaldos | GitHub → Actions → "Respaldo de la base" → artefactos |
| Historia y decisiones | `ARQUITECTURA.md` |
| Cambios de la base | `sql/` |
