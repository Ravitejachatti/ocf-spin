import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { memberApi, Order } from '../../../../src/api/member';
import { useI18n } from '../../../../src/i18n/I18nContext';
import { colors, spacing } from '../../../../src/theme/tokens';
import { AppScreen } from '../../../../src/components/ui/AppScreen';
import { AppButton } from '../../../../src/components/ui/AppButton';
import { ErrorState, LoadingState } from '../../../../src/components/ui/StateView';

export default function Receipt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void memberApi.order(id).then(setOrder).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load receipt.'));
  }, [id]);

  if (!order) return <AppScreen>{error ? <ErrorState label={error} /> : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}</AppScreen>;
  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <Text variant="headlineSmall" style={styles.title}>{t('Receipt', 'రసీదు')}</Text>
      <Text>{order.orderNumber} · {new Date(order.createdAt).toLocaleString()}</Text>
      {order.items.map((item) => <Text key={item.id}>{item.productName} × {item.quantity} · ₹{item.lineTotal.toFixed(2)}</Text>)}
      <Text style={styles.total}>{t('Total', 'మొత్తం')}: ₹{order.totalAmount.toFixed(2)}</Text>
      <Text>{order.paymentMethod} · {order.paymentStatus}</Text>
      {order.paymentUtr ? <Text>UTR: {order.paymentUtr}</Text> : null}
      <Text style={styles.hint}>{t('This is a receipt, not a tax invoice.', 'ఇది రసీదు, పన్ను ఇన్వాయిస్ కాదు.')}</Text>
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.primary, marginTop: spacing.sm, marginBottom: spacing.md },
  total: { marginTop: spacing.md, marginBottom: spacing.md, fontWeight: 'bold' },
  hint: { color: colors.muted, marginTop: spacing.md },
});
