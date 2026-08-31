import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from '../api/endpoints';
import { TOKEN_KEYS } from '../api/client';
import { CurrentUser, Store } from '../types';

interface AuthContextValue {
  isLoading: boolean;
  isAuthenticated: boolean;
  mustResetPassword: boolean;
  currentUser: CurrentUser | null;
  store: Store | null;
  loginWithPassword: (mobile: string, password: string) => Promise<void>;
  requestOtp: (mobile: string) => Promise<void>;
  loginWithOtp: (mobile: string, otp: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshStore: () => Promise<void>;
  completePasswordReset: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [mustResetPassword, setMustResetPassword] = useState(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [store, setStore] = useState<Store | null>(null);

  const hydrateSession = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEYS.access);
      if (!token) {
        setIsAuthenticated(false);
        return;
      }
      const { data } = await api.getCurrentUser();
      setCurrentUser(data.data);
      setIsAuthenticated(true);
      try {
        const storeResp = await api.getMyStoreSettings();
        setStore(storeResp.data.data);
      } catch {
        // store profile fetch failing shouldn't block session restore
      }
    } catch {
      await AsyncStorage.multiRemove([TOKEN_KEYS.access, TOKEN_KEYS.refresh]);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const persistAuthResult = async (result: {
    accessToken: string;
    refreshToken: string;
    mustResetPassword: boolean;
  }) => {
    await AsyncStorage.setItem(TOKEN_KEYS.access, result.accessToken);
    await AsyncStorage.setItem(TOKEN_KEYS.refresh, result.refreshToken);
    setMustResetPassword(result.mustResetPassword);
  };

  const loginWithPassword = async (mobile: string, password: string) => {
    const { data } = await api.login(mobile, password);
    if (!data.success || !data.data) throw new Error(data.message || 'Login failed');
    await persistAuthResult(data.data);
    setIsAuthenticated(true);
    await hydrateSession();
  };

  const requestOtpFn = async (mobile: string) => {
    const { data } = await api.requestOtp(mobile);
    if (!data.success) throw new Error(data.message || 'Could not send OTP');
  };

  const loginWithOtp = async (mobile: string, otp: string) => {
    const { data } = await api.verifyOtp(mobile, otp);
    if (!data.success || !data.data) throw new Error(data.message || 'OTP verification failed');
    await persistAuthResult(data.data);
    setIsAuthenticated(true);
    await hydrateSession();
  };

  const signOut = async () => {
    try {
      const rt = await AsyncStorage.getItem(TOKEN_KEYS.refresh);
      if (rt) await api.logout(rt);
    } catch {
      // best-effort
    } finally {
      await AsyncStorage.multiRemove([TOKEN_KEYS.access, TOKEN_KEYS.refresh]);
      setIsAuthenticated(false);
      setCurrentUser(null);
      setStore(null);
    }
  };

  const refreshStoreFn = async () => {
    const { data } = await api.getMyStoreSettings();
    setStore(data.data);
  };

  const value = useMemo(
    () => ({
      isLoading,
      isAuthenticated,
      mustResetPassword,
      currentUser,
      store,
      loginWithPassword,
      requestOtp: requestOtpFn,
      loginWithOtp,
      signOut,
      refreshStore: refreshStoreFn,
      completePasswordReset: () => setMustResetPassword(false),
    }),
    [isLoading, isAuthenticated, mustResetPassword, currentUser, store]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
