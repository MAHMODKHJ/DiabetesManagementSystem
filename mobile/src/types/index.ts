// ─── Auth ───────────────────────────────────────────────────────────────────
export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'patient' | 'doctor' | 'family';
  diabetesType?: string;
  dateOfBirth?: string;
  phone?: string;
  targetGlucoseMin?: number;
  targetGlucoseMax?: number;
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
  };
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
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

export interface AuthResponse {
  user: User;
  token: string;
}

// ─── Glucose ─────────────────────────────────────────────────────────────────
export interface GlucoseReading {
  _id: string;
  userId: string;
  value: number;
  unit: 'mg/dL' | 'mmol/L';
  readingType: 'fasting' | 'postMeal' | 'random' | 'bedtime';
  notes?: string;
  createdAt: string;
}

// ─── Meal ────────────────────────────────────────────────────────────────────
export interface Meal {
  _id: string;
  userId: string;
  name: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  calories?: number;
  carbohydrates?: number;
  protein?: number;
  fat?: number;
  notes?: string;
  createdAt: string;
}

// ─── Medication ───────────────────────────────────────────────────────────────
export interface Medication {
  _id: string;
  userId: string;
  name: string;
  dosage: string;
  frequency: string;
  times: string[];
  startDate: string;
  endDate?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
}

// ─── Activity ────────────────────────────────────────────────────────────────
export interface Activity {
  _id: string;
  userId: string;
  type: string;
  duration: number;
  intensity: 'low' | 'moderate' | 'high';
  caloriesBurned?: number;
  notes?: string;
  createdAt: string;
}

// ─── Notification ────────────────────────────────────────────────────────────
export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'glucose' | 'medication' | 'meal' | 'activity' | 'system';
  isRead: boolean;
  createdAt: string;
}
