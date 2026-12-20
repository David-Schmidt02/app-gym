/** Segundos en verde después del cero, antes de empezar a contar lo que pasó. */
export const MARGEN_SEGUNDOS = 5;
export const VIGENCIA_MS = 10 * 60_000;

export const nuevoDescanso = (segundos, ahora = Date.now()) => ({ hasta: ahora + segundos * 1000, total: segundos });

/** Suma tiempo al descanso en curso; si ya terminó, arranca uno nuevo con esos segundos. */
export const extenderDescanso = (descanso, segundos, ahora = Date.now()) =>
  descanso.hasta > ahora
    ? { ...descanso, hasta: descanso.hasta + segundos * 1000, total: descanso.total + segundos }
    : { ...descanso, ...nuevoDescanso(segundos, ahora) };

/** Al reabrir la app, uno que terminó hace rato ya no dice nada. */
export const descansoVigente = (descanso, ahora = Date.now()) => (descanso && ahora - descanso.hasta < VIGENCIA_MS ? descanso : null);

/** Cuenta para atrás hasta cero y, pasado el margen, para arriba: el tiempo que ya debería ser de la serie. */
export function faseDescanso(hasta, ahora) {
  const faltan = Math.ceil((hasta - ahora) / 1000);
  if (faltan > 0) return { fase: 'descanso', segundos: faltan };
  const pasados = Math.floor((ahora - hasta) / 1000);
  return pasados < MARGEN_SEGUNDOS ? { fase: 'listo', segundos: 0 } : { fase: 'pasado', segundos: pasados };
}
