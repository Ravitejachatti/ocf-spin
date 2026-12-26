import { Stack } from 'expo-router';
import { useI18n } from '../../../src/i18n/I18nContext';

export default function OrdersLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: t('Orders', 'ఆర్డర్లు') }} />
      <Stack.Screen name="[id]" options={{ title: t('Order detail', 'ఆర్డర్ వివరాలు') }} />
      <Stack.Screen name="[id]/receipt" options={{ title: t('Receipt', 'రసీదు') }} />
    </Stack>
  );
}
