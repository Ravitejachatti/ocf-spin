import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { notificationsApi } from '../src/api/staff';
import type { NotificationItem } from '../src/api/domain';
import { useAuth } from '../src/auth/AuthContext';
import { resolveNotificationRoute } from '../src/notifications/resolveNotificationRoute';
import { useI18n } from '../src/i18n/I18nContext';
import { AppScreen } from '../src/components/ui/AppScreen';
import { AppCard } from '../src/components/ui/AppCard';
import { AppButton } from '../src/components/ui/AppButton';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../src/components/ui/StateView';
import { colors, spacing } from '../src/theme/tokens';

export default function NotificationsScreen() {
  const { session } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await notificationsApi.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load notifications.', 'నోటిఫికేషన్లు లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const markRead = async (id: string) => {
    setError(null);
    try {
      await notificationsApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to mark notification read.', 'అప్‌డేట్ విఫలమైంది.'));
    }
  };

  const markAllRead = async () => {
    setError(null);
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to mark all read.', 'అప్‌డేట్ విఫలమైంది.'));
    }
  };

  const onOpen = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markRead(item.id);
    }
    if (session) {
      const target = resolveNotificationRoute(session.role, item.type, item.linkPath);
      if (target) {
        router.push(target as never);
      }
    }
  };

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader
        title={t('Notifications', 'నోటిఫికేషన్లు')}
        right={
          <AppButton mode="text" onPress={() => router.back()}>
            {t('Back', 'వెనుకకు')}
          </AppButton>
        }
      />
      {items.some((n) => !n.isRead) ? (
        <AppButton mode="outlined" onPress={markAllRead} style={styles.markAll}>
          {t('Mark all read', 'అన్నీ చదివినట్లు గుర్తించు')}
        </AppButton>
      ) : null}
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && items.length === 0 ? <EmptyState label={t('No notifications yet.', 'నోటిఫికేషన్లు లేవు.')} /> : null}
      {items.map((n) => (
        <AppCard
          key={n.id}
          style={!n.isRead ? styles.unread : undefined}
          onPress={() => { void onOpen(n); }}
        >
          <Text style={styles.title}>{n.title}</Text>
          <Text style={styles.body}>{n.body}</Text>
          <Text style={styles.time}>{new Date(n.createdAt).toLocaleString()}</Text>
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  markAll: { marginBottom: spacing.md },
  unread: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  title: { fontWeight: '700', color: colors.ink },
  body: { color: colors.muted, marginTop: spacing.xs },
  time: { color: colors.muted, fontSize: 12, marginTop: spacing.xs },
});
