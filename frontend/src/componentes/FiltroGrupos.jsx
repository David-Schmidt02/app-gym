import IconoMusculo from './IconoMusculo';
import { GRUPOS } from '../lib/formato';

/** Chips «Todos» y uno por grupo muscular; tocar el elegido lo suelta. `grupos` limita cuáles se muestran. */
export default function FiltroGrupos({ valor, onCambio, grupos = GRUPOS }) {
  return (
    <div className="chips chips--desplazable" role="group" aria-label="Filtrar por grupo muscular">
      <button type="button" className="chip chip--chico" aria-pressed={valor === ''} onClick={() => onCambio('')}>
        Todos
      </button>
      {grupos.map((g) => (
        <button key={g.valor} type="button" className="chip chip--chico" aria-pressed={valor === g.valor} onClick={() => onCambio(valor === g.valor ? '' : g.valor)}>
          <IconoMusculo grupo={g.valor} tamano={16} />
          {g.nombre}
        </button>
      ))}
    </div>
  );
}
