import { Stack } from 'expo-router';
import { useI18n } from '../../../src/i18n/I18nContext';

export default function CoursesLayout() {
  const { t } = useI18n();
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: t('Courses', 'కోర్సులు') }} />
      <Stack.Screen name="[id]" options={{ title: t('Course', 'కోర్సు') }} />
      <Stack.Screen name="[id]/[lessonId]" options={{ title: t('Lesson', 'పాఠం') }} />
    </Stack>
  );
}
