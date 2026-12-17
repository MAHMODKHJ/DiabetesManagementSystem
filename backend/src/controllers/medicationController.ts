import { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import Medication from '../models/Medication';
import Notification from '../models/Notification';
import { AuthRequest } from '../middleware/auth';
import { expectedMedicationOccurrences } from '../utils/healthCalculations';

// @desc    Add medication
// @route   POST /api/medications
// @access  Private
export const addMedication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const medication = await Medication.create({ ...req.body, userId: req.user!.id });

    // Confirm reminder configuration. Due reminder events are created by the scheduler.
    if (medication.reminderEnabled) {
      await Notification.create({
        userId: req.user!.id,
        type: 'system',
        title: `Medication added: ${medication.medicationName}`,
        message: `Reminders set for ${medication.medicationName} - ${medication.dosage} ${medication.dosageUnit}. Take at: ${medication.intakeTimes.join(', ')}`,
        severity: 'info',
        relatedId: medication._id as any,
        relatedModel: 'Medication',
      });
    }

    res.status(201).json({ success: true, message: 'Medication added', data: medication });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all medications
// @route   GET /api/medications
// @access  Private
export const getMedications = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { active } = req.query;
    const filter: Record<string, any> = { userId: req.user!.id };
    if (active !== undefined) filter.isActive = active === 'true';

    const medications = await Medication.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: medications });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single medication
// @route   GET /api/medications/:id
// @access  Private
export const getMedication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const medication = await Medication.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!medication) {
      res.status(404).json({ success: false, message: 'Medication not found' });
      return;
    }
    res.status(200).json({ success: true, data: medication });
  } catch (error) {
    next(error);
  }
};

// @desc    Update medication
// @route   PUT /api/medications/:id
// @access  Private
export const updateMedication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const medication = await Medication.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!medication) {
      res.status(404).json({ success: false, message: 'Medication not found' });
      return;
    }
    res.status(200).json({ success: true, message: 'Medication updated', data: medication });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete medication
// @route   DELETE /api/medications/:id
// @access  Private
export const deleteMedication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const medication = await Medication.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
    if (!medication) {
      res.status(404).json({ success: false, message: 'Medication not found' });
      return;
    }
    res.status(200).json({ success: true, message: 'Medication deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark medication as taken for a specific date
// @route   POST /api/medications/:id/taken
// @access  Private
export const markMedicationTaken = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { date, taken, notes } = req.body;

    const medication = await Medication.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!medication) {
      res.status(404).json({ success: false, message: 'Medication not found' });
      return;
    }

    const logDate = new Date(date || Date.now());
    if (Number.isNaN(logDate.getTime())) {
      res.status(400).json({ success: false, message: 'Invalid medication intake date' });
      return;
    }
    const dayStart = new Date(logDate.setHours(0, 0, 0, 0));
    const dayEnd = new Date(logDate.setHours(23, 59, 59, 999));

    // Remove existing log for this date if present
    medication.takenLog = medication.takenLog.filter(
      (log) => !(log.date >= dayStart && log.date <= dayEnd)
    );

    medication.takenLog.push({
      date: new Date(date || Date.now()),
      taken: taken !== undefined ? taken : true,
      takenAt: taken ? new Date() : undefined,
      notes,
    });

    await medication.save();

    res.status(200).json({
      success: true,
      message: `Medication marked as ${taken ? 'taken' : 'not taken'}`,
      data: medication,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get medication adherence statistics
// @route   GET /api/medications/adherence
// @access  Private
export const getMedicationAdherence = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days as string, 10));

    const medications = await Medication.find({ userId: req.user!.id, isActive: true });

    const adherenceData = medications.map((med) => {
      const logsInPeriod = med.takenLog.filter((log) => log.date >= startDate);
      const takenCount = logsInPeriod.filter((log) => log.taken).length;
      const totalExpected = expectedMedicationOccurrences(
        med.frequency, med.intakeTimes, med.startDate, med.endDate, startDate, new Date()
      );

      return {
        medicationId: med._id,
        medicationName: med.medicationName,
        dosage: med.dosage,
        takenCount,
        totalExpected,
        adherenceRate: totalExpected > 0 ? Math.min(100, Math.round((takenCount / totalExpected) * 100)) : 0,
      };
    });

    res.status(200).json({ success: true, data: adherenceData });
  } catch (error) {
    next(error);
  }
};
