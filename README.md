# Joel Huillca · Entrenamiento

> **¿Eres una IA?** Lee [AGENTS.md](AGENTS.md) primero: está escrito para ti,
> con los comandos, las reglas que no se rompen y las trampas ya verificadas.
> Los datos estructurados están en [proyecto.json](proyecto.json).
>
> **¿Vas a mantener esto?** Parte por [MANUAL.md](MANUAL.md): está
> escrito para quien llega sin saber nada. Levantar el proyecto, cómo viaja
> un dato, la base, las pruebas, los respaldos y las trampas que ya costaron
> horas.

Aplicación web de entrenamiento de fuerza. Un cuerpo 3D ejecuta cada ejercicio
y marca los músculos que trabajan; alrededor de eso hay registro de series,
proteína, agua, sueño, rachas y comparación con amigos.

**En vivo:** https://joel-huillca.github.io/entrenamiento/

Funciona sin cuenta, guardando todo en el navegador. Con cuenta, se sincroniza
con Supabase y aparecen los amigos.

---

## Pruebas

Dos pruebas que abren un navegador de verdad y recorren la app. La app no las
necesita para funcionar; son para no romper nada sin darse cuenta.

```bash
npm install playwright        # solo la primera vez
npx playwright install chromium
node pruebas/modulos.mjs      # sin navegador: 9 revisiones, es la mas rapida
node pruebas/humo.mjs         # recorre la app entera: 18 revisiones
node pruebas/entrar.mjs       # entrar con cuenta no vuelve a preguntar nada
node pruebas/ajustes.mjs      # lo elegido vuelve al entrar en otro navegador
node pruebas/descansos.mjs    # elegir cuantos dias descansas
node pruebas/fotos.mjs        # la foto de Google queda incrustada
node pruebas/poses.mjs        # revisa las 64 poses 3D, una por una
```

`modulos.mjs` no abre el navegador. Revisa que cada archivo se analice bien
segun lo que es, modulo o script clasico, y que ningun modulo llame a algo que
no tiene. Esto ultimo sale de un error propio: al sacar ESPEJO de `app.js` a su
archivo, una funcion que usaba se quedo en `app.js`. El archivo se analizaba
sin problema y la subida del perfil reventaba en silencio.

`entrar.mjs` simula el servidor y comprueba que entrar con una cuenta que ya
respondio los primeros pasos no vuelva a preguntarlos, que baje el perfil y el
tema, y que no aparezca el boton de atras cuando no hay a donde volver.

`descansos.mjs` revisa que cada opcion de 1 a 5 arme una semana de 7 dias con
esa cantidad de descansos, que ninguna baje de dos dias de pesas, que el
cambio entre al momento si no hay nada anotado y el lunes si ya anotaste, y
que la racha no se toque.

`fotos.mjs` entra como si se volviera de Google con una foto y comprueba que
quede guardada incrustada y no como enlace.

`ajustes.mjs` reproduce el caso de elegir un tema, borrar el navegador entero y
volver a entrar con la misma cuenta. Pone un doble de la nube que se queda con
lo que se sube y lo devuelve al bajar.

`humo.mjs` revisa que el portal abra y cierre, que carguen el generador de QR
y la capa de la nube, que las cinco pestañas se abran, que el visor 3D dibuje
y tenga sus 64 ejercicios, que tocar un músculo lo encienda en el atlas, que
la hoja del día traiga lo anotado y quede por delante del calendario, y que
el almacén le siga avisando a ESPEJO. Y que no haya errores de JavaScript ni
peticiones fallidas.

`poses.mjs` abre los 64 ejercicios y mira dos cosas en cada uno: que algo se
mueva entre el principio y el final, y que el cuerpo quede apoyado en el
suelo. Las dos se le escaparon antes a ojo.

Las dos devuelven 0 si todo va bien y 1 si algo falla, así que sirven para un
`git push` con revisión automática.

---

## Cómo correrlo

No hay compilación, ni `npm install`, ni servidor. Es una página estática.

