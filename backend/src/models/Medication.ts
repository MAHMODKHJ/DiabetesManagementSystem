import mongoose, { Document, Schema } from 'mongoose';

export interface IMedication extends Document {
  userId: mongoose.Types.ObjectId;
  medicationName: string;
  dosage: string;
  dosageUnit: string;
  frequency: 'once_daily' | 'twice_daily' | 'three_times_daily' | 'four_times_daily' | 'as_needed' | 'weekly';
  intakeTimes: string[];
  startDate: Date;
  endDate?: Date;
  prescribedBy?: string;
  instructions?: string;
  reminderEnabled: boolean;
  takenLog: {
    date: Date;
    taken: boolean;
    takenAt?: Date;
    notes?: string;
  }[];
  isActive: boolean;
  sideEffects?: string;
  createdAt: Date;
  updatedAt: Date;
}

const medicationSchema = new Schema<IMedication>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    medicationName: {
      type: String,
      required: [true, 'Medication name is required'],
      trim: true,
      maxlength: [100, 'Medication name cannot exceed 100 characters'],
    },
    dosage: {
      type: String,
      required: [true, 'Dosage is required'],
      trim: true,
    },
    dosageUnit: {
      type: String,
      required: [true, 'Dosage unit is required'],
      default: 'mg',
    },
    frequency: {
      type: String,
      enum: ['once_daily', 'twice_daily', 'three_times_daily', 'four_times_daily', 'as_needed', 'weekly'],
      required: [true, 'Frequency is required'],
    },
    intakeTimes: {
      type: [String],
      required: [true, 'Intake times are required'],
      validate: {
        validator: (times: string[]) => times.length > 0,
        message: 'At least one intake time is required',
      },
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
      default: Date.now,
    },
    endDate: Date,
    prescribedBy: {
      type: String,
      maxlength: [100, 'Prescriber name cannot exceed 100 characters'],
    },
    instructions: {
      type: String,
      maxlength: [500, 'Instructions cannot exceed 500 characters'],
    },
    reminderEnabled: {
      type: Boolean,
      default: true,
    },
    takenLog: [
      {
        date: { type: Date, required: true },
        taken: { type: Boolean, default: false },
        takenAt: Date,
        notes: { type: String, maxlength: 200 },
      },
    ],
    isActive: { type: Boolean, default: true },
    sideEffects: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

medicationSchema.index({ userId: 1, isActive: 1 });

export default mongoose.model<IMedication>('Medication', medicationSchema);
