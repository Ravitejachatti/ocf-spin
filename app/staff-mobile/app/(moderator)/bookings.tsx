import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { moderatorApi } from '../../src/api/staff';
import type { ProductBookingItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function ModeratorBookingsScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [bookings, setBookings] = useState<ProductBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setBookings(await moderatorApi.listBookings());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load bookings.', 'బుకింగ్స్ లోడ్ కాలేదు.'));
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

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader
        title={t('Bookings', 'బుకింగ్స్')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && bookings.length === 0 ? <EmptyState label={t('No bookings found.', 'బుకింగ్స్ లేవు.')} /> : null}
      {bookings.map((b) => (
        <AppCard key={b.id}>
          <Text style={styles.title}>{b.product?.name ?? t('Booking', 'బుకింగ్')}</Text>
          <Text style={styles.meta}>{b.user?.name ?? '-'} {b.user?.mobileNumber ? `(${b.user.mobileNumber})` : ''}</Text>
          {b.cropName ? <Text style={styles.body}>{t('Crop:', 'పంట:')} {b.cropName}</Text> : null}
          {b.notes ? <Text style={styles.body}>{b.notes}</Text> : null}
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontWeight: '700', color: colors.primaryDark },
  meta: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  body: { color: colors.ink, marginTop: spacing.xs },
});
