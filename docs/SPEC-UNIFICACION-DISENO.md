# Spec: llevar a app-gym el sistema de diseño de app-ahorro

> Para un chat de Claude Code que trabaja en `~/Personal/app-gym`, rama `mobile-nativo` (APK Android con Capacitor).
> Referencia: `~/Personal/app-ahorro` en `main`, versión 2.11.3 (2026-12-10). Escrita el 2026-12-10.

## 0. Cómo usar esta spec

1. **Confirmar la rama base con el usuario.** El clon de app-gym está en `ci/firma-fija` y también existe `feat/carrusel-y-editor-movil`. Lo esperado es partir de `mobile-nativo` actualizado y abrir los PR contra `mobile-nativo`.
2. **Leer el código de referencia de app-ahorro** antes de copiar nada. Las rutas de la sección 4 apuntan a `~/Personal/app-ahorro/frontend/src/`. Para ver el estado de app-gym sin cambiar de rama: `git show mobile-nativo:frontend/src/...`.
3. **Trabajar por etapas** (sección 7). Cada etapa es un PR chico con versión nueva, siguiendo las skills `git-commit` y `git-pr`.
4. **No copiar la identidad de app-ahorro.** Lo que se unifica es la estructura: componentes, navegación, nombres de tokens, cortes de pantalla y comportamiento. Los colores (`--acento` naranja), la marca y las fuentes de app-gym se quedan como están.

## 1. Punto de partida

app-gym nació copiando la base de app-ahorro de fines de octubre (alrededor de la 2.4). Por eso ya comparte mucho:

- **Mismo stack:** React 19, Vite 7, react-router 7, lucide-react, CSS propio en un solo `estilos.css` y sin librería de componentes.
- **Mismos nombres:** `--papel`, `--hoja`, `--tinta`, `--tinta-2`, `--tinta-3`, `--renglon`, `--espacio-1…6`, `.tarjeta`, `.boton`, `.segmentado`, `.renglon`, `Hoja`, `Estado`, `Marco`, `Desplegable` y `Selectores`.
- **Mismo tema:** sistema, claro y oscuro, con `data-theme` aplicado antes de pintar.

Lo que falta es lo que app-ahorro sumó de la 2.5 a la 2.11. Esta spec es, entonces, **un delta**. No hace falta reescribir.

Diferencias concretas que ya se vieron en `mobile-nativo`:

| Tema | app-ahorro (referencia) | app-gym hoy |
|---|---|---|
| Hoja modal | Agarradera para agrandar o cerrar, cabecera fija al desplazar y la página de atrás quieta | `Hoja.jsx` de 33 líneas, sin agarradera ni nada de eso |
| Botón «atrás» de Android | (web, no aplica) | `history.back()` aunque haya una hoja abierta |
| Confirmaciones | Hoja propia | `window.confirm` al restaurar el respaldo (Ajustes) |
| Tema en el celular | Solo íconos (2.11.3) | Ícono y texto (`segmentado__etiqueta`) en Ajustes |
| Botones con aspecto de enlace | Eliminados en la 2.11.1: todo es `boton--chico` o `boton--mini` | `.enlace-boton` en `CalendarioSemana.jsx`, `Entrenar.jsx` y `Hoy.jsx` |
| Radios | `--radio` 14 para tarjetas, más 12, 10 y 9 según la pieza | `--radio` usado 3 veces; el resto, 5 a 20 px sueltos |
| Cortes de pantalla | 640, 880 y 1100, más container queries | 480, 640, 820, 880, 900 y 1100, y `useEsEscritorio` en 1100 |
| Cabecera | `.cabecera` compartida; las secciones con pestañas usan una sola cabecera para todas | Cada página arma la suya y Rutina tiene pestañas propias (`role="tablist"`) |
| Cifras sueltas | Componente `Indicadores` | Cada página las arma a mano (`.cifra-tarjeta`) |
| Filtros en el celular | Botón con resumen y hoja desde abajo (`Filtros`) | No existe |
| Ayuda contextual | `Ayuda` («?» con globo) | No existe |

## 2. Principios (lo que se aprendió en app-ahorro)

