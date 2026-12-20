import { fechaConDia } from '../lib/formato';
import Icono from './Icono';

/** Dorso de la tarjeta de hoy: los otros días de la rutina, con la última vez que se hizo cada uno. */
export default function ElegirDia({ dias, ultimasVeces, enviando, onElegir, onCerrar }) {
  return (
    <>
      <header className="dia-cabecera">
        <h2 className="tarjeta__titulo">¿Qué día entrenás hoy?</h2>
        <button type="button" className="boton-icono dia-girar" onClick={onCerrar} aria-label="Cancelar el cambio de día" data-foco>
          <Icono nombre="cerrar" tamano={20} />
        </button>
      </header>
      <ul className="renglones desplazable">
        {dias.map((dia) => {
          const ultima = ultimasVeces[dia.orden];
          return (
            <li key={dia.orden}>
              <button type="button" className="renglon renglon--boton" disabled={enviando} onClick={() => onElegir(dia)}>
                <span className="renglon__texto">
                  <span className="renglon__titulo">{dia.nombre}</span>
                  <span className="renglon__detalle cifra">
                    {dia.ejercicios.length} ejercicios · {ultima ? `última vez ${fechaConDia(ultima)}` : 'sin registros'}
                  </span>
                </span>
                <Icono nombre="siguiente" tamano={18} className="tenue" />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
