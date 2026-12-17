import { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import GlucoseReading from '../models/GlucoseReading';
import Notification from '../models/Notification';
import { AuthRequest } from '../middleware/auth';
import logger from '../utils/logger';
import User from '../models/User';
import mongoose from 'mongoose';
import { toMgDl } from '../utils/healthCalculations';

// Helper: check glucose and create alert notification
const checkGlucoseAlert = async (userId: string, value: number, unit: string, readingId: string): Promise<void> => {
  const user = await User.findById(userId).select('notificationPreferences.glucoseAlerts');
  if (user?.notificationPreferences.glucoseAlerts === false) return;
  const mgValue = toMgDl(value, unit as 'mg/dL' | 'mmol/L');
  await Notification.deleteMany({ relatedId: readingId, relatedModel: 'GlucoseReading' });

  if (mgValue < 70) {
    await Notification.create({
      userId,
      type: mgValue < 54 ? 'glucose_low' : 'glucose_low',
      title: mgValue < 54 ? '⚠️ Critically Low Glucose!' : '⚠️ Low Glucose Alert',
      message: `Your glucose reading of ${value} ${unit} is ${mgValue < 54 ? 'critically' : ''} below the safe range. Please take action immediately.`,
      severity: mgValue < 54 ? 'critical' : 'warning',
      relatedId: readingId as any,
      relatedModel: 'GlucoseReading',
    });
  } else if (mgValue > 180) {
    await Notification.create({
      userId,
      type: 'glucose_high',
      title: mgValue > 250 ? '⚠️ Critically High Glucose!' : '⚠️ High Glucose Alert',
      message: `Your glucose reading of ${value} ${unit} is ${mgValue > 250 ? 'critically' : ''} above the safe range. Please consult your care plan.`,
      severity: mgValue > 250 ? 'critical' : 'warning',
      relatedId: readingId as any,
      relatedModel: 'GlucoseReading',
    });
  }
};

// @desc    Add glucose reading
// @route   POST /api/glucose
// @access  Private
export const addGlucoseReading = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const reading = await GlucoseReading.create({
      ...req.body,
      userId: req.user!.id,
    });

    // Trigger alerts for abnormal values
    await checkGlucoseAlert(req.user!.id, reading.glucoseValue, reading.unit, reading._id.toString());

    logger.info(`Glucose reading added for user ${req.user!.id}: ${reading.glucoseValue} ${reading.unit}`);

    res.status(201).json({ success: true, message: 'Glucose reading added', data: reading });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all glucose readings (with filters)
// @route   GET /api/glucose
// @access  Private
export const getGlucoseReadings = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page = 1, limit = 20, startDate, endDate, status, context } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const filter: Record<string, any> = { userId: req.user!.id };

    if (startDate || endDate) {
      filter.measurementTime = {};
      if (startDate) filter.measurementTime.$gte = new Date(startDate as string);
      if (endDate) filter.measurementTime.$lte = new Date(endDate as string);
    }
    if (status) filter.status = status;
    if (context) filter.context = context;

    const total = await GlucoseReading.countDocuments(filter);
    const readings = await GlucoseReading.find(filter)
      .sort({ measurementTime: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      data: readings,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single glucose reading
// @route   GET /api/glucose/:id
// @access  Private
export const getGlucoseReading = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const reading = await GlucoseReading.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!reading) {
      res.status(404).json({ success: false, message: 'Reading not found' });
      return;
    }
    res.status(200).json({ success: true, data: reading });
  } catch (error) {
    next(error);
  }
};

// @desc    Update glucose reading
// @route   PUT /api/glucose/:id
// @access  Private
export const updateGlucoseReading = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const reading = await GlucoseReading.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!reading) {
      res.status(404).json({ success: false, message: 'Reading not found' });
      return;
    }
    const allowed = ['glucoseValue', 'unit', 'measurementTime', 'context', 'notes', 'mealId', 'activityId'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) reading.set(field, req.body[field]);
    });
    await reading.save();
    await checkGlucoseAlert(req.user!.id, reading.glucoseValue, reading.unit, reading._id.toString());
    res.status(200).json({ success: true, message: 'Reading updated', data: reading });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete glucose reading
// @route   DELETE /api/glucose/:id
// @access  Private
export const deleteGlucoseReading = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const reading = await GlucoseReading.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
    if (!reading) {
      res.status(404).json({ success: false, message: 'Reading not found' });
      return;
    }
    res.status(200).json({ success: true, message: 'Reading deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get glucose analytics (daily/weekly/monthly averages)
// @route   GET /api/glucose/analytics
// @access  Private
export const getGlucoseAnalytics = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { period = '7d' } = req.query;
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '30d': startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
      case '90d': startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000); break;
      default: startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const [dailyAverages, statusDistribution, contextAnalysis, latestReading] = await Promise.all([
      // Daily average glucose grouped by day
      GlucoseReading.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user!.id),
            measurementTime: { $gte: startDate },
          },
        },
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

      // Status distribution (low/normal/high counts)
      GlucoseReading.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user!.id),
            measurementTime: { $gte: startDate },
          },
        },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      // Average by measurement context
      GlucoseReading.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user!.id),
            measurementTime: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: '$context',
            avgGlucose: { $avg: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
            count: { $sum: 1 },
          },
        },
      ]),

      // Latest reading
      GlucoseReading.findOne({ userId: req.user!.id }).sort({ measurementTime: -1 }),
    ]);

    // Overall stats
    const overallStats = await GlucoseReading.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(req.user!.id),
          measurementTime: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: null,
          avgGlucose: { $avg: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
          minGlucose: { $min: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
          maxGlucose: { $max: { $cond: [{ $eq: ['$unit', 'mmol/L'] }, { $multiply: ['$glucoseValue', 18.0182] }, '$glucoseValue'] } },
          totalReadings: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        period,
        dailyAverages,
        statusDistribution,
        contextAnalysis,
        latestReading,
        overall: overallStats[0] || null,
      },
    });
  } catch (error) {
    next(error);
  }
};
