import api from './api';
import { GlucoseReading, GlucoseAnalytics, ApiResponse, PaginatedResponse } from '../types';

export interface GlucoseReadingInput {
  glucoseValue: number;
  unit?: 'mg/dL' | 'mmol/L';
  measurementTime?: string;
  context: string;
  notes?: string;
}

export interface GlucoseFilters {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  status?: string;
  context?: string;
}

const glucoseService = {
  add: async (data: GlucoseReadingInput): Promise<ApiResponse<GlucoseReading>> => {
    const response = await api.post('/glucose', data);
    return response.data;
  },

  getAll: async (filters?: GlucoseFilters): Promise<PaginatedResponse<GlucoseReading>> => {
    const response = await api.get('/glucose', { params: filters });
    return response.data;
  },

  getOne: async (id: string): Promise<ApiResponse<GlucoseReading>> => {
    const response = await api.get(`/glucose/${id}`);
    return response.data;
  },

  update: async (id: string, data: Partial<GlucoseReadingInput>): Promise<ApiResponse<GlucoseReading>> => {
    const response = await api.put(`/glucose/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/glucose/${id}`);
    return response.data;
  },

  getAnalytics: async (period?: '7d' | '30d' | '90d'): Promise<ApiResponse<GlucoseAnalytics>> => {
    const response = await api.get('/glucose/analytics', { params: { period } });
    return response.data;
  },
};

export default glucoseService;
