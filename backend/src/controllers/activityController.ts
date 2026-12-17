import { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import Activity from '../models/Activity';
import { AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';

// @desc    Log activity
// @route   POST /api/activities
// @access  Private
export const addActivity = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const activity = await Activity.create({ ...req.body, userId: req.user!.id });
    res.status(201).json({ success: true, message: 'Activity logged', data: activity });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all activities
// @route   GET /api/activities
// @access  Private
export const getActivities = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const filter: Record<string, any> = { userId: req.user!.id };
    if (startDate || endDate) {
      filter.activityDate = {};
      if (startDate) filter.activityDate.$gte = new Date(startDate as string);
      if (endDate) filter.activityDate.$lte = new Date(endDate as string);
    }

    const total = await Activity.countDocuments(filter);
    const activities = await Activity.find(filter)
      .sort({ activityDate: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      data: activities,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update activity
// @route   PUT /api/activities/:id
// @access  Private
export const updateActivity = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const activity = await Activity.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!activity) {
      res.status(404).json({ success: false, message: 'Activity not found' });
      return;
    }
    res.status(200).json({ success: true, message: 'Activity updated', data: activity });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete activity
// @route   DELETE /api/activities/:id
// @access  Private
export const deleteActivity = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const activity = await Activity.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
    if (!activity) {
      res.status(404).json({ success: false, message: 'Activity not found' });
      return;
    }
    res.status(200).json({ success: true, message: 'Activity deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get activity analytics
// @route   GET /api/activities/analytics
// @access  Private
export const getActivityAnalytics = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { period = '7d' } = req.query;
    const userId = new mongoose.Types.ObjectId(req.user!.id);
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '30d': startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
      default: startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const [dailyActivity, activityTypeDistribution, totalStats] = await Promise.all([
      Activity.aggregate([
        { $match: { userId, activityDate: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$activityDate' },
              month: { $month: '$activityDate' },
              day: { $dayOfMonth: '$activityDate' },
            },
            totalDuration: { $sum: { $cond: [{ $eq: ['$durationUnit', 'hours'] }, { $multiply: ['$duration', 60] }, '$duration'] } },
            totalCalories: { $sum: '$caloriesBurned' },
            activityCount: { $sum: 1 },
            date: { $first: '$activityDate' },
          },
        },
        { $sort: { date: 1 } },
      ]),

      Activity.aggregate([
        { $match: { userId, activityDate: { $gte: startDate } } },
        {
          $group: {
            _id: '$activityType',
            count: { $sum: 1 },
            totalDuration: { $sum: { $cond: [{ $eq: ['$durationUnit', 'hours'] }, { $multiply: ['$duration', 60] }, '$duration'] } },
            totalCalories: { $sum: '$caloriesBurned' },
          },
        },
        { $sort: { count: -1 } },
      ]),

      Activity.aggregate([
        { $match: { userId, activityDate: { $gte: startDate } } },
        {
          $group: {
            _id: null,
            totalDuration: { $sum: { $cond: [{ $eq: ['$durationUnit', 'hours'] }, { $multiply: ['$duration', 60] }, '$duration'] } },
            totalCalories: { $sum: '$caloriesBurned' },
            totalActivities: { $sum: 1 },
            avgDuration: { $avg: { $cond: [{ $eq: ['$durationUnit', 'hours'] }, { $multiply: ['$duration', 60] }, '$duration'] } },
          },
        },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: { period, dailyActivity, activityTypeDistribution, totalStats: totalStats[0] || null },
    });
  } catch (error) {
    next(error);
  }
};
