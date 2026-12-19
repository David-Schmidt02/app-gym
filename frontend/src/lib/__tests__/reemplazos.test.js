import { describe, expect, it } from 'vitest';
import { filasIniciales, idsDelLugar, lugarDe, opcionesDelLugar, reemplazar } from '../reemplazos';

const item = (id, peso_kg, reemplazos = [], archivado = false) => ({
  ejercicio: { id, nombre: `Ejercicio ${id}`, archivado },
  ultima_vez: null,
  sugerencia: { series: 3, peso_kg },
  reemplazos,
});

const rumano = item(10, 15);
const hip = item(11, 40);
const viejo = item(12, 20, [], true);
const curl = item(1, 35, [rumano, hip, viejo]);
const peso = item(2, 60, [rumano, hip, viejo]);
const items = [curl, peso];

const nuevo = () => ({ filas: { 1: filasIniciales(curl), 2: filasIniciales(peso) } });
const hacer = (estado, id, cuantas) => ({
  ...estado,
  filas: { ...estado.filas, [id]: estado.filas[id].map((f, i) => (i < cuantas ? { ...f, reps: '12', hecha: true } : f)) },
});

describe('Reemplazos en el borrador', () => {
  it('sin empezar, el reemplazo toma todas las series con su propio peso', () => {
    const lugar = lugarDe(reemplazar(nuevo(), curl, rumano), curl);
    expect(lugar.actual.ejercicio.id).toBe(10);
    expect(lugar.esReemplazo).toBe(true);
    expect(lugar.filas.map((f) => f.peso)).toEqual(['15', '15', '15']);
    expect(lugar.previos).toEqual([]);
  });

  it('a mitad de camino conserva las hechas y el reemplazo toma las que faltan', () => {
    const lugar = lugarDe(reemplazar(hacer(nuevo(), 1, 1), curl, rumano), curl);
    expect(lugar.filas).toHaveLength(2);
    expect(lugar.actual.sugerencia.series).toBe(2);
    expect(lugar.previos).toEqual([{ ejercicio: curl.ejercicio, filas: [{ peso: '35', reps: '12', hecha: true }] }]);
  });

  it('al volver al original recupera lo hecho y no pierde lo del reemplazo', () => {
    let estado = hacer(reemplazar(hacer(nuevo(), 1, 1), curl, rumano), 10, 1);
    estado = reemplazar(estado, curl, curl);
    const lugar = lugarDe(estado, curl);
    expect(idsDelLugar(estado, curl)).toEqual([10, 1]);
    expect(lugar.esReemplazo).toBe(false);
    expect(lugar.filas.map((f) => f.hecha)).toEqual([true, false]);
    expect(lugar.previos[0].filas).toHaveLength(1);
  });

  it('ir y volver sin hacer nada deja lo anotado como estaba', () => {
    const estado = nuevo();
    estado.filas[1][0] = { peso: '30', reps: '9', hecha: false };
    const vuelta = reemplazar(reemplazar(estado, curl, rumano), curl, curl);
    expect(lugarDe(vuelta, curl).filas).toEqual(estado.filas[1]);
    expect(lugarDe(vuelta, curl).previos).toEqual([]);
  });

  it('no ofrece archivados, el actual ni lo usado en otro lugar del día', () => {
    const ids = (estado, lugar) => opcionesDelLugar(estado, items, lugar).map((o) => o.ejercicio.id);
    const estado = reemplazar(nuevo(), curl, rumano);
    expect(ids(nuevo(), curl)).toEqual([10, 11]);
    expect(ids(estado, curl)).toEqual([1, 11]);
    expect(ids(estado, peso)).toEqual([11]);
  });

  it('si el reemplazo ya no existe, vuelve el original', () => {
    const estado = reemplazar(nuevo(), curl, rumano);
    expect(lugarDe(estado, { ...curl, reemplazos: [hip] }).actual.ejercicio.id).toBe(1);
  });
});
