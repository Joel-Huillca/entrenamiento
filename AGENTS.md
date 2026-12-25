# AGENTS.md

**Este archivo es para una IA, no para una persona.** Si eres un agente de
código, léelo entero antes de tocar nada: te ahorra horas y evita que repitas
errores que ya costaron caro. La versión para humanos es `MANUAL.md`; este es
el resumen operativo con lo que necesitas para trabajar sin romper nada.

Proyecto: **Joel Huillca · Entrenamiento** — app web de entrenamiento con visor
3D, atlas muscular, comida, agua, sueño, rachas y amigos.
Idioma de todo (código, comentarios, commits, interfaz): **español**.

---

## Arranque

```bash
python3 -m http.server 8744     # y abrir http://localhost:8744
```

No hay build, ni bundler, ni framework, ni TypeScript, ni `npm run dev`. Son
módulos ES nativos que el navegador carga directo. **No agregues un paso de
compilación**: es una decisión del proyecto, no una carencia.

Para las pruebas:

```bash
npm install playwright@1.63.0   # la version exacta importa (chromium 1243)
node pruebas/humo.mjs
```

## Comandos que vas a necesitar

| Para | Comando |
|---|---|
| Servir la app | `python3 -m http.server 8744` |
| Prueba general | `node pruebas/humo.mjs` |
| Vigilar la arquitectura | `node pruebas/modulos.mjs` |
| XSS y secretos | `node pruebas/seguridad.mjs` |
| Las 66 poses 3D | `node pruebas/poses.mjs` |
| Subir la versión | `node herramientas/version.mjs` |
| Ver qué versión trajo cada commit | `node herramientas/version.mjs --historial` |
| Regenerar el manual web | `node herramientas/manual-web.mjs` |

Revisar sintaxis de un módulo: `cp js/x.js /tmp/c.mjs && node --check /tmp/c.mjs`.
`node --check js/x.js` **no** lo parsea como módulo y da un falso error.

---

## Reglas que no se rompen

1. **Las capas van en una sola dirección.** `datos/` ← `nucleo/` ← `ui/ motor3d/ pwa/` ← `pantallas/` ← `app.js`. Una capa de abajo nunca importa ni llama a una de arriba. Cuando necesita avisar algo, publica un evento (`nucleo/eventos.js`) o expone un registro de oyentes (`almacen.alGuardar`). `pruebas/modulos.mjs` falla si lo rompes.
2. **Todo lo que se agrega se puede editar y borrar.** Sin excepciones.
3. **Se publica en los dos lados a la vez**: GitHub Pages y el artefacto de Claude. Publicar en uno solo los desincroniza.
4. **Sube la versión** (`node herramientas/version.mjs`) en el mismo commit en que cambies `js/`, `css/`, `index.html`, `sw.js` o el manifest. Un workflow falla el push si no lo haces.
5. **Comentarios breves, de una o dos líneas, que digan por qué.** El código tiene que poder leerlo otra persona u otra IA sin el contexto de quien lo escribió. No comentes lo obvio; comenta la decisión.
6. **Nada de dinero.** Si hay una opción gratis que funciona, esa.
7. **Texto escrito por una persona que va a parar dentro de HTML pasa por `esc()`** (`js/ui/escapa.js`). Mejor todavía: usa `textContent`.
8. **Verifica mirando, no suponiendo.** Si el cambio es visual, saca capturas y compara píxeles. Si es de tiempo, mide. Después de escribir una prueba, vuelve a meter el error a propósito y confirma que falla.

## Lo que nunca entra a git

El repositorio es **público**. Nunca commitees: respaldos de la base
(`respaldos/`, llevan datos de otras personas), llaves de firma (`*.keystore`,
`*.jks`, `*.p12`, `twa-manifest.json`), ni ninguna clave que empiece con
`sb_secret_`. La clave publicable de Supabase que está en `js/nucleo/nube.js`
**sí** va ahí: está pensada para ser pública y lo que protege los datos es RLS.

---

## Mapa para ubicarte rápido