1. **Una pieza por concepto.** Si dos pantallas muestran lo mismo, usan el mismo componente: cifras → `Indicadores`, cabeceras → `.cabecera`, modales → `Hoja`, filtros → `Filtros`. Nada se repite en dos lugares de la misma pantalla.
2. **La tarjeta es el único contenedor con fondo.** `.tarjeta` lleva `container-type: inline-size`: lo de adentro se adapta al ancho **de la tarjeta**, no al de la pantalla. Lo angosto se resuelve con `@container`, no con `@media`.
3. **El espacio sale de `gap`, nunca de márgenes sueltos.** Se usa la escala `--espacio-*` y `--separacion-tarjetas`.
4. **Todo lo que se toca es un botón de la app.** Hay `.boton` con sus variantes y `.boton-icono`; no hay enlaces que hagan de botón. Una acción suelta dentro de una tarjeta va del ancho de su texto (`boton--suelto`). Una acción en un renglón usa `boton--mini`.
5. **El celular primero.** Nada se desborda en 360 px:
   - Si un texto no entra, se cambia por un ícono con `aria-label` y `title` (tema, 2.11.3).
   - Si una fila no entra, se reacomoda en grilla con `@container` (Topes, 2.11.2).
   - Las pestañas de una cabecera ocupan todo el ancho en partes iguales.
6. **Sin parpadeos.** Al refrescar o al cambiar un parámetro secundario se mantienen los datos anteriores (`useApi` con `conserva`). El esqueleto aparece solo al cambiar de ruta.
7. **Accesible por defecto:**
   - Íconos con `aria-hidden`.
   - Botones de solo ícono con `aria-label` y `title`.
   - Selectores con `aria-pressed` o `aria-selected`.
   - `:focus-visible` con el color de acento.
   - `prefers-reduced-motion` apaga animaciones.
   - Los estados (`.es-alerta`, `.es-bien`, `.es-aviso`) van al final del CSS para ganarle al color de cada componente.
8. **Simplicidad** (app de uso personal): sin librerías nuevas, sin migraciones de datos y con lo desactivado detrás de un flag (`config/features.js`), no borrado.

## 3. Tokens

### 3.1 Colores: mismos roles, paleta propia

| Rol | app-ahorro | app-gym | Acción |
|---|---|---|---|
| Fondo de la app | `--papel` | `--papel` | — |
| Fondo de tarjeta u hoja | `--hoja` | `--hoja` | — |
| Texto (3 niveles) | `--tinta`, `--tinta-2`, `--tinta-3` | igual | — |
| Bordes y separadores | `--renglon` | igual | — |
| Acento (acciones, selección, foco) | `--birome` y `--birome-suave` | `--acento` y `--acento-suave` | Mantener `--acento` |
| Error o negativo | `--margen` | igual | — |
| Bien | `--verde` y `--verde-suave` | igual | — |
| Aviso | `--ambar` y `--ambar-texto` | igual | — |
| Series de gráficos | `--serie-*` | No hay | Sumar `--serie-*` con nombres del dominio (por ejemplo `--serie-carga`, `--serie-peso` y `--serie-volumen`) y versión oscura. Los gráficos leen esos tokens, no colores sueltos. |
| Sombra | `--sombra` | igual | — |
| Barras de desplazamiento | `--scroll`, `--scroll-activo` | igual | — |

Los colores derivados se hacen con `color-mix(in srgb, var(--color) N%, var(--hoja))`, como `.indicador`. Así funcionan solos en el modo oscuro.

### 3.2 Espacios, radios, alturas y tipografía

- **Espacios:** igual que app-ahorro (`--espacio-1…6` = 4, 8, 12, 16, 24 y 32 px; `--separacion-tarjetas` = 16 px). Revisar los `margin` sueltos de app-gym y pasarlos a `gap`.
- **Radios:** app-ahorro usa 14 (tarjeta), 12 (botón), 11 (input), 10 (botón de ícono), 9 (`boton--mini` y opción de segmentado), 20/18 (hoja) y 999 (pastilla). Para app-gym, **tokenizarlos**: `--radio` 14, `--radio-control` 12, `--radio-chico` 9, `--radio-hoja` 20 y `--radio-pastilla` 999. Después hay que reemplazar los valores sueltos. Es una mejora sobre app-ahorro: está permitida, pero se hace en un solo paso.
- **Alturas táctiles:**
  - `.boton`: 46
  - `boton--chico`: 38
  - `boton--mini`: 30
  - `.boton-icono`: 40×40
  - opción de `.segmentado`: 40 (32 en `--chico`)
  - inputs: 46 con `font-size: 16px`, para que Android no haga zoom
  - `.renglon`: 58
- **Tipografía:**
  - `--f-display` (Bricolage): títulos de cabecera 30 px, de tarjeta 19 px y de hoja 21 px.
  - `--f-texto` (Atkinson): cuerpo 16 px.
  - Montos y cifras: `font-variant-numeric: tabular-nums` y `white-space: nowrap`.

