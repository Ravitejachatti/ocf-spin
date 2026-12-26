import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type { UsageSummary } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { KpiTile } from '../../src/components/ui/KpiTile';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

type UsageSection = 'unanswered' | 'errors' | 'pages' | 'answered' | 'tours';

export default function AdminUsageScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [days, setDays] = useState('14');
  const [section, setSection] = useState<UsageSection>('unanswered');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await adminApi.getUsageSummary(Number(days)));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load usage telemetry.', 'వినియోగ వివరాలు లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [days, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const rows = useMemo(() => {
    if (!data) return [];
    const base =
      section === 'unanswered'
        ? data.unanswered
        : section === 'errors'
          ? data.errors
          : section === 'pages'
            ? data.pages
            : section === 'answered'
              ? data.answered
              : data.tours;
    const q = search.trim().toLowerCase();
    return [...base]
      .filter((r) => !q || r.name.toLowerCase().includes(q))
      .sort((a, b) => b.count - a.count);
  }, [data, search, section]);

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Usage telemetry', 'వినియోగ గణాంకాలు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />

      <FilterChips
        value={days}
        onChange={setDays}
        options={[
          { value: '7', label: t('7 days', '7 రోజులు') },
          { value: '14', label: t('14 days', '14 రోజులు') },
          { value: '30', label: t('30 days', '30 రోజులు') },
          { value: '90', label: t('90 days', '90 రోజులు') },
        ]}
      />

      {error ? <ErrorState label={error} /> : null}
      {loading && !data ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}

      {data ? (
        <>
          <View style={styles.grid}>
            <KpiTile label={t('Page views', 'పేజీ వీక్షణలు')} value={data.totals.page ?? 0} />
            <KpiTile label={t('Help answered', 'సమాధానమిచ్చినవి')} value={data.totals.chat_answer ?? 0} />
            <KpiTile
              label={t('Unanswered', 'సమాధానం లేనివి')}
              value={data.totals.chat_unanswered ?? 0}
              highlight={(data.totals.chat_unanswered ?? 0) > 0}
            />
            <KpiTile
              label={t('Errors', 'లోపాలు')}
              value={data.totals.error ?? 0}
              highlight={(data.totals.error ?? 0) > 0}
            />
          </View>

          <FilterChips
            value={section}
            onChange={(v) => setSection(v as UsageSection)}
            options={[
              { value: 'unanswered', label: `${t('Unanswered', 'సమాధానం లేనివి')} (${data.unanswered.length})` },
              { value: 'errors', label: `${t('Errors', 'లోపాలు')} (${data.errors.length})` },
              { value: 'pages', label: `${t('Pages', 'పేజీలు')} (${data.pages.length})` },
              { value: 'answered', label: `${t('Answered', 'సమాధానం')} (${data.answered.length})` },
              { value: 'tours', label: `${t('Tours', 'టూర్స్')} (${data.tours.length})` },
            ]}
          />

          {section === 'pages' && data.pageViewsByRole.length > 0 ? (
            <AppCard>
              <Text style={styles.meta}>
                {data.pageViewsByRole.map((r) => `${r.role}: ${r.count}`).join(' · ')}
              </Text>
            </AppCard>
          ) : null}

          <TextInput
            label={t('Search', 'వెతకండి')}
            value={search}
            onChangeText={setSearch}
            mode="outlined"
            style={styles.search}
          />

          {rows.length === 0 ? <EmptyState label={t('No data for this period.', 'ఈ కాలానికి డేటా లేదు.')} /> : null}
          {rows.map((r) => (
            <AppCard key={r.name}>
              <View style={styles.row}>
                <Text style={styles.name}>{r.name}</Text>
                <Text style={styles.count}>{r.count}</Text>
              </View>
              {r.lastAt ? (
                <Text style={styles.meta}>{new Date(r.lastAt).toLocaleString('en-IN')}</Text>
              ) : null}
            </AppCard>
          ))}
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  search: { backgroundColor: colors.surface, marginBottom: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  name: { flex: 1, fontWeight: '600', color: colors.ink },
  count: { fontWeight: '700', fontSize: 16, color: colors.primaryDark },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
