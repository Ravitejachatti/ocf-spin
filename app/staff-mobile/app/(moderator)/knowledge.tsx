import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { moderatorApi } from '../../src/api/staff';
import type { KnowledgeArticleItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function ModeratorKnowledgeScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [articles, setArticles] = useState<KnowledgeArticleItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setArticles(await moderatorApi.listPublishedKnowledge());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load knowledge base.', 'జ్ఞాన భాండాగారం లోడ్ కాలేదు.'));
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

  const filtered = articles.filter((a) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.expertSolution.toLowerCase().includes(q) ||
      (a.crop?.name ?? a.cropName ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Knowledge base', 'జ్ఞాన భాండాగారం')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      <TextInput
        label={t('Search by title, crop, or solution', 'శీర్షిక లేదా పంట ద్వారా వెతకండి')}
        value={query}
        onChangeText={setQuery}
        mode="outlined"
        style={styles.search}
      />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && filtered.length === 0 ? <EmptyState label={t('No matching articles.', 'సరిపోయే వ్యాసాలు లేవు.')} /> : null}
      {filtered.map((a) => (
        <AppCard key={a.id}>
          <Text style={styles.title}>{a.title}</Text>
          <Text style={styles.meta}>{a.crop?.name ?? a.cropName ?? '-'} · {a.category?.name ?? '-'}</Text>
          <Text style={styles.solution}>{a.expertSolution}</Text>
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  search: { backgroundColor: colors.surface, marginBottom: spacing.md },
  title: { fontWeight: '700', color: colors.primaryDark },
  meta: { color: colors.info, fontSize: 12, marginTop: 2 },
  solution: { color: colors.ink, marginTop: spacing.xs },
});
