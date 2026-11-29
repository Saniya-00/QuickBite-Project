import { apiClient } from './api';
import { NotificationResponse } from '../types/api';

export const notificationService = {
  async getByUser(userId: number): Promise<NotificationResponse[]> {
    return await apiClient<NotificationResponse[]>(`/api/notifications/user/${userId}`);
  },

  async getByRestaurant(restaurantId: number): Promise<NotificationResponse[]> {
    return await apiClient<NotificationResponse[]>(`/api/notifications/restaurant/${restaurantId}`);
  },

  async getUnreadCount(userId: number): Promise<number> {
    return await apiClient<number>(`/api/notifications/user/${userId}/unread-count`);
  },

  async markAsRead(id: number): Promise<NotificationResponse> {
    return await apiClient<NotificationResponse>(`/api/notifications/${id}/read`, {
      method: 'PUT',
    });
  },

  async markAllAsRead(userId: number): Promise<void> {
    await apiClient<void>(`/api/notifications/user/${userId}/read-all`, {
      method: 'PUT',
    });
  },

  async deleteNotification(id: number): Promise<void> {
    await apiClient<void>(`/api/notifications/${id}`, {
      method: 'DELETE',
    });
  },
};
