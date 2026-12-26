import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Menu, Text } from 'react-native-paper';
import { domainApi, NotificationItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { resolveMemberNotificationRoute } from '../../src/notifications/resolveNotificationRoute';
import { colors, spacing } from '../../src/theme/tokens';

export default function Notifications() {
  const { t } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const load = async () => {
    try {
      const [notifications, count] = await Promise.all([domainApi.notifications(), domainApi.unreadCount()]);
      setItems(notifications);
      setUnread(count.count);
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not load notifications.', 'అలర్ట్లను లోడ్ చేయలేకపోయాము.'));
    }
  };
  useEffect(() => {
    void Promise.all([domainApi.notifications(), domainApi.unreadCount()])
      .then(([notifications, count]) => {
        setItems(notifications);
        setUnread(count.count);
        setError('');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : t('Could not load notifications.', 'అలర్ట్లను లోడ్ చేయలేకపోయాము.')))
      .finally(() => setLoading(false));
  }, [t]);

  const markAll = async () => {
    try {
      await domainApi.readAllNotifications();
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not mark notifications read.', 'అలర్ట్లను చదివినట్లుగా గుర్తించలేకపోయాము.'));
    }
  };

  const open = async (item: NotificationItem) => {
    try {
      if (!item.isRead) {
        await domainApi.readNotification(item.id);
        await load();
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not mark notification read.', 'అలర్ట్ను చదివినట్లుగా గుర్తించలేకపోయాము.'));
    }

    const target = resolveMemberNotificationRoute(item.type, item.linkPath);
    if (target) {
      router.push(target as never);
    }
  };

  return (
    <AppScreen safeTop>
      {loading ? <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /> : null}
      <ScreenHeader title={t('Notifications', 'అలర్ట్లు')} />
      <Text variant="titleMedium">{t(`${unread} unread`, `${unread} చదవని`)}</Text>
      <MenuSelector label={t('Show', 'చూపించు')} value={unreadOnly ? 'unread' : 'all'} options={[{ id: 'all', label: t('All', 'అన్నీ') }, { id: 'unread', label: t('Unread only', 'చదవని మాత్రమే') }]} onSelect={(value) => setUnreadOnly(value === 'unread')} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[{ id: 'newest', label: t('Newest', 'కొత్తవి') }, { id: 'oldest', label: t('Oldest', 'పాతవి') }]} onSelect={(value) => setSort(value as typeof sort)} />
      <AppButton mode="outlined" onPress={() => void markAll()}>{t('Mark all read', 'అన్నీ చదివినట్లుగా గుర్తించండి')}</AppButton>
      {error ? <ErrorState label={error} /> : null}
      {!loading ? <FlatList data={items.filter((item) => !unreadOnly || !item.isRead).sort((a, b) => sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt))} keyExtractor={(item) => item.id} renderItem={({ item }) => (
        <AppCard style={[styles.card, item.isRead ? null : styles.unread]}><View style={styles.cardContent}>
          <Pressable onPress={() => void open(item)}>
            <Text variant="titleMedium">{item.title}</Text><Text>{item.body}</Text>
          </Pressable>
          {!item.isRead ? <AppButton mode="text" onPress={async () => {
            try {
              await domainApi.readNotification(item.id);
              await load();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : t('Could not mark notification read.', 'అలర్ట్ను చదివినట్లుగా గుర్తించలేకపోయాము.'));
            }
          }}>{t('Mark read', 'చదివినట్లుగా గుర్తించండి')}</AppButton> : null}
        </View></AppCard>
      )} ListEmptyComponent={<EmptyState label={t('No notifications', 'అలర్ట్లు లేవు')} />} /> : null}
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { marginBottom: spacing.sm },
  cardContent: { padding: spacing.md },
  unread: { borderLeftWidth: 4, borderLeftColor: colors.primary },
});

function MenuSelector({ label, value, options, onSelect }: { label: string; value: string; options: { id: string; label: string }[]; onSelect: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.id === value)?.label;
  return <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={<AppButton mode="outlined" accessibilityLabel={label} onPress={() => setVisible(true)}>{selected ? `${label}: ${selected}` : label}</AppButton>}>
    {options.map((option) => <Menu.Item key={option.id} title={option.label} onPress={() => { onSelect(option.id); setVisible(false); }} />)}
  </Menu>;
}