| Quiero tocar… | Está en |
|---|---|
| Una pantalla | `js/pantallas/<nombre>.js` (una por pestaña) |
| Guardado local, cajones por cuenta, cerrar sesión | `js/nucleo/almacen.js` |
| Sincronización con la nube | `js/nucleo/espejo.js` |
| Llamadas a Supabase | `js/nucleo/nube.js` |
| El atlas 3D (músculos, materiales, escáner) | `js/motor3d/visor.js` |
| El muñeco que hace el ejercicio | `js/motor3d/escena.js` |
| Ejercicios, músculos, alimentos | `js/datos/` |
| El portal de sesión y los primeros pasos | `js/entrada.js` (script clásico, no módulo) |
| Estilos de una pantalla | `css/<modulo>.css`; lo de monitor en `css/escritorio.css` |

`js/entrada.js` es script clásico **a propósito**: corre durante el parseo, que
es lo único suficientemente temprano para pintar el tema sin parpadeo y para
capturar `beforeinstallprompt`.

---

## La base de datos

Supabase (Postgres), proyecto `mnhygtipqbvkjzmgwksz`. Nueve tablas; todo cuelga
de `perfiles`, cuyo `id` es el de `auth.users`. Las demás apuntan con `usuario`.

- Las nueve tienen **RLS encendido**. La base filtra por `auth.uid()`.
- `perfiles` solo lo lee su dueño. Lo de los amigos llega por `mis_amigos()`.
- La llave `usuario + fecha` evita duplicados al subir dos veces el mismo día.
- Seis funciones forman el API: `mis_amigos`, `mi_codigo`, `pedir_amigo`,
  `responder_amigo`, `quitar_amigo`, `borrar_mis_datos`. Solo las puede llamar
  quien entró.
- Si tocas la base, **deja el SQL en `sql/`** numerado. El servidor no es
  documentación.

---

## Trampas verificadas (no las redescubras)

- **Los módulos ES no dejan reasignar lo importado.** Si un `try` lo envuelve, el error se traga y no pasa nada visible. Por eso `ONB` se rellena en vez de reemplazarse y hay funciones `pon…()`.
- **Un `pintaX()` llamado N veces engancha N veces.** Los bloques que enganchan eventos van en un IIFE de módulo que expone `pinta()`.
- **Mezcla aditiva no pinta nada sobre fondo claro.** Para efectos de luz en el visor: color sólido y `toneMapped:false`.
- **Fundir las 706 mallas cuesta ~540 ms.** No refundas al encender músculos: suéltalas encima de la fundida, ganan por ir después (con `polygonOffset`).
- **`touch-action` se declara sobre el lienzo (`.a3cv`), no sobre su caja.** El visor se muda entre dos pantallas.
- **El service worker viejo manda hasta que la app se cierre.** Por eso existe la barra de "Actualizar". No recargues en `controllerchange` sin comprobar que la persona lo pidió: el worker hace `clients.claim()` y también toma el mando en la primera visita.
- **Postgres concede EXECUTE a PUBLIC al crear una función.** Quitárselo a `anon` no hace nada; hay que quitárselo a PUBLIC (`=X/postgres` en `proacl`).
- **Un `transform` en un padre rompe `position:fixed` adentro.** El diseño de dos columnas se centra con margen.
- **Los scripts de prueba viven en `pruebas/`**, no en `/tmp`: fuera del repositorio `import 'playwright'` no resuelve.
- **El entorno de pruebas pinta por software.** No midas fps ahí; mide costo de CPU por cuadro.
- **La protección contra contraseñas filtradas de Supabase es del plan Pro.** No la busques: no se puede encender gratis. La política quedó en mínimo 12 caracteres sin exigir tipos de carácter, siguiendo NIST SP 800-63B.
- **No enciendas "Confirmar correo electrónico" en Supabase.** El límite de envío del proyecto es de 2 correos por hora: el tercero que se registre en una hora queda fuera. Primero hay que configurar un SMTP propio.
- **El repositorio es público a propósito.** Privado no esconde nada (una app web entrega su código a cada navegador) y además apagaría GitHub Pages, que en el plan gratis solo publica desde repositorios públicos.

---

## Dónde está todo

- Código: https://github.com/Joel-Huillca/entrenamiento (público, rama `main`)
- App: https://joel-huillca.github.io/entrenamiento/
- Artefacto de la app: https://claude.ai/artifact/9nAk3w7R6xqbQdcBk8FSTo
- Base: Supabase, proyecto `mnhygtipqbvkjzmgwksz`
- Detalle completo: `MANUAL.md` · historia y decisiones: `ARQUITECTURA.md`
- Datos estructurados de este proyecto: `proyecto.json`
