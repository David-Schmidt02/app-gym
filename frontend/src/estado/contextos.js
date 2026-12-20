import { createContext, useContext } from 'react';

export const SesionContexto = createContext(null);
export const AppContexto = createContext(null);
export const DescansoContexto = createContext(null);

/** { usuario, ingresar, registrar, salir } */
export const useSesion = () => useContext(SesionContexto);

/** { version, refrescar, avisar } */
export const useApp = () => useContext(AppContexto);

/** { descanso, descansar }: `descanso` es { hasta, total, siguiente, ruta } o null */
export const useDescanso = () => useContext(DescansoContexto);
