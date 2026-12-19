import { guardar, listar } from './db';

/**
 * Con qué se hace cada ejercicio: decide de a cuánto sube el peso anotado y a qué valores se redondea.
 * `anotas` dice qué número se escribe en cada serie, porque de eso depende el paso.
 */
export const EQUIPOS = {
  barra: { nombre: 'Barra', paso: 5, anotas: 'los discos de los dos lados, sin la barra', salto: '2,5 kg por lado' },
  mancuerna: { nombre: 'Mancuerna', paso: 2.5, anotas: 'el peso de una mancuerna', salto: '1,25 kg por lado' },
  polea: { nombre: 'Polea', paso: 5, anotas: 'las tablitas', salto: 'una tablita' },
  maquina: { nombre: 'Máquina', paso: 5, anotas: 'el total', salto: '2,5 kg por lado' },
};

export const OPCIONES_EQUIPO = Object.entries(EQUIPOS).map(([valor, e]) => ({ valor, nombre: e.nombre, detalle: `+${String(e.paso).replace('.', ',')} kg` }));

export const pasoDe = (ejercicio) => EQUIPOS[ejercicio.equipo]?.paso ?? EQUIPOS.barra.paso;

export const normalizar = (texto) => texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Ejercicios con el peso del cuerpo: hoy no se hacen, así que se archivan al migrar (siguen en el historial)
const CORPORALES = ['dominadas', 'fondos en paralelas', 'fondos entre bancos', 'elevacion de piernas colgado', 'rueda abdominal'];

const PISTAS = [
  ['mancuerna', ['mancuerna', 'martillo', 'bulgara', 'zancada', 'elevaciones laterales']],
  ['polea', ['polea', 'jalon', 'face pull', 'pallof']],
  ['maquina', ['maquina', 'prensa', 'extension de cuadriceps', 'curl femoral', 'gemelos', 'remo al pecho']],
  ['barra', ['barra', 'sentadilla', 'peso muerto', 'press banca', 'press militar', 'hip thrust', 'press frances']],
];

/** Equipo más probable por el nombre; si no hay pista, el incremento viejo separa mancuerna (1–2 kg) de barra. */
export function inferirEquipo(nombre, incrementoViejo) {
  const texto = normalizar(nombre);
  for (const [equipo, pistas] of PISTAS) {
    if (pistas.some((p) => texto.includes(p))) return equipo;
  }
  return incrementoViejo !== undefined && incrementoViejo < 2.5 ? 'mancuerna' : 'barra';
}

export const esCorporal = (nombre) => CORPORALES.includes(normalizar(nombre));

/** Pasa los ejercicios del modelo con `incremento_kg` al de `equipo`; los que ya tienen equipo no se tocan. */
export async function migrarEquipos() {
  const viejos = (await listar('ejercicios')).filter((e) => !e.equipo);
  for (const { incremento_kg: incremento, ...ej } of viejos) {
    ej.equipo = inferirEquipo(ej.nombre, incremento);
    if (esCorporal(ej.nombre)) ej.archivado = true;
    await guardar('ejercicios', ej);
  }
}
