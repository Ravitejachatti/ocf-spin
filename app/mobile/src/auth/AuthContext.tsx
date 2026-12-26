import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, configureApi } from '../api/client';
import { normalizeRole, AppRole } from './normalizeRole';
import { clearAccountDraftStorage } from '../storage/draftStore';
import { deleteItemAsync, getItemAsync, setItemAsync } from '../storage/secureStore';
import { registerPushToken, unregisterPushToken } from '../notifications/pushNotifications';

interface Session {
  accessToken: string;
  refreshToken: string;
  role: AppRole;
  mustChangePassword: boolean;
  accountKey: string;
}
interface AuthValue {
  session: Session | null;
  loading: boolean;
  register: (mobileNumber: string, password: string, name: string, language: string) => Promise<{ userId: string; devOtp?: string }>;
  verifyOtp: (mobileNumber: string, code: string) => Promise<void>;
  login: (mobileNumber: string, password: string) => Promise<{ role: AppRole; mustChangePassword: boolean }>;
  logout: () => Promise<void>;
  requestPasswordReset: (mobileNumber: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}
const Ctx = createContext<AuthValue | null>(null);
const SESSION_KEY = 'organic-carbon.session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshInFlightRef = useRef<Promise<string | null> | null>(null);
  const refreshFnRef = useRef<() => Promise<string | null>>(async () => null);
  const sessionEpochRef = useRef(0);

  const persist = useCallback(async (next: Session | null, options?: { skipPushRegister?: boolean }) => {
    sessionEpochRef.current += 1;
    setSessionState(next);
    configureApi({ accessToken: next?.accessToken ?? null, refreshToken: () => refreshFnRef.current() });
    if (next) {
      await setItemAsync(SESSION_KEY, JSON.stringify(next));
      if (!options?.skipPushRegister) void registerPushToken();
    } else {
      await deleteItemAsync(SESSION_KEY);
    }
  }, []);

  const refreshInFlightRefresh = useCallback(async (): Promise<string | null> => {
    if (!session?.refreshToken) return null;
    if (!refreshInFlightRef.current) {
      const epochAtStart = sessionEpochRef.current;
      const baseSession = session;
      refreshInFlightRef.current = (async () => {
        try {
          const result = await apiRequest<{ accessToken: string; refreshToken: string; role?: string }>('/auth/refresh', {
            method: 'POST',
            body: { refreshToken: baseSession.refreshToken },
            token: null,
          });
          // Ignore stale refresh responses if the user logged out or switched accounts in-flight.
          if (epochAtStart !== sessionEpochRef.current) return null;
          const next = {
            ...baseSession,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            role: result.role ? normalizeRole(result.role) : baseSession.role,
          };
          await persist(next, { skipPushRegister: true });
          return next.accessToken;
        } catch {
          if (epochAtStart !== sessionEpochRef.current) return null;
          await persist(null);
          return null;
        } finally {
          refreshInFlightRef.current = null;
        }
      })();
    }
    return refreshInFlightRef.current;
  }, [session, persist]);

  useEffect(() => {
    refreshFnRef.current = refreshInFlightRefresh;
  }, [refreshInFlightRefresh]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await getItemAsync(SESSION_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as Session;
          saved.role = normalizeRole(saved.role);
          await persist(saved);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [persist]);

  const register = useCallback(async (mobileNumber: string, password: string, name: string, language: string) =>
    apiRequest<{ userId: string; devOtp?: string }>('/auth/register', {
      method: 'POST',
      body: { mobileNumber, password, name, preferredLanguage: language, role: 'MEMBER' },
    }), []);

  const verifyOtp = useCallback(async (mobileNumber: string, code: string) => {
    const result = await apiRequest<{ accessToken: string; refreshToken: string; role: string }>('/auth/otp/verify', {
      method: 'POST',
      body: { mobileNumber, code, purpose: 'REGISTRATION' },
      token: null,
    });
    await persist({ accessToken: result.accessToken, refreshToken: result.refreshToken, role: normalizeRole(result.role), mustChangePassword: false, accountKey: mobileNumber });
  }, [persist]);

  const login = useCallback(async (mobileNumber: string, password: string) => {
    const result = await apiRequest<{ accessToken: string; refreshToken: string; role: string; mustChangePassword: boolean }>('/auth/login', {
      method: 'POST',
      body: { mobileNumber, password },
      token: null,
    });
    const role = normalizeRole(result.role);
    await persist({ accessToken: result.accessToken, refreshToken: result.refreshToken, role, mustChangePassword: !!result.mustChangePassword, accountKey: mobileNumber });
    return { role, mustChangePassword: !!result.mustChangePassword };
  }, [persist]);

  const logout = useCallback(async () => {
    // Bump epoch immediately before any await so in-flight refreshes cannot resurrect the session.
    sessionEpochRef.current += 1;
    if (session?.accessToken) {
      await unregisterPushToken();
      try { await apiRequest('/auth/logout', { method: 'POST' }); } catch {}
    }
    if (session?.accountKey) {
      await clearAccountDraftStorage(session.accountKey);
    }
    await persist(null);
  }, [session, persist]);

  const requestPasswordReset = useCallback((mobileNumber: string) =>
    apiRequest('/auth/otp/request', { method: 'POST', body: { mobileNumber, purpose: 'PASSWORD_RESET' }, token: null }).then(() => undefined), []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await apiRequest('/users/me/password', { method: 'POST', body: { currentPassword, newPassword } });
    // Backend revokes all refresh tokens on password change; sign out cleanly to re-auth with the new password.
    await unregisterPushToken();
    await persist(null);
  }, [persist]);

  const value = useMemo(() => ({ session, loading, register, verifyOtp, login, logout, requestPasswordReset, changePassword }),
    [session, loading, register, verifyOtp, login, logout, requestPasswordReset, changePassword]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useAuth() {
  const value = useContext(Ctx);
  if (!value) throw new Error('AuthProvider required');
  return value;
}
