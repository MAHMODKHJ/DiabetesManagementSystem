import { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import Meal from '../models/Meal';
import { AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';

// @desc    Log meal
// @route   POST /api/meals
// @access  Private
export const addMeal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const meal = await Meal.create({ ...req.body, userId: req.user!.id });
    res.status(201).json({ success: true, message: 'Meal logged', data: meal });
  } catch (error) {
    next(error);
  }
};

// @desc    Get meals with filters
// @route   GET /api/meals
// @access  Private
export const getMeals = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page = 1, limit = 20, startDate, endDate, mealType } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const filter: Record<string, any> = { userId: req.user!.id };
    if (startDate || endDate) {
      filter.mealTime = {};
      if (startDate) filter.mealTime.$gte = new Date(startDate as string);
      if (endDate) filter.mealTime.$lte = new Date(endDate as string);
    }
    if (mealType) filter.mealType = mealType;

    const total = await Meal.countDocuments(filter);
    const meals = await Meal.find(filter)
      .sort({ mealTime: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      data: meals,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single meal
// @route   GET /api/meals/:id
// @access  Private
export const getMeal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const meal = await Meal.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!meal) {
      res.status(404).json({ success: false, message: 'Meal not found' });
      return;
    }
    res.status(200).json({ success: true, data: meal });
  } catch (error) {
    next(error);
  }
};

// @desc    Update meal
// @route   PUT /api/meals/:id
// @access  Private
export const updateMeal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const meal = await Meal.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!meal) {
      res.status(404).json({ success: false, message: 'Meal not found' });
      return;
    }
    const allowed = ['mealType', 'mealTime', 'foodItems', 'notes', 'imageUrl'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) meal.set(field, req.body[field]);
    });
    await meal.save();
    res.status(200).json({ success: true, message: 'Meal updated', data: meal });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete meal
// @route   DELETE /api/meals/:id
// @access  Private
export const deleteMeal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const meal = await Meal.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
    if (!meal) {
      res.status(404).json({ success: false, message: 'Meal not found' });
      return;
    }
    res.status(200).json({ success: true, message: 'Meal deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get meal analytics
// @route   GET /api/meals/analytics
// @access  Private
export const getMealAnalytics = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { period = '7d' } = req.query;
    const userId = new mongoose.Types.ObjectId(req.user!.id);
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '30d': startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
      default: startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const [dailyNutrition, mealTypeDistribution, avgNutrition] = await Promise.all([
      Meal.aggregate([
        { $match: { userId, mealTime: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$mealTime' },
              month: { $month: '$mealTime' },
              day: { $dayOfMonth: '$mealTime' },
            },
            totalCarbs: { $sum: '$totalCarbohydrates' },
            totalSugar: { $sum: '$totalSugar' },
            totalCalories: { $sum: '$totalCalories' },
            mealCount: { $sum: 1 },
            date: { $first: '$mealTime' },
          },
        },
        { $sort: { date: 1 } },
      ]),

      Meal.aggregate([
        { $match: { userId, mealTime: { $gte: startDate } } },
        { $group: { _id: '$mealType', count: { $sum: 1 }, avgCarbs: { $avg: '$totalCarbohydrates' } } },
      ]),

      Meal.aggregate([
        { $match: { userId, mealTime: { $gte: startDate } } },
        {
          $group: {
            _id: null,
            avgCarbs: { $avg: '$totalCarbohydrates' },
            avgSugar: { $avg: '$totalSugar' },
            avgCalories: { $avg: '$totalCalories' },
            totalMeals: { $sum: 1 },
          },
        },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: { period, dailyNutrition, mealTypeDistribution, avgNutrition: avgNutrition[0] || null },
    });
  } catch (error) {
    next(error);
  }
};
