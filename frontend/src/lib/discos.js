const DISCOS = [20, 15, 10, 5, 2.5, 1.25];

export const usaDiscos = (ejercicio) => ['barra', 'maquina'].includes(ejercicio.equipo);

/** Discos de cada lado para el peso anotado (que no incluye la barra), o null si no se arma con discos. */
export function discosPorLado(ejercicio, peso) {
  if (!usaDiscos(ejercicio) || !peso) return null;
  let falta = peso / 2;
  const discos = [];
  for (const disco of DISCOS) {
    while (falta >= disco) {
      discos.push(disco);
      falta -= disco;
    }
  }
  return falta === 0 ? discos : null;
}