```bash
git clone https://github.com/Joel-Huillca/entrenamiento
cd entrenamiento
python3 -m http.server 8000
# abrir http://localhost:8000
```

Tiene que ser por `http://`, no abriendo el archivo con doble clic: los
módulos 3D se cargan con `fetch` y el navegador los bloquea bajo `file://`.

---

## Qué hay en cada archivo

| Archivo | Qué es |
|---|---|
| `index.html` | La aplicación. Hoy contiene HTML, CSS y JavaScript juntos. |
| `atlas.js` | Malla del atlas muscular (derivada de Z-Anatomy, CC BY-SA). 3,5 MB. |
| `huesos.js` | Malla del esqueleto. 1,3 MB. |
| `shannon.js`, `jackie.js`, `maniqui.js` | Los tres personajes del visor 3D. |
| `rack.jpg` | Textura del soporte de barra. |
| `icon-*.png` | Iconos de la aplicación y para compartir el enlace. |

> **Estado:** `index.html` tiene ~15.600 líneas y está en proceso de dividirse
> en módulos. Ver `ARQUITECTURA.md` para el plan y el porqué.

---

## Cómo está hecho

Sin dependencias de npm. Lo único de terceros es **three.js r160** (MIT),
incluido en el repositorio.

**Dónde viven los datos.** Hay dos capas y conviene entender la diferencia:

- **`localStorage`** es la fuente de verdad mientras usas la app. Todas las
  claves van con el prefijo del perfil: `p.<perfil>.g.<clave>`. Las que son
  del aparato y no de la cuenta (tema, nombre, burbuja) van en `gp.g.<clave>`.
- **Supabase** es la copia. Un proceso llamado *espejo* sube lo que cambió y
  baja lo que falta. Si no hay cuenta, esta capa no existe y la app funciona igual.

**La regla de oro de la sincronización:** primero se sube, después se limpia lo
que sobró. Nunca al revés. Si se invierte, una conexión cortada a mitad de
camino borra un día y no lo vuelve a escribir.

### Base de datos

Nueve tablas en PostgreSQL, todas con RLS activo. El filtro por usuario lo
impone Postgres, no el cliente.

| Tabla | Clave primaria |
|---|---|
| `perfiles` | `id` |
| `dias`, `agua`, `sueno`, `pesos` | `(usuario, fecha)` |
| `series` | `(usuario, fecha, ejercicio)` |
| `comida` | `(usuario, ts)` |
| `ejercicios` | `(usuario, nombre)` |
| `amigos` | solo por RPC, nunca REST directo |

Funciones del servidor: `mi_codigo`, `mis_amigos`, `pedir_amigo`,
`responder_amigo`, `quitar_amigo`, `borrar_mis_datos`.

### Seguridad

- **Ninguna contraseña pasa por este código.** Las maneja Supabase Auth.
- La clave de Supabase que aparece en el HTML es la *publishable key*, pública
  por diseño. Quien protege los datos es RLS, no esa clave.
- La relación de amistad se toca solo por funciones del servidor, para que un
  cliente manipulado no pueda escribir en la tabla que vincula a dos personas.

---

## Convenciones

- **Español en todo:** nombres de variables, funciones, comentarios y commits.
- **Los comentarios explican por qué, no qué.** Si un comentario repite lo que
  dice la línea de abajo, sobra. Si explica una decisión o un error que ya se
  cometió, se queda.
- **Todo lo que se puede agregar se tiene que poder editar y borrar.** Sin
  excepciones: sesión, comida, vasos de agua, entrenamientos, amigos.
- **Nada de pago.** Si hay una opción gratis que funciona, esa es la opción.

## Publicar

Cualquier commit en `main` se publica solo en GitHub Pages, en un par de
minutos. El mismo `index.html` se mantiene en paralelo como artefacto de
Claude; los dos lados tienen que actualizarse juntos o se desincronizan.

## Licencias

Código propio sin licencia definida todavía.
three.js es MIT. El atlas muscular deriva de Z-Anatomy, CC BY-SA.
