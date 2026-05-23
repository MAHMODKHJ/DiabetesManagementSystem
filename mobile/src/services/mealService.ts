import api from './api';
import { ApiResponse, PaginatedResponse, Meal } from '../types';

const mealService = {
  getMeals: async (params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Meal>> => {
    const res = await api.get('/meals', { params });
    return res.data;
  },

  addMeal: async (data: {
    name: string;
    mealType: string;
    calories?: number;
    carbohydrates?: number;
    protein?: number;
    fat?: number;
    notes?: string;
  }): Promise<ApiResponse<Meal>> => {
    const res = await api.post('/meals', data);
    return res.data;
  },

  deleteMeal: async (id: string): Promise<ApiResponse<null>> => {
    const res = await api.delete(`/meals/${id}`);
    return res.data;
  },
};

export default mealService;
