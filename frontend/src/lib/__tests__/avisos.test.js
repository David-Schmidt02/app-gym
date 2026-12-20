import { beforeEach, describe, expect, it, vi } from 'vitest';

const plugin = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  createChannel: vi.fn(),
  checkExactNotificationSetting: vi.fn(),
  schedule: vi.fn(),
  cancel: vi.fn(),
  removeDeliveredNotifications: vi.fn(),
}));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: plugin }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));

import { avisarFinDescanso, cancelarAviso } from '../avisos';

const guardado = new Map();
vi.stubGlobal('localStorage', { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) });

describe('Aviso de fin del descanso', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    guardado.clear();
    plugin.checkPermissions.mockResolvedValue({ display: 'granted' });
    plugin.checkExactNotificationSetting.mockResolvedValue({ exact_alarm: 'granted' });
  });

  it('programa una notificación exacta con el ejercicio que sigue', async () => {
    const hasta = Date.now() + 75_000;
    await avisarFinDescanso(hasta, 'Curl femoral');
    const [aviso] = plugin.schedule.mock.calls[0][0].notifications;
    expect(aviso).toMatchObject({ body: 'Curl femoral', isExactNotification: true, schedule: { allowWhileIdle: true } });
    expect(aviso.schedule.at.getTime()).toBe(hasta + 1000);
  });

  it('si se rechaza el permiso, no programa ni lo vuelve a pedir', async () => {
    plugin.checkPermissions.mockResolvedValue({ display: 'prompt' });
    plugin.requestPermissions.mockResolvedValue({ display: 'denied' });
    await avisarFinDescanso(Date.now() + 75_000, 'Prensa');
    await avisarFinDescanso(Date.now() + 75_000, 'Prensa');
    expect(plugin.requestPermissions).toHaveBeenCalledTimes(1);
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it('cancelar mientras se programa deja el aviso cancelado, aunque algo falle antes', async () => {
    plugin.createChannel.mockRejectedValueOnce(new Error('canal'));
    avisarFinDescanso(Date.now() + 75_000, 'Prensa');
    avisarFinDescanso(Date.now() + 75_000, 'Prensa');
    await cancelarAviso();
    expect(plugin.schedule).toHaveBeenCalledTimes(1);
    expect(plugin.cancel.mock.invocationCallOrder[0]).toBeGreaterThan(plugin.schedule.mock.invocationCallOrder[0]);
  });
});
