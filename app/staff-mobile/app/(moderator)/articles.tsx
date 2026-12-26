import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { moderatorApi } from '../../src/api/staff';
import type { KnowledgeArticleItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../src/theme/tokens';

export default function ModeratorArticlesScreen() {
  const { t } = useI18n();
  const [pending, setPending] = useState<KnowledgeArticleItem[]>([]);
  const [flagged, setFlagged] = useState<KnowledgeArticleItem[]>([]);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, f] = await Promise.all([moderatorApi.listPendingArticles(), moderatorApi.listFlaggedArticles()]);
      setPending(p);
      setFlagged(f);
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

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      setReason('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader
        title={t('Article review', 'వ్యాసాల సమీక్ష')}
        subtitle={t('Approve new articles or resolve flagged content.', 'వ్యాసాలను ఆమోదించండి లేదా తిరస్కరించండి.')}
      />
      {error ? <ErrorState label={error} /> : null}
      <TextInput
        label={t('Rejection / send-back reason (when rejecting)', 'తిరస్కరణ కారణం')}
        value={reason}
        onChangeText={setReason}
        mode="outlined"
        style={styles.reasonInput}
      />
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      <Text style={styles.section}>{t('Pending review', 'సమీక్ష పెండింగ్')} ({pending.length})</Text>
      {!loading && pending.length === 0 ? <EmptyState label={t('No pending articles.', 'పెండింగ్ వ్యాసాలు లేవు.')} /> : null}
      {pending.map((a) => (
        <AppCard key={a.id}>
          <Text style={styles.title}>{a.title}</Text>
          <StatusBadge status={a.status} />
          <Text style={styles.body}>{a.expertSolution}</Text>
          <AppButton disabled={busyId === a.id} loading={busyId === a.id} onPress={() => act(a.id, () => moderatorApi.approveArticle(a.id))}>
            {t('Approve & publish', 'ఆమోదించు & ప్రచురించు')}
          </AppButton>
          <AppButton
            mode="outlined"
            textColor={colors.danger}
            disabled={busyId === a.id || reason.trim().length < 3}
            onPress={() => act(a.id, () => moderatorApi.rejectArticle(a.id, reason.trim()))}
          >
            {t('Reject with reason', 'తిరస్కరించు')}
          </AppButton>
        </AppCard>
      ))}

      {flagged.length > 0 ? (
        <>
          <Text style={styles.section}>{t('Flagged published', 'ఫ్లాగ్ చేయబడినవి')} ({flagged.length})</Text>
          {flagged.map((a) => (
            <AppCard key={a.id}>
              <Text style={styles.title}>{a.title}</Text>
              <Text style={styles.flag}>{a.flagReason ?? t('Flagged for low rating', 'తక్కువ రేటింగ్ కారణంగా ఫ్లాగ్ చేయబడింది')}</Text>
              <AppButton mode="outlined" disabled={busyId === a.id} onPress={() => act(a.id, () => moderatorApi.clearArticleFlag(a.id))}>
                {t('Keep published (clear flag)', 'ఫ్లాగ్ తొలగించు')}
              </AppButton>
              <AppButton
                mode="text"
                textColor={colors.danger}
                disabled={busyId === a.id || reason.trim().length < 3}
                onPress={() => act(a.id, () => moderatorApi.sendBackArticle(a.id, reason.trim()))}
              >
                {t('Send back for revision', 'సవరణకు పంపండి')}
              </AppButton>
            </AppCard>
          ))}
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  reasonInput: { backgroundColor: colors.surface, marginBottom: spacing.md },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm, marginTop: spacing.sm },
  title: { fontWeight: '700', color: colors.ink },
  body: { color: colors.muted, marginTop: spacing.xs },
  flag: { color: colors.warning, fontSize: 13, marginTop: spacing.xs },
});
