import { apiClient, getAuthToken, setAuthToken } from './api';
import {
  ApprovalUpdateRequest,
  AuthResponse,
  CaptchaResponse,
  CreateDeliveryRiderRequest,
  LoginRequest,
  ProfileUpdateRequest,
  RegisterRequest,
  UserResponse,
  UserRole,
} from '../types/api';

export const authService = {
  async getCaptcha(): Promise<CaptchaResponse> {
    return await apiClient<CaptchaResponse>('/api/auth/captcha', {
      method: 'GET',
    });
  },

  async register(data: RegisterRequest): Promise<UserResponse> {
    const res = await apiClient<UserResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.token) {
      setAuthToken(res.token, true);
    }
    return res;
  },

  async login(data: LoginRequest, rememberMe = true): Promise<AuthResponse> {
    const res = await apiClient<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.token) {
      setAuthToken(res.token, rememberMe);
    }
    return res;
  },

  async getCurrentUser(): Promise<UserResponse> {
    const token = getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }
    return await apiClient<UserResponse>('/api/auth/me', {
      method: 'GET',
    });
  },

  async updateProfile(data: ProfileUpdateRequest): Promise<UserResponse> {
    return await apiClient<UserResponse>('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async listUsers(role?: UserRole): Promise<UserResponse[]> {
    const query = role ? `?role=${encodeURIComponent(role)}` : '';
    return await apiClient<UserResponse[]>(`/api/auth/users${query}`, {
      method: 'GET',
    });
  },

  async updateUserApproval(userId: number, payload: ApprovalUpdateRequest): Promise<UserResponse> {
    return await apiClient<UserResponse>(`/api/auth/users/${userId}/approval`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async createDeliveryPartner(payload: CreateDeliveryRiderRequest): Promise<UserResponse> {
    return await apiClient<UserResponse>('/api/auth/users/delivery-partners', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout(): void {
    setAuthToken(null);
  },

  isAuthenticated(): boolean {
    return !!getAuthToken();
  },
};
