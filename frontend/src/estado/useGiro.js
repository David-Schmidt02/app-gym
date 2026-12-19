import { useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';

const rotar = (grados) => ({ transform: `perspective(1000px) rotateY(${grados}deg)` });

/**
 * Da vuelta un elemento como una carta: gira hasta quedar de canto, cambia el contenido y termina de girar.
 * El foco pasa a lo marcado con `data-foco` en la cara nueva. Con movimiento reducido cambia sin girar.
 */
export function useGiro() {
  const ref = useRef(null);
  const girando = useRef(false);

  const girar = useCallback(async (cambiar) => {
    if (girando.current) return;
    girando.current = true;
    const carta = ref.current;
    const animar = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      if (animar) await carta.animate([rotar(0), rotar(90)], { duration: 150, easing: 'ease-in' }).finished;
      flushSync(cambiar);
      carta.querySelector('[data-foco]')?.focus({ preventScroll: true });
      if (animar) carta.animate([rotar(-90), rotar(0)], { duration: 200, easing: 'ease-out' });
    } finally {
      girando.current = false;
    }
  }, []);

  return [ref, girar];
}
