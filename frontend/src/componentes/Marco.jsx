import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDescanso, useSesion } from '../estado/contextos';
import { TEMAS, useTema } from '../estado/tema';
import { extenderDescanso } from '../lib/descanso';
import Descanso from './Descanso';
import Icono from './Icono';
import Marca from './Marca';

const SECCIONES = [
  { a: '/', icono: 'hoy', nombre: 'Hoy' },
  { a: '/progreso', icono: 'progreso', nombre: 'Progreso' },
  { a: '/cuerpo', icono: 'cuerpo', nombre: 'Cuerpo' },
  { a: '/rutina', icono: 'rutina', nombre: 'Rutina' },
  { a: '/ajustes', icono: 'ajustes', nombre: 'Ajustes' },
];

function Enlace({ seccion, className = '' }) {
  return (
    <NavLink to={seccion.a} end={seccion.a === '/'} className={`nav__enlace ${className}`}>
      <Icono nombre={seccion.icono} />
      <span>{seccion.nombre}</span>
    </NavLink>
  );
}

/** Pie de la barra lateral (solo escritorio): tema y perfil local. */
function PieNav() {
  const { usuario } = useSesion();
  const [tema, setTema] = useTema();
  return (
    <div className="nav__pie">
      <div className="segmentado segmentado--chico" role="group" aria-label="Tema">
        {TEMAS.map((t) => (
          <button key={t.valor} type="button" aria-pressed={tema === t.valor} onClick={() => setTema(t.valor)} aria-label={t.nombre} title={t.nombre}>
            <Icono nombre={t.icono} tamano={16} />
          </button>
        ))}
      </div>
      <div className="nav__cuenta">
        <span className="nav__usuario">
          <strong>{usuario?.nombre || 'David'}</strong>
          <span>Libreta local</span>
        </span>
      </div>
    </div>
  );
}

/** Navegación: barra inferior con «Entrenar» al centro (celular) o columna lateral (escritorio). */
export default function Marco() {
  const navegar = useNavigate();
  const { descanso, descansar } = useDescanso();
  return (
    <div className="marco">
      <nav className="nav" aria-label="Secciones">
        <p className="nav__marca">
          <Marca />
        </p>
        <Enlace seccion={SECCIONES[0]} />
        <Enlace seccion={SECCIONES[1]} />
        <button type="button" className="nav__cargar" onClick={() => navegar('/entrenar')} aria-label="Entrenar">
          <Icono nombre="entrenar" tamano={26} grosor={2.2} />
          <span>Entrenar</span>
        </button>
        <Enlace seccion={SECCIONES[2]} />
        <Enlace seccion={SECCIONES[3]} />
        {/* En el celular Ajustes se abre desde el engranaje de Hoy */}
        <Enlace seccion={SECCIONES[4]} className="solo-escritorio" />
        <PieNav />
      </nav>
      <main className="contenido">
        <Outlet />
      </main>
      {descanso && (
        <Descanso
          key={descanso.hasta - descanso.total * 1000}
          hasta={descanso.hasta}
          total={descanso.total}
          ruta={descanso.ruta}
          onSumar={() => descansar(extenderDescanso(descanso, 15))}
          onCerrar={() => descansar(null)}
        />
      )}
    </div>
  );
}