### 3.3 Cortes de pantalla (unificar)

| Corte | Qué pasa |
|---|---|
| `< 640` | La hoja sube desde abajo, con agarradera |
| `≥ 640` | La hoja pasa a diálogo centrado (500 px, `--ancha` más grande) |
| `< 880` / `≥ 880` | Barra inferior / barra lateral de 220 px. Lo usan `.solo-celular`, `.solo-escritorio` y `usePantallaAngosta()` (corte por defecto 880) |
| `≥ 1100` | Escritorio a columnas (`.tablero`, `.lateral`) y página sin scroll general |

En app-gym:

- Eliminar los cortes de 480, 820 y 900. Cada caso pasa al corte más cercano o, si depende del ancho de una tarjeta, a un `@container`.
- Reemplazar `useEsEscritorio` por `usePantallaAngosta(corte)` (ver 4.3), con un solo nombre en toda la app.

## 4. Catálogo de componentes

Las rutas son de `~/Personal/app-ahorro/frontend/src/`. Columnas: qué hace, estado en app-gym y acción.

### 4.1 Marco y navegación

| Componente | Qué hace en app-ahorro | app-gym | Acción |
|---|---|---|---|
| `componentes/Marco.jsx` y CSS `.nav*` (estilos.css, sección «Marco y navegación») | Barra inferior de 5 columnas con el botón principal redondo al centro (`.nav__cargar`, 56 px, levantado). Ajustes se abre desde el engranaje de la cabecera de Inicio en el celular (`solo-escritorio` en el menú). En escritorio, barra lateral con marca, enlaces y pie (tema solo con íconos y cuenta). | Ya es igual (Hoy, Progreso, **Entrenar**, Cuerpo, Rutina; Ajustes desde el engranaje de Hoy). | Mantener. Historial no tiene entrada en el menú: decidir con el usuario si se llega desde Progreso o Hoy con un botón de la cabecera. |
| `.cabecera` (estilos.css, «Cabecera y selector de mes») | Un solo renglón: título o selector a la izquierda, acciones o pestañas a la derecha, `min-height: 48`. En `< 880`, `.segmentado--pestanas` baja a su propio renglón, a todo el ancho y en partes iguales. | Cada página arma la suya, con `cabecera__acciones` y `cabecera__centro`. | Unificar en `.cabecera` con la misma regla de pestañas en el celular. |
| `componentes/CabeceraPlan.jsx` | Una sola cabecera para las tres pestañas de Plan (Resumen, Fijos y Topes). Son `NavLink` con clase `pestana` dentro de `nav.segmentado.segmentado--pestanas`, cada una con ícono y texto. Cada pestaña es una ruta (`/plan/resumen`…), así que el «atrás» y los enlaces funcionan solos. | Rutina tiene pestañas internas con `role="tablist"` y estado local. | Hacer `CabeceraRutina` con las pestañas como rutas (`/rutina/<pestaña>`). Si una sección suma pestañas, sigue el mismo patrón. |
| `componentes/SelectorMes.jsx` | Flechas, nombre del mes como `h1` y «Volver a hoy» cuando no es el actual. | `CalendarioSemana` cumple algo parecido para semanas. | Si app-gym navega por semanas, usar la misma anatomía: flechas `boton-icono`, título y pastilla «Volver a hoy». |

### 4.2 Contenedores y piezas

