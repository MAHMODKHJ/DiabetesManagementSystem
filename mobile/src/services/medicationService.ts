import api from './api';
import { ApiResponse, PaginatedResponse, Medication } from '../types';

const medicationService = {
  getMedications: async (params?: { page?: number; active?: boolean }): Promise<PaginatedResponse<Medication>> => {
    const res = await api.get('/medications', { params });
    return res.data;
  },

  addMedication: async (data: {
    name: string;
    dosage: string;
    frequency: string;
    times: string[];
    startDate: string;
    endDate?: string;
    notes?: string;
  }): Promise<ApiResponse<Medication>> => {
    const res = await api.post('/medications', data);
    return res.data;
  },

  updateMedication: async (id: string, data: Partial<Medication>): Promise<ApiResponse<Medication>> => {
    const res = await api.put(`/medications/${id}`, data);
    return res.data;
  },

  deleteMedication: async (id: string): Promise<ApiResponse<null>> => {
    const res = await api.delete(`/medications/${id}`);
    return res.data;
  },

  markTaken: async (id: string, date?: string): Promise<ApiResponse<Medication>> => {
    const res = await api.post(`/medications/${id}/taken`, {
      date: date || new Date().toISOString().split('T')[0],
      taken: true,
      takenAt: new Date().toISOString(),
    });
    return res.data;
  },
};

export default medicationService;
