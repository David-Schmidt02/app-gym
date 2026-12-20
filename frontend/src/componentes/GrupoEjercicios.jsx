import { useEffect, useRef, useState } from 'react';
import { conCalentamiento } from '../lib/calentamiento';
import { rangoReps } from '../lib/formato';
import { EQUIPOS } from '../local/equipos';
import Icono from './Icono';
import IconoMusculo from './IconoMusculo';

function TarjetaBanco({ ejercicio, onAbrir }) {
  return (
    <button type="button" className="banco-tarjeta" onClick={onAbrir}>
      <span className="banco-tarjeta__nombre">{ejercicio.nombre}</span>
      {ejercicio.notas && <span className="banco-tarjeta__notas">{ejercicio.notas}</span>}
      <span className="banco-tarjeta__pie">
        <span className="cifra">
          {EQUIPOS[ejercicio.equipo]?.nombre} · {rangoReps(ejercicio.reps_min, ejercicio.reps_max)}
          <span className="visualmente-oculto"> repeticiones</span>
        </span>
        {conCalentamiento(ejercicio) && (
          <span className="banco-tarjeta__calentamiento" title="Con calentamiento">
            <Icono nombre="calentamiento" tamano={16} />
            <span className="visualmente-oculto">Con calentamiento</span>
          </span>
        )}
      </span>
    </button>
  );
}

/** Los ejercicios de un grupo muscular en una fila que se desliza con el dedo o con las flechas; `enGrilla` los muestra todos juntos. */
export default function GrupoEjercicios({ grupo, ejercicios, enGrilla, onAbrir, onAgregar }) {
  const fila = useRef(null);
  const [borde, setBorde] = useState({ inicio: true, fin: true });

  useEffect(() => {
    const el = fila.current;
    const medir = () => {
      const inicio = el.scrollLeft <= 1;
      const fin = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      setBorde((previo) => (previo.inicio === inicio && previo.fin === fin ? previo : { inicio, fin }));
    };
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    el.addEventListener('scroll', medir, { passive: true });
    return () => {
      observador.disconnect();
      el.removeEventListener('scroll', medir);
    };
  }, [ejercicios.length, enGrilla]);

  const mover = (sentido) => fila.current.scrollBy({ left: sentido * fila.current.clientWidth * 0.8 });

  return (
    <section className="banco-grupo" aria-label={grupo.nombre}>
      <header className="banco-grupo__cabecera">
        <IconoMusculo grupo={grupo.valor} tamano={21} conFondo className="insignia-musculo--mediana" />
        <h2 className="tarjeta__titulo">
          {grupo.nombre} <span className="tenue cifra">{ejercicios.length}</span>
        </h2>
        {!(borde.inicio && borde.fin) && (
          <div className="banco-grupo__flechas">
            <button type="button" className="boton-icono" onClick={() => mover(-1)} disabled={borde.inicio} aria-label={`${grupo.nombre}: anteriores`}>
              <Icono nombre="anterior" tamano={20} />
            </button>
            <button type="button" className="boton-icono" onClick={() => mover(1)} disabled={borde.fin} aria-label={`${grupo.nombre}: siguientes`}>
              <Icono nombre="siguiente" tamano={20} />
            </button>
          </div>
        )}
      </header>
      <ul ref={fila} className={enGrilla ? 'banco-grupo__grilla' : 'banco-grupo__fila'}>
        {ejercicios.map((e) => (
          <li key={e.id}>
            <TarjetaBanco ejercicio={e} onAbrir={() => onAbrir(e)} />
          </li>
        ))}
        <li>
          <button type="button" className="banco-tarjeta banco-tarjeta--agregar" onClick={onAgregar} aria-label={`Agregar ejercicio de ${grupo.nombre}`}>
            <Icono nombre="mas" tamano={22} />
          </button>
        </li>
      </ul>
    </section>
  );
}
