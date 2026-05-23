import api from './api';
import { Activity, ApiResponse, PaginatedResponse } from '../types';

export interface ActivityInput {
  activityType: string;
  activityDate?: string;
  duration: number;
  durationUnit?: 'minutes' | 'hours';
  caloriesBurned?: number;
  intensity: 'light' | 'moderate' | 'vigorous';
  heartRateAvg?: number;
  distanceKm?: number;
  steps?: number;
  notes?: string;
}

const activityService = {
  add: async (data: ActivityInput): Promise<ApiResponse<Activity>> => {
    const response = await api.post('/activities', data);
    return response.data;
  },

  getAll: async (filters?: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<PaginatedResponse<Activity>> => {
    const response = await api.get('/activities', { params: filters });
    return response.data;
  },

  update: async (id: string, data: Partial<ActivityInput>): Promise<ApiResponse<Activity>> => {
    const response = await api.put(`/activities/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/activities/${id}`);
    return response.data;
  },

  getAnalytics: async (period?: '7d' | '30d'): Promise<ApiResponse<any>> => {
    const response = await api.get('/activities/analytics', { params: { period } });
    return response.data;
  },
};

export default activityService;
