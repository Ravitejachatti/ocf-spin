import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { configApi, moderatorApi } from '../../../src/api/staff';
import type { CaseCategoryItem, CaseSummary, ExpertProfileItem } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { CategoryPicker } from '../../../src/components/ui/CategoryPicker';
import { EvidenceGallery } from '../../../src/components/ui/EvidenceGallery';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function ModeratorCaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [item, setItem] = useState<CaseSummary | null>(null);
  const [experts, setExperts] = useState<ExpertProfileItem[]>([]);
  const [categories, setCategories] = useState<CaseCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const [c, exp, cats] = await Promise.all([
        moderatorApi.getCase(id),
        moderatorApi.listVerifiedExperts(),
        configApi.listCaseCategories().catch(() => []),
      ]);
      setItem(c);
      setExperts(exp);
      setCategories(cats.filter((cat) => cat.isActive !== false));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load case.', 'కేసు లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /></AppScreen>;

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={item?.caseNumber ?? t('Case triage', 'కేసు సమీక్ష')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {item ? (
        <>
          <AppCard>
            <View style={styles.badges}>
              <StatusBadge status={item.status} />
              {item.isPriority ? <StatusBadge status="PRIORITY" tone="danger" /> : null}
            </View>
            <Text style={styles.label}>{t('Farmer', 'రైతు')}</Text>
            <Text>{item.farmer?.name ?? '-'}</Text>
            <Text style={styles.label}>{t('Crop / Category', 'పంట / వర్గం')}</Text>
            <Text>{item.crop?.name ?? item.cropName ?? t('General', 'సాధారణ')} · {item.category?.name ?? '-'}</Text>
            <Text style={styles.label}>{t('Problem', 'సమస్య')}</Text>
            <Text>{item.problemDescription}</Text>
            {item.evidenceNotes ? (
              <>
                <Text style={styles.label}>{t('Evidence notes', 'సాక్ష్య గమనికలు')}</Text>
                <Text>{item.evidenceNotes}</Text>
              </>
            ) : null}
            <EvidenceGallery urls={item.evidenceMediaUrls} />
            <CategoryPicker
              categories={categories}
              selectedId={item.category?.id}
              disabled={busy}
              onSelect={(categoryId) => {
                void run(() => moderatorApi.setCategory(item.id, categoryId));
              }}
            />
          </AppCard>

          {item.status === 'SUBMITTED' ? (
            <AppCard>
              <AppButton onPress={() => run(() => moderatorApi.startReview(item.id))} loading={busy} disabled={busy}>
                {t('Start review', 'సమీక్ష ప్రారంభించండి')}
              </AppButton>
            </AppCard>
          ) : null}

          {item.priorityRequested && !item.isPriority ? (
            <AppCard>
              <Text style={styles.sectionTitle}>{t('Emergency priority requested', 'అత్యవసర ప్రాధాన్యత అభ్యర్థన')}</Text>
              <AppButton onPress={() => run(() => moderatorApi.confirmPriority(item.id, true))} disabled={busy}>
                {t('Confirm priority', 'ప్రాధాన్యత నిర్ధారించండి')}
              </AppButton>
              <AppButton mode="outlined" textColor={colors.danger} onPress={() => run(() => moderatorApi.confirmPriority(item.id, false))} disabled={busy}>
                {t('Deny priority', 'తిరస్కరించండి')}
              </AppButton>
            </AppCard>
          ) : null}

          {item.status === 'UNDER_REVIEW' || item.status === 'SUBMITTED' ? (
            <AppCard>
              <Text style={styles.sectionTitle}>{t('Assign verified expert', 'ధృవీకరించిన నిపుణుడిని కేటాయించండి')}</Text>
              {experts.length === 0 ? (
                <Text style={styles.muted}>{t('No verified experts available.', 'ధృవీకరించిన నిపుణులు అందుబాటులో లేరు.')}</Text>
              ) : (
                experts.map((exp) => (
                  <View key={exp.id} style={styles.expertRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.expertName}>{exp.user?.name ?? exp.qualification ?? exp.id}</Text>
                      <Text style={styles.muted}>{exp.qualification ?? ''}</Text>
                    </View>
                    <AppButton
                      mode="outlined"
                      disabled={busy}
                      onPress={() => run(() => moderatorApi.assignExpert(item.id, exp.userId))}
                    >
                      {t('Assign', 'కేటాయించు')}
                    </AppButton>
                  </View>
                ))
              )}
            </AppCard>
          ) : null}
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.md, marginBottom: 2 },
  sectionTitle: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  expertRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  expertName: { fontWeight: '600', color: colors.ink },
  muted: { color: colors.muted, fontSize: 12 },
});
