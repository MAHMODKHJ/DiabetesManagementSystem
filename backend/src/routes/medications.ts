import { Router } from 'express';
import { body } from 'express-validator';
import {
  addMedication,
  getMedications,
  getMedication,
  updateMedication,
  deleteMedication,
  markMedicationTaken,
  getMedicationAdherence,
} from '../controllers/medicationController';
import { protect } from '../middleware/auth';
import { auditLog } from '../middleware/auditLog';

const router = Router();

const medicationValidation = [
  body('medicationName').trim().notEmpty().withMessage('Medication name is required'),
  body('dosage').trim().notEmpty().withMessage('Dosage is required'),
  body('dosageUnit').optional().trim(),
  body('frequency')
    .isIn(['once_daily', 'twice_daily', 'three_times_daily', 'four_times_daily', 'as_needed', 'weekly'])
    .withMessage('Invalid frequency'),
  body('intakeTimes').isArray({ min: 1 }).withMessage('At least one intake time is required'),
];

router.use(protect);

router.get('/adherence', getMedicationAdherence);
router.route('/')
  .get(getMedications)
  .post(medicationValidation, auditLog('CREATE', 'Medication'), addMedication);
router.route('/:id')
  .get(getMedication)
  .put(auditLog('UPDATE', 'Medication'), updateMedication)
  .delete(auditLog('DELETE', 'Medication'), deleteMedication);
router.post('/:id/taken', auditLog('MARK_TAKEN', 'Medication'), markMedicationTaken);

export default router;
