import { useState } from 'react';
import { Link } from 'react-router-dom';
import Estado from '../componentes/Estado';
import FiltroGrupos from '../componentes/FiltroGrupos';
import Icono from '../componentes/Icono';
import IconoMusculo from '../componentes/IconoMusculo';
import Lineas from '../componentes/Lineas';
import { usePantallaAngosta } from '../estado/usePantallaAngosta';
import { useApi } from '../estado/useApi';
import { EQUIPOS, pasoDe } from '../local/equipos';
import { fechaConDia, fechaCorta, GRUPOS, kg, nombreGrupo, rangoReps } from '../lib/formato';

const CLAVE = 'gym.progreso';
const SERIES = [
  { clave: 'peso_kg', nombre: 'Peso de trabajo', clase: 'serie--carga' },
  { clave: 'uno_rm', nombre: '1RM estimado', clase: 'serie--rm' },
];

function leerElegido() {
  try {
    return Number(localStorage.getItem(CLAVE)) || null;
  } catch {
    return null;
  }
}

/** Chips de los ejercicios ya entrenados, en el orden del desplegable, con el filtro por grupo de Rutina → Ejercicios. */
function SelectorRealizados({ ejercicios, actual, onElegir }) {
  const [grupo, setGrupo] = useState('');
  const grupos = GRUPOS.filter((g) => ejercicios.some((e) => e.grupo === g.valor));
  const visibles = ejercicios.filter((e) => !grupo || e.grupo === grupo);

  return (
    <div className="selector-realizados">
      {grupos.length > 1 && <FiltroGrupos valor={grupo} onCambio={setGrupo} grupos={grupos} />}
      <div className="chips chips--desplazable" role="group" aria-label="Ejercicio">
        {visibles.map((e) => (
          <button key={e.id} type="button" className="chip chip--chico" aria-pressed={e.id === actual} onClick={() => onElegir(e.id)}>
            {e.nombre}
          </button>
        ))}
      </div>
    </div>
  );
}

