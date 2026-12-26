import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { memberApi, Course, CourseProgress, Lesson } from '../../../src/api/member';
import { useI18n } from '../../../src/i18n/I18nContext';
import { colors, spacing } from '../../../src/theme/tokens';
import { AppScreen } from '../../../src/components/ui/AppScreen';
import { AppButton } from '../../../src/components/ui/AppButton';
import { ErrorState, LoadingState } from '../../../src/components/ui/StateView';
import { routes } from '../../../src/constants/routes';

export default function CourseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void Promise.all([memberApi.course(id), memberApi.lessons(id), memberApi.progress(id)])
      .then(([item, list, current]) => { setCourse(item); setLessons(list); setProgress(current); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load course.'));
  }, [id]);

  if (!course) return <AppScreen>{error ? <ErrorState label={error} /> : <LoadingState label={t('Loading…', 'లోడ్ అవుతోంది…')} />}</AppScreen>;
  return (
    <AppScreen scroll>
      <AppButton mode="text" onPress={() => router.back()}>{t('Back', 'వెనుకకు')}</AppButton>
      <Text variant="headlineSmall" style={styles.title}>{course.title}</Text>
      <Text>{course.description}</Text>
      {progress ? <Text style={styles.progress}>{progress.completedLessonIds.length} / {progress.totalLessons} {t('completed', 'పూర్తయింది')}</Text> : null}
      {progress?.certificateIssued ? <Text style={styles.progress}>{t('Certificate earned', 'సర్టిఫికేట్ పొందారు')}</Text> : null}
      {lessons.map((lesson) => (
        <Card key={lesson.id} style={styles.card} onPress={() => router.push({ pathname: routes.lessonDetail, params: { id, lessonId: lesson.id } })}>
          <Card.Content>
            <Text variant="titleMedium">{lesson.title}</Text>
            <Text>{lesson.contentType}</Text>
            {progress?.completedLessonIds.includes(lesson.id) ? <Text style={styles.progress}>{t('Completed', 'పూర్తయింది')}</Text> : null}
          </Card.Content>
        </Card>
      ))}
      {error ? <ErrorState label={error} /> : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.primary, marginTop: spacing.sm, marginBottom: spacing.md },
  progress: { color: colors.primary, marginTop: spacing.sm },
  card: { marginTop: spacing.sm },
});
