import { Router } from 'express';
import { body } from 'express-validator';
import {
  addMeal,
  getMeals,
  getMeal,
  updateMeal,
  deleteMeal,
  getMealAnalytics,
} from '../controllers/mealController';
import { protect } from '../middleware/auth';
import { auditLog } from '../middleware/auditLog';

const router = Router();

const mealValidation = [
  body('mealType')
    .isIn(['breakfast', 'lunch', 'dinner', 'snack', 'other'])
    .withMessage('Invalid meal type'),
  body('foodItems').isArray({ min: 1 }).withMessage('At least one food item is required'),
  body('foodItems.*.name').notEmpty().withMessage('Food item name is required'),
  body('foodItems.*.calories').optional().isFloat({ min: 0 }),
  body('foodItems.*.carbohydrates').optional().isFloat({ min: 0 }),
  body('foodItems.*.sugar').optional().isFloat({ min: 0 }),
  body('foodItems.*.protein').optional().isFloat({ min: 0 }),
  body('foodItems.*.fat').optional().isFloat({ min: 0 }),
  body('mealTime').optional().isISO8601().withMessage('Invalid meal time format'),
];

router.use(protect);

router.get('/analytics', getMealAnalytics);
router.route('/')
  .get(getMeals)
  .post(mealValidation, auditLog('CREATE', 'Meal'), addMeal);
router.route('/:id')
  .get(getMeal)
  .put(mealValidation, auditLog('UPDATE', 'Meal'), updateMeal)
  .delete(auditLog('DELETE', 'Meal'), deleteMeal);

export default router;