| Componente | Qué hace | app-gym | Acción |
|---|---|---|---|
| `.tarjeta`, `__cabecera`, `__titulo`, `__extremo` | Único contenedor con fondo, `container-type: inline-size`, `gap: --espacio-3` y padding `16 24`. | Existe, con modificadores propios (`--activa`, `--destacada` y `--hecha`). | Sumar `container-type: inline-size` y revisar que el contenido use `@container` en vez de `@media`. |
| `componentes/Hoja.jsx` y CSS «Hoja modal» | `<dialog>` modal. En el celular sube desde abajo, con **agarradera**: un toque o arrastrar hacia arriba la agranda a toda la pantalla; otro toque la vuelve a su tamaño; arrastrar hacia abajo la achica o la cierra (umbral de 40 px). La agarradera y la cabecera son `sticky` dentro de `.hoja__tope`. Además, `html:has(dialog[open]) { overflow: hidden }`, `overscroll-behavior: contain` y safe area arriba cuando está maximizada. En `≥ 640` es un diálogo centrado sin agarradera. | Versión vieja. | **Reemplazar por la de app-ahorro** (componente y CSS). Sumar el manejo del «atrás» de Android (sección 6). |
| `componentes/Estado.jsx` | Error con «Reintentar», esqueleto (`aria-busy`) o el contenido. | Igual. | Mantener. |
| `estado/useApi.js` | Con `conserva`, no vuelve a «cargando» cuando cambia un parámetro secundario (evita el parpadeo). | Versión sin `conserva`. | Portar `conserva` y usarlo en los selectores que recargan datos (período de Progreso, por ejemplo). |
| `componentes/Indicadores.jsx` y CSS «Indicadores del mes» | Cifras en tarjetitas con ícono. Cada item tiene `clave`, `tono` (en app-ahorro: ingreso, gasto, ahorro, prescindible, neutro o alerta), `icono`, `titulo`, `monto` o `texto`, `parte` y `nota`. Grilla de 2, de 3 con `data-cantidad="3"` y de 4 desde 760 px de contenedor; bajo 440 px se oculta el ícono. Color por `--color` con `color-mix`. | `.cifra-tarjeta` y cifras a mano. | Portarlo. Para app-gym, `texto` en vez de `monto` (por ejemplo «3 sesiones», «82,4 kg» o «+5 kg») y tonos del dominio que usen `--serie-*`. Reemplazar todas las cifras sueltas de Hoy, Progreso, Cuerpo e Historial. |
| `componentes/Ayuda.jsx` y CSS «Ayuda» | Un «?» de 20 px junto a un título; al tocarlo abre un globo (`role="tooltip"`) y se cierra al perder el foco. | No existe. | Portarlo y usarlo para explicar conceptos: doble progresión, semana de descarga o adaptación, RIR, ciclo 4+1. |
| `componentes/Medidor.jsx` | Un valor sobre tres zonas contra un objetivo, con marca y chip «X sobre/bajo el objetivo». | No existe. | Opcional. Sirve para peso o medidas contra una meta, o para el volumen de la semana contra el plan. Solo si el usuario quiere esa métrica. |
| `componentes/Filtros.jsx` (`Filtros`, `GrupoFiltro`) y CSS «Filtros en hoja» | En pantalla angosta, un botón con el resumen de lo elegido y un contador abre una `Hoja` con los grupos de opciones y «Limpiar» / «Listo». Cada vista decide con `usePantallaAngosta` si lo usa o deja los controles a la vista. Lo elegido queda en chips que se quitan con un toque. | No existe. | Usarlo donde haya más de un selector arriba de una lista o un gráfico: Historial, Progreso (ejercicio y período), selector de ejercicios de Rutina. |
| `componentes/Desplegable.jsx` | Campo que despliega su panel **dentro del flujo** (no lo recorta la hoja). Se cierra al tocar afuera y con Escape, sin cerrar también la hoja. | Existe (77 líneas). | Comparar y alinear el manejo de Escape y del foco. |
| `.segmentado` y variantes | Opciones con `aria-pressed`, o pestañas con `aria-selected` / `.active`. Variantes: `--chico` (32 px, para barras de herramientas), `--pestanas` y `--filtro` (fondo de hoja con sombra, la elegida en `--acento-suave`) y `--ancho`. | Existe, más `--tema` y `--desplazable`. | Borrar `--tema`: el tema usa `.segmentado` común **solo con íconos** (ver 5.4). Revisar si `--desplazable` sigue haciendo falta cuando las pestañas son rutas. |
| `componentes/SelectorRitmo.jsx` | Ejemplo de un `segmentado--chico` con `title` explicativo, cuyo valor queda guardado con `useRecordado`. | — | Patrón para elecciones de vista (líneas o barras, 4 u 8 semanas, kg o lb). |
| `.renglones`, `.renglon`, `--boton`, `--abrible` | Lista con separadores. `--abrible`: el renglón tiene su propia acción (la casilla de pago) y tocar el resto lo abre, porque el `::after` del título cubre la fila. En tarjeta angosta (`@container max-width: 479px`) el monto sube al renglón del nombre y el detalle y la barra usan todo el ancho. | Existe, con `--alto`. | Usar `--abrible` en las series o ejercicios que tienen una casilla «hecho» y además se abren. Aplicar la regla de tarjeta angosta a las filas con dato, barra y detalle. |
| `.boton`, `--principal`, `--peligro`, `--chico`, `--mini`, `--suelto`, `--ancho`, `.boton-icono` y `.con-accion` | El único sistema de botones. En oscuro, el texto de `--principal` es oscuro. `.con-accion`: texto con su botón al lado, o abajo si no entra. | Existe sin `--mini`, `--suelto` ni `.con-accion`, y con `.enlace-boton`. | Sumar las tres piezas. **Eliminar `.enlace-boton`** (CalendarioSemana, Entrenar y Hoy) y pasar esas acciones a `boton--chico` o `boton--mini`. |
| Formularios: `.formulario`, `.campo`, inputs | `gap` 18, etiqueta 14 px semibold en `--tinta-2` e inputs de 46 px con borde de 1.5 px que pasa a `--acento` con el foco. | Existe, más `.campos-en-fila`. | Alinear medidas. |
| `.pastilla`, `.chips`, `.importe.es-usd` | Pastilla para marcar un tipo o una unidad sin cambiar el color del texto. | `.pastilla--progresion`, `--descarga` y `--adaptacion`. | Mantener, con colores desde tokens. |
| Avisos (`ProveedorApp`: `avisar`, `.aviso-zona`) | Aviso breve encima de la barra inferior, con `aria-live="polite"`. | Igual. | Mantener; cuidar que no tape `Descanso`. |
| `.tablero`, `__columna`, `__celda` con `--orden` y `--orden-escritorio` | Grilla de escritorio que en el celular se disuelve (`display: contents`) y reordena las celdas por `--orden`. | No existe. | Solo si alguna pantalla tiene dos columnas en escritorio (Hoy, Progreso). En un APK es de baja prioridad. |
| Gráficos (`Grafico.jsx`, `Torta.jsx` y `useAncho`) | SVG propio, ancho por `ResizeObserver` (el texto no se escala), tooltip y proyección punteada. | `Lineas.jsx` con `useAncho`. | Alinear colores con `--serie-*` y el tooltip con el de app-ahorro; no hace falta más. |

