import { Stack } from 'expo-router';
import { useI18n } from '../../../src/i18n/I18nContext';

export default function SoilLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: t('Soil testing', 'మట్టి పరీక్ష') }} />
      <Stack.Screen name="[id]" options={{ title: t('Soil sample', 'మట్టి నమూనా') }} />
    </Stack>
  );
}
