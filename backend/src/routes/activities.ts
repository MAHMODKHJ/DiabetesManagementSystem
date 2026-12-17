import { Router } from 'express';
import { body } from 'express-validator';
import {
  addActivity,
  getActivities,
  updateActivity,
  deleteActivity,
  getActivityAnalytics,
} from '../controllers/activityController';
import { protect } from '../middleware/auth';
import { auditLog } from '../middleware/auditLog';

const router = Router();

const activityValidation = [
  body('activityType').trim().notEmpty().withMessage('Activity type is required'),
  body('duration').isFloat({ min: 1 }).withMessage('Duration must be at least 1'),
  body('intensity')
    .isIn(['light', 'moderate', 'vigorous'])
    .withMessage('Invalid intensity level'),
  body('activityDate').optional().isISO8601(),
  body('durationUnit').optional().isIn(['minutes', 'hours']),
  body('caloriesBurned').optional().isFloat({ min: 0 }),
  body('steps').optional().isInt({ min: 0 }),
];

router.use(protect);

router.get('/analytics', getActivityAnalytics);
router.route('/')
  .get(getActivities)
  .post(activityValidation, auditLog('CREATE', 'Activity'), addActivity);
router.route('/:id')
  .put(activityValidation, auditLog('UPDATE', 'Activity'), updateActivity)
  .delete(auditLog('DELETE', 'Activity'), deleteActivity);

export default router;