### 4.3 Hooks y utilidades

| Archivo | Qué hace | Acción |
|---|---|---|
| `estado/usePantallaAngosta.js` | `useSyncExternalStore` sobre `matchMedia(max-width: corte - 1)`, con corte por defecto 880. | Reemplaza a `useEsEscritorio`. |
| `estado/useRecordado.js` | Guarda una elección de vista en `localStorage`. | Portar; usar prefijo `gym.` en las claves. |
| `estado/useAncho.js` | Ancho de un elemento con `ResizeObserver`. | Ya existe. |
| `estado/tema.js` | `TEMAS` con ícono, `useTema` y `data-theme`. Actualiza `meta[name=theme-color]`. | Ya existe (con StatusBar). |
| `lib/iconos.js` (`ICONOS_UI`) | **Nombres por función**, no por dibujo: `cerrar`, `filtros`, `abajo`, `sube`, `baja`, `claro`, `oscuro`, `sistema`… | Sumar a app-gym los que pidan los componentes portados (`filtros`, `abajo`, `sube` y `baja`). |
| `config/features.js` | Flags para apagar funciones sin borrarlas. | Crear si hace falta apagar algo. |

## 5. Reglas de pantalla

1. **Cabecera:** cada pantalla empieza con `.cabecera`, con título o selector a la izquierda y acciones (`boton-icono`) o pestañas a la derecha. En Hoy va el engranaje de Ajustes (`solo-celular`).
2. **Contenido:** `.contenido` tiene `max-width: 680` en el celular y safe areas arriba y abajo. Ese espacio de abajo es la barra inferior más `--espacio-6` (y lo que ocupe `Descanso` si está visible).
3. **Nada de texto que no entre.** En 360 px de ancho se prueba cada cabecera, segmentado, fila e indicador. Si no entra, hay tres caminos:
   - ícono con `aria-label` y `title`;
   - texto más corto (como «Cupo · $ X de $ Y»);
   - reacomodo con `@container`.
4. **Tema en Ajustes:** `.segmentado` con tres botones de solo ícono (`sistema`, `claro` y `oscuro`), cada uno con `aria-label` y `title` = nombre. El texto de ayuda dice «La primera opción sigue el modo claro u oscuro del dispositivo». Es el mismo selector que el pie de la barra lateral.
5. **Una acción por lugar:** no repetir el mismo dato o botón en dos tarjetas de la misma pantalla.
6. **Ayudas:** los conceptos que el usuario puede no recordar llevan `Ayuda` al lado del título, no párrafos explicativos fijos.

## 6. Específico del APK

