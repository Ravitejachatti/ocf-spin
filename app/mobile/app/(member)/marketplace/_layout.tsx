import { Stack } from 'expo-router';
import { useI18n } from '../../../src/i18n/I18nContext';

export default function MarketplaceLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: t('Marketplace', 'మార్కెట్') }} />
      <Stack.Screen name="[id]" options={{ title: t('Product', 'ఉత్పత్తి') }} />
    </Stack>
  );
}
