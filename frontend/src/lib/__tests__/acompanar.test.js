import { describe, expect, it } from 'vitest';
import { calentamientosDelDia, seriesCalentamiento } from '../calentamiento';
import { descansoVigente, extenderDescanso, faseDescanso, nuevoDescanso } from '../descanso';
import { discosPorLado } from '../discos';

const ejercicio = (id, equipo, tipo = 'compuesto', grupo = 'pecho') => ({ id, equipo, tipo, grupo });
const lugar = (ej, { peso = '60', hechas = 0, previos = [] } = {}) => ({
  actual: { ejercicio: ej },
  filas: [0, 1, 2].map((i) => ({ peso, reps: '8', hecha: i < hechas })),
  previos,
});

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
    expect(seriesCalentamiento(ejercicio(1, 'barra'), 60)).toEqual([{ peso_kg: 30, reps: 8 }, { peso_kg: 45, reps: 4 }]);
    expect(seriesCalentamiento(ejercicio(1, 'mancuerna'), 22.5)).toEqual([{ peso_kg: 12.5, reps: 8 }, { peso_kg: 17.5, reps: 4 }]);
  });

  it('con poco peso, sin peso o en un aislado no inventa series', () => {
    expect(seriesCalentamiento(ejercicio(1, 'barra'), 10)).toEqual([{ peso_kg: 5, reps: 8 }]);
    expect(seriesCalentamiento(ejercicio(1, 'barra'), 5)).toEqual([]);
    expect(seriesCalentamiento(ejercicio(1, 'barra'), null)).toEqual([]);
    expect(seriesCalentamiento(ejercicio(1, 'polea', 'aislado'), 40)).toEqual([]);
  });

  it('solo en el primer compuesto de cada grupo, hasta que el grupo empieza a trabajar', () => {
    const banca = ejercicio(1, 'barra');
    const inclinado = ejercicio(2, 'mancuerna');
    const sentadilla = ejercicio(3, 'barra', 'compuesto', 'cuadriceps');
    expect(Object.keys(calentamientosDelDia([lugar(banca), lugar(inclinado), lugar(sentadilla)]))).toEqual(['1', '3']);
    expect(Object.keys(calentamientosDelDia([lugar(banca), lugar(inclinado, { hechas: 1 }), lugar(sentadilla)]))).toEqual(['3']);
    expect(calentamientosDelDia([lugar(banca, { previos: [{}] })])).toEqual({});
  });
});

describe('Discos por lado', () => {
  it('reparte el peso anotado entre los dos lados', () => {
    expect(discosPorLado(ejercicio(1, 'barra'), 60)).toEqual([20, 10]);
    expect(discosPorLado(ejercicio(1, 'maquina'), 35)).toEqual([15, 2.5]);
    expect(discosPorLado(ejercicio(1, 'barra'), 100)).toEqual([20, 20, 10]);
  });

  it('no aparece sin discos, sin peso o si el peso no se puede armar', () => {
    expect(discosPorLado(ejercicio(1, 'mancuerna'), 20)).toBeNull();
    expect(discosPorLado(ejercicio(1, 'barra'), null)).toBeNull();
    expect(discosPorLado(ejercicio(1, 'barra'), 21)).toBeNull();
  });
});
