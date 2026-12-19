import { fechaConDia, nombreGrupo, resumirSeries } from '../lib/formato';
import { EQUIPOS } from '../local/equipos';
import Icono from './Icono';

/** Dorso de la tarjeta: los ejercicios del mismo grupo muscular para hacer hoy en lugar del actual. */
export default function ReemplazosEjercicio({ actual, original, opciones, onElegir, onCrear, onCerrar }) {
  return (
    <section className="tarjeta ejercicio">
      <header className="ejercicio__cabecera">
        <h2 className="tarjeta__titulo">Reemplazar {actual.nombre}</h2>
        <span className="tenue">{nombreGrupo(original.grupo)} · solo por hoy</span>
        <button type="button" className="boton-icono ejercicio__girar" onClick={onCerrar} aria-label="Cancelar el reemplazo" data-foco>
          <Icono nombre="cerrar" tamano={20} />
        </button>
      </header>
      {opciones.length > 0 ? (
        <ul className="renglones">
          {opciones.map((opcion) => {
            const { ejercicio, ultima_vez: ultima } = opcion;
            return (
              <li key={ejercicio.id}>
                <button type="button" className="renglon renglon--boton" onClick={() => onElegir(opcion)}>
                  <span className="renglon__texto">
                    <span className="renglon__titulo">{ejercicio.nombre}</span>
                    <span className="renglon__detalle cifra">
                      {ejercicio.id === original.id ? 'El de la rutina · ' : ''}
                      {EQUIPOS[ejercicio.equipo]?.nombre} · {ultima ? `${resumirSeries(ultima.series)} (${fechaConDia(ultima.fecha)})` : 'sin registros'}
                    </span>
                  </span>
                  <Icono nombre="siguiente" tamano={18} className="tenue" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="tenue">No hay otro ejercicio de este grupo disponible para hoy.</p>
      )}
      <div className="ejercicio__acciones">
        <button type="button" className="boton boton--chico" onClick={onCrear}>
          <Icono nombre="mas" tamano={16} />
          Crear ejercicio
        </button>
      </div>
    </section>
  );
}
