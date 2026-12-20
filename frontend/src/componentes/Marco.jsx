import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDescanso, useSesion } from '../estado/contextos';
import { TEMAS, useTema } from '../estado/tema';
import { useDeslizar } from '../estado/useDeslizar';
import { borradores } from '../lib/borradores';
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

/** De izquierda a derecha, como en la barra de abajo: así se recorren deslizando. */
const EN_ORDEN = ['/', '/progreso', '/entrenar', '/cuerpo', '/rutina'];

function lugarDe(ruta) {
  if (ruta === '/historial') return EN_ORDEN.indexOf('/progreso');
  if (ruta.startsWith('/entrenar')) return EN_ORDEN.indexOf('/entrenar');
  return EN_ORDEN.indexOf(ruta);
}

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
  const { pathname } = useLocation();
  const { descanso, descansar } = useDescanso();
  const enCurso = borradores.enCurso();
  const pendiente = enCurso !== null && pathname !== `/entrenar/${enCurso.dia}`;
  const lugar = lugarDe(pathname);
  const vecina = (lado) => (lugar < 0 ? undefined : EN_ORDEN[lugar + lado]);
  const [contenido, gestos] = useDeslizar(
    (lado) => vecina(lado) !== undefined,
    (lado) => navegar(vecina(lado)),
  );
  return (
    <div className="marco" {...gestos}>
      <nav className="nav" aria-label="Secciones">
        <p className="nav__marca">
          <Marca />
        </p>
        <Enlace seccion={SECCIONES[0]} />
        <Enlace seccion={SECCIONES[1]} />
        <button
          type="button"
          className={`nav__cargar${pendiente ? ' es-en-curso' : ''}`}
          onClick={() => navegar('/entrenar')}
          aria-label={pendiente ? 'Continuar el entrenamiento' : 'Entrenar'}
        >
          <Icono nombre="entrenar" tamano={26} grosor={2.2} />
          <span>{pendiente ? 'Continuar' : 'Entrenar'}</span>
        </button>
        <Enlace seccion={SECCIONES[2]} />
        <Enlace seccion={SECCIONES[3]} />
        {/* En el celular Ajustes se abre desde el engranaje de Hoy */}
        <Enlace seccion={SECCIONES[4]} className="solo-escritorio" />
        <PieNav />
      </nav>
      <main className="contenido" ref={contenido}>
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
