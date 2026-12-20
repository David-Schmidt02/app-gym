import { pasoDe } from '../local/equipos';
import { redondear } from '../local/progresion';
import { parsearNumero } from './formato';

const ESCALONES = [
  { parte: 0.5, reps: 8 },
  { parte: 0.75, reps: 4 },
];

/** Series livianas antes del peso de trabajo, en valores que se pueden cargar; con poco peso quedan menos o ninguna. */
export function seriesCalentamiento(ejercicio, peso) {
  if (ejercicio.tipo !== 'compuesto' || !peso) return [];
  return ESCALONES.map(({ parte, reps }) => ({ peso_kg: redondear(peso * parte, pasoDe(ejercicio)), reps })).filter(
    (s, i, todas) => s.peso_kg > 0 && s.peso_kg < peso && s.peso_kg !== todas[i - 1]?.peso_kg,
  );
}

/** Calentamiento por id de ejercicio: solo el primer compuesto de cada grupo muscular que todavía no trabajó hoy. */
export function calentamientosDelDia(lugares) {
  const empezado = ({ filas, previos }) => previos.length > 0 || filas.some((f) => f.hecha);
  const calientes = new Set(lugares.filter(empezado).map(({ actual }) => actual.ejercicio.grupo));
  const porEjercicio = {};
  for (const { actual, filas } of lugares) {
    const { ejercicio } = actual;
    if (ejercicio.tipo !== 'compuesto' || calientes.has(ejercicio.grupo)) continue;
    calientes.add(ejercicio.grupo);
    porEjercicio[ejercicio.id] = seriesCalentamiento(ejercicio, parsearNumero(filas[0]?.peso));
  }
  return porEjercicio;
}
