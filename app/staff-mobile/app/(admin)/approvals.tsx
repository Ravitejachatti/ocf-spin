import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type {
  ExpertProfileItem,
  KnowledgeArticleItem,
  OrderItem,
  PendingSubscriptionPayment,
  VendorProfileItem,
} from '../../src/api/domain';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { colors, spacing } from '../../src/theme/tokens';

export default function AdminApprovalsScreen() {
  const { t } = useI18n();
  const [credentials, setCredentials] = useState<ExpertProfileItem[]>([]);
  const [vendors, setVendors] = useState<VendorProfileItem[]>([]);
  const [orderPayments, setOrderPayments] = useState<OrderItem[]>([]);
  const [subPayments, setSubPayments] = useState<PendingSubscriptionPayment[]>([]);
  const [articles, setArticles] = useState<KnowledgeArticleItem[]>([]);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, v, op, sp, a] = await Promise.all([
        adminApi.listPendingCredentials().catch(() => []),
        adminApi.listPendingVendors().catch(() => []),
        adminApi.listPendingOrderPayments().catch(() => []),
        adminApi.listPendingSubscriptionPayments().catch(() => []),
        adminApi.listPendingArticles().catch(() => []),
      ]);
      setCredentials(c);
      setVendors(v);
      setOrderPayments(op);
      setSubPayments(sp);
      setArticles(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load approvals.', 'ఆమోదాలు లోడ్ కాలేదు.'));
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

  const act = async (key: string, fn: () => Promise<unknown>) => {
    setBusyKey(key);
    setError(null);
    setInfo(null);
    try {
      await fn();
      setReason('');
      setInfo(t('Decision saved.', 'నిర్ణయం సేవ్ అయింది.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Action failed.', 'చర్య విఫలమైంది.'));
    } finally {
      setBusyKey(null);
    }
  };

  const total = credentials.length + vendors.length + orderPayments.length + subPayments.length + articles.length;

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader
        title={t('All approvals', 'అన్ని ఆమోదాలు')}
        subtitle={t('Approve or reject pending requests across the platform.', 'పెండింగ్ అభ్యర్థనలను ఆమోదించండి లేదా తిరస్కరించండి.')}
      />
      {error ? <ErrorState label={error} /> : null}
      {info ? <Text style={styles.info}>{info}</Text> : null}
      <TextInput
        label={t('Rejection reason (optional / required for articles)', 'తిరస్కరణ కారణం')}
        value={reason}
        onChangeText={setReason}
        mode="outlined"
        style={styles.reason}
      />
      {loading ? <LoadingState label={t('Loading approvals...', 'లోడ్ అవుతోంది...')} /> : null}
      {!loading && total === 0 ? <EmptyState label={t('All caught up! No pending approvals.', 'పెండింగ్ ఆమోదాలు ఏవీ లేవు.')} /> : null}

      {credentials.length > 0 ? (
        <>
          <Text style={styles.section}>{t('Expert credentials', 'నిపుణుల ధృవీకరణ')} ({credentials.length})</Text>
          {credentials.map((c) => (
            <AppCard key={c.id}>
              <Text style={styles.title}>{c.user?.name ?? c.userId}</Text>
              <Text style={styles.meta}>{c.qualification ?? '-'} {c.licenseNumber ? `· ${c.licenseNumber}` : ''}</Text>
              <View style={styles.actions}>
                <AppButton style={styles.flex} disabled={busyKey === `cred-${c.id}`} onPress={() => act(`cred-${c.id}`, () => adminApi.verifyCredential(c.id, true))}>
                  {t('Approve', 'ఆమోదించు')}
                </AppButton>
                <AppButton style={styles.flex} mode="outlined" textColor={colors.danger} disabled={busyKey === `cred-${c.id}`} onPress={() => act(`cred-${c.id}`, () => adminApi.verifyCredential(c.id, false, reason.trim() || undefined))}>
                  {t('Reject', 'తిరస్కరించు')}
                </AppButton>
              </View>
            </AppCard>
          ))}
        </>
      ) : null}

      {vendors.length > 0 ? (
        <>
          <Text style={styles.section}>{t('Vendor approvals', 'విక్రేత ఆమోదాలు')} ({vendors.length})</Text>
          {vendors.map((v) => (
            <AppCard key={v.id}>
              <Text style={styles.title}>{v.businessName}</Text>
              <Text style={styles.meta}>{v.user?.name ?? ''} {v.user?.mobileNumber ? `· ${v.user.mobileNumber}` : ''}</Text>
              {v.description ? <Text style={styles.body}>{v.description}</Text> : null}
              <View style={styles.actions}>
                <AppButton style={styles.flex} disabled={busyKey === `ven-${v.id}`} onPress={() => act(`ven-${v.id}`, () => adminApi.verifyVendor(v.id, true))}>
                  {t('Approve', 'ఆమోదించు')}
                </AppButton>
                <AppButton style={styles.flex} mode="outlined" textColor={colors.danger} disabled={busyKey === `ven-${v.id}`} onPress={() => act(`ven-${v.id}`, () => adminApi.verifyVendor(v.id, false, reason.trim() || undefined))}>
                  {t('Reject', 'తిరస్కరించు')}
                </AppButton>
              </View>
            </AppCard>
          ))}
        </>
      ) : null}

      {orderPayments.length > 0 ? (
        <>
          <Text style={styles.section}>{t('Order UPI payments', 'ఆర్డర్ UPI చెల్లింపులు')} ({orderPayments.length})</Text>
          {orderPayments.map((o) => (
            <AppCard key={o.id}>
              <Text style={styles.title}>{o.orderNumber ?? o.id.slice(0, 8)} · ₹{o.totalAmount}</Text>
              <Text style={styles.meta}>{o.farmer?.name ?? o.user?.name ?? '-'} · UTR: {o.paymentUtr ?? '-'}</Text>
              <View style={styles.actions}>
                <AppButton style={styles.flex} disabled={busyKey === `ordp-${o.id}`} onPress={() => act(`ordp-${o.id}`, () => adminApi.reviewOrderPayment(o.id, true))}>
                  {t('Verify paid', 'చెల్లింపు ధృవీకరించు')}
                </AppButton>
                <AppButton style={styles.flex} mode="outlined" textColor={colors.danger} disabled={busyKey === `ordp-${o.id}`} onPress={() => act(`ordp-${o.id}`, () => adminApi.reviewOrderPayment(o.id, false, reason.trim() || undefined))}>
                  {t('Reject', 'తిరస్కరించు')}
                </AppButton>
              </View>
            </AppCard>
          ))}
        </>
      ) : null}

      {subPayments.length > 0 ? (
        <>
          <Text style={styles.section}>{t('Membership UPI claims', 'సభ్యత్వం UPI క్లెయిమ్స్')} ({subPayments.length})</Text>
          {subPayments.map((p) => (
            <AppCard key={p.id}>
              <Text style={styles.title}>{p.user?.name ?? '-'} · ₹{p.amountInr ?? p.amount ?? p.plan?.price ?? '-'}</Text>
              <Text style={styles.meta}>{p.planName ?? p.plan?.name ?? 'Plan'}{p.periodDays ? ` (${p.periodDays}d)` : ''} · UTR: {p.utr ?? '-'}</Text>
              <View style={styles.actions}>
                <AppButton style={styles.flex} disabled={busyKey === `sub-${p.id}`} onPress={() => act(`sub-${p.id}`, () => adminApi.reviewSubscriptionPayment(p.id, true))}>
                  {t('Approve', 'ఆమోదించు')}
                </AppButton>
                <AppButton style={styles.flex} mode="outlined" textColor={colors.danger} disabled={busyKey === `sub-${p.id}`} onPress={() => act(`sub-${p.id}`, () => adminApi.reviewSubscriptionPayment(p.id, false, reason.trim() || undefined))}>
                  {t('Reject', 'తిరస్కరించు')}
                </AppButton>
              </View>
            </AppCard>
          ))}
        </>
      ) : null}

      {articles.length > 0 ? (
        <>
          <Text style={styles.section}>{t('Knowledge articles', 'వ్యాసాల ఆమోదం')} ({articles.length})</Text>
          {articles.map((a) => (
            <AppCard key={a.id}>
              <Text style={styles.title}>{a.title}</Text>
              <Text style={styles.meta}>{a.author?.name ?? ''}</Text>
              <Text numberOfLines={3} style={styles.body}>{a.expertSolution}</Text>
              <View style={styles.actions}>
                <AppButton style={styles.flex} disabled={busyKey === `art-${a.id}`} onPress={() => act(`art-${a.id}`, () => adminApi.approveArticle(a.id))}>
                  {t('Publish', 'ప్రచురించు')}
                </AppButton>
                <AppButton style={styles.flex} mode="outlined" textColor={colors.danger} disabled={busyKey === `art-${a.id}` || reason.trim().length < 3} onPress={() => act(`art-${a.id}`, () => adminApi.rejectArticle(a.id, reason.trim()))}>
                  {t('Reject', 'తిరస్కరించు')}
                </AppButton>
              </View>
            </AppCard>
          ))}
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  reason: { backgroundColor: colors.surface, marginBottom: spacing.md },
  info: { color: colors.success, marginBottom: spacing.sm },
  section: { fontWeight: '700', color: colors.primaryDark, marginTop: spacing.sm, marginBottom: spacing.xs },
  title: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  meta: { color: colors.info, fontSize: 12, marginTop: 2 },
  body: { color: colors.muted, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
});
