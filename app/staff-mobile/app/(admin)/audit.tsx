import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type { AuditLogItem } from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { FilterChips } from '../../src/components/ui/FilterChips';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminAuditLogScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [entityTypes, setEntityTypes] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [items, types] = await Promise.all([
        adminApi.listAudit(selectedType || undefined),
        adminApi.listAuditEntityTypes().catch(() => []),
      ]);
      setLogs(items);
      setEntityTypes(types);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load audit log.', 'ఆడిట్ లాగ్ లోడ్ కాలేదు.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedType, t]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const q = query.trim().toLowerCase();
  const filtered = logs.filter(
    (l) =>
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.entityType.toLowerCase().includes(q) ||
      (l.actor?.name ?? '').toLowerCase().includes(q),
  );

  return (
    <AppScreen
      scroll
      safeTop
      safeBottom
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
    >
      <ScreenHeader
        title={t('Audit log', 'ఆడిట్ లాగ్')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {entityTypes.length > 0 ? (
        <FilterChips
          value={selectedType}
          onChange={setSelectedType}
          options={[{ value: '', label: t('All', 'అన్నీ') }, ...entityTypes.map((et) => ({ value: et, label: et }))]}
        />
      ) : null}
      <TextInput label={t('Filter action, entity, or actor', 'యాక్షన్ లేదా పేరు వెతకండి')} value={query} onChangeText={setQuery} mode="outlined" style={styles.search} />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && filtered.length === 0 ? <EmptyState label={t('No audit entries.', 'లాగ్ ఎంట్రీలు లేవు.')} /> : null}
      {filtered.slice(0, 100).map((l) => (
        <AppCard key={l.id}>
          <Text style={styles.action}>{l.action}</Text>
          <Text style={styles.meta}>{l.entityType} · {l.entityId.slice(0, 8)}</Text>
          <Text style={styles.meta}>{l.actor?.name ?? 'System'} · {new Date(l.createdAt).toLocaleString()}</Text>
        </AppCard>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  search: { backgroundColor: colors.surface, marginBottom: spacing.md },
  action: { fontWeight: '700', color: colors.primaryDark },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
