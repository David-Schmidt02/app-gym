import { hoyIso } from './formato';

const CLAVE = 'gym.borradores';

const empezado = (b) =>
  Object.values(b.filas ?? {}).some((filas) => filas.some((f) => f.hecha)) || Object.values(b.calentamiento ?? {}).some((hechas) => hechas.length > 0);

/**
 * Los entrenamientos en curso viven en el teléfono hasta terminarlos, uno por día de la rutina:
 * si se cierra la app o se mira otro día, cada uno sigue donde estaba. Los de otra fecha se descartan.
 */
export const borradores = {
  todos: () => {
    try {
      const guardados = JSON.parse(localStorage.getItem(CLAVE)) ?? {};
      return Object.fromEntries(Object.entries(guardados).filter(([, b]) => b.fecha === hoyIso()));
    } catch {
      return {};
    }
  },
  leer: (clave) => borradores.todos()[clave] ?? null,
  guardar: (clave, valor) => {
    const { [clave]: _, ...todos } = borradores.todos();
    // El último que se tocó queda al final
    if (valor) todos[clave] = valor;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(todos));
    } catch {
      // Sin storage el borrador dura lo que la pantalla
    }
  },
  /** El último entrenamiento con algo marcado: { planId, dia } o null. Abrir un día sin marcar nada no cuenta. */
  enCurso: () => {
    const clave = Object.entries(borradores.todos()).findLast(([, b]) => empezado(b))?.[0];
    if (!clave) return null;
    const [planId, dia] = clave.split(':').map(Number);
    return { planId, dia };
  },
};
