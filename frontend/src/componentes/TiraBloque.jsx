import { useState } from 'react';
import { fechaConDia } from '../lib/formato';

const CARGA = [1, 2, 3, 4];
const DESCARGA = 5;

/** Las cuatro semanas de carga y la de descarga; tocar «Desc.» dice cuándo empieza. */
export default function TiraBloque({ ciclo }) {
  const [abierta, setAbierta] = useState(false);
  const actual = ciclo.semana_del_bloque;
  return (
    <div className={`ciclo ciclo--${ciclo.tipo}`}>
      <ol className="ciclo__tira" aria-label="Semanas del bloque">
        {CARGA.map((n) => (
          <li key={n} className={n === actual ? 'es-actual' : n < actual ? 'es-pasada' : undefined} aria-current={n === actual ? 'step' : undefined}>
            {n}
          </li>
        ))}
        <li className={`es-descarga${actual === DESCARGA ? ' es-actual' : ''}`} aria-current={actual === DESCARGA ? 'step' : undefined}>
          {ciclo.proxima_descarga ? (
            <button type="button" className="ciclo__descarga" aria-expanded={abierta} aria-label="Descarga: ver cuándo empieza" onClick={() => setAbierta((v) => !v)}>
              Desc.
            </button>
          ) : (
            'Desc.'
          )}
        </li>
      </ol>
      {abierta && ciclo.proxima_descarga && <p className="ciclo__pie tenue">Descarga desde el {fechaConDia(ciclo.proxima_descarga)}</p>}
    </div>
  );
}
