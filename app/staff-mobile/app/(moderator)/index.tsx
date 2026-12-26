import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { moderatorApi } from '../../src/api/staff';
import type { CaseSummary } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { TopActionsBar } from '../../src/components/ui/TopActionsBar';
import { colors, spacing } from '../../src/theme/tokens';

export default function ModeratorQueueScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setCases(await moderatorApi.listCaseQueue());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not load case queue.', 'కేసు క్యూ లోడ్ కాలేదు.'));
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
        title={t('Moderator queue', 'మోడరేటర్ క్యూ')}
        subtitle={t('Triage cases, confirm priority, and assign verified experts.', 'కేసులను సమీక్షించి నిపుణులకు కేటాయించండి.')}
        right={<TopActionsBar />}
      />
      {error ? <ErrorState label={error} /> : null}
      <FilterChips
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'ALL', label: t('All', 'అన్నీ') },
          { value: 'PRIORITY', label: t('Priority', 'అత్యవసరం') },
          { value: 'SUBMITTED', label: t('Submitted', 'సమర్పించబడింది') },
          { value: 'UNDER_REVIEW', label: t('Under review', 'సమీక్షలో') },
        ]}
      />
      {loading ? <LoadingState label={t('Loading queue...', 'క్యూ లోడ్ అవుతోంది...')} /> : null}
      {!loading && cases.length === 0 ? <EmptyState label={t('No cases waiting for triage.', 'సమీక్ష కోసం కేసులు లేవు.')} /> : null}
      {(() => {
        const filtered = cases.filter((c) => {
          if (filter === 'ALL') return true;
          if (filter === 'PRIORITY') return !!(c.isPriority || c.priorityRequested);
          return c.status === filter;
        });
        if (!loading && cases.length > 0 && filtered.length === 0) {
          return <EmptyState label={t('No cases match this filter.', 'ఈ ఫిల్టర్‌కు సరిపోయే కేసులు లేవు.')} />;
        }
        return filtered.map((item) => (
        <AppCard key={item.id} onPress={() => router.push(`/(moderator)/cases/${item.id}`)}>
          <View style={styles.row}>
            <Text style={styles.caseNo}>{item.caseNumber ?? t('Case', 'కేసు')}</Text>
            {item.isPriority ? (
              <StatusBadge status="PRIORITY" tone="danger" />
            ) : item.priorityRequested ? (
              <StatusBadge status="Priority requested" tone="warning" />
            ) : null}
          </View>
          <Text style={styles.meta}>
            {item.category?.name ?? '-'} · {item.crop?.name ?? item.cropName ?? t('General', 'సాధారణ')}
          </Text>
          <Text numberOfLines={2} style={styles.desc}>{item.problemDescription}</Text>
          <View style={styles.footer}>
            <StatusBadge status={item.status} />
            <Text style={styles.farmer}>{item.farmer?.name ?? ''}</Text>
          </View>
        </AppCard>
      ));
      })()}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  caseNo: { fontWeight: '700', color: colors.primaryDark, fontSize: 16 },
  meta: { color: colors.info, fontSize: 13, marginTop: spacing.xs },
  desc: { color: colors.ink, marginTop: spacing.xs },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  farmer: { color: colors.muted, fontSize: 12 },
});