function Grafico({ ejercicioId, esEscritorio }) {
  const { datos, error, reintentar } = useApi(`/ejercicios/${ejercicioId}/progreso`);
  const ultimo = datos?.puntos.at(-1);

  return (
    <Estado datos={datos} error={error} reintentar={reintentar}>
      {datos && (
        <header className="tarjeta solo-escritorio-bloque ejercicio-ficha">
          <div className="tarjeta__cabecera">
            <div className="ejercicio-ficha__encabezado">
              <IconoMusculo grupo={datos.ejercicio.grupo} tamano={24} conFondo className="insignia-musculo--grande" />
              <div>
                <p className="rotulo">
                  {nombreGrupo(datos.ejercicio.grupo)} · {datos.ejercicio.tipo === 'compuesto' ? 'Compuesto' : 'Aislado'}
                </p>
                <h2 className="tarjeta__titulo tarjeta__titulo--grande">{datos.ejercicio.nombre}</h2>
              </div>
            </div>
            <span className="tenue cifra">
              {EQUIPOS[datos.ejercicio.equipo]?.nombre} · {rangoReps(datos.ejercicio.reps_min, datos.ejercicio.reps_max)} reps · +{kg(pasoDe(datos.ejercicio))} kg
            </span>
          </div>
        </header>
      )}
      {datos && datos.puntos.length === 0 && (
        <div className="tarjeta vacio">
          <p>Todavía no hay series de este ejercicio.</p>
        </div>
      )}
      {datos && datos.puntos.length > 0 && (
        <>
          <section className="cifras cifras--progreso">
            <div className="tarjeta cifra-tarjeta">
              <span className="rotulo">
                <Icono nombre="record" tamano={16} /> Récord de peso
              </span>
              <strong className="cifra-tarjeta__valor">{kg(datos.record_peso?.peso_kg)} kg</strong>
              {datos.record_peso && (
                <span className="tenue">
                  × {datos.record_peso.reps} · {fechaCorta(datos.record_peso.fecha)}
                </span>
              )}
            </div>
            <div className="tarjeta cifra-tarjeta">
              <span className="rotulo">1RM estimado</span>
              <strong className="cifra-tarjeta__valor">{kg(datos.record_uno_rm?.uno_rm)} kg</strong>
              <span className="tenue">lo que podrías levantar una vez</span>
            </div>
            {ultimo && (
              <div className="tarjeta cifra-tarjeta">
                <span className="rotulo">Última sesión</span>
                <strong className="cifra-tarjeta__valor">
                  {kg(ultimo.peso_kg)} kg <small className="tenue">× {ultimo.reps}</small>
                </strong>
                <span className="tenue">
                  {fechaCorta(ultimo.fecha)} · {datos.puntos.length} {datos.puntos.length === 1 ? 'sesión' : 'sesiones'}
                </span>
              </div>
            )}
          </section>
          <section className="tarjeta">
            <header className="tarjeta__cabecera">
              <h2 className="tarjeta__titulo">Cómo viene</h2>
              <span className="tenue">{datos.puntos.length} sesiones</span>
            </header>
            <ul className="leyenda-series" aria-hidden="true">
              {SERIES.map((s) => (
                <li key={s.clave}>
                  <span className={`clave-linea ${s.clase}`} />
                  {s.nombre}
                </li>
              ))}
              {datos.puntos.some((p) => p.descarga) && (
                <li>
                  <span className="clave-hueco" /> descarga
                </li>
              )}
            </ul>
            {datos.puntos.length < 2 ? (
              <p className="tenue">Con dos entrenamientos aparece acá la curva.</p>
            ) : (
              <Lineas
                puntos={datos.puntos.map((p) => ({
                  ...p,
                  hueco: p.descarga,
                  titulo: fechaConDia(p.fecha),
                  nota: `${kg(p.peso_kg)} kg × ${p.reps}${p.descarga ? ' · descarga' : ''}`,
                }))}
                series={SERIES}
                etiquetaX={(p) => fechaCorta(p.fecha)}
                formato={(v) => kg(v)}
                descripcion={`Peso de trabajo y 1RM estimado de ${datos.ejercicio.nombre} por sesión, en kg.`}
              />
            )}
            <details className="tabla-datos" open={esEscritorio}>
              <summary>Ver como tabla</summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Fecha</th>
                    <th scope="col">Peso × reps</th>
                    <th scope="col">1RM est.</th>
                    <th scope="col">Volumen</th>
                  </tr>
                </thead>
                <tbody>
                  {[...datos.puntos].reverse().map((p) => (
                    <tr key={`${p.fecha}-${p.volumen}`}>
                      <th scope="row">
                        {fechaConDia(p.fecha)}
                        {p.descarga && ' (desc.)'}
                      </th>
                      <td className="cifra">
                        {kg(p.peso_kg)} × {p.reps}
                      </td>
                      <td className="cifra">{kg(p.uno_rm)}</td>
                      <td className="cifra">{kg(p.volumen)} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>
        </>
      )}
    </Estado>
  );
}

export default function Progreso() {
  const ejercicios = useApi('/ejercicios?realizados=1');
  const ultima = useApi('/sesiones?limite=1');
  const [elegido, setElegido] = useState(leerElegido);
  const esEscritorio = !usePantallaAngosta(1100);

  const porDefecto = ultima.datos?.[0]?.series[0]?.ejercicio_id ?? ejercicios.datos?.[0]?.id;
  const actual = ejercicios.datos?.some((e) => e.id === elegido) ? elegido : porDefecto;

  const elegir = (id) => {
    setElegido(id);
    try {
      localStorage.setItem(CLAVE, String(id));
    } catch {
      // Sin storage se elige de nuevo la próxima vez
    }
  };

  return (
    <>
      <header className="cabecera">
        <h1 className="cabecera__titulo">Progreso</h1>
        <Link to="/historial" className="boton boton--chico">
          <Icono nombre="historial" tamano={16} />
          Historial
        </Link>
      </header>
      <Estado datos={ejercicios.datos} error={ejercicios.error} reintentar={ejercicios.reintentar}>
        {ejercicios.datos?.length === 0 && (
          <div className="tarjeta vacio">
            <p>Todavía no hay entrenamientos guardados: los ejercicios que hagas van a aparecer acá.</p>
            <Link to="/entrenar" className="boton boton--principal">
              Empezar el primero
            </Link>
          </div>
        )}
        {ejercicios.datos?.length > 0 && (
          <div className="dos-columnas dos-columnas--invertida pantalla">
            {esEscritorio && (
              <aside className="lateral pila">
                <section className="tarjeta">
                  <SelectorRealizados ejercicios={ejercicios.datos} actual={actual} onElegir={elegir} />
                </section>
              </aside>
            )}
            <div className="pila">
              {!esEscritorio && <SelectorRealizados ejercicios={ejercicios.datos} actual={actual} onElegir={elegir} />}
              {actual && <Grafico ejercicioId={actual} esEscritorio={esEscritorio} />}
            </div>
          </div>
        )}
      </Estado>
    </>
  );
}
