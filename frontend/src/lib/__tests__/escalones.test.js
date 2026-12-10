import { describe, expect, it } from 'vitest';
import { desplazar } from '../escalones';

describe('Escalones del carrusel', () => {
  it('sobre la escala se mueve de a un paso', () => {
    expect(desplazar(40, 1, 5)).toBe(45);
    expect(desplazar(40, -1, 5)).toBe(35);
    expect(desplazar(12.5, 1, 2.5)).toBe(15);
    expect(desplazar(40, 3, 5)).toBe(55);
  });

  it('desde un peso fuera de la escala va al valor cargable de al lado', () => {
    expect(desplazar(22.5, 1, 5)).toBe(25);
    expect(desplazar(22.5, -1, 5)).toBe(20);
    expect(desplazar(22.5, 2, 5)).toBe(30);
    expect(desplazar(11, -1, 2.5)).toBe(10);
  });

  it('sin pasos no cambia', () => {
    expect(desplazar(22.5, 0, 5)).toBe(22.5);
  });
});
