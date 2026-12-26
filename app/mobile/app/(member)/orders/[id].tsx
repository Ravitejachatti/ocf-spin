import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { memberApi, Order } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { AppCard } from '../../../src/components/ui/AppCard';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';
import { colors, spacing } from '../../../src/theme/tokens';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [utr, setUtr] = useState('');
  const [paymentLink, setPaymentLink] = useState<{ upiLink: string; amountInr: number } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void memberApi.order(id).then(setOrder).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load order.'));
  }, [id]);

  const startPayment = async () => {
    try { setPaymentLink(await memberApi.startOrderPayment(id)); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Could not start payment.'); }
  };
  const claim = async () => {
    try { setOrder(await memberApi.claimOrderPayment(id, utr.trim())); setPaymentLink(null); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Could not submit payment reference.'); }
  };
  const reorder = async () => {
    try {
      for (const item of order?.items ?? []) await memberApi.setCartItem(item.productId, item.quantity);
      router.push(routes.cart);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Could not add items to cart.'); }
  };
  const cancel = async () => {
    try { setOrder(await memberApi.cancelOrder(id)); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Could not cancel order.'); }
  };

  if (!order) return <AppScreen>{error ? <ErrorState label={error} /> : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}</AppScreen>;
  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <ScreenHeader title={order.orderNumber} />
      <StatusBadge status={order.status} />
      <StatusBadge status={order.paymentStatus} />
      {order.items.map((item) => <Text key={item.id}>{item.productName} × {item.quantity} · ₹{item.lineTotal.toFixed(2)}</Text>)}
      <Text style={styles.total}>{t('Total', 'మొత్తం')}: ₹{order.totalAmount.toFixed(2)}</Text>
      {order.shippingAddress ? <Text>{order.shippingAddress.recipientName}, {order.shippingAddress.line1}, {order.shippingAddress.city}</Text> : <Text>{order.deliveryAddress}</Text>}
      {order.paymentMethod === 'UPI' && order.paymentStatus === 'PENDING' ? (
        <AppCard><View style={styles.cardContent}>
          <AppButton onPress={() => void startPayment()}>{t('Pay with UPI', 'UPIతో చెల్లించండి')}</AppButton>
          {paymentLink ? <>
            <Text>₹{paymentLink.amountInr.toFixed(2)}</Text>
            <AppButton mode="text" onPress={() => void Linking.openURL(paymentLink.upiLink)}>{t('Open UPI app', 'UPI యాప్ తెరవండి')}</AppButton>
            <TextInput label={t('Payment reference (UTR)', 'చెల్లింపు రిఫరెన్స్ (UTR)')} value={utr} onChangeText={setUtr} style={styles.field} />
            <AppButton disabled={utr.trim().length < 6} onPress={() => void claim()}>{t('Submit reference', 'రిఫరెన్స్ సమర్పించండి')}</AppButton>
          </> : null}
        </View></AppCard>
      ) : null}
      {order.paymentUtr ? <Text>UTR: {order.paymentUtr}</Text> : null}
      {order.paymentRejectionReason ? <ErrorState label={order.paymentRejectionReason} /> : null}
      {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' ? <AppButton mode="outlined" onPress={() => void cancel()}>{t('Cancel order', 'ఆర్డర్ రద్దు చేయండి')}</AppButton> : null}
      <AppButton mode="outlined" onPress={() => void reorder()}>{t('Order again', 'మళ్లీ ఆర్డర్ చేయండి')}</AppButton>
      <AppButton mode="text" onPress={() => router.push({ pathname: routes.receipt, params: { id } })}>{t('Receipt', 'రసీదు')}</AppButton>
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  total: { marginTop: spacing.md, marginBottom: spacing.md, fontWeight: 'bold' },
  cardContent: { padding: spacing.md },
  field: { backgroundColor: colors.surface, marginVertical: spacing.sm },
});
