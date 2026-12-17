import { Response, NextFunction } from 'express';
import GlucoseReading from '../models/GlucoseReading';
import Medication from '../models/Medication';
import Meal from '../models/Meal';
import Activity from '../models/Activity';
import { AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';
import { expectedMedicationOccurrences } from '../utils/healthCalculations';

// @desc    Get dashboard summary for today
// @route   GET /api/reports/dashboard
// @access  Private
export const getDashboardSummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = new Date();
    const userId = new mongoose.Types.ObjectId(req.user!.id);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      latestGlucose,
      todayGlucoseStats,
      todayMedications,
      todayMeals,
      todayActivities,
      weeklyGlucoseAvg,
      recentAlerts,
    ] = await Promise.all([
      // Latest glucose reading
      GlucoseReading.findOne({ userId: req.user!.id }).sort({ measurementTime: -1 }),

      // Today's glucose stats
      GlucoseReading.aggregate([
        { $match: { userId, measurementTime: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            avgGlucose: { $avg: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
            minGlucose: { $min: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
            maxGlucose: { $max: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
            count: { $sum: 1 },
          },
        },
      ]),

      // Today's medications
      Medication.find({ userId: req.user!.id, isActive: true }),

      // Today's meals summary
      Meal.aggregate([
        { $match: { userId, mealTime: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            totalCarbs: { $sum: '$totalCarbohydrates' },
            totalCalories: { $sum: '$totalCalories' },
            mealCount: { $sum: 1 },
          },
        },
      ]),

      // Today's activity summary
      Activity.aggregate([
        { $match: { userId, activityDate: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            totalDuration: { $sum: { $cond: [{ $eq: ['$durationUnit', 'hours'] }, { $multiply: ['$duration', 60] }, '$duration'] } },
            totalCalories: { $sum: '$caloriesBurned' },
            activityCount: { $sum: 1 },
          },
        },
      ]),

      // Weekly glucose averages
      GlucoseReading.aggregate([
        { $match: { userId, measurementTime: { $gte: weekAgo } } },
        {
          $group: {
            _id: { $dayOfWeek: '$measurementTime' },
            avgGlucose: { $avg: '$glucoseValue' },
            date: { $first: '$measurementTime' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Abnormal glucose readings in the last 24h
      GlucoseReading.find({
        userId: req.user!.id,
        measurementTime: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
        status: { $in: ['low', 'high', 'very_low', 'very_high'] },
      }).sort({ measurementTime: -1 }).limit(5),
    ]);

    // Check medication taken status for today
    const todayMedStatus = todayMedications.map((med) => {
      const todayLog = med.takenLog.find(
        (log) => log.date >= todayStart && log.date < todayEnd
      );
      return {
        _id: med._id,
        medicationName: med.medicationName,
        dosage: med.dosage,
        intakeTimes: med.intakeTimes,
        taken: todayLog?.taken || false,
        takenAt: todayLog?.takenAt,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        latestGlucose,
        todayGlucoseStats: todayGlucoseStats[0] || null,
        todayMedications: todayMedStatus,
        todayMeals: todayMeals[0] || { totalCarbs: 0, totalCalories: 0, mealCount: 0 },
        todayActivities: todayActivities[0] || { totalDuration: 0, totalCalories: 0, activityCount: 0 },
        weeklyGlucoseAvg,
        recentAlerts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate weekly/monthly report
// @route   GET /api/reports/generate
// @access  Private
export const generateReport = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { type = 'weekly', startDate, endDate } = req.query;
    const now = new Date();
    const userId = new mongoose.Types.ObjectId(req.user!.id);

    let start: Date;
    let end: Date = now;

    if (startDate && endDate) {
      start = new Date(startDate as string);
      end = new Date(endDate as string);
    } else if (type === 'monthly') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      res.status(400).json({ success: false, message: 'Invalid report date range' });
      return;
    }

    const [glucoseData, medicationData, mealData, activityData] = await Promise.all([
      // Glucose summary
      GlucoseReading.aggregate([
        { $match: { userId, measurementTime: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: {
              year: { $year: '$measurementTime' },
              month: { $month: '$measurementTime' },
              day: { $dayOfMonth: '$measurementTime' },
            },
            avgGlucose: { $avg: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
            minGlucose: { $min: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
            maxGlucose: { $max: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
            count: { $sum: 1 },
            date: { $first: '$measurementTime' },
          },
        },
        { $sort: { date: 1 } },
      ]),

      // Medication adherence
      Medication.find({ userId: req.user!.id, isActive: true }),

      // Meal nutrition totals
      Meal.aggregate([
        { $match: { userId, mealTime: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: null,
            totalCarbs: { $sum: '$totalCarbohydrates' },
            totalCalories: { $sum: '$totalCalories' },
            avgCarbs: { $avg: '$totalCarbohydrates' },
            mealCount: { $sum: 1 },
          },
        },
      ]),

      // Activity totals
      Activity.aggregate([
        { $match: { userId, activityDate: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: null,
            totalDuration: { $sum: { $cond: [{ $eq: ['$durationUnit', 'hours'] }, { $multiply: ['$duration', 60] }, '$duration'] } },
            totalCalories: { $sum: '$caloriesBurned' },
            activityCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Calculate medication adherence
    const medicationAdherence = medicationData.map((med) => {
      const logsInPeriod = med.takenLog.filter((log) => log.date >= start && log.date <= end);
      const takenCount = logsInPeriod.filter((log) => log.taken).length;
      const totalExpected = expectedMedicationOccurrences(
        med.frequency, med.intakeTimes, med.startDate, med.endDate, start, end
      );
      return {
        medicationName: med.medicationName,
        takenCount,
        totalExpected,
        adherenceRate: totalExpected > 0 ? Math.min(100, Math.round((takenCount / totalExpected) * 100)) : 0,
      };
    });

    // Glucose overall stats for the period
    const glucoseOverall = await GlucoseReading.aggregate([
      { $match: { userId, measurementTime: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: null,
          avgGlucose: { $avg: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
          minGlucose: { $min: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
          maxGlucose: { $max: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
          totalReadings: { $sum: 1 },
          inRangeCount: {
            $sum: { $cond: [{ $and: [
              { $gte: [{ $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] }, 70] },
              { $lte: [{ $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] }, 180] }
            ] }, 1, 0] },
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        reportType: type,
        period: { start, end },
        glucose: {
          daily: glucoseData,
          overall: glucoseOverall[0] || null,
        },
        medications: medicationAdherence,
        meals: mealData[0] || null,
        activities: activityData[0] || null,
        generatedAt: new Date(),
      },
    });
  } catch (error) {
    next(error);
  }
};
