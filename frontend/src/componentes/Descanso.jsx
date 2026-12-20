import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cancelarAviso } from '../lib/avisos';
import { faseDescanso } from '../lib/descanso';
import Icono from './Icono';

const TEXTOS = { descanso: 'Descanso', listo: '¡Próxima serie!', pasado: 'A entrenar' };

const reloj = (segundos) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

/**
 * Cuenta entre series: baja hasta `hasta` (ms), vibra y, si la serie no llega, sigue para arriba en otro color.
 * Fuera de `ruta`, la del entrenamiento, tocarla lleva de vuelta.
 */
export default function Descanso({ hasta, total, ruta, onSumar, onCerrar }) {
  const [ahora, setAhora] = useState(() => Date.now());
  const { fase, segundos } = faseDescanso(hasta, ahora);
  const termino = fase !== 'descanso';
  const enEntrenamiento = useLocation().pathname === ruta;
  const Texto = enEntrenamiento ? 'span' : Link;

  useEffect(() => {
    const intervalo = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(intervalo);
  }, []);

  // A la vista alcanza con vibrar; con la pantalla bloqueada avisa la notificación, que se retira al volver
  useEffect(() => {
    if (!termino) return undefined;
    const retirar = () => document.visibilityState === 'visible' && cancelarAviso();
    if (document.visibilityState === 'visible' && Date.now() - hasta < 1000) navigator.vibrate?.([200, 100, 200]);
    retirar();
    document.addEventListener('visibilitychange', retirar);
    return () => document.removeEventListener('visibilitychange', retirar);
  }, [termino, hasta]);

  return (
    <div className={`descanso es-${fase}`} role="timer" aria-live={fase === 'listo' ? 'assertive' : 'off'}>
      <Texto className="descanso__texto" {...(!enEntrenamiento && { to: ruta, title: 'Volver al entrenamiento' })}>
        <Icono nombre="descanso" tamano={20} />
        {TEXTOS[fase]}
        <strong className="cifra">
          {fase === 'pasado' && '+'}
          {reloj(segundos)}
        </strong>
      </Texto>
      {!termino && <span className="descanso__barra" style={{ '--avance': `${Math.min(1, 1 - segundos / total) * 100}%` }} aria-hidden="true" />}
      <button type="button" className="boton boton--chico" onClick={onSumar}>
        +15 s
      </button>
      <button type="button" className="boton-icono" onClick={onCerrar} aria-label="Cerrar descanso">
        <Icono nombre="cerrar" tamano={18} />
      </button>
    </div>
  );
}
