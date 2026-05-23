import api from './api';
import { ApiResponse, PaginatedResponse, Activity } from '../types';

const activityService = {
  getActivities: async (params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Activity>> => {
    const res = await api.get('/activities', { params });
    return res.data;
  },

  addActivity: async (data: {
    type: string;
    duration: number;
    intensity: string;
    caloriesBurned?: number;
    notes?: string;
  }): Promise<ApiResponse<Activity>> => {
    const res = await api.post('/activities', data);
    return res.data;
  },

  deleteActivity: async (id: string): Promise<ApiResponse<null>> => {
    const res = await api.delete(`/activities/${id}`);
    return res.data;
  },
};

export default activityService;
