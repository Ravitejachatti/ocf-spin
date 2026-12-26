import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../../src/api/staff';
import type { ProductItem } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function AdminProductsScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setProducts(await adminApi.listAllProducts());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load products.', 'ఉత్పత్తులు లోడ్ కాలేదు.'));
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

  const q = query.trim().toLowerCase();
  const filtered = products.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || (p.vendor?.businessName ?? '').toLowerCase().includes(q),
  );

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Products', 'ఉత్పత్తులు')}
        subtitle={t('Platform & vendor catalog', 'ప్లాట్‌ఫారమ్ & విక్రేత ఉత్పత్తులు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      <View style={styles.topRow}>
        <TextInput label={t('Search products', 'ఉత్పత్తులు వెతకండి')} value={query} onChangeText={setQuery} mode="outlined" style={styles.search} />
        <AppButton onPress={() => router.push('/(admin)/products/new' as never)}>{t('+ Add', '+ జోడించు')}</AppButton>
      </View>
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading products...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && filtered.length === 0 ? <EmptyState label={t('No products found.', 'ఉత్పత్తులు లేవు.')} /> : null}
      {filtered.map((p) => (
        <AppCard key={p.id} onPress={() => router.push(`/(admin)/products/${p.id}` as never)}>
          <Text style={styles.name}>{p.name}</Text>
          <Text style={styles.meta}>
            ₹{p.price} {p.unit} · {t('Stock:', 'స్టాక్:')} {p.stockQuantity} · {p.vendor?.businessName ?? t('Platform', 'ప్లాట్‌ఫారమ్')}
          </Text>
          <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} />
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  search: { flex: 1, backgroundColor: colors.surface },
  name: { fontWeight: '700', color: colors.ink, fontSize: 16 },
  meta: { color: colors.info, fontSize: 12, marginTop: spacing.xs },
});
