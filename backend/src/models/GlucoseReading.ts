import mongoose, { Document, Schema } from 'mongoose';

export type GlucoseStatus = 'low' | 'normal' | 'high' | 'very_high' | 'very_low';
export type MeasurementContext =
  | 'fasting'
  | 'before_meal'
  | 'after_meal'
  | 'bedtime'
  | 'random'
  | 'exercise';

export interface IGlucoseReading extends Document {
  userId: mongoose.Types.ObjectId;
  glucoseValue: number;
  unit: 'mg/dL' | 'mmol/L';
  measurementTime: Date;
  context: MeasurementContext;
  status: GlucoseStatus;
  notes?: string;
  mealId?: mongoose.Types.ObjectId;
  activityId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const glucoseReadingSchema = new Schema<IGlucoseReading>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    glucoseValue: {
      type: Number,
      required: [true, 'Glucose value is required'],
      min: [20, 'Glucose value must be at least 20 mg/dL'],
      max: [600, 'Glucose value cannot exceed 600 mg/dL'],
    },
    unit: {
      type: String,
      enum: ['mg/dL', 'mmol/L'],
      default: 'mg/dL',
    },
    measurementTime: {
      type: Date,
      required: [true, 'Measurement time is required'],
      default: Date.now,
    },
    context: {
      type: String,
      enum: ['fasting', 'before_meal', 'after_meal', 'bedtime', 'random', 'exercise'],
      required: [true, 'Measurement context is required'],
      default: 'random',
    },
    status: {
      type: String,
      enum: ['low', 'normal', 'high', 'very_high', 'very_low'],
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    mealId: {
      type: Schema.Types.ObjectId,
      ref: 'Meal',
    },
    activityId: {
      type: Schema.Types.ObjectId,
      ref: 'Activity',
    },
  },
  { timestamps: true }
);

// Calculate status before saving based on mg/dL thresholds
glucoseReadingSchema.pre('save', function (next) {
  const value =
    this.unit === 'mmol/L' ? this.glucoseValue * 18.0182 : this.glucoseValue;

  if (value < 54) this.status = 'very_low';
  else if (value < 70) this.status = 'low';
  else if (value <= 180) this.status = 'normal';
  else if (value <= 250) this.status = 'high';
  else this.status = 'very_high';

  next();
});

// Indexes for efficient querying
glucoseReadingSchema.index({ userId: 1, measurementTime: -1 });
glucoseReadingSchema.index({ userId: 1, status: 1 });

export default mongoose.model<IGlucoseReading>('GlucoseReading', glucoseReadingSchema);
