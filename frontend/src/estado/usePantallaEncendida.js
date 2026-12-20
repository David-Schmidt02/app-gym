import { useEffect } from 'react';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { Capacitor } from '@capacitor/core';

const SIN_USO_MS = 10 * 60_000;

/** Mantiene la pantalla encendida mientras el componente está a la vista; la suelta tras 10 minutos sin tocarla. */
export function usePantallaEncendida() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let temporizador;
    const soltar = () => KeepAwake.allowSleep().catch(() => {});
    const encender = () => {
      clearTimeout(temporizador);
      KeepAwake.keepAwake().catch(() => {});
      temporizador = setTimeout(soltar, SIN_USO_MS);
    };
    encender();
    document.addEventListener('pointerdown', encender);
    return () => {
      document.removeEventListener('pointerdown', encender);
      clearTimeout(temporizador);
      soltar();
    };
  }, []);
}
