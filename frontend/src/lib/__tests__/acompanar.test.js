import { describe, expect, it } from 'vitest';
import { conCalentamiento, seriesCalentamiento } from '../calentamiento';
import { descansoVigente, extenderDescanso, faseDescanso, nuevoDescanso } from '../descanso';
import { discosPorLado } from '../discos';

const ejercicio = (equipo, tipo = 'compuesto') => ({ equipo, tipo });
const resumen = (series) => series.map((s) => [s.peso_kg, s.reps]);

describe('Cuenta del descanso', () => {
  it('baja hasta cero, espera el margen y después cuenta para arriba', () => {
    const { hasta } = nuevoDescanso(75, 0);
    expect(faseDescanso(hasta, 0)).toEqual({ fase: 'descanso', segundos: 75 });
    expect(faseDescanso(hasta, 74_900)).toEqual({ fase: 'descanso', segundos: 1 });
    expect(faseDescanso(hasta, 75_000)).toEqual({ fase: 'listo', segundos: 0 });
    expect(faseDescanso(hasta, 79_999)).toEqual({ fase: 'listo', segundos: 0 });
    expect(faseDescanso(hasta, 80_000)).toEqual({ fase: 'pasado', segundos: 5 });
    expect(faseDescanso(hasta, 150_500)).toEqual({ fase: 'pasado', segundos: 75 });
  });

  it('sumar tiempo extiende el que corre y, si ya terminó, arranca uno nuevo', () => {
    expect(extenderDescanso({ hasta: 75_000, total: 75 }, 15, 10_000)).toEqual({ hasta: 90_000, total: 90 });
    expect(extenderDescanso({ hasta: 75_000, total: 75 }, 15, 100_000)).toEqual({ hasta: 115_000, total: 15 });
  });

  it('al reabrir la app sigue el que está en curso y se descarta el viejo', () => {
    const descanso = { hasta: 75_000, total: 75 };
    expect(descansoVigente(descanso, 30_000)).toBe(descanso);
    expect(descansoVigente(descanso, 75_000 + 11 * 60_000)).toBeNull();
    expect(descansoVigente(undefined)).toBeNull();
  });
});

describe('Calentamiento', () => {
  it('propone la mitad y tres cuartos del peso, en valores cargables', () => {
    expect(resumen(seriesCalentamiento(ejercicio('barra'), 60))).toEqual([[30, 8], [45, 4]]);
    expect(resumen(seriesCalentamiento(ejercicio('mancuerna'), 22.5))).toEqual([[12.5, 8], [17.5, 4]]);
  });

  it('sin peso elegido ocupa el mismo lugar y con muy poco no inventa series', () => {
    expect(resumen(seriesCalentamiento(ejercicio('barra'), null))).toEqual([[null, 8], [null, 4]]);
    expect(resumen(seriesCalentamiento(ejercicio('barra'), 10))).toEqual([[5, 8]]);
    expect(seriesCalentamiento(ejercicio('barra'), 5)).toEqual([]);
  });

  it('lo llevan los compuestos, salvo que el ejercicio diga otra cosa', () => {
    expect(conCalentamiento(ejercicio('barra'))).toBe(true);
    expect(conCalentamiento(ejercicio('polea', 'aislado'))).toBe(false);
    expect(conCalentamiento({ ...ejercicio('barra'), calentamiento: false })).toBe(false);
    expect(conCalentamiento({ ...ejercicio('polea', 'aislado'), calentamiento: true })).toBe(true);
  });
});

describe('Discos por lado', () => {
  it('reparte el peso anotado entre los dos lados', () => {
    expect(discosPorLado(ejercicio('barra'), 60)).toEqual([20, 10]);
    expect(discosPorLado(ejercicio('maquina'), 35)).toEqual([15, 2.5]);
    expect(discosPorLado(ejercicio('barra'), 100)).toEqual([20, 20, 10]);
  });

  it('no aparece sin discos, sin peso o si el peso no se puede armar', () => {
    expect(discosPorLado(ejercicio('mancuerna'), 20)).toBeNull();
    expect(discosPorLado(ejercicio('barra'), null)).toBeNull();
    expect(discosPorLado(ejercicio('barra'), 21)).toBeNull();
  });
});
