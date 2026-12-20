import { Capacitor } from '@capacitor/core';
import { useEffect, useRef } from 'react';

const ANGOSTA = '(max-width: 879px)';
const SIN_MOVIMIENTO = '(prefers-reduced-motion: reduce)';

const seDesplaza = (e) => ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1;

/** En el navegador, deslizar un carrusel que ya está en el borde dispara su «atrás»: lo frena. Devuelve cómo sacarlo. */
function frenarAtrasDelNavegador() {
  let toque = null;
  const alTocar = (e) => {
    let fila = e.touches.length === 1 ? e.target : null;
    while (fila && !seDesplaza(fila)) fila = fila.parentElement;
    toque = fila && { fila, x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const alMover = (e) => {
    if (!toque || !e.cancelable) return;
    const { fila } = toque;
    const dx = e.touches[0].clientX - toque.x;
    if (Math.abs(dx) <= Math.abs(e.touches[0].clientY - toque.y)) return;
    const enElBorde = dx > 0 ? fila.scrollLeft <= 0 : fila.scrollLeft + fila.clientWidth >= fila.scrollWidth - 1;
    if (enElBorde) e.preventDefault();
  };
  document.addEventListener('touchstart', alTocar, { passive: true });
  document.addEventListener('touchmove', alMover, { passive: false });
  return () => {
    document.removeEventListener('touchstart', alTocar);
    document.removeEventListener('touchmove', alMover);
  };
}

/** Si el dedo se apoya en algo que ya usa el gesto horizontal (carruseles, ruedas de peso, gráficos, hojas), es suyo. */
function tieneGestoPropio(elemento, limite) {
  for (let e = elemento; e && e !== limite; e = e.parentElement) {
    if (e.matches('dialog, input, select, textarea')) return true;
    if (getComputedStyle(e).touchAction !== 'auto' || seDesplaza(e)) return true;
  }
  return false;
}

/**
 * Deslizar con el dedo para pasar a la sección de al lado, en pantallas angostas.
 * `hayVecina(1 | -1)` dice si hay una a la derecha o a la izquierda y `alPasar` navega.
 * Devuelve la ref de lo que acompaña al dedo y los manejadores.
 */
export function useDeslizar(hayVecina, alPasar) {
  const contenido = useRef(null);
  const gesto = useRef(null);

  useEffect(() => (Capacitor.isNativePlatform() ? undefined : frenarAtrasDelNavegador()), []);

  const soltar = (desde) => {
    const main = contenido.current;
    gesto.current = null;
    main.style.transform = '';
    if (desde && !window.matchMedia(SIN_MOVIMIENTO).matches) {
      main.animate([desde, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
    }
  };

  const gestos = {
    onPointerDown: (e) => {
      if (gesto.current?.moviendo) soltar();
      gesto.current = null;
      if (e.pointerType !== 'touch' || !e.isPrimary || !window.matchMedia(ANGOSTA).matches) return;
      if (tieneGestoPropio(e.target, e.currentTarget)) return;
      gesto.current = { x: e.clientX, y: e.clientY, inicio: e.timeStamp, moviendo: false };
    },
    onPointerMove: (e) => {
      const g = gesto.current;
      if (!g || !e.isPrimary) return;
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (!g.moviendo) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.5) {
          gesto.current = null;
          return;
        }
        g.moviendo = true;
      }
      contenido.current.style.transform = `translateX(${dx * (hayVecina(dx < 0 ? 1 : -1) ? 0.5 : 0.12)}px)`;
    },
    onPointerUp: (e) => {
      const g = gesto.current;
      if (!g?.moviendo) return;
      const dx = e.clientX - g.x;
      const lado = dx < 0 ? 1 : -1;
      const rapido = Math.abs(dx) > 30 && Math.abs(dx) / (e.timeStamp - g.inicio) > 0.5;
      const pasa = hayVecina(lado) && (rapido || Math.abs(dx) > 80);
      if (pasa) alPasar(lado);
      soltar(pasa ? { transform: `translateX(${lado * 56}px)`, opacity: 0 } : { transform: contenido.current.style.transform, opacity: 1 });
    },
    onPointerCancel: () => {
      if (gesto.current?.moviendo) soltar({ transform: contenido.current.style.transform, opacity: 1 });
      gesto.current = null;
    },
  };
  return [contenido, gestos];
}
