import api from './api';
import { Medication, ApiResponse } from '../types';

export interface MedicationInput {
  medicationName: string;
  dosage: string;
  dosageUnit?: string;
  frequency: string;
  intakeTimes: string[];
  startDate?: string;
  endDate?: string;
  prescribedBy?: string;
  instructions?: string;
  reminderEnabled?: boolean;
  sideEffects?: string;
}

const medicationService = {
  add: async (data: MedicationInput): Promise<ApiResponse<Medication>> => {
    const response = await api.post('/medications', data);
    return response.data;
  },

  getAll: async (activeOnly?: boolean): Promise<ApiResponse<Medication[]>> => {
    const response = await api.get('/medications', {
      params: activeOnly !== undefined ? { active: activeOnly } : undefined,
    });
    return response.data;
  },

  getOne: async (id: string): Promise<ApiResponse<Medication>> => {
    const response = await api.get(`/medications/${id}`);
    return response.data;
  },

  update: async (id: string, data: Partial<MedicationInput>): Promise<ApiResponse<Medication>> => {
    const response = await api.put(`/medications/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/medications/${id}`);
    return response.data;
  },

  markTaken: async (
    id: string,
    data: { date?: string; taken: boolean; notes?: string }
  ): Promise<ApiResponse<Medication>> => {
    const response = await api.post(`/medications/${id}/taken`, data);
    return response.data;
  },

  getAdherence: async (days?: number): Promise<ApiResponse<any[]>> => {
    const response = await api.get('/medications/adherence', { params: { days } });
    return response.data;
  },
};

export default medicationService;
