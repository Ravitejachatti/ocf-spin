import { Stack } from 'expo-router';
import { useI18n } from '../../../src/i18n/I18nContext';

export default function KnowledgeLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: t('Knowledge', 'జ్ఞానం') }} />
      <Stack.Screen name="[id]" options={{ title: t('Article', 'వ్యాసం') }} />
    </Stack>
  );
}
