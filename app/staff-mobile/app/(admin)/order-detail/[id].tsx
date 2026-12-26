import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { adminApi } from '../../../src/api/staff';
import type { OrderItem } from '../../../src/api/domain';
import { formatShippingAddress } from '../../../src/utils/formatAddress';
import { formatInr } from '../../../src/utils/format';
import { confirmAction, safeShare } from '../../../src/utils/safeActions';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function AdminOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      setOrder(await adminApi.getOrder(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load order.', 'ఆర్డర్ లోడ్ కాలేదు.'));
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

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /></AppScreen>;

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={order?.orderNumber ?? t('Order detail', 'ఆర్డర్ వివరాలు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {order ? (
        <>
          <AppCard>
            <StatusBadge status={order.status} />
            <Text style={styles.label}>{t('Customer', 'వినియోగదారు')}</Text>
            {(() => {
              const snap = order.shippingAddress && typeof order.shippingAddress === 'object' ? order.shippingAddress : null;
              const name = order.farmer?.name ?? order.user?.name ?? snap?.recipientName ?? '-';
              const phone = order.farmer?.mobileNumber ?? order.user?.mobileNumber ?? snap?.phone;
              return <Text>{name}{phone ? ` (${phone})` : ''}</Text>;
            })()}
            {(() => {
              const formatted = formatShippingAddress(order.shippingAddress, order.deliveryAddress);
              if (!formatted) return null;
              return (
                <>
                  <Text style={styles.label}>{t('Shipping address', 'డెలివరీ చిరునామా')}</Text>
                  <Text>{formatted}</Text>
                </>
              );
            })()}
            <Text style={styles.label}>{t('Total / Payment', 'మొత్తం / చెల్లింపు')}</Text>
            <Text>₹{order.totalAmount} · {order.paymentStatus ?? order.paymentMethod ?? '-'}</Text>
            {order.paymentUtr ? <Text style={styles.meta}>UTR: {order.paymentUtr}</Text> : null}

            <View style={styles.actions}>
              {order.status === 'PLACED' ? (
                <AppButton style={styles.flex} disabled={busy} onPress={() => { void act(() => adminApi.confirmOrder(order.id)); }}>
                  {t('Confirm', 'నిర్ధారించు')}
                </AppButton>
              ) : null}
              {order.status === 'CONFIRMED' ? (
                <AppButton style={styles.flex} disabled={busy} onPress={() => { void act(() => adminApi.shipOrder(order.id)); }}>
                  {t('Ship', 'పంపు')}
                </AppButton>
              ) : null}
              {order.status === 'SHIPPED' ? (
                <AppButton style={styles.flex} disabled={busy} onPress={() => { void act(() => adminApi.deliverOrder(order.id)); }}>
                  {t('Deliver', 'బట్వాడా')}
                </AppButton>
              ) : null}
              {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' ? (
                <AppButton
                  style={styles.flex}
                  mode="outlined"
                  textColor={colors.danger}
                  disabled={busy}
                  onPress={() => {
                    confirmAction(
                      t('Cancel order?', 'ఆర్డర్ రద్దు చేయాలా?'),
                      t('This action cannot be undone.', 'దీన్ని వెనక్కి తీసుకోలేరు.'),
                      t('Cancel order', 'రద్దు చేయి'),
                      () => { void act(() => adminApi.cancelOrder(order.id)); },
                    );
                  }}
                >
                  {t('Cancel', 'రద్దు')}
                </AppButton>
              ) : null}
            </View>
            <AppButton
              mode="outlined"
              onPress={() => {
                const snap = order.shippingAddress && typeof order.shippingAddress === 'object' ? order.shippingAddress : null;
                const customer = order.farmer?.name ?? order.user?.name ?? snap?.recipientName ?? '-';
                const address = formatShippingAddress(order.shippingAddress, order.deliveryAddress);
                const lines = order.items
                  .map((l) => `- ${l.productName ?? l.product?.name ?? l.productId} x${l.quantity} = ₹${formatInr(l.unitPrice * l.quantity)} (${l.dispatchStatus ?? 'PENDING'})`)
                  .join('\n');
                void safeShare(
                  `Organic Carbon Order Receipt\nOrder: ${order.orderNumber ?? order.id}\nStatus: ${order.status}\nCustomer: ${customer}${address ? `\nAddress: ${address.replace(/\n/g, ', ')}` : ''}\nTotal: ₹${formatInr(order.totalAmount)} (${order.paymentStatus ?? order.paymentMethod ?? '-'})\n\nItems:\n${lines}`,
                  setError,
                );
              }}
            >
              {t('Share receipt', 'రసీదు షేర్ చేయండి')}
            </AppButton>
          </AppCard>

          <AppCard>
            <Text style={styles.section}>{t('Line items', 'ఆర్డర్ ఐటమ్‌లు')}</Text>
            {order.items.map((line) => (
              <View key={line.id} style={styles.line}>
                <Text style={styles.lineTitle}>{line.productName ?? line.product?.name ?? line.productId}</Text>
                <Text style={styles.meta}>Qty: {line.quantity}{line.unit ? ` (${line.unit})` : ''} · ₹{line.unitPrice}</Text>
                <StatusBadge status={line.dispatchStatus ?? 'PENDING'} tone={line.dispatchStatus === 'SENT' ? 'default' : 'warning'} />
                <AppButton
                  mode={line.dispatchStatus === 'SENT' ? 'outlined' : 'contained-tonal'}
                  disabled={busy}
                  onPress={() => {
                    void act(() =>
                      adminApi.setItemDispatchStatus(order.id, line.id, line.dispatchStatus === 'SENT' ? 'PENDING' : 'SENT'),
                    );
                  }}
                >
                  {line.dispatchStatus === 'SENT' ? t('Mark pending', 'పెండింగ్') : t('Mark sent', 'పంపబడింది')}
                </AppButton>
              </View>
            ))}
          </AppCard>
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.md, marginBottom: 2 },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  flex: { flex: 1 },
  line: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  lineTitle: { fontWeight: '600', color: colors.ink },
});
