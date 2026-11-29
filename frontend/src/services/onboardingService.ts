import { apiClient, getAuthToken, resolveApiUrl } from './api';
import {
  ActivationVerifyResponse,
  AdminAuditLog,
  ApplicationStatusResponse,
  RestaurantApplicationDetail,
  RestaurantApplicationRequest,
  RestaurantApplicationSummary,
} from '../types/api';

export type ApplicationFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED' | 'RESUBMITTED';

export const onboardingService = {
  submitApplication: (payload: RestaurantApplicationRequest): Promise<RestaurantApplicationSummary> => {
    return apiClient<RestaurantApplicationSummary>('/api/auth/restaurant-applications', {
      method: 'POST',
      body: JSON.stringify(payload),
      timeoutMs: 30000,
    });
  },

  checkStatus: (applicationCode: string, email: string): Promise<ApplicationStatusResponse> => {
    const params = new URLSearchParams({
      applicationCode: applicationCode.trim(),
      email: email.trim(),
    });
    return apiClient<ApplicationStatusResponse>(`/api/auth/restaurant-applications/status?${params.toString()}`);
  },

  listApplications: (filter: ApplicationFilter = 'ALL'): Promise<RestaurantApplicationSummary[]> => {
    return apiClient<RestaurantApplicationSummary[]>(`/api/auth/restaurant-applications?filter=${filter}`);
  },

  getApplicationDetail: (applicationId: number): Promise<RestaurantApplicationDetail> => {
    return apiClient<RestaurantApplicationDetail>(`/api/auth/restaurant-applications/${applicationId}`);
  },

  approveApplication: (applicationId: number): Promise<RestaurantApplicationDetail> => {
    return apiClient<RestaurantApplicationDetail>(`/api/auth/restaurant-applications/${applicationId}/approve`, {
      method: 'POST',
      timeoutMs: 30000,
    });
  },

  rejectApplication: (applicationId: number, reason: string): Promise<RestaurantApplicationDetail> => {
    return apiClient<RestaurantApplicationDetail>(`/api/auth/restaurant-applications/${applicationId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
      timeoutMs: 30000,
    });
  },

  resendActivation: (applicationId: number): Promise<RestaurantApplicationDetail> => {
    return apiClient<RestaurantApplicationDetail>(
      `/api/auth/restaurant-applications/${applicationId}/resend-activation`,
      { method: 'POST', timeoutMs: 30000 },
    );
  },

  removeApplication: (applicationId: number, reason: string): Promise<RestaurantApplicationDetail> => {
    return apiClient<RestaurantApplicationDetail>(
      `/api/auth/restaurant-applications/${applicationId}/remove`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
        timeoutMs: 30000,
      },
    );
  },

  removeRestaurant: (
    restaurantId: number,
    reason: string,
  ): Promise<{
    message: string;
    restaurantId: number;
    restaurantName: string;
    email?: string;
    emailDeliveryStatus?: string;
    applicationId?: number;
    applicationCode?: string;
  }> => {
    return apiClient(`/api/auth/restaurants/${restaurantId}/remove`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
      timeoutMs: 30000,
    });
  },

  fetchDocumentBlobUrl: async (applicationId: number, documentId: number): Promise<string> => {
    const token = getAuthToken();
    const res = await fetch(resolveApiUrl(`/api/auth/restaurant-applications/${applicationId}/documents/${documentId}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Unable to load document');
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },

  verifyActivationToken: (token: string): Promise<ActivationVerifyResponse> => {
    return apiClient<ActivationVerifyResponse>(
      `/api/auth/activate/verify?token=${encodeURIComponent(token.trim())}`,
    );
  },

  activateAccount: (payload: {
    token: string;
    email: string;
    password: string;
  }): Promise<{
    message: string;
    applicationCode: string;
    email: string;
    userId: number;
    restaurantId: number;
    role: string;
  }> => {
    return apiClient('/api/auth/activate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listAuditLogs: (): Promise<AdminAuditLog[]> => {
    return apiClient<AdminAuditLog[]>('/api/auth/audit-logs');
  },
};
