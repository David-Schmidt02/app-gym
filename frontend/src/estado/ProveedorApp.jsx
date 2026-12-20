import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppContexto } from './contextos';

/** Refresco de datos después de guardar y avisos breves. */
export default function ProveedorApp({ children }) {
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const temporizador = useRef(null);

  const refrescar = useCallback(() => setVersion((v) => v + 1), []);

  /** `accion` ({ nombre, hacer }) suma un botón al aviso, que entonces dura más. */
  const avisar = useCallback((texto, accion = null) => {
    clearTimeout(temporizador.current);
    setAviso({ texto, accion, id: Date.now() });
    temporizador.current = setTimeout(() => setAviso(null), accion ? 6000 : 2600);
  }, []);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const valor = useMemo(() => ({ version, refrescar, avisar }), [version, refrescar, avisar]);

  return (
    <AppContexto.Provider value={valor}>
      {children}
      <div className="aviso-zona" aria-live="polite">
        {aviso && (
          <p key={aviso.id} className="aviso">
            {aviso.texto}
            {aviso.accion && (
              <button
                type="button"
                className="aviso__accion"
                onClick={() => {
                  setAviso(null);
                  aviso.accion.hacer();
                }}
              >
                {aviso.accion.nombre}
              </button>
            )}
          </p>
        )}
      </div>
    </AppContexto.Provider>
  );
}
