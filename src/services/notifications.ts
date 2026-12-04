import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export async function notifierNombreBillets(nb: number) {
  if (!Capacitor.isNativePlatform()) return;

  const perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return;

  await LocalNotifications.schedule({
    notifications: [
      {
        id: 1,
        title: 'OrgaMobile — Mes Billets',
        body: `Vous avez actuellement ${nb} billet${nb > 1 ? 's' : ''}`,
        schedule: { at: new Date(Date.now() + 500) }
      }
    ]
  });
}
