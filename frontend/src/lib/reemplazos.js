import { kg } from './formato';

/**
 * Reemplazos del día dentro del borrador de un entrenamiento.
 * `cambios[idOriginal] = { ids, series }`: `ids` son los ejercicios que pasaron por ese lugar de la rutina,
 * el último es el que se está haciendo y los anteriores quedan solo si tienen series hechas.
 */

export function filasIniciales(item, cantidad = item.sugerencia.series) {
  const peso = item.sugerencia.peso_kg ?? item.ultima_vez?.series.at(-1)?.peso_kg;
  return Array.from({ length: cantidad }, () => ({ peso: peso === undefined || peso === null ? '' : kg(peso), reps: '', hecha: false }));
}

const opcionesDe = (item) => [item, ...item.reemplazos];

/** Los ejercicios del lugar, sin los que ya no están disponibles; si falta el actual, vuelve el original. */
export function idsDelLugar(estado, item) {
  const original = item.ejercicio.id;
  const guardados = estado.cambios?.[original]?.ids ?? [original];
  const ids = guardados.filter((id) => opcionesDe(item).some((o) => o.ejercicio.id === id));
  return ids.at(-1) === guardados.at(-1) ? ids : [...ids.filter((id) => id !== original), original];
}

/** Lo que se muestra en un lugar de la rutina: el ejercicio actual, sus filas y lo ya hecho con otros. */
export function lugarDe(estado, item) {
  const ids = idsDelLugar(estado, item);
  const buscar = (id) => opcionesDe(item).find((o) => o.ejercicio.id === id);
  const hechasDe = (id) => (estado.filas[id] ?? []).filter((f) => f.hecha);
  const elegido = buscar(ids.at(-1));
  const esReemplazo = elegido !== item;
  // Un reemplazo hace las series que faltaban, no todas las del original
  const series = estado.cambios?.[item.ejercicio.id]?.series;
  return {
    actual: esReemplazo && series ? { ...elegido, sugerencia: { ...elegido.sugerencia, series } } : elegido,
    esReemplazo,
    filas: estado.filas[elegido.ejercicio.id] ?? [],
    previos: ids.slice(0, -1).map((id) => ({ ejercicio: buscar(id).ejercicio, filas: hechasDe(id) })),
  };
}

/** Lo que se puede elegir en un lugar: ni el actual, ni archivados, ni lo que ya se usa en otro lugar del día. */
export function opcionesDelLugar(estado, items, item) {
  const { actual } = lugarDe(estado, item);
  const enOtros = new Set(items.filter((otro) => otro !== item).flatMap((otro) => idsDelLugar(estado, otro)));
  return opcionesDe(item).filter(
    (o) => o.ejercicio.id !== actual.ejercicio.id && !enOtros.has(o.ejercicio.id) && (o === item || !o.ejercicio.archivado),
  );
}

/** Cambia el ejercicio de un lugar: conserva las series hechas y el elegido toma las que faltan. */
export function reemplazar(estado, item, elegido) {
  const original = item.ejercicio.id;
  const id = elegido.ejercicio.id;
  const pendientes = lugarDe(estado, item).filas.filter((f) => !f.hecha).length;
  const propias = estado.filas[id] ?? [];
  const porHacer = [...propias.filter((f) => !f.hecha), ...filasIniciales(elegido, pendientes)].slice(0, pendientes);
  const filas = [...propias.filter((f) => f.hecha), ...porHacer];

  const conSeries = idsDelLugar(estado, item).filter((otro) => otro !== id && estado.filas[otro]?.some((f) => f.hecha));
  return {
    ...estado,
    filas: { ...estado.filas, [id]: filas },
    cambios: { ...estado.cambios, [original]: { ids: [...conSeries, id], series: filas.length } },
  };
}
