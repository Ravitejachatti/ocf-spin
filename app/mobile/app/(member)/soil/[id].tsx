import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { memberApi, SoilSample } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { colors, spacing } from '../../../src/theme/tokens';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { StatusBadge } from '../../../src/components/ui/StatusBadge';

export default function SoilDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [sample, setSample] = useState<SoilSample | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void memberApi.soilSample(id).then(setSample).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load soil sample.'));
  }, [id]);

  if (!sample) return <AppScreen>{error ? <ErrorState label={error} /> : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}</AppScreen>;
  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <Text variant="headlineSmall" style={styles.title}>{sample.sampleCode}</Text>
      <Text>{sample.farmLand.label}</Text>
      <StatusBadge status={sample.status} />
      {sample.case ? <Text>{t('Linked case', 'లింక్ చేసిన కేసు')}: {sample.case.caseNumber ?? sample.case.id.slice(0, 8)}</Text> : null}
      {sample.reportUrl ? <AppButton onPress={() => void Linking.openURL(sample.reportUrl!)}>{t('View report', 'రిపోర్ట్ చూడండి')}</AppButton> : null}
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.primary, marginTop: spacing.sm, marginBottom: spacing.md },
  status: { marginTop: spacing.md, marginBottom: spacing.md },
});
