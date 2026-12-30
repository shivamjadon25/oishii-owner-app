import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  fetchVapidPublicKey,
  subscribeOwnerPush,
  unsubscribeOwnerPush,
} from './api';

const CHANNEL_ID = 'oishii-new-orders';
let channelReady = false;
let notifIdCounter = 1000;
let swRegistrationPromise = null;

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported() {
  return (
    !Capacitor.isNativePlatform() &&
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function registerOwnerServiceWorker() {
  if (Capacitor.isNativePlatform() || !('serviceWorker' in navigator)) {
    return null;
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export async function getActivePushSubscription() {
  if (!isWebPushSupported()) return null;
  try {
    const reg = await registerOwnerServiceWorker();
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function ensureWebPushSubscription() {
  if (!isWebPushSupported()) {
    return { ok: false, reason: 'unsupported' };
  }
  if (window.Notification.permission !== 'granted') {
    return { ok: false, reason: 'permission_required' };
  }

  try {
    const reg = await registerOwnerServiceWorker();
    if (!reg) return { ok: false, reason: 'sw_failed' };

    const readyReg = (await navigator.serviceWorker.ready) || reg;
    let sub = await readyReg.pushManager.getSubscription();

    if (!sub) {
      const { publicKey, configured } = await fetchVapidPublicKey();
      if (!configured || !publicKey) {
        return { ok: false, reason: 'vapid_missing' };
      }
      sub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    await subscribeOwnerPush(sub.toJSON());
    return { ok: true, subscription: sub };
  } catch (err) {
    return { ok: false, reason: 'error', error: err?.message || 'Push setup failed' };
  }
}

export async function removeWebPushSubscription() {
  if (!isWebPushSupported()) return;
  try {
    const sub = await getActivePushSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await unsubscribeOwnerPush(endpoint).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
  } catch {
    // ignore
  }
}

export async function ensureOrderNotificationChannel() {
  if (!Capacitor.isNativePlatform() || channelReady) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'New Orders',
      description: 'Instant alerts when a customer places a new order',
      importance: 5, // HIGH — heads-up banner + sound
      visibility: 1, // PUBLIC
      sound: 'default',
      vibration: true,
      lights: true,
    });
    channelReady = true;
  } catch {
    // ignore if unsupported
  }
}

export async function checkNotificationPermission() {
  try {
    if (Capacitor.isNativePlatform()) {
      const status = await LocalNotifications.checkPermissions();
      return status.display; // 'granted' | 'denied' | 'prompt'
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return window.Notification.permission; // 'granted' | 'denied' | 'default'
    }
    return 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export async function requestOrderNotificationPermission() {
  try {
    if (Capacitor.isNativePlatform()) {
      await ensureOrderNotificationChannel();
      const status = await LocalNotifications.requestPermissions();
      return status.display;
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const result = await window.Notification.requestPermission();
      return result;
    }
    return 'unsupported';
  } catch {
    return 'denied';
  }
}

export async function sendNewOrderNotification(order) {
  if (!order) return;
  const itemSummary = (order.items || [])
    .map((i) => `${i.qty}× ${i.name}`)
    .join(', ');
  const title = `New Order #${order.id} · ₹${order.total}`;
  const body = `${order.customerName || 'Customer'}${
    itemSummary ? ` — ${itemSummary}` : ''
  }`;

  try {
    if (Capacitor.isNativePlatform()) {
      await ensureOrderNotificationChannel();
      notifIdCounter += 1;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifIdCounter,
            title,
            body,
            channelId: CHANNEL_ID,
            smallIcon: 'ic_launcher',
            extra: { orderId: order.id },
          },
        ],
      });
      return;
    }

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      const reg = await registerOwnerServiceWorker();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/logo.jpg',
          badge: '/logo.jpg',
          tag: `order-${order.id}`,
          renotify: true,
          requireInteraction: true,
          vibrate: [200, 80, 200],
          data: { url: '/', orderId: order.id },
        });
        return;
      }
      new window.Notification(title, {
        body,
        icon: '/logo.jpg',
        tag: `order-${order.id}`,
      });
    }
  } catch {
    // ignore notification errors gracefully
  }
}
