import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../estado/contextos';
import { api } from '../lib/api';
import { DIAS_SEMANA, diaSemanaNombre, fechaCorta, SEMANAS } from '../lib/formato';
import DiaAgenda from './DiaAgenda';
import Hoja from './Hoja';
import Icono from './Icono';
import TiraBloque from './TiraBloque';

function marcaDe(celda) {
  if (celda.estado === 'hecho') return 'hecho';
  if (celda.estado === 'pendiente') return celda.reprogramado ? 'reprogramado' : 'pendiente';
  return null;
}

/** La semana: en qué punto del bloque cae, cuánto va hecho y sus días, que se tocan para reprogramar. */
export default function CalendarioSemana({ semana, ciclo, hechos, previstos, style }) {
  const { avisar, refrescar } = useApp();
  const navegar = useNavigate();
  const [seleccionada, setSeleccionada] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const hoyFecha = semana.dias.find((d) => d.es_hoy)?.fecha ?? semana.inicio;
  const activa = semana.dias.find((d) => d.fecha === seleccionada) ?? null;
  const titulo = ciclo.tipo === 'adaptacion' ? 'Semana de adaptación' : `Semana ${ciclo.semana_del_bloque} · ${SEMANAS[ciclo.tipo].nombre}`;
  const mismoMes = semana.inicio.slice(0, 7) === semana.fin.slice(0, 7);

  const mover = async (diaOrden, fecha, cascada, mensaje) => {
    setEnviando(true);
    try {
      await api('/agenda/dia', { method: 'PUT', body: { dia_orden: diaOrden, fecha, cascada } });
      setSeleccionada(null);
      refrescar();
      avisar(mensaje);
    } catch (err) {
      avisar(err.message);
    }
    setEnviando(false);
  };

  const reponer = async (ajustes) => {
    try {
      await api('/agenda/semana', { method: 'PUT', body: { ajustes } });
      refrescar();
      avisar('Cambios recuperados');
    } catch (err) {
      avisar(err.message);
    }
  };

  const restaurar = async () => {
    setEnviando(true);
    try {
      const { ajustes_quitados: ajustes } = await api('/agenda/semana', { method: 'DELETE' });
      refrescar();
      avisar('Semana restaurada', { nombre: 'Deshacer', hacer: () => reponer(ajustes) });
    } catch (err) {
      avisar(err.message);
    }
    setEnviando(false);
  };

  const pendientes = semana.dias.filter((d) => d.estado === 'pendiente');
  const movibles = [...pendientes, ...semana.salteados, ...semana.sin_lugar];
  const seToca = (celda) =>
    celda.estado !== 'descanso' || (semana.tiene_calendario && celda.fecha >= hoyFecha && movibles.length > 0);
  const tocar = (celda) => (celda.estado === 'hecho' ? navegar(`/historial/${celda.sesion_id}`) : setSeleccionada(celda.fecha));

  return (
    <section className="tarjeta agenda-semanal" style={style}>
      <header className="dia-cabecera">
        <div>
          <h2 className="tarjeta__titulo">{titulo}</h2>
          <p className="tenue cifra agenda-semanal__resumen">
            {mismoMes ? Number(semana.inicio.slice(8)) : fechaCorta(semana.inicio)} – {fechaCorta(semana.fin)} · {hechos} de {previstos} entrenamientos
          </p>
        </div>
        {!semana.tiene_calendario ? (
          <Link to="/rutina" className="enlace-boton">
            Asignar días
          </Link>
        ) : (
          semana.modificada && (
            <button type="button" className="boton-icono dia-girar" onClick={restaurar} disabled={enviando} aria-label="Restaurar la semana">
              <Icono nombre="deshacer" tamano={18} />
            </button>
          )
        )}
      </header>

      <TiraBloque ciclo={ciclo} />

      <div className="grilla grilla--semana" role="grid" aria-label="Días de la semana">
        {DIAS_SEMANA.map((d, i) => (
          <span key={d.valor} className={`grilla__semana${i >= 5 ? ' es-finde' : ''}`} aria-hidden="true">
            {d.corto}
          </span>
        ))}
        {semana.dias.map((celda) => {
          const marca = marcaDe(celda);
          const detalleAria =
            celda.estado === 'hecho'
              ? `completado: ${celda.dia_nombre}`
              : celda.estado === 'pendiente'
                ? `${celda.reprogramado ? 'reprogramado' : 'programado'}: ${celda.dia_nombre}`
                : 'descanso';
          return (
            <button
              key={celda.fecha}
              type="button"
              className={`grilla__dia${celda.es_hoy ? ' es-hoy' : ''}${marca ? ` es-${marca}` : ''}`}
              aria-pressed={celda.fecha === activa?.fecha}
              aria-label={`${diaSemanaNombre(celda.dia_semana)} ${Number(celda.fecha.slice(8))}, ${detalleAria}`}
              disabled={!seToca(celda)}
              onClick={() => tocar(celda)}
            >
              <span className="grilla__encabezado-dia">
                <span className="grilla__numero">{Number(celda.fecha.slice(8))}</span>
                {celda.estado === 'hecho' && <Icono nombre="listo" tamano={13} grosor={2.6} className="grilla__tilde" />}
              </span>
              <span className="grilla__marcas" aria-hidden="true">
                {marca && <i className={`punto punto--${marca}`} />}
              </span>
              <span className="grilla__etiquetas" aria-hidden="true">
                {marca ? (
                  <span className={`etiqueta etiqueta--${marca}`}>{celda.dia_nombre}</span>
                ) : (
                  <span className="etiqueta-libre">Libre</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {(semana.salteados.length > 0 || semana.sin_lugar.length > 0) && (
        <p className="tenue agenda-nota">
          {semana.salteados.length > 0 && `Salteado esta semana: ${semana.salteados.map((s) => s.dia_nombre).join(', ')}. `}
          {semana.sin_lugar.length > 0 && `Pasa a la próxima semana: ${semana.sin_lugar.map((s) => s.dia_nombre).join(', ')}.`}
        </p>
      )}

      <Hoja
        titulo={activa ? `${diaSemanaNombre(activa.dia_semana)} ${Number(activa.fecha.slice(8))} · ${activa.dia_nombre ?? 'Libre'}` : ''}
        abierta={activa !== null}
        onCerrar={() => setSeleccionada(null)}
      >
        {activa && (
          <DiaAgenda
            celda={activa}
            destinos={semana.dias.filter((d) => d.fecha >= hoyFecha && d.estado !== 'hecho' && d.fecha !== activa.fecha)}
            movibles={movibles}
            hayDespues={pendientes.some((d) => d.fecha > activa.fecha)}
            enviando={enviando}
            onMover={mover}
          />
        )}
      </Hoja>
    </section>
  );
}
