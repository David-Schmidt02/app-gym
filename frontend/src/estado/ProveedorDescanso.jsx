import { useCallback, useEffect, useMemo, useState } from 'react';
import { avisarFinDescanso, cancelarAviso } from '../lib/avisos';
import { descansoVigente, VIGENCIA_MS } from '../lib/descanso';
import { DescansoContexto } from './contextos';

const CLAVE = 'gym.descanso';

function guardado() {
  try {
    return descansoVigente(JSON.parse(localStorage.getItem(CLAVE)));
  } catch {
    return null;
  }
}

/** El descanso en curso es uno solo y se ve en todas las pestañas; queda en el teléfono por si se cierra la app. */
export default function ProveedorDescanso({ children }) {
  const [descanso, setDescanso] = useState(guardado);

  const descansar = useCallback((nuevo) => {
    setDescanso(nuevo);
    try {
      if (nuevo) localStorage.setItem(CLAVE, JSON.stringify(nuevo));
      else localStorage.removeItem(CLAVE);
    } catch {
      // Sin storage dura lo que la app abierta
    }
    if (nuevo) avisarFinDescanso(nuevo.hasta, nuevo.siguiente);
    else cancelarAviso();
  }, []);

  // Si nadie lo cierra, deja de contar a los 10 minutos de haber terminado
  useEffect(() => {
    if (!descanso) return undefined;
    const temporizador = setTimeout(() => descansar(null), descanso.hasta + VIGENCIA_MS - Date.now());
    return () => clearTimeout(temporizador);
  }, [descanso, descansar]);

  const valor = useMemo(() => ({ descanso, descansar }), [descanso, descansar]);
  return <DescansoContexto.Provider value={valor}>{children}</DescansoContexto.Provider>;
}
