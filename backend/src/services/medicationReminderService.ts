import Medication from '../models/Medication';
import Notification from '../models/Notification';
import User from '../models/User';
import logger from '../utils/logger';

const minuteStart = (date: Date): Date => {
  const result = new Date(date);
  result.setSeconds(0, 0);
  return result;
};

/**
 * Persists due in-app reminders. Exact scheduledFor matching makes the operation
 * restart-safe and idempotent for ordinary single-process deployments.
 * This is not device push delivery; that remains an external integration blocker.
 */
export const createDueMedicationReminders = async (now = new Date()): Promise<number> => {
  const slot = minuteStart(now);
  const time = `${String(slot.getHours()).padStart(2, '0')}:${String(slot.getMinutes()).padStart(2, '0')}`;
  const medications = await Medication.find({
    isActive: true,
    reminderEnabled: true,
    startDate: { $lte: slot },
    $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: slot } }],
    intakeTimes: time,
  });

  let created = 0;
  for (const medication of medications) {
    if (medication.frequency === 'as_needed') continue;
    if (medication.frequency === 'weekly') {
      const startDay = new Date(medication.startDate);
      startDay.setUTCHours(0, 0, 0, 0);
      const slotDay = new Date(slot);
      slotDay.setUTCHours(0, 0, 0, 0);
      const daysSinceStart = Math.floor((slotDay.getTime() - startDay.getTime()) / 86_400_000);
      if (daysSinceStart < 0 || daysSinceStart % 7 !== 0) continue;
    }
    const user = await User.findById(medication.userId).select('notificationPreferences.medicationReminders');
    if (!user?.notificationPreferences.medicationReminders) continue;
    const existing = await Notification.exists({
      userId: medication.userId,
      relatedId: medication._id,
      type: 'medication_reminder',
      scheduledFor: slot,
    });
    if (existing) continue;
    await Notification.create({
      userId: medication.userId,
      type: 'medication_reminder',
      title: 'Medication reminder',
      message: `Time to take ${medication.medicationName} (${medication.dosage} ${medication.dosageUnit}).`,
      severity: 'info',
      relatedId: medication._id,
      relatedModel: 'Medication',
      scheduledFor: slot,
      sentAt: now,
    });
    created += 1;
  }
  return created;
};

export const startMedicationReminderScheduler = (): NodeJS.Timeout => {
  const run = () => createDueMedicationReminders().catch((error) =>
    logger.error(`Medication reminder scheduler failed: ${error}`));
  void run();
  return setInterval(run, 5_000);
};
