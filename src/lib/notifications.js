import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const CHANNEL_ID = 'oishii-new-orders';
let channelReady = false;
let notifIdCounter = 1000;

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
