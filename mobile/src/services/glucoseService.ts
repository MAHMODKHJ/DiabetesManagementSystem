import api from './api';
import { ApiResponse, PaginatedResponse, GlucoseReading } from '../types';

const glucoseService = {
  getReadings: async (params?: { page?: number; limit?: number; type?: string }): Promise<PaginatedResponse<GlucoseReading>> => {
    const res = await api.get('/glucose', { params });
    return res.data;
  },

  addReading: async (data: {
    value: number;
    unit: string;
    readingType: string;
    notes?: string;
  }): Promise<ApiResponse<GlucoseReading>> => {
    const res = await api.post('/glucose', data);
    return res.data;
  },

  deleteReading: async (id: string): Promise<ApiResponse<null>> => {
    const res = await api.delete(`/glucose/${id}`);
    return res.data;
  },

  getStats: async (): Promise<ApiResponse<any>> => {
    const res = await api.get('/glucose/stats');
    return res.data;
  },
};

export default glucoseService;
