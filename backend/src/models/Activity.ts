import mongoose, { Document, Schema } from 'mongoose';

export interface IActivity extends Document {
  userId: mongoose.Types.ObjectId;
  activityType: string;
  activityDate: Date;
  duration: number;
  durationUnit: 'minutes' | 'hours';
  caloriesBurned: number;
  intensity: 'light' | 'moderate' | 'vigorous';
  heartRateAvg?: number;
  heartRateMax?: number;
  distanceKm?: number;
  steps?: number;
  notes?: string;
  glucoseEffect?: 'decreased' | 'stable' | 'increased';
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    activityType: {
      type: String,
      required: [true, 'Activity type is required'],
      trim: true,
      maxlength: [100, 'Activity type cannot exceed 100 characters'],
    },
    activityDate: {
      type: Date,
      required: [true, 'Activity date is required'],
      default: Date.now,
    },
    duration: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [1, 'Duration must be at least 1'],
    },
    durationUnit: {
      type: String,
      enum: ['minutes', 'hours'],
      default: 'minutes',
    },
    caloriesBurned: {
      type: Number,
      min: [0, 'Calories burned cannot be negative'],
      default: 0,
    },
    intensity: {
      type: String,
      enum: ['light', 'moderate', 'vigorous'],
      required: [true, 'Intensity is required'],
      default: 'moderate',
    },
    heartRateAvg: {
      type: Number,
      min: [30, 'Heart rate too low'],
      max: [250, 'Heart rate too high'],
    },
    heartRateMax: {
      type: Number,
      min: [30, 'Heart rate too low'],
      max: [250, 'Heart rate too high'],
    },
    distanceKm: { type: Number, min: 0 },
    steps: { type: Number, min: 0 },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    glucoseEffect: {
      type: String,
      enum: ['decreased', 'stable', 'increased'],
    },
  },
  { timestamps: true }
);

activitySchema.index({ userId: 1, activityDate: -1 });

export default mongoose.model<IActivity>('Activity', activitySchema);
