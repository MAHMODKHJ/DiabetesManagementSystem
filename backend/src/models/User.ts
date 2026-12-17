import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'patient' | 'doctor' | 'family';
  dateOfBirth?: Date;
  phone?: string;
  avatar?: string;
  diabetesType?: 'type1' | 'type2' | 'gestational' | 'prediabetes';
  targetGlucoseMin?: number;
  targetGlucoseMax?: number;
  doctorId?: mongoose.Types.ObjectId;
  sharedWith?: mongoose.Types.ObjectId[];
  notificationPreferences: {
    emailNotifications: boolean;
    glucoseAlerts: boolean;
    medicationReminders: boolean;
    weeklyReports: boolean;
  };
  settings: {
    theme: 'light' | 'dark';
    language: string;
    glucoseUnit: 'mg/dL' | 'mmol/L';
    fontSize: 'small' | 'normal' | 'large' | 'xlarge';
  };
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  generateAuthToken(): string;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'family'],
      default: 'patient',
    },
    dateOfBirth: Date,
    phone: {
      type: String,
      match: [/^\+?[\d\s-]{7,15}$/, 'Please provide a valid phone number'],
    },
    avatar: String,
    diabetesType: {
      type: String,
      enum: ['type1', 'type2', 'gestational', 'prediabetes'],
    },
    targetGlucoseMin: {
      type: Number,
      default: 70,
      min: [40, 'Minimum glucose target cannot be less than 40'],
      max: [200, 'Minimum glucose target cannot exceed 200'],
    },
    targetGlucoseMax: {
      type: Number,
      default: 180,
      min: [80, 'Maximum glucose target cannot be less than 80'],
      max: [400, 'Maximum glucose target cannot exceed 400'],
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    sharedWith: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    notificationPreferences: {
      emailNotifications: { type: Boolean, default: true },
      glucoseAlerts: { type: Boolean, default: true },
      medicationReminders: { type: Boolean, default: true },
      weeklyReports: { type: Boolean, default: false },
    },
    settings: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      language: { type: String, default: 'en' },
      glucoseUnit: { type: String, enum: ['mg/dL', 'mmol/L'], default: 'mg/dL' },
      fontSize: { type: String, enum: ['small', 'normal', 'large', 'xlarge'], default: 'normal' },
    },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    isActive: { type: Boolean, default: true },
    lastLogin: Date,
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare passwords
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate JWT token
userSchema.methods.generateAuthToken = function (): string {
  const secret = process.env.JWT_SECRET!;
  return jwt.sign(
    { id: this._id, email: this.email, role: this.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRE || '7d' } as jwt.SignOptions
  );
};

// Remove password from JSON output
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  return obj;
};

export default mongoose.model<IUser>('User', userSchema);
