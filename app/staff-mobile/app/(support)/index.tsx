import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Chip, Text, TextInput } from 'react-native-paper';
import { supportApi } from '../../src/api/staff';
import { formatInr } from '../../src/utils/format';
import type { OrderItem } from '../../src/api/domain';
import { useAuth } from '../../src/auth/AuthContext';
import { routes } from '../../src/constants/routes';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { TopActionsBar } from '../../src/components/ui/TopActionsBar';
import { colors, spacing } from '../../src/theme/tokens';

type SortMode = 'oldest' | 'newest';

function isReadyToPack(o: OrderItem): boolean {
  return o.status !== 'CANCELLED' && (o.paymentMethod !== 'UPI' || o.paymentStatus === 'PAID');
}

function addressSummary(o: OrderItem): string {
  const snap = o.shippingAddress && typeof o.shippingAddress === 'object' ? o.shippingAddress : null;
  if (snap) {
    const cityPin = [snap.city, snap.pincode].filter(Boolean).join(' ');
    return [cityPin, snap.phone].filter(Boolean).join(' · ');
  }
  return o.deliveryAddress ?? (typeof o.shippingAddress === 'string' ? o.shippingAddress : '');
}

export default function SupportDispatchQueueScreen() {
  const { logout } = useAuth();
  const { t, toggle, language } = useI18n();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [readyOnly, setReadyOnly] = useState(true);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('oldest');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setOrders(await supportApi.listDispatchQueue());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load dispatch queue.', 'క్యూ లోడ్ కాలేదు.'));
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

  const visible = useMemo(() => {
    let rows = readyOnly ? orders.filter(isReadyToPack) : orders;
    if (pendingOnly) {
      rows = rows.filter((o) => o.items.some((i) => i.dispatchStatus !== 'SENT'));
    }
    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter((o) => {
        const name = (o.farmer?.name ?? o.user?.name ?? '').toLowerCase();
        const phone = o.farmer?.mobileNumber ?? o.user?.mobileNumber ?? '';
        const orderNo = (o.orderNumber ?? o.id).toLowerCase();
        return orderNo.includes(q) || name.includes(q) || phone.includes(q);
      });
    }
    const sorted = [...rows];
    sorted.sort((a, b) =>
      sortMode === 'newest' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt),
    );
    return sorted;
  }, [orders, pendingOnly, readyOnly, search, sortMode]);

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Dispatch queue', 'డిస్పాచ్ క్యూ')}
        subtitle={t('Pack verified orders and mark items as sent.', 'ధృవీకరించిన ఆర్డర్లను ప్యాక్ చేసి పంపినట్లు గుర్తించండి.')}
        right={<TopActionsBar />}
      />
      {error ? <ErrorState label={error} /> : null}

      <TextInput
        label={t('Search order #, name, or phone', 'ఆర్డర్ #, పేరు లేదా ఫోన్ వెతకండి')}
        value={search}
        onChangeText={setSearch}
        mode="outlined"
        style={styles.search}
      />

      <View style={styles.toggleRow}>
        <Chip
          selected={readyOnly}
          onPress={() => setReadyOnly((v) => !v)}
          style={[styles.chip, readyOnly && styles.chipSelected]}
          textStyle={readyOnly ? styles.chipSelectedText : undefined}
        >
          {t('Ready to pack', 'ప్యాకింగ్‌కు సిద్ధం')}
        </Chip>
        <Chip
          selected={pendingOnly}
          onPress={() => setPendingOnly((v) => !v)}
          style={[styles.chip, pendingOnly && styles.chipSelected]}
          textStyle={pendingOnly ? styles.chipSelectedText : undefined}
        >
          {t('Pending items', 'పెండింగ్ ఐటమ్స్')}
        </Chip>
      </View>

      <FilterChips
        value={sortMode}
        onChange={(v) => setSortMode(v as SortMode)}
        options={[
          { value: 'oldest', label: t('Oldest first', 'పాతవి ముందు') },
          { value: 'newest', label: t('Newest first', 'కొత్తవి ముందు') },
        ]}
      />

      {loading ? <LoadingState label={t('Loading orders...', 'ఆర్డర్లు లోడ్ అవుతున్నాయి...')} /> : null}
      {!loading && orders.length === 0 ? <EmptyState label={t('No orders yet.', 'ఇంకా ఆర్డర్లు లేవు.')} /> : null}
      {!loading && orders.length > 0 && visible.length === 0 ? (
        <EmptyState label={t('No orders match your filters.', 'మీ ఫిల్టర్‌లకు సరిపోయే ఆర్డర్లు లేవు.')} />
      ) : null}

      {visible.map((o) => {
        const pendingCount = o.items.filter((i) => i.dispatchStatus !== 'SENT').length;
        const addrLine = addressSummary(o);
        const paymentLabel = o.paymentMethod === 'UPI' ? 'UPI' : 'COD';
        return (
          <AppCard key={o.id} onPress={() => router.push(`/(support)/orders/${o.id}`)}>
            <View style={styles.row}>
              <Text style={styles.orderNo}>{o.orderNumber ?? o.id.slice(0, 8)}</Text>
              <Text style={styles.total}>₹{formatInr(o.totalAmount)}</Text>
            </View>
            <Text style={styles.meta}>
              {o.farmer?.name ?? o.user?.name ?? '-'} · {o.items.length} {t('items', 'ఐటమ్‌లు')}
            </Text>
            {addrLine ? <Text style={styles.meta}>{addrLine}</Text> : null}
            <Text style={styles.meta}>
              {paymentLabel} · {o.paymentStatus ?? 'PENDING'}
            </Text>
            <View style={[styles.row, styles.footer]}>
              <StatusBadge status={o.status} />
              <Text style={pendingCount > 0 ? styles.pending : styles.done}>
                {pendingCount > 0
                  ? t(`${pendingCount} pending`, `${pendingCount} పెండింగ్`)
                  : t('All sent', 'అన్నీ పంపబడినవి')}
              </Text>
            </View>
          </AppCard>
        );
      })}

      <AppCard>
        <AppButton mode="outlined" onPress={() => router.push(routes.changePassword)}>
          {t('Change password', 'పాస్‌వర్డ్ మార్చండి')}
        </AppButton>
        <AppButton mode="text" onPress={toggle}>
          {language === 'en' ? 'తెలుగులో చూడండి' : 'Switch to English'}
        </AppButton>
        <AppButton
          mode="text"
          textColor={colors.danger}
          onPress={async () => {
            await logout();
            router.replace(routes.login);
          }}
        >
          {t('Sign out', 'సైన్ అవుట్')}
        </AppButton>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  search: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  chip: { backgroundColor: colors.surfaceAlt },
  chipSelected: { backgroundColor: colors.primarySoft },
  chipSelectedText: { color: colors.primaryDark, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footer: { marginTop: spacing.xs },
  orderNo: { fontWeight: '700', color: colors.primaryDark, fontSize: 16 },
  total: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  pending: { color: colors.warning, fontWeight: '600', fontSize: 12 },
  done: { color: colors.success, fontWeight: '600', fontSize: 12 },
});
