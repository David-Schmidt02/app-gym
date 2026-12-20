import { useEffect, useRef } from 'react';
import { alVolver } from '../lib/atras';

/** Mientras `abierto`, el «atrás» de Android llama a `cerrar` en vez de cambiar de pantalla. */
export function useAtras(abierto, cerrar) {
  const ultimo = useRef(cerrar);
  useEffect(() => {
    ultimo.current = cerrar;
  });
  useEffect(() => (abierto ? alVolver(() => ultimo.current()) : undefined), [abierto]);
}
