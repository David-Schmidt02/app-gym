import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';

import { moverDiaAgenda, restaurarSemanaAgenda, semanaActual } from '../agenda';
import { describir, estadoCiclo, fijarCiclo } from '../ciclo';
import { agregar, exportarBase, importarBase, leer, limpiar, listar } from '../db';
import { inferirEquipo, migrarEquipos } from '../equipos';
import {
  actualizarEjercicio,
  crearEjercicio,
  eliminarEjercicio,
  listarEjercicios,
  obtenerEjercicio,
  progresoEjercicio,
  unoRm,
} from '../ejercicios';
import { hoy, lunes, sumarDias } from '../fechas';
import { crearMedicion, eliminarMedicion, listarMediciones } from '../mediciones';
import { crearPlan, listarPlanes, planActivo } from '../planes';
import { despacharApi } from '../router';
import { Accion, bajar, redondear, sugerir } from '../progresion';
import { actualizarBanco, EJERCICIOS_SEMILLA, sembrarSiVacio } from '../semillas';
import { crearSesion, eliminarSesion, entrenamiento, listarSesiones, sesionesDeLaSemana } from '../sesiones';

describe('Local-First Engine Tests', () => {
  beforeEach(async () => {
    const stores = ['perfil', 'ejercicios', 'planes', 'sesiones', 'mediciones', 'agenda', 'ciclo'];
    for (const s of stores) {
      await limpiar(s);
    }
  });

  describe('Semillas y arranque', () => {
    it('siembra la base vacía con ejercicios, rutinas y ciclo inicial', async () => {
      await sembrarSiVacio();
      const ejercicios = await listarEjercicios();
      const planes = await listarPlanes();
      const ciclo = await estadoCiclo();

      expect(ejercicios.length).toBeGreaterThan(20);
      expect(planes.length).toBe(3);
      expect(planes.some((p) => p.activo)).toBe(true);
      expect(ciclo.semana).toBe(0);
      expect(ciclo.tipo).toBe('adaptacion');
    });

    it('siembra cada ejercicio con su equipo y archiva los de peso corporal', async () => {
      await sembrarSiVacio();
      const ejercicios = await listarEjercicios();
      expect(ejercicios.every((e) => e.equipo && e.incremento_kg === undefined)).toBe(true);
      expect(ejercicios.filter((e) => e.archivado).map((e) => e.nombre).sort()).toEqual(
        ['Dominadas', 'Elevación de piernas colgado', 'Fondos en paralelas', 'Fondos entre bancos', 'Rueda abdominal'],
      );
    });
  });

  describe('Equipo de cada ejercicio', () => {
    it('infiere por el nombre el mismo equipo que traen las semillas', () => {
      for (const lista of Object.values(EJERCICIOS_SEMILLA)) {
        for (const [nombre, , , , equipo] of lista) {
          expect([nombre, inferirEquipo(nombre)]).toEqual([nombre, equipo]);
        }
      }
      expect(inferirEquipo('Remo al pecho')).toBe('maquina');
      expect(inferirEquipo('Algo raro', 1)).toBe('mancuerna');
      expect(inferirEquipo('Algo raro', 2.5)).toBe('barra');
    });

    it('migra los ejercicios con incremento a equipo, una sola vez', async () => {
      const id = await agregar('ejercicios', { nombre: 'Curl martillo', grupo: 'biceps', tipo: 'aislado', reps_min: 10, reps_max: 12, incremento_kg: 1, archivado: false });
      const dominadas = await agregar('ejercicios', { nombre: 'Dominadas', grupo: 'espalda', tipo: 'compuesto', reps_min: 5, reps_max: 10, incremento_kg: 2.5, archivado: false });

      await migrarEquipos();
      const curl = await leer('ejercicios', id);
      expect(curl.equipo).toBe('mancuerna');
      expect('incremento_kg' in curl).toBe(false);
      expect((await leer('ejercicios', dominadas)).archivado).toBe(true);

      await actualizarEjercicio(dominadas, { archivado: false });
      await migrarEquipos();
      expect((await leer('ejercicios', dominadas)).archivado).toBe(false);
    });

    it('lista solo los ejercicios entrenados, en el mismo orden que todos', async () => {
      await sembrarSiVacio();
      const todos = await listarEjercicios();
      const [a, b] = [todos[7], todos[2]];
      await crearSesion({ fecha: hoy(), series: [{ ejercicio_id: a.id, peso_kg: 20, reps: 10 }, { ejercicio_id: b.id, peso_kg: 10, reps: 12 }] });
      const hechos = await listarEjercicios({ soloRealizados: true });
      expect(hechos.map((e) => e.id)).toEqual([b.id, a.id]);
    });

    it('rechaza un equipo que no existe', async () => {
      await expect(
        crearEjercicio({ nombre: 'Press', grupo: 'pecho', tipo: 'compuesto', reps_min: 6, reps_max: 10, equipo: 'kettlebell' }),
      ).rejects.toThrow('Elegí con qué se hace');
    });
  });

  describe('Doble progresión', () => {
    const ejCompuesto = {
      id: 1,
      nombre: 'Press banca',
      reps_min: 6,
      reps_max: 10,
      equipo: 'barra',
    };

    it('sugiere peso inicial con reserva en la primera sesión', () => {
      const res = sugerir(ejCompuesto, 3, 'adaptacion', []);
      expect(res.accion).toBe(Accion.PRIMERA);
      expect(res.peso_kg).toBeNull();
      expect(res.motivo).toContain('dejando 3 o 4 en reserva');
    });

    it('sugiere subir peso cuando completó el tope de repeticiones en todas las series', () => {
      const historial = [
        [
          { peso_kg: 80, reps: 10 },
          { peso_kg: 80, reps: 10 },
          { peso_kg: 80, reps: 10 },
        ],
      ];
      const res = sugerir(ejCompuesto, 3, 'progresion', historial);
      expect(res.accion).toBe(Accion.SUBIR);
      expect(res.peso_kg).toBe(85);
      expect(res.motivo).toContain('subí 5 kg (2,5 kg por lado)');
    });

    it('desde un peso fuera de la escala sube al siguiente valor cargable', () => {
      const historial = [[{ peso_kg: 22.5, reps: 10 }, { peso_kg: 22.5, reps: 10 }, { peso_kg: 22.5, reps: 10 }]];
      const res = sugerir(ejCompuesto, 3, 'progresion', historial);
      expect(res.peso_kg).toBe(25);
      expect(res.motivo).toContain('subí 2,5 kg y volvé');
    });

    it('en mancuerna sube de a 2,5 kg', () => {
      const historial = [[{ peso_kg: 12.5, reps: 10 }, { peso_kg: 12.5, reps: 10 }, { peso_kg: 12.5, reps: 10 }]];
      const res = sugerir({ ...ejCompuesto, equipo: 'mancuerna' }, 3, 'progresion', historial);
      expect(res.peso_kg).toBe(15);
    });

    it('redondea al valor cargable más cercano y baja al menos un escalón', () => {
      expect(redondear(34, 5)).toBe(35);
      expect(redondear(10.625, 2.5)).toBe(10);
      expect(bajar(40, 0.85, 5)).toBe(35);
      expect(bajar(10, 0.85, 5)).toBe(5);
      expect(bajar(22.5, 0.9, 5)).toBe(20);
      expect(bajar(5, 0.85, 5)).toBe(5);
    });

    it('sugiere mantener peso cuando aún no completó el tope', () => {
      const historial = [
        [
          { peso_kg: 80, reps: 10 },
          { peso_kg: 80, reps: 9 },
          { peso_kg: 80, reps: 8 },
        ],
      ];
      const res = sugerir(ejCompuesto, 3, 'progresion', historial);
      expect(res.accion).toBe(Accion.MANTENER);
      expect(res.peso_kg).toBe(80);
    });

    it('reduce series y peso en semana de descarga', () => {
      const historial = [
        [
          { peso_kg: 100, reps: 8 },
          { peso_kg: 100, reps: 8 },
          { peso_kg: 100, reps: 8 },
        ],
      ];
      const res = sugerir(ejCompuesto, 3, 'descarga', historial);
      expect(res.accion).toBe(Accion.DESCARGA);
      expect(res.peso_kg).toBe(85);
      expect(res.series).toBe(2);
    });
  });

  describe('Ciclo y semanas', () => {
    it('calcula bloques y semanas de descarga cada 5 semanas', () => {
      const inicio = '2026-10-05';
      expect(describir(0, inicio).tipo).toBe('adaptacion');
      expect(describir(1, inicio).tipo).toBe('progresion');
      expect(describir(1, inicio).semana_del_bloque).toBe(1);
      expect(describir(5, inicio).tipo).toBe('descarga');
      expect(describir(5, inicio).semana_del_bloque).toBe(5);
      expect(describir(6, inicio).tipo).toBe('progresion');
      expect(describir(6, inicio).bloque).toBe(2);
    });

    it('permite fijar la semana actual', async () => {
      await sembrarSiVacio();
      await fijarCiclo(3);
      const estado = await estadoCiclo();
      expect(estado.semana).toBe(3);
      expect(estado.tipo).toBe('progresion');
    });
  });

  describe('Agenda semanal y calendario inteligente', () => {
    it('genera la grilla semanal y permite mover días con cascada', async () => {
      await sembrarSiVacio();
      const plan = await planActivo();
      expect(plan).not.toBeNull();

      const semana = await semanaActual(plan);
      expect(semana.dias.length).toBe(7);
      expect(semana.tiene_calendario).toBe(true);

      const hoyFecha = hoy();
      const jueves = sumarDias(lunes(hoyFecha), 3);
      const diaObjetivo = jueves < hoyFecha ? hoyFecha : jueves; // No se puede mover a un día que ya pasó

      // Reprogramar día 0
      const semanaModificada = await moverDiaAgenda(plan, {
        dia_orden: 0,
        fecha: diaObjetivo,
        cascada: true,
      });

      expect(semanaModificada.modificada).toBe(true);

      // Restaurar semana
      const restaurada = await restaurarSemanaAgenda(plan);
      expect(restaurada.modificada).toBe(false);
    });
  });

  describe('CRUD de Ejercicios y Progreso', () => {
    it('crea, actualiza y calcula 1RM Epley', async () => {
      const ej = await crearEjercicio({
        nombre: 'Fondos lastrados',
        grupo: 'pecho',
        tipo: 'compuesto',
        reps_min: 6,
        reps_max: 10,
        equipo: 'barra',
      });

      expect(ej.id).toBeDefined();
      expect(unoRm(100, 10)).toBe(133.3);

      const actualizado = await actualizarEjercicio(ej.id, { equipo: 'maquina' });
      expect(actualizado.equipo).toBe('maquina');

      const progreso = await progresoEjercicio(ej.id);
      expect(progreso.ejercicio.nombre).toBe('Fondos lastrados');
      expect(progreso.puntos).toEqual([]);

      await eliminarEjercicio(ej.id);
      await expect(obtenerEjercicio(ej.id)).rejects.toThrow();
    });
  });

  describe('CRUD de Sesiones y Registro', () => {
    it('guarda una sesión y actualiza el conteo semanal', async () => {
      await sembrarSiVacio();
      const plan = await planActivo();
      const ejercicios = await listarEjercicios();

      const sesion = await crearSesion({
        fecha: hoy(),
        plan_id: plan.id,
        dia_orden: 0,
        dia_nombre: 'Día A',
        series: [
          { ejercicio_id: ejercicios[0].id, peso_kg: 60, reps: 10 },
          { ejercicio_id: ejercicios[0].id, peso_kg: 60, reps: 10 },
        ],
      });

      expect(sesion.id).toBeDefined();
      expect(sesion.tipo_semana).toBeDefined();

      const conteo = await sesionesDeLaSemana();
      expect(conteo).toBe(1);

      const lista = await listarSesiones();
      expect(lista.length).toBe(1);

      await eliminarSesion(sesion.id);
      expect(await sesionesDeLaSemana()).toBe(0);
    });
  });

  describe('Reemplazos de un ejercicio', () => {
    const NUEVO = 'Peso muerto rumano con mancuernas';

    it('ofrece los del mismo grupo que no están en el día, con su historial y su sugerencia', async () => {
      await sembrarSiVacio();
      const porNombre = Object.fromEntries((await listarEjercicios()).map((e) => [e.nombre, e]));
      const plan = await crearPlan({
        nombre: 'Prueba',
        dias: [{ nombre: 'Pierna', ejercicios: [{ ejercicio_id: porNombre['Curl femoral'].id, series: 3 }, { ejercicio_id: porNombre['Hip thrust'].id, series: 4 }] }],
      });
      await crearSesion({ fecha: hoy(), series: [{ ejercicio_id: porNombre[NUEVO].id, peso_kg: 15, reps: 12 }] });

      const { ejercicios } = await entrenamiento(0, plan.id);
      const curl = ejercicios[0];
      expect(curl.reemplazos.map((r) => r.ejercicio.nombre)).toEqual([NUEVO, 'Peso muerto', 'Peso muerto rumano']);
      expect(curl.reemplazos[0].ultima_vez.series[0].peso_kg).toBe(15);
      expect(curl.reemplazos[0].sugerencia).toMatchObject({ accion: Accion.MANTENER, peso_kg: 15, series: 3 });
      expect(curl.ultima_vez).toBeNull();
    });

    it('suma el ejercicio nuevo a un banco ya instalado, una sola vez', async () => {
      await agregar('ejercicios', { nombre: 'Curl femoral', grupo: 'isquios', tipo: 'aislado', reps_min: 10, reps_max: 15, equipo: 'maquina', archivado: false });
      await actualizarBanco();
      const nuevo = (await listarEjercicios()).find((e) => e.nombre === NUEVO);
      expect(nuevo).toMatchObject({ grupo: 'isquios', equipo: 'mancuerna', reps_min: 8, reps_max: 12, archivado: false });

      await eliminarEjercicio(nuevo.id);
      await actualizarBanco();
      expect((await listarEjercicios()).some((e) => e.nombre === NUEVO)).toBe(false);
    });

    it('no lo duplica si ya estaba creado a mano', async () => {
      await agregar('ejercicios', { nombre: 'peso muerto rumano con mancuernas', grupo: 'isquios', tipo: 'compuesto', reps_min: 6, reps_max: 10, equipo: 'mancuerna', archivado: false });
      await actualizarBanco();
      expect((await listarEjercicios()).length).toBe(1);
    });
  });

  describe('Mediciones', () => {
    it('registra peso y medidas corporales', async () => {
      const m = await crearMedicion({
        fecha: hoy(),
        peso_kg: 78.5,
        cintura_cm: 82,
      });

      expect(m.id).toBeDefined();
      expect(m.peso_kg).toBe(78.5);

      const lista = await listarMediciones();
      expect(lista.length).toBe(1);

      await eliminarMedicion(m.id);
      expect((await listarMediciones()).length).toBe(0);
    });
  });

  describe('Respaldo JSON', () => {
    it('exporta e importa la base completa manteniendo la integridad', async () => {
      await sembrarSiVacio();
      const planes = await listarPlanes();

      const respaldo = await exportarBase();
      expect(respaldo.version).toBe(1);
      expect(respaldo.datos.ejercicios.length).toBeGreaterThan(0);
      expect(respaldo.datos.planes.length).toBe(planes.length);

      // Limpiar y restaurar
      await limpiar('ejercicios');
      await limpiar('planes');
      expect((await listar('ejercicios')).length).toBe(0);

      await importarBase(respaldo);
      const restaurados = await listarPlanes();
      expect(restaurados.length).toBe(planes.length);
    });

    it('un respaldo anterior al equipo se migra al restaurarlo', async () => {
      const viejo = { version: 1, datos: { ejercicios: [{ id: 1, nombre: 'Prensa', grupo: 'cuadriceps', tipo: 'compuesto', reps_min: 10, reps_max: 12, incremento_kg: 10, archivado: false }] } };
      await despacharApi('/backup/importar', { method: 'POST', body: viejo });
      expect((await obtenerEjercicio(1)).equipo).toBe('maquina');
    });
  });
});
