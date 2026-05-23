import mongoose, { Document, Schema } from 'mongoose';

export interface IFoodItem {
  name: string;
  portion?: string;
  calories?: number;
  carbohydrates?: number;
  sugar?: number;
  protein?: number;
  fat?: number;
}

export interface IMeal extends Document {
  userId: mongoose.Types.ObjectId;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'other';
  mealTime: Date;
  foodItems: IFoodItem[];
  totalCarbohydrates: number;
  totalSugar: number;
  totalCalories: number;
  notes?: string;
  glucoseImpact?: 'low' | 'moderate' | 'high';
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const foodItemSchema = new Schema<IFoodItem>(
  {
    name: { type: String, required: true, trim: true },
    portion: String,
    calories: { type: Number, min: 0 },
    carbohydrates: { type: Number, min: 0 },
    sugar: { type: Number, min: 0 },
    protein: { type: Number, min: 0 },
    fat: { type: Number, min: 0 },
  },
  { _id: false }
);

const mealSchema = new Schema<IMeal>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner', 'snack', 'other'],
      required: [true, 'Meal type is required'],
    },
    mealTime: {
      type: Date,
      required: [true, 'Meal time is required'],
      default: Date.now,
    },
    foodItems: {
      type: [foodItemSchema],
      validate: {
        validator: (items: IFoodItem[]) => items.length > 0,
        message: 'At least one food item is required',
      },
    },
    totalCarbohydrates: {
      type: Number,
      min: [0, 'Carbohydrates cannot be negative'],
      default: 0,
    },
    totalSugar: {
      type: Number,
      min: [0, 'Sugar cannot be negative'],
      default: 0,
    },
    totalCalories: {
      type: Number,
      min: [0, 'Calories cannot be negative'],
      default: 0,
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    glucoseImpact: {
      type: String,
      enum: ['low', 'moderate', 'high'],
    },
    imageUrl: String,
  },
  { timestamps: true }
);

// Auto-calculate totals before saving
mealSchema.pre('save', function (next) {
  if (this.foodItems.length > 0) {
    this.totalCarbohydrates = this.foodItems.reduce(
      (sum, item) => sum + (item.carbohydrates || 0),
      0
    );
    this.totalSugar = this.foodItems.reduce((sum, item) => sum + (item.sugar || 0), 0);
    this.totalCalories = this.foodItems.reduce(
      (sum, item) => sum + (item.calories || 0),
      0
    );

    // Classify glucose impact by carbohydrate content
    if (this.totalCarbohydrates < 30) this.glucoseImpact = 'low';
    else if (this.totalCarbohydrates < 60) this.glucoseImpact = 'moderate';
    else this.glucoseImpact = 'high';
  }
  next();
});

mealSchema.index({ userId: 1, mealTime: -1 });

export default mongoose.model<IMeal>('Meal', mealSchema);
