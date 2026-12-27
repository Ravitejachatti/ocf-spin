import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { domainApi, MembershipStatus } from '../../src/api/domain';
import { memberApi, Article } from '../../src/api/member';
import { useI18n } from '../../src/i18n/I18nContext';
import { AppScreen } from '../../src/components/ui/AppScreen';
import { AppButton } from '../../src/components/ui/AppButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { ErrorState } from '../../src/components/ui/StateView';
import { routes } from '../../src/constants/routes';
import { spacing } from '../../src/theme/tokens';

export default function Dashboard() {
  const { t } = useI18n();
  const router = useRouter();
  const [membership, setMembership] = useState<MembershipStatus | null>(null);
  const [membershipLoaded, setMembershipLoaded] = useState(false);
  const [counts, setCounts] = useState({ parcels: 0, cases: 0, soil: 0 });
  const [advice, setAdvice] = useState<(Article & { why: 'YOUR_CASE' | 'YOUR_CROP' | 'LATEST' })[]>([]);
  const [needsAddress, setNeedsAddress] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    void domainApi.membership()
      .then(async (status) => {
        setMembership(status);
        setMembershipLoaded(true);
        if (status?.hasAccess) {
          try {
            const [farms, cases, soil, me] = await Promise.all([domainApi.farms(), domainApi.cases(), memberApi.soilSamples(), domainApi.me()]);
            setCounts({ parcels: farms.length, cases: cases.length, soil: soil.length });
            setNeedsAddress(!me.postalAddress);
            void memberApi.adviceForMe()
              .then((result) => setAdvice(result.items))
              .catch(() => undefined);
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : t('Could not load farm totals.', 'వ్యవసాయ మొత్తాలను లోడ్ చేయలేకపోయాము.'));
          }
        }
      })
      .catch((e: unknown) => {
        setMembershipLoaded(true);
        setError(e instanceof Error ? e.message : t('Could not load membership.', 'సభ్యత్వాన్ని లోడ్ చేయలేకపోయాము.'));
      });

  }, [t]);
  return (
    <AppScreen scroll>
      <ScreenHeader title={t('My farm', 'నా వ్యవసాయం')} />
      {error ? <ErrorState label={error} /> : null}
      {needsAddress ? (
        <Card style={styles.card}><Card.Content>
          <Text>{t('Add your postal address to your profile.', 'మీ ప్రొఫైల్‌కు తపాలా చిరునామాను జోడించండి.')}</Text>
          <AppButton mode="text" onPress={() => router.push(routes.account)}>{t('Add address', 'చిరునామా జోడించండి')}</AppButton>
        </Card.Content></Card>
      ) : null}
      <Card style={styles.card}><Card.Content>
        <Text variant="titleMedium">{t('Membership', 'సభ్యత్వం')}</Text>
        <Text>
          {!membershipLoaded
            ? t('Loading…', 'లోడ్ అవుతోంది…')
            : membership?.hasAccess
              ? t('Active', 'చురుకుగా ఉంది')
              : t('Needs attention', 'దృష్టి అవసరం')}
        </Text>
        {membershipLoaded && !membership?.hasAccess ? (
          <AppButton onPress={() => router.push(routes.membership)}>
            {t('Gain membership access', 'సభ్యత్వ ప్రాప్యత పొందండి')}
          </AppButton>
        ) : null}
      </Card.Content></Card>
      <View style={styles.row}>
        <Card style={styles.metric}><Card.Content><Text variant="headlineSmall">{counts.parcels}</Text><Text>{t('Parcels', 'భూములు')}</Text></Card.Content></Card>
        <Card style={styles.metric}><Card.Content><Text variant="headlineSmall">{counts.cases}</Text><Text>{t('Cases', 'కేసులు')}</Text></Card.Content></Card>
      </View>
      <Card style={styles.card}><Card.Content><Text variant="headlineSmall">{counts.soil}</Text><Text>{t('Soil tests', 'మట్టి పరీక్షలు')}</Text></Card.Content></Card>
      {advice.length > 0 ? (
        <Card style={styles.card}><Card.Content>
          <Text variant="titleMedium">{t('Recent advice', 'ఇటీవలి సలహా')}</Text>
          {advice.slice(0, 3).map((article) => (
            <AppButton key={article.id} mode="text" onPress={() => router.push({ pathname: routes.knowledgeDetail, params: { id: article.id } })}>{article.title}</AppButton>
          ))}
        </Card.Content></Card>
      ) : null}
      {membership?.hasAccess ? (
        <>
          <AppButton onPress={() => router.push(routes.parcels)}>{t('Manage parcels', 'భూములు నిర్వహించండి')}</AppButton>
          <AppButton mode="contained-tonal" onPress={() => router.push(routes.newCase)}>{t('Ask for crop help', 'పంట సహాయం అడగండి')}</AppButton>
        </>
      ) : null}
    </AppScreen>
  );
}
const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  metric: { flex: 1, marginBottom: spacing.md },
});
