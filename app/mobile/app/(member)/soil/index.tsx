import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Menu, Switch, Text } from 'react-native-paper';
import { CaseItem, domainApi, FarmLand } from '../../../src/api/domain';
import { memberApi, SoilSample } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';
import { spacing } from '../../../src/theme/tokens';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';

export default function SoilSamples() {
  const { t } = useI18n();
  const router = useRouter();
  const [samples, setSamples] = useState<SoilSample[]>([]);
  const [farms, setFarms] = useState<FarmLand[]>([]);
  const [farmId, setFarmId] = useState('');
  const [caseId, setCaseId] = useState('');
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

  useEffect(() => {
    void Promise.all([memberApi.soilSamples(), domainApi.farms(), domainApi.cases()])
      .then(([items, parcels, caseItems]) => { setSamples(items); setFarms(parcels); setCases(caseItems); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load soil samples.'))
      .finally(() => setLoading(false));
  }, []);

  const create = async () => {
    try {
      const sample = await memberApi.createSoilSample(farmId, caseId || undefined);
      setSamples((current) => [sample, ...current]);
      setFarmId('');
      setCaseId('');
      setConfirmed(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not create soil sample.');
    }
  };

  return (
    <AppScreen>
      {loading ? <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /> : null}
      <MenuSelector label={t('Parcel', 'పరсел')} value={farmId} options={farms.map((farm) => ({ id: farm.id, label: farm.label }))} onSelect={setFarmId} />
      <MenuSelector label={t('Link to case (optional)', 'కేసుకు లింక్ చేయండి (ఐచ్ఛికం)')} value={caseId} options={[{ id: '', label: t('None', 'ఏదీ కాదు') }, ...cases.map((item) => ({ id: item.id, label: item.caseNumber ?? item.id.slice(0, 8) }))]} onSelect={setCaseId} />
      <MenuSelector label={t('Status', 'స్థితి')} value={statusFilter} options={[{ id: '', label: t('All', 'అన్నీ') }, ...Array.from(new Set(samples.map((sample) => sample.status))).map((status) => ({ id: status, label: status }))]} onSelect={setStatusFilter} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[{ id: 'newest', label: t('Newest', 'కొత్తవి') }, { id: 'oldest', label: t('Oldest', 'పాతవి') }]} onSelect={(value) => setSort(value as typeof sort)} />
      <View style={styles.row}>
        <Text style={styles.label}>{t('I watched the collection video', 'సేకరణ వీడియో చూసాను')}</Text>
        <Switch accessibilityLabel={t('I watched the collection video', 'సేకరణ వీడియో చూసాను')} value={confirmed} onValueChange={setConfirmed} />
      </View>
      <AppButton disabled={!farmId || !confirmed} onPress={() => void create()}>{t('Request soil test', 'మట్టి పరీక్షను అభ్యర్థించండి')}</AppButton>
      {error ? <ErrorState label={error} /> : null}
      {!loading ? <FlatList data={samples.filter((sample) => !statusFilter || sample.status === statusFilter).sort((a, b) => sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt))} keyExtractor={(sample) => sample.id} renderItem={({ item }) => (
        <AppCard style={styles.card} onPress={() => router.push({ pathname: routes.soilDetail, params: { id: item.id } })}>
          <View style={styles.cardContent}><Text variant="titleMedium">{item.sampleCode}</Text><Text>{item.farmLand.label}</Text><StatusBadge status={item.status} /></View>
        </AppCard>
      )} ListEmptyComponent={<EmptyState label={t('No soil tests', 'మట్టి పరీక్షలు లేవు')} />} /> : null}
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
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  label: { flex: 1 },
  card: { marginTop: spacing.sm },
  cardContent: { padding: spacing.md },
});
