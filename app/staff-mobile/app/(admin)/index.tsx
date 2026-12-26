import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from 'react-native-paper';
import { adminApi } from '../../src/api/staff';
import type { ReportsSummary } from '../../src/api/domain';
import { routes } from '../../src/constants/routes';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppCard } from '../../src/components/ui/AppCard';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { KpiTile } from '../../src/components/ui/KpiTile';
import { ErrorState, LoadingState } from '../../src/components/ui/StateView';
import { TopActionsBar } from '../../src/components/ui/TopActionsBar';
import { colors, spacing } from '../../src/theme/tokens';

interface Counts {
  credentials: number;
  vendors: number;
  orderPayments: number;
  subPayments: number;
  articles: number;
}

export default function AdminOverviewScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [counts, setCounts] = useState<Counts>({ credentials: 0, vendors: 0, orderPayments: 0, subPayments: 0, articles: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [sum, creds, vendors, ordPay, subPay, arts] = await Promise.all([
        adminApi.getSummary().catch(() => null),
        adminApi.listPendingCredentials().catch(() => []),
        adminApi.listPendingVendors().catch(() => []),
        adminApi.listPendingOrderPayments().catch(() => []),
        adminApi.listPendingSubscriptionPayments().catch(() => []),
        adminApi.listPendingArticles().catch(() => []),
      ]);
      setSummary(sum);
      setCounts({
        credentials: creds.length,
        vendors: vendors.length,
        orderPayments: ordPay.length,
        subPayments: subPay.length,
        articles: arts.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load overview.', 'అవలోకనం లోడ్ కాలేదు.'));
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

  const totalPending = counts.credentials + counts.vendors + counts.orderPayments + counts.subPayments + counts.articles;

  return (
    <AppScreen
      scroll
      safeTop
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      <ScreenHeader
        title={t('Admin overview', 'అడ్మిన్ అవలోకనం')}
        subtitle={t('Approvals and platform snapshot.', 'ఆమోదాలు మరియు ప్లాట్‌ఫారమ్ స్థితి.')}
        right={<TopActionsBar />}
      />
      {error ? <ErrorState label={error} /> : null}
      {loading ? <LoadingState label={t('Loading...', 'లోడ్ అవుతోంది...')} /> : null}

      <Text style={styles.section}>{t('Pending approvals', 'పెండింగ్ ఆమోదాలు')} ({totalPending})</Text>
      <View style={styles.grid}>
        <KpiTile label={t('Expert creds', 'నిపుణుల ధృవీకరణ')} value={counts.credentials} highlight={counts.credentials > 0} />
        <KpiTile label={t('Vendors', 'విక్రేతలు')} value={counts.vendors} highlight={counts.vendors > 0} />
        <KpiTile label={t('Order UPI', 'ఆర్డర్ UPI')} value={counts.orderPayments} highlight={counts.orderPayments > 0} />
        <KpiTile label={t('Membership UPI', 'సభ్యత్వం UPI')} value={counts.subPayments} highlight={counts.subPayments > 0} />
        <KpiTile label={t('Articles', 'వ్యాసాలు')} value={counts.articles} highlight={counts.articles > 0} />
      </View>

      <AppCard>
        <AppButton onPress={() => router.push(routes.adminApprovals)}>
          {t('Review all approvals', 'అన్ని ఆమోదాలు సమీక్షించండి')} ({totalPending})
        </AppButton>
        <AppButton mode="outlined" onPress={() => router.push(routes.adminOrders)}>
          {t('Manage orders', 'ఆర్డర్ల నిర్వహణ')}
        </AppButton>
      </AppCard>

      {summary ? (
        <>
          <Text style={styles.section}>{t('Platform snapshot', 'ప్లాట్‌ఫారమ్ గణాంకాలు')}</Text>
          <View style={styles.grid}>
            {Object.entries(summary)
              .filter(([, v]) => typeof v === 'number' || typeof v === 'string')
              .slice(0, 6)
              .map(([k, v]) => (
                <KpiTile key={k} label={k.replace(/([A-Z])/g, ' $1').trim()} value={String(v)} />
              ))}
          </View>
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  section: { fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.sm, marginTop: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
});
