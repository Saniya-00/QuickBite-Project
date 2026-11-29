import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  LoginRequest,
  ProfileUpdateRequest,
  RegisterRequest,
  UserResponse,
  UserRole,
} from '../types/api';
import { authService } from '../services/authService';
import { getAuthToken, subscribeToUnauthorized } from '../services/api';

export const ROLE_META: Record<
  UserRole,
  { label: string; shortLabel: string; defaultRoute: string; description: string }
> = {
  CUSTOMER: {
    label: 'Customer',
    shortLabel: 'Customer',
    defaultRoute: '/customer/dashboard',
    description: 'Browse restaurants, order food & track live delivery',
  },
  RESTAURANT: {
    label: 'Restaurant Partner',
    shortLabel: 'Restaurant',
    defaultRoute: '/restaurant/dashboard',
    description: 'Manage kitchen menu, availability, and incoming orders',
  },
  DELIVERY_PARTNER: {
    label: 'Delivery Partner',
    shortLabel: 'Delivery',
    defaultRoute: '/delivery/dashboard',
    description: 'Accept delivery assignments and update live progress',
  },
  ADMIN: {
    label: 'Platform Admin',
    shortLabel: 'Admin',
    defaultRoute: '/admin/dashboard',
    description: 'Approve partners, manage users, orders, and analytics',
  },
};

export function getDefaultRouteForRole(role?: UserRole | null): string {
  return role ? ROLE_META[role]?.defaultRoute || '/customer/dashboard' : '/';
}

const USER_STORAGE_KEY = 'quickbite_user';

function readStoredUser(): UserResponse | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY) || sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function storeUser(user: UserResponse | null, rememberMe = true): void {
  localStorage.removeItem(USER_STORAGE_KEY);
  sessionStorage.removeItem(USER_STORAGE_KEY);
  if (user) {
    const serialized = JSON.stringify(user);
    if (rememberMe) {
      localStorage.setItem(USER_STORAGE_KEY, serialized);
    } else {
      sessionStorage.setItem(USER_STORAGE_KEY, serialized);
    }
  }
}

interface AuthContextType {
  user: UserResponse | null;
  role: UserRole | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  isOperatorMode: boolean;
  selectedOperatorRestaurantId: number;
  login: (req: LoginRequest, rememberMe?: boolean) => Promise<UserResponse>;
  register: (req: RegisterRequest) => Promise<UserResponse>;
  refreshUser: () => Promise<UserResponse | null>;
  updateProfile: (req: ProfileUpdateRequest) => Promise<UserResponse>;
  logout: () => void;
  toggleOperatorMode: () => void;
  setSelectedOperatorRestaurantId: (id: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserResponse | null>(readStoredUser);
  const [token, setToken] = useState<string | null>(getAuthToken);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState<boolean>(() => !!getAuthToken());
  const [isOperatorMode, setIsOperatorMode] = useState<boolean>(() => {
    return localStorage.getItem('quickbite_operator_mode') === 'true';
  });
  const [selectedOperatorRestaurantId, setSelectedOperatorRestaurantIdState] = useState<number>(() => {
    const saved = localStorage.getItem('quickbite_operator_rest_id');
    return saved ? Number(saved) : 1;
  });

  const setSelectedOperatorRestaurantId = (id: number) => {
    setSelectedOperatorRestaurantIdState(id);
    localStorage.setItem('quickbite_operator_rest_id', String(id));
  };

  const toggleOperatorMode = () => {
    setIsOperatorMode((prev) => {
      const next = !prev;
      localStorage.setItem('quickbite_operator_mode', String(next));
      return next;
    });
  };

  const logout = useCallback(() => {
    authService.logout();
    setToken(null);
    setUser(null);
    storeUser(null);
  }, []);

  useEffect(() => {
    return subscribeToUnauthorized(() => {
      logout();
    });
  }, [logout]);

  const refreshUser = useCallback(async (): Promise<UserResponse | null> => {
    const activeToken = getAuthToken();
    if (!activeToken) {
      setIsInitializing(false);
      return null;
    }
    try {
      const fetched = await authService.getCurrentUser();
      const remember = !!localStorage.getItem('quickbite_auth_token');
      setUser(fetched);
      storeUser(fetched, remember);
      if (fetched.restaurantId) {
        setSelectedOperatorRestaurantId(fetched.restaurantId);
      }
      return fetched;
    } catch {
      logout();
      return null;
    } finally {
      setIsInitializing(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setIsInitializing(false);
    }
  }, [token, refreshUser]);

  const login = async (req: LoginRequest, rememberMe = true): Promise<UserResponse> => {
    setIsLoading(true);
    try {
      const authRes = await authService.login(req, rememberMe);
      setToken(authRes.token);
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      storeUser(currentUser, rememberMe);
      if (currentUser.restaurantId) {
        setSelectedOperatorRestaurantId(currentUser.restaurantId);
      }
      return currentUser;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (req: RegisterRequest): Promise<UserResponse> => {
    setIsLoading(true);
    try {
      const registered = await authService.register(req);
      if (registered.token) {
        setToken(registered.token);
        setUser(registered);
        storeUser(registered, true);
      }
      return registered;
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (req: ProfileUpdateRequest): Promise<UserResponse> => {
    const updated = await authService.updateProfile(req);
    const remember = !!localStorage.getItem('quickbite_auth_token');
    setUser(updated);
    storeUser(updated, remember);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        isInitializing,
        isOperatorMode,
        selectedOperatorRestaurantId,
        login,
        register,
        refreshUser,
        updateProfile,
        logout,
        toggleOperatorMode,
        setSelectedOperatorRestaurantId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
