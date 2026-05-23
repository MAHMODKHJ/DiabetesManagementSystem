import api from './api';
import { DashboardSummary, ApiResponse, Notification, PaginatedResponse } from '../types';

const reportService = {
  getDashboard: async (): Promise<ApiResponse<DashboardSummary>> => {
    const response = await api.get('/reports/dashboard');
    return response.data;
  },

  generateReport: async (params?: {
    type?: 'weekly' | 'monthly' | 'custom';
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<any>> => {
    const response = await api.get('/reports/generate', { params });
    return response.data;
  },

  getNotifications: async (params?: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  }): Promise<PaginatedResponse<Notification>> => {
    const response = await api.get('/notifications', { params });
    return response.data;
  },

  markNotificationRead: async (id: string): Promise<ApiResponse<Notification>> => {
    const response = await api.put(`/notifications/${id}/read`);
    return response.data;
  },

  markAllNotificationsRead: async (): Promise<ApiResponse<null>> => {
    const response = await api.put('/notifications/read-all');
    return response.data;
  },

  deleteNotification: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/notifications/${id}`);
    return response.data;
  },
};

export default reportService;
