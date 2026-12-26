import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import { confirmAction } from '../../src/utils/safeActions';
import type { OrderItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminOrdersScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setOrders(await adminApi.listOrders());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load orders.', 'ఆర్డర్లు లోడ్ కాలేదు.'));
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

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Order action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader title={t('Orders', 'ఆర్డర్లు')} subtitle={t('Confirm, ship, deliver, or cancel orders.', 'ఆర్డర్లను నిర్వహించండి.')} />
      {error ? <ErrorState label={error} /> : null}
      <FilterChips
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'ALL', label: t('All', 'అన్నీ') },
          { value: 'PLACED', label: t('Placed', 'కొత్తవి') },
          { value: 'CONFIRMED', label: t('Confirmed', 'నిర్ధారిత') },
          { value: 'SHIPPED', label: t('Shipped', 'పంపబడింది') },
          { value: 'DELIVERED', label: t('Delivered', 'బట్వాడా') },
        ]}
      />
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && orders.length === 0 ? <EmptyState label={t('No orders yet.', 'ఆర్డర్లు లేవు.')} /> : null}
      {(() => {
        const filteredOrders = orders.filter((o) => filter === 'ALL' || o.status === filter);
        if (!loading && orders.length > 0 && filteredOrders.length === 0) {
          return <EmptyState label={t('No orders match this filter.', 'ఈ ఫిల్టర్‌కు సరిపోయే ఆర్డర్లు లేవు.')} />;
        }
        return filteredOrders.map((o) => (
        <AppCard key={o.id} onPress={() => router.push(`/(admin)/order-detail/${o.id}` as never)}>
          <View style={styles.row}>
            <Text style={styles.orderNo}>{o.orderNumber ?? o.id.slice(0, 8)}</Text>
            <Text style={styles.total}>₹{o.totalAmount}</Text>
          </View>
          <Text style={styles.meta}>{o.farmer?.name ?? o.user?.name ?? '-'} · {o.paymentStatus ?? o.paymentMethod ?? '-'}</Text>
          <StatusBadge status={o.status} />
          <View style={styles.actions}>
            {o.status === 'PLACED' ? (
              <AppButton style={styles.flex} disabled={busyId === o.id} onPress={() => act(o.id, () => adminApi.confirmOrder(o.id))}>
                {t('Confirm', 'నిర్ధారించు')}
              </AppButton>
            ) : null}
            {o.status === 'CONFIRMED' ? (
              <AppButton style={styles.flex} disabled={busyId === o.id} onPress={() => act(o.id, () => adminApi.shipOrder(o.id))}>
                {t('Ship', 'పంపు')}
              </AppButton>
            ) : null}
            {o.status === 'SHIPPED' ? (
              <AppButton style={styles.flex} disabled={busyId === o.id} onPress={() => act(o.id, () => adminApi.deliverOrder(o.id))}>
                {t('Deliver', 'బట్వాడా')}
              </AppButton>
            ) : null}
            {o.status !== 'DELIVERED' && o.status !== 'CANCELLED' ? (
              <AppButton
                style={styles.flex}
                mode="outlined"
                textColor={colors.danger}
                disabled={busyId === o.id}
                onPress={() => {
                  confirmAction(
                    t('Cancel order?', 'ఆర్డర్ రద్దు చేయాలా?'),
                    t('This action cannot be undone.', 'దీన్ని వెనక్కి తీసుకోలేరు.'),
                    t('Cancel order', 'రద్దు చేయి'),
                    () => { void act(o.id, () => adminApi.cancelOrder(o.id)); },
                  );
                }}
              >
                {t('Cancel', 'రద్దు')}
              </AppButton>
            ) : null}
          </View>
        </AppCard>
      ));
      })()}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNo: { fontWeight: '700', color: colors.primaryDark, fontSize: 16 },
  total: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
});
