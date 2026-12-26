import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Menu, Text } from 'react-native-paper';
import { memberApi, Order } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { EmptyState, ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';
import { spacing } from '../../../src/theme/tokens';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';

export default function Orders() {
  const { t } = useI18n();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

  useEffect(() => {
    void memberApi.orders()
      .then(setOrders)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load orders.'))
      .finally(() => setLoading(false));
  }, []);

  const visible = orders.filter((order) => !statusFilter || order.status === statusFilter)
    .sort((a, b) => sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));

  return (
    <AppScreen>
      {loading ? <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} /> : null}
      <MenuSelector label={t('Status', 'స్థితి')} value={statusFilter} options={[{ id: '', label: t('All', 'అన్నీ') }, ...Array.from(new Set(orders.map((order) => order.status))).map((status) => ({ id: status, label: status }))]} onSelect={setStatusFilter} />
      <MenuSelector label={t('Sort', 'క్రమపరచండి')} value={sort} options={[{ id: 'newest', label: t('Newest', 'కొత్తవి') }, { id: 'oldest', label: t('Oldest', 'పాతవి') }]} onSelect={(value) => setSort(value as typeof sort)} />
      {error ? <ErrorState label={error} /> : null}
      {!loading ? <FlatList data={visible} keyExtractor={(order) => order.id} renderItem={({ item }) => (
        <AppCard style={styles.card} onPress={() => router.push({ pathname: routes.orderDetail, params: { id: item.id } })}>
          <View style={styles.cardContent}><Text variant="titleMedium">{item.orderNumber}</Text><Text>₹{item.totalAmount.toFixed(2)}</Text><StatusBadge status={item.status} /><StatusBadge status={item.paymentStatus} /></View>
        </AppCard>
      )} ListEmptyComponent={<EmptyState label={t('No orders', 'ఆర్డర్లు లేవు')} />} /> : null}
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
});
