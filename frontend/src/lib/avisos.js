import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const ID = 1;
const CANAL = 'descanso';
const CLAVE_PEDIDO = 'gym.aviso-pedido';
// Con la app a la vista, la pantalla llega a cancelarlo antes de que suene
const DEMORA_MS = 1000;

// De a uno: un aviso cancelado mientras se programa no puede quedar vivo
let cola = Promise.resolve();
const encolar = (tarea) => {
  if (Capacitor.isNativePlatform()) cola = cola.then(tarea).catch(() => {});
  return cola;
};

/** El permiso se pide una sola vez; si se rechaza, queda la cuenta en pantalla. */
async function permitido() {
  const { display } = await LocalNotifications.checkPermissions();
  if (display === 'granted') return true;
  if (localStorage.getItem(CLAVE_PEDIDO)) return false;
  localStorage.setItem(CLAVE_PEDIDO, '1');
  return (await LocalNotifications.requestPermissions()).display === 'granted';
}

/** Programa la notificación del fin del descanso; reemplaza a la anterior. */
export const avisarFinDescanso = (hasta, siguiente) =>
  encolar(async () => {
    if (!(await permitido()) || Date.now() >= hasta) return;
    await LocalNotifications.createChannel({ id: CANAL, name: 'Fin del descanso', importance: 4, visibility: 1, vibration: true });
    const { exact_alarm: exacta } = await LocalNotifications.checkExactNotificationSetting();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: ID,
          title: '¡Próxima serie!',
          body: siguiente,
          channelId: CANAL,
          smallIcon: 'ic_stat_descanso',
          isExactNotification: exacta === 'granted',
          schedule: { at: new Date(hasta + DEMORA_MS), allowWhileIdle: true },
        },
      ],
    });
  });

/** Cancela el aviso pendiente y retira el que ya sonó. */
export const cancelarAviso = () =>
  encolar(async () => {
    await LocalNotifications.cancel({ notifications: [{ id: ID }] });
    await LocalNotifications.removeDeliveredNotifications({ notifications: [{ id: ID, title: '', body: '' }] });
  });
