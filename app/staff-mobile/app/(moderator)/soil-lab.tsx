import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Text } from 'react-native-paper';
import { moderatorApi } from '../../src/api/staff';
import { safeOpenUrl } from '../../src/utils/safeActions';
import type { SoilSampleItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../src/theme/tokens';

export default function ModeratorSoilLabScreen() {
  const { t } = useI18n();
  const [samples, setSamples] = useState<SoilSampleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSamples(await moderatorApi.listSoilQueue());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load soil samples.', 'నమూనాలు లోడ్ కాలేదు.'));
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

  const advance = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Update failed.', 'అప్‌డేట్ విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  const uploadReportPdf = async (id: string) => {
    setError(null);
    const picked = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    const fileName = asset.name?.toLowerCase().endsWith('.pdf')
      ? asset.name
      : `${asset.name ?? `soil-report-${Date.now()}`}.pdf`;
    await advance(id, () =>
      moderatorApi.uploadSoilReport(id, asset.uri, fileName, 'application/pdf'),
    );
  };

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader title={t('Soil lab queue', 'మట్టి పరీక్ష క్యూ')} subtitle={t('Advance sample status step by step.', 'నమూనా స్థితిని అప్‌డేట్ చేయండి.')} />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && samples.length === 0 ? <EmptyState label={t('No soil samples in queue.', 'నమూనాలు లేవు.')} /> : null}
      {samples.map((s) => (
        <AppCard key={s.id}>
          <Text style={styles.code}>{s.sampleCode}</Text>
          <Text style={styles.meta}>{s.farmer?.name ?? '-'} · {s.farmLand?.label ?? '-'}</Text>
          <StatusBadge status={s.status} />
          {s.status === 'CREATED' ? (
            <AppButton disabled={busyId === s.id} onPress={() => advance(s.id, () => moderatorApi.dispatchSoil(s.id))}>
              {t('Mark dispatched', 'పంపినట్లు గుర్తించు')}
            </AppButton>
          ) : null}
          {s.status === 'DISPATCHED' ? (
            <AppButton disabled={busyId === s.id} onPress={() => advance(s.id, () => moderatorApi.receiveSoil(s.id))}>
              {t('Mark received', 'స్వీకరించినట్లు గుర్తించు')}
            </AppButton>
          ) : null}
          {s.status === 'RECEIVED' ? (
            <AppButton disabled={busyId === s.id} onPress={() => advance(s.id, () => moderatorApi.testSoil(s.id))}>
              {t('Mark tested', 'పరీక్షించినట్లు గుర్తించు')}
            </AppButton>
          ) : null}
          {s.status === 'TESTED' ? (
            <AppButton disabled={busyId === s.id} loading={busyId === s.id} onPress={() => uploadReportPdf(s.id)}>
              {t('Upload report PDF', 'రిపోర్ట్ PDF అప్‌లోడ్')}
            </AppButton>
          ) : null}
          {s.status === 'REPORT_AVAILABLE' && s.reportUrl ? (
            <AppButton mode="outlined" onPress={() => { void safeOpenUrl(s.reportUrl, setError); }}>
              {t('View uploaded report', 'రిపోర్ట్ చూడండి')}
            </AppButton>
          ) : null}
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  code: { fontWeight: '700', color: colors.primaryDark, fontSize: 16 },
  meta: { color: colors.muted, marginTop: spacing.xs },
  hint: { color: colors.info, fontSize: 12, marginTop: spacing.sm },
});
