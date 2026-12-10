import { NavLink } from 'react-router-dom';

const PESTANAS = [
  { ruta: '/progreso', nombre: 'Progreso' },
  { ruta: '/historial', nombre: 'Historial' },
];

/** Pestañas de la sección Progreso; cada una es una ruta, así el «atrás» y los enlaces funcionan solos. */
export default function PestanasProgreso() {
  return (
    <nav className="segmentado segmentado--pestanas" aria-label="Secciones de progreso">
      {PESTANAS.map((p) => (
        <NavLink key={p.ruta} to={p.ruta} className="pestana">
          {p.nombre}
        </NavLink>
      ))}
    </nav>
  );
}
