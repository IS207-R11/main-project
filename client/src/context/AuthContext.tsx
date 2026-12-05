'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  authApi,
  usersApi,
  setAuthToken,
  getAuthToken,
  setRefreshToken,
  getRefreshToken,
  refreshAccessToken,
  AUTH_EXPIRED_EVENT,
} from '@/api';
import { User, SignInRequest, SignUpRequest, UserRole } from '@/api/types';
import { parseJwt, isTokenExpired } from '@/lib/jwt';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  role: UserRole | null;
  isAdmin: boolean;
  isModerator: boolean;
  authModalOpen: boolean;
  authModalTab: 'login' | 'register';
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  login: (credentials: SignInRequest) => Promise<void>;
  register: (data: SignUpRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');

  const openAuthModal = useCallback((tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const fetchUserProfile = useCallback(async (userId: number): Promise<User | null> => {
    try {
      const res = await usersApi.getById(userId);
      return res.data;
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        await authApi.signOut({ refreshToken });
      }
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất
    } finally {
      setAuthToken(null);
      setRefreshToken(null);
      setTokenState(null);
      setUser(null);
    }
  }, []);

  const tryRefreshToken = useCallback(async (): Promise<string | null> => {
    const newToken = await refreshAccessToken();
    if (newToken) {
      setTokenState(newToken);
    }
    return newToken;
  }, []);

  // Phiên hết hạn (API trả 401 và không làm mới được): xóa trạng thái đăng nhập và mời đăng nhập lại.
  useEffect(() => {
    const handleExpired = () => {
      setTokenState(null);
      setUser(null);
      setAuthModalTab('login');
      setAuthModalOpen(true);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const payload = parseJwt(token);
    if (!payload?.user_id) return;
    const userData = await fetchUserProfile(payload.user_id);
    if (userData) {
      setUser(userData);
    }
  }, [token, fetchUserProfile]);

  // Initial load
  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      setIsLoading(true);
      let currentToken = getAuthToken();

      // Access token chỉ nằm trong bộ nhớ nên mất khi tải lại trang: khôi phục phiên bằng refresh token.
      if ((!currentToken || isTokenExpired(currentToken)) && getRefreshToken()) {
        currentToken = await tryRefreshToken();
      }

      if (currentToken) {
        setAuthToken(currentToken);
        setTokenState(currentToken);

        const payload = parseJwt(currentToken);
        if (payload?.user_id) {
          const userData = await fetchUserProfile(payload.user_id);
          if (isMounted) {
            if (userData) {
              setUser(userData);
            } else {
              // Token might be invalid
              setAuthToken(null);
              setTokenState(null);
              setUser(null);
            }
          }
        }
      }
      if (isMounted) {
        setIsLoading(false);
      }
    }

    initAuth();

    return () => {
      isMounted = false;
    };
  }, [fetchUserProfile, tryRefreshToken]);

  const login = async (credentials: SignInRequest) => {
    const res = await authApi.signIn(credentials);
    if (res.access_token) {
      setAuthToken(res.access_token);
      setTokenState(res.access_token);

      if (res.refresh_token) {
        setRefreshToken(res.refresh_token);
      }

      if (res.user) {
        setUser(res.user);
      } else {
        const payload = parseJwt(res.access_token);
        if (payload?.user_id) {
          setUser(await fetchUserProfile(payload.user_id));
        }
      }
      closeAuthModal();
    }
  };

  const register = async (data: SignUpRequest) => {
    await authApi.signUp(data);
    // Đăng ký xong thì đăng nhập luôn bằng email vừa tạo
    await login({ username: data.email, password: data.password });
  };

  const role: UserRole | null = user?.role || (token ? parseJwt(token)?.user_role || null : null);
  const isAdmin = role === 'ADMIN';
  const isModerator = role === 'MODERATOR' || isAdmin;
  const isAuthenticated = !!user || !!token;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        role,
        isAdmin,
        isModerator,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        refreshUser,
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
