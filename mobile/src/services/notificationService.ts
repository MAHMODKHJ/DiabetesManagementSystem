import api from './api';
import { ApiResponse, PaginatedResponse, Notification } from '../types';

const notificationService = {
  getNotifications: async (params?: { page?: number; unreadOnly?: boolean }): Promise<PaginatedResponse<Notification>> => {
    const res = await api.get('/notifications', { params });
    return res.data;
  },

  markRead: async (id: string): Promise<ApiResponse<Notification>> => {
    const res = await api.put(`/notifications/${id}/read`);
    return res.data;
  },

  markAllRead: async (): Promise<ApiResponse<null>> => {
    const res = await api.put('/notifications/read-all');
    return res.data;
  },

  deleteNotification: async (id: string): Promise<ApiResponse<null>> => {
    const res = await api.delete(`/notifications/${id}`);
    return res.data;
  },
};

export default notificationService;
