import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { memberApi, CourseProgress, Lesson } from '../../../../src/api/member';
import { useI18n } from '../../../../src/i18n/I18nContext';
import { colors, spacing } from '../../../../src/theme/tokens';
import { AppScreen } from '../../../../src/components/ui/AppScreen';
import { AppButton } from '../../../../src/components/ui/AppButton';
import { ErrorState, LoadingState } from '../../../../src/components/ui/StateView';

export default function LessonDetail() {
  const { id, lessonId } = useLocalSearchParams<{ id: string; lessonId: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void Promise.all([memberApi.lessons(id), memberApi.progress(id)])
      .then(([lessons, current]) => {
        setLesson(lessons.find((item) => item.id === lessonId) ?? null);
        setProgress(current);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load lesson.'));
  }, [id, lessonId]);

  const complete = async () => {
    try {
      setProgress(await memberApi.completeLesson(lessonId));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not mark lesson complete.');
    }
  };

  if (!lesson) return <AppScreen>{error ? <ErrorState label={error} /> : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}</AppScreen>;
  const completeState = progress?.completedLessonIds.includes(lesson.id);
  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <Text variant="headlineSmall" style={styles.title}>{lesson.title}</Text>
      {lesson.contentType === 'ASSIGNMENT'
        ? <Text>{lesson.assignmentText}</Text>
        : lesson.contentUrl
          ? <AppButton mode="outlined" onPress={() => void Linking.openURL(lesson.contentUrl!)}>{t('Open lesson content', 'పాఠ్య కంటెంట్ తెరవండి')}</AppButton>
          : <Text>{t('No content uploaded.', 'కంటెంట్ అప్‌లోడ్ చేయలేదు.')}</Text>}
      <AppButton disabled={completeState} onPress={() => void complete()}>
        {completeState ? t('Completed', 'పూర్తయింది') : t('Mark complete', 'పూర్తయినట్లు గుర్తించండి')}
      </AppButton>
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.primary, marginTop: spacing.sm, marginBottom: spacing.md },
});
