import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Menu, Text } from 'react-native-paper';
import { domainApi, CaseItem } from '../../../src/api/domain';
import { useAuth } from '../../../src/auth/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { CaseDraft, loadDrafts, removeDraft } from '../../../src/storage/draftStore';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';
import { spacing } from '../../../src/theme/tokens';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';

export default function Cases() {
  const { t } = useI18n();
  const { session } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<CaseItem[]>([]);
  const [drafts, setDrafts] = useState<CaseDraft[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [section, setSection] = useState<'open' | 'completed' | 'drafts'>('open');
  const load = async () => {
    try {
      const [cases, localDrafts] = await Promise.all([
        domainApi.cases(),
        session ? loadDrafts(session.accountKey) : Promise.resolve([]),
      ]);
      setItems(cases);
      setDrafts(localDrafts);
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not load cases.', 'కేసులను లోడ్ చేయలేకపోయాము.'));
    }
  };
  useEffect(() => {
    void Promise.all([
      domainApi.cases(),
      session ? loadDrafts(session.accountKey) : Promise.resolve([]),
    ])
      .then(([cases, localDrafts]) => {
        setItems(cases);
        setDrafts(localDrafts);
        setError('');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : t('Could not load cases.', 'కేసులను లోడ్ చేయలేకపోయాము.')))
      .finally(() => setLoading(false));
  }, [session, t]);

  const retryDraft = async (draft: CaseDraft) => {
    setBusyId(draft.id);
    setError('');
    try {
      const result = await domainApi.createCase({
        farmLandId: draft.farmLandId,
        categoryId: draft.categoryId,
        cropId: draft.cropId,
        cropName: draft.cropName,
        relatedCaseId: draft.relatedCaseId,
        requestPriority: draft.requestPriority,
        problemDescription: draft.problemDescription,
        evidenceNotes: draft.evidenceNotes,
      });

      const evidence = draft.evidenceAssets ?? draft.evidenceUris.map((uri) => ({
        uri,
        name: uri.split('/').pop() ?? 'evidence.jpg',
        mimeType: 'image/jpeg',
      }));
      for (const asset of evidence) {
        await domainApi.uploadEvidence(result.id, asset.uri, asset.name, asset.mimeType);
      }

      await domainApi.submitCase(result.id);
      if (session) await removeDraft(session.accountKey, draft.id);
      await load();
      router.push({ pathname: routes.caseDetail, params: { id: result.id } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('Could not retry draft.', 'డ్రాఫ్ట్‌ను మళ్లీ ప్రయత్నించలేకపోయాము.'));
    } finally {
      setBusyId('');
    }
  };
  const openCases = items.filter((item) => item.status !== 'CLOSED' && item.status !== 'FARMER_CONFIRMED');
  const completedCases = items.filter((item) => item.status === 'CLOSED' || item.status === 'FARMER_CONFIRMED');
  const visibleCases = (section === 'drafts' ? [] : section === 'completed' ? completedCases : openCases)
    .filter((item) => !statusFilter || item.status === statusFilter)
    .sort((a, b) => sort === 'oldest'
      ? a.createdAt.localeCompare(b.createdAt)
      : sort === 'priority'
        ? Number(b.isPriority) - Number(a.isPriority)
        : b.createdAt.localeCompare(a.createdAt));
  return (
    <AppScreen>
      {loading ? <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /> : null}
      <AppButton onPress={() => router.push(routes.newCase)}>{t('Create case', 'కొత్త కేసు సృష్టించండి')}</AppButton>
      <MenuSelector label={t('Section', 'విభాగం')} value={section} options={[
        { id: 'open', label: t('Open cases', 'తెరచి ఉన్న కేసులు') },
        { id: 'completed', label: t('Completed cases', 'పూర్తయిన కేసులు') },
        { id: 'drafts', label: t('Saved drafts', 'సేవ్ చేసిన డ్రాఫ్ట్‌లు') },
      ]} onSelect={(value) => setSection(value as typeof section)} />
      <MenuSelector label={t('Status', 'స్థితి')} value={statusFilter} options={[{ id: '', label: t('All', 'అన్నీ') }, ...Array.from(new Set(items.map((item) => item.status))).map((status) => ({ id: status, label: status }))]} onSelect={setStatusFilter} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[{ id: 'newest', label: t('Newest', 'కొత్తవి') }, { id: 'oldest', label: t('Oldest', 'పాతవి') }, { id: 'priority', label: t('Priority', 'ప్రాధాన్యం') }]} onSelect={(value) => setSort(value as typeof sort)} />
      {error ? <ErrorState label={error} /> : null}
      {section === 'drafts' ? drafts.map((draft) => (
        <AppCard key={draft.id} style={styles.card}><View style={styles.cardContent}>
          <Text variant="titleMedium">{t('Saved draft', 'సేవ్ చేసిన డ్రాఫ్ట్')}</Text>
          <Text numberOfLines={2}>{draft.problemDescription}</Text>
          <View style={styles.draftActions}>
            <AppButton mode="text" onPress={() => router.push({ pathname: routes.newCase, params: { draftId: draft.id } })}>
              {t('Resume', 'కొనసాగించు')}
            </AppButton>
            {draft.status === 'submit-pending' ? (
              <AppButton mode="text" loading={busyId === draft.id} disabled={!!busyId} onPress={() => void retryDraft(draft)}>
                {t('Retry submit', 'సమర్పణను మళ్లీ ప్రయత్నించు')}
              </AppButton>
            ) : null}
          </View>
        </View></AppCard>
      )) : null}
      {!loading && section !== 'drafts' ? <FlatList data={visibleCases} keyExtractor={(item) => item.id} renderItem={({ item }) => (
        <AppCard style={styles.card} onPress={() => router.push({ pathname: routes.caseDetail, params: { id: item.id } })}>
          <View style={styles.cardContent}>
            <Text variant="titleMedium">{item.caseNumber ?? t('Draft', 'డ్రాఫ్ట్')}</Text>
            <StatusBadge status={item.status} />
            <Text>{item.category?.name}</Text>
            <Text numberOfLines={2}>{item.problemDescription}</Text>
          </View>
        </AppCard>
      )} ListEmptyComponent={<EmptyState label={section === 'completed' ? t('No completed cases', 'పూర్తయిన కేసులు లేవు') : t('No open cases', 'తెరచి ఉన్న కేసులు లేవు')} />} /> : null}
    </AppScreen>
  );
}

function MenuSelector({ label, value, options, onSelect }: { label: string; value: string; options: { id: string; label: string }[]; onSelect: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.id === value)?.label;
  return <Menu visible={visible} onDismiss={() => setVisible(false)} anchor={<AppButton mode="outlined" accessibilityLabel={label} onPress={() => setVisible(true)}>{selected ? `${label}: ${selected}` : label}</AppButton>}>
    {options.map((option) => <Menu.Item key={option.id} title={option.label} onPress={() => { onSelect(option.id); setVisible(false); }} />)}
  </Menu>;
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.sm },
  cardContent: { padding: spacing.md },
  draftActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
});
