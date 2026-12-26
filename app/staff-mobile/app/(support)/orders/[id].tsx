import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { supportApi } from '../../../src/api/staff';
import type { OrderItem } from '../../../src/api/domain';
import { formatShippingAddress } from '../../../src/utils/formatAddress';
import { formatInr } from '../../../src/utils/format';
import { useI18n } from '../../../src/i18n/I18nContext';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppCard } from '../../../src/components/ui/AppCard';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ScreenHeader } from '../../../src/components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';
import { colors, spacing } from '../../../src/theme/tokens';

export default function SupportOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      setOrder(await supportApi.getOrder(id));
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

  const toggleItem = async (itemId: string, current?: 'PENDING' | 'SENT') => {
    if (!order) return;
    setBusyId(itemId);
    setError(null);
    try {
      await supportApi.setItemDispatchStatus(order.id, itemId, current === 'SENT' ? 'PENDING' : 'SENT');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to update dispatch status.', 'అప్‌డేట్ విఫలమైంది.'));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <AppScreen safeTop><LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /></AppScreen>;

  const readyToSend = !!order && order.status !== 'CANCELLED' && (order.paymentMethod !== 'UPI' || order.paymentStatus === 'PAID');

  return (
    <AppScreen scroll safeTop safeBottom>
      <ScreenHeader
        title={order?.orderNumber ?? t('Order detail', 'ఆర్డర్ వివరాలు')}
        right={<AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>}
      />
      {error ? <ErrorState label={error} /> : null}
      {order ? (
        <>
          {!readyToSend ? (
            <AppCard style={styles.warnCard}>
              <Text style={styles.warnText}>
                {order.status === 'CANCELLED'
                  ? t('This order is cancelled. Dispatch is disabled.', 'ఈ ఆర్డర్ రద్దు చేయబడింది. పంపడం నిలిపివేయబడింది.')
                  : t('UPI payment is not yet verified. Do not dispatch until an Administrator verifies payment.', 'UPI చెల్లింపు ఇంకా ధృవీకరించబడలేదు. ధృవీకరించే వరకు పంపవద్దు.')}
              </Text>
            </AppCard>
          ) : null}

          <AppCard>
            <StatusBadge status={order.status} />
            <Text style={styles.meta}>
              {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </Text>
            <Text style={styles.label}>{t('Customer', 'వినియోగదారు')}</Text>
            {(() => {
              const snap = order.shippingAddress && typeof order.shippingAddress === 'object' ? order.shippingAddress : null;
              const name = order.farmer?.name ?? order.user?.name ?? snap?.recipientName ?? '-';
              const phone = order.farmer?.mobileNumber ?? order.user?.mobileNumber ?? snap?.phone;
              return <Text>{name}{phone ? ` (${phone})` : ''}</Text>;
            })()}
            {(() => {
              const formattedAddress = formatShippingAddress(order.shippingAddress, order.deliveryAddress);
              if (!formattedAddress) return null;
              return (
                <>
                  <Text style={styles.label}>{t('Shipping address', 'డెలివరీ చిరునామా')}</Text>
                  <Text>{formattedAddress}</Text>
                </>
              );
            })()}
            <Text style={styles.label}>{t('Total / Payment', 'మొత్తం / చెల్లింపు')}</Text>
            <Text>
              ₹{formatInr(order.totalAmount)} · {order.paymentMethod === 'UPI' ? 'UPI' : 'COD'} · {order.paymentStatus ?? 'PENDING'}
            </Text>
            {order.paymentUtr ? <Text style={styles.meta}>UTR: {order.paymentUtr}</Text> : null}

            <AppButton mode="outlined" onPress={() => router.push(`/(support)/receipt/${order.id}` as never)}>
              {t('View receipt', 'రసీదు చూడండి')}
            </AppButton>
          </AppCard>

          <AppCard>
            <Text style={styles.section}>{t('Line items', 'ఆర్డర్ ఐటమ్‌లు')}</Text>
            {order.items.map((line) => {
              const lineTotal = line.unitPrice * line.quantity;
              return (
                <View key={line.id} style={styles.line}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lineTitle}>{line.productName ?? line.product?.name ?? line.productId}</Text>
                    <Text style={styles.meta}>
                      Qty: {line.quantity}{line.unit ? ` (${line.unit})` : ''} × ₹{formatInr(line.unitPrice)} = ₹{formatInr(lineTotal)}
                    </Text>
                    <StatusBadge status={line.dispatchStatus ?? 'PENDING'} tone={line.dispatchStatus === 'SENT' ? 'default' : 'warning'} />
                  </View>
                  <AppButton
                    mode={line.dispatchStatus === 'SENT' ? 'outlined' : 'contained'}
                    disabled={busyId === line.id || (!readyToSend && line.dispatchStatus !== 'SENT')}
                    onPress={() => { void toggleItem(line.id, line.dispatchStatus); }}
                  >
                    {line.dispatchStatus === 'SENT' ? t('Mark pending', 'పెండింగ్') : t('Mark sent', 'పంపబడింది')}
                  </AppButton>
                </View>
              );
            })}
          </AppCard>
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  warnCard: { backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warning },
  warnText: { color: colors.warning, fontWeight: '600', fontSize: 13 },
  label: { color: colors.muted, fontSize: 12, marginTop: spacing.md, marginBottom: 2 },
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm },
  line: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  lineTitle: { fontWeight: '600', color: colors.ink },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
