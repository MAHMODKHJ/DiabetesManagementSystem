// ============================================================
// Shared TypeScript Types for DiabetesManager Frontend
// ============================================================

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'patient' | 'doctor' | 'family';
  dateOfBirth?: string;
  phone?: string;
  avatar?: string;
  diabetesType?: 'type1' | 'type2' | 'gestational' | 'prediabetes';
  targetGlucoseMin?: number;
  targetGlucoseMax?: number;
  doctorId?: string;
  sharedWith?: string[];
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
    fontSize?: 'small' | 'normal' | 'large' | 'xlarge';
  };
  lastLogin?: string;
  createdAt: string;
}

export type GlucoseStatus = 'low' | 'normal' | 'high' | 'very_high' | 'very_low';
export type MeasurementContext =
  | 'fasting'
  | 'before_meal'
  | 'after_meal'
  | 'bedtime'
  | 'random'
  | 'exercise';

export interface GlucoseReading {
  _id: string;
  userId: string;
  glucoseValue: number;
  unit: 'mg/dL' | 'mmol/L';
  measurementTime: string;
  context: MeasurementContext;
  status: GlucoseStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type MedicationFrequency =
  | 'once_daily'
  | 'twice_daily'
  | 'three_times_daily'
  | 'four_times_daily'
  | 'as_needed'
  | 'weekly';

export interface MedicationLog {
  date: string;
  taken: boolean;
  takenAt?: string;
  notes?: string;
}

export interface Medication {
  _id: string;
  userId: string;
  medicationName: string;
  dosage: string;
  dosageUnit: string;
  frequency: MedicationFrequency;
  intakeTimes: string[];
  startDate: string;
  endDate?: string;
  prescribedBy?: string;
  instructions?: string;
  reminderEnabled: boolean;
  takenLog: MedicationLog[];
  isActive: boolean;
  sideEffects?: string;
  createdAt: string;
}

export interface FoodItem {
  name: string;
  portion?: string;
  calories?: number;
  carbohydrates?: number;
  sugar?: number;
  protein?: number;
  fat?: number;
}

export interface Meal {
  _id: string;
  userId: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'other';
  mealTime: string;
  foodItems: FoodItem[];
  totalCarbohydrates: number;
  totalSugar: number;
  totalCalories: number;
  notes?: string;
  glucoseImpact?: 'low' | 'moderate' | 'high';
  createdAt: string;
}

export interface Activity {
  _id: string;
  userId: string;
  activityType: string;
  activityDate: string;
  duration: number;
  durationUnit: 'minutes' | 'hours';
  caloriesBurned: number;
  intensity: 'light' | 'moderate' | 'vigorous';
  heartRateAvg?: number;
  distanceKm?: number;
  steps?: number;
  notes?: string;
  glucoseEffect?: 'decreased' | 'stable' | 'increased';
  createdAt: string;
}

export type NotificationType =
  | 'glucose_high'
  | 'glucose_low'
  | 'medication_reminder'
  | 'medication_missed'
  | 'report_ready'
  | 'system';

export interface Notification {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  severity: 'info' | 'warning' | 'critical';
  createdAt: string;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: { msg: string; param: string }[];
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  unreadCount?: number;
}

// Dashboard types
export interface DashboardSummary {
  latestGlucose: GlucoseReading | null;
  todayGlucoseStats: {
    avgGlucose: number;
    minGlucose: number;
    maxGlucose: number;
    count: number;
  } | null;
  todayMedications: {
    _id: string;
    medicationName: string;
    dosage: string;
    intakeTimes: string[];
    taken: boolean;
    takenAt?: string;
  }[];
  todayMeals: {
    totalCarbs: number;
    totalCalories: number;
    mealCount: number;
  };
  todayActivities: {
    totalDuration: number;
    totalCalories: number;
    activityCount: number;
  };
  weeklyGlucoseAvg: { _id: number; avgGlucose: number; date: string }[];
  recentAlerts: GlucoseReading[];
}

// Analytics types
export interface GlucoseAnalytics {
  period: string;
  dailyAverages: {
    _id: { year: number; month: number; day: number };
    avgGlucose: number;
    minGlucose: number;
    maxGlucose: number;
    count: number;
    date: string;
  }[];
  statusDistribution: { _id: GlucoseStatus; count: number }[];
  contextAnalysis: { _id: MeasurementContext; avgGlucose: number; count: number }[];
  latestReading: GlucoseReading | null;
  overall: {
    avgGlucose: number;
    minGlucose: number;
    maxGlucose: number;
    totalReadings: number;
  } | null;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
