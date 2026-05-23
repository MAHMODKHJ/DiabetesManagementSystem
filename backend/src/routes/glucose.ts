import { Router } from 'express';
import { body } from 'express-validator';
import {
  addGlucoseReading,
  getGlucoseReadings,
  getGlucoseReading,
  updateGlucoseReading,
  deleteGlucoseReading,
  getGlucoseAnalytics,
} from '../controllers/glucoseController';
import { protect } from '../middleware/auth';
import { auditLog } from '../middleware/auditLog';

const router = Router();

const glucoseValidation = [
  body('glucoseValue')
    .isFloat({ min: 20, max: 600 })
    .withMessage('Glucose value must be between 20 and 600'),
  body('measurementTime').optional().isISO8601().withMessage('Invalid date format'),
  body('context')
    .isIn(['fasting', 'before_meal', 'after_meal', 'bedtime', 'random', 'exercise'])
    .withMessage('Invalid context'),
  body('unit').optional().isIn(['mg/dL', 'mmol/L']),
];

router.use(protect);

router.get('/analytics', getGlucoseAnalytics);
router.route('/')
  .get(getGlucoseReadings)
  .post(glucoseValidation, auditLog('CREATE', 'GlucoseReading'), addGlucoseReading);
router
  .route('/:id')
  .get(getGlucoseReading)
  .put(auditLog('UPDATE', 'GlucoseReading'), updateGlucoseReading)
  .delete(auditLog('DELETE', 'GlucoseReading'), deleteGlucoseReading);

export default router;
