import api from './api';
import { ApiResponse, AuthResponse, User } from '../types';

const authService = {
  login: async (email: string, password: string): Promise<ApiResponse<AuthResponse>> => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },

  register: async (data: {
    name: string;
    email: string;
    password: string;
    role?: string;
    diabetesType?: string;
  }): Promise<ApiResponse<AuthResponse>> => {
    const res = await api.post('/auth/register', data);
    return res.data;
  },

  getProfile: async (): Promise<ApiResponse<User>> => {
    const res = await api.get('/auth/me');
    return res.data;
  },

  updateProfile: async (data: Partial<User>): Promise<ApiResponse<User>> => {
    const res = await api.put('/auth/profile', data);
    return res.data;
  },

  updateSettings: async (data: {
    notificationPreferences?: User['notificationPreferences'];
    settings?: User['settings'];
  }): Promise<ApiResponse<User>> => {
    const res = await api.put('/auth/settings', data);
    return res.data;
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<ApiResponse<{ token: string }>> => {
    const res = await api.put('/auth/change-password', { currentPassword, newPassword });
    return res.data;
  },
};

export default authService;
