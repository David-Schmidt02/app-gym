import { useState } from 'react';
import { useApp } from '../estado/contextos';
import { api } from '../lib/api';
import { conCalentamiento } from '../lib/calentamiento';
import { GRUPOS, kg } from '../lib/formato';
import { EQUIPOS, OPCIONES_EQUIPO } from '../local/equipos';
import Carrusel from './Carrusel';
import Icono from './Icono';
import IconoMusculo from './IconoMusculo';
import { SelectorOpciones } from './Selectores';

const TIPOS_EJERCICIO = [
  { valor: 'compuesto', nombre: 'Compuesto', detalle: '2:00' },
  { valor: 'aislado', nombre: 'Aislado', detalle: '1:15' },
];

/** Alta y edición de un ejercicio del banco; al editar también se archiva o se borra. */
export default function FormEjercicio({ ejercicio, grupoInicial = 'pecho', onListo }) {
  const { avisar, refrescar } = useApp();
  const [datos, setDatos] = useState(() => ({
    nombre: ejercicio?.nombre ?? '',
    grupo: ejercicio?.grupo ?? grupoInicial,
    tipo: ejercicio?.tipo ?? 'compuesto',
    reps_min: String(ejercicio?.reps_min ?? 8),
    reps_max: String(ejercicio?.reps_max ?? 12),
    equipo: ejercicio?.equipo ?? 'barra',
    calentamiento: ejercicio?.calentamiento,
    notas: ejercicio?.notas ?? '',
  }));
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    const cuerpo = {
      nombre: datos.nombre,
      grupo: datos.grupo,
      tipo: datos.tipo,
      reps_min: Number(datos.reps_min),
      reps_max: Number(datos.reps_max),
      equipo: datos.equipo,
      calentamiento: conCalentamiento(datos),
      notas: datos.notas || null,
    };
    setEnviando(true);
    try {
      await api(ejercicio ? `/ejercicios/${ejercicio.id}` : '/ejercicios', { method: ejercicio ? 'PATCH' : 'POST', body: cuerpo });
      refrescar();
      avisar('Ejercicio guardado');
      onListo();
    } catch (error) {
      avisar(error.message);
      setEnviando(false);
    }
  };

  const archivar = async () => {
    try {
      await api(`/ejercicios/${ejercicio.id}`, { method: 'PATCH', body: { archivado: !ejercicio.archivado } });
      refrescar();
      avisar(ejercicio.archivado ? 'Ejercicio restaurado' : 'Ejercicio archivado');
      onListo();
    } catch (error) {
      avisar(error.message);
    }
  };

  const borrar = async () => {
    try {
      await api(`/ejercicios/${ejercicio.id}`, { method: 'DELETE' });
      refrescar();
      avisar('Ejercicio borrado');
      onListo();
    } catch (error) {
      avisar(error.message);
    }
  };

  return (
    <form className="formulario" onSubmit={enviar}>
      <label className="campo">
        <span>Nombre</span>
        <input value={datos.nombre} onChange={cambiar('nombre')} required maxLength={80} />
      </label>
      <div className="campos-en-fila">
        <SelectorOpciones
          etiqueta="Grupo muscular"
          opciones={GRUPOS.map((g) => ({ ...g, icono: <IconoMusculo grupo={g.valor} tamano={19} conFondo /> }))}
          valor={datos.grupo}
          onCambio={(valor) => setDatos((d) => ({ ...d, grupo: valor }))}
        />
        <SelectorOpciones
          etiqueta="Tipo"
          opciones={TIPOS_EJERCICIO}
          valor={datos.tipo}
          onCambio={(valor) => setDatos((d) => ({ ...d, tipo: valor }))}
        />
        <div className="campo">
          <span aria-hidden="true">Reps mínimas</span>
          <Carrusel
            etiqueta="Reps mínimas"
            valor={Number(datos.reps_min)}
            onCambiar={(n) => setDatos((d) => ({ ...d, reps_min: String(n) }))}
            min={1}
            max={Number(datos.reps_max)}
          />
        </div>
        <div className="campo">
          <span aria-hidden="true">Reps máximas</span>
          <Carrusel
            etiqueta="Reps máximas"
            valor={Number(datos.reps_max)}
            onCambiar={(n) => setDatos((d) => ({ ...d, reps_max: String(n) }))}
            min={Number(datos.reps_min)}
            max={50}
          />
        </div>
      </div>
      <div className="campo">
        <SelectorOpciones
          etiqueta="Con qué se hace"
          opciones={OPCIONES_EQUIPO}
          valor={datos.equipo}
          onCambio={(valor) => setDatos((d) => ({ ...d, equipo: valor }))}
        />
        <p className="tenue">
          Anotás {EQUIPOS[datos.equipo].anotas}. Al completar el rango sube {kg(EQUIPOS[datos.equipo].paso)} kg ({EQUIPOS[datos.equipo].salto}).
        </p>
      </div>
      <label className="interruptor">
        <input type="checkbox" checked={conCalentamiento(datos)} onChange={(e) => setDatos((d) => ({ ...d, calentamiento: e.target.checked }))} />
        Con series de calentamiento
      </label>
      <label className="campo">
        <span>Notas (técnica, máquina, agarre…)</span>
        <input value={datos.notas} onChange={cambiar('notas')} maxLength={300} />
      </label>
      <button type="submit" className="boton boton--principal boton--ancho" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar'}
      </button>
      {ejercicio && (
        <div className="botonera">
          <button type="button" className="boton" onClick={archivar}>
            <Icono nombre={ejercicio.archivado ? 'restaurar' : 'archivar'} tamano={18} />
            {ejercicio.archivado ? 'Restaurar' : 'Archivar'}
          </button>
          <button type="button" className="boton boton--peligro" onClick={borrar}>
            <Icono nombre="borrar" tamano={18} />
            Borrar
          </button>
        </div>
      )}
    </form>
  );
}
