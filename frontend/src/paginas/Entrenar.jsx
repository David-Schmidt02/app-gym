import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Descanso from '../componentes/Descanso';
import Estado from '../componentes/Estado';
import FormEjercicio from '../componentes/FormEjercicio';
import Hoja from '../componentes/Hoja';
import LugarEjercicio from '../componentes/LugarEjercicio';
import { useApp } from '../estado/contextos';
import { useApi } from '../estado/useApi';
import { usePantallaEncendida } from '../estado/usePantallaEncendida';
import { api } from '../lib/api';
import { avisarFinDescanso, cancelarAviso } from '../lib/avisos';
import { calentamientosDelDia } from '../lib/calentamiento';
import { descansoVigente, extenderDescanso, nuevoDescanso } from '../lib/descanso';
import { hoyIso, kg, parsearNumero, SEMANAS } from '../lib/formato';
import { filasIniciales, lugarDe, opcionesDelLugar, reemplazar } from '../lib/reemplazos';

const CLAVE_BORRADORES = 'gym.borradores';
const DESCANSO_SEGUNDOS = { compuesto: 120, aislado: 75 };

/**
 * Los entrenamientos en curso viven en el teléfono hasta terminarlos, uno por día de la rutina:
 * si se cierra la app o se mira otro día, cada uno sigue donde estaba. Los de otra fecha se descartan.
 */
const borradores = {
  todos: () => {
    try {
      const guardados = JSON.parse(localStorage.getItem(CLAVE_BORRADORES)) ?? {};
      return Object.fromEntries(Object.entries(guardados).filter(([, b]) => b.fecha === hoyIso()));
    } catch {
      return {};
    }
  },
  leer: (clave) => borradores.todos()[clave] ?? null,
  guardar: (clave, valor) => {
    const todos = borradores.todos();
    if (valor) todos[clave] = valor;
    else delete todos[clave];
    try {
      localStorage.setItem(CLAVE_BORRADORES, JSON.stringify(todos));
    } catch {
      // Sin storage el borrador dura lo que la pantalla
    }
  },
};

function borradorNuevo(datos) {
  return {
    fecha: hoyIso(),
    notas: '',
    filas: Object.fromEntries(datos.ejercicios.map((item) => [item.ejercicio.id, filasIniciales(item)])),
    cambios: {},
    calentamiento: {},
    descanso: null,
  };
}

function borradorGuardado(clave) {
  const guardado = borradores.leer(clave);
  return guardado && { ...guardado, descanso: descansoVigente(guardado.descanso) };
}

