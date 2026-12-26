import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { domainApi, MembershipStatus } from '../api/domain';
import { useAuth } from './AuthContext';

export function useMembership() {
  const { session } = useAuth();
  const [status, setStatus] = useState<MembershipStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!session || session.role !== 'MEMBER') {
      setStatus(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setStatus(await domainApi.membership());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not load membership.');
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session || session.role !== 'MEMBER') {
      void Promise.resolve().then(() => setLoading(false));
      return;
    }
    void domainApi.membership()
      .then((next) => {
        setStatus(next);
        setError('');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load membership.'))
      .finally(() => setLoading(false));
  }, [session]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  return { status, loading, error, refresh, hasAccess: status?.hasAccess ?? false };
}
