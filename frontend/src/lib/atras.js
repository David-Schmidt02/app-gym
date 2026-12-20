/** Lo abierto encima de la pantalla (hojas, tarjetas dadas vuelta, paneles), de lo más viejo a lo más nuevo. */
const abiertos = [];

/** Registra cómo cerrar algo abierto; devuelve la función que lo da de baja. */
export function alVolver(cerrar) {
  abiertos.push(cerrar);
  return () => {
    const i = abiertos.lastIndexOf(cerrar);
    if (i >= 0) abiertos.splice(i, 1);
  };
}

/** Cierra lo último que se abrió. Devuelve false si no había nada, para que «atrás» cambie de pantalla. */
export function cerrarUltimo() {
  const cerrar = abiertos.at(-1);
  cerrar?.();
  return Boolean(cerrar);
}