1. **«Atrás» de Android con hojas abiertas.** En `main.jsx`, antes de `history.back()`, buscar un `dialog[open]`. Si hay uno, cerrarlo con `.close()`, que dispara `onClose` y vuelve a poner `abierta` en `false`, y no navegar. Si la hoja está maximizada, puede achicarse primero; es opcional y conviene confirmarlo con el usuario.
2. **Sin `window.confirm`.** Reemplazar la confirmación del respaldo en Ajustes por una `Hoja` con texto y dos botones: «Cancelar» y `boton--peligro` «Restaurar».
3. **Agarradera y gestos:**
   - `touch-action: none` en la agarradera.
   - Probar en el teléfono que arrastrar no compita con el scroll de la hoja.
   - Usar `100dvh` para la versión maximizada.
   - `env(safe-area-inset-top)` cuando está maximizada.
4. **StatusBar:** ya se sincroniza con `data-theme`. Al cambiar colores de `--papel`, actualizar también los valores fijos (#141210 y #f2f0ec) en `main.jsx`, `tema.js` e `index.html`.
5. **Teclado virtual:** inputs de 16 px (sin zoom) y `inputmode="decimal"` en pesos y medidas.
6. **Versión de Android:** `frontend/android/app/build.gradle` quedó en `versionName "1.2.0"` / `versionCode 2` mientras la app está en 1.2.1. En cada versión, subir `versionName` igual al `package.json` y `versionCode` en uno, para que Android acepte el APK como actualización.

## 7. Etapas sugeridas (un PR cada una, contra `mobile-nativo`)

| # | PR | Contenido | Versión |
|---|---|---|---|
| 1 | Tokens y cortes | Radios tokenizados, `--serie-*`, cortes a 640, 880 y 1100, `usePantallaAngosta`, `container-type` en `.tarjeta` y `margin` sueltos pasados a `gap`. Sin cambios visibles grandes. | 1.3.x → MINOR |
| 2 | Hoja y «atrás» | `Hoja` con agarradera, página quieta, «atrás» de Android cierra la hoja y confirmación del respaldo en `Hoja`. | PATCH o MINOR |
| 3 | Botones y cabeceras | `boton--mini`, `--suelto` y `.con-accion`; fuera `.enlace-boton`; `.cabecera` unificada; pestañas de Rutina como rutas con `CabeceraRutina`; tema solo con íconos. | MINOR |
| 4 | Indicadores y Ayuda | `Indicadores` reemplaza las cifras sueltas y `Ayuda` en los conceptos del plan de entrenamiento. | MINOR |
| 5 | Filtros y listas | `Filtros` en Historial y Progreso, `useApi` con `conserva`, `useRecordado`, `renglon--abrible` y filas angostas con `@container`. | MINOR |

Cada PR:

- Fila nueva en la tabla de `docs/DESARROLLO.md`.
- Encabezado del README con versión y fecha.
- `package.json` y `build.gradle` actualizados.
- CI «Compilar app-gym.apk» en verde, con `npm test`, `npm run lint` y `npm run cap:sync`.
- Squash con el OK del usuario.

## 8. Criterios de aceptación

- [ ] En 360 × 740 (claro y oscuro) no hay desbordes en ninguna pantalla: cabeceras, segmentados, filas, indicadores y hojas.
- [ ] No quedan `.enlace-boton`, `window.confirm`, cortes de 480, 820 o 900, ni `useEsEscritorio`.
- [ ] Todas las cifras de resumen salen de `Indicadores`; todos los modales, de `Hoja`.
- [ ] Toda sección con pestañas tiene una sola cabecera y las pestañas son rutas.
- [ ] El «atrás» de Android cierra primero la hoja abierta.
- [ ] Cambiar un selector secundario no muestra el esqueleto.
- [ ] Los botones de solo ícono tienen `aria-label` y `title`.
- [ ] Con «reducir movimiento» no hay animaciones.
- [ ] Los colores de app-gym (acento naranja, papel cálido) no cambiaron.
- [ ] Tests, lint y build del APK en verde. El APK nuevo se instala encima del anterior sin borrar datos (misma firma y `versionCode` mayor).

## 9. Fuera de alcance

- Copiar la paleta, la marca, la mascota o las piezas de dominio de app-ahorro (torta de gastos, barra del mes, cupos o cierre de mes).
- Librerías de componentes o de estado nuevas.
- Cambiar el modelo de datos de IndexedDB o el formato del respaldo.
- Tocar la rama `main` (web) de app-gym. Si después se quiere lo mismo ahí, va en otra tanda.
