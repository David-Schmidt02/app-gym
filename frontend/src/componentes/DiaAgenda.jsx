import { useState } from 'react';
import { Link } from 'react-router-dom';
import { diaSemanaCorto, diaSemanaNombre, fechaConDia } from '../lib/formato';
import Icono from './Icono';

const enMinuscula = (celda) => diaSemanaNombre(celda.dia_semana).toLowerCase();

/** Contenido de la hoja de un día: entrenar, mover o saltear lo programado, o traer algo a un día libre. */
export default function DiaAgenda({ celda, destinos, movibles, hayDespues, enviando, onMover }) {
  const [cascada, setCascada] = useState(true);

  if (celda.estado === 'descanso') {
    return (
      <div className="dia-agenda">
        <h3 className="rotulo">Entrenar ese día</h3>
        {movibles.map((item) => (
          <button
            key={item.dia_orden}
            type="button"
            className="boton boton--ancho"
            disabled={enviando}
            onClick={() => onMover(item.dia_orden, celda.fecha, true, `${item.dia_nombre} agendado el ${enMinuscula(celda)}`)}
          >
            {item.dia_nombre}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="dia-agenda">
      {celda.reprogramado && celda.fecha_original && <p className="tenue">Reprogramado del {fechaConDia(celda.fecha_original)}</p>}
      <Link to={`/entrenar/${celda.dia_orden}`} className="boton boton--principal boton--ancho">
        <Icono nombre="empezar" tamano={18} />
        Entrenar
      </Link>
      {destinos.length > 0 && (
        <>
          <h3 className="rotulo">Mover a</h3>
          <div className="dia-agenda__destinos">
            {destinos.map((d) => (
              <button
                key={d.fecha}
                type="button"
                className="boton dia-agenda__destino"
                disabled={enviando}
                onClick={() => onMover(celda.dia_orden, d.fecha, cascada, `${celda.dia_nombre} movido al ${enMinuscula(d)}`)}
              >
                <span>
                  {diaSemanaCorto(d.dia_semana)} {Number(d.fecha.slice(8))}
                </span>
                <small className="tenue">{d.dia_nombre ?? 'Libre'}</small>
              </button>
            ))}
          </div>
          {hayDespues && (
            <label className="interruptor">
              <input type="checkbox" checked={cascada} onChange={(e) => setCascada(e.target.checked)} />
              Reacomodar los días que siguen
            </label>
          )}
        </>
      )}
      <button
        type="button"
        className="boton boton--ancho"
        disabled={enviando}
        onClick={() => onMover(celda.dia_orden, null, cascada, `${celda.dia_nombre} salteado por esta semana`)}
      >
        Saltear esta semana
      </button>
    </div>
  );
}
