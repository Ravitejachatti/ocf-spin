import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { supportApi } from '../../../src/api/staff';
import type { OrderItem } from '../../../src/api/domain';
import { formatShippingAddress } from '../../../src/utils/formatAddress';
import { formatInr } from '../../../src/utils/format';
import { safeShare } from '../../../src/utils/safeActions';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function SupportOrderReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      setOrder(await supportApi.getOrder(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load receipt.', 'రసీదు లోడ్ కాలేదు.'));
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

  const onShare = () => {
    if (!order) return;
    const snap = order.shippingAddress && typeof order.shippingAddress === 'object' ? order.shippingAddress : null;
    const customer = order.farmer?.name ?? order.user?.name ?? snap?.recipientName ?? '-';
    const address = formatShippingAddress(order.shippingAddress, order.deliveryAddress);
    const lines = order.items
      .map((l) => `- ${l.productName ?? l.product?.name ?? l.productId} x${l.quantity} = ₹${formatInr(l.unitPrice * l.quantity)}`)
      .join('\n');
    void safeShare(
      `Organic Carbon Order Receipt\nOrder: ${order.orderNumber ?? order.id}\nDate: ${new Date(order.createdAt).toLocaleString('en-IN')}\nCustomer: ${customer}${address ? `\nAddress: ${address.replace(/\n/g, ', ')}` : ''}\nPayment: ${order.paymentMethod ?? 'COD'} (${order.paymentStatus ?? 'PENDING'})${order.paymentUtr ? `\nUTR: ${order.paymentUtr}` : ''}\n\nItems:\n${lines}\n\nTotal: ₹${formatInr(order.totalAmount)}\n(Order receipt — not a tax invoice.)`,
      setError,
    );
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading receipt...', 'లోడ్ అవుతోంది...')} /></AppScreen>;

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={t('Order receipt', 'ఆర్డర్ రసీదు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {order ? (
        <AppCard>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Text style={styles.brand}>Organic Carbon</Text>
              <Text style={styles.meta}>ఆర్గానిక్ కార్బన్</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.orderNo}>{order.orderNumber ?? order.id.slice(0, 8)}</Text>
              <Text style={styles.meta}>
                {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.label}>{t('Delivery address', 'డెలివరీ చిరునామా')}</Text>
          <Text>{formatShippingAddress(order.shippingAddress, order.deliveryAddress) || '-'}</Text>

          <Text style={styles.label}>{t('Payment', 'చెల్లింపు')}</Text>
          <Text>{order.paymentMethod === 'UPI' ? 'UPI' : 'Cash on Delivery (COD)'} · {order.paymentStatus ?? 'PENDING'}</Text>
          {order.paymentUtr ? <Text style={styles.meta}>UTR: {order.paymentUtr}</Text> : null}
          <StatusBadge status={order.status} />

          <View style={styles.divider} />

          <Text style={styles.section}>{t('Items', 'ఐటమ్‌లు')}</Text>
          {order.items.map((l) => (
            <View key={l.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{l.productName ?? l.product?.name ?? l.productId}</Text>
                <Text style={styles.meta}>
                  {l.quantity} × ₹{formatInr(l.unitPrice)}{l.unit ? ` ${l.unit}` : ''}
                </Text>
              </View>
              <Text style={styles.amount}>₹{formatInr(l.unitPrice * l.quantity)}</Text>
            </View>
          ))}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{t('Total', 'మొత్తం')}</Text>
            <Text style={styles.totalValue}>₹{formatInr(order.totalAmount)}</Text>
          </View>

          <Text style={styles.note}>
            {t('This is an order receipt, not a tax invoice.', 'ఇది ఆర్డర్ రసీదు మాత్రమే, పన్ను ఇన్వాయిస్ కాదు.')}
          </Text>

          <AppButton onPress={onShare}>{t('Share receipt', 'రసీదు షేర్ చేయండి')}</AppButton>
        </AppCard>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brand: { fontWeight: '700', fontSize: 18, color: colors.primaryDark },
  orderNo: { fontWeight: '700', color: colors.ink },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.md, marginBottom: 2 },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.xs },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, marginVertical: spacing.md },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  itemName: { fontWeight: '600', color: colors.ink },
  amount: { fontWeight: '600', color: colors.ink },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 2,
    borderTopColor: colors.primary,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
  },
  totalLabel: { fontWeight: '700', fontSize: 16, color: colors.ink },
  totalValue: { fontWeight: '700', fontSize: 16, color: colors.primaryDark },
  note: { color: colors.muted, fontSize: 11, fontStyle: 'italic', marginTop: spacing.md, textAlign: 'center' },
});
