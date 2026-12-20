import { pasoDe } from '../local/equipos';
import { redondear } from '../local/progresion';

const ESCALONES = [
  { parte: 0.5, reps: 8 },
  { parte: 0.75, reps: 4 },
];

/** Cada ejercicio dice si lleva calentamiento; mientras no se elija, solo los compuestos. */
export const conCalentamiento = (ejercicio) => ejercicio.calentamiento ?? ejercicio.tipo === 'compuesto';

/**
 * Series livianas antes del peso de trabajo, en valores que se pueden cargar; con poco peso quedan menos o ninguna.
 * Sin peso elegido van igual, con `peso_kg` en null, para que la tarjeta no cambie de alto.
 */
export function seriesCalentamiento(ejercicio, peso) {
  if (!peso) return ESCALONES.map((e) => ({ ...e, peso_kg: null }));
  return ESCALONES.map((e) => ({ ...e, peso_kg: redondear(peso * e.parte, pasoDe(ejercicio)) })).filter(
    (s, i, todas) => s.peso_kg > 0 && s.peso_kg < peso && s.peso_kg !== todas[i - 1]?.peso_kg,
  );
}
