import { Router } from 'express';
import { body } from 'express-validator';
import { isGlucoseValueInRange } from '../utils/healthCalculations';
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
  body('glucoseValue').isFloat().custom((value, { req }) =>
    isGlucoseValueInRange(Number(value), req.body.unit || 'mg/dL'))
    .withMessage('Glucose value must be equivalent to 20-600 mg/dL'),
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
  .put(glucoseValidation, auditLog('UPDATE', 'GlucoseReading'), updateGlucoseReading)
  .delete(auditLog('DELETE', 'GlucoseReading'), deleteGlucoseReading);

export default router;
