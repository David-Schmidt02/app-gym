import { useCallback, useState } from 'react';

const memoria = new Map();

/** Como useState, pero el valor sigue ahí al volver a la pantalla. Dura mientras la app está abierta. */
export function useRecordado(clave, inicial) {
  const [valor, setValor] = useState(() => (memoria.has(clave) ? memoria.get(clave) : inicial));
  const cambiar = useCallback(
    (nuevo) => {
      memoria.set(clave, nuevo);
      setValor(nuevo);
    },
    [clave],
  );
  return [valor, cambiar];
}
