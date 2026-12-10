/** `pasos` escalones desde `base` sobre los múltiplos de `paso`: desde un valor fuera de la escala, el primero lleva al de al lado. */
export function desplazar(base, pasos, paso) {
  if (!pasos) return base;
  const escalon = base / paso;
  const primero = pasos > 0 ? Math.floor(escalon + 1e-9) + 1 : Math.ceil(escalon - 1e-9) - 1;
  return (primero + pasos - Math.sign(pasos)) * paso;
}
