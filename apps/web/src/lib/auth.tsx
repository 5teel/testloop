import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ApiRequestError, TestloopApi, messageOf } from './api';
import { getBaseUrl, readEmail, readToken, writeBaseUrl, writeEmail, writeToken } from './storage';

interface AuthContextValue {
  token: string | null;
  email: string | null;
  baseUrl: string;
  signIn: (token: string, email?: string) => void;
  signOut: () => void;
  setBaseUrl: (url: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readToken());
  const [email, setEmail] = useState<string | null>(() => readEmail());
  const [baseUrl, setBaseUrlState] = useState(getBaseUrl);

  const signIn = useCallback((nextToken: string, nextEmail?: string) => {
    writeToken(nextToken);
    setToken(nextToken);
    if (nextEmail) {
      writeEmail(nextEmail);
      setEmail(nextEmail);
    }
  }, []);

  const signOut = useCallback(() => {
    writeToken(null);
    writeEmail(null);
    setToken(null);
    setEmail(null);
  }, []);

  const setBaseUrl = useCallback((url: string) => {
    writeBaseUrl(url);
    setBaseUrlState(getBaseUrl());
  }, []);

  const value = useMemo(
    () => ({ token, email, baseUrl, signIn, signOut, setBaseUrl }),
    [token, email, baseUrl, signIn, signOut, setBaseUrl]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}

export function useApi(): TestloopApi {
  const { token, baseUrl } = useAuth();
  return useMemo(() => new TestloopApi(token, baseUrl), [token, baseUrl]);
}

export function notifyBalance(): void {
  window.dispatchEvent(new Event('testloop:balance'));
}

export function useAuthError(): (error: unknown) => string {
  const { signOut } = useAuth();
  return useCallback(
    (error: unknown) => {
      if (error instanceof ApiRequestError && error.status === 401) signOut();
      return messageOf(error);
    },
    [signOut]
  );
}

export function RequireAuth() {
  const { token } = useAuth();
  const location = useLocation();
  if (!token) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/sign-in?next=${next}`} replace />;
  }
  return <Outlet />;
}
