import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { expertApi } from '../../../src/api/staff';
import type { KnowledgeArticleItem } from '../../../src/api/domain';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function ExpertArticlesScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [articles, setArticles] = useState<KnowledgeArticleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setArticles(await expertApi.listMyArticles());
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load articles.', 'వ్యాసాలు లోడ్ కాలేదు.'));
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
        title={t('My articles', 'నా వ్యాసాలు')}
        subtitle={t('Drafts created from resolved cases.', 'పరిష్కరించిన కేసుల నుండి రూపొందించిన వ్యాసాలు.')}
      />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && articles.length === 0 ? <EmptyState label={t('No articles yet.', 'ఇంకా వ్యాసాలు లేవు.')} /> : null}
      {articles.map((a) => (
        <AppCard key={a.id} onPress={() => router.push(`/(expert)/articles/${a.id}`)}>
          <Text style={styles.title}>{a.title}</Text>
          <StatusBadge status={a.status} />
          {a.rejectionReason ? <Text style={styles.reason}>{a.rejectionReason}</Text> : null}
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontWeight: '700', color: colors.ink },
  reason: { color: colors.danger, fontSize: 12, marginTop: spacing.xs },
});
