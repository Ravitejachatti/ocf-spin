import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type { ReportsSummary } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { KpiTile } from '../../src/components/ui/KpiTile';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminReportsScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSummary(await adminApi.getSummary());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load reports.', 'రిపోర్ట్ లోడ్ కాలేదు.'));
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
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Reports', 'రిపోర్టులు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}

      {summary ? (
        <>
          <View style={styles.grid}>
            <KpiTile label={t('Total cases', 'మొత్తం కేసులు')} value={summary.totalCases ?? 0} />
            <KpiTile label={t('Open cases', 'తెరిచిన కేసులు')} value={summary.openCases ?? 0} />
            <KpiTile label={t('Resolved', 'పరిష్కరించినవి')} value={summary.resolvedCases ?? 0} />
            <KpiTile
              label={t('Avg resolution (d)', 'సగటు రోజులు')}
              value={typeof summary.avgResolutionDays === 'number' ? summary.avgResolutionDays.toFixed(1) : '-'}
            />
          </View>

          {summary.casesByStatus?.length ? (
            <AppCard>
              <Text style={styles.section}>{t('Cases by status', 'స్థితి వారీగా కేసులు')}</Text>
              {summary.casesByStatus.map((r) => (
                <View key={r.status} style={styles.row}>
                  <Text style={styles.label}>{r.status}</Text>
                  <Text style={styles.val}>{r.count}</Text>
                </View>
              ))}
            </AppCard>
          ) : null}

          {summary.casesByCategory?.length ? (
            <AppCard>
              <Text style={styles.section}>{t('Cases by category', 'వర్గం వారీగా కేసులు')}</Text>
              {summary.casesByCategory.map((r) => (
                <View key={r.category} style={styles.row}>
                  <Text style={styles.label}>{r.category}</Text>
                  <Text style={styles.val}>{r.count}</Text>
                </View>
              ))}
            </AppCard>
          ) : null}

          {summary.casesByCrop?.length ? (
            <AppCard>
              <Text style={styles.section}>{t('Cases by crop', 'పంట వారీగా కేసులు')}</Text>
              {summary.casesByCrop.map((r) => (
                <View key={r.crop} style={styles.row}>
                  <Text style={styles.label}>{r.crop}</Text>
                  <Text style={styles.val}>{r.count}</Text>
                </View>
              ))}
            </AppCard>
          ) : null}

          {summary.expertWorkload?.length ? (
            <AppCard>
              <Text style={styles.section}>{t('Expert workload', 'నిపుణుల పని భారం')}</Text>
              {summary.expertWorkload.map((e) => (
                <View key={e.expertId} style={styles.row}>
                  <Text style={styles.label}>{e.name}</Text>
                  <Text style={styles.val}>{e.resolvedCount}/{e.assignedCount}</Text>
                </View>
              ))}
            </AppCard>
          ) : null}

          {summary.usersByRole?.length ? (
            <AppCard>
              <Text style={styles.section}>{t('Users by role', 'పాత్ర వారీగా యూజర్లు')}</Text>
              {summary.usersByRole.map((r) => (
                <View key={r.role} style={styles.row}>
                  <Text style={styles.label}>{r.role}</Text>
                  <Text style={styles.val}>{r.count}</Text>
                </View>
              ))}
            </AppCard>
          ) : null}
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: spacing.xs },
  label: { color: colors.ink, flex: 1 },
  val: { fontWeight: '700', color: colors.primaryDark },
});
