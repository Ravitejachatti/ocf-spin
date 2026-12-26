import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { marketplaceApi } from '../../src/api/staff';
import type { ProductItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function VendorMarketplaceBrowseScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    setError(null);
    try {
      setProducts(await marketplaceApi.listPublished(debouncedQuery));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load marketplace.', 'మార్కెట్‌ప్లేస్ లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedQuery, t]);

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
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Marketplace', 'మార్కెట్‌ప్లేస్')}
        subtitle={t('Public catalog preview', 'ప్రజా ఉత్పత్తుల జాబితా')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      <TextInput
        label={t('Search products', 'ఉత్పత్తులు వెతకండి')}
        value={query}
        onChangeText={setQuery}
        mode="outlined"
        style={styles.search}
      />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && products.length === 0 ? <EmptyState label={t('No published products found.', 'ఉత్పత్తులు లేవు.')} /> : null}
      {products.map((p) => (
        <AppCard key={p.id}>
          <Text style={styles.name}>{p.name}</Text>
          <Text style={styles.meta}>₹{p.price} {p.unit} · {p.vendor?.businessName ?? t('Platform', 'ప్లాట్‌ఫారమ్')}</Text>
          <Text numberOfLines={2} style={styles.desc}>{p.description}</Text>
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  search: { backgroundColor: colors.surface, marginBottom: spacing.md },
  name: { fontWeight: '700', color: colors.primaryDark, fontSize: 16 },
  meta: { color: colors.info, fontSize: 12, marginTop: 2 },
  desc: { color: colors.muted, marginTop: spacing.xs },
});
