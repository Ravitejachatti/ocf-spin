import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { vendorApi } from '../../src/api/staff';
import { formatInr } from '../../src/utils/format';
import type { ProductItem, VendorProfileItem } from '../../src/api/domain';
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
import { colors, radius, spacing } from '../../src/theme/tokens';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
type SortMode = 'newest' | 'name' | 'priceAsc' | 'priceDesc' | 'stock';

export default function VendorDashboardScreen() {
  const { logout } = useAuth();
  const { t, toggle, language } = useI18n();
  const router = useRouter();
  const [profile, setProfile] = useState<VendorProfileItem | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, list] = await Promise.all([
        vendorApi.getMyProfile().catch(() => null),
        vendorApi.listMyProducts().catch(() => []),
      ]);
      setProfile(p);
      if (p) {
        setBusinessName(p.businessName);
        setDescription(p.description ?? '');
      }
      setProducts(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load vendor dashboard.', 'లోడ్ కాలేదు.'));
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

  const submitProfile = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await vendorApi.submitProfile({
        businessName: businessName.trim(),
        description: description.trim() || undefined,
      });
      setInfo(t('Business profile submitted for review.', 'వ్యాపార వివరాలు సమీక్షకు పంపబడ్డాయి.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to submit business profile.', 'విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  const visibleProducts = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    const filtered = products.filter((p) => {
      if (statusFilter === 'ACTIVE' && !p.isActive) return false;
      if (statusFilter === 'INACTIVE' && p.isActive) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortMode) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'priceAsc':
          return a.price - b.price;
        case 'priceDesc':
          return b.price - a.price;
        case 'stock':
          return a.stockQuantity - b.stockQuantity;
        default:
          return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
      }
    });
    return sorted;
  }, [listSearch, products, sortMode, statusFilter]);

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Vendor dashboard', 'విక్రేత డ్యాష్‌బోర్డ్')}
        subtitle={profile?.businessName ?? t('Manage your products and stock', 'మీ ఉత్పత్తులు & స్టాక్ నిర్వహణ')}
        right={<TopActionsBar />}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}

      {!loading && (!profile || !profile.isApproved) ? (
        <AppCard>
          <Text style={styles.section}>{t('Business profile', 'వ్యాపార వివరాలు')}</Text>
          {profile ? (
            <>
              <StatusBadge status="PENDING_REVIEW" tone="warning" />
              <Text style={styles.muted}>
                {t(
                  'Your profile is awaiting Administrator approval. You can update and resubmit it below.',
                  'మీ ప్రొఫైల్ అడ్మిన్ ఆమోదం కోసం వేచి ఉంది. మీరు క్రింద అప్‌డేట్ చేసి మళ్ళీ సమర్పించవచ్చు.',
                )}
              </Text>
            </>
          ) : null}
          <TextInput
            label={t('Business name (min 3 chars)', 'వ్యాపార పేరు')}
            value={businessName}
            onChangeText={setBusinessName}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label={t('Description (optional)', 'వివరణ')}
            value={description}
            onChangeText={setDescription}
            multiline
            mode="outlined"
            style={styles.input}
          />
          <AppButton onPress={() => { void submitProfile(); }} loading={busy} disabled={busy || businessName.trim().length < 3}>
            {profile ? t('Update & resubmit', 'అప్‌డేట్ చేసి పంపండి') : t('Submit for approval', 'ఆమోదం కోసం పంపండి')}
          </AppButton>
        </AppCard>
      ) : null}

      {!loading && profile?.isApproved ? (
        <>
          <AppCard>
            <StatusBadge status="APPROVED" />
            <Text style={styles.approvedName}>{profile.businessName}</Text>
            <Text style={styles.muted}>
              {t('Approved vendor. Active products are visible in the marketplace.', 'ఆమోదించబడిన విక్రేత. మీ యాక్టివ్ ఉత్పత్తులు దుకాణంలో కనిపిస్తాయి.')}
            </Text>
          </AppCard>

          <View style={styles.headerRow}>
            <Text style={styles.section}>{t('My products', 'నా ఉత్పత్తులు')} ({products.length})</Text>
            <AppButton mode="contained-tonal" onPress={() => router.push('/(vendor)/products/new')}>
              {t('+ Add', '+ జోడించు')}
            </AppButton>
          </View>

          {products.length > 1 ? (
            <>
              <TextInput
                label={t('Search products', 'ఉత్పత్తులు వెతకండి')}
                value={listSearch}
                onChangeText={setListSearch}
                mode="outlined"
                style={styles.search}
              />
              <FilterChips
                value={statusFilter}
                onChange={(v) => setStatusFilter(v as StatusFilter)}
                options={[
                  { value: 'ALL', label: t('All', 'అన్నీ') },
                  { value: 'ACTIVE', label: t('Active', 'యాక్టివ్') },
                  { value: 'INACTIVE', label: t('Inactive', 'నిష్క్రియం') },
                ]}
              />
              <FilterChips
                value={sortMode}
                onChange={(v) => setSortMode(v as SortMode)}
                options={[
                  { value: 'newest', label: t('Newest', 'కొత్తవి') },
                  { value: 'name', label: t('Name A–Z', 'పేరు') },
                  { value: 'priceAsc', label: t('Price ↑', 'ధర ↑') },
                  { value: 'priceDesc', label: t('Price ↓', 'ధర ↓') },
                  { value: 'stock', label: t('Stock ↑', 'స్టాక్ ↑') },
                ]}
              />
            </>
          ) : null}

          {products.length === 0 ? <EmptyState label={t('No products yet.', 'ఉత్పత్తులు లేవు.')} /> : null}
          {products.length > 0 && visibleProducts.length === 0 ? (
            <EmptyState label={t('No products match your filters.', 'సరిపోయే ఉత్పత్తులు లేవు.')} />
          ) : null}

          {visibleProducts.map((p) => {
            const thumb = p.imageUrls?.[0];
            return (
              <AppCard key={p.id} onPress={() => router.push(`/(vendor)/products/${p.id}`)}>
                <View style={styles.prodRow}>
                  {thumb ? (
                    <Image source={{ uri: thumb }} style={styles.thumb} resizeMode="cover" />
                  ) : (
                    <View style={styles.thumbPlaceholder}>
                      <Text style={styles.thumbText}>{p.name.slice(0, 1).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.prodName}>{p.name}</Text>
                    <Text style={styles.meta}>
                      ₹{formatInr(p.price)} {p.unit} · {t('Stock:', 'స్టాక్:')} {p.stockQuantity}
                    </Text>
                    <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </View>
                </View>
              </AppCard>
            );
          })}
        </>
      ) : null}

      <AppCard>
        <AppButton mode="outlined" onPress={() => router.push('/(vendor)/marketplace' as never)}>
          {t('Browse public marketplace', 'మార్కెట్‌ప్లేస్ చూడండి')}
        </AppButton>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  section: { fontWeight: '700', color: colors.primaryDark },
  approvedName: { fontWeight: '700', color: colors.ink, fontSize: 16, marginTop: spacing.xs },
  muted: { color: colors.muted, fontSize: 12, marginTop: spacing.xs },
  info: { color: colors.success, marginBottom: spacing.sm },
  input: { backgroundColor: colors.surface, marginTop: spacing.sm },
  search: { backgroundColor: colors.surface, marginBottom: spacing.sm },
  prodRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: 64, height: 64, borderRadius: radius.control, backgroundColor: colors.surfaceAlt },
  thumbPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: radius.control,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbText: { fontSize: 22, fontWeight: '700', color: colors.primaryDark },
  prodName: { fontWeight: '700', color: colors.ink, fontSize: 16 },
  meta: { color: colors.info, fontSize: 13, marginTop: 2 },
});
