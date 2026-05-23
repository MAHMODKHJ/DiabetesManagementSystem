/**
 * Browser Push Notification Service (SRS 3.2.6)
 *
 * Uses the Web Notifications API to deliver real-time alerts to the user.
 * Works when the browser tab is open. For background delivery a service worker
 * would be required; this implementation covers the SRS requirement to
 * "support push notifications" via the standard browser notification channel.
 */

type NotificationType = 'glucose_high' | 'glucose_low' | 'medication_reminder' | 'general';

interface PushNotificationOptions {
  title: string;
  message: string;
  type?: NotificationType;
}

const ICONS: Record<NotificationType, string> = {
  glucose_high: '/icons/glucose-high.png',
  glucose_low: '/icons/glucose-low.png',
  medication_reminder: '/icons/medication.png',
  general: '/icons/general.png',
};

class PushNotificationService {
  private permission: NotificationPermission = 'default';

  /** Request browser notification permission from the user. */
  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      return false;
    }
    if (Notification.permission === 'granted') {
      this.permission = 'granted';
      return true;
    }
    if (Notification.permission === 'denied') {
      this.permission = 'denied';
      return false;
    }

    const result = await Notification.requestPermission();
    this.permission = result;
    return result === 'granted';
  }

  /** Returns true if notifications are currently permitted. */
  isPermitted(): boolean {
    return 'Notification' in window && Notification.permission === 'granted';
  }

  /** Send a browser push notification. Requests permission first if not yet granted. */
  async send(options: PushNotificationOptions): Promise<void> {
    if (!('Notification' in window)) return;

    const permitted = this.isPermitted() || (await this.requestPermission());
    if (!permitted) return;

    const icon = options.type ? ICONS[options.type] : ICONS['general'];

    const notification = new Notification(options.title, {
      body: options.message,
      icon,
      badge: '/icons/badge.png',
      tag: options.type ?? 'general',
      requireInteraction: options.type === 'glucose_high' || options.type === 'glucose_low',
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  }

  /** Send a glucose-high alert notification. */
  async sendGlucoseHighAlert(value: number, unit: string): Promise<void> {
    await this.send({
      title: '⚠️ High Blood Sugar Alert',
      message: `Your blood sugar is ${value} ${unit} — above your target range.`,
      type: 'glucose_high',
    });
  }

  /** Send a glucose-low alert notification. */
  async sendGlucoseLowAlert(value: number, unit: string): Promise<void> {
    await this.send({
      title: '🚨 Low Blood Sugar Alert',
      message: `Your blood sugar is ${value} ${unit} — dangerously low. Please take action immediately.`,
      type: 'glucose_low',
    });
  }

  /** Send a medication reminder notification. */
  async sendMedicationReminder(medicationName: string, time: string): Promise<void> {
    await this.send({
      title: '💊 Medication Reminder',
      message: `Time to take ${medicationName} (scheduled at ${time}).`,
      type: 'medication_reminder',
    });
  }
}

const pushNotificationService = new PushNotificationService();
export default pushNotificationService;
