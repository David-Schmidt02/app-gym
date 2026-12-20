import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { alVolver, cerrarUltimo } from '../atras';
import { borradores } from '../borradores';
import { hoyIso } from '../formato';

describe('Atrás', () => {
  it('cierra de a uno, lo último primero, y avisa cuando no queda nada', () => {
    const cerrados = [];
    const bajas = {};
    for (const nombre of ['hoja', 'desplegable']) {
      bajas[nombre] = alVolver(() => {
        cerrados.push(nombre);
        bajas[nombre]();
      });
    }
    expect(cerrarUltimo()).toBe(true);
    expect(cerrarUltimo()).toBe(true);
    expect(cerrarUltimo()).toBe(false);
    expect(cerrados).toEqual(['desplegable', 'hoja']);
  });

  it('lo que se cerró por otro lado ya no cuenta', () => {
    alVolver(() => {})();
    expect(cerrarUltimo()).toBe(false);
  });
});

describe('Entrenamiento en curso', () => {
  const borrador = (hecha, extra = {}) => ({ fecha: hoyIso(), filas: { 1: [{ peso: '60', reps: '8', hecha }] }, calentamiento: {}, ...extra });

  beforeEach(() => {
    const datos = new Map();
    vi.stubGlobal('localStorage', { getItem: (c) => datos.get(c) ?? null, setItem: (c, v) => datos.set(c, v) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('mirar un día sin marcar nada no es entrenar', () => {
    borradores.guardar('3:0', borrador(false));
    expect(borradores.enCurso()).toBeNull();
  });

  it('es el último que se tocó, también si solo lleva calentamiento', () => {
    borradores.guardar('3:0', borrador(true));
    borradores.guardar('3:1', borrador(false, { calentamiento: { 1: [0] } }));
    expect(borradores.enCurso()).toEqual({ planId: 3, dia: 1 });
    borradores.guardar('3:0', borrador(true));
    expect(borradores.enCurso()).toEqual({ planId: 3, dia: 0 });
  });

  it('termina al guardarlo y no pasa al día siguiente', () => {
    borradores.guardar('3:1', borrador(true, { fecha: '2020-01-01' }));
    expect(borradores.enCurso()).toBeNull();
    borradores.guardar('3:0', borrador(true));
    borradores.guardar('3:0', null);
    expect(borradores.enCurso()).toBeNull();
  });
});
