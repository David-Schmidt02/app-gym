# Gym · desarrollo (Android)

> **Versión** 1.9.1 · **Última actualización** 2026-12-19

La presentación y las capturas están en el [README](../README.md). Esta rama (`mobile-nativo`) es la app Android local-first; la versión web con backend está en [`main`](https://github.com/David-Schmidt02/app-gym/blob/main/docs/DESARROLLO.md).

## Stack

| Parte | Tecnología |
|---|---|
| App móvil | Android nativo con Capacitor 8 |
| Frontend | React 19 + Vite, CSS propio, tipografías locales embebidas (`@fontsource`) |
| Persistencia | IndexedDB del dispositivo (sin servidor, 100 % offline) |
| Testing | Vitest + fake-indexeddb para la suite del motor local |
| CI / Build | GitHub Actions compila `app-gym.apk` en cada push y en cada PR a `mobile-nativo` |

## Desarrollo local

```bash
cd frontend
npm install
npm run dev      # Servidor de desarrollo en http://localhost:5173
npm test         # Pruebas unitarias del motor local en Vitest
npm run lint     # Validación de código con ESLint
npm run cap:sync # Compila la web y sincroniza los assets con Android
```

En el navegador la app usa el IndexedDB de la pestaña: para empezar de cero, borrar los datos del sitio. Al primer inicio se cargan solas las rutinas y el banco de ejercicios.

## La lógica de entrenamiento

**Doble progresión** (`frontend/src/local/progresion.js`). Cada ejercicio tiene un rango de reps (6–10 en compuestos, 10–15 en aislados) y un equipo (`frontend/src/local/equipos.js`), que dice qué número se anota y de a cuánto sube:

| Equipo | Qué se anota | Paso |
|---|---|---|
| Barra | Los discos de los dos lados, sin la barra | 5 kg (2,5 por lado) |
| Mancuerna | Una mancuerna | 2,5 kg (1,25 por lado) |
| Polea | Las tablitas | 5 kg (una tablita) |
| Máquina | El total | 5 kg (2,5 por lado) |

La progresión:

| Situación (última sesión fuera de descargas, con su peso más alto) | Sugerencia |
|---|---|
| Sin registros | Elegir un peso para llegar al tope dejando 2–3 reps en reserva (3–4 en adaptación) |
| Llegaste al tope del rango en todas las series | Subir un paso del equipo y volver al piso del rango |
| No llegaste | Mismo peso, sumar una rep |
| Las dos últimas sesiones con el mismo peso sumaron menos reps que la anterior | Bajar 10 % y volver a construir |
| Semana de descarga | La mitad de las series y 15 % menos de peso |

Las bajadas (descarga y estancamiento) van al valor cargable más cercano con el paso del equipo y bajan al menos un escalón: con barra, 85 % de 40 kg da 35. Los ejercicios guardados antes de la 1.5.0 (con `incremento_kg`) se pasan solos a `equipo` al abrir la app o al restaurar un respaldo viejo, según el nombre; los de peso corporal (dominadas, fondos, elevación de piernas colgado y rueda abdominal) quedan archivados.

**Reemplazos del día** (`frontend/src/lib/reemplazos.js`). Viven en el borrador del entrenamiento, no en la rutina: cada lugar del día recuerda qué ejercicios pasaron por él. Al terminar, cada serie se guarda con el ejercicio que se hizo, así cada uno mantiene su propio historial y progresión.

**Descanso** (`frontend/src/lib/descanso.js` y `avisos.js`). Es uno solo (`frontend/src/estado/ProveedorDescanso.jsx`): se ve en todas las pestañas, tocarlo fuera de Entrenar lleva de vuelta, y sigue al cerrar la app. Si nadie lo cierra, se va solo a los 10 minutos de terminar. Al arrancar se programa una notificación para un segundo después del final: con la app a la vista, la pantalla la cancela y vibra; con el teléfono bloqueado, suena. El permiso se pide una sola vez, al marcar la primera serie; si se rechaza, queda la cuenta en pantalla. A los 5 segundos del cero la cuenta sigue para arriba, en ámbar.

**Navegación.** Lo que se abre encima de una pantalla (hojas, desplegables, tarjetas dadas vuelta) se registra con `useAtras`, y el «atrás» de Android cierra lo último antes de cambiar de pantalla (`frontend/src/lib/atras.js`). Un entrenamiento está en curso si tiene al menos una serie o un calentamiento marcado hoy (`borradores.enCurso`, en `frontend/src/lib/borradores.js`). Filtros y pestañas usan `useRecordado`: duran mientras la app está abierta. En el celular se pasa de sección deslizando (`useDeslizar`); lo que ya usa el gesto horizontal, como las ruedas de peso, los carruseles y los gráficos, lo conserva.

**Calentamiento y discos** (`calentamiento.js` y `discos.js`, en `frontend/src/lib/`). Cada ejercicio guarda si lleva calentamiento (`calentamiento`; sin el campo, lo llevan los compuestos) y se cambia desde la tarjeta o desde su edición. Propone 50 % × 8 y 75 % × 4 del peso de la primera serie, en valores cargables. Esas series se marcan pero no se guardan ni cuentan para la progresión. Los discos por lado salen del peso anotado, que en barra no incluye la barra.

**Ciclo** (`frontend/src/local/ciclo.js`). Semana 0 de adaptación y después bloques de 5 semanas: 4 de progresión y la 5.ª de descarga. Cada lunes avanza una semana. Cada entrenamiento guarda el tipo de semana de su fecha; las descargas no cuentan para la progresión.

**Rutinas de arranque** (`frontend/src/local/semillas.js`, se cargan automáticamente al primer inicio): Fase 1 de 2 días (cuerpo completo A/B, activa), Fase 2 de 3 días (A/B/C) y Fase 3 de 4 días (Torso/Pierna). El progreso es por ejercicio, así que al cambiar de rutina cada uno sigue desde donde quedó.

## Compilación del APK

Cada push y cada PR a `mobile-nativo` dispara `.github/workflows/apk.yml`, que:

1. Instala dependencias y corre la suite de pruebas unitarias y lint.
2. Compila el frontend estático y sincroniza Capacitor.
3. Compila el APK con Gradle usando Java 21 y Android SDK, firmado con la clave fija del proyecto, y verifica la huella de la firma.
4. Publica **`app-gym.apk`** como artefacto en la pestaña **Actions**, para bajarlo directo al teléfono.

**Firma.** Android solo instala una versión nueva encima de la anterior si las dos tienen la misma firma; si no, hay que desinstalar y se borran los datos. Por eso el CI firma siempre con la misma clave, guardada en los secrets del repo (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`) y fuera de git, y falla si falta o si el APK sale con otra huella (SHA-256 `6b:82:0f:6c:…:9c:37`). `versionName` y `versionCode` salen de `package.json`, así cada versión cuenta como actualización. Un build local sin `ANDROID_KEYSTORE_PATH` se firma con la clave de debug de la máquina y no se instala encima del APK del CI.

La rama está protegida: no se puede borrar ni forzar, y los cambios entran por PR con squash y solo si `Compilar app-gym.apk` pasa en verde.

## Estructura

```
frontend/
  src/local/        motor local: base IndexedDB, progresión, ciclo, agenda, semillas y router
  src/paginas/      Hoy, Entrenar, Progreso, Cuerpo, Rutina, Historial y Ajustes
  src/componentes/  calendario semanal, gráfico de líneas, selectores, descanso entre series
  android/          proyecto nativo generado por Capacitor
docs/capturas/      capturas del README
```

`src/local/router.js` responde con la misma forma que la API REST de la versión web, así las pantallas son las mismas en las dos ramas.

## Historial de versiones

| Versión | Fecha | Cambios |
|---|---|---|
| 1.9.1 | 2026-12-19 | Capturas del README actualizadas a la interfaz de la 1.9.0. Sin cambios en la app. |
| 1.9.0 | 2026-12-19 | Hoy junta ciclo y semana; cada día se abre en una hoja y restaurar se puede deshacer. Rutina se elige de un selector y muestra un día por vez. El botón central vuelve al entrenamiento empezado. Se cambia de sección deslizando. «Atrás» en Android cierra lo abierto. Cada pantalla recuerda sus filtros. |
| 1.8.0 | 2026-12-19 | Rutina → Ejercicios muestra el banco en un carrusel por grupo muscular, con el dedo o con flechas. En Hoy, la tarjeta se da vuelta para entrenar otro día de la rutina, con la última vez de cada uno. Cuerpo, Progreso y Rutina, más limpios. Con una hoja abierta, la página de atrás no se desplaza. |
| 1.7.0 | 2026-12-19 | Entrenar acompaña más: notificación de fin del descanso con la pantalla bloqueada, cuenta para arriba en ámbar si la serie se demora, pantalla encendida, calentamiento por ejercicio y discos por lado. El descanso sigue al cerrar la app. Permisos nuevos: notificaciones, vibración y alarma exacta. |
| 1.6.0 | 2026-12-19 | Entrenar permite reemplazar un ejercicio por otro del mismo grupo muscular, solo por ese día: la tarjeta gira, se conservan las series hechas y el otro toma las que faltan, con su propia sugerencia. El banco suma «Peso muerto rumano con mancuernas», también en las apps instaladas. |
| 1.5.1 | 2026-12-10 | El carrusel de peso (Entrenar y corrección de entrenamientos) avanza con el paso del equipo del ejercicio: 5 kg, o 2,5 en mancuerna. Desde un peso viejo fuera de esa escala, el carrusel y la sugerencia de subir van al siguiente valor cargable. `mobile-nativo` pasa a ser la rama por defecto del repo: los enlaces del README a la versión web apuntan a `main` (`/tree/main`). |
| 1.5.0 | 2026-12-10 | Cada ejercicio dice con qué se hace (barra, mancuerna, polea o máquina) y eso fija de a cuánto sube: 5 kg, o 2,5 en mancuerna. Reemplaza al incremento editable. La descarga y el ajuste por estancamiento redondean al valor cargable más cercano y bajan al menos un escalón. Los ejercicios existentes se migran solos según el nombre (también al restaurar un respaldo viejo) y los de peso corporal quedan archivados. Progreso elige el ejercicio con chips de los ya entrenados, en el orden del desplegable, y el mismo filtro por grupo muscular que Rutina → Ejercicios (`FiltroGrupos`). Progreso e Historial se cambian con pestañas como las de Rutina, que son rutas (`PestanasProgreso`); en el celular, las pestañas de una sección van en su propio renglón a todo el ancho. Progreso, Historial, Cuerpo y Rutina ya no muestran el título de la sección (queda solo para lectores de pantalla): la cabecera son las pestañas o la acción. En escritorio, las tarjetas de una misma fila de Hoy y de Ajustes terminan a la misma altura, y la guía del peso sugerido va abajo a todo el ancho. |
| 1.4.0 | 2026-12-10 | Primera etapa de la unificación con el sistema de diseño de app-ahorro (`docs/SPEC-UNIFICACION-DISENO.md`): radios en tokens (`--radio`, `--radio-control`, `--radio-chico`, `--radio-etiqueta`, `--radio-hoja` y `--radio-pastilla`), colores de los gráficos en `--serie-carga`, `--serie-rm` y `--serie-cuerpo`, cortes de pantalla solo en 640, 880 y 1100 (lo que dependía del ancho de una tarjeta o de la hoja pasa a `@container`), `usePantallaAngosta` en lugar de `useEsEscritorio` y márgenes sueltos pasados a `gap`. En Ajustes, los botones del ciclo («Bloque nuevo» y «A adaptación») y los del respaldo («Exportar JSON» y «Restaurar JSON») quedan de a dos en una fila (`botonera--pareja`); en tarjetas angostas pierden el ícono. |
| 1.3.1 | 2026-10-29 | El APK se firma siempre con la misma clave (secrets del repo) y el CI verifica la huella, así cada versión se instala como actualización sin desinstalar ni perder los datos. `versionName` y `versionCode` salen de `package.json`. Al pasar de un APK anterior a este hay que desinstalar una única vez: exportar el respaldo antes y restaurarlo después. |
| 1.3.0 | 2026-10-28 | Carrusel numérico sin teclado para pesos y reps (Entrenar, corrección de entrenamientos y rango e incremento de cada ejercicio): se desliza en horizontal o se tocan los valores vecinos. El buscador de ejercicios ya no abre el teclado solo en pantallas táctiles, y el editor de rutinas no se ensancha más que la pantalla al abrir «Agregar ejercicio». |
| 1.2.1 | 2026-10-28 | Repositorio público con licencia MIT: README de presentación con capturas, este documento de desarrollo, la rama `mobile-nativo` protegida (solo PR con squash y el APK compilando en verde) y sin el CI heredado del backend, que ya no existe en esta rama. |
| 1.2.0 | 2026-10-28 | Versión móvil nativa para Android (Capacitor): 100 % Local-First en IndexedDB sin backend ni servidor, funcionamiento offline, fuentes embebidas, respaldo y restauración en JSON y compilación automática de APK en GitHub Actions. |
| 1.1.0 | 2026-10-28 | Diseño horizontal de dos columnas en escritorio, selectores desplegables propios, iconografía anatómica por grupo muscular y agenda semanal fija con descanso configurable y postergación inteligente en cascada. |
| 1.0.0 | 2026-10-26 | Primera versión: banco de ejercicios por grupo muscular, rutinas de 2, 3 y 4 días, entrenamiento con «la vez pasada» y sugerencia de peso (doble progresión), ciclo de adaptación + bloques de 4 semanas de progresión y 1 de descarga, descanso entre series, historial editable, curva de progreso por ejercicio, y peso corporal y medidas. |
