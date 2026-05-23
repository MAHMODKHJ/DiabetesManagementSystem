import api from './api';
import { User, ApiResponse } from '../types';

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  role?: 'patient' | 'doctor' | 'family';
  diabetesType?: string;
  dateOfBirth?: string;
  phone?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

const authService = {
  login: async (data: LoginData): Promise<ApiResponse<AuthResponse>> => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  register: async (data: RegisterData): Promise<ApiResponse<AuthResponse>> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  getProfile: async (): Promise<ApiResponse<User>> => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  updateProfile: async (data: Partial<User>): Promise<ApiResponse<User>> => {
    const response = await api.put('/auth/profile', data);
    return response.data;
  },

  updateSettings: async (data: {
    notificationPreferences?: User['notificationPreferences'];
    settings?: User['settings'];
  }): Promise<ApiResponse<User>> => {
    const response = await api.put('/auth/settings', data);
    return response.data;
  },

  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<ApiResponse<{ token: string }>> => {
    const response = await api.put('/auth/change-password', data);
    return response.data;
  },

  shareWith: async (shareWithEmail: string): Promise<ApiResponse<null>> => {
    const response = await api.post('/auth/share', { shareWithEmail });
    return response.data;
  },

  forgotPassword: async (email: string): Promise<ApiResponse<{ resetToken?: string }>> => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (
    token: string,
    password: string
  ): Promise<ApiResponse<{ token: string; user: User }>> => {
    const response = await api.put(`/auth/reset-password/${token}`, { password });
    return response.data;
  },
};

export default authService;
