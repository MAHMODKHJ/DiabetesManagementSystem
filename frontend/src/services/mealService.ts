import api from './api';
import { Meal, ApiResponse, PaginatedResponse } from '../types';

export interface MealInput {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'other';
  mealTime?: string;
  foodItems: {
    name: string;
    portion?: string;
    calories?: number;
    carbohydrates?: number;
    sugar?: number;
    protein?: number;
    fat?: number;
  }[];
  notes?: string;
}

const mealService = {
  add: async (data: MealInput): Promise<ApiResponse<Meal>> => {
    const response = await api.post('/meals', data);
    return response.data;
  },

  getAll: async (filters?: {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
    mealType?: string;
  }): Promise<PaginatedResponse<Meal>> => {
    const response = await api.get('/meals', { params: filters });
    return response.data;
  },

  getOne: async (id: string): Promise<ApiResponse<Meal>> => {
    const response = await api.get(`/meals/${id}`);
    return response.data;
  },

  update: async (id: string, data: Partial<MealInput>): Promise<ApiResponse<Meal>> => {
    const response = await api.put(`/meals/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/meals/${id}`);
    return response.data;
  },

  getAnalytics: async (period?: '7d' | '30d'): Promise<ApiResponse<any>> => {
    const response = await api.get('/meals/analytics', { params: { period } });
    return response.data;
  },
};

export default mealService;
