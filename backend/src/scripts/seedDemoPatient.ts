import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User';
import GlucoseReading from '../models/GlucoseReading';
import Medication from '../models/Medication';
import Meal from '../models/Meal';
import Activity from '../models/Activity';
import Notification from '../models/Notification';

dotenv.config({ path: '.env' });

const DEMO_EMAIL = 'demo@example.com';
const MARKER = '[Synthetic demonstration data]';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo seeding is blocked in production.');
  }

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/diabetes_management';
  if (!/diabetes_management(?:[/?]|$)/i.test(uri)) {
    throw new Error('Demo seeding requires a local development database named diabetes_management.');
  }

  await mongoose.connect(uri);

  const demoUser = await User.findOne({ email: DEMO_EMAIL, role: 'patient' });
  if (!demoUser) throw new Error(`Existing demo patient account not found: ${DEMO_EMAIL}`);

  await Promise.all([
    GlucoseReading.deleteMany({ userId: demoUser._id, notes: new RegExp(MARKER, 'i') }),
    Medication.deleteMany({ userId: demoUser._id, instructions: new RegExp(MARKER, 'i') }),
    Meal.deleteMany({ userId: demoUser._id, notes: new RegExp(MARKER, 'i') }),
    Activity.deleteMany({ userId: demoUser._id, notes: new RegExp(MARKER, 'i') }),
    Notification.deleteMany({ userId: demoUser._id, message: new RegExp(MARKER, 'i') }),
  ]);

  const now = new Date();
  const atTime = (dayOffset: number, hour: number, minute = 0) => {
    const date = new Date(now);
    date.setDate(date.getDate() - dayOffset);
    date.setHours(hour, minute, 0, 0);
    return date;
  };

  const glucoseDocs = [];
  for (let day = 29; day >= 0; day -= 1) {
    const trend = day % 7 === 0 ? 18 : day % 5 === 0 ? -12 : 0;
    const readings = [
      { hour: 7, minute: 15, context: 'fasting' as const, value: 92 + (day % 5) * 4 + (trend > 0 ? 8 : 0) },
      { hour: 13, minute: 30, context: 'after_meal' as const, value: 138 + (day % 6) * 7 + trend },
      { hour: 20, minute: 45, context: 'bedtime' as const, value: 112 + (day % 4) * 9 - (trend < 0 ? 5 : 0) },
    ];

    if (day === 4) readings[1].value = 58;
    if (day === 11) readings[2].value = 214;
    if (day === 18) readings[0].value = 268;
    if (day === 23) readings[1].value = 49;

    for (const reading of readings) {
      const status = reading.value < 54 ? 'very_low' : reading.value < 70 ? 'low' : reading.value <= 180 ? 'normal' : reading.value <= 250 ? 'high' : 'very_high';
      glucoseDocs.push({
        userId: demoUser._id,
        glucoseValue: reading.value,
        unit: 'mg/dL',
        status,
        measurementTime: atTime(day, reading.hour, reading.minute),
        context: reading.context,
        notes: `${MARKER} Morning-to-evening demonstration reading.`,
      });
    }
  }
  await GlucoseReading.insertMany(glucoseDocs);

  const medications = [
    {
      medicationName: 'DemoGluc A', dosage: '1', dosageUnit: 'demo unit', frequency: 'once_daily', intakeTimes: ['08:00'],
      startDate: atTime(29, 8), isActive: true,
    },
    {
      medicationName: 'DemoDose B', dosage: '1', dosageUnit: 'demo unit', frequency: 'twice_daily', intakeTimes: ['08:00', '20:00'],
      startDate: atTime(29, 8), isActive: true,
    },
    {
      medicationName: 'DemoCare C', dosage: '1', dosageUnit: 'demo unit', frequency: 'once_daily', intakeTimes: ['12:00'],
      startDate: atTime(29, 12), isActive: true,
    },
  ];

  const medicationDocs = [];
  for (const med of medications) {
    const takenLog = [];
    for (let day = 29; day >= 0; day -= 1) {
      for (let dose = 0; dose < med.intakeTimes.length; dose += 1) {
        const date = atTime(day, Number(med.intakeTimes[dose].slice(0, 2)), 5);
        const completed = (day + dose + medications.indexOf(med)) % 9 !== 0;
        const missed = day > 2 && (day + dose * 2 + medications.indexOf(med)) % 17 === 0;
        takenLog.push({
          date,
          taken: completed && !missed,
          takenAt: completed && !missed ? new Date(date.getTime() + 12 * 60000) : undefined,
          notes: missed ? `${MARKER} Missed demonstration entry.` : completed ? `${MARKER} Completed demonstration entry.` : `${MARKER} Pending demonstration entry.`,
        });
      }
    }
    medicationDocs.push(await Medication.create({
      userId: demoUser._id,
      ...med,
      reminderEnabled: true,
      instructions: `${MARKER} Fictional demo schedule only; no clinical recommendation.`,
      takenLog,
    }));
  }

  const mealPlans = [
    { type: 'breakfast' as const, hour: 7, items: [{ name: 'Oats with berries', portion: '1 bowl', calories: 360, carbohydrates: 52, sugar: 14, protein: 12, fat: 9 }] },
    { type: 'lunch' as const, hour: 12, items: [{ name: 'Chicken quinoa salad', portion: '1 plate', calories: 520, carbohydrates: 48, sugar: 8, protein: 38, fat: 16 }] },
    { type: 'dinner' as const, hour: 18, items: [{ name: 'Vegetable tofu bowl', portion: '1 bowl', calories: 610, carbohydrates: 68, sugar: 12, protein: 34, fat: 20 }] },
    { type: 'snack' as const, hour: 15, items: [{ name: 'Apple and yogurt', portion: '1 serving', calories: 210, carbohydrates: 31, sugar: 18, protein: 8, fat: 4 }] },
  ];

  const mealDocs = [];
  for (let day = 29; day >= 0; day -= 1) {
    for (let i = 0; i < mealPlans.length; i += 1) {
      const plan = mealPlans[i];
      const variation = ((day + i) % 4) * 10;
      const foodItems = plan.items.map((item) => ({
        ...item,
        calories: item.calories + variation,
        carbohydrates: item.carbohydrates + (i === 2 ? 5 : 0),
      }));
      const totalCarbohydrates = foodItems.reduce((sum, item) => sum + (item.carbohydrates || 0), 0);
      mealDocs.push({
        userId: demoUser._id,
        mealType: plan.type,
        mealTime: atTime(day, plan.hour, i * 10),
        foodItems,
        totalCalories: foodItems.reduce((sum, item) => sum + (item.calories || 0), 0),
        totalCarbohydrates,
        totalSugar: foodItems.reduce((sum, item) => sum + (item.sugar || 0), 0),
        glucoseImpact: totalCarbohydrates < 30 ? 'low' : totalCarbohydrates < 60 ? 'moderate' : 'high',
        notes: `${MARKER} Fictional nutrition demonstration record.`,
      });
    }
  }
  await Meal.insertMany(mealDocs);

  const activities = [
    { type: 'Walking', intensity: 'light' as const, duration: 35, calories: 145, distance: 2.8, steps: 4200 },
    { type: 'Cycling', intensity: 'moderate' as const, duration: 45, calories: 320, distance: 12.5, steps: 0 },
    { type: 'Running', intensity: 'vigorous' as const, duration: 30, calories: 380, distance: 5.2, steps: 5200 },
    { type: 'Yoga', intensity: 'light' as const, duration: 40, calories: 130, distance: 0, steps: 0 },
    { type: 'Gym workout', intensity: 'moderate' as const, duration: 50, calories: 290, distance: 0, steps: 1800 },
  ];

  const activityDocs = [];
  for (let day = 29; day >= 0; day -= 1) {
    if (day % 2 === 0 || day % 5 === 0) {
      const item = activities[day % activities.length];
      activityDocs.push({
        userId: demoUser._id,
        activityType: item.type,
        activityDate: atTime(day, 16, 20),
        duration: item.duration,
        durationUnit: 'minutes',
        caloriesBurned: item.calories,
        intensity: item.intensity,
        heartRateAvg: item.intensity === 'vigorous' ? 148 : item.intensity === 'moderate' ? 118 : 92,
        distanceKm: item.distance,
        steps: item.steps,
        notes: `${MARKER} Fictional physical activity demonstration record.`,
      });
    }
  }
  await Activity.insertMany(activityDocs);

  const notificationTemplates = [
    ['Medication reminder', 'Synthetic demo reminder: a demonstration medication schedule is available to review.', 'medication_reminder', 'info'],
    ['Weekly report ready', 'Synthetic demo report: 30 days of demonstration health records are available.', 'report_ready', 'info'],
    ['Glucose trend update', 'Synthetic demo glucose history has been added for chart preview.', 'system', 'info'],
    ['Demo schedule note', 'One demonstration medication schedule item has not been marked as completed.', 'medication_missed', 'warning'],
  ] as const;

  for (let i = 0; i < 12; i += 1) {
    const template = notificationTemplates[i % notificationTemplates.length];
    await Notification.create({
      userId: demoUser._id,
      title: template[0],
      message: `${template[1]} ${MARKER}`,
      type: template[2],
      severity: template[3],
      isRead: i % 3 !== 0,
      sentAt: atTime(i % 10, 9, i * 4),
    });
  }

  console.log(`Seeded synthetic demonstration data for ${DEMO_EMAIL}`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