function Sesion({ datos, plan }) {
  const { avisar, refrescar } = useApp();
  const navegar = useNavigate();
  const clave = `${datos.plan_id}:${datos.dia_orden}`;
  const [estado, setEstado] = useState(() => borradorGuardado(clave) ?? borradorNuevo(datos));
  const { descanso } = estado;
  const [descartando, setDescartando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [grupoNuevo, setGrupoNuevo] = useState(null);

  useEffect(() => borradores.guardar(clave, estado), [clave, estado]);
  usePantallaEncendida();

  const lugares = datos.ejercicios.map((item) => ({ item, ...lugarDe(estado, item) }));
  const calentamientos = calentamientosDelDia(lugares);

  /** `siguiente` es el ejercicio de la próxima serie, para la notificación. */
  const descansar = (nuevo, siguiente) => {
    setEstado((previo) => ({ ...previo, descanso: nuevo && { ...nuevo, siguiente } }));
    if (nuevo) avisarFinDescanso(nuevo.hasta, siguiente);
    else cancelarAviso();
  };

  const cambiarFilas = useCallback((ejercicioId, cambio) => {
    setEstado((previo) => ({ ...previo, filas: { ...previo.filas, [ejercicioId]: cambio(previo.filas[ejercicioId] ?? []) } }));
  }, []);

  const marcar = (item, i) => {
    const fila = estado.filas[item.ejercicio.id][i];
    if (!fila.hecha && (parsearNumero(fila.peso) === null || fila.reps === '')) {
      avisar('Anotá el peso y las reps de la serie');
      return;
    }
    cambiarFilas(item.ejercicio.id, (filas) => filas.map((f, j) => (j === i ? { ...f, hecha: !f.hecha } : f)));
    if (fila.hecha) return;
    const esEste = ({ actual }) => actual.ejercicio.id === item.ejercicio.id;
    // Primero lo que falta de este ejercicio; después, en el orden del día
    const siguiente = [...lugares.filter(esEste), ...lugares].find((lugar) => lugar.filas.some((f, j) => !f.hecha && !(esEste(lugar) && j === i)));
    descansar(siguiente ? nuevoDescanso(DESCANSO_SEGUNDOS[item.ejercicio.tipo]) : null, siguiente?.actual.ejercicio.nombre);
  };

  const calentar = (id, i) =>
    setEstado((previo) => {
      const hechas = previo.calentamiento?.[id] ?? [];
      return { ...previo, calentamiento: { ...previo.calentamiento, [id]: hechas.includes(i) ? hechas.filter((j) => j !== i) : [...hechas, i] } };
    });

  const terminar = async () => {
    const series = lugares.flatMap(({ actual, filas, previos }) =>
      [...previos, { ejercicio: actual.ejercicio, filas }].flatMap(({ ejercicio, filas: propias }) =>
        propias.filter((f) => f.hecha).map((f) => ({ ejercicio_id: ejercicio.id, peso_kg: parsearNumero(f.peso), reps: Number(f.reps) })),
      ),
    );
    if (!series.length) {
      avisar('Marcá al menos una serie hecha');
      return;
    }
    setEnviando(true);
    try {
      const sesion = await api('/sesiones', {
        method: 'POST',
        body: {
          fecha: estado.fecha,
          plan_id: datos.plan_id,
          dia_orden: datos.dia_orden,
          dia_nombre: datos.dia_nombre,
          notas: estado.notas || null,
          series,
        },
      });
      borradores.guardar(clave, null);
      cancelarAviso();
      refrescar();
      avisar('¡Entrenamiento guardado!');
      navegar(`/historial/${sesion.id}`, { replace: true });
    } catch (error) {
      avisar(error.message);
      setEnviando(false);
    }
  };

  const descartar = () => {
    setEstado(borradorNuevo(datos));
    setDescartando(false);
    cancelarAviso();
  };

  const todasLasFilas = lugares.flatMap(({ filas, previos }) => [...previos.flatMap((p) => p.filas), ...filas]);
  const seriesHechas = todasLasFilas.filter((f) => f.hecha);
  const hechas = seriesHechas.length;
  const seriesTotales = todasLasFilas.length;
  const ejerciciosCompletos = lugares.filter(({ filas }) => filas.length > 0 && filas.every((f) => f.hecha)).length;
  const volumenHoy = seriesHechas.reduce((suma, f) => suma + (parsearNumero(f.peso) ?? 0) * (Number(f.reps) || 0), 0);
  const porcentaje = seriesTotales > 0 ? Math.round((hechas / seriesTotales) * 100) : 0;
  const semana = SEMANAS[datos.tipo_semana];

  return (
    <>
      <header className="cabecera">
        <div>
          <h1 className="cabecera__titulo">{datos.dia_nombre}</h1>
          <p className="tenue">{plan?.nombre}</p>
        </div>
        <div className="cabecera__acciones">
          {plan && plan.dias.length > 1 && (
            <nav className="otros-dias" aria-label="Cambiar de día">
              {plan.dias.map((d) => (
                <Link key={d.orden} to={`/entrenar/${d.orden}`} className="chip chip--chico" aria-current={d.orden === datos.dia_orden ? 'page' : undefined}>
                  {d.nombre}
                </Link>
              ))}
            </nav>
          )}
          <span className={`pastilla pastilla--${datos.tipo_semana}`}>{semana.nombre}</span>
        </div>
      </header>
      {datos.tipo_semana !== 'progresion' && <p className="intro">{semana.detalle}</p>}

      <div className="entrenar-tablero">
        <div className="entrenar-ejercicios">
          {lugares.map(({ item, ...lugar }) => {
            const id = lugar.actual.ejercicio.id;
            return (
              <LugarEjercicio
                key={item.ejercicio.id}
                item={item}
                lugar={lugar}
                opciones={opcionesDelLugar(estado, datos.ejercicios, item)}
                onReemplazar={(elegido) => setEstado((previo) => reemplazar(previo, item, elegido))}
                onCrear={() => setGrupoNuevo(item.ejercicio.grupo)}
                onCambiar={(i, cambio) => cambiarFilas(id, (filas) => filas.map((f, j) => (j === i ? { ...f, ...cambio } : f)))}
                calentamiento={(calentamientos[id] ?? []).map((s, i) => ({ ...s, hecha: estado.calentamiento?.[id]?.includes(i) ?? false }))}
                onMarcar={(i) => marcar(lugar.actual, i)}
                onCalentar={(i) => calentar(id, i)}
                onSumar={() => cambiarFilas(id, (filas) => [...filas, { peso: filas.at(-1)?.peso ?? '', reps: '', hecha: false }])}
                onQuitar={() => cambiarFilas(id, (filas) => filas.slice(0, -1))}
              />
            );
          })}
        </div>

        <aside className="tarjeta entrenar-resumen lateral-fijo">
          <div className="resumen-sesion">
            <div className="resumen-sesion__encabezado">
              <span className="rotulo">Avance de hoy</span>
              <span className="cifra tenue">{porcentaje} %</span>
            </div>
            <div className="progreso-pista" aria-hidden="true">
              <span style={{ width: `${porcentaje}%` }} />
            </div>
            <dl className="resumen-sesion__datos">
              <div>
                <dt>Series</dt>
                <dd className="cifra">
                  {hechas} / {seriesTotales}
                </dd>
              </div>
              <div>
                <dt>Ejercicios</dt>
                <dd className="cifra">
                  {ejerciciosCompletos} / {datos.ejercicios.length}
                </dd>
              </div>
              <div>
                <dt>Volumen</dt>
                <dd className="cifra">{kg(volumenHoy)} kg</dd>
              </div>
            </dl>
          </div>
          <label className="campo">
            <span>Notas del día</span>
            <input value={estado.notas} onChange={(e) => setEstado((p) => ({ ...p, notas: e.target.value }))} maxLength={500} placeholder="Cómo te sentiste, molestias…" />
          </label>
          <button type="button" className="boton boton--principal boton--ancho" onClick={terminar} disabled={enviando}>
            {enviando ? 'Guardando…' : `Terminar entrenamiento (${hechas} series)`}
          </button>
          {descartando ? (
            <div className="confirmar">
              <span>¿Descartar lo anotado?</span>
              <button type="button" className="boton boton--chico boton--peligro" onClick={descartar}>
                Sí, descartar
              </button>
              <button type="button" className="boton boton--chico" onClick={() => setDescartando(false)}>
                No
              </button>
            </div>
          ) : (
            <button type="button" className="enlace-boton enlace-boton--tenue" onClick={() => setDescartando(true)}>
              Descartar y empezar de nuevo
            </button>
          )}
        </aside>
      </div>

      <Hoja titulo="Nuevo ejercicio" abierta={grupoNuevo !== null} onCerrar={() => setGrupoNuevo(null)}>
        {grupoNuevo && <FormEjercicio grupoInicial={grupoNuevo} onListo={() => setGrupoNuevo(null)} />}
      </Hoja>

      {descanso && (
        <Descanso
          key={descanso.hasta - descanso.total * 1000}
          hasta={descanso.hasta}
          total={descanso.total}
          onSumar={() => descansar(extenderDescanso(descanso, 15), descanso.siguiente)}
          onCerrar={() => descansar(null)}
        />
      )}
    </>
  );
}

export default function Entrenar() {
  const { dia } = useParams();
  const hoy = useApi('/hoy');
  const entrenamiento = useApi(dia === undefined ? null : `/entrenar/${dia}`);

  if (dia === undefined) {
    if (hoy.datos?.dia_sugerido !== null && hoy.datos?.dia_sugerido !== undefined) {
      return <Navigate to={`/entrenar/${hoy.datos.dia_sugerido}`} replace />;
    }
    if (hoy.datos) return <Navigate to="/rutina" replace />;
    return <Estado datos={null} error={hoy.error} reintentar={hoy.reintentar} />;
  }

  return (
    <Estado datos={entrenamiento.datos} error={entrenamiento.error} reintentar={entrenamiento.reintentar}>
      {entrenamiento.datos && <Sesion key={dia} datos={entrenamiento.datos} plan={hoy.datos?.plan} />}
    </Estado>
  );
}
