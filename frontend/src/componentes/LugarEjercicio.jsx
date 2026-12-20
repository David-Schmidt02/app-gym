import { useState } from 'react';
import { useAtras } from '../estado/useAtras';
import { useGiro } from '../estado/useGiro';
import ReemplazosEjercicio from './ReemplazosEjercicio';
import TarjetaEjercicio from './TarjetaEjercicio';

/** Un lugar de la rutina de hoy: de frente el ejercicio, en el dorso con qué reemplazarlo. */
export default function LugarEjercicio({ item, lugar, opciones, onReemplazar, onCrear, ...acciones }) {
  const [eligiendo, setEligiendo] = useState(false);
  const [ref, girar] = useGiro();
  const cerrar = () => girar(() => setEligiendo(false));
  useAtras(eligiendo, cerrar);
  const elegir = (opcion) =>
    girar(() => {
      onReemplazar(opcion);
      setEligiendo(false);
    });

  return (
    <div ref={ref}>
      {eligiendo ? (
        <ReemplazosEjercicio
          actual={lugar.actual.ejercicio}
          original={item.ejercicio}
          opciones={opciones}
          onElegir={elegir}
          onCrear={onCrear}
          onCerrar={cerrar}
        />
      ) : (
        <TarjetaEjercicio
          item={lugar.actual}
          filas={lugar.filas}
          previos={lugar.previos}
          original={lugar.esReemplazo ? item.ejercicio : null}
          onAbrirReemplazos={() => girar(() => setEligiendo(true))}
          onVolver={() => elegir(item)}
          {...acciones}
        />
      )}
    </div>
  );
}
