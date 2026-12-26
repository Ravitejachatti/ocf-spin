import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, configureApi } from '../api/client';
import { parseStaffRole, StaffRole } from './roleGuard';
import { deleteItemAsync, getItemAsync, setItemAsync } from '../storage/secureStore';
import { registerPushToken, unregisterPushToken } from '../notifications/pushNotifications';

interface Session {
  accessToken: string;
  refreshToken: string;
  role: StaffRole;
  mustChangePassword: boolean;
  accountKey: string;
}

interface AuthValue {
  session: Session | null;
  loading: boolean;
  login: (mobileNumber: string, password: string) => Promise<{ role: StaffRole; mustChangePassword: boolean }>;
  logout: () => Promise<void>;
  requestPasswordReset: (mobileNumber: string) => Promise<void>;
  resetPasswordWithOtp: (mobileNumber: string, code: string, newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);
const SESSION_KEY = 'organic-carbon-staff.session';

export class MemberNotAllowedError extends Error {
  constructor() {
    super('This app is for staff and partners only. Please use the Organic Carbon Member app.');
  }
}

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
          // Backend /auth/refresh omits `role`; preserve the existing verified staff role when absent.
          const staffRole = result.role ? parseStaffRole(result.role) : baseSession.role;
          if (!staffRole) {
            await persist(null);
            return null;
          }
          const next: Session = {
            ...baseSession,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            role: staffRole,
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
          const validRole = parseStaffRole(saved?.role);
          if (validRole && saved?.accessToken && saved?.refreshToken) {
            await persist({ ...saved, role: validRole });
          } else {
            await deleteItemAsync(SESSION_KEY);
          }
        }
      } catch {
        await deleteItemAsync(SESSION_KEY);
      } finally {
        setLoading(false);
      }
    })();
  }, [persist]);

  const login = useCallback(
    async (mobileNumber: string, password: string) => {
      const result = await apiRequest<{
        accessToken: string;
        refreshToken: string;
        role: string;
        mustChangePassword: boolean;
      }>('/auth/login', {
        method: 'POST',
        body: { mobileNumber, password },
        token: null,
      });
      const staffRole = parseStaffRole(result.role);
      if (!staffRole) {
        // Immediately revoke the token on the server if possible; never persist a member session here.
        try {
          await apiRequest('/auth/logout', { method: 'POST', token: result.accessToken });
        } catch {
          // ignore logout error
        }
        throw new MemberNotAllowedError();
      }
      await persist({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        role: staffRole,
        mustChangePassword: !!result.mustChangePassword,
        accountKey: mobileNumber,
      });
      return { role: staffRole, mustChangePassword: !!result.mustChangePassword };
    },
    [persist],
  );

  const logout = useCallback(async () => {
    // Bump epoch immediately before any await so in-flight refreshes cannot resurrect the session.
    sessionEpochRef.current += 1;
    if (session?.accessToken) {
      await unregisterPushToken();
      try {
        await apiRequest('/auth/logout', { method: 'POST' });
      } catch {
        // ignore network error during sign out
      }
    }
    await persist(null);
  }, [session, persist]);

  const requestPasswordReset = useCallback(
    (mobileNumber: string) =>
      apiRequest('/auth/otp/request', {
        method: 'POST',
        body: { mobileNumber, purpose: 'PASSWORD_RESET' },
        token: null,
      }).then(() => undefined),
    [],
  );

  const resetPasswordWithOtp = useCallback(
    (mobileNumber: string, resetToken: string, newPassword: string) =>
      apiRequest('/auth/password/reset', {
        method: 'POST',
        body: { mobileNumber, resetToken, newPassword },
        token: null,
      }).then(() => undefined),
    [],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      await apiRequest('/users/me/password', { method: 'POST', body: { currentPassword, newPassword } });
      // Backend revokes all refresh tokens on password change; sign out cleanly to re-auth with the new password.
      await unregisterPushToken();
      await persist(null);
    },
    [persist],
  );

  const value = useMemo(
    () => ({ session, loading, login, logout, requestPasswordReset, resetPasswordWithOtp, changePassword }),
    [session, loading, login, logout, requestPasswordReset, resetPasswordWithOtp, changePassword],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const value = useContext(Ctx);
  if (!value) throw new Error('AuthProvider required');
  return value;
}
