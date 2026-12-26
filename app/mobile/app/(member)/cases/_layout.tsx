import { Stack } from 'expo-router';
import { useI18n } from '../../../src/i18n/I18nContext';

export default function CasesLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: t('Cases', 'కేసులు') }} />
      <Stack.Screen name="new" options={{ title: t('Create case', 'కేసు సృష్టించండి') }} />
      <Stack.Screen name="[id]" options={{ title: t('Case detail', 'కేసు వివరాలు') }} />
    </Stack>
  );
}
